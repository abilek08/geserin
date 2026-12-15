from flask import Blueprint, request, jsonify
from services import product_service

product_bp = Blueprint("products", __name__)


@product_bp.route("", methods=["GET"])
def get_products():
    products = product_service.get_all_products()
    return jsonify({"data": products}), 200


@product_bp.route("/<int:product_id>", methods=["GET"])
def get_product(product_id: int):
    product = product_service.get_product_by_id(product_id)
    return jsonify({"data": product}), 200


@product_bp.route("", methods=["POST"])
def create_product():
    body = request.get_json(silent=True) or {}
    product = product_service.create_product(body)
    return jsonify({"data": product}), 201


@product_bp.route("/<int:product_id>", methods=["PUT", "PATCH"])
def update_product(product_id: int):
    body = request.get_json(silent=True) or {}
    product = product_service.update_product(product_id, body)
    return jsonify({"data": product}), 200


@product_bp.route("/<int:product_id>", methods=["DELETE"])
def delete_product(product_id: int):
    product_service.delete_product(product_id)
    return jsonify({"data": {"message": f"Produk #{product_id} berhasil dihapus"}}), 200
