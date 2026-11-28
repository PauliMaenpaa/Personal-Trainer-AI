import os
import unittest
from unittest.mock import patch

from sqlalchemy import inspect

from app import create_app
from app.core import config
from app.db.session import db
from app.models.user import User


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


if __name__ == "__main__":
    unittest.main()
