import os
import sqlite3
from pathlib import Path
from typing import Callable, TypeVar, Any
from flask import g

DB_PATH = os.environ.get("DB_PATH", str(Path(__file__).parent / "database.db"))
SCHEMA_PATH = Path(__file__).parent / "schema.sql"

T = TypeVar("T")


def get_db() -> sqlite3.Connection:
    """Mengambil koneksi database per-request dari Flask application context."""
    if "db" not in g:
        db = sqlite3.connect(DB_PATH, timeout=20.0, check_same_thread=False)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA journal_mode = WAL;")
        db.execute("PRAGMA foreign_keys = ON;")
        g.db = db
    return g.db


def close_db(e: Any = None) -> None:
    """Menutup koneksi database pada akhir request."""
    db = g.pop("db", None)
    if db is not None:
        db.close()


def run_migrations(custom_db_path: str | None = None) -> None:
    """Menjalankan file schema.sql untuk inisialisasi tabel."""
    target_path = custom_db_path or DB_PATH
    Path(target_path).parent.mkdir(parents=True, exist_ok=True)

    with sqlite3.connect(target_path) as conn:
        conn.execute("PRAGMA journal_mode = WAL;")
        conn.execute("PRAGMA foreign_keys = ON;")
        if not SCHEMA_PATH.exists():
            raise FileNotFoundError(f"Schema file not found at: {SCHEMA_PATH}")
        with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
            conn.executescript(f.read())


def run_transaction(action: Callable[[sqlite3.Connection], T]) -> T:
    """
    Menjalankan blok aksi di dalam transaksi SQLite secara atomic.
    Menggunakan BEGIN IMMEDIATE untuk mencegah konflik write saat concurrency.
    """
    db = get_db()
    db.execute("BEGIN IMMEDIATE;")
    try:
        result = action(db)
        db.commit()
        return result
    except Exception:
        db.rollback()
        raise
