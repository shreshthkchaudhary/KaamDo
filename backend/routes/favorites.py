"""Favorite worker routes — save, list, remove favorite workers."""

from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.favorite import (
    add_favorite_worker,
    remove_favorite_worker,
    get_favorite_workers,
)
from models.user import get_user_by_id

favorites_bp = Blueprint('favorites', __name__, url_prefix='/api/favorites')


@favorites_bp.route('', methods=['GET'])
@jwt_required()
def list_favorites():
    user_id = int(get_jwt_identity())
    favorites = get_favorite_workers(user_id)
    return jsonify({'favorites': favorites}), 200


@favorites_bp.route('/ids', methods=['GET'])
@jwt_required()
def list_favorite_ids():
    user_id = int(get_jwt_identity())
    favorites = get_favorite_workers(user_id)
    return jsonify({'worker_ids': [f['id'] for f in favorites]}), 200


@favorites_bp.route('/<int:worker_id>', methods=['POST'])
@jwt_required()
def add_favorite(worker_id):
    user_id = int(get_jwt_identity())
    if user_id == worker_id:
        return jsonify({'error': 'You cannot favourite yourself'}), 400

    user = get_user_by_id(user_id)
    if not user or user['role'] not in ('poster', 'admin'):
        return jsonify({'error': 'Only posters can favourite workers'}), 403

    worker = get_user_by_id(worker_id)
    if not worker or worker['role'] not in ('worker', 'admin'):
        return jsonify({'error': 'Worker not found'}), 404

    add_favorite_worker(user_id, worker_id)
    return jsonify({'message': 'Worker added to favourites', 'worker_id': worker_id}), 201


@favorites_bp.route('/<int:worker_id>', methods=['DELETE'])
@jwt_required()
def remove_favorite(worker_id):
    user_id = int(get_jwt_identity())
    remove_favorite_worker(user_id, worker_id)
    return jsonify({'message': 'Worker removed from favourites', 'worker_id': worker_id}), 200
