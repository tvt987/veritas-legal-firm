from __future__ import annotations

from datetime import timedelta

from .models import (
    PdpdArticleCheck,
    PdpdAuditRequest,
    PdpdAuditResponse,
    PdpdRemediationItem,
    PdpdStatutoryDeadlines,
)

DECREE_13_REF = "Decree 13/2023/ND-CP (Vietnam Personal Data Protection Decree)"
MPS_A05_AUTHORITY = (
    "Department of Cybersecurity and Hi-Tech Crime Prevention (A05), "
    "Ministry of Public Security (MPS)"
)


def evaluate_pdpd_compliance(payload: PdpdAuditRequest) -> PdpdAuditResponse:
    """Deterministic Vietnam Decree 13/2023/ND-CP compliance scoring & deadline engine.

    Weights sum strictly to 100:
      - Art. 11 Granular Consent: 15
      - Art. 23 72-Hour MPS Breach Notification Readiness: 20
      - Art. 24 Data Processing Impact Assessment (DPIA): 20
      - Art. 25 Cross-Border Transfer Impact Assessment (TIA): 20
      - Art. 26 & 27 Technical & Encryption Controls: 10
      - Art. 28 DPO & Sensitive Personal Data Governance: 15
    """
    dpia_deadline = (payload.processing_start_date + timedelta(days=60)).isoformat()
    tia_deadline = (
        (payload.processing_start_date + timedelta(days=60)).isoformat()
        if payload.cross_border_transfer
        else None
    )

    breach_sla_compliant = payload.breach_notification_sla_hours <= 72
    sensitive_flagged = payload.processes_sensitive_data or len(
        payload.sensitive_data_categories
    ) > 0

    checks: list[PdpdArticleCheck] = []
    remediations: list[PdpdRemediationItem] = []

    # 1. Art. 11 — Granular Consent (15 pts)
    if payload.has_granular_consent:
        art11_earned = 15
        art11_status = "pass"
    else:
        art11_earned = 0
        art11_status = "fail"
        remediations.append(
            PdpdRemediationItem(
                priority="critical",
                article="Art. 11",
                action=(
                    "Replace bundled/implied consent with unbundled, printable/verifiable "
                    "opt-in consent records separated by processing purpose."
                ),
                owner="Legal Counsel & Product Engineering",
            )
        )
    checks.append(
        PdpdArticleCheck(
            article="Art. 11",
            title="Granular & Verifiable Data Subject Consent",
            status=art11_status,
            weight=15,
            earned=art11_earned,
            citation="Decree 13/2023/ND-CP Art. 11.2–11.6 (silence is not valid consent)",
        )
    )

    # 2. Art. 23 — 72-Hour Breach Notification SLA (20 pts)
    if payload.breach_notification_sla_hours <= 48:
        art23_earned = 20
        art23_status = "pass"
    elif payload.breach_notification_sla_hours <= 72:
        art23_earned = 17
        art23_status = "warn"
        remediations.append(
            PdpdRemediationItem(
                priority="medium",
                article="Art. 23",
                action=(
                    "Tighten internal processor-to-controller breach escalation SLA from "
                    f"{payload.breach_notification_sla_hours}h to <=48h to preserve buffer "
                    "for Form 03 filing with MPS A05 before the 72-hour statutory ceiling."
                ),
                owner="Security Operations (SecOps) & DPO",
                statutory_deadline="Within 72 hours of incident detection",
            )
        )
    else:
        art23_earned = 0
        art23_status = "fail"
        remediations.append(
            PdpdRemediationItem(
                priority="critical",
                article="Art. 23",
                action=(
                    f"Current breach reporting SLA ({payload.breach_notification_sla_hours}h) "
                    "violates the mandatory 72-hour statutory limit. Establish a 24/7 incident "
                    "runbook and Form 03 MPS A05 reporting workflow within <=72h."
                ),
                owner="CISO & Legal Counsel",
                statutory_deadline="Within 72 hours of incident detection",
            )
        )
    checks.append(
        PdpdArticleCheck(
            article="Art. 23",
            title="72-Hour Personal Data Breach Notification to MPS A05",
            status=art23_status,
            weight=20,
            earned=art23_earned,
            citation="Decree 13/2023/ND-CP Art. 23.1 (Form 03 notice within 72h)",
        )
    )

    # 3. Art. 24 — DPIA Dossier (20 pts)
    if payload.has_dpia_dossier:
        art24_earned = 20
        art24_status = "pass"
    else:
        art24_earned = 0
        art24_status = "fail"
        remediations.append(
            PdpdRemediationItem(
                priority="critical",
                article="Art. 24",
                action=(
                    "Compile and submit the Data Processing Impact Assessment (DPIA) dossier "
                    "(Form 04) to MPS Department A05 within 60 days of processing commencement "
                    "and retain an auditable copy at chambers/headquarters."
                ),
                owner="Data Protection Officer & Corporate Legal",
                statutory_deadline=dpia_deadline,
            )
        )
    checks.append(
        PdpdArticleCheck(
            article="Art. 24",
            title="Data Processing Impact Assessment (DPIA) Dossier",
            status=art24_status,
            weight=20,
            earned=art24_earned,
            citation="Decree 13/2023/ND-CP Art. 24.1 & 24.4 (60-day MPS A05 filing)",
        )
    )

    # 4. Art. 25 — Cross-Border Transfer Impact Assessment (TIA) (20 pts)
    if not payload.cross_border_transfer:
        art25_earned = 20
        art25_status = "pass"
        art25_citation = "Decree 13/2023/ND-CP Art. 25 (domestic-only processing — TIA N/A)"
    elif payload.has_tia_dossier:
        art25_earned = 20
        art25_status = "pass"
        dest = ", ".join(payload.destination_countries) if payload.destination_countries else "overseas"
        art25_citation = f"Decree 13/2023/ND-CP Art. 25 (TIA dossier ready for {dest})"
    else:
        art25_earned = 0
        art25_status = "fail"
        dest = ", ".join(payload.destination_countries) if payload.destination_countries else "foreign cloud regions"
        art25_citation = "Decree 13/2023/ND-CP Art. 25.1–25.3 (60-day Cross-Border TIA filing required)"
        remediations.append(
            PdpdRemediationItem(
                priority="critical",
                article="Art. 25",
                action=(
                    f"Prepare and file Form 06 Cross-Border Transfer Impact Assessment (TIA) "
                    f"covering outbound transfers to {dest} with MPS Department A05 within 60 days, "
                    "attaching executed Data Transfer Agreements with overseas recipients."
                ),
                owner="External Privacy Counsel & Cloud Architect",
                statutory_deadline=tia_deadline,
            )
        )
    checks.append(
        PdpdArticleCheck(
            article="Art. 25",
            title="Cross-Border Personal Data Transfer Impact Assessment (TIA)",
            status=art25_status,
            weight=20,
            earned=art25_earned,
            citation=art25_citation,
        )
    )

    # 5. Art. 26 & 27 — Technical & Encryption Controls (10 pts)
    if payload.has_encryption_at_rest:
        art26_earned = 10
        art26_status = "pass"
    else:
        art26_earned = 2
        art26_status = "fail"
        remediations.append(
            PdpdRemediationItem(
                priority="high",
                article="Art. 26 & 27",
                action=(
                    "Enable AES-256 encryption at rest, TLS 1.3 in transit, role-based access "
                    "control, and immutable audit logging for personal data stores."
                ),
                owner="Platform Security & Infrastructure Lead",
            )
        )
    checks.append(
        PdpdArticleCheck(
            article="Art. 26–27",
            title="Technical Encryption & Organizational Data Safeguards",
            status=art26_status,
            weight=10,
            earned=art26_earned,
            citation="Decree 13/2023/ND-CP Art. 26 & 27 (technical & management protection measures)",
        )
    )

    # 6. Art. 28 — DPO & Sensitive Personal Data Governance (15 pts)
    if sensitive_flagged:
        if payload.has_dpo_appointed:
            art28_earned = 15
            art28_status = "pass"
        else:
            art28_earned = 0
            art28_status = "fail"
            cats = (
                ", ".join(payload.sensitive_data_categories)
                if payload.sensitive_data_categories
                else "sensitive personal data"
            )
            remediations.append(
                PdpdRemediationItem(
                    priority="critical",
                    article="Art. 28",
                    action=(
                        f"Processing {cats} triggers mandatory appointment of a dedicated Data "
                        "Protection Department and Data Protection Officer (DPO) notified to MPS A05."
                    ),
                    owner="Executive Board & Legal Department",
                    statutory_deadline=dpia_deadline,
                )
            )
    else:
        if payload.has_dpo_appointed:
            art28_earned = 15
            art28_status = "pass"
        else:
            art28_earned = 10
            art28_status = "warn"
            remediations.append(
                PdpdRemediationItem(
                    priority="medium",
                    article="Art. 28",
                    action=(
                        "Designate an internal privacy point-of-contact (DPO) to manage Art. 9 "
                        "data-subject access/erasure requests within the statutory 72-hour response rule."
                    ),
                    owner="Compliance & Operations",
                )
            )
    checks.append(
        PdpdArticleCheck(
            article="Art. 28",
            title="DPO Appointment & Sensitive Data Controls",
            status=art28_status,
            weight=15,
            earned=art28_earned,
            citation="Decree 13/2023/ND-CP Art. 28.2 (mandatory DPO/Department for sensitive data)",
        )
    )

    # Large-scale processing advisory (>100,000 subjects)
    if payload.data_subject_count >= 100_000 and not payload.has_dpia_dossier:
        remediations.append(
            PdpdRemediationItem(
                priority="high",
                article="Art. 24 & 28",
                action=(
                    f"High-volume register ({payload.data_subject_count:,} data subjects) requires "
                    "quarterly automated DSAR/erasure SLA verification and annual MPS dossier update."
                ),
                owner="Data Protection Officer",
            )
        )

    score = sum(c.earned for c in checks)
    score = max(0, min(100, score))

    if score >= 80 and breach_sla_compliant:
        risk_tier = "compliant"
    elif score >= 55:
        risk_tier = "remediation_required"
    else:
        risk_tier = "high_regulatory_exposure"

    priority_order = {"critical": 0, "high": 1, "medium": 2}
    remediations.sort(key=lambda item: (priority_order[item.priority], item.article))

    return PdpdAuditResponse(
        organization_name=payload.organization_name,
        role=payload.role,
        decree_reference=DECREE_13_REF,
        compliance_score=score,
        risk_tier=risk_tier,
        sensitive_data_flagged=sensitive_flagged,
        cross_border_flagged=payload.cross_border_transfer,
        statutory_deadlines=PdpdStatutoryDeadlines(
            dpia_filing_deadline=dpia_deadline,
            tia_filing_deadline=tia_deadline,
            breach_notification_limit_hours=72,
            breach_sla_compliant=breach_sla_compliant,
            mps_authority=MPS_A05_AUTHORITY,
        ),
        article_checks=checks,
        remediation_checklist=remediations,
    )
