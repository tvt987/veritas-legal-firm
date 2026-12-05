from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.main import app, consultation_store  # noqa: E402

GOLDEN_PATH = REPO_ROOT / "tests" / "golden_vectors.json"


@pytest.fixture()
def golden_doc() -> dict:
    return json.loads(GOLDEN_PATH.read_text(encoding="utf-8"))


@pytest.fixture()
def client() -> TestClient:
    consultation_store.reset()
    return TestClient(app)


def test_golden_ma_waterfall_exact_cent_conservation_0_to_500m(
    client: TestClient, golden_doc: dict
) -> None:
    vectors = golden_doc["ma_waterfall_vectors"]
    assert len(vectors) >= 8

    for vec in vectors:
        res = client.post("/api/v1/corporate/five-vessel-waterfall", json=vec["input"])
        assert res.status_code == 200, vec["id"]
        body = res.json()
        exp = vec["expected"]

        assert body["exit_proceeds_cents"] == exp["exit_proceeds_cents"]
        assert body["total_payout_cents"] == exp["total_payout_cents"]
        assert body["total_payout_cents"] == body["exit_proceeds_cents"]
        assert abs(body["total_payout_usd"] - body["exit_proceeds_usd"]) <= 0.01
        assert body["conservation_error_usd"] == 0.0
        assert body["series_b_converted"] == exp["series_b_converted"]
        assert body["series_a_converted"] == exp["series_a_converted"]

        for actual_v, exp_v in zip(body["vessels"], exp["vessels"]):
            assert actual_v["id"] == exp_v["id"]
            assert actual_v["payout_cents"] == exp_v["payout_cents"]
            assert actual_v["payout_usd"] == exp_v["payout_usd"]
            assert actual_v["status"] == exp_v["status"]

    # Dense sweep $0 -> $500M verifying <= $0.01 conservation everywhere
    for regime in ("nvca_standard", "clean_1x_np", "toxic_2x_double_dip"):
        for step_m in (0.0, 0.01, 4.5, 15.0, 24.5, 45.0, 65.0, 99.99, 120.0, 250.37, 500.0):
            proceeds = round(step_m * 1_000_000.0 + 0.13, 2) if 0 < step_m < 500 else step_m * 1_000_000.0
            r = client.post(
                "/api/v1/corporate/five-vessel-waterfall",
                json={"exit_proceeds_usd": proceeds, "regime": regime},
            )
            assert r.status_code == 200
            data = r.json()
            sum_usd = round(sum(v["payout_usd"] for v in data["vessels"]), 2)
            assert abs(sum_usd - proceeds) <= 0.01
            assert data["total_payout_cents"] == data["exit_proceeds_cents"]


def test_golden_pure_lcs_redline_xss_free_parity(
    client: TestClient, golden_doc: dict
) -> None:
    for vec in golden_doc["redline_lcs_vectors"]:
        res = client.post("/api/v1/contracts/redline-diff", json=vec["input"])
        assert res.status_code == 200, vec["id"]
        body = res.json()
        exp = vec["expected"]

        assert body["original_risk_score"] == exp["original_risk_score"]
        assert body["revised_risk_score"] == exp["revised_risk_score"]
        assert body["risk_delta"] == exp["risk_delta"]
        assert body["stats"] == exp["stats"]
        assert body["tokens"] == exp["tokens"]
        assert body["resolved_warnings"] == exp["resolved_warnings"]


def test_golden_vietnam_decree_13_matrix_and_60_day_dpia_parity(
    client: TestClient, golden_doc: dict
) -> None:
    for vec in golden_doc["pdpd_decree13_vectors"]:
        res = client.post("/api/v1/pdpd/audit", json=vec["input"])
        assert res.status_code == 200, vec["id"]
        body = res.json()
        exp = vec["expected"]

        assert body["compliance_score"] == exp["compliance_score"]
        assert body["risk_tier"] == exp["risk_tier"]
        assert body["statutory_deadlines"]["breach_sla_compliant"] == exp["breach_sla_compliant"]
        assert body["statutory_deadlines"]["dpia_filing_deadline"] == exp["dpia_filing_deadline"]
        assert body["statutory_deadlines"]["tia_filing_deadline"] == exp["tia_filing_deadline"]

        # Biconditional law: compliant iff score >= 80 and breach_sla_hours <= 72
        expected_compliant = (
            body["compliance_score"] >= 80
            and vec["input"]["breach_notification_sla_hours"] <= 72
        )
        assert (body["risk_tier"] == "compliant") is expected_compliant


def test_golden_idempotent_conflict_and_booking_sequence_parity(
    client: TestClient, golden_doc: dict
) -> None:
    consultation_store.reset()
    for step in golden_doc["idempotent_booking_sequence"]:
        res = client.post(
            "/api/v1/consultations/book",
            headers={"Idempotency-Key": step["idempotency_key"]},
            json=step["payload"],
        )
        exp = step["expected"]
        assert res.status_code == exp["status_code"], step["id"]
        body = res.json()
        if exp["error_code"] is None:
            assert body["idempotent_replay"] is exp["idempotent_replay"]
            assert body["matter_code"] == exp["matter_code"]
            assert body["slot_key"] == exp["slot_key"]
        else:
            assert body["detail"]["code"] == exp["error_code"]
