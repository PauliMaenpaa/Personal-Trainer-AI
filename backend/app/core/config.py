import os
from pathlib import Path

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
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
DEBUG = os.getenv("FLASK_DEBUG", "true").lower() in {"1", "true", "yes"}
