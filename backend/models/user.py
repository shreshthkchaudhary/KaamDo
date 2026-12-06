"""User model helpers."""

from werkzeug.security import generate_password_hash, check_password_hash
from models.database import query_db, execute_db


def create_user(name, email, password, role, skills=None, lat=None, lng=None):
    """Create a new user, assign a unique user_code (KD-XXXX), and return their id."""
    password_hash = generate_password_hash(password)
    user_id = execute_db(
        """INSERT INTO users (name, email, password_hash, role, skills, lat, lng)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (name, email, password_hash, role, skills, lat, lng)
    )
    user_code = f"KD-{user_id:04d}"
    execute_db("UPDATE users SET user_code = ? WHERE id = ?", (user_code, user_id))
    return user_id


def get_user_by_email(email):
    """Look up a user by email."""
    return query_db("SELECT * FROM users WHERE email = ?", (email,), one=True)


def get_user_by_id(user_id):
    """Look up a user by id."""
    return query_db("SELECT * FROM users WHERE id = ?", (user_id,), one=True)


def verify_password(stored_hash, password):
    """Check a plaintext password against the stored hash."""
    return check_password_hash(stored_hash, password)


def update_user_rating(user_id):
    """Recalculate avg_rating for a user from all their received ratings."""
    result = query_db(
        "SELECT AVG(score) as avg, COUNT(*) as cnt FROM ratings WHERE ratee_id = ?",
        (user_id,), one=True
    )
    if result and result['avg']:
        execute_db(
            "UPDATE users SET avg_rating = ? WHERE id = ?",
            (round(result['avg'], 2), user_id)
        )


def update_user_tasks(user_id):
    """Increment total_tasks count for a user."""
    execute_db(
        "UPDATE users SET total_tasks = total_tasks + 1 WHERE id = ?",
        (user_id,)
    )


def get_workers_near(lat, lng, radius_km):
    """Return all workers (no spatial index — fine for SQLite dev)."""
    return query_db("SELECT * FROM users WHERE role = 'worker'")


def get_all_users():
    """Return all users ordered by creation date descending."""
    return query_db("SELECT id, user_code, name, email, role, skills, lat, lng, avg_rating, total_tasks, created_at FROM users ORDER BY created_at DESC")


def search_users(query="", role=None, limit=40):
    """Search users by unique user_code, numeric id, name, or skills."""
    q = (query or "").strip()
    conditions = []
    params = []

    if role in ("poster", "worker", "admin"):
        conditions.append("role = ?")
        params.append(role)

    if q:
        like_q = f"%{q}%"
        # Support searching by numeric ID or KD-XXXX code directly
        stripped = q.upper().replace("KD-", "").strip()
        if stripped.isdigit():
            conditions.append(
                "(LOWER(COALESCE(user_code, '')) LIKE LOWER(?) OR LOWER(name) LIKE LOWER(?) OR LOWER(COALESCE(skills, '')) LIKE LOWER(?) OR id = ?)"
            )
            params.extend([like_q, like_q, like_q, int(stripped)])
        else:
            conditions.append(
                "(LOWER(COALESCE(user_code, '')) LIKE LOWER(?) OR LOWER(name) LIKE LOWER(?) OR LOWER(COALESCE(skills, '')) LIKE LOWER(?))"
            )
            params.extend([like_q, like_q, like_q])

    where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""
    sql = f"""
        SELECT id, user_code, name, role, skills, avg_rating, total_tasks, created_at
        FROM users
        {where_clause}
        ORDER BY avg_rating DESC, total_tasks DESC, id ASC
        LIMIT ?
    """
    params.append(limit)
    return query_db(sql, tuple(params))


def delete_user(user_id):
    """Delete a user and cascade related records."""
    execute_db("DELETE FROM messages WHERE sender_id = ? OR recipient_id = ?", (user_id, user_id))
    execute_db("DELETE FROM favorite_workers WHERE poster_id = ? OR worker_id = ?", (user_id, user_id))
    execute_db("DELETE FROM ratings WHERE rater_id = ? OR ratee_id = ?", (user_id, user_id))
    execute_db("DELETE FROM bids WHERE worker_id = ?", (user_id,))
    execute_db("DELETE FROM tasks WHERE poster_id = ?", (user_id,))
    execute_db("DELETE FROM users WHERE id = ?", (user_id,))
    return True


def update_user_role(user_id, role):
    """Update a user's role."""
    if role not in ('poster', 'worker', 'admin'):
        raise ValueError(f"Invalid role: {role}")
    execute_db("UPDATE users SET role = ? WHERE id = ?", (role, user_id))
    return True


def safe_user_dict(user):
    """Return user dict without password_hash."""
    if user is None:
        return None
    u = dict(user) if not isinstance(user, dict) else user.copy()
    u.pop('password_hash', None)
    return u
