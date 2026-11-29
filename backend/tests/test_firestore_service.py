import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

import firebase_admin
from google.api_core.exceptions import AlreadyExists

from app.services import firestore_service
from app.services.firestore_service import (
    FirestoreConfigurationError,
    FirestoreExerciseAlreadyExists,
    FirestoreRecordNotFound,
    delete_meal_plan,
    delete_user_exercises,
    delete_workout_log,
    get_user_meal_plans,
    save_meal_plan,
    save_user_exercise,
    save_workout_plan,
)


class FirestoreServiceTests(unittest.TestCase):
    def tearDown(self):
        firestore_service._get_firestore_client.cache_clear()

    def test_missing_service_account_path_has_actionable_error(self):
        with tempfile.TemporaryDirectory() as directory:
            missing_path = Path(directory) / "missing.json"
            with patch.dict(
                os.environ,
                {
                    "FIREBASE_CREDENTIALS_JSON": "",
                    "FIREBASE_CREDENTIALS_PATH": str(missing_path),
                },
            ):
                with self.assertRaisesRegex(
                    FirestoreConfigurationError,
                    "FIREBASE_CREDENTIALS_PATH",
                ):
                    firestore_service._get_firestore_client()

    def test_invalid_service_account_json_has_clear_error(self):
        with tempfile.TemporaryDirectory() as directory:
            invalid_path = Path(directory) / "invalid.json"
            invalid_path.write_text("not a service account", encoding="utf-8")
            with patch.dict(
                os.environ,
                {
                    "FIREBASE_CREDENTIALS_JSON": "",
                    "FIREBASE_CREDENTIALS_PATH": str(invalid_path),
                },
            ):
                with self.assertRaisesRegex(
                    FirestoreConfigurationError,
                    "is invalid or unreadable",
                ):
                    firestore_service._get_firestore_client()

    def test_missing_both_credential_options_has_actionable_error(self):
        with patch.dict(
            os.environ,
            {"FIREBASE_CREDENTIALS_JSON": "", "FIREBASE_CREDENTIALS_PATH": ""},
        ):
            with self.assertRaisesRegex(
                FirestoreConfigurationError,
                "FIREBASE_CREDENTIALS_JSON or FIREBASE_CREDENTIALS_PATH",
            ):
                firestore_service._load_firebase_credential()

    def test_invalid_inline_json_has_clear_error(self):
        with patch.dict(
            os.environ,
            {
                "FIREBASE_CREDENTIALS_JSON": "{invalid",
                "FIREBASE_CREDENTIALS_PATH": "",
            },
        ):
            with self.assertRaisesRegex(
                FirestoreConfigurationError,
                "FIREBASE_CREDENTIALS_JSON must contain valid JSON",
            ):
                firestore_service._load_firebase_credential()

    def test_inline_json_is_preferred_and_escaped_newlines_are_normalized(self):
        credential_info = {
            "type": "service_account",
            "project_id": "test-project",
            "private_key": "first-line\\nsecond-line",
        }
        expected_info = {
            **credential_info,
            "private_key": "first-line\nsecond-line",
        }
        expected_credential = object()
        with patch.dict(
            os.environ,
            {
                "FIREBASE_CREDENTIALS_JSON": json.dumps(credential_info),
                "FIREBASE_CREDENTIALS_PATH": "missing-file.json",
            },
        ):
            with patch(
                "firebase_admin.credentials.Certificate",
                return_value=expected_credential,
            ) as certificate:
                result = firestore_service._load_firebase_credential()

        self.assertIs(result, expected_credential)
        certificate.assert_called_once_with(expected_info)

    def test_path_credentials_are_loaded_as_json_objects(self):
        credential_info = {
            "type": "service_account",
            "project_id": "test-project",
            "private_key": "test-key",
        }
        with tempfile.TemporaryDirectory() as directory:
            credential_path = Path(directory) / "service-account.json"
            credential_path.write_text(json.dumps(credential_info), encoding="utf-8")
            expected_credential = object()
            with patch.dict(
                os.environ,
                {
                    "FIREBASE_CREDENTIALS_JSON": "",
                    "FIREBASE_CREDENTIALS_PATH": str(credential_path),
                },
            ):
                with patch(
                    "firebase_admin.credentials.Certificate",
                    return_value=expected_credential,
                ) as certificate:
                    result = firestore_service._load_firebase_credential()

        self.assertIs(result, expected_credential)
        certificate.assert_called_once_with(credential_info)

    def test_default_app_is_initialized_only_once(self):
        with tempfile.TemporaryDirectory() as directory:
            credential_path = Path(directory) / "service-account.json"
            credential_path.write_text("{}", encoding="utf-8")
            expected_client = object()
            with (
                patch.dict(
                    os.environ,
                    {
                        "FIREBASE_CREDENTIALS_JSON": "",
                        "FIREBASE_CREDENTIALS_PATH": str(credential_path),
                    },
                ),
                patch.object(firebase_admin, "get_app", side_effect=ValueError),
                patch.object(
                    firebase_admin,
                    "initialize_app",
                    return_value=object(),
                ) as initialize,
                patch(
                    "firebase_admin.credentials.Certificate",
                    return_value=object(),
                ),
                patch(
                    "firebase_admin.firestore.client",
                    return_value=expected_client,
                ) as create_client,
            ):
                first = firestore_service._get_firestore_client()
                second = firestore_service._get_firestore_client()

        self.assertIs(first, expected_client)
        self.assertIs(second, expected_client)
        initialize.assert_called_once()
        create_client.assert_called_once()

    def test_delete_does_not_remove_another_users_record(self):
        snapshot = Mock(exists=True)
        snapshot.to_dict.return_value = {"user_id": 41}
        document = Mock()
        document.get.return_value = snapshot
        collection = Mock()
        collection.document.return_value = document
        client = Mock()
        client.collection.return_value = collection

        with patch(
            "app.services.firestore_service._get_firestore_client",
            return_value=client,
        ):
            with self.assertRaises(FirestoreRecordNotFound):
                delete_workout_log(42, "workout-id")

        document.delete.assert_not_called()

    def test_saving_custom_exercise_creates_a_user_scoped_library_entry(self):
        exercise_document = Mock()
        collection = Mock()
        collection.document.return_value = exercise_document
        client = Mock()
        client.collection.return_value = collection

        with patch(
            "app.services.firestore_service._get_firestore_client",
            return_value=client,
        ):
            saved = save_user_exercise(
                42,
                {
                    "name": "  Kettlebell swing ",
                    "sets": 3,
                    "reps": " 12 ",
                    "rpe": 7,
                    "focus_areas": ["Power"],
                },
            )

        exercise_document.create.assert_called_once()
        payload = exercise_document.create.call_args.args[0]
        document_id = collection.document.call_args.args[0]
        self.assertEqual(payload["user_id"], 42)
        self.assertEqual(payload["name"], "Kettlebell swing")
        self.assertEqual(payload["reps"], "12")
        self.assertEqual(payload["source"], "custom")
        self.assertEqual(payload["fitness_level"], "Custom")
        self.assertEqual(saved["id"], document_id)

    def test_saving_custom_exercise_reports_duplicate_names(self):
        exercise_document = Mock()
        exercise_document.create.side_effect = AlreadyExists("already exists")
        collection = Mock()
        collection.document.return_value = exercise_document
        client = Mock()
        client.collection.return_value = collection

        with patch(
            "app.services.firestore_service._get_firestore_client",
            return_value=client,
        ):
            with self.assertRaises(FirestoreExerciseAlreadyExists):
                save_user_exercise(
                    42,
                    {
                        "name": "Kettlebell swing",
                        "sets": 3,
                        "reps": "12",
                        "rpe": 7,
                    },
                )

    def test_bulk_delete_checks_all_ownership_before_deleting(self):
        snapshots = [
            Mock(exists=True),
            Mock(exists=True),
        ]
        snapshots[0].to_dict.return_value = {"user_id": 42}
        snapshots[1].to_dict.return_value = {"user_id": 7}
        documents = [Mock(), Mock()]
        for document, snapshot in zip(documents, snapshots):
            document.get.return_value = snapshot
        collection = Mock()
        collection.document.side_effect = documents
        client = Mock()
        client.collection.return_value = collection

        with patch(
            "app.services.firestore_service._get_firestore_client",
            return_value=client,
        ):
            with self.assertRaises(FirestoreRecordNotFound):
                delete_user_exercises(42, ["owned", "other-user"])

        client.batch.assert_not_called()
        for document in documents:
            document.delete.assert_not_called()

    def test_saving_workout_plan_also_saves_unique_user_exercises(self):
        plan_document = Mock()
        plan_document.id = "plan-1"
        plan_collection = Mock()
        plan_collection.document.return_value = plan_document

        library_documents = {}
        library_collection = Mock()

        def get_library_document(document_id):
            return library_documents.setdefault(document_id, Mock())

        library_collection.document.side_effect = get_library_document

        batch = Mock()
        client = Mock()
        client.collection.side_effect = lambda name: {
            "workout_plans": plan_collection,
            "exercise_library": library_collection,
        }[name]
        client.batch.return_value = batch

        plan = {
            "title": "Generated plan",
            "fitness_level": "intermediate",
            "schedule": [
                {
                    "focus": "Upper body",
                    "exercises": [
                        {"name": "Bench Press", "sets": 3, "reps": "8", "rpe": 7}
                    ],
                },
                {
                    "focus": "Strength",
                    "exercises": [
                        {"name": " bench   press ", "sets": 4, "reps": "6", "rpe": 8}
                    ],
                },
            ],
        }

        with patch(
            "app.services.firestore_service._get_firestore_client",
            return_value=client,
        ):
            saved = save_workout_plan(42, plan)

        self.assertEqual(saved["id"], "plan-1")
        self.assertEqual(len(library_documents), 1)
        self.assertEqual(batch.set.call_count, 2)
        saved_plan_data = batch.set.call_args_list[0].args[1]
        self.assertEqual(saved_plan_data["user_id"], 42)
        self.assertEqual(saved_plan_data["plan"], plan)
        library_write = batch.set.call_args_list[1]
        library_data = library_write.args[1]
        self.assertEqual(library_data["user_id"], 42)
        self.assertEqual(library_data["name"], "Bench Press")
        self.assertEqual(library_data["sets"], 4)
        self.assertEqual(library_data["focus_areas"], ["Upper body", "Strength"])
        self.assertEqual(library_data["source"], "ai_generated")
        batch.commit.assert_called_once()

    def test_meal_plans_are_saved_and_listed_for_the_authenticated_user(self):
        plan = {
            "title": "Balanced week",
            "daily_calories": 2200,
            "days": [],
        }
        saved_document = Mock()
        saved_document.id = "meal-plan-1"
        snapshot = Mock()
        snapshot.id = "meal-plan-1"
        snapshot.to_dict.return_value = {
            "user_id": 42,
            "plan": plan,
            "created_at": "2026-11-29T10:00:00+00:00",
        }
        query = Mock()
        query.stream.return_value = [snapshot]
        collection = Mock()
        collection.document.return_value = saved_document
        collection.where.return_value = query
        client = Mock()
        client.collection.return_value = collection

        with patch(
            "app.services.firestore_service._get_firestore_client",
            return_value=client,
        ):
            saved = save_meal_plan(42, plan)
            listed = get_user_meal_plans(42)

        self.assertEqual(saved["id"], "meal-plan-1")
        self.assertEqual(saved_document.set.call_args.args[0]["user_id"], 42)
        self.assertEqual(listed[0]["plan"], plan)
        collection.where.assert_called_once_with("user_id", "==", 42)

    def test_meal_plan_delete_checks_ownership(self):
        snapshot = Mock(exists=True)
        snapshot.to_dict.return_value = {"user_id": 42}
        document = Mock()
        document.get.return_value = snapshot
        collection = Mock()
        collection.document.return_value = document
        client = Mock()
        client.collection.return_value = collection

        with patch(
            "app.services.firestore_service._get_firestore_client",
            return_value=client,
        ):
            delete_meal_plan(42, "meal-plan-1")

        document.delete.assert_called_once()

        snapshot.to_dict.return_value = {"user_id": 7}
        document.delete.reset_mock()
        with patch(
            "app.services.firestore_service._get_firestore_client",
            return_value=client,
        ):
            with self.assertRaises(FirestoreRecordNotFound):
                delete_meal_plan(42, "another-users-plan")

        document.delete.assert_not_called()


if __name__ == "__main__":
    unittest.main()
