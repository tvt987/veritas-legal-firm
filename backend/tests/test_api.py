from __future__ import annotations

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Ensure backend/ is importable regardless of working directory invocation
BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.main import app, consultation_store  # noqa: E402
from app.redline_engine import tokenize_words  # noqa: E402


@pytest.fixture(autouse=True)
def reset_consultation_store() -> None:
    consultation_store.reset()


@pytest.fixture()
def client() -> TestClient:
    return TestClient(app)


# ===========================================================================
# 1. Health & Security Headers (2 tests)
# ===========================================================================


def test_health_endpoint_returns_ok_and_metadata(client: TestClient) -> None:
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "veritas-legal-api"
    assert body["version"] == "3.0.0"
    assert "13/2023/ND-CP" in body["decree_reference"]


def test_security_headers_attached_on_responses(client: TestClient) -> None:
    res = client.get("/health")
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "DENY"
    assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"


# ===========================================================================
# 2. Clause Templates Endpoint (2 tests)
# ===========================================================================


def test_clause_templates_returns_five_commercial_clauses(client: TestClient) -> None:
    res = client.get("/api/v1/clauses/templates")
    assert res.status_code == 200
    body = res.json()
    assert body["count"] == 5
    ids = [t["id"] for t in body["templates"]]
    assert ids == [
        "decree-13-cross-border",
        "limitation-of-liability",
        "ip-ownership-work-for-hire",
        "termination-convenience-cure",
        "governing-law-viac",
    ]


def test_clause_templates_risk_metadata_decreases_from_vendor_to_client_protective(
    client: TestClient,
) -> None:
    res = client.get("/api/v1/clauses/templates")
    assert res.status_code == 200
    for tmpl in res.json()["templates"]:
        meta = tmpl["risk_metadata"]
        assert meta["vendor_exposure_score"] > meta["balanced_exposure_score"]
        assert meta["balanced_exposure_score"] > meta["client_protective_exposure_score"]
        assert meta["risk_reduction_potential"] >= 45


# ===========================================================================
# 3. Vietnam Decree 13/2023/ND-CP PDPD Audit Endpoint (9 tests)
# ===========================================================================


