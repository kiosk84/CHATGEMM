from datetime import datetime
from flask_sqlalchemy import SQLAlchemy
from config import config

db = SQLAlchemy()

class Message(db.Model):
    __tablename__ = 'messages'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(100), nullable=False, index=True)
    username = db.Column(db.String(100))
    message = db.Column(db.Text, nullable=False)
    response = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'username': self.username,
            'message': self.message,
            'response': self.response,
            'timestamp': self.created_at.isoformat()
        }

def init_db(app):
    """Initialize the database (idempotent)."""
    db.init_app(app)
    with app.app_context():
        db.create_all()
