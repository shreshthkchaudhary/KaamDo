"""Chat message model helpers."""

from models.database import query_db, execute_db


def make_dm_room_id(user_a, user_b):
    """Return deterministic room_id for a 1-on-1 direct message room."""
    low, high = sorted([int(user_a), int(user_b)])
    return f"dm_{low}_{high}"


def create_message(room_id, sender_id, content, recipient_id=None, task_id=None):
    """Insert a chat message and return its enriched record."""
    msg_id = execute_db(
        """INSERT INTO messages (room_id, sender_id, recipient_id, task_id, content)
           VALUES (?, ?, ?, ?, ?)""",
        (room_id, sender_id, recipient_id, task_id, content),
    )
    return get_message_by_id(msg_id)


def get_message_by_id(msg_id):
    """Return a single message with sender info."""
    return query_db(
        """SELECT m.*, u.name as sender_name, u.role as sender_role
           FROM messages m
           JOIN users u ON m.sender_id = u.id
           WHERE m.id = ?""",
        (msg_id,),
        one=True,
    )


def get_room_messages(room_id, limit=100):
    """Return chronological messages for a given chat room."""
    rows = query_db(
        """SELECT m.*, u.name as sender_name, u.role as sender_role
           FROM messages m
           JOIN users u ON m.sender_id = u.id
           WHERE m.room_id = ?
           ORDER BY m.created_at ASC, m.id ASC
           LIMIT ?""",
        (room_id, limit),
    )
    return rows


def get_user_chat_rooms(user_id):
    """Return task rooms and direct message peers relevant to the user."""
    # Task rooms where user is poster, bidder, or assigned worker
    task_rooms = query_db(
        """SELECT DISTINCT t.id as task_id, t.title, t.status, t.poster_id,
                  u.name as poster_name
           FROM tasks t
           JOIN users u ON t.poster_id = u.id
           LEFT JOIN bids b ON b.task_id = t.id AND b.worker_id = ?
           WHERE t.poster_id = ? OR b.worker_id = ?
           ORDER BY t.id DESC""",
        (user_id, user_id, user_id),
    )

    # Direct message peers from message history OR favorite workers
    dm_peers = query_db(
        """SELECT DISTINCT u.id, u.user_code, u.name, u.role, u.avg_rating
           FROM users u
           WHERE u.id != ? AND (
               u.id IN (SELECT recipient_id FROM messages WHERE sender_id = ? AND recipient_id IS NOT NULL)
               OR u.id IN (SELECT sender_id FROM messages WHERE recipient_id = ?)
               OR u.id IN (SELECT worker_id FROM favorite_workers WHERE poster_id = ?)
               OR u.id IN (SELECT poster_id FROM favorite_workers WHERE worker_id = ?)
           )
           ORDER BY u.name ASC""",
        (user_id, user_id, user_id, user_id, user_id),
    )

    return {
        "task_rooms": task_rooms,
        "dm_peers": dm_peers,
    }
