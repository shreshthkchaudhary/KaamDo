"""KaamDo Flask Application — entry point."""
import os
from flask import Flask, send_from_directory
from flask_cors import CORS
from flask_socketio import SocketIO, join_room, leave_room
from flask_jwt_extended import JWTManager

from config import Config
from models.database import init_db

# Create Flask app
app = Flask(__name__)
app.config.from_object(Config)

# Extensions
CORS(app, origins=Config.CORS_ORIGINS, supports_credentials=True)
jwt = JWTManager(app)
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

# Ensure upload directory exists
os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)

# Ensure AI models directory exists
os.makedirs(os.path.join(os.path.dirname(__file__), 'ai', 'models'), exist_ok=True)

# Initialize database
init_db()

# ── Register blueprints ──
from routes.auth import auth_bp
from routes.tasks import tasks_bp
from routes.bids import bids_bp
from routes.ratings import ratings_bp
from routes.ai import ai_bp
from routes.admin import admin_bp
from routes.favorites import favorites_bp
from routes.chat import chat_bp

app.register_blueprint(auth_bp)
app.register_blueprint(tasks_bp)
app.register_blueprint(bids_bp)
app.register_blueprint(ratings_bp)
app.register_blueprint(ai_bp)
app.register_blueprint(admin_bp)
app.register_blueprint(favorites_bp)
app.register_blueprint(chat_bp)


# ── Serve uploaded files ──
@app.route('/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(Config.UPLOAD_FOLDER, filename)


# ── SocketIO events ──
@socketio.on('join_task')
def handle_join_task(data):
    """Client joins a task room to receive real-time bid updates."""
    task_id = data.get('task_id')
    if task_id:
        join_room(f"task_{task_id}")


@socketio.on('leave_task')
def handle_leave_task(data):
    """Client leaves a task room."""
    task_id = data.get('task_id')
    if task_id:
        leave_room(f"task_{task_id}")


@socketio.on('join_chat')
def handle_join_chat(data):
    """Client joins a chat room (community, task_<id>, or dm_<a>_<b>)."""
    room_id = data.get('room_id')
    if room_id:
        join_room(f"chat_{room_id}")


@socketio.on('leave_chat')
def handle_leave_chat(data):
    """Client leaves a chat room."""
    room_id = data.get('room_id')
    if room_id:
        leave_room(f"chat_{room_id}")


# ── Health check ──
@app.route('/api/health')
def health():
    return {'status': 'ok', 'app': 'KaamDo API'}, 200


if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=5000, debug=True)
