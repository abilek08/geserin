from typing import Any, Optional
from repositories import product_repo, category_repo
from utils.errors import AppError


def get_all_products() -> list[dict[str, Any]]:
    return product_repo.find_products()


def get_product_by_id(product_id: int) -> dict[str, Any]:
    product = product_repo.find_product_by_id(product_id)
    if not product:
        raise AppError(
            f"Produk dengan ID {product_id} tidak ditemukan", 404, "PRODUCT_NOT_FOUND"
        )
    return product


def create_product(data: dict[str, Any]) -> dict[str, Any]:
    name = data.get("name")
    if not name or not isinstance(name, str) or not name.strip():
        raise AppError("Nama produk tidak boleh kosong", 400, "VALIDATION_ERROR")

    try:
        price = int(data.get("price"))
        if price < 0:
            raise ValueError()
    except (TypeError, ValueError):
        raise AppError("Harga harus berupa bilangan bulat >= 0", 400, "VALIDATION_ERROR")

    stock = data.get("stock", 0)
    try:
        stock = int(stock)
        if stock < 0:
            raise ValueError()
    except (TypeError, ValueError):
        raise AppError("Stok harus berupa bilangan bulat >= 0", 400, "VALIDATION_ERROR")

    category_id = data.get("category_id") or data.get("categoryId")
    if category_id is not None:
        try:
            category_id = int(category_id)
            if not category_repo.find_category_by_id(category_id):
                raise AppError(
                    f"Kategori dengan ID {category_id} tidak ditemukan",
                    404,
                    "CATEGORY_NOT_FOUND",
                )
        except ValueError:
            raise AppError("ID Kategori tidak valid", 400, "VALIDATION_ERROR")

    return product_repo.create_product(
        name=name.strip(),
        price=price,
        stock=stock,
        category_id=category_id,
    )


def update_product(product_id: int, data: dict[str, Any]) -> dict[str, Any]:
    existing = get_product_by_id(product_id)

    name = data.get("name", existing["name"])
    if not name or not isinstance(name, str) or not name.strip():
        raise AppError("Nama produk tidak boleh kosong", 400, "VALIDATION_ERROR")

    try:
        price = int(data.get("price", existing["price"]))
        if price < 0:
            raise ValueError()
    except (TypeError, ValueError):
        raise AppError("Harga harus berupa bilangan bulat >= 0", 400, "VALIDATION_ERROR")

    try:
        stock = int(data.get("stock", existing["stock"]))
        if stock < 0:
            raise ValueError()
    except (TypeError, ValueError):
        raise AppError("Stok harus berupa bilangan bulat >= 0", 400, "VALIDATION_ERROR")

    category_id = data.get("category_id", existing["category_id"])
    if category_id is not None:
        try:
            category_id = int(category_id)
            if not category_repo.find_category_by_id(category_id):
                raise AppError(
                    f"Kategori dengan ID {category_id} tidak ditemukan",
                    404,
                    "CATEGORY_NOT_FOUND",
                )
        except ValueError:
            raise AppError("ID Kategori tidak valid", 400, "VALIDATION_ERROR")

    updated = product_repo.update_product(
        product_id=product_id,
        name=name.strip(),
        price=price,
        stock=stock,
        category_id=category_id,
    )
    if not updated:
        raise AppError(
            f"Produk dengan ID {product_id} tidak ditemukan", 404, "PRODUCT_NOT_FOUND"
        )
    return updated


def delete_product(product_id: int) -> None:
    get_product_by_id(product_id)
    product_repo.delete_product(product_id)