def test_pdpd_audit_fully_compliant_enterprise_scores_100(client: TestClient) -> None:
    res = client.post(
        "/api/v1/pdpd/audit",
        json={
            "organization_name": "Saigon Cloud Commerce JSC",
            "role": "controller_and_processor",
            "processes_sensitive_data": True,
            "sensitive_data_categories": ["financial", "location"],
            "cross_border_transfer": True,
            "destination_countries": ["Singapore", "Japan"],
            "data_subject_count": 250000,
            "has_dpia_dossier": True,
            "has_tia_dossier": True,
            "breach_notification_sla_hours": 36,
            "has_dpo_appointed": True,
            "has_granular_consent": True,
            "has_encryption_at_rest": True,
            "processing_start_date": "2026-10-01",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["compliance_score"] == 100
    assert body["risk_tier"] == "compliant"
    assert body["statutory_deadlines"]["dpia_filing_deadline"] == "2026-11-30"
    assert body["statutory_deadlines"]["tia_filing_deadline"] == "2026-11-30"
    assert body["statutory_deadlines"]["breach_sla_compliant"] is True
    assert body["remediation_checklist"] == []


def test_pdpd_audit_high_exposure_cross_border_missing_controls(client: TestClient) -> None:
    res = client.post(
        "/api/v1/pdpd/audit",
        json={
            "organization_name": "Unprepared Analytics Ltd",
            "role": "controller",
            "processes_sensitive_data": True,
            "sensitive_data_categories": ["biometric", "health"],
            "cross_border_transfer": True,
            "destination_countries": ["United States"],
            "data_subject_count": 150000,
            "has_dpia_dossier": False,
            "has_tia_dossier": False,
            "breach_notification_sla_hours": 120,
            "has_dpo_appointed": False,
            "has_granular_consent": False,
            "has_encryption_at_rest": False,
            "processing_start_date": "2026-11-01",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["compliance_score"] <= 10
    assert body["risk_tier"] == "high_regulatory_exposure"
    assert body["statutory_deadlines"]["dpia_filing_deadline"] == "2026-12-31"
    assert body["statutory_deadlines"]["tia_filing_deadline"] == "2026-12-31"
    assert body["statutory_deadlines"]["breach_sla_compliant"] is False
    articles = {item["article"] for item in body["remediation_checklist"]}
    assert {"Art. 11", "Art. 23", "Art. 24", "Art. 25", "Art. 28"}.issubset(articles)


def test_pdpd_audit_domestic_only_omits_tia_deadline_and_passes_art_25(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/pdpd/audit",
        json={
            "organization_name": "HCMC Local Logistics JSC",
            "role": "controller",
            "processes_sensitive_data": False,
            "cross_border_transfer": False,
            "has_dpia_dossier": True,
            "has_tia_dossier": False,
            "breach_notification_sla_hours": 48,
            "has_dpo_appointed": True,
            "has_granular_consent": True,
            "has_encryption_at_rest": True,
            "processing_start_date": "2026-09-01",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["compliance_score"] == 100
    assert body["cross_border_flagged"] is False
    assert body["statutory_deadlines"]["tia_filing_deadline"] is None
    art25 = next(c for c in body["article_checks"] if c["article"] == "Art. 25")
    assert art25["status"] == "pass"
    assert art25["earned"] == 20


def test_pdpd_audit_72h_exact_boundary_is_compliant_with_buffer_warning(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/pdpd/audit",
        json={
            "organization_name": "Borderline SLA Co",
            "has_dpia_dossier": True,
            "breach_notification_sla_hours": 72,
            "has_dpo_appointed": True,
            "has_granular_consent": True,
            "has_encryption_at_rest": True,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["statutory_deadlines"]["breach_sla_compliant"] is True
    art23 = next(c for c in body["article_checks"] if c["article"] == "Art. 23")
    assert art23["status"] == "warn"
    assert art23["earned"] == 17


def test_pdpd_audit_73h_breach_sla_fails_art_23_and_prevents_compliant_tier(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/pdpd/audit",
        json={
            "organization_name": "Slow Incident Corp",
            "has_dpia_dossier": True,
            "breach_notification_sla_hours": 73,
            "has_dpo_appointed": True,
            "has_granular_consent": True,
            "has_encryption_at_rest": True,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["statutory_deadlines"]["breach_sla_compliant"] is False
    assert body["risk_tier"] == "remediation_required"
    art23 = next(c for c in body["article_checks"] if c["article"] == "Art. 23")
    assert art23["status"] == "fail"
    assert art23["earned"] == 0


def test_pdpd_audit_sensitive_categories_implicitly_trigger_dpo_requirement(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/pdpd/audit",
        json={
            "organization_name": "MedTech Labs VN",
            "processes_sensitive_data": False,
            "sensitive_data_categories": ["health", "biometric"],
            "has_dpia_dossier": True,
            "has_dpo_appointed": False,
            "breach_notification_sla_hours": 24,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["sensitive_data_flagged"] is True
    art28 = next(c for c in body["article_checks"] if c["article"] == "Art. 28")
    assert art28["status"] == "fail"
    assert art28["earned"] == 0


def test_pdpd_audit_non_sensitive_without_dpo_receives_partial_credit_warn(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/pdpd/audit",
        json={
            "organization_name": "B2B SaaS Startup",
            "processes_sensitive_data": False,
            "has_dpia_dossier": True,
            "has_dpo_appointed": False,
            "breach_notification_sla_hours": 24,
        },
    )
    assert res.status_code == 200
    body = res.json()
    art28 = next(c for c in body["article_checks"] if c["article"] == "Art. 28")
    assert art28["status"] == "warn"
    assert art28["earned"] == 10
    assert body["compliance_score"] == 95


def test_pdpd_audit_rejects_invalid_sla_hours_with_422(client: TestClient) -> None:
    res = client.post(
        "/api/v1/pdpd/audit",
        json={
            "organization_name": "Bad Input Corp",
            "breach_notification_sla_hours": 0,
        },
    )
    assert res.status_code == 422


def test_pdpd_audit_rejects_invalid_role_with_422(client: TestClient) -> None:
    res = client.post(
        "/api/v1/pdpd/audit",
        json={
            "organization_name": "Bad Role Corp",
            "role": "super_admin",
        },
    )
    assert res.status_code == 422


# ===========================================================================
# 4. Contract Redline Diff & Statutory Warning Detector (8 tests)
# ===========================================================================


def test_redline_diff_computes_exact_word_level_lcs_tokens(client: TestClient) -> None:
    orig = "Vendor notifies Customer after thirty days of discovery."
    rev = "Vendor notifies Customer within 72 hours of discovery."
    res = client.post(
        "/api/v1/contracts/redline-diff",
        json={"original_text": orig, "revised_text": rev},
    )
    assert res.status_code == 200
    body = res.json()
    tokens = body["tokens"]
    assert [t["value"] for t in tokens if t["type"] != "insert"] == tokenize_words(orig)
    assert [t["value"] for t in tokens if t["type"] != "delete"] == tokenize_words(rev)
    assert body["stats"]["deleted_words"] == 3
    assert body["stats"]["inserted_words"] == 3
    assert body["stats"]["equal_words"] == 5


def test_redline_diff_identical_clauses_have_zero_changes_and_zero_delta(
    client: TestClient,
) -> None:
    clause = "Aggregate liability is capped at 100% of annual fees paid in twelve months."
    res = client.post(
        "/api/v1/contracts/redline-diff",
        json={
            "clause_id": "limitation-of-liability",
            "original_text": clause,
            "revised_text": clause,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["risk_delta"] == 0
    assert body["stats"]["deleted_words"] == 0
    assert body["stats"]["inserted_words"] == 0
    assert body["stats"]["change_ratio"] == 0.0


def test_redline_diff_decree_13_vendor_to_client_protective_resolves_pdpd_flags(
    client: TestClient,
) -> None:
    templates = client.get("/api/v1/clauses/templates").json()["templates"]
    d13 = next(t for t in templates if t["id"] == "decree-13-cross-border")

    res = client.post(
        "/api/v1/contracts/redline-diff",
        json={
            "clause_id": "decree-13-cross-border",
            "original_text": d13["postures"]["vendor_standard"],
            "revised_text": d13["postures"]["client_protective"],
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["risk_delta"] < -50
    assert body["revised_risk_score"] <= 20
    assert "MISSING_72H_BREACH_WINDOW" in body["resolved_warnings"]
    assert "MISSING_CROSS_BORDER_TIA" in body["resolved_warnings"]
    assert "MISSING_DPIA_GOVERNANCE" in body["resolved_warnings"]
    assert body["revised_warnings"] == []
    citation_map = {c["article"]: c["status"] for c in body["decree_13_citations"]}
    assert citation_map["Art. 25"] == "addressed"
    assert citation_map["Art. 24"] == "addressed"
    assert citation_map["Art. 23"] == "addressed"
    assert citation_map["Art. 11"] == "addressed"


def test_redline_diff_detects_uncapped_liability_warning(client: TestClient) -> None:
    res = client.post(
        "/api/v1/contracts/redline-diff",
        json={
            "clause_id": "limitation-of-liability",
            "original_text": "Customer assumes uncapped liability for all claims and Vendor cap is 1 month of fees.",
            "revised_text": "Each party aggregate liability is capped at 100% of fees paid during the preceding twelve (12) months.",
        },
    )
    assert res.status_code == 200
    body = res.json()
    orig_labels = [w["label"] for w in body["original_warnings"]]
    assert "uncapped liability" in orig_labels
    assert "UNCAPPED_LIABILITY" in body["resolved_warnings"]
    assert body["risk_delta"] < 0


def test_redline_diff_detects_missing_72h_breach_window_warning(client: TestClient) -> None:
    res = client.post(
        "/api/v1/contracts/redline-diff",
        json={
            "clause_id": "decree-13-cross-border",
            "original_text": "Vendor transfers Customer personal data cross-border and notifies Customer eventually after internal review.",
            "revised_text": "Vendor notifies Customer within 72 hours of any personal data breach under Article 23 and maintains Article 24 DPIA and Article 25 TIA filed within 60 days.",
        },
    )
    assert res.status_code == 200
    body = res.json()
    orig_labels = [w["label"] for w in body["original_warnings"]]
    assert "missing 72h breach window" in orig_labels
    assert "MISSING_72H_BREACH_WINDOW" in body["resolved_warnings"]


def test_redline_diff_detects_unilateral_ip_assignment_warning(client: TestClient) -> None:
    res = client.post(
        "/api/v1/contracts/redline-diff",
        json={
            "clause_id": "ip-ownership-work-for-hire",
            "original_text": "Vendor captures all source code via unilateral IP assignment to Vendor with a revocable, non-transferable license.",
            "revised_text": "All custom source code is work-for-hire owned exclusively by Customer with perpetual Background IP license and copyleft indemnity.",
        },
    )
    assert res.status_code == 200
    body = res.json()
    orig_labels = [w["label"] for w in body["original_warnings"]]
    assert "unilateral IP assignment" in orig_labels
    assert "UNILATERAL_IP_ASSIGNMENT" in body["resolved_warnings"]
    assert body["risk_delta"] < -40


def test_redline_diff_detects_no_cure_and_asymmetric_venue_warnings(client: TestClient) -> None:
    res_term = client.post(
        "/api/v1/contracts/redline-diff",
        json={
            "clause_id": "termination-convenience-cure",
            "original_text": "Vendor may immediately suspend services without prior written notice or cure period.",
            "revised_text": "Termination requires a thirty (30) day written cure period and sixty (60) days transition assistance with pro-rata refund.",
        },
    )
    assert res_term.status_code == 200
    assert "NO_CURE_PERIOD" in res_term.json()["resolved_warnings"]

    res_arb = client.post(
        "/api/v1/contracts/redline-diff",
        json={
            "clause_id": "governing-law-viac",
            "original_text": "Governed by Vendor home foreign jurisdiction at Vendor sole discretion to bring proceedings.",
            "revised_text": "Governed by Vietnam law with binding VIAC arbitration enforceable under the New York Convention.",
        },
    )
    assert res_arb.status_code == 200
    assert "ASYMMETRIC_VENUE" in res_arb.json()["resolved_warnings"]


def test_redline_diff_rejects_empty_text_with_422(client: TestClient) -> None:
    res = client.post(
        "/api/v1/contracts/redline-diff",
        json={"original_text": "   ", "revised_text": "Valid clause text."},
    )
    assert res.status_code == 422


# ===========================================================================
# 5. Idempotent Consultation Booking & Conflict Check (9 tests)
# ===========================================================================


def _sample_booking_payload(**overrides: object) -> dict[str, object]:
    base: dict[str, object] = {
        "partner_id": "partner-vy",
        "practice_area_id": "tech-ip",
        "date_iso": "2026-12-08",
        "time_slot": "10:30",
        "client_name": "Nguyen Hoang Nam",
        "client_email": "nam.nguyen@mekongcloud.vn",
        "organization": "Mekong Cloud Platform JSC",
        "opposing_party": "Delta Offshore Data Systems",
        "confidentiality": "board-sensitive",
        "matter_summary": "Decree 13 Cross-Border TIA & SaaS MSA redline.",
    }
    base.update(overrides)
    return base


def test_consultation_booking_creates_slot_and_clears_conflict_check(client: TestClient) -> None:
    res = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-book-0001"},
        json=_sample_booking_payload(),
    )
    assert res.status_code == 201
    body = res.json()
    assert body["idempotent_replay"] is False
    assert body["conflict_check_status"] == "CLEARED"
    assert body["matter_code"].startswith("VRT-2026-")
    assert body["slot_key"] == "partner-vy::2026-12-08::10:30"


def test_consultation_booking_replays_200_ok_for_same_idempotency_key_and_payload(
    client: TestClient,
) -> None:
    payload = _sample_booking_payload()
    first = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-replay-key-1"},
        json=payload,
    )
    assert first.status_code == 201

    replay = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-replay-key-1"},
        json=payload,
    )
    assert replay.status_code == 200
    assert replay.json()["idempotent_replay"] is True
    assert replay.json()["matter_code"] == first.json()["matter_code"]
    assert replay.json()["booked_at_iso"] == first.json()["booked_at_iso"]


def test_consultation_booking_rejects_409_when_same_idempotency_key_reused_with_different_payload(
    client: TestClient,
) -> None:
    first = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-mismatch-key-1"},
        json=_sample_booking_payload(time_slot="10:30"),
    )
    assert first.status_code == 201

    mismatch = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-mismatch-key-1"},
        json=_sample_booking_payload(time_slot="14:00"),
    )
    assert mismatch.status_code == 409
    assert mismatch.json()["detail"]["code"] == "IDEMPOTENCY_KEY_PAYLOAD_MISMATCH"


def test_consultation_booking_rejects_409_on_duplicate_partner_slot_with_new_key(
    client: TestClient,
) -> None:
    first = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-slot-lock-1"},
        json=_sample_booking_payload(),
    )
    assert first.status_code == 201

    second = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-slot-lock-2"},
        json=_sample_booking_payload(
            client_name="Tran Minh Duc",
            client_email="duc@othercompany.vn",
            organization="Hanoi Robotics JSC",
            opposing_party=None,
        ),
    )
    assert second.status_code == 409
    assert second.json()["detail"]["code"] == "SLOT_ALREADY_LOCKED"


def test_consultation_booking_allows_same_time_for_different_partner(client: TestClient) -> None:
    first = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-partner-a"},
        json=_sample_booking_payload(partner_id="partner-vy"),
    )
    assert first.status_code == 201

    second = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-partner-b"},
        json=_sample_booking_payload(
            partner_id="partner-quan",
            organization="Southern MedTech JSC",
            opposing_party=None,
        ),
    )
    assert second.status_code == 201
    assert second.json()["slot_key"] == "partner-quan::2026-12-08::10:30"


def test_consultation_booking_rejects_409_on_seed_opposing_party_conflict(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-conflict-seed"},
        json=_sample_booking_payload(opposing_party="Apex Meridian Ventures JSC"),
    )
    assert res.status_code == 409
    detail = res.json()["detail"]
    assert detail["code"] == "CONFLICT_OF_INTEREST"
    assert "Law on Lawyers" in detail["statute"]


def test_consultation_booking_rejects_409_when_prior_adverse_party_attempts_to_retain_firm(
    client: TestClient,
) -> None:
    first = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-dynamic-conflict-1"},
        json=_sample_booking_payload(
            organization="Red River Energy JSC",
            opposing_party="Kestrel Capital Holdings",
        ),
    )
    assert first.status_code == 201

    adverse_attempt = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-dynamic-conflict-2"},
        json=_sample_booking_payload(
            time_slot="15:30",
            organization="Kestrel Capital Holdings",
            opposing_party=None,
        ),
    )
    assert adverse_attempt.status_code == 409
    assert adverse_attempt.json()["detail"]["code"] == "CONFLICT_OF_INTEREST"


def test_consultation_booking_requires_idempotency_key_header_422(client: TestClient) -> None:
    res = client.post(
        "/api/v1/consultations/book",
        json=_sample_booking_payload(),
    )
    assert res.status_code == 422


def test_consultation_booking_rejects_invalid_email_and_slot_with_422(client: TestClient) -> None:
    bad_email = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-invalid-email"},
        json=_sample_booking_payload(client_email="not-an-email"),
    )
    assert bad_email.status_code == 422

    bad_slot = client.post(
        "/api/v1/consultations/book",
        headers={"Idempotency-Key": "veritas-invalid-slot"},
        json=_sample_booking_payload(time_slot="23:45"),
    )
    assert bad_slot.status_code == 422


# ===========================================================================
# 6. Corporate M&A Cap-Table Dilution & Liquidation Waterfall (12 tests)
# ===========================================================================


def _sample_cap_table_payload(**overrides: object) -> dict[str, object]:
    base: dict[str, object] = {
        "safe_investment_usd": 1_500_000,
        "safe_valuation_cap_usd": 10_000_000,
        "safe_discount_pct": 20.0,
        "series_a_investment_usd": 8_000_000,
        "series_a_pre_money_usd": 32_000_000,
        "esop_pool_refresh_pct": 12.0,
        "liquidation_preference": "1x-non-participating",
        "exit_valuation_usd": 50_000_000,
    }
    base.update(overrides)
    return base


def test_cap_table_default_deal_cap_wins_and_sums_to_100_percent(client: TestClient) -> None:
    res = client.post("/api/v1/corporate/cap-table-waterfall", json=_sample_cap_table_payload())
    assert res.status_code == 200
    body = res.json()

    assert body["ownership_sum_pct"] == 100.0
    assert body["conversion"]["mechanism"] == "valuation-cap"
    assert body["conversion"]["conversion_price_per_share_usd"] == min(
        body["conversion"]["cap_price_per_share_usd"],
        body["conversion"]["discount_price_per_share_usd"],
    )
    assert body["conversion"]["cap_price_per_share_usd"] == pytest.approx(0.85, abs=0.001)
    assert body["conversion"]["series_a_price_per_share_usd"] == pytest.approx(2.312, abs=0.001)
    assert body["conversion"]["series_a_post_money_usd"] == 40_000_000

    pct_by_id = {row["id"]: row["ownership_pct"] for row in body["cap_table"]}
    assert pct_by_id["founders"] == 57.8
    assert pct_by_id["safe-angels"] == 10.2
    assert pct_by_id["series-a"] == 20.0
    assert pct_by_id["esop-pool"] == 12.0


def test_cap_table_discount_wins_when_discount_price_beats_valuation_cap(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(
            safe_investment_usd=2_000_000,
            safe_valuation_cap_usd=20_000_000,
            safe_discount_pct=20.0,
            series_a_investment_usd=5_000_000,
            series_a_pre_money_usd=15_000_000,
            esop_pool_refresh_pct=12.0,
            exit_valuation_usd=40_000_000,
        ),
    )
    assert res.status_code == 200
    body = res.json()

    assert body["ownership_sum_pct"] == 100.0
    assert body["conversion"]["mechanism"] == "discount-rate"
    assert (
        body["conversion"]["discount_price_per_share_usd"]
        < body["conversion"]["cap_price_per_share_usd"]
    )
    assert (
        body["conversion"]["conversion_price_per_share_usd"]
        == body["conversion"]["discount_price_per_share_usd"]
    )

    pct_by_id = {row["id"]: row["ownership_pct"] for row in body["cap_table"]}
    assert pct_by_id["safe-angels"] == 12.5
    assert pct_by_id["founders"] == 50.5
    assert pct_by_id["series-a"] == 25.0
    assert pct_by_id["esop-pool"] == 12.0


def test_cap_table_continuous_across_cap_equals_discount_boundary(client: TestClient) -> None:
    # V_post = $40M, p_A = 20%, p_E = 12% => V_eff = $27.2M; 0.80 * $27.2M = $21.76M
    below = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(safe_valuation_cap_usd=21_750_000),
    ).json()
    above = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(safe_valuation_cap_usd=21_770_000),
    ).json()

    assert below["conversion"]["mechanism"] == "valuation-cap"
    assert above["conversion"]["mechanism"] == "discount-rate"
    assert abs(
        below["conversion"]["conversion_price_per_share_usd"]
        - above["conversion"]["conversion_price_per_share_usd"]
    ) < 0.002


def test_waterfall_1x_non_participating_underwater_exit_allocates_pari_passu(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(
            liquidation_preference="1x-non-participating",
            exit_valuation_usd=6_000_000,
        ),
    )
    assert res.status_code == 200
    body = res.json()
    payouts = {row["id"]: row for row in body["payouts"]}

    assert payouts["founders"]["payout_usd"] == 0
    assert payouts["esop-pool"]["payout_usd"] == 0
    assert payouts["founders"]["regime"] == "preference-underwater"
    assert payouts["safe-angels"]["payout_usd"] == pytest.approx(6_000_000 * 1.5 / 9.5, abs=2)
    assert payouts["series-a"]["payout_usd"] == pytest.approx(6_000_000 * 8.0 / 9.5, abs=2)
    assert body["total_payout_usd"] == 6_000_000


def test_waterfall_1x_non_participating_zone_3_safe_converts_while_series_a_holds_pref(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(
            liquidation_preference="1x-non-participating",
            exit_valuation_usd=30_000_000,
        ),
    )
    assert res.status_code == 200
    body = res.json()
    payouts = {row["id"]: row for row in body["payouts"]}

    assert body["inflections"]["safe_converted_at_exit"] is True
    assert body["inflections"]["series_a_converted_at_exit"] is False
    assert payouts["safe-angels"]["regime"] == "converted-to-common"
    assert payouts["series-a"]["regime"] == "preference-held"
    assert payouts["series-a"]["payout_usd"] == 8_000_000
    assert payouts["founders"]["payout_usd"] == pytest.approx(22_000_000 * (57.8 / 80.0), abs=5)
    assert body["total_payout_usd"] == 30_000_000


def test_waterfall_1x_non_participating_full_conversion_above_post_money(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(
            liquidation_preference="1x-non-participating",
            exit_valuation_usd=50_000_000,
        ),
    )
    assert res.status_code == 200
    body = res.json()
    payouts = {row["id"]: row for row in body["payouts"]}

    assert body["inflections"]["series_a_conversion_inflection_usd"] == 40_000_000
    assert body["inflections"]["safe_converted_at_exit"] is True
    assert body["inflections"]["series_a_converted_at_exit"] is True
    assert payouts["founders"]["payout_usd"] == 28_900_000
    assert payouts["safe-angels"]["payout_usd"] == 5_100_000
    assert payouts["series-a"]["payout_usd"] == 10_000_000
    assert payouts["esop-pool"]["payout_usd"] == 6_000_000
    assert payouts["series-a"]["moic"] == 1.25


def test_waterfall_1x_participating_double_dip_exact_founder_penalty_and_null_inflection(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(
            liquidation_preference="1x-participating",
            exit_valuation_usd=50_000_000,
        ),
    )
    assert res.status_code == 200
    body = res.json()
    payouts = {row["id"]: row for row in body["payouts"]}

    assert body["inflections"]["safe_conversion_inflection_usd"] is None
    assert body["inflections"]["series_a_conversion_inflection_usd"] is None
    assert body["inflections"]["series_a_converted_at_exit"] is False
    assert payouts["series-a"]["regime"] == "participating-double-dip"
    assert payouts["founders"]["payout_usd"] == 23_409_000
    assert payouts["series-a"]["payout_usd"] == 16_100_000
    assert payouts["safe-angels"]["payout_usd"] == 5_631_000
    assert body["delta_comparison"]["founder_double_dip_delta_usd"] == -5_491_000
    assert body["delta_comparison"]["founder_double_dip_delta_vnd"] == -5_491_000 * 25_400
    assert body["delta_comparison"]["investor_double_dip_gain_usd"] == 6_631_000


def test_waterfall_2x_non_participating_delays_conversion_to_2x_post_money(
    client: TestClient,
) -> None:
    res_50 = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(
            liquidation_preference="2x-non-participating",
            exit_valuation_usd=50_000_000,
        ),
    ).json()
    res_100 = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(
            liquidation_preference="2x-non-participating",
            exit_valuation_usd=100_000_000,
        ),
    ).json()

    assert res_50["inflections"]["series_a_conversion_inflection_usd"] == 80_000_000
    assert res_50["inflections"]["total_preference_stack_usd"] == 19_000_000
    assert res_50["inflections"]["series_a_converted_at_exit"] is False
    p50 = {row["id"]: row for row in res_50["payouts"]}
    assert p50["series-a"]["payout_usd"] == 16_000_000
    assert p50["founders"]["payout_usd"] == 24_565_000

    assert res_100["inflections"]["series_a_converted_at_exit"] is True
    p100 = {row["id"]: row for row in res_100["payouts"]}
    assert p100["series-a"]["payout_usd"] == 20_000_000
    assert p100["founders"]["payout_usd"] == 57_800_000


