from flask import Blueprint, request, jsonify
from app.api.v1.deps import token_required
from app.services.firestore_service import (
    save_workout_log,
    get_user_workouts,
    save_nutrition_log,
    get_user_nutrition
)

tracking_bp = Blueprint("tracking", __name__)


# --- Treenit ---

@tracking_bp.route("/workouts", methods=["POST"])
@token_required
def add_workout(current_user):
    data = request.get_json() or {}
    if not data.get("exercise") or data.get("weight") is None or data.get("reps") is None:
        return jsonify({"error": "Kentät 'exercise', 'weight' ja 'reps' ovat pakollisia."}), 400

    try:
        saved = save_workout_log(current_user.id, data)
        return jsonify({"message": "Treeni tallennettu onnistuneesti!", "workout": saved}), 201
    except Exception as e:
        return jsonify({"error": f"Tallennusvirhe: {str(e)}"}), 500


@tracking_bp.route("/workouts", methods=["GET"])
@token_required
def list_workouts(current_user):
    try:
        workouts = get_user_workouts(current_user.id)
        return jsonify({"workouts": workouts}), 200
    except Exception as e:
        return jsonify({"error": f"Hakuvirhe: {str(e)}"}), 500


# --- Ravinto ---

@tracking_bp.route("/nutrition", methods=["POST"])
@token_required
def add_nutrition(current_user):
    data = request.get_json() or {}
    if not data.get("meal_name") or data.get("calories") is None:
        return jsonify({"error": "Kentät 'meal_name' ja 'calories' ovat pakollisia."}), 400

    try:
        saved = save_nutrition_log(current_user.id, data)
        return jsonify({"message": "Ateria tallennettu onnistuneesti!", "nutrition": saved}), 201
    except Exception as e:
        return jsonify({"error": f"Tallennusvirhe: {str(e)}"}), 500


@tracking_bp.route("/nutrition", methods=["GET"])
@token_required
def list_nutrition(current_user):
    try:
        entries = get_user_nutrition(current_user.id)
        return jsonify({"nutrition": entries}), 200
    except Exception as e:
        return jsonify({"error": f"Hakuvirhe: {str(e)}"}), 500