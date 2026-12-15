from typing import Any, Optional
from database import get_db


def find_categories() -> list[dict[str, Any]]:
    db = get_db()
    cursor = db.execute("SELECT id, name, created_at FROM categories ORDER BY name ASC")
    return [dict(row) for row in cursor.fetchall()]


def find_category_by_id(category_id: int) -> Optional[dict[str, Any]]:
    db = get_db()
    cursor = db.execute(
        "SELECT id, name, created_at FROM categories WHERE id = ?", (category_id,)
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def create_category(name: str) -> dict[str, Any]:
    db = get_db()
    cursor = db.execute("INSERT INTO categories (name) VALUES (?)", (name.strip(),))
    db.commit()
    inserted_id = cursor.lastrowid
    cat = find_category_by_id(inserted_id)
    if cat is None:
        raise RuntimeError("Gagal mengambil kategori setelah disimpan")
    return cat


def delete_category(category_id: int) -> bool:
    db = get_db()
    cursor = db.execute("DELETE FROM categories WHERE id = ?", (category_id,))
    db.commit()
    return cursor.rowcount > 0
