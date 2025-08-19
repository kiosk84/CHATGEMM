import os
import json
import logging
import requests
import time
from flask import Flask, request, jsonify, make_response, Response, stream_with_context
from flask_cors import CORS
from flask_httpauth import HTTPBasicAuth
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv
from functools import wraps
from datetime import datetime

# Load environment variables
load_dotenv()

# Import config after loading .env
from config import config

# Initialize Flask app
app = Flask(__name__)

# Настройка CORS
CORS(app, resources={
    r"/api/*": {
        "origins": [
            "https://chatgemm.vercel.app",
            "http://localhost:5173"  # для локальной разработки
        ],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization", "X-Requested-With"],
        "expose_headers": ["Content-Type", "Content-Length"],
        "supports_credentials": True
    }
})

# Load config
app.config['SQLALCHEMY_DATABASE_URI'] = config.DATABASE_URI
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = config.SECRET_KEY

# Import models after app is created
from models import db, init_db, Message

# Initialize database
db.init_app(app)
with app.app_context():
    db.create_all()

auth = HTTPBasicAuth()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Authentication
@auth.verify_password
def verify_password(username, password):
    if username == config.API_USERNAME and password == config.API_PASSWORD:
        return username
    return None

@auth.error_handler
def unauthorized():
    return jsonify({"error": "Unauthorized access"}), 401

def require_api_key(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        api_key = request.headers.get('X-API-Key')
        if api_key and api_key == config.SECRET_KEY:
            return f(*args, **kwargs)
        return jsonify({"error": "Invalid or missing API key"}), 401
    return decorated

def call_ollama(prompt: str) -> str:
    """Call Ollama /api/generate to get a completion. Returns text or raises on hard failure."""
    if not config.OLLAMA_URL:
        raise RuntimeError("OLLAMA_URL is not configured")
    # Prepend optional instruction prefix
    full_prompt = f"{config.PROMPT_PREFIX} {prompt}".strip() if config.PROMPT_PREFIX else prompt
    payload = {
        "model": config.MODEL_NAME or "gemma3n",
        "prompt": full_prompt,
        "stream": False
    }
    try:
        logger.info(f"Calling Ollama: url={config.OLLAMA_URL}, model={payload['model']}")
        resp = requests.post(config.OLLAMA_URL, json=payload, timeout=config.OLLAMA_TIMEOUT)
        resp.raise_for_status()
        data = resp.json()
        # Ollama typically returns {'response': '...'} for generate
        text = data.get("response") or data.get("text") or json.dumps(data)
        return text
    except Exception as e:
        logger.error(f"Ollama request failed: {e}")
        raise

# Error handlers
@app.errorhandler(400)
def bad_request(error):
    return jsonify({"error": "Bad request"}), 400

@app.errorhandler(401)
def unauthorized(error):
    return jsonify({"error": "Unauthorized"}), 401

@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Not found"}), 404

@app.errorhandler(500)
def internal_error(error):
    logger.error(f"Internal server error: {error}")
    return jsonify({"error": "Internal server error"}), 500

# API Endpoints
@app.route('/')
def home():
    return jsonify({
        "message": "API is running",
        "status": "operational",
        "version": "1.0.0"
    })

@app.route('/health')
def health_check():
    return jsonify({
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat()
    })

@app.route('/api/messages', methods=['POST'])
@auth.login_required
def send_message():
    try:
        data = request.get_json()
        if not data or 'message' not in data or 'user_id' not in data:
            return jsonify({"error": "Missing required fields"}), 400

        user_message = data['message']
        user_id = data['user_id']
        username = data.get('username', 'anonymous')

        response_text = None
        try:
            response_text = call_ollama(user_message)
        except Exception:
            # Fallback logic if Ollama fails or not configured
            response_text = f"Processed: {user_message}"

        # Save to database
        message = Message(
            user_id=user_id,
            username=username,
            message=user_message,
            response=response_text
        )
        db.session.add(message)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message_id": message.id,
            "response": response_text,
            "timestamp": message.created_at.isoformat()
        })

    except Exception as e:
        db.session.rollback()
        logger.error(f"Error in send_message: {str(e)}")
        return jsonify({"error": "Failed to process message"}), 500

@app.route('/api/messages/<user_id>', methods=['GET'])
@auth.login_required
def get_messages(user_id):
    try:
        messages = Message.query.filter_by(user_id=user_id).order_by(Message.created_at.desc()).limit(50).all()
        return jsonify({
            "status": "success",
            "count": len(messages),
            "messages": [msg.to_dict() for msg in messages]
        })
    except Exception as e:
        logger.error(f"Error in get_messages: {str(e)}")
        return jsonify({"error": "Failed to retrieve messages"}), 500

@app.route('/api/stream', methods=['POST'])
@auth.login_required
def stream_message():
    data = request.get_json() or {}
    user_message = data.get('message')
    user_id = data.get('user_id')
    username = data.get('username', 'anonymous')
    if not user_message or not user_id:
        return jsonify({"error": "Missing required fields"}), 400

    def generate():
        accumulated = []
        try:
            if not config.OLLAMA_URL:
                yield "[Ollama URL is not configured]\n"
                return
            # Prepend optional instruction prefix
            full_prompt = f"{config.PROMPT_PREFIX} {user_message}".strip() if config.PROMPT_PREFIX else user_message
            payload = {
                "model": config.MODEL_NAME or "gemma3n",
                "prompt": full_prompt,
                "stream": True
            }
            with requests.post(
                config.OLLAMA_URL,
                json=payload,
                stream=True,
                timeout=config.OLLAMA_TIMEOUT
            ) as resp:
                resp.raise_for_status()
                for line in resp.iter_lines(decode_unicode=True):
                    if not line:
                        continue
                    try:
                        obj = json.loads(line)
                        chunk = obj.get("response") or obj.get("text") or ""
                        if chunk:
                            accumulated.append(chunk)
                            yield chunk
                        if obj.get("done") is True:
                            break
                    except Exception:
                        # If not JSON (some servers may send plain text), forward raw line
                        accumulated.append(line)
                        yield line
        except Exception as e:
            logger.error(f"Ollama streaming failed: {e}")
            yield f"\n[stream error: {e}]\n"
        finally:
            try:
                final_text = ''.join(accumulated).strip()
                if final_text:
                    msg = Message(
                        user_id=user_id,
                        username=username,
                        message=user_message,
                        response=final_text
                    )
                    db.session.add(msg)
                    db.session.commit()
            except Exception as db_err:
                db.session.rollback()
                logger.error(f"Failed to save streamed message: {db_err}")

    return Response(stream_with_context(generate()), mimetype='text/plain; charset=utf-8')

# Webhook for Telegram bot
@app.route('/api/webhook', methods=['POST'])
@require_api_key
def webhook():
    try:
        data = request.get_json()
        # Process webhook data here
        return jsonify({"status": "received"})
    except Exception as e:
        logger.error(f"Error in webhook: {str(e)}")
        return jsonify({"error": "Webhook processing failed"}), 500

if __name__ == '__main__':
    app.run(host=config.HOST, port=config.PORT, debug=config.DEBUG)