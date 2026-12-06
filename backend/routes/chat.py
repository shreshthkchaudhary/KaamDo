"""Chatroom routes — community lounge, task rooms, and direct messaging."""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.chat import (
    create_message,
    get_room_messages,
    get_user_chat_rooms,
    make_dm_room_id,
)
from models.task import get_task_by_id
from models.bid import get_bids_for_task
from models.user import get_user_by_id

chat_bp = Blueprint('chat', __name__, url_prefix='/api/chat')


def _authorize_room(user, room_id):
    """Validate user access and extract optional task_id / recipient_id."""
    user_id = user['id']
    if room_id == 'community':
        return True, None, None, None

    if room_id.startswith('task_'):
        try:
            task_id = int(room_id.split('_', 1)[1])
        except ValueError:
            return False, 'Invalid task room', None, None
        task = get_task_by_id(task_id)
        if not task:
            return False, 'Task not found', None, None
        if task['status'] == 'open' or user['role'] == 'admin' or task['poster_id'] == user_id:
            return True, None, task_id, None
        bids = get_bids_for_task(task_id)
        if any(b['worker_id'] == user_id for b in bids):
            return True, None, task_id, None
        return False, 'Not authorized for this task chat', None, None

    if room_id.startswith('dm_'):
        parts = room_id.split('_')
        if len(parts) != 3:
            return False, 'Invalid DM room', None, None
        try:
            u1, u2 = int(parts[1]), int(parts[2])
        except ValueError:
            return False, 'Invalid DM room', None, None
        if user_id not in (u1, u2) and user['role'] != 'admin':
            return False, 'Not authorized for this direct chat', None, None
        other_id = u2 if user_id == u1 else u1
        if not get_user_by_id(other_id):
            return False, 'Recipient not found', None, None
        return True, None, None, other_id

    return False, 'Unknown chat room type', None, None


@chat_bp.route('/rooms', methods=['GET'])
@jwt_required()
def list_rooms():
    user_id = int(get_jwt_identity())
    rooms = get_user_chat_rooms(user_id)
    return jsonify({
        'community': {
            'room_id': 'community',
            'name': 'Community Lounge',
            'description': 'Open chatroom for all KaamDo posters and workers',
        },
        'task_rooms': rooms['task_rooms'],
        'dm_peers': rooms['dm_peers'],
    }), 200


@chat_bp.route('/rooms/<room_id>/messages', methods=['GET'])
@jwt_required()
def get_messages(room_id):
    user_id = int(get_jwt_identity())
    user = get_user_by_id(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404

    allowed, err, _, _ = _authorize_room(user, room_id)
    if not allowed:
        code = 404 if err in ('Task not found', 'Recipient not found') else 403
        return jsonify({'error': err}), code

    messages = get_room_messages(room_id)
    return jsonify({'room_id': room_id, 'messages': messages}), 200


@chat_bp.route('/messages', methods=['POST'])
@jwt_required()
def send_message():
    user_id = int(get_jwt_identity())
    user = get_user_by_id(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404

    data = request.get_json() or {}
    content = (data.get('content') or '').strip()
    if not content:
        return jsonify({'error': 'Message content is required'}), 400
    if len(content) > 1000:
        return jsonify({'error': 'Message must be 1000 characters or less'}), 400

    room_id = data.get('room_id')
    if not room_id and data.get('recipient_id'):
        room_id = make_dm_room_id(user_id, int(data['recipient_id']))
    elif not room_id and data.get('task_id'):
        room_id = f"task_{int(data['task_id'])}"

    if not room_id:
        return jsonify({'error': 'room_id, task_id, or recipient_id is required'}), 400

    allowed, err, task_id, recipient_id = _authorize_room(user, room_id)
    if not allowed:
        code = 404 if err in ('Task not found', 'Recipient not found') else 403
        return jsonify({'error': err}), code

    msg = create_message(
        room_id=room_id,
        sender_id=user_id,
        content=content,
        recipient_id=recipient_id,
        task_id=task_id,
    )

    try:
        from app import socketio
        socketio.emit('new_message', msg, room=f"chat_{room_id}")
    except Exception:
        pass

    return jsonify({'message': msg}), 201
