from flask import Blueprint, request, jsonify
from services import transaction_service

transaction_bp = Blueprint("transactions", __name__)


@transaction_bp.route("", methods=["POST"])
def checkout():
    body = request.get_json(silent=True) or {}
    receipt = transaction_service.checkout(body)
    return jsonify({"data": receipt}), 201


@transaction_bp.route("", methods=["GET"])
def get_transactions():
    transactions = transaction_service.get_transactions()
    return jsonify({"data": transactions}), 200


@transaction_bp.route("/<int:transaction_id>", methods=["GET"])
def get_transaction_by_id(transaction_id: int):
    receipt = transaction_service.get_transaction_receipt(transaction_id)
    return jsonify({"data": receipt}), 200
