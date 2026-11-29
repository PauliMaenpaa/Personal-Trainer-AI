from flask import Blueprint, jsonify

from app.api.v1.deps import token_required
from app.api.v1.firestore_errors import firestore_error_response
from app.api.v1.json_utils import get_json_object
from app.services.ai_service import AIServiceError, generate_workout_plan
from app.services.firestore_service import (
    FirestoreConfigurationError,
    FirestoreRecordNotFound,
    FirestoreUnavailableError,
    delete_workout_plan,
    get_user_workout_plans,
    save_workout_plan,
    set_workout_plan_completion,
    update_workout_plan,
)

workouts_bp = Blueprint("workouts", __name__)


@workouts_bp.route("/generate", methods=["POST"])
@token_required
def generate_plan(current_user):
    data = get_json_object()
    goal = data.get("goal")
    fitness_level = data.get("fitness_level", "keskitaso")
    limitations = data.get("limitations", "")
    raw_days = data.get("days_per_week", 3)

    if not isinstance(goal, str) or not goal.strip():
        return jsonify({"error": "Kenttä 'goal' (tavoite) on pakollinen."}), 400
    if not isinstance(fitness_level, str) or not fitness_level.strip():
        return jsonify({"error": "Fitness level -kentän tulee olla tekstiä."}), 400
    if not isinstance(limitations, str):
        return jsonify({"error": "Limitations-kentän tulee olla tekstiä."}), 400
    if (
        isinstance(raw_days, bool)
        or not isinstance(raw_days, int)
        or not 1 <= raw_days <= 7
    ):
        return jsonify({"error": "'days_per_week' tulee olla kokonaisluku 1–7."}), 400

    try:
        plan = generate_workout_plan(
            goal=goal.strip(),
            fitness_level=fitness_level.strip(),
            days_per_week=raw_days,
            limitations=limitations.strip(),
        )
    except AIServiceError as error:
        return jsonify({"error": str(error)}), error.status_code

    try:
        saved_plan = save_workout_plan(current_user.id, plan)
        return jsonify({"plan_record": saved_plan}), 201
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@workouts_bp.route("/my-plans", methods=["GET"])
@token_required
def list_my_plans(current_user):
    try:
        plans = get_user_workout_plans(current_user.id)
        return jsonify({"workout_plans": plans}), 200
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@workouts_bp.route("/my-plans/<document_id>", methods=["PATCH"])
@token_required
def edit_my_plan(current_user, document_id):
    changes = get_json_object()
    allowed_fields = {"goal", "fitness_level", "days_per_week", "schedule"}
    if not changes or changes.keys() - allowed_fields:
        return jsonify({"error": "Päivitettävät ohjelmakentät ovat virheelliset."}), 400
    if "goal" in changes and (
        not isinstance(changes["goal"], str) or not changes["goal"].strip()
    ):
        return jsonify({"error": "Tavoitteen tulee olla tekstiä."}), 400
    if "fitness_level" in changes and (
        not isinstance(changes["fitness_level"], str)
        or not changes["fitness_level"].strip()
    ):
        return jsonify({"error": "Kuntotason tulee olla tekstiä."}), 400
    if "days_per_week" in changes and (
        isinstance(changes["days_per_week"], bool)
        or not isinstance(changes["days_per_week"], int)
        or not 1 <= changes["days_per_week"] <= 7
    ):
        return jsonify({"error": "Harjoituspäivien määrän tulee olla kokonaisluku 1–7."}), 400
    if "schedule" in changes and (
        not isinstance(changes["schedule"], list)
        or any(
            not isinstance(day, dict)
            or not isinstance(day.get("day"), str)
            or not isinstance(day.get("focus"), str)
            or not isinstance(day.get("exercises"), list)
            or any(
                not isinstance(exercise, dict)
                or not isinstance(exercise.get("name"), str)
                or not isinstance(exercise.get("sets"), int)
                or not isinstance(exercise.get("reps"), str)
                or not isinstance(exercise.get("rpe"), int)
                for exercise in day["exercises"]
            )
            for day in changes["schedule"]
        )
    ):
        return jsonify({"error": "Ohjelman aikataulun sisältö on virheellinen."}), 400

    try:
        plan = update_workout_plan(current_user.id, document_id, changes)
        return jsonify({"plan_record": plan}), 200
    except FirestoreRecordNotFound as error:
        return firestore_error_response(error)
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@workouts_bp.route("/my-plans/<document_id>/completion", methods=["PATCH"])
@token_required
def toggle_plan_completion(current_user, document_id):
    data = get_json_object()
    exercise_id = data.get("exercise_id")
    completed = data.get("completed")
    if not isinstance(exercise_id, str) or not exercise_id.strip():
        return jsonify({"error": "exercise_id on pakollinen tekstikenttä."}), 400
    if not isinstance(completed, bool):
        return jsonify({"error": "completed-kentän tulee olla totuusarvo."}), 400

    try:
        plan = set_workout_plan_completion(
            current_user.id, document_id, exercise_id, completed
        )
        return jsonify({"plan_record": plan}), 200
    except ValueError as error:
        return jsonify({"error": str(error)}), 400
    except FirestoreRecordNotFound as error:
        return firestore_error_response(error)
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@workouts_bp.route("/my-plans/<document_id>", methods=["DELETE"])
@token_required
def remove_my_plan(current_user, document_id):
    try:
        delete_workout_plan(current_user.id, document_id)
        return jsonify({"message": "Treeniohjelma poistettu."}), 200
    except FirestoreRecordNotFound as error:
        return firestore_error_response(error)
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)
