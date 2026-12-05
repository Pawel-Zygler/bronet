"""Odporność produkcji: health z bazą, limit symulatora, symulator domyślnie wyłączony."""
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
    def test_tick_stops_at_block_limit(self) -> None:
        from app.database import get_connection
        from app.economy_engine import economy_simulator

        conn = get_connection()
        try:
            current = conn.execute("SELECT MAX(block_index) AS m FROM chlopocoin_blocks").fetchone()["m"] or 0
        finally:
            conn.close()

        with mock.patch.dict(os.environ, {"CHLOPCOIN_SIMULATOR_MAX_BLOCKS": str(current)}):
            res = economy_simulator.tick(custom_count=3)
        self.assertEqual(res["transactions_count"], 0)
        self.assertEqual(res["status"], "block_limit_reached")

        with mock.patch.dict(os.environ, {"CHLOPCOIN_SIMULATOR_MAX_BLOCKS": "0"}):
            res = economy_simulator.tick(custom_count=2)
        self.assertEqual(res["transactions_count"], 2)

    def test_simulator_not_started_by_default(self) -> None:
        from app.economy_engine import economy_simulator

        env = {k: v for k, v in os.environ.items() if k != "CHLOPCOIN_SIMULATOR_ENABLED"}
        env["BRONET_DB_PATH"] = "/tmp/prod-like.db"  # bez "test" w ścieżce
        with mock.patch.dict(os.environ, env, clear=True), \
                mock.patch("app.main.init_db"), \
                mock.patch.object(economy_simulator, "start") as start:
            with TestClient(app):
                pass
        start.assert_not_called()


if __name__ == "__main__":
    unittest.main()
