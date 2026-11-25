from flask import Blueprint, jsonify
from app.api.v1.json_utils import get_json_object
from app.services.analytics_service import (
    calculate_1rm,
    get_recommended_workload,
    evaluate_progress,
)

analytics_bp = Blueprint("analytics", __name__)

@analytics_bp.route("/calculate-1rm", methods=["POST"])
def calculate():
    data = get_json_object()
    weight = data.get("weight")
    reps = data.get("reps")
    previous_1rm = data.get("previous_1rm")  # Valinnainen kenttä historiavertailuun

    if weight is None or reps is None:
        return jsonify({"error": "Kentät 'weight' ja 'reps' vaaditaan."}), 400

    try:
        weight = float(weight)
        reps = int(reps)
        estimated_1rm = calculate_1rm(weight, reps)
        recommended_load = get_recommended_workload(estimated_1rm)
        
        progress = None
        if previous_1rm is not None:
            progress = evaluate_progress(estimated_1rm, float(previous_1rm))

        return jsonify({
            "weight": weight,
            "reps": reps,
            "estimated_1rm": estimated_1rm,
            "recommended_workload": recommended_load,
            "progress": progress
        }), 200

    except ValueError as e:
        return jsonify({"error": str(e)}), 400