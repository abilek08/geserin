import sqlite3
from typing import Any, Optional
from database import get_db


def row_to_dict(row: sqlite3.Row | None) -> Optional[dict[str, Any]]:
    if row is None:
        return None
    return dict(row)


def find_products() -> list[dict[str, Any]]:
    db = get_db()
    cursor = db.execute(
        """
        SELECT 
            p.id,
            p.category_id,
            c.name AS category_name,
            p.name,
            p.price,
            p.stock,
            p.created_at,
            p.updated_at
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        ORDER BY p.id ASC
        """
    )
    return [dict(row) for row in cursor.fetchall()]


def find_product_by_id(product_id: int) -> Optional[dict[str, Any]]:
    db = get_db()
    cursor = db.execute(
        """
        SELECT 
            p.id,
            p.category_id,
            c.name AS category_name,
            p.name,
            p.price,
            p.stock,
            p.created_at,
            p.updated_at
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.id = ?
        """,
        (product_id,),
    )
    row = cursor.fetchone()
    return row_to_dict(row)


def create_product(
    name: str,
    price: int,
    stock: int = 0,
    category_id: Optional[int] = None,
) -> dict[str, Any]:
    db = get_db()
    cursor = db.execute(
        "INSERT INTO products (category_id, name, price, stock) VALUES (?, ?, ?, ?)",
        (category_id, name, price, stock),
    )
    db.commit()
    inserted_id = cursor.lastrowid
    product = find_product_by_id(inserted_id)
    if product is None:
        raise RuntimeError("Gagal mengambil data produk setelah disimpan")
    return product


def update_product(
    product_id: int,
    name: str,
    price: int,
    stock: int,
    category_id: Optional[int] = None,
) -> Optional[dict[str, Any]]:
    db = get_db()
    cursor = db.execute(
        """
        UPDATE products 
        SET name = ?, price = ?, stock = ?, category_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        """,
        (name, price, stock, category_id, product_id),
    )
    db.commit()
    if cursor.rowcount == 0:
        return None
    return find_product_by_id(product_id)


def delete_product(product_id: int) -> bool:
    db = get_db()
    cursor = db.execute("DELETE FROM products WHERE id = ?", (product_id,))
    db.commit()
    return cursor.rowcount > 0


def decrease_product_stock(
    conn: sqlite3.Connection, product_id: int, quantity: int
) -> bool:
    cursor = conn.execute(
        """
        UPDATE products 
        SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ? AND stock >= ?
        """,
        (quantity, product_id, quantity),
    )
    return cursor.rowcount > 0
