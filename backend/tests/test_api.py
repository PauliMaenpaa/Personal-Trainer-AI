import unittest

from app import create_app
from app.core import config
from app.db.session import db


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
        with self.app.app_context():
            db.create_all()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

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


if __name__ == "__main__":
    unittest.main()
