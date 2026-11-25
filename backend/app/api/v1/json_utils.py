from flask import request
from werkzeug.exceptions import BadRequest


def get_json_object() -> dict:
    data = request.get_json()
    if not isinstance(data, dict):
        raise BadRequest("Request body must be a JSON object.")
    return data
