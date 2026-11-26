from flask import Blueprint, jsonify
from app.api.v1.deps import token_required
from app.api.v1.json_utils import get_json_object
from app.services.ai_service import AIServiceError, generate_workout_plan
from app.services.firestore_service import save_workout_plan, get_user_workout_plans

workouts_bp = Blueprint("workouts", __name__)

@workouts_bp.route("/generate", methods=["POST"])
@token_required
def generate_plan(current_user):
    """Generoi uuden treeniohjelman käyttäjän toiveiden pohjalta ja tallentaa sen."""
    data = get_json_object()
    
    goal = data.get("goal")
    fitness_level = data.get("fitness_level", "keskitaso")
    days_per_week = data.get("days_per_week", 3)
    limitations = data.get("limitations", "")

    if not goal:
        return jsonify({"error": "Kenttä 'goal' (tavoite) on pakollinen."}), 400

    try:
        days_per_week = int(days_per_week)
    except ValueError:
        return jsonify({"error": "'days_per_week' tulee olla numero."}), 400

    try:
        # 1. Generoidaan ohjelma
        plan = generate_workout_plan(
            goal=goal,
            fitness_level=fitness_level,
            days_per_week=days_per_week,
            limitations=limitations
        )

        # 2. Tallennetaan Firestoreen käyttäjälle
        saved_plan = save_workout_plan(current_user.id, plan)

        return jsonify({
            "message": "Treeniohjelma generoitu ja tallennettu onnistuneesti!",
            "plan_record": saved_plan
        }), 201

    except AIServiceError as e:
        return jsonify({"error": str(e)}), e.status_code
    except Exception as e:
        return jsonify({"error": f"Generointivirhe: {str(e)}"}), 500


@workouts_bp.route("/my-plans", methods=["GET"])
@token_required
def list_my_plans(current_user):
    """Palauttaa kaikki kirjautuneen käyttäjän generoidut ohjelmat."""
    try:
        plans = get_user_workout_plans(current_user.id)
        return jsonify({"workout_plans": plans}), 200
    except Exception as e:
        return jsonify({"error": f"Hakuvirhe: {str(e)}"}), 500