# ADR-001: Deterministic Vietnam Decree 13/2023/ND-CP PDPD Compliance & Idempotent Conflict-Check Engine

- **Status:** Accepted
- **Date:** 2026-11-28
- **Decision Makers:** Veritas Chambers LegalTech Architecture (Truong Van Tinh)
- **Scope:** `backend/app/pdpd_engine.py`, `backend/app/main.py`, `backend/app/models.py`

---

## 1. Context & Regulatory Problem

Vietnam's **Decree No. 13/2023/ND-CP** on Personal Data Protection (PDPD), enforced by the **Department of Cybersecurity and Hi-Tech Crime Prevention (A05), Ministry of Public Security (MPS)**, imposes rigid, auditable statutory obligations on corporate Data Controllers and Data Processors operating in or targeting Vietnam:

1. **Article 11 (Granular Consent):** Silence or pre-ticked checkboxes do not constitute legally valid consent; consent must be purpose-specific and verifiable/printable.
2. **Article 23 (72-Hour Breach Notification):** Confirmed personal data protection violations must be reported to MPS Department A05 (Form 03) within **72 hours** of occurrence.
3. **Article 24 (DPIA Dossier):** Entities must prepare and submit a Data Processing Impact Assessment (Form 04) within **60 days** of commencing personal data processing.
4. **Article 25 (Cross-Border Transfer Impact Assessment — TIA):** Any outbound personal data transfer (including AWS/Azure/GCP regions outside Vietnam) requires a Form 06 TIA dossier filed with MPS A05 within **60 days** of transfer initiation.
5. **Article 28 (Mandatory DPO for Sensitive Data):** Processing sensitive personal data (health, biometric, financial/banking, location) triggers a mandatory Data Protection Department and Data Protection Officer (DPO) registered with MPS A05.

Separately, law firm client intake is legally bound by **Vietnam Law on Lawyers Art. 9.1(a)** prohibiting simultaneous representation of adverse counterparties, while executive scheduling demands **strict idempotency** against double-submission over unstable mobile or corporate proxy networks.

## 2. Decision

We implemented a **100% deterministic, rule-weighted Python 3.12 + FastAPI + Pydantic v2 compliance engine** (`pdpd_engine.py`) and an **atomic idempotent consultation conflict-check store** (`ConsultationRegistryStore` in `main.py`):

1. **Deterministic Weighted Article Matrix (Sum = 100 pts):**
   - `Art. 11` Granular Consent (`15 pts`)
   - `Art. 23` 72-Hour Breach Notification SLA (`20 pts`, full `20` for `<= 48h` buffer, `17` warn at `49–72h`, `0` fail at `> 72h`)
   - `Art. 24` DPIA Dossier Readiness (`20 pts`)
   - `Art. 25` Cross-Border TIA Readiness (`20 pts`, auto-satisfied when `cross_border_transfer=false`)
   - `Art. 26–27` Encryption & Technical Controls (`10 pts`)
   - `Art. 28` DPO & Sensitive Data Controls (`15 pts`, `0` fail if sensitive data lacks DPO; `10` warn for non-sensitive)
   - Hard gate: `risk_tier = "compliant"` requires BOTH `score >= 80` AND `breach_sla_compliant == True` (`<= 72h`).
2. **Exact Statutory Filing Deadlines:**
   - Computes deterministic ISO-8601 deadlines (`processing_start_date + 60 days`) for DPIA (Art. 24.4) and conditionally for Cross-Border TIA (Art. 25.3).
3. **Idempotent Partner Booking & Conflict Ledger (`POST /api/v1/consultations/book`):**
   - Requires `Idempotency-Key` header (`minLength: 8`).
   - Computes canonical SHA-256 JSON payload fingerprint.
   - Identical `Idempotency-Key` + identical fingerprint -> replays exact original booking with **`200 OK`** (`idempotent_replay: true`).
   - Identical `Idempotency-Key` + mutated payload -> rejects with **`409 Conflict`** (`IDEMPOTENCY_KEY_PAYLOAD_MISMATCH`).
   - Entity normalization strips corporate suffixes (`JSC`, `Ltd`, `LLC`, `Pte`, `Group`) to catch opposing-party conflicts against both seeded chambers clients and dynamically booked adverse parties -> rejects with **`409 Conflict`** (`CONFLICT_OF_INTEREST`).
   - Composite lock `partner_id::date_iso::time_slot` prevents double-booking -> **`409 Conflict`** (`SLOT_ALREADY_LOCKED`).

## 3. Alternatives Considered

| Option | Verdict | Rationale |
| :--- | :--- | :--- |
| **LLM-based Freeform Compliance Scoring** | Rejected | Non-deterministic scores fluctuate across runs, risk hallucinating Decree 13 article numbers, incur per-token API cost, and fail regulatory audit reproducibility. |
| **Best-Effort Client-Only Slot Locking (`localStorage`)** | Insufficient alone | Great for offline GitHub Pages preview, but production chambers require server-enforced atomic conflict checks and cross-client slot exclusion. |
| **Deterministic FastAPI Engine + Docker Postgres/Redis Stack** | **Accepted** | Sub-millisecond evaluation, 100% reproducible statutory evidence, strict Pydantic v2 schema guarantees (`422`), and horizontal readiness via PostgreSQL/Redis in `docker-compose.yml`. |

## 4. Consequences & Verification

- **Positive:** Every compliance score and remediation item maps 1-to-1 to a real Decree 13/2023/ND-CP article; legal partners can reproduce any client assessment identically years later.
- **Trade-Off:** Adding new Vietnam data legislation (e.g., Personal Data Protection Law effective 2026) requires explicit versioned rule updates and regression tests rather than prompt tweaks.
- **Verification:** Covered by **30 Pytest + FastAPI `TestClient` integration tests** (`backend/tests/test_api.py`), achieving `100%` pass rate across boundary SLAs (`48h / 72h / 73h`), opposing-party conflicts, dynamic adverse-party detection, idempotent replay/mismatch, and `422` validation guards.
