from flask import Blueprint, jsonify

from app.api.v1.deps import token_required
from app.api.v1.json_utils import get_json_object
from app.services.ai_service import (
    AIServiceError,
    generate_text,
    generate_workout_plan,
)

ai_bp = Blueprint("ai", __name__)


@ai_bp.route("/chat", methods=["POST"])
@token_required
def chat(_current_user):
    data = get_json_object()
    prompt = data.get("prompt")
    if not isinstance(prompt, str) or not prompt.strip():
        return jsonify({"error": "A non-empty prompt is required."}), 400
    if len(prompt) > 1000:
        return jsonify({"error": "The prompt must be 1,000 characters or fewer."}), 400

    history = data.get("history", [])
    if not isinstance(history, list) or len(history) > 12:
        return jsonify({"error": "Conversation history must contain at most 12 messages."}), 400

    validated_history = []
    for message in history:
        if not isinstance(message, dict):
            return jsonify({"error": "Conversation history contains an invalid message."}), 400
        role = message.get("role")
        text = message.get("text")
        if (
            not isinstance(role, str)
            or role not in {"user", "assistant"}
            or not isinstance(text, str)
            or not text.strip()
        ):
            return jsonify({"error": "Conversation history contains an invalid message."}), 400
        if len(text) > 1000:
            return jsonify({"error": "Conversation messages must be 1,000 characters or fewer."}), 400
        validated_history.append({"role": role, "text": text.strip()})

    context = data.get("context", "")
    if not isinstance(context, str) or len(context) > 4000:
        return jsonify({"error": "Context must be text of at most 4,000 characters."}), 400

    try:
        reply = generate_text(
            prompt.strip(),
            history=validated_history,
            context=context.strip(),
        )
    except AIServiceError as error:
        return jsonify({"error": str(error)}), error.status_code

    return jsonify({"reply": reply}), 200


@ai_bp.route("/workout-plan", methods=["POST"])
@token_required
def create_workout_plan(_current_user):
    data = get_json_object()
    goal = data.get("goal")
    fitness_level = data.get("fitness_level", "intermediate")
    limitations = data.get("limitations", "")
    if not isinstance(goal, str) or not goal.strip():
        return jsonify({"error": "A non-empty goal is required."}), 400
    if len(goal) > 200:
        return jsonify({"error": "The goal must be 200 characters or fewer."}), 400
    if not isinstance(fitness_level, str) or not fitness_level.strip() or len(fitness_level) > 80:
        return jsonify({"error": "Fitness level must be text of at most 80 characters."}), 400
    if not isinstance(limitations, str) or len(limitations) > 500:
        return jsonify({"error": "Limitations must be text of at most 500 characters."}), 400

    raw_days = data.get("days_per_week", 3)
    if (
        isinstance(raw_days, bool)
        or not isinstance(raw_days, (int, str))
        or (isinstance(raw_days, str) and not raw_days.strip().isdigit())
    ):
        return jsonify({"error": "Days per week must be a whole number from 1 to 7."}), 400
    try:
        days_per_week = int(raw_days)
    except (TypeError, ValueError):
        return jsonify({"error": "Days per week must be a whole number from 1 to 7."}), 400
    if not 1 <= days_per_week <= 7:
        return jsonify({"error": "Days per week must be a whole number from 1 to 7."}), 400

    try:
        plan = generate_workout_plan(
            goal=goal.strip(),
            fitness_level=fitness_level.strip(),
            days_per_week=days_per_week,
            limitations=limitations.strip(),
        )
    except AIServiceError as error:
        return jsonify({"error": str(error)}), error.status_code

    return jsonify({"plan": plan}), 200
