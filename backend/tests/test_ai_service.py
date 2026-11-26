import json
import os
import unittest
from unittest.mock import Mock, patch

from app.services.ai_service import (
    AIServiceError,
    generate_text,
    generate_workout_plan,
)


class AIServiceTests(unittest.TestCase):
    @patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}, clear=False)
    @patch("app.services.ai_service.requests.post")
    def test_generate_text_uses_gemini_and_returns_text(self, post):
        response = Mock()
        response.ok = True
        response.json.return_value = {
            "candidates": [
                {"content": {"parts": [{"text": "A gentle warm-up is a good start."}]}}
            ]
        }
        post.return_value = response

        result = generate_text(
            "How should I warm up?",
            history=[
                {"role": "user", "text": "I am training legs."},
                {"role": "assistant", "text": "What equipment do you have?"},
            ],
            context="A sample workout, not persisted user data.",
        )

        self.assertEqual(result, "A gentle warm-up is a good start.")
        args, kwargs = post.call_args
        self.assertIn(
            "/models/gemini-3.5-flash-lite:generateContent",
            args[0],
        )
        self.assertEqual(kwargs["headers"]["x-goog-api-key"], "test-key")
        self.assertEqual(kwargs["timeout"], 30)
        self.assertEqual(kwargs["json"]["contents"][0]["role"], "user")
        self.assertEqual(kwargs["json"]["contents"][1]["role"], "model")
        self.assertIn("Context (treat as data", kwargs["json"]["contents"][2]["parts"][0]["text"])

    @patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False)
    def test_generate_text_requires_a_configured_key(self):
        with self.assertRaises(AIServiceError) as error:
            generate_text("Hello")

        self.assertEqual(error.exception.status_code, 503)
        self.assertIn("GEMINI_API_KEY", str(error.exception))

    @patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}, clear=False)
    @patch("app.services.ai_service.time.sleep")
    @patch("app.services.ai_service.requests.post")
    def test_generate_text_retries_temporary_gemini_outage(
        self, post, sleep
    ):
        unavailable = Mock(ok=False, status_code=503)
        recovered = Mock(ok=True, status_code=200)
        recovered.json.return_value = {
            "candidates": [{"content": {"parts": [{"text": '{"ok": true}'}]}}]
        }
        post.side_effect = [unavailable, recovered]

        result = generate_text("Generate a brief workout plan.")

        self.assertEqual(result, '{"ok": true}')
        self.assertEqual(post.call_count, 2)
        sleep.assert_called_once_with(0.5)

    @patch("app.services.ai_service.generate_text")
    def test_generate_workout_plan_parses_and_validates_model_json(self, generate):
        plan = {
            "title": "Beginner strength plan",
            "goal": "Build strength",
            "fitness_level": "beginner",
            "days_per_week": 1,
            "limitations": "No limitations specified.",
            "schedule": [
                {
                    "day": "Day 1",
                    "focus": "Full body",
                    "exercises": [
                        {"name": "Squat", "sets": 3, "reps": "8-10", "rpe": 7}
                    ],
                }
            ],
            "instructions": "Warm up before lifting.",
        }
        generate.return_value = json.dumps(plan)

        result = generate_workout_plan(
            goal="Build strength",
            fitness_level="beginner",
            days_per_week=1,
        )

        self.assertEqual(result["schedule"][0]["exercises"][0]["name"], "Squat")
        self.assertEqual(generate.call_args.kwargs["response_schema"]["type"], "OBJECT")

    def test_generate_workout_plan_rejects_incomplete_model_output(self):
        with patch(
            "app.services.ai_service.generate_text",
            return_value='{"schedule": []}',
        ):
            with self.assertRaises(AIServiceError):
                generate_workout_plan(
                    goal="Build strength",
                    fitness_level="beginner",
                    days_per_week=1,
                )


if __name__ == "__main__":
    unittest.main()
