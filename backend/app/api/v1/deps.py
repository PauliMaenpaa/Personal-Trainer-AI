from functools import wraps
from flask import current_app, request, jsonify
import jwt
from app.models.user import User
from app.db.session import db

def token_required(f):
    """Dekoraattori, joka tarkistaa JWT-tokenin pyynnön Authorization-otsikosta."""
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization")

        if not auth_header:
            return jsonify({"error": "Autentikaatiotunniste puuttuu."}), 401

        parts = auth_header.split(" ")
        if len(parts) != 2 or parts[0].lower() != "bearer":
            return jsonify({"error": "Virheellinen otsikkomuoto. Käytä muotoa 'Bearer <token>'."}), 401

        token = parts[1].strip()

        try:
            payload = jwt.decode(
                token, current_app.config["SECRET_KEY"], algorithms=["HS256"]
            )
            user_id = int(payload.get("sub"))
            current_user = db.session.get(User, user_id)

            if not current_user:
                return jsonify({"error": "Käyttäjää ei löydy."}), 401

        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Istunto on vanhentunut. Kirjaudu sisään uudelleen."}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Virheellinen tai väärennetty token."}), 401

        # Välitetään löydetty käyttäjäolio suojatulle reitille parametrina current_user
        return f(current_user, *args, **kwargs)

    return decorated