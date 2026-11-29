from flask import current_app, jsonify

from app.services.firestore_service import (
    FirestoreConfigurationError,
    FirestoreRecordNotFound,
    FirestoreUnavailableError,
)


def firestore_error_response(error: Exception):
    if isinstance(error, FirestoreRecordNotFound):
        return jsonify({"error": "Tietuetta ei löydy."}), 404

    if isinstance(error, FirestoreConfigurationError):
        return jsonify({"error": str(error)}), 503

    current_app.logger.error(
        "Firestore request failed",
        exc_info=(type(error), error, error.__traceback__),
    )
    if isinstance(error, FirestoreUnavailableError):
        message = "Firestore-pyyntö epäonnistui. Tarkista Firebase-yhteys."
    else:
        message = "Firestore ei ole käytettävissä."
    return jsonify({"error": message}), 503
