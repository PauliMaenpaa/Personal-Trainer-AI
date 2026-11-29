from datetime import datetime, timezone

from app.services import firestore_core
from app.services.firestore_core import (
    _get_owned_document,
    _sorted_records,
    _translate_firestore_errors,
)


@_translate_firestore_errors
def save_workout_log(user_id: int, workout_data: dict) -> dict:
    db_firestore = firestore_core._get_firestore_client()
    doc_ref = db_firestore.collection("workouts").document()
    now = datetime.now(timezone.utc).isoformat()
    payload = {
        "user_id": user_id,
        "exercise": workout_data["exercise"],
        "weight": workout_data["weight"],
        "reps": workout_data["reps"],
        "sets": workout_data.get("sets"),
        "rpe": workout_data.get("rpe"),
        "notes": workout_data.get("notes", ""),
        "created_at": now,
        "updated_at": now,
    }
    doc_ref.set(payload)
    return {"id": doc_ref.id, **payload}


@_translate_firestore_errors
def get_user_workouts(user_id: int, limit: int = 100) -> list[dict]:
    query = firestore_core._get_firestore_client().collection("workouts").where(
        "user_id", "==", user_id
    )
    return _sorted_records(query, limit)


@_translate_firestore_errors
def update_workout_log(user_id: int, document_id: str, changes: dict) -> dict:
    document, _ = _get_owned_document("workouts", user_id, document_id)
    updates = {**changes, "updated_at": datetime.now(timezone.utc).isoformat()}
    document.update(updates)
    return {"id": document.id, **(document.get().to_dict() or {})}


@_translate_firestore_errors
def delete_workout_log(user_id: int, document_id: str) -> None:
    document, _ = _get_owned_document("workouts", user_id, document_id)
    document.delete()


@_translate_firestore_errors
def save_nutrition_log(user_id: int, nutrition_data: dict) -> dict:
    db_firestore = firestore_core._get_firestore_client()
    doc_ref = db_firestore.collection("nutrition").document()
    now = datetime.now(timezone.utc).isoformat()
    payload = {
        "user_id": user_id,
        "meal_name": nutrition_data["meal_name"],
        "description": nutrition_data.get("description", ""),
        "calories": nutrition_data["calories"],
        "protein_g": nutrition_data.get("protein_g", 0),
        "carbs_g": nutrition_data.get("carbs_g", 0),
        "fat_g": nutrition_data.get("fat_g", 0),
        "created_at": now,
        "updated_at": now,
    }
    doc_ref.set(payload)
    return {"id": doc_ref.id, **payload}


@_translate_firestore_errors
def get_user_nutrition(user_id: int, limit: int = 100) -> list[dict]:
    query = firestore_core._get_firestore_client().collection("nutrition").where(
        "user_id", "==", user_id
    )
    records = _sorted_records(query, limit)
    for record in records:
        record.setdefault("description", "")
        record.setdefault("protein_g", 0)
        record.setdefault("carbs_g", 0)
        record.setdefault("fat_g", 0)
    return records


@_translate_firestore_errors
def update_nutrition_log(user_id: int, document_id: str, changes: dict) -> dict:
    document, _ = _get_owned_document("nutrition", user_id, document_id)
    updates = {**changes, "updated_at": datetime.now(timezone.utc).isoformat()}
    document.update(updates)
    return {"id": document.id, **(document.get().to_dict() or {})}


@_translate_firestore_errors
def delete_nutrition_log(user_id: int, document_id: str) -> None:
    document, _ = _get_owned_document("nutrition", user_id, document_id)
    document.delete()
