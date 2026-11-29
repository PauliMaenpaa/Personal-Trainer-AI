import json
import os
import unittest
from unittest.mock import Mock, patch

from app.services.ai_service import (
    AIServiceError,
    generate_text,
    generate_weekly_meal_plan,
    generate_workout_plan,
)


def sample_weekly_meal_plan():
    meal_types = ["Breakfast", "Lunch", "Dinner", "Snack"]
    meal_calories = [550, 600, 700, 350]
    return {
        "title": "Balanced training week",
        "goal": "Support training",
        "daily_calories": 2200,
        "dietary_preferences": "None specified.",
        "foods_to_avoid": "None specified.",
        "days": [
            {
                "day": day,
                "meals": [
                    {
                        "meal_type": meal_type,
                        "name": f"{meal_type} bowl",
                        "description": "A balanced meal.",
                        "calories": calories,
                        "protein_g": 30,
                        "carbs_g": 55,
                        "fat_g": 18,
                    }
                    for meal_type, calories in zip(meal_types, meal_calories)
                ],
            }
            for day in (
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday",
            )
        ],
        "instructions": "Adjust portions to your needs.",
    }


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

    @patch("app.services.ai_service.generate_text")
    def test_generate_weekly_meal_plan_validates_and_normalizes_output(self, generate):
        generate.return_value = json.dumps(sample_weekly_meal_plan())

        plan = generate_weekly_meal_plan(
            goal="Support training",
            daily_calories=2200,
            dietary_preferences="vegetarian",
            foods_to_avoid="peanuts",
        )

        self.assertEqual(len(plan["days"]), 7)
        self.assertEqual(plan["days"][0]["day"], "Monday")
        self.assertEqual(plan["daily_calories"], 2200)
        self.assertEqual(plan["dietary_preferences"], "vegetarian")
        self.assertEqual(plan["foods_to_avoid"], "peanuts")
        self.assertEqual(
            generate.call_args.kwargs["response_schema"]["type"],
            "OBJECT",
        )

    @patch("app.services.ai_service.generate_text")
    def test_generate_weekly_meal_plan_normalizes_meal_order_and_integer_floats(
        self, generate
    ):
        plan = sample_weekly_meal_plan()
        plan["days"][0]["meals"].reverse()
        plan["days"][0]["meals"][0]["meal_type"] = " snack "
        plan["days"][0]["meals"][0]["calories"] = 350.0
        generate.return_value = json.dumps(plan)

        result = generate_weekly_meal_plan(
            goal="Support training",
            daily_calories=2200,
        )

        self.assertEqual(
            [meal["meal_type"] for meal in result["days"][0]["meals"]],
            ["Breakfast", "Lunch", "Dinner", "Snack"],
        )
        self.assertEqual(result["days"][0]["meals"][3]["calories"], 350)

    @patch("app.services.ai_service.generate_text")
    def test_generate_weekly_meal_plan_rejects_incomplete_week(self, generate):
        plan = sample_weekly_meal_plan()
        plan["days"].pop()
        generate.return_value = json.dumps(plan)

        with self.assertRaises(AIServiceError):
            generate_weekly_meal_plan(
                goal="Support training",
                daily_calories=2200,
            )


if __name__ == "__main__":
    unittest.main()
