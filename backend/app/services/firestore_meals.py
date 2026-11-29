from datetime import datetime, timezone

from app.services import firestore_core
from app.services.firestore_core import (
    _get_owned_document,
    _sorted_records,
    _translate_firestore_errors,
)


@_translate_firestore_errors
def save_meal_plan(user_id: int, plan_data: dict) -> dict:
    db_firestore = firestore_core._get_firestore_client()
    doc_ref = db_firestore.collection("meal_plans").document()
    now = datetime.now(timezone.utc).isoformat()
    payload = {
        "user_id": user_id,
        "plan": plan_data,
        "created_at": now,
        "updated_at": now,
    }
    doc_ref.set(payload)
    return {"id": doc_ref.id, **payload}


@_translate_firestore_errors
def get_user_meal_plans(user_id: int, limit: int = 100) -> list[dict]:
    query = firestore_core._get_firestore_client().collection("meal_plans").where(
        "user_id", "==", user_id
    )
    return _sorted_records(query, limit)


@_translate_firestore_errors
def delete_meal_plan(user_id: int, document_id: str) -> None:
    document, _ = _get_owned_document("meal_plans", user_id, document_id)
    document.delete()
