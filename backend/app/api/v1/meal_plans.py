from flask import Blueprint, jsonify

from app.api.v1.deps import token_required
from app.api.v1.firestore_errors import firestore_error_response
from app.api.v1.json_utils import get_json_object
from app.services.ai_service import AIServiceError, generate_weekly_meal_plan
from app.services.firestore_service import (
    FirestoreConfigurationError,
    FirestoreRecordNotFound,
    FirestoreUnavailableError,
    delete_meal_plan,
    get_user_meal_plans,
    save_meal_plan,
)

meal_plans_bp = Blueprint("meal_plans", __name__)


@meal_plans_bp.route("", methods=["GET"])
@token_required
def list_meal_plans(current_user):
    try:
        return jsonify({"meal_plans": get_user_meal_plans(current_user.id)}), 200
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@meal_plans_bp.route("/generate", methods=["POST"])
@token_required
def generate_meal_plan(current_user):
    data = get_json_object()
    allowed_fields = {
        "goal",
        "daily_calories",
        "dietary_preferences",
        "foods_to_avoid",
    }
    if data.keys() - allowed_fields:
        return jsonify({"error": "Meal plan fields are invalid."}), 400

    goal = data.get("goal")
    if not isinstance(goal, str) or not goal.strip() or len(goal) > 200:
        return jsonify({"error": "Goal must contain 1–200 characters."}), 400

    daily_calories = data.get("daily_calories", 2200)
    if (
        isinstance(daily_calories, bool)
        or not isinstance(daily_calories, int)
        or not 1200 <= daily_calories <= 6000
    ):
        return jsonify(
            {"error": "Daily calorie target must be a whole number from 1,200 to 6,000."}
        ), 400

    dietary_preferences = data.get("dietary_preferences", "")
    foods_to_avoid = data.get("foods_to_avoid", "")
    if not isinstance(dietary_preferences, str) or len(dietary_preferences) > 300:
        return jsonify({"error": "Dietary preferences must be 300 characters or fewer."}), 400
    if not isinstance(foods_to_avoid, str) or len(foods_to_avoid) > 300:
        return jsonify({"error": "Foods to avoid must be 300 characters or fewer."}), 400

    try:
        plan = generate_weekly_meal_plan(
            goal=goal.strip(),
            daily_calories=daily_calories,
            dietary_preferences=dietary_preferences.strip(),
            foods_to_avoid=foods_to_avoid.strip(),
        )
    except AIServiceError as error:
        return jsonify({"error": str(error)}), error.status_code

    try:
        saved_plan = save_meal_plan(current_user.id, plan)
        return jsonify({"meal_plan": saved_plan}), 201
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)


@meal_plans_bp.route("/<document_id>", methods=["DELETE"])
@token_required
def remove_meal_plan(current_user, document_id):
    try:
        delete_meal_plan(current_user.id, document_id)
        return jsonify({"message": "Weekly meal plan deleted."}), 200
    except FirestoreRecordNotFound as error:
        return firestore_error_response(error)
    except (FirestoreConfigurationError, FirestoreUnavailableError) as error:
        return firestore_error_response(error)
