import os
import unittest
from unittest.mock import patch

from sqlalchemy import inspect

from app import create_app
from app.core import config
from app.db.session import db
from app.models.user import User
from app.services.firestore_service import (
    FirestoreConfigurationError,
    FirestoreExerciseAlreadyExists,
    FirestoreRecordNotFound,
    FirestoreUnavailableError,
)


class ApiTests(unittest.TestCase):
    def test_default_database_config_uses_a_local_sqlite_file(self):
        self.assertTrue(config.SQLALCHEMY_DATABASE_URI.startswith("sqlite:///"))
        self.assertTrue(config.DATABASE_PATH.endswith(".db"))

    def setUp(self):
        self.app = create_app(
            {
                "SQLALCHEMY_DATABASE_URI": "sqlite://",
                "TESTING": True,
            }
        )
        self.client = self.app.test_client()
        registration_code_patch = patch.dict(
            os.environ,
            {"REGISTRATION_CODE": "test-team-code"},
        )
        registration_code_patch.start()
        self.addCleanup(registration_code_patch.stop)
        with self.app.app_context():
            self.assertIn("users", inspect(db.engine).get_table_names())
            db.create_all()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()
            db.engine.dispose()

    def test_health_is_json_and_allows_local_frontend_origin(self):
        response = self.client.get(
            "/api/health",
            headers={"Origin": "http://localhost:5173"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"status": "ok"})
        self.assertEqual(
            response.headers["Access-Control-Allow-Origin"],
            "http://localhost:5173",
        )

    def test_auth_preflight_allows_json_and_authorization_headers(self):
        response = self.client.options(
            "/api/auth/login",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type,authorization",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.headers["Access-Control-Allow-Origin"],
            "http://localhost:5173",
        )
        self.assertIn(
            "POST",
            response.headers["Access-Control-Allow-Methods"].split(", "),
        )
        self.assertIn(
            "PATCH",
            response.headers["Access-Control-Allow-Methods"].split(", "),
        )
        self.assertIn(
            "DELETE",
            response.headers["Access-Control-Allow-Methods"].split(", "),
        )
        allowed_headers = {
            header.strip().lower()
            for header in response.headers["Access-Control-Allow-Headers"].split(",")
        }
        self.assertTrue({"content-type", "authorization"}.issubset(allowed_headers))

    def test_auth_requires_json_object(self):
        response = self.client.post(
            "/api/auth/register",
            data="not json",
            content_type="text/plain",
        )

        self.assertEqual(response.status_code, 415)
        self.assertIsInstance(response.get_json()["error"], str)

    def test_malformed_json_returns_json_error(self):
        response = self.client.post(
            "/api/auth/register",
            data="{",
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIsInstance(response.get_json()["error"], str)

    def test_register_and_login_use_json(self):
        register_response = self.client.post(
            "/api/auth/register",
            json={
                "email": "alex@example.com",
                "password": "test-password",
                "first_name": "Alex",
                "last_name": "Morgan",
                "inviteCode": "test-team-code",
            },
        )

        self.assertEqual(register_response.status_code, 201)
        self.assertEqual(
            register_response.get_json()["user"]["first_name"],
            "Alex",
        )
        self.assertTrue(register_response.get_json()["token"])

        login_response = self.client.post(
            "/api/auth/login",
            json={
                "email": "alex@example.com",
                "password": "test-password",
            },
        )

        self.assertEqual(login_response.status_code, 200)
        self.assertTrue(login_response.get_json()["token"])

    def test_register_rejects_an_incorrect_code_without_creating_a_user(self):
        response = self.client.post(
            "/api/auth/register",
            json={
                "email": "wrong-code@example.com",
                "password": "test-password",
                "inviteCode": "wrong-code",
            },
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            response.get_json(),
            {"error": "Virheellinen rekisteröintikoodi"},
        )
        with self.app.app_context():
            self.assertEqual(User.query.count(), 0)

    def test_register_requires_a_nonempty_configured_code(self):
        payload = {
            "email": "unconfigured@example.com",
            "password": "test-password",
            "inviteCode": "test-team-code",
        }

        for configured_code in (None, ""):
            with self.subTest(configured_code=configured_code):
                with patch.dict(os.environ, {}, clear=False):
                    if configured_code is None:
                        os.environ.pop("REGISTRATION_CODE", None)
                    else:
                        os.environ["REGISTRATION_CODE"] = configured_code

                    response = self.client.post(
                        "/api/auth/register",
                        json=payload,
                    )

                self.assertEqual(response.status_code, 403)
                self.assertEqual(
                    response.get_json(),
                    {"error": "Virheellinen rekisteröintikoodi"},
                )
                with self.app.app_context():
                    self.assertEqual(User.query.count(), 0)

    def create_auth_headers(self):
        response = self.client.post(
            "/api/auth/register",
            json={
                "email": "ai-user@example.com",
                "password": "test-password",
                "first_name": "AI",
                "last_name": "User",
                "inviteCode": "test-team-code",
            },
        )
        return {"Authorization": f"Bearer {response.get_json()['token']}"}

    def test_ai_chat_requires_authentication(self):
        response = self.client.post("/api/ai/chat", json={"prompt": "Hello"})

        self.assertEqual(response.status_code, 401)

    def test_ai_chat_returns_generated_reply(self):
        headers = self.create_auth_headers()
        history = [{"role": "user", "text": "I want to improve my squat."}]
        with patch("app.api.v1.ai.generate_text", return_value="Start with a light warm-up.") as generate:
            response = self.client.post(
                "/api/ai/chat",
                headers=headers,
                json={"prompt": "What should I do next?", "history": history},
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"reply": "Start with a light warm-up."})
        generate.assert_called_once_with(
            "What should I do next?",
            history=history,
            context="",
        )

    def test_ai_chat_rejects_oversized_prompt(self):
        headers = self.create_auth_headers()

        response = self.client.post(
            "/api/ai/chat",
            headers=headers,
            json={"prompt": "x" * 1001},
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("1,000 characters", response.get_json()["error"])

    def test_ai_workout_plan_returns_generated_plan(self):
        headers = self.create_auth_headers()
        plan = {
            "title": "Strength plan",
            "schedule": [{"day": "Day 1", "focus": "Full body", "exercises": []}],
        }
        with patch("app.api.v1.ai.generate_workout_plan", return_value=plan) as generate:
            response = self.client.post(
                "/api/ai/workout-plan",
                headers=headers,
                json={
                    "goal": "Build strength",
                    "fitness_level": "beginner",
                    "days_per_week": 1,
                },
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"plan": plan})
        generate.assert_called_once_with(
            goal="Build strength",
            fitness_level="beginner",
            days_per_week=1,
            limitations="",
        )

    def test_tracking_routes_require_authentication(self):
        response = self.client.get("/api/tracking/workouts")

        self.assertEqual(response.status_code, 401)
        self.assertIsInstance(response.get_json()["error"], str)

    def test_exercise_library_requires_authentication(self):
        response = self.client.get("/api/exercises/library")

        self.assertEqual(response.status_code, 401)
        self.assertIsInstance(response.get_json()["error"], str)

    def test_exercise_library_is_loaded_for_the_authenticated_user(self):
        headers = self.create_auth_headers()
        with self.app.app_context():
            user_id = User.query.filter_by(email="ai-user@example.com").one().id
        with patch(
            "app.api.v1.exercises.get_user_exercise_library",
            return_value=[],
        ) as get_library:
            response = self.client.get(
                "/api/exercises/library",
                headers=headers,
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"exercises": []})
        get_library.assert_called_once_with(user_id)

    def test_custom_exercise_is_created_for_the_authenticated_user(self):
        headers = self.create_auth_headers()
        exercise = {
            "id": "exercise-1",
            "name": "Kettlebell swing",
            "source": "custom",
        }
        with self.app.app_context():
            user_id = User.query.filter_by(email="ai-user@example.com").one().id
        with patch(
            "app.api.v1.exercises.save_user_exercise",
            return_value=exercise,
        ) as save_exercise:
            response = self.client.post(
                "/api/exercises/library",
                headers=headers,
                json={
                    "name": " Kettlebell swing ",
                    "sets": 3,
                    "reps": "12",
                    "rpe": 7,
                    "focus_areas": ["Power", "Power", "Full body"],
                },
            )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.get_json(), {"exercise": exercise})
        save_exercise.assert_called_once_with(
            user_id,
            {
                "name": "Kettlebell swing",
                "sets": 3,
                "reps": "12",
                "rpe": 7,
                "focus_areas": ["Power", "Full body"],
            },
        )

    def test_custom_exercise_rejects_duplicate_name(self):
        headers = self.create_auth_headers()
        with patch(
            "app.api.v1.exercises.save_user_exercise",
            side_effect=FirestoreExerciseAlreadyExists("Kettlebell swing"),
        ):
            response = self.client.post(
                "/api/exercises/library",
                headers=headers,
                json={
                    "name": "Kettlebell swing",
                    "sets": 3,
                    "reps": "12",
                },
            )

        self.assertEqual(response.status_code, 409)
        self.assertIsInstance(response.get_json()["error"], str)

    def test_custom_exercise_requires_valid_input(self):
        headers = self.create_auth_headers()
        with patch("app.api.v1.exercises.save_user_exercise") as save_exercise:
            response = self.client.post(
                "/api/exercises/library",
                headers=headers,
                json={"name": "   "},
            )

        self.assertEqual(response.status_code, 400)
        self.assertIsInstance(response.get_json()["error"], str)
        save_exercise.assert_not_called()

    def test_bulk_delete_uses_authenticated_user_and_validates_ids(self):
        headers = self.create_auth_headers()
        with self.app.app_context():
            user_id = User.query.filter_by(email="ai-user@example.com").one().id
        with patch(
            "app.api.v1.exercises.delete_user_exercises",
            return_value=2,
        ) as delete_exercises:
            response = self.client.delete(
                "/api/exercises/library",
                headers=headers,
                json={"ids": ["exercise-1", "exercise-2"]},
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"deleted_count": 2})
        delete_exercises.assert_called_once_with(
            user_id,
            ["exercise-1", "exercise-2"],
        )

        with patch(
            "app.api.v1.exercises.delete_user_exercises",
        ) as delete_exercises:
            invalid_response = self.client.delete(
                "/api/exercises/library",
                headers=headers,
                json={"ids": ["", "exercise-2"]},
            )

        self.assertEqual(invalid_response.status_code, 400)
        self.assertIsInstance(invalid_response.get_json()["error"], str)
        delete_exercises.assert_not_called()

    def test_workout_tracking_crud_uses_authenticated_user(self):
        headers = self.create_auth_headers()
        workout = {
            "id": "workout-1",
            "exercise": "Squat",
            "weight": 70,
            "reps": 8,
            "sets": 3,
            "rpe": 7,
            "notes": "",
            "created_at": "2026-11-29T10:00:00+00:00",
        }
        with self.app.app_context():
            user_id = User.query.filter_by(email="ai-user@example.com").one().id
        with (
            patch("app.api.v1.tracking.save_workout_log", return_value=workout) as save,
            patch("app.api.v1.tracking.get_user_workouts", return_value=[workout]) as fetch,
            patch("app.api.v1.tracking.update_workout_log", return_value=workout) as update,
            patch("app.api.v1.tracking.delete_workout_log") as delete,
        ):
            created = self.client.post(
                "/api/tracking/workouts",
                headers=headers,
                json={
                    "exercise": "Squat",
                    "weight": 70,
                    "reps": 8,
                    "sets": 3,
                    "rpe": 7,
                    "notes": "",
                },
            )
            listed = self.client.get("/api/tracking/workouts", headers=headers)
            edited = self.client.patch(
                "/api/tracking/workouts/workout-1",
                headers=headers,
                json={"weight": 72.5},
            )
            removed = self.client.delete(
                "/api/tracking/workouts/workout-1",
                headers=headers,
            )

        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.get_json()["workout"]["id"], "workout-1")
        self.assertEqual(listed.get_json(), {"workouts": [workout]})
        self.assertEqual(edited.status_code, 200)
        self.assertEqual(removed.status_code, 200)
        save.assert_called_once_with(
            user_id,
            {
                "exercise": "Squat",
                "weight": 70,
                "reps": 8,
                "sets": 3,
                "rpe": 7,
                "notes": "",
            },
        )
        fetch.assert_called_once_with(user_id)
        update.assert_called_once_with(user_id, "workout-1", {"weight": 72.5})
        delete.assert_called_once_with(user_id, "workout-1")

    def test_nutrition_tracking_crud_uses_authenticated_user(self):
        headers = self.create_auth_headers()
        meal = {
            "id": "meal-1",
            "meal_name": "Lunch",
            "description": "Rice and vegetables",
            "calories": 500,
            "protein_g": 30,
            "carbs_g": 55,
            "fat_g": 12,
            "created_at": "2026-11-29T10:00:00+00:00",
        }
        with self.app.app_context():
            user_id = User.query.filter_by(email="ai-user@example.com").one().id
        with (
            patch("app.api.v1.tracking.save_nutrition_log", return_value=meal) as save,
            patch("app.api.v1.tracking.get_user_nutrition", return_value=[meal]) as fetch,
            patch("app.api.v1.tracking.update_nutrition_log", return_value=meal) as update,
            patch("app.api.v1.tracking.delete_nutrition_log") as delete,
        ):
            created = self.client.post(
                "/api/tracking/nutrition",
                headers=headers,
                json={
                    "meal_name": "Lunch",
                    "description": "Rice and vegetables",
                    "calories": 500,
                    "protein_g": 30,
                    "carbs_g": 55,
                    "fat_g": 12,
                },
            )
            listed = self.client.get("/api/tracking/nutrition", headers=headers)
            edited = self.client.patch(
                "/api/tracking/nutrition/meal-1",
                headers=headers,
                json={"calories": 520},
            )
            removed = self.client.delete(
                "/api/tracking/nutrition/meal-1",
                headers=headers,
            )

        self.assertEqual(created.status_code, 201)
        self.assertEqual(listed.get_json(), {"nutrition": [meal]})
        self.assertEqual(edited.status_code, 200)
        self.assertEqual(removed.status_code, 200)
        save.assert_called_once_with(
            user_id,
            {
                "meal_name": "Lunch",
                "description": "Rice and vegetables",
                "calories": 500,
                "protein_g": 30,
                "carbs_g": 55,
                "fat_g": 12,
            },
        )
        fetch.assert_called_once_with(user_id)
        update.assert_called_once_with(user_id, "meal-1", {"calories": 520})
        delete.assert_called_once_with(user_id, "meal-1")

    def test_tracking_rejects_invalid_values_without_calling_firestore(self):
        headers = self.create_auth_headers()
        with patch("app.api.v1.tracking.save_workout_log") as save:
            response = self.client.post(
                "/api/tracking/workouts",
                headers=headers,
                json={"exercise": "Squat", "weight": -1, "reps": 0},
            )

        self.assertEqual(response.status_code, 400)
        self.assertIsInstance(response.get_json()["error"], str)

    def test_weekly_meal_plan_is_generated_saved_and_scoped_to_user(self):
        headers = self.create_auth_headers()
        plan = {
            "title": "Balanced week",
            "goal": "Support training",
            "daily_calories": 2200,
            "days": [],
        }
        saved = {
            "id": "meal-plan-1",
            "user_id": 1,
            "plan": plan,
            "created_at": "2026-11-29T10:00:00+00:00",
        }
        with self.app.app_context():
            user_id = User.query.filter_by(email="ai-user@example.com").one().id
        with (
            patch(
                "app.api.v1.meal_plans.generate_weekly_meal_plan",
                return_value=plan,
            ) as generate,
            patch(
                "app.api.v1.meal_plans.save_meal_plan",
                return_value=saved,
            ) as save,
            patch(
                "app.api.v1.meal_plans.get_user_meal_plans",
                return_value=[saved],
            ) as fetch,
        ):
            response = self.client.post(
                "/api/meal-plans/generate",
                headers=headers,
                json={
                    "goal": " Support training ",
                    "daily_calories": 2200,
                    "dietary_preferences": " vegetarian ",
                    "foods_to_avoid": " peanuts ",
                },
            )
            listed = self.client.get("/api/meal-plans", headers=headers)

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.get_json(), {"meal_plan": saved})
        generate.assert_called_once_with(
            goal="Support training",
            daily_calories=2200,
            dietary_preferences="vegetarian",
            foods_to_avoid="peanuts",
        )
        save.assert_called_once_with(user_id, plan)
        self.assertEqual(listed.get_json(), {"meal_plans": [saved]})
        fetch.assert_called_once_with(user_id)

    def test_weekly_meal_plan_requires_auth_and_rejects_unsafe_calorie_target(self):
        unauthenticated = self.client.get("/api/meal-plans")
        self.assertEqual(unauthenticated.status_code, 401)

        headers = self.create_auth_headers()
        with patch("app.api.v1.meal_plans.generate_weekly_meal_plan") as generate:
            response = self.client.post(
                "/api/meal-plans/generate",
                headers=headers,
                json={"goal": "Balanced meals", "daily_calories": 1000},
            )

        self.assertEqual(response.status_code, 400)
        self.assertIsInstance(response.get_json()["error"], str)
        generate.assert_not_called()

    def test_weekly_meal_plan_delete_uses_authenticated_user(self):
        headers = self.create_auth_headers()
        with self.app.app_context():
            user_id = User.query.filter_by(email="ai-user@example.com").one().id
        with patch("app.api.v1.meal_plans.delete_meal_plan") as delete_plan:
            response = self.client.delete(
                "/api/meal-plans/meal-plan-1",
                headers=headers,
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"message": "Weekly meal plan deleted."})
        delete_plan.assert_called_once_with(user_id, "meal-plan-1")

        with patch(
            "app.api.v1.meal_plans.delete_meal_plan",
            side_effect=FirestoreRecordNotFound(),
        ):
            missing_response = self.client.delete(
                "/api/meal-plans/meal-plan-2",
                headers=headers,
            )

        self.assertEqual(missing_response.status_code, 404)
        self.assertIsInstance(missing_response.get_json()["error"], str)

    def test_workout_tracking_accepts_optional_sets_as_null(self):
        headers = self.create_auth_headers()
        workout = {
            "id": "workout-without-sets",
            "exercise": "Walking",
            "weight": 0,
            "reps": 1,
            "sets": None,
            "rpe": None,
            "notes": "",
            "created_at": "2026-11-29T10:00:00+00:00",
        }
        with patch(
            "app.api.v1.tracking.save_workout_log",
            return_value=workout,
        ) as save:
            response = self.client.post(
                "/api/tracking/workouts",
                headers=headers,
                json={
                    "exercise": "Walking",
                    "weight": 0,
                    "reps": 1,
                    "sets": None,
                    "rpe": None,
                    "notes": "",
                },
            )

        with self.app.app_context():
            user_id = User.query.filter_by(email="ai-user@example.com").one().id

        self.assertEqual(response.status_code, 201)
        save.assert_called_once_with(
            user_id,
            {
                "exercise": "Walking",
                "weight": 0,
                "reps": 1,
                "sets": None,
                "rpe": None,
                "notes": "",
            },
        )

    def test_firestore_errors_are_json_and_do_not_leak_internal_details(self):
        headers = self.create_auth_headers()
        with patch(
            "app.api.v1.tracking.get_user_nutrition",
            side_effect=FirestoreUnavailableError("internal credential detail"),
        ):
            response = self.client.get("/api/tracking/nutrition", headers=headers)

        self.assertEqual(response.status_code, 503)
        self.assertIsInstance(response.get_json()["error"], str)
        self.assertNotIn("internal credential detail", response.get_data(as_text=True))

    def test_saved_workout_plan_crud_and_completion_are_user_scoped(self):
        headers = self.create_auth_headers()
        plan = {
            "title": "Strength plan",
            "goal": "Build strength",
            "fitness_level": "beginner",
            "days_per_week": 1,
            "limitations": "",
            "schedule": [
                {
                    "day": "Day 1",
                    "focus": "Full body",
                    "exercises": [
                        {"name": "Squat", "sets": 3, "reps": "8", "rpe": 7}
                    ],
                }
            ],
            "instructions": "Warm up first.",
        }
        saved = {
            "id": "plan-1",
            "plan": plan,
            "completed_exercises": [],
            "created_at": "2026-11-29T10:00:00+00:00",
        }
        with self.app.app_context():
            user_id = User.query.filter_by(email="ai-user@example.com").one().id
        with (
            patch("app.api.v1.workouts.generate_workout_plan", return_value=plan),
            patch("app.api.v1.workouts.save_workout_plan", return_value=saved) as save,
            patch("app.api.v1.workouts.get_user_workout_plans", return_value=[saved]) as fetch,
            patch("app.api.v1.workouts.update_workout_plan", return_value=saved) as update,
            patch(
                "app.api.v1.workouts.set_workout_plan_completion",
                return_value={**saved, "completed_exercises": ["day-0-exercise-0"]},
            ) as completion,
            patch("app.api.v1.workouts.delete_workout_plan") as delete,
        ):
            created = self.client.post(
                "/api/workouts/generate",
                headers=headers,
                json={"goal": "Build strength", "days_per_week": 1},
            )
            listed = self.client.get("/api/workouts/my-plans", headers=headers)
            edited = self.client.patch(
                "/api/workouts/my-plans/plan-1",
                headers=headers,
                json={"days_per_week": 2},
            )
            marked = self.client.patch(
                "/api/workouts/my-plans/plan-1/completion",
                headers=headers,
                json={"exercise_id": "day-0-exercise-0", "completed": True},
            )
            removed = self.client.delete(
                "/api/workouts/my-plans/plan-1",
                headers=headers,
            )

        self.assertEqual(created.status_code, 201)
        self.assertEqual(listed.get_json(), {"workout_plans": [saved]})
        self.assertEqual(edited.status_code, 200)
        self.assertEqual(marked.status_code, 200)
        self.assertEqual(removed.status_code, 200)
        save.assert_called_once_with(user_id, plan)
        fetch.assert_called_once_with(user_id)
        update.assert_called_once_with(user_id, "plan-1", {"days_per_week": 2})
        completion.assert_called_once_with(user_id, "plan-1", "day-0-exercise-0", True)
        delete.assert_called_once_with(user_id, "plan-1")


if __name__ == "__main__":
    unittest.main()
