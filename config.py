import os
from dotenv import load_dotenv

# Load variables from .env in project root
load_dotenv()

class Config:
    # Security
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-key')
    DEBUG = os.getenv('DEBUG', 'False').lower() in ('1', 'true', 'yes')

    # Database
    DATABASE_URI = os.getenv('DATABASE_URI', 'sqlite:///bot.db')

    # Server
    HOST = os.getenv('HOST', '0.0.0.0')
    PORT = int(os.getenv('PORT', '5000'))

    # Basic Auth for API
    API_USERNAME = os.getenv('API_USERNAME', 'admin')
    API_PASSWORD = os.getenv('API_PASSWORD', 'change-this-password')

    # Ollama
    OLLAMA_URL = os.getenv('OLLAMA_URL', '').strip()
    MODEL_NAME = os.getenv('MODEL_NAME', 'gemma3n').strip()
    OLLAMA_TIMEOUT = int(os.getenv('OLLAMA_TIMEOUT', '30'))

    # Prompt behavior
    PROMPT_PREFIX = os.getenv('PROMPT_PREFIX', '').strip()

config = Config()
