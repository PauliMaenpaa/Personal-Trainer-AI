import hashlib
import json
import os
import unicodedata
from datetime import datetime, timezone
from functools import lru_cache, wraps
from pathlib import Path
from threading import Lock

from firebase_admin.exceptions import FirebaseError
from google.api_core.exceptions import AlreadyExists, GoogleAPICallError
from google.auth.exceptions import GoogleAuthError


class FirestoreConfigurationError(RuntimeError):
    pass


class FirestoreRecordNotFound(LookupError):
    pass


class FirestoreExerciseAlreadyExists(RuntimeError):
    pass


class FirestoreUnavailableError(RuntimeError):
    pass


_initialization_lock = Lock()


def _translate_firestore_errors(function):
    @wraps(function)
    def wrapped(*args, **kwargs):
        try:
            return function(*args, **kwargs)
        except (FirebaseError, GoogleAPICallError, GoogleAuthError) as error:
            raise FirestoreUnavailableError(
                "The Firestore operation could not be completed."
            ) from error

    return wrapped


def _load_firebase_credential():
    from firebase_admin import credentials

    raw_json = os.getenv("FIREBASE_CREDENTIALS_JSON", "").strip()
    if raw_json:
        source = "FIREBASE_CREDENTIALS_JSON"
        try:
            service_account_info = json.loads(raw_json)
        except json.JSONDecodeError as error:
            raise FirestoreConfigurationError(
                "FIREBASE_CREDENTIALS_JSON must contain valid JSON."
            ) from error
    else:
        configured_path = os.getenv("FIREBASE_CREDENTIALS_PATH", "").strip()
        if not configured_path:
            raise FirestoreConfigurationError(
                "Firebase credentials are not configured. Set either "
                "FIREBASE_CREDENTIALS_JSON or FIREBASE_CREDENTIALS_PATH."
            )

        backend_dir = Path(__file__).resolve().parents[2]
        credential_path = Path(configured_path).expanduser()
        if not credential_path.is_absolute():
            credential_path = backend_dir / credential_path
        credential_path = credential_path.resolve()
        source = f"FIREBASE_CREDENTIALS_PATH ({credential_path})"

        if not credential_path.is_file():
            raise FirestoreConfigurationError(
                "Firebase service account file was not found. Set "
                "FIREBASE_CREDENTIALS_PATH to an existing JSON file or provide "
                "FIREBASE_CREDENTIALS_JSON."
            )
        try:
            service_account_info = json.loads(
                credential_path.read_text(encoding="utf-8")
            )
        except (OSError, UnicodeError, json.JSONDecodeError) as error:
            raise FirestoreConfigurationError(
                f"Firebase service account JSON from {source} is invalid or unreadable."
            ) from error

    if not isinstance(service_account_info, dict):
        raise FirestoreConfigurationError(
            f"Firebase service account credentials from {source} must be a JSON object."
        )

    private_key = service_account_info.get("private_key")
    if isinstance(private_key, str):
        service_account_info["private_key"] = private_key.replace("\\n", "\n")

    try:
        return credentials.Certificate(service_account_info)
    except (FirebaseError, GoogleAuthError, KeyError, TypeError, ValueError) as error:
        raise FirestoreConfigurationError(
            f"Firebase service account credentials from {source} are invalid."
        ) from error


@lru_cache(maxsize=1)
def _get_firestore_client():
    import firebase_admin
    from firebase_admin import firestore

    credential = _load_firebase_credential()

    with _initialization_lock:
        try:
            app = firebase_admin.get_app()
        except ValueError:
            try:
                app = firebase_admin.initialize_app(credential)
            except ValueError as error:
                try:
                    app = firebase_admin.get_app()
                except ValueError:
                    raise FirestoreConfigurationError(
                        "Firebase Admin could not initialize. Check the service "
                        "account credentials and Firebase project configuration."
                    ) from error
            except (FirebaseError, GoogleAuthError) as error:
                raise FirestoreConfigurationError(
                    "Firebase Admin could not initialize. Check the service "
                    "account credentials and Firebase project configuration."
                ) from error

    try:
        return firestore.client(app=app)
    except (FirebaseError, GoogleAPICallError, GoogleAuthError, ValueError) as error:
        raise FirestoreConfigurationError(
            "The Firestore client could not be initialized. Check the Firebase "
            "service account and project configuration."
        ) from error


def _documents_to_records(docs) -> list[dict]:
    records = []
    for doc in docs:
        records.append({**(doc.to_dict() or {}), "id": doc.id})
    return records


def _workout_plan_record(document_id: str, data: dict) -> dict:
    return {
        **data,
        "id": document_id,
        "completed_exercises": data.get("completed_exercises") or [],
    }


def _normalized_exercise_name(name: str) -> str:
    return " ".join(unicodedata.normalize("NFKC", name).casefold().split())


def _exercise_library_document_id(user_id: int, normalized_name: str) -> str:
    digest = hashlib.sha256(normalized_name.encode("utf-8")).hexdigest()
    return f"{user_id}-{digest}"


def _get_owned_document(collection_name: str, user_id: int, document_id: str):
    document = _get_firestore_client().collection(collection_name).document(document_id)
    snapshot = document.get()
    data = snapshot.to_dict() if snapshot.exists else None
    if not data or data.get("user_id") != user_id:
        raise FirestoreRecordNotFound("The requested record was not found.")
    return document, data


def _sorted_records(query, limit: int) -> list[dict]:
    records = _documents_to_records(query.stream())
    records.sort(
        key=lambda record: str(
            record.get("created_at") or record.get("updated_at", "")
        ),
        reverse=True,
    )
    return records[:limit]


@_translate_firestore_errors
def save_workout_log(user_id: int, workout_data: dict) -> dict:
    db_firestore = _get_firestore_client()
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
    query = _get_firestore_client().collection("workouts").where(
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
    db_firestore = _get_firestore_client()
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
    query = _get_firestore_client().collection("nutrition").where(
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


@_translate_firestore_errors
def save_workout_plan(user_id: int, plan_data: dict) -> dict:
    db_firestore = _get_firestore_client()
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
def save_meal_plan(user_id: int, plan_data: dict) -> dict:
    db_firestore = _get_firestore_client()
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
    query = _get_firestore_client().collection("meal_plans").where(
        "user_id", "==", user_id
    )
    return _sorted_records(query, limit)


@_translate_firestore_errors
def delete_meal_plan(user_id: int, document_id: str) -> None:
    document, _ = _get_owned_document("meal_plans", user_id, document_id)
    document.delete()


@_translate_firestore_errors
def get_user_exercise_library(user_id: int, limit: int = 100) -> list[dict]:
    query = _get_firestore_client().collection("exercise_library").where(
        "user_id", "==", user_id
    )
    return _sorted_records(query, limit)


@_translate_firestore_errors
def save_user_exercise(user_id: int, exercise_data: dict) -> dict:
    db_firestore = _get_firestore_client()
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
    db_firestore = _get_firestore_client()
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


@_translate_firestore_errors
def get_user_workout_plans(user_id: int, limit: int = 100) -> list[dict]:
    query = _get_firestore_client().collection("workout_plans").where(
        "user_id", "==", user_id
    )
    records = _sorted_records(query, limit)
    return [
        _workout_plan_record(record["id"], record)
        for record in records
    ]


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
