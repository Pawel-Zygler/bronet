"""Odporność produkcji: health z bazą, limit rozmiaru bazy dla symulatora, zamykanie połączeń."""
import os
import unittest
from unittest import mock

from support import BackendTestCase

from fastapi.testclient import TestClient

from app.main import app


class HealthCheckTest(BackendTestCase):
    def test_health_ok_when_database_works(self) -> None:
        res = TestClient(app).get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json(), {"status": "ok", "database": "ok"})

    def test_health_503_when_database_fails(self) -> None:
        import sqlite3

        with mock.patch("app.main.check_db_health", side_effect=sqlite3.OperationalError("disk I/O error")):
            res = TestClient(app).get("/api/health")
        self.assertEqual(res.status_code, 503)
        self.assertEqual(res.json(), {"status": "error", "database": "unavailable"})


class SimulatorLimitsTest(BackendTestCase):
    def test_tick_stops_and_simulator_ends_at_db_limit(self) -> None:
        from app.economy_engine import db_volume_usage_pct, economy_simulator

        usage = db_volume_usage_pct()
        self.assertGreater(usage, 0)
        economy_simulator._is_running = True
        try:
            with mock.patch.dict(os.environ, {"CHLOPCOIN_SIMULATOR_MAX_DB_PCT": str(usage / 2)}):
                res = economy_simulator.tick(custom_count=3)
            self.assertEqual(res["transactions_count"], 0)
            self.assertEqual(res["status"], "db_limit_reached")
            self.assertFalse(economy_simulator._is_running)
        finally:
            economy_simulator._is_running = False

        with mock.patch.dict(os.environ, {"CHLOPCOIN_SIMULATOR_MAX_DB_PCT": "0"}):
            res = economy_simulator.tick(custom_count=2)
        self.assertEqual(res["transactions_count"], 2)

        status = economy_simulator.get_status()
        self.assertIn("db_volume_usage_pct", status)
        self.assertEqual(status["max_db_pct"], 20.0)

    def test_failed_connection_is_closed(self) -> None:
        import sqlite3
        from app import database

        fake = mock.MagicMock()
        fake.execute.side_effect = sqlite3.OperationalError("disk I/O error")
        with mock.patch("app.database.sqlite3.connect", return_value=fake):
            with self.assertRaises(sqlite3.OperationalError):
                database.get_connection()
        fake.close.assert_called_once()

    def test_simulator_starts_by_default(self) -> None:
        from app.economy_engine import economy_simulator

        env = {k: v for k, v in os.environ.items() if k != "CHLOPCOIN_SIMULATOR_ENABLED"}
        env["BRONET_DB_PATH"] = "/tmp/prod-like.db"  # bez "test" w ścieżce
        with mock.patch.dict(os.environ, env, clear=True), \
                mock.patch("app.main.init_db"), \
                mock.patch.object(economy_simulator, "start") as start:
            with TestClient(app):
                pass
        start.assert_called_once()

    def test_simulator_can_be_disabled(self) -> None:
        from app.economy_engine import economy_simulator

        env = {**os.environ, "CHLOPCOIN_SIMULATOR_ENABLED": "false", "BRONET_DB_PATH": "/tmp/prod-like.db"}
        with mock.patch.dict(os.environ, env, clear=True), \
                mock.patch("app.main.init_db"), \
                mock.patch.object(economy_simulator, "start") as start:
            with TestClient(app):
                pass
        start.assert_not_called()


if __name__ == "__main__":
    unittest.main()
