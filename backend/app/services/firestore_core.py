import hashlib
import json
import os
import unicodedata
from functools import lru_cache, wraps
from pathlib import Path
from threading import Lock

from firebase_admin.exceptions import FirebaseError
from google.api_core.exceptions import GoogleAPICallError
from google.auth.exceptions import GoogleAuthError


class FirestoreConfigurationError(RuntimeError):
    pass


class FirestoreRecordNotFound(LookupError):
    pass


class FirestoreExerciseAlreadyExists(RuntimeError):
    pass


class FirestoreUnavailableError(RuntimeError):
    pass


__all__ = [
    "FirestoreConfigurationError",
    "FirestoreExerciseAlreadyExists",
    "FirestoreRecordNotFound",
    "FirestoreUnavailableError",
    "_documents_to_records",
    "_exercise_library_document_id",
    "_get_firestore_client",
    "_get_owned_document",
    "_load_firebase_credential",
    "_normalized_exercise_name",
    "_sorted_records",
    "_translate_firestore_errors",
    "_workout_plan_record",
]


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
