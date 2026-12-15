from flask import Blueprint, request, jsonify
from repositories import category_repo
from utils.errors import AppError

category_bp = Blueprint("categories", __name__)


@category_bp.route("", methods=["GET"])
def get_categories():
    categories = category_repo.find_categories()
    return jsonify({"data": categories}), 200


@category_bp.route("", methods=["POST"])
def create_category():
    body = request.get_json(silent=True) or {}
    name = body.get("name")
    if not name or not isinstance(name, str) or not name.strip():
        raise AppError("Nama kategori tidak boleh kosong", 400, "VALIDATION_ERROR")
    cat = category_repo.create_category(name.strip())
    return jsonify({"data": cat}), 201


@category_bp.route("/<int:category_id>", methods=["DELETE"])
def delete_category(category_id: int):
    cat = category_repo.find_category_by_id(category_id)
    if not cat:
        raise AppError(
            f"Kategori dengan ID {category_id} tidak ditemukan",
            404,
            "CATEGORY_NOT_FOUND",
        )
    category_repo.delete_category(category_id)
    return jsonify({"data": {"message": f"Kategori #{category_id} berhasil dihapus"}}), 200