def test_waterfall_conserves_exact_exit_proceeds_and_vnd_parity_across_sweep(
    client: TestClient,
) -> None:
    for clause in ("1x-non-participating", "1x-participating", "2x-non-participating"):
        for exit_val in (5_000_000, 15_000_000, 30_000_000, 50_000_000, 100_000_000, 150_000_000):
            res = client.post(
                "/api/v1/corporate/cap-table-waterfall",
                json=_sample_cap_table_payload(
                    liquidation_preference=clause,
                    exit_valuation_usd=exit_val,
                ),
            )
            assert res.status_code == 200
            body = res.json()
            assert sum(r["payout_usd"] for r in body["payouts"]) == exit_val
            assert body["total_payout_usd"] == exit_val
            assert body["total_payout_vnd"] == exit_val * 25_400
            for row in body["payouts"]:
                assert row["payout_vnd"] == row["payout_usd"] * 25_400


def test_waterfall_curve_spans_5m_to_150m_monotonically_with_inflection_knots(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(
            liquidation_preference="1x-non-participating",
            exit_valuation_usd=57_000_000,
        ),
    )
    assert res.status_code == 200
    body = res.json()
    curve = body["curve_points"]

    assert len(curve) >= 30
    assert curve[0]["exit_valuation_usd"] == 5_000_000
    assert curve[-1]["exit_valuation_usd"] == 150_000_000

    exits = [pt["exit_valuation_usd"] for pt in curve]
    assert exits == sorted(set(exits))
    assert 40_000_000 in exits
    assert 57_000_000 in exits
    for idx in range(1, len(curve)):
        assert curve[idx]["founders_usd"] >= curve[idx - 1]["founders_usd"]
        assert curve[idx]["series_a_usd"] >= curve[idx - 1]["series_a_usd"]


def test_cap_table_rejects_invalid_enum_and_out_of_range_inputs_with_422(
    client: TestClient,
) -> None:
    bad_clause = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(liquidation_preference="3x-super-participating"),
    )
    assert bad_clause.status_code == 422

    bad_discount = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(safe_discount_pct=85.0),
    )
    assert bad_discount.status_code == 422


def test_cap_table_rejects_oversubscribed_dilution_structure_with_422(
    client: TestClient,
) -> None:
    res = client.post(
        "/api/v1/corporate/cap-table-waterfall",
        json=_sample_cap_table_payload(
            safe_investment_usd=10_000_000,
            safe_valuation_cap_usd=10_000_000,
        ),
    )
    assert res.status_code == 422
    assert res.json()["detail"]["code"] == "INVALID_CAP_TABLE_STRUCTURE"
