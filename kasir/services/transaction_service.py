import datetime
import random
from typing import Any
from database import run_transaction
from repositories import product_repo, transaction_repo
from utils.errors import AppError


def generate_transaction_code() -> str:
    now_str = datetime.datetime.now().strftime("%Y%m%d")
    random_part = random.randint(1000, 9999)
    return f"TRX-{now_str}-{random_part}"


def checkout(data: dict[str, Any]) -> dict[str, Any]:
    paid_amount = data.get("paidAmount")
    if paid_amount is None:
        paid_amount = data.get("paid_amount")

    try:
        paid_amount = int(paid_amount)
        if paid_amount < 0:
            raise ValueError()
    except (TypeError, ValueError):
        raise AppError(
            "paidAmount harus berupa bilangan bulat >= 0", 400, "VALIDATION_ERROR"
        )

    items_data = data.get("items")
    if not isinstance(items_data, list) or len(items_data) == 0:
        raise AppError(
            "Transaksi minimal harus memiliki 1 item", 400, "VALIDATION_ERROR"
        )

    # 1. Konsolidasi item jika terdapat productId yang sama di request
    consolidated_items: dict[int, int] = {}
    for item in items_data:
        product_id = item.get("productId") or item.get("product_id")
        quantity = item.get("quantity")

        try:
            product_id = int(product_id)
            quantity = int(quantity)
            if quantity <= 0:
                raise ValueError()
        except (TypeError, ValueError):
            raise AppError(
                "Item harus memiliki productId valid dan quantity > 0",
                400,
                "VALIDATION_ERROR",
            )

        consolidated_items[product_id] = (
            consolidated_items.get(product_id, 0) + quantity
        )

    # 2. Validasi ketersediaan produk dan hitung subtotal
    prepared_items = []
    calculated_total = 0

    for product_id, quantity in consolidated_items.items():
        product = product_repo.find_product_by_id(product_id)
        if not product:
            raise AppError(
                f"Produk dengan ID {product_id} tidak ditemukan",
                404,
                "PRODUCT_NOT_FOUND",
            )

        if product["stock"] < quantity:
            raise AppError(
                f"Stok produk '{product['name']}' tidak mencukupi (sisa: {product['stock']}, diminta: {quantity})",
                409,
                "INSUFFICIENT_STOCK",
            )

        subtotal = product["price"] * quantity
        calculated_total += subtotal

        prepared_items.append(
            {
                "productId": product_id,
                "name": product["name"],
                "price": product["price"],
                "quantity": quantity,
                "subtotal": subtotal,
            }
        )

    # 3. Validasi pembayaran
    if paid_amount < calculated_total:
        raise AppError(
            f"Nominal pembayaran kurang. Total: {calculated_total}, Dibayar: {paid_amount}",
            400,
            "INSUFFICIENT_PAYMENT",
        )

    change = paid_amount - calculated_total
    code = generate_transaction_code()

    # 4. Eksekusi database transaction secara atomic
    def _execute_tx(conn):
        for item in prepared_items:
            stock_updated = product_repo.decrease_product_stock(
                conn, item["productId"], item["quantity"]
            )
            if not stock_updated:
                raise AppError(
                    f"Gagal memotong stok produk '{item['name']}' karena stok telah berubah",
                    409,
                    "INSUFFICIENT_STOCK",
                )

        tx_id = transaction_repo.insert_transaction(
            conn=conn,
            code=code,
            total=calculated_total,
            paid_amount=paid_amount,
            change=change,
        )

        receipt_items = []
        for item in prepared_items:
            item_id = transaction_repo.insert_transaction_item(
                conn=conn,
                transaction_id=tx_id,
                product_id=item["productId"],
                quantity=item["quantity"],
                price=item["price"],
                subtotal=item["subtotal"],
            )
            receipt_items.append(
                {
                    "id": item_id,
                    "productId": item["productId"],
                    "name": item["name"],
                    "price": item["price"],
                    "quantity": item["quantity"],
                    "subtotal": item["subtotal"],
                }
            )

        return {
            "id": tx_id,
            "code": code,
            "total": calculated_total,
            "paidAmount": paid_amount,
            "change": change,
            "createdAt": datetime.datetime.now().isoformat(),
            "items": receipt_items,
        }

    created_receipt = run_transaction(_execute_tx)
    return created_receipt


def get_transaction_receipt(transaction_id: int) -> dict[str, Any]:
    tx = transaction_repo.find_transaction_by_id(transaction_id)
    if not tx:
        raise AppError(
            f"Transaksi dengan ID {transaction_id} tidak ditemukan",
            404,
            "TRANSACTION_NOT_FOUND",
        )

    items = [
        {
            "id": it["id"],
            "productId": it["product_id"] or 0,
            "name": it["product_name"] or "Produk Dihapus",
            "price": it["price"],
            "quantity": it["quantity"],
            "subtotal": it["subtotal"],
        }
        for it in tx["items"]
    ]

    return {
        "id": tx["id"],
        "code": tx["code"],
        "total": tx["total"],
        "paidAmount": tx["paid_amount"],
        "change": tx["change"],
        "createdAt": tx["created_at"],
        "items": items,
    }


def get_transactions() -> list[dict[str, Any]]:
    return transaction_repo.find_transactions()
