from flask import Blueprint, request, jsonify
from app.services.auth_service import register_user, authenticate_user

auth_bp = Blueprint("auth", __name__)

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")
    first_name = data.get("first_name")
    last_name = data.get("last_name")

    if not email or not password:
        return jsonify({"error": "Sähköposti ja salasana vaaditaan."}), 400

    user, error = register_user(email, password, first_name, last_name)
    if error:
        return jsonify({"error": error}), 400

    return jsonify({"message": "Käyttäjä luotu onnistuneesti!", "user": user.to_dict()}), 201

@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"error": "Sähköposti ja salasana vaaditaan."}), 400

    result, error = authenticate_user(email, password)
    if error:
        return jsonify({"error": error}), 401

    return jsonify(result), 200