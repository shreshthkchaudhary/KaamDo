"""Favorite workers model helpers."""

from models.database import query_db, execute_db


def add_favorite_worker(poster_id, worker_id):
    """Add a worker to a poster's favorites (idempotent)."""
    existing = query_db(
        "SELECT id FROM favorite_workers WHERE poster_id = ? AND worker_id = ?",
        (poster_id, worker_id),
        one=True,
    )
    if existing:
        return existing['id']
    return execute_db(
        "INSERT INTO favorite_workers (poster_id, worker_id) VALUES (?, ?)",
        (poster_id, worker_id),
    )


def remove_favorite_worker(poster_id, worker_id):
    """Remove a worker from a poster's favorites."""
    execute_db(
        "DELETE FROM favorite_workers WHERE poster_id = ? AND worker_id = ?",
        (poster_id, worker_id),
    )
    return True


def is_favorite_worker(poster_id, worker_id):
    """Return True if poster has favorited the worker."""
    row = query_db(
        "SELECT id FROM favorite_workers WHERE poster_id = ? AND worker_id = ?",
        (poster_id, worker_id),
        one=True,
    )
    return bool(row)


def get_favorite_workers(poster_id):
    """Return all favorited workers with profile details and past task stats."""
    return query_db(
        """SELECT f.id as favorite_id, f.created_at as favorited_at,
                  u.id, u.user_code, u.name, u.email, u.role, u.skills, u.lat, u.lng,
                  u.avg_rating, u.total_tasks
           FROM favorite_workers f
           JOIN users u ON f.worker_id = u.id
           WHERE f.poster_id = ?
           ORDER BY f.created_at DESC""",
        (poster_id,),
    )
