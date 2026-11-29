from flask import Blueprint, jsonify

from app.api.v1.deps import token_required
from app.api.v1.firestore_errors import firestore_error_response
from app.api.v1.json_utils import get_json_object
from app.services.firestore_service import (
    FirestoreConfigurationError,
    FirestoreExerciseAlreadyExists,
    FirestoreRecordNotFound,
    FirestoreUnavailableError,
    delete_user_exercises,
    get_user_exercise_library,
    save_user_exercise,
)

exercises_bp = Blueprint("exercises", __name__)

MAX_BULK_DELETE = 400


def _validate_custom_exercise(data: dict) -> tuple[dict | None, str | None]:
    allowed_fields = {"name", "sets", "reps", "rpe", "focus_areas"}
    if not data or data.keys() - allowed_fields:
        return None, "Exercise fields are missing or invalid."

    name = data.get("name")
    if not isinstance(name, str) or not name.strip() or len(name.strip()) > 120:
        return None, "Exercise name must contain 1–120 characters."

    sets = data.get("sets")
    if isinstance(sets, bool) or not isinstance(sets, int) or sets < 1:
        return None, "Sets must be a positive whole number."

    reps = data.get("reps")
    if not isinstance(reps, str) or not reps.strip() or len(reps.strip()) > 40:
        return None, "Reps must contain 1–40 characters."

    rpe = data.get("rpe", 7)
    if isinstance(rpe, bool) or not isinstance(rpe, int) or not 1 <= rpe <= 10:
        return None, "RPE must be a whole number from 1 to 10."

    raw_focus_areas = data.get("focus_areas", [])
    if (
        not isinstance(raw_focus_areas, list)
        or len(raw_focus_areas) > 8
        or any(
            not isinstance(focus, str)
            or not focus.strip()
            or len(focus.strip()) > 80
            for focus in raw_focus_areas
        )
    ):
        return None, "Focus areas must be a list of up to 8 text values."

    focus_areas = list(dict.fromkeys(focus.strip() for focus in raw_focus_areas))
    return {
        "name": name.strip(),
        "sets": sets,
        "reps": reps.strip(),
        "rpe": rpe,
        "focus_areas": focus_areas,
    }, None


@exercises_bp.route("/library", methods=["GET"])
@token_required
def list_exercise_library(current_user):
    try:
        exercises = get_user_exercise_library(current_user.id)
        return jsonify({"exercises": exercises}), 200
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@exercises_bp.route("/library", methods=["POST"])
@token_required
def add_custom_exercise(current_user):
    exercise_data, error = _validate_custom_exercise(get_json_object())
    if error:
        return jsonify({"error": error}), 400
    if exercise_data is None:
        return jsonify({"error": "Exercise data is invalid."}), 400

    try:
        exercise = save_user_exercise(current_user.id, exercise_data)
        return jsonify({"exercise": exercise}), 201
    except FirestoreExerciseAlreadyExists as error:
        return jsonify({"error": str(error)}), 409
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@exercises_bp.route("/library", methods=["DELETE"])
@token_required
def remove_exercises(current_user):
    data = get_json_object()
    document_ids = data.get("ids")
    if (
        set(data) != {"ids"}
        or not isinstance(document_ids, list)
        or not 1 <= len(document_ids) <= MAX_BULK_DELETE
        or any(
            not isinstance(document_id, str)
            or not document_id.strip()
            or "/" in document_id
            for document_id in document_ids
        )
    ):
        return jsonify(
            {"error": f"Provide between 1 and {MAX_BULK_DELETE} valid exercise IDs."}
        ), 400

    try:
        deleted_count = delete_user_exercises(current_user.id, document_ids)
        return jsonify({"deleted_count": deleted_count}), 200
    except FirestoreRecordNotFound as error:
        return firestore_error_response(error)
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)
