"""Admin routes — platform statistics, user management, and task moderation."""

from functools import wraps
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from models.database import query_db
from models.user import get_user_by_id, get_all_users, delete_user, update_user_role
from models.task import get_task_by_id, delete_task

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')


def admin_required():
    """Custom decorator that enforces the user has role == 'admin'."""
    def decorator(fn):
        @wraps(fn)
        @jwt_required()
        def wrapper(*args, **kwargs):
            user_id = int(get_jwt_identity())
            user = get_user_by_id(user_id)
            if not user or user.get('role') != 'admin':
                return jsonify({'error': 'Admin access required'}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


@admin_bp.route('/stats', methods=['GET'])
@admin_required()
def get_admin_stats():
    """Return platform-wide operational statistics."""
    # User counts
    users_total = query_db("SELECT COUNT(*) as count FROM users", one=True)['count']
    posters_count = query_db("SELECT COUNT(*) as count FROM users WHERE role = 'poster'", one=True)['count']
    workers_count = query_db("SELECT COUNT(*) as count FROM users WHERE role = 'worker'", one=True)['count']
    admins_count = query_db("SELECT COUNT(*) as count FROM users WHERE role = 'admin'", one=True)['count']

    # Task counts
    tasks_total = query_db("SELECT COUNT(*) as count FROM tasks", one=True)['count']
    open_tasks = query_db("SELECT COUNT(*) as count FROM tasks WHERE status = 'open'", one=True)['count']
    assigned_tasks = query_db("SELECT COUNT(*) as count FROM tasks WHERE status = 'assigned'", one=True)['count']
    completed_tasks = query_db("SELECT COUNT(*) as count FROM tasks WHERE status = 'completed'", one=True)['count']

    # Bids & financial stats
    bids_total = query_db("SELECT COUNT(*) as count FROM bids", one=True)['count']
    accepted_bids = query_db("SELECT COUNT(*) as count FROM bids WHERE status = 'accepted'", one=True)['count']
    
    escrow_res = query_db("SELECT COALESCE(SUM(amount), 0) as total FROM bids WHERE status = 'accepted'", one=True)
    escrow_total = round(float(escrow_res['total'] if escrow_res else 0), 2)

    ratings_total = query_db("SELECT COUNT(*) as count FROM ratings", one=True)['count']

    return jsonify({
        'stats': {
            'users': {
                'total': users_total,
                'posters': posters_count,
                'workers': workers_count,
                'admins': admins_count,
            },
            'tasks': {
                'total': tasks_total,
                'open': open_tasks,
                'assigned': assigned_tasks,
                'completed': completed_tasks,
            },
            'bids': {
                'total': bids_total,
                'accepted': accepted_bids,
            },
            'finance': {
                'escrow_volume': escrow_total,
            },
            'ratings_count': ratings_total,
        }
    }), 200


@admin_bp.route('/users', methods=['GET'])
@admin_required()
def list_users():
    """Return all registered users."""
    users = get_all_users()
    return jsonify({'users': users}), 200


@admin_bp.route('/users/<int:user_id>/role', methods=['PATCH'])
@admin_required()
def change_user_role(user_id):
    """Change role of a user (e.g. promote to admin, or switch poster/worker)."""
    current_admin_id = int(get_jwt_identity())
    data = request.get_json() or {}
    new_role = data.get('role')

    if not new_role or new_role not in ('poster', 'worker', 'admin'):
        return jsonify({'error': 'Valid role (poster, worker, admin) is required'}), 400

    target = get_user_by_id(user_id)
    if not target:
        return jsonify({'error': 'User not found'}), 404

    # Prevent admin from demoting themselves accidentally
    if current_admin_id == user_id and new_role != 'admin':
        return jsonify({'error': 'Cannot demote your own admin account'}), 400

    update_user_role(user_id, new_role)
    return jsonify({'message': f"User role updated to '{new_role}'"}), 200


@admin_bp.route('/users/<int:user_id>', methods=['DELETE'])
@admin_required()
def remove_user(user_id):
    """Delete a user account and associated tasks/bids."""
    current_admin_id = int(get_jwt_identity())
    if current_admin_id == user_id:
        return jsonify({'error': 'Cannot delete your own admin account'}), 400

    target = get_user_by_id(user_id)
    if not target:
        return jsonify({'error': 'User not found'}), 404

    delete_user(user_id)
    return jsonify({'message': f"User '{target['name']}' deleted successfully"}), 200


@admin_bp.route('/tasks', methods=['GET'])
@admin_required()
def list_tasks():
    """Return all tasks with poster names and bid counts."""
    tasks = query_db("""
        SELECT t.*, u.name as poster_name, u.email as poster_email,
               (SELECT COUNT(*) FROM bids WHERE task_id = t.id) as bids_count
        FROM tasks t
        LEFT JOIN users u ON t.poster_id = u.id
        ORDER BY t.created_at DESC
    """)
    return jsonify({'tasks': tasks}), 200


@admin_bp.route('/tasks/<int:task_id>', methods=['DELETE'])
@admin_required()
def remove_task(task_id):
    """Delete a task and its associated bids."""
    target = get_task_by_id(task_id)
    if not target:
        return jsonify({'error': 'Task not found'}), 404

    delete_task(task_id)
    return jsonify({'message': f"Task #{task_id} deleted successfully"}), 200
