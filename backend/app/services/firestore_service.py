import os
import firebase_admin
from firebase_admin import credentials, firestore
from datetime import datetime, timezone

# Alustetaan Firebase Admin vain kerran
cred_path = os.getenv("FIREBASE_CREDENTIALS_PATH", "firebase-service-account.json")

if not firebase_admin._apps:
    cred = credentials.Certificate(cred_path)
    firebase_admin.initialize_app(cred)

db_firestore = firestore.client()


# --- Harjoitukset (Workouts / Logs) ---

def save_workout_log(user_id: int, workout_data: dict) -> dict:
    """Tallentaa käyttäjän treenisuorituksen Firestoreen."""
    doc_ref = db_firestore.collection("workouts").document()
    
    payload = {
        "user_id": user_id,
        "exercise": workout_data.get("exercise"),
        "weight": workout_data.get("weight"),
        "reps": workout_data.get("reps"),
        "sets": workout_data.get("sets"),
        "rpe": workout_data.get("rpe"),
        "notes": workout_data.get("notes", ""),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    doc_ref.set(payload)
    return {"id": doc_ref.id, **payload}


def get_user_workouts(user_id: int, limit: int = 20) -> list:
    """Hakee käyttäjän aiemmat treenit Firestoresta."""
    query = (
        db_firestore.collection("workouts")
        .where("user_id", "==", user_id)
        .limit(limit)
    )
    docs = query.stream()
    return [{"id": doc.id, **doc.to_dict()} for doc in docs]


# --- Ravinto (Nutrition) ---

def save_nutrition_log(user_id: int, nutrition_data: dict) -> dict:
    """Tallentaa käyttäjän ravintokirjauksen Firestoreen."""
    doc_ref = db_firestore.collection("nutrition").document()
    
    payload = {
        "user_id": user_id,
        "meal_name": nutrition_data.get("meal_name"),
        "calories": nutrition_data.get("calories"),
        "protein_g": nutrition_data.get("protein_g"),
        "carbs_g": nutrition_data.get("carbs_g"),
        "fat_g": nutrition_data.get("fat_g"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    doc_ref.set(payload)
    return {"id": doc_ref.id, **payload}


def get_user_nutrition(user_id: int, limit: int = 20) -> list:
    """Hakee käyttäjän ravintomerkinnät Firestoresta."""
    query = (
        db_firestore.collection("nutrition")
        .where("user_id", "==", user_id)
        .limit(limit)
    )
    docs = query.stream()
    return [{"id": doc.id, **doc.to_dict()} for doc in docs]



# --- Treeniohjelmat (AI Workout Plans) ---

def save_workout_plan(user_id: int, plan_data: dict) -> dict:
    """Tallentaa generoidun treeniohjelman Firestoreen."""
    doc_ref = db_firestore.collection("workout_plans").document()
    
    payload = {
        "user_id": user_id,
        "plan": plan_data,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    doc_ref.set(payload)
    return {"id": doc_ref.id, **payload}


def get_user_workout_plans(user_id: int) -> list:
    """Hakee käyttäjän aiemmin generoidut treeniohjelmat Firestoresta."""
    query = (
        db_firestore.collection("workout_plans")
        .where("user_id", "==", user_id)
    )
    docs = query.stream()
    return [{"id": doc.id, **doc.to_dict()} for doc in docs]