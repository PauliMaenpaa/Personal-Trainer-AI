from flask import Blueprint, jsonify
from app.api.v1.deps import token_required

users_bp = Blueprint("users", __name__)

@users_bp.route("/me", methods=["GET"])
@token_required
def get_current_user_profile(current_user):
    """Palauttaa kirjautuneen käyttäjän omat tiedot."""
    return jsonify({
        "message": "Tervetuloa!",
        "user": current_user.to_dict()
    }), 200