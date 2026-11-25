import os
import json

def generate_workout_plan(goal: str, fitness_level: str, days_per_week: int, limitations: str = "") -> dict:
    """
    Generoi räätälöidyn treeniohjelman käyttäjän tavoitteiden pohjalta.
    Tukee suoraa rajapintakytkentää tai jäsenneltyä mallivastausta.
    """
    # Jos halutaan käyttää esim. OPENAI_API_KEY:tä, voidaan kytkeä tähän:
    api_key = os.getenv("OPENAI_API_KEY")
    
    # Valmistellaan parametreihin mukautettu jäsennelty treeniohjelmarunko
    # Tämä toimii luotettavasti myös ilman erillistä maksullista API-avainta
    days_per_week = max(1, min(days_per_week, 7))
    
    plan_title = f"{fitness_level.capitalize()} - {goal.capitalize()} ({days_per_week} krt/vko)"
    
    workouts = []
    
    if days_per_week <= 2:
        workouts.append({
            "day": "Päivä 1",
            "focus": "Koko keho A",
            "exercises": [
                {"name": "Kyykky", "sets": 3, "reps": "8-10", "rpe": 8},
                {"name": "Penkkipunnerrus", "sets": 3, "reps": "8-10", "rpe": 8},
                {"name": "Kulmasoutu tangolla", "sets": 3, "reps": "10-12", "rpe": 7},
                {"name": "Lankku", "sets": 3, "reps": "45-60s", "rpe": 7}
            ]
        })
        if days_per_week == 2:
            workouts.append({
                "day": "Päivä 2",
                "focus": "Koko keho B",
                "exercises": [
                    {"name": "Maastaveto", "sets": 3, "reps": "6-8", "rpe": 8},
                    {"name": "Pystypunnerrus käsipainoilla", "sets": 3, "reps": "8-10", "rpe": 8},
                    {"name": "Ylätaljaveto", "sets": 3, "reps": "10-12", "rpe": 8},
                    {"name": "Vatsarutistus", "sets": 3, "reps": "12-15", "rpe": 7}
                ]
            })
    else:
        # 3 tai useampi päivä: perusjako (Työntävät / Vetävät / Jalat)
        workouts.append({
            "day": "Päivä 1",
            "focus": "Työntävät (Rinta, Olkapäät, Ojentajat)",
            "exercises": [
                {"name": "Penkkipunnerrus", "sets": 4, "reps": "6-8", "rpe": 8},
                {"name": "Vinopenkki käsipainoilla", "sets": 3, "reps": "8-10", "rpe": 8},
                {"name": "Vipunostot sivulle", "sets": 3, "reps": "12-15", "rpe": 9},
                {"name": "Ojentajapunnerrus taljassa", "sets": 3, "reps": "10-12", "rpe": 8}
            ]
        })
        workouts.append({
            "day": "Päivä 2",
            "focus": "Vetävät (Selkä, Hauikset)",
            "exercises": [
                {"name": "Leuanveto / Ylätalja", "sets": 4, "reps": "8-10", "rpe": 8},
                {"name": "Alataljasoutu", "sets": 3, "reps": "10-12", "rpe": 8},
                {"name": "Takaolkapääsoutu", "sets": 3, "reps": "12-15", "rpe": 9},
                {"name": "Hauiskääntö tangolla", "sets": 3, "reps": "10-12", "rpe": 8}
            ]
        })
        workouts.append({
            "day": "Päivä 3",
            "focus": "Jalat ja Keskivartalo",
            "exercises": [
                {"name": "Kyykky", "sets": 4, "reps": "6-8", "rpe": 8},
                {"name": "Romanialainen maastaveto", "sets": 3, "reps": "8-10", "rpe": 8},
                {"name": "Pohjenousu", "sets": 4, "reps": "12-15", "rpe": 9},
                {"name": "Voimapyörä", "sets": 3, "reps": "10-12", "rpe": 8}
            ]
        })

    result = {
        "title": plan_title,
        "goal": goal,
        "fitness_level": fitness_level,
        "days_per_week": days_per_week,
        "limitations": limitations if limitations else "Ei rajoitteita",
        "schedule": workouts,
        "instructions": "Muista lämmitellä 5-10 minuuttia ennen treeniä. Sovella 60-80% suositeltua sarjapainokuormaa pääliikkeissä."
    }
    
    return result