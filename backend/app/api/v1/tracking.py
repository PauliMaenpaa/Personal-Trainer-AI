import math

from flask import Blueprint, jsonify

from app.api.v1.deps import token_required
from app.api.v1.firestore_errors import firestore_error_response
from app.api.v1.json_utils import get_json_object
from app.services.firestore_service import (
    FirestoreConfigurationError,
    FirestoreRecordNotFound,
    FirestoreUnavailableError,
    delete_nutrition_log,
    delete_workout_log,
    get_user_nutrition,
    get_user_workouts,
    save_nutrition_log,
    save_workout_log,
    update_nutrition_log,
    update_workout_log,
)

tracking_bp = Blueprint("tracking", __name__)

WORKOUT_FIELDS = {"exercise", "weight", "reps", "sets", "rpe", "notes"}
NUTRITION_FIELDS = {
    "meal_name",
    "description",
    "calories",
    "protein_g",
    "carbs_g",
    "fat_g",
}


def _is_number(value) -> bool:
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(value)
    )


def _validate_workout(data: dict, partial: bool = False) -> str | None:
    if not data:
        return "Lisättävät tiedot puuttuvat."
    if data.keys() - WORKOUT_FIELDS:
        return "Pyyntö sisältää tuntemattomia treenikenttiä."

    required = {"exercise", "weight", "reps"}
    if not partial and required - data.keys():
        return "Kentät 'exercise', 'weight' ja 'reps' ovat pakollisia."
    if "exercise" in data and (
        not isinstance(data["exercise"], str) or not data["exercise"].strip()
    ):
        return "Liikkeen nimi ei voi olla tyhjä."
    if "weight" in data and (
        not _is_number(data["weight"]) or data["weight"] < 0
    ):
        return "Painon tulee olla nollaa suurempi tai yhtä suuri."
    for field in ("reps", "sets"):
        if field in data and not (field == "sets" and data[field] is None) and (
            not isinstance(data[field], int)
            or isinstance(data[field], bool)
            or data[field] < 1
        ):
            return f"Kentän '{field}' tulee olla positiivinen kokonaisluku."
    if "rpe" in data and data["rpe"] is not None and (
        not _is_number(data["rpe"]) or not 1 <= data["rpe"] <= 10
    ):
        return "RPE-arvon tulee olla välillä 1–10."
    if "notes" in data and not isinstance(data["notes"], str):
        return "Muistiinpanojen tulee olla tekstiä."
    return None


def _validate_nutrition(data: dict, partial: bool = False) -> str | None:
    if not data:
        return "Lisättävät tiedot puuttuvat."
    if data.keys() - NUTRITION_FIELDS:
        return "Pyyntö sisältää tuntemattomia ravintokenttiä."
    if not partial and {"meal_name", "calories"} - data.keys():
        return "Kentät 'meal_name' ja 'calories' ovat pakollisia."
    if "meal_name" in data and (
        not isinstance(data["meal_name"], str) or not data["meal_name"].strip()
    ):
        return "Aterian nimi ei voi olla tyhjä."
    if "description" in data and not isinstance(data["description"], str):
        return "Aterian kuvauksen tulee olla tekstiä."
    for field in ("calories", "protein_g", "carbs_g", "fat_g"):
        if field in data and (not _is_number(data[field]) or data[field] < 0):
            return f"Kentän '{field}' tulee olla nollaa suurempi tai yhtä suuri."
    return None


@tracking_bp.route("/workouts", methods=["POST"])
@token_required
def add_workout(current_user):
    data = get_json_object()
    error = _validate_workout(data)
    if error:
        return jsonify({"error": error}), 400

    try:
        saved = save_workout_log(current_user.id, data)
        return jsonify({"workout": saved}), 201
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@tracking_bp.route("/workouts", methods=["GET"])
@token_required
def list_workouts(current_user):
    try:
        return jsonify({"workouts": get_user_workouts(current_user.id)}), 200
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@tracking_bp.route("/workouts/<document_id>", methods=["PATCH"])
@token_required
def edit_workout(current_user, document_id):
    changes = get_json_object()
    error = _validate_workout(changes, partial=True)
    if error:
        return jsonify({"error": error}), 400

    try:
        workout = update_workout_log(current_user.id, document_id, changes)
        return jsonify({"workout": workout}), 200
    except FirestoreRecordNotFound as error:
        return firestore_error_response(error)
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@tracking_bp.route("/workouts/<document_id>", methods=["DELETE"])
@token_required
def remove_workout(current_user, document_id):
    try:
        delete_workout_log(current_user.id, document_id)
        return jsonify({"message": "Treeni poistettu."}), 200
    except FirestoreRecordNotFound as error:
        return firestore_error_response(error)
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@tracking_bp.route("/nutrition", methods=["POST"])
@token_required
def add_nutrition(current_user):
    data = get_json_object()
    error = _validate_nutrition(data)
    if error:
        return jsonify({"error": error}), 400

    try:
        saved = save_nutrition_log(current_user.id, data)
        return jsonify({"nutrition": saved}), 201
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@tracking_bp.route("/nutrition", methods=["GET"])
@token_required
def list_nutrition(current_user):
    try:
        return jsonify({"nutrition": get_user_nutrition(current_user.id)}), 200
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@tracking_bp.route("/nutrition/<document_id>", methods=["PATCH"])
@token_required
def edit_nutrition(current_user, document_id):
    changes = get_json_object()
    error = _validate_nutrition(changes, partial=True)
    if error:
        return jsonify({"error": error}), 400

    try:
        nutrition = update_nutrition_log(current_user.id, document_id, changes)
        return jsonify({"nutrition": nutrition}), 200
    except FirestoreRecordNotFound as error:
        return firestore_error_response(error)
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@tracking_bp.route("/nutrition/<document_id>", methods=["DELETE"])
@token_required
def remove_nutrition(current_user, document_id):
    try:
        delete_nutrition_log(current_user.id, document_id)
        return jsonify({"message": "Ateria poistettu."}), 200
    except FirestoreRecordNotFound as error:
        return firestore_error_response(error)
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)
