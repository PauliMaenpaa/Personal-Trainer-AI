from pathlib import Path

from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from app.db.session import db


def create_app(test_config=None):
    app = Flask(__name__)
    app.config.from_object("app.core.config")
    if test_config:
        app.config.update(test_config)

    Path(app.config["DATABASE_PATH"]).parent.mkdir(parents=True, exist_ok=True)
    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    )
    db.init_app(app)

    from app import models

    with app.app_context():
        db.create_all()

    from app.api.v1.analytics import analytics_bp
    from app.api.v1.ai import ai_bp
    from app.api.v1.auth import auth_bp
    from app.api.v1.exercises import exercises_bp
    from app.api.v1.health import health_bp
    from app.api.v1.meal_plans import meal_plans_bp
    from app.api.v1.tracking import tracking_bp
    from app.api.v1.users import users_bp
    from app.api.v1.workouts import workouts_bp

    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(meal_plans_bp, url_prefix="/api/meal-plans")
    app.register_blueprint(ai_bp, url_prefix="/api/ai")
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(exercises_bp, url_prefix="/api/exercises")
    app.register_blueprint(analytics_bp, url_prefix="/api/analytics")
    app.register_blueprint(users_bp, url_prefix="/api/users")
    app.register_blueprint(tracking_bp, url_prefix="/api/tracking")
    app.register_blueprint(workouts_bp, url_prefix="/api/workouts")

    @app.errorhandler(HTTPException)
    def handle_api_http_error(error):
        if request.path.startswith("/api/"):
            return jsonify({"error": error.description}), error.code
        return error

    return app