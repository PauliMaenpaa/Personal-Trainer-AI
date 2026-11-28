import os

from flask import Blueprint, jsonify

from app.api.v1.json_utils import get_json_object
from app.services.auth_service import authenticate_user, register_user

auth_bp = Blueprint("auth", __name__)

@auth_bp.route("/register", methods=["POST"])
def register():
    data = get_json_object()
    registration_code = os.getenv("REGISTRATION_CODE")
    if not registration_code or data.get("inviteCode") != registration_code:
        return jsonify({"error": "Virheellinen rekisteröintikoodi"}), 403

    email = data.get("email")
    password = data.get("password")
    first_name = data.get("first_name")
    last_name = data.get("last_name")

    if not email or not password:
        return jsonify({"error": "Sähköposti ja salasana vaaditaan."}), 400

    _, error = register_user(email, password, first_name, last_name)
    if error:
        return jsonify({"error": error}), 400

    session, error = authenticate_user(email, password)
    if error:
        return jsonify({"error": error}), 500

    return jsonify({"message": "Käyttäjä luotu onnistuneesti!", **session}), 201

@auth_bp.route("/login", methods=["POST"])
def login():
    data = get_json_object()
    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"error": "Sähköposti ja salasana vaaditaan."}), 400

    result, error = authenticate_user(email, password)
    if error:
        return jsonify({"error": error}), 401

    return jsonify(result), 200