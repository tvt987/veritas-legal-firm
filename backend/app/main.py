from __future__ import annotations

import hashlib
import json
import sys
from datetime import datetime, timezone
from threading import Lock
from typing import Annotated

from fastapi import FastAPI, Header, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware

from .cap_table_engine import compute_cap_table_waterfall
from .five_vessel_engine import (
    FiveVesselWaterfallRequest,
    FiveVesselWaterfallResponse,
    compute_five_vessel_waterfall,
)
from .models import (
    CapTableWaterfallRequest,
    CapTableWaterfallResponse,
    ClauseTemplatesResponse,
    ConsultationBookRequest,
    ConsultationBookResponse,
    HealthResponse,
    PdpdAuditRequest,
    PdpdAuditResponse,
    RedlineDiffRequest,
    RedlineDiffResponse,
)
from .pdpd_engine import DECREE_13_REF, evaluate_pdpd_compliance
from .redline_engine import analyze_redline_diff, get_clause_templates

PARTNER_NAMES: dict[str, str] = {
    "partner-quan": "Ls. Nguyen Minh Quan (HCMC BAR #4812)",
    "partner-vy": "Ls. Tran Thao Vy (HCMC BAR #5390)",
    "partner-khang": "Ls. Le Hoang Khang (VIAC ARBITRATOR #219)",
    "partner-linh": "Ls. Pham Ngoc Linh (HCMC BAR #6104)",
}

# Pre-existing represented institutional clients on Veritas active conflict ledger
SEED_REPRESENTED_CLIENTS: frozenset[str] = frozenset(
    {
        "apex meridian ventures",
        "saigon fintech holdings",
        "pacific retail group",
        "vinacloud infrastructure",
    }
)


def _normalize_entity(name: str) -> str:
    cleaned = "".join(ch.lower() if (ch.isalnum() or ch.isspace()) else " " for ch in name)
    tokens = [
        t
        for t in cleaned.split()
        if t not in {"jsc", "ltd", "llc", "co", "corp", "corporation", "inc", "pte", "group"}
    ]
    return " ".join(tokens).strip() or " ".join(cleaned.split()).strip()


class ConsultationRegistryStore:
    """Thread-safe in-memory consultation ledger supporting:
    1. Strict Idempotency-Key replay (200 OK) & payload-mismatch rejection (409 Conflict)
    2. Opposing-party conflict-of-interest check (Vietnam Law on Lawyers Art. 9.1(a)) (409)
    3. Exclusive partner + date + time slot locking (409)
    """

    def __init__(self) -> None:
        self._lock = Lock()
        self._idempotency_index: dict[str, tuple[str, ConsultationBookResponse]] = {}
        self._locked_slots: dict[str, str] = {}
        self._represented_entities: set[str] = {
            _normalize_entity(c) for c in SEED_REPRESENTED_CLIENTS
        }
        self._adverse_entities: set[str] = set()

    def reset(self) -> None:
        with self._lock:
            self._idempotency_index.clear()
            self._locked_slots.clear()
            self._represented_entities = {
                _normalize_entity(c) for c in SEED_REPRESENTED_CLIENTS
            }
            self._adverse_entities.clear()

    @staticmethod
    def _fingerprint(payload: ConsultationBookRequest) -> str:
        canonical = json.dumps(payload.model_dump(mode="json"), sort_keys=True, separators=(",", ":"))
        return hashlib.sha256(canonical.encode("utf-8")).hexdigest()

    def _has_conflict(self, organization: str, opposing_party: str | None) -> tuple[bool, str]:
        norm_org = _normalize_entity(organization)
        norm_opp = _normalize_entity(opposing_party) if opposing_party else ""

        if norm_opp:
            if norm_opp == norm_org:
                return True, "Client organization cannot be identical to opposing party."
            for active_client in self._represented_entities:
                if active_client and (norm_opp in active_client or active_client in norm_opp):
                    return (
                        True,
                        f"Opposing party '{opposing_party}' conflicts with an active Veritas "
                        "represented client under Vietnam Law on Lawyers Art. 9.1(a).",
                    )

        for adverse in self._adverse_entities:
            if adverse and (norm_org in adverse or adverse in norm_org):
                return (
                    True,
                    f"Organization '{organization}' is registered as an adverse party on an "
                    "existing Veritas chambers mandate.",
                )

        return False, ""

    def book(
        self, idempotency_key: str, payload: ConsultationBookRequest
    ) -> tuple[ConsultationBookResponse, bool]:
        key = idempotency_key.strip()
        payload_hash = self._fingerprint(payload)
        slot_key = f"{payload.partner_id}::{payload.date_iso.isoformat()}::{payload.time_slot}"

        with self._lock:
            # 1. Idempotency lookup
            if key in self._idempotency_index:
                existing_hash, existing_record = self._idempotency_index[key]
                if existing_hash != payload_hash:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail={
                            "code": "PAYLOAD_MISMATCH",
                            "message": (
                                "Idempotency-Key was already used with a different booking payload. "
                                "Generate a fresh Idempotency-Key for distinct consultation requests."
                            ),
                        },
                    )
                replayed = existing_record.model_copy(update={"idempotent_replay": True})
                return replayed, True

            # 2. Legal Conflict-of-Interest Check
            has_conflict, conflict_reason = self._has_conflict(
                payload.organization, payload.opposing_party
            )
            if has_conflict:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "CONFLICT_OF_INTEREST",
                        "message": conflict_reason,
                        "statute": "Vietnam Law on Lawyers Art. 9.1(a)",
                    },
                )

            # 3. Exclusive Slot Lock Check
            if slot_key in self._locked_slots:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "SLOT_ALREADY_LOCKED",
                        "message": (
                            f"Partner window {slot_key} is already reserved by another confidential "
                            "matter. Select an alternate open time slot."
                        ),
                        "slot_key": slot_key,
                    },
                )

            # 4. Commit booking atomically
            digest_num = int(hashlib.sha256(f"{slot_key}:{key}".encode("utf-8")).hexdigest()[:8], 16)
            matter_code = f"VRT-{payload.date_iso.year}-{1000 + (digest_num % 9000)}"
            booked_at_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat()

            record = ConsultationBookResponse(
                matter_code=matter_code,
                idempotency_key=key,
                idempotent_replay=False,
                conflict_check_status="CLEARED",
                slot_key=slot_key,
                partner_id=payload.partner_id,
                partner_name=PARTNER_NAMES[payload.partner_id],
                practice_area_id=payload.practice_area_id,
                date_iso=payload.date_iso.isoformat(),
                time_slot=payload.time_slot,
                client_name=payload.client_name,
                client_email=payload.client_email,
                organization=payload.organization,
                opposing_party=payload.opposing_party,
                confidentiality=payload.confidentiality,
                booked_at_iso=booked_at_iso,
            )

            self._idempotency_index[key] = (payload_hash, record)
            self._locked_slots[slot_key] = matter_code
            self._represented_entities.add(_normalize_entity(payload.organization))
            if payload.opposing_party:
                self._adverse_entities.add(_normalize_entity(payload.opposing_party))

            return record, False


consultation_store = ConsultationRegistryStore()

app = FastAPI(
    title="Veritas Legal Studio v3.0 API",
    version="3.0.0",
    description=(
        "Deterministic Corporate M&A Cap-Table Dilution & Liquidation Preference Waterfall Engine, "
        "Vietnam Decree 13/2023/ND-CP PDPD Compliance Engine, "
        "Word-Level LCS Contract Clause Redline Diff & Risk Scorer, and "
        "Idempotent Legal Partner Conflict-Check Consultation API."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:4173",
        "http://localhost:8080",
        "https://tvt987.github.io",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Idempotency-Key"],
)


@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/health", response_model=HealthResponse, tags=["System"])
def get_health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        service="veritas-legal-api",
        version="3.0.0",
        python_version=f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}",
        decree_reference=DECREE_13_REF,
    )


@app.get(
    "/api/v1/clauses/templates",
    response_model=ClauseTemplatesResponse,
    tags=["Contract Redline"],
)
def list_clause_templates() -> ClauseTemplatesResponse:
    templates = get_clause_templates()
    return ClauseTemplatesResponse(
        count=len(templates),
        decree_reference=DECREE_13_REF,
        templates=templates,
    )


@app.post(
    "/api/v1/pdpd/audit",
    response_model=PdpdAuditResponse,
    tags=["Decree 13 PDPD Compliance"],
)
def run_pdpd_audit(payload: PdpdAuditRequest) -> PdpdAuditResponse:
    return evaluate_pdpd_compliance(payload)


@app.post(
    "/api/v1/contracts/redline-diff",
    response_model=RedlineDiffResponse,
    tags=["Contract Redline"],
)
def compute_contract_redline(payload: RedlineDiffRequest) -> RedlineDiffResponse:
    return analyze_redline_diff(
        original_text=payload.original_text,
        revised_text=payload.revised_text,
        clause_id=payload.clause_id,
    )


@app.post(
    "/api/v1/corporate/cap-table-waterfall",
    response_model=CapTableWaterfallResponse,
    tags=["Corporate M&A & Cap-Table"],
    responses={
        422: {
            "description": "Invalid deal parameters or over-subscribed dilution structure",
        },
    },
)
def run_cap_table_waterfall(payload: CapTableWaterfallRequest) -> CapTableWaterfallResponse:
    try:
        return compute_cap_table_waterfall(payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={
                "code": "INVALID_CAP_TABLE_STRUCTURE",
                "message": str(exc),
            },
        ) from exc


@app.post(
    "/api/v1/corporate/five-vessel-waterfall",
    response_model=FiveVesselWaterfallResponse,
    tags=["Corporate M&A & Cap-Table"],
)
def run_five_vessel_waterfall(
    payload: FiveVesselWaterfallRequest,
) -> FiveVesselWaterfallResponse:
    return compute_five_vessel_waterfall(payload)


@app.post(
    "/api/v1/consultations/book",
    response_model=ConsultationBookResponse,
    status_code=status.HTTP_201_CREATED,
    responses={
        200: {
            "model": ConsultationBookResponse,
            "description": "Idempotent replay of an identical consultation booking request",
        },
        409: {
            "description": "Opposing-party conflict of interest, slot already locked, or Idempotency-Key payload mismatch",
        },
    },
    tags=["Partner Consultations"],
)
def book_partner_consultation(
    payload: ConsultationBookRequest,
    response: Response,
    idempotency_key: Annotated[
        str,
        Header(
            alias="Idempotency-Key",
            min_length=8,
            max_length=128,
            description="Client-generated unique idempotency token (>= 8 chars)",
        ),
    ],
) -> ConsultationBookResponse:
    booking, is_replay = consultation_store.book(idempotency_key=idempotency_key, payload=payload)
    response.status_code = status.HTTP_200_OK if is_replay else status.HTTP_201_CREATED
    return booking
