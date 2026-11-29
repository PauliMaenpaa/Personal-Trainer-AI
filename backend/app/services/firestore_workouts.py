from datetime import datetime, timezone

from google.api_core.exceptions import AlreadyExists

from app.services import firestore_core
from app.services.firestore_core import (
    FirestoreExerciseAlreadyExists,
    FirestoreRecordNotFound,
    _exercise_library_document_id,
    _get_owned_document,
    _normalized_exercise_name,
    _sorted_records,
    _translate_firestore_errors,
    _workout_plan_record,
)


@_translate_firestore_errors
def save_workout_plan(user_id: int, plan_data: dict) -> dict:
    db_firestore = firestore_core._get_firestore_client()
    doc_ref = db_firestore.collection("workout_plans").document()
    now = datetime.now(timezone.utc).isoformat()
    payload = {
        "user_id": user_id,
        "plan": plan_data,
        "completed_exercises": [],
        "created_at": now,
        "updated_at": now,
    }
    exercises_by_name = {}
    for day in plan_data.get("schedule", []):
        if not isinstance(day, dict):
            continue
        focus = day.get("focus", "")
        day_exercises = day.get("exercises", [])
        if not isinstance(day_exercises, list):
            continue
        for exercise in day_exercises:
            if not isinstance(exercise, dict):
                continue
            raw_name = exercise.get("name")
            if not isinstance(raw_name, str):
                continue
            name = raw_name.strip()
            normalized_name = _normalized_exercise_name(name)
            if not normalized_name:
                continue

            entry = exercises_by_name.setdefault(
                normalized_name,
                {
                    "name": name,
                    "sets": exercise.get("sets"),
                    "reps": exercise.get("reps"),
                    "rpe": exercise.get("rpe"),
                    "focus_areas": [],
                },
            )
            entry.update(
                {
                    "sets": exercise.get("sets"),
                    "reps": exercise.get("reps"),
                    "rpe": exercise.get("rpe"),
                }
            )
            if isinstance(focus, str) and focus.strip() and focus not in entry["focus_areas"]:
                entry["focus_areas"].append(focus)

    batch = db_firestore.batch()
    batch.set(doc_ref, payload)
    if exercises_by_name:
        library_collection = db_firestore.collection("exercise_library")
        for normalized_name, exercise in exercises_by_name.items():
            exercise_ref = library_collection.document(
                _exercise_library_document_id(user_id, normalized_name)
            )
            batch.set(
                exercise_ref,
                {
                    **exercise,
                    "user_id": user_id,
                    "normalized_name": normalized_name,
                    "fitness_level": plan_data.get("fitness_level", ""),
                    "source": "ai_generated",
                    "updated_at": now,
                },
                merge=True,
            )
    batch.commit()
    return _workout_plan_record(doc_ref.id, payload)


@_translate_firestore_errors
def get_user_workout_plans(user_id: int, limit: int = 100) -> list[dict]:
    query = firestore_core._get_firestore_client().collection("workout_plans").where(
        "user_id", "==", user_id
    )
    records = _sorted_records(query, limit)
    return [_workout_plan_record(record["id"], record) for record in records]


@_translate_firestore_errors
def update_workout_plan(user_id: int, document_id: str, changes: dict) -> dict:
    document, data = _get_owned_document("workout_plans", user_id, document_id)
    plan = {**(data.get("plan") or {}), **changes}
    document.update(
        {
            "plan": plan,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    return _workout_plan_record(document.id, document.get().to_dict() or {})


@_translate_firestore_errors
def set_workout_plan_completion(
    user_id: int, document_id: str, exercise_id: str, completed: bool
) -> dict:
    from google.cloud.firestore_v1 import ArrayRemove, ArrayUnion

    document, data = _get_owned_document("workout_plans", user_id, document_id)
    schedule = (data.get("plan") or {}).get("schedule", [])
    valid_exercise_ids = {
        f"day-{day_index}-exercise-{exercise_index}"
        for day_index, day in enumerate(schedule)
        if isinstance(day, dict)
        for exercise_index, _ in enumerate(day.get("exercises", []))
    }
    if exercise_id not in valid_exercise_ids:
        raise ValueError("The exercise does not belong to this workout plan.")

    operation = ArrayUnion if completed else ArrayRemove
    document.update({"completed_exercises": operation([exercise_id])})
    return _workout_plan_record(document.id, document.get().to_dict() or {})


@_translate_firestore_errors
def delete_workout_plan(user_id: int, document_id: str) -> None:
    document, _ = _get_owned_document("workout_plans", user_id, document_id)
    document.delete()


@_translate_firestore_errors
def get_user_exercise_library(user_id: int, limit: int = 100) -> list[dict]:
    query = firestore_core._get_firestore_client().collection("exercise_library").where(
        "user_id", "==", user_id
    )
    return _sorted_records(query, limit)


@_translate_firestore_errors
def save_user_exercise(user_id: int, exercise_data: dict) -> dict:
    db_firestore = firestore_core._get_firestore_client()
    name = exercise_data["name"].strip()
    normalized_name = _normalized_exercise_name(name)
    document_id = _exercise_library_document_id(user_id, normalized_name)
    now = datetime.now(timezone.utc).isoformat()
    payload = {
        "user_id": user_id,
        "name": name,
        "normalized_name": normalized_name,
        "sets": exercise_data["sets"],
        "reps": exercise_data["reps"].strip(),
        "rpe": exercise_data["rpe"],
        "focus_areas": exercise_data.get("focus_areas", []),
        "fitness_level": "Custom",
        "source": "custom",
        "updated_at": now,
    }

    try:
        db_firestore.collection("exercise_library").document(document_id).create(payload)
    except AlreadyExists as error:
        raise FirestoreExerciseAlreadyExists(
            "An exercise with this name already exists in your library."
        ) from error
    return {"id": document_id, **payload}


@_translate_firestore_errors
def delete_user_exercises(user_id: int, document_ids: list[str]) -> int:
    db_firestore = firestore_core._get_firestore_client()
    collection = db_firestore.collection("exercise_library")
    documents = [collection.document(document_id) for document_id in set(document_ids)]
    if not documents:
        return 0
    if len(documents) > 400:
        raise ValueError("A maximum of 400 exercises can be deleted at once.")
    snapshots = [document.get() for document in documents]
    for snapshot in snapshots:
        data = snapshot.to_dict() if snapshot.exists else None
        if not data or data.get("user_id") != user_id:
            raise FirestoreRecordNotFound("The requested record was not found.")

    batch = db_firestore.batch()
    for document in documents:
        batch.delete(document)
    batch.commit()
    return len(documents)
