import os
from pathlib import Path
from urllib.parse import urlsplit

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env")

database_path = Path(
    os.getenv("DATABASE_PATH", "instance/personal_trainer.db")
).expanduser()
if not database_path.is_absolute():
    database_path = BACKEND_DIR / database_path
DATABASE_PATH = str(database_path.resolve())

SQLALCHEMY_DATABASE_URI = f"sqlite:///{Path(DATABASE_PATH).as_posix()}"
SQLALCHEMY_TRACK_MODIFICATIONS = False
SECRET_KEY = os.getenv(
    "JWT_SECRET_KEY", "local-development-secret-change-me-please"
)
cors_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
CORS_ORIGINS = [origin.strip().rstrip("/") for origin in cors_origins.split(",")]
if not CORS_ORIGINS or any(not origin for origin in CORS_ORIGINS):
    raise ValueError("CORS_ORIGINS must contain at least one valid origin.")

for origin in CORS_ORIGINS:
    parsed_origin = urlsplit(origin)
    try:
        parsed_origin.port
    except ValueError as error:
        raise ValueError(f"Invalid CORS origin: {origin!r}.") from error

    if (
        parsed_origin.scheme not in {"http", "https"}
        or not parsed_origin.hostname
        or parsed_origin.username is not None
        or parsed_origin.password is not None
        or parsed_origin.path
        or parsed_origin.query
        or parsed_origin.fragment
        or any(character.isspace() for character in origin)
    ):
        raise ValueError(f"Invalid CORS origin: {origin!r}.")

DEBUG = os.getenv("FLASK_DEBUG", "true").lower() in {"1", "true", "yes"}
