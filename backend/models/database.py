"""Database helper — Dual-mode support for SQLite (dev) and PostgreSQL (cloud/prod)."""

import os
import sqlite3
from config import Config

# Try importing psycopg2 for PostgreSQL support
try:
    import psycopg2
    from psycopg2.extras import RealDictCursor
    PSYCOPG2_AVAILABLE = True
except ImportError:
    PSYCOPG2_AVAILABLE = False


def is_postgres():
    """Return True if a PostgreSQL DATABASE_URL is configured."""
    return bool(Config.DATABASE_URL)


def get_db():
    """Return a database connection.
    
    If Config.DATABASE_URL is provided, connects to PostgreSQL.
    Otherwise, falls back to local SQLite.
    """
    if is_postgres():
        if not PSYCOPG2_AVAILABLE:
            raise RuntimeError(
                "PostgreSQL DATABASE_URL is set, but psycopg2 is not installed. "
                "Install it via: pip install psycopg2-binary"
            )
        conn = psycopg2.connect(Config.DATABASE_URL)
        return conn

    conn = sqlite3.connect(Config.DATABASE)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    """Create all tables if they don't exist yet, compatible with SQLite and Postgres."""
    conn = get_db()

    if is_postgres():
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role VARCHAR(20) CHECK(role IN ('poster', 'worker', 'admin')) NOT NULL,
                user_code VARCHAR(32) UNIQUE,
                skills TEXT,
                lat REAL,
                lng REAL,
                avg_rating REAL DEFAULT 0,
                total_tasks INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS tasks (
                id SERIAL PRIMARY KEY,
                poster_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                category TEXT,
                suggested_price_min REAL,
                suggested_price_max REAL,
                budget REAL NOT NULL,
                radius_km REAL DEFAULT 5,
                lat REAL NOT NULL,
                lng REAL NOT NULL,
                status VARCHAR(20) DEFAULT 'open',
                photo_path TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS bids (
                id SERIAL PRIMARY KEY,
                task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
                worker_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                amount REAL NOT NULL,
                message TEXT,
                match_score REAL,
                status VARCHAR(20) DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS ratings (
                id SERIAL PRIMARY KEY,
                rater_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                ratee_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
                score INTEGER CHECK(score BETWEEN 1 AND 5),
                comment TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS favorite_workers (
                id SERIAL PRIMARY KEY,
                poster_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                worker_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(poster_id, worker_id)
            );

            CREATE TABLE IF NOT EXISTS messages (
                id SERIAL PRIMARY KEY,
                room_id TEXT NOT NULL,
                sender_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                recipient_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            ALTER TABLE users ADD COLUMN IF NOT EXISTS user_code VARCHAR(32) UNIQUE;
        """)
        cursor.execute("SELECT id FROM users WHERE user_code IS NULL")
        for (uid,) in cursor.fetchall():
            cursor.execute("UPDATE users SET user_code = %s WHERE id = %s", (f"KD-{uid:04d}", uid))
        conn.commit()
        cursor.close()
        conn.close()
        return

    # SQLite table creation
    cursor = conn.cursor()
    cursor.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT CHECK(role IN ('poster', 'worker', 'admin')) NOT NULL,
            user_code TEXT UNIQUE,
            skills TEXT,
            lat REAL,
            lng REAL,
            avg_rating REAL DEFAULT 0,
            total_tasks INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            poster_id INTEGER REFERENCES users(id),
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            category TEXT,
            suggested_price_min REAL,
            suggested_price_max REAL,
            budget REAL NOT NULL,
            radius_km REAL DEFAULT 5,
            lat REAL NOT NULL,
            lng REAL NOT NULL,
            status TEXT DEFAULT 'open',
            photo_path TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS bids (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            task_id INTEGER REFERENCES tasks(id),
            worker_id INTEGER REFERENCES users(id),
            amount REAL NOT NULL,
            message TEXT,
            match_score REAL,
            status TEXT DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS ratings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            rater_id INTEGER REFERENCES users(id),
            ratee_id INTEGER REFERENCES users(id),
            task_id INTEGER REFERENCES tasks(id),
            score INTEGER CHECK(score BETWEEN 1 AND 5),
            comment TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS favorite_workers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            poster_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            worker_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(poster_id, worker_id)
        );

        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            room_id TEXT NOT NULL,
            sender_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            recipient_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
            task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    """)

    # Check and migrate users table constraint if it was created previously with only ('poster', 'worker')
    cursor.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'")
    row = cursor.fetchone()
    if row and "'admin'" not in row[0]:
        cursor.execute("PRAGMA foreign_keys=OFF")
        cursor.execute("""
            CREATE TABLE users_migrated (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT CHECK(role IN ('poster', 'worker', 'admin')) NOT NULL,
                skills TEXT,
                lat REAL,
                lng REAL,
                avg_rating REAL DEFAULT 0,
                total_tasks INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        cursor.execute("INSERT INTO users_migrated SELECT * FROM users")
        cursor.execute("DROP TABLE users")
        cursor.execute("ALTER TABLE users_migrated RENAME TO users")
        cursor.execute("PRAGMA foreign_keys=ON")

    # Add user_code column if migrating from older SQLite database and backfill
    cursor.execute("PRAGMA table_info(users)")
    cols = [col[1] for col in cursor.fetchall()]
    if "user_code" not in cols:
        cursor.execute("ALTER TABLE users ADD COLUMN user_code TEXT")
        cursor.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_user_code ON users(user_code)")

    cursor.execute("SELECT id FROM users WHERE user_code IS NULL")
    for (uid,) in cursor.fetchall():
        cursor.execute("UPDATE users SET user_code = ? WHERE id = ?", (f"KD-{uid:04d}", uid))

    conn.commit()
    conn.close()


def query_db(query, args=(), one=False):
    """Execute a SELECT query and return results as list of dicts (or single dict if one=True)."""
    conn = get_db()

    if is_postgres():
        pg_query = query.replace('?', '%s')
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(pg_query, args)
        rows = cursor.fetchall()
        cursor.close()
        conn.close()
        result = [dict(row) for row in rows]
        if one:
            return result[0] if result else None
        return result

    cursor = conn.execute(query, args)
    rows = cursor.fetchall()
    conn.close()
    result = [dict(row) for row in rows]
    if one:
        return result[0] if result else None
    return result


def execute_db(query, args=()):
    """Execute an INSERT/UPDATE/DELETE and return lastrowid / generated id."""
    conn = get_db()

    if is_postgres():
        pg_query = query.replace('?', '%s')
        stripped = pg_query.strip()
        is_insert = stripped.upper().startswith("INSERT")
        
        # If it's an insert, automatically append RETURNING id to capture the generated ID
        if is_insert and "RETURNING" not in stripped.upper():
            pg_query = f"{stripped} RETURNING id"

        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(pg_query, args)
        conn.commit()

        lastrowid = None
        if is_insert:
            row = cursor.fetchone()
            if row and 'id' in row:
                lastrowid = row['id']

        cursor.close()
        conn.close()
        return lastrowid

    cursor = conn.execute(query, args)
    conn.commit()
    lastrowid = cursor.lastrowid
    conn.close()
    return lastrowid
