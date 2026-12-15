import sqlite3
from typing import Any, Optional
from database import get_db


def insert_transaction(
    conn: sqlite3.Connection,
    code: str,
    total: int,
    paid_amount: int,
    change: int,
) -> int:
    cursor = conn.execute(
        "INSERT INTO transactions (code, total, paid_amount, change) VALUES (?, ?, ?, ?)",
        (code, total, paid_amount, change),
    )
    return int(cursor.lastrowid)


def insert_transaction_item(
    conn: sqlite3.Connection,
    transaction_id: int,
    product_id: Optional[int],
    quantity: int,
    price: int,
    subtotal: int,
) -> int:
    cursor = conn.execute(
        """
        INSERT INTO transaction_items (transaction_id, product_id, quantity, price, subtotal)
        VALUES (?, ?, ?, ?, ?)
        """,
        (transaction_id, product_id, quantity, price, subtotal),
    )
    return int(cursor.lastrowid)


def find_transaction_by_id(transaction_id: int) -> Optional[dict[str, Any]]:
    db = get_db()
    tx_cursor = db.execute(
        """
        SELECT id, code, total, paid_amount, change, created_at
        FROM transactions
        WHERE id = ?
        """,
        (transaction_id,),
    )
    tx_row = tx_cursor.fetchone()
    if not tx_row:
        return None

    items_cursor = db.execute(
        """
        SELECT 
            ti.id,
            ti.transaction_id,
            ti.product_id,
            p.name AS product_name,
            ti.quantity,
            ti.price,
            ti.subtotal,
            ti.created_at
        FROM transaction_items ti
        LEFT JOIN products p ON ti.product_id = p.id
        WHERE ti.transaction_id = ?
        ORDER BY ti.id ASC
        """,
        (transaction_id,),
    )
    items = [dict(row) for row in items_cursor.fetchall()]

    tx_data = dict(tx_row)
    tx_data["items"] = items
    return tx_data


def find_transactions() -> list[dict[str, Any]]:
    db = get_db()
    cursor = db.execute(
        """
        SELECT id, code, total, paid_amount, change, created_at
        FROM transactions
        ORDER BY id DESC
        """
    )
    return [dict(row) for row in cursor.fetchall()]
