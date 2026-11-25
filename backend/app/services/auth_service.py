import os
import datetime
import jwt
from werkzeug.security import generate_password_hash, check_password_hash
from app.db.session import db
from app.models.user import User

from app.core.config import SECRET_KEY

from dotenv import load_dotenv
load_dotenv()

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "oletusavain_kehitykseen")

def register_user(email, password, first_name=None, last_name=None):
    # Tarkistetaan, onko sähköposti jo käytössä
    if User.query.filter_by(email=email).first():
        return None, "Sähköpostiosoite on jo rekisteröity."

    # Salasana hashataan turvallisuuden vuoksi
    hashed_password = generate_password_hash(password)

    new_user = User(
        email=email,
        password_hash=hashed_password,
        first_name=first_name,
        last_name=last_name
    )

    db.session.add(new_user)
    db.session.commit()
    return new_user, None

def authenticate_user(email, password):
    user = User.query.filter_by(email=email).first()
    if not user or not check_password_hash(user.password_hash, password):
        return None, "Virheellinen sähköposti tai salasana."

    # Luodaan JWT-token, joka on voimassa 7 päivää
    token = jwt.encode(
        {
            "sub": str(user.id),
            "email": user.email,
            "exp": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=7)
        },
        SECRET_KEY,
        algorithm="HS256"
    )

    return {"token": token, "user": user.to_dict()}, None