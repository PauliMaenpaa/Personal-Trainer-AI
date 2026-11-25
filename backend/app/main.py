import os
from flask import Flask, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

from app.db.session import db
from app.models.user import User
from app.api.v1.auth import auth_bp
from app.api.v1.analytics import analytics_bp
from app.api.v1.users import users_bp
from app.api.v1.tracking import tracking_bp
from app.api.v1.workouts import workouts_bp


load_dotenv()

app = Flask(__name__)
CORS(app)

app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db.init_app(app)

app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(analytics_bp, url_prefix="/api/analytics")
app.register_blueprint(users_bp, url_prefix="/api/users")
app.register_blueprint(tracking_bp, url_prefix="/api/tracking")
app.register_blueprint(workouts_bp, url_prefix="/api/workouts")


# Testireitti testausta varten. TÄMÄN VOI POISTAA TUOTANNOSSA
@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({"status": "ok", "message": "Backend toimii!"}), 200

if __name__ == "__main__":
    with app.app_context():
        # Luo taulut PostgreSQL-kantaan, jos niitä ei vielä ole
        db.create_all()
        print("Tietokantataulut alustettu onnistuneesti.")
    
    app.run(debug=True, port=5000)