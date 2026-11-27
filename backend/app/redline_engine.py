from __future__ import annotations

import re
from typing import Optional

from .models import (
    ClauseTemplateItem,
    ClauseTemplateMetadata,
    ClauseTemplatePostures,
    Decree13CitationModel,
    DiffStatsModel,
    DiffTokenModel,
    RedlineDiffResponse,
    StatutoryWarningFlag,
)

MAX_EXACT_DP_CELLS = 250_000

RAW_CLAUSE_TEMPLATES: list[dict[str, object]] = [
    {
        "id": "decree-13-cross-border",
        "code": "RDL-PDPD-01",
        "title": "Vietnam Decree 13/2023 Cross-Border Data Transfer",
        "category": "Data Privacy & PDPD",
        "statutory_focus": "Decree 13/2023/ND-CP Art. 11, 23, 24 & 25",
        "vendor_standard": (
            "Vendor may transfer, store, and process Customer personal data across any global "
            "cloud region or sub-processor selected at Vendor sole discretion without prior "
            "written notice. Customer assumes sole regulatory liability for local privacy filings "
            "and consents. In the event of a security incident, Vendor will use commercially "
            "reasonable efforts to notify Customer after completing its internal forensic investigation."
        ),
        "balanced_commercial": (
            "Vendor may transfer Customer personal data outside Vietnam only to vetted "
            "sub-processors with AES-256 encryption and 30 days prior notice. Both Parties shall "
            "cooperate in preparing the Data Processing Impact Assessment (DPIA) under Decree "
            "13/2023/ND-CP Article 24 and Cross-Border Transfer Impact Assessment (TIA) under "
            "Article 25. Vendor shall notify Customer of any personal data breach within 72 hours "
            "pursuant to Article 23."
        ),
        "client_protective": (
            "Vendor shall process Customer personal data strictly as a Data Processor on "
            "documented instructions with granular opt-in consent compliance under Decree "
            "13/2023/ND-CP Article 11. Any cross-border transfer outside Vietnam requires Customer "
            "prior written authorization, binding sub-processor flow-down obligations, and "
            "completion of the Article 24 DPIA and Article 25 Cross-Border Transfer Impact "
            "Assessment (TIA) filed with MPS Department A05 within 60 days. Vendor shall notify "
            "Customer of any confirmed or suspected personal data breach within 48 hours "
            "(strictly within the statutory 72-hour Article 23 window) and permanently erase or "
            "return all personal data within 15 days of termination."
        ),
    },
    {
        "id": "limitation-of-liability",
        "code": "RDL-LOL-02",
        "title": "Limitation of Liability",
        "category": "Financial Risk Allocation",
        "statutory_focus": "Civil Code 2015 Art. 360 & 419 · Commercial Law 2005 Art. 302",
        "vendor_standard": (
            "Vendor total aggregate liability for all claims arising under this Agreement shall "
            "never exceed one (1) month of fees paid prior to the claim, regardless of breach "
            "severity, negligence, or data loss. Customer shall hold Vendor harmless and assumes "
            "uncapped liability for all third-party claims arising from Customer use of the platform."
        ),
        "balanced_commercial": (
            "Except for fraud, willful misconduct, or breach of confidentiality, each Party "
            "aggregate cumulative liability arising under this Agreement shall be capped at one "
            "hundred percent (100%) of total fees paid or payable during the twelve (12) months "
            "preceding the claim. Neither Party is liable for indirect or consequential damages."
        ),
        "client_protective": (
            "General cumulative liability of either Party is capped at one hundred percent (100%) "
            "of total fees paid or payable in the preceding twelve (12) months, provided that a "
            "super-cap of two hundred percent (200%) of annual fees applies to data protection "
            "breaches under Decree 13/2023/ND-CP and security SLA failures. Liability remains "
            "uncapped solely for willful misconduct, fraud, breach of confidentiality, and Vendor "
            "third-party intellectual property infringement indemnification."
        ),
    },
    {
        "id": "ip-ownership-work-for-hire",
        "code": "RDL-IP-03",
        "title": "IP Ownership & Work-for-Hire",
        "category": "Intellectual Property",
        "statutory_focus": "Vietnam IP Law 2022 Art. 39 & 41 · Civil Code 2015 Art. 513",
        "vendor_standard": (
            "Vendor retains sole and exclusive worldwide ownership of all source code, algorithms, "
            "workflows, and custom deliverables created under this Agreement through unilateral "
            "IP assignment to Vendor. Customer receives only a revocable, non-transferable license "
            "to use the deliverables strictly during an active paid subscription."
        ),
        "balanced_commercial": (
            "Upon full settlement of undisputed milestone fees, Vendor assigns to Customer "
            "worldwide ownership of Foreground Deliverables specifically commissioned under this "
            "Agreement. Vendor retains ownership of pre-existing Background IP and grants Customer "
            "a perpetual, royalty-free internal license for any Background IP embedded in the "
            "Deliverables."
        ),
        "client_protective": (
            "All custom source code, architecture artifacts, models, and Foreground Deliverables "
            "developed under this Agreement constitute work-for-hire owned exclusively and "
            "irrevocably worldwide by Customer upon creation and milestone payment under Vietnam "
            "IP Law 2022 Article 39. Vendor explicitly discloses any pre-existing Background IP in "
            "Schedule B, grants Customer a perpetual, irrevocable, transferable, royalty-free "
            "license to embedded Background IP, warrants zero copyleft open-source contamination, "
            "and indemnifies Customer against third-party IP infringement claims."
        ),
    },
    {
        "id": "termination-convenience-cure",
        "code": "RDL-TRM-04",
        "title": "Termination for Convenience & Cure Period",
        "category": "Exit & Operational Continuity",
        "statutory_focus": "Civil Code 2015 Art. 428 · Commercial Law 2005 Art. 310–312",
        "vendor_standard": (
            "Vendor may immediately suspend services or terminate this Agreement without prior "
            "written notice or cure period for any alleged default. Customer has no right to "
            "terminate for convenience prior to expiration of the initial 36-month lock-in term "
            "and forfeits all prepaid fees upon early exit."
        ),
        "balanced_commercial": (
            "Either Party may terminate this Agreement for material breach if the breaching Party "
            "fails to cure within fifteen (15) business days after receiving written notice. "
            "Customer may terminate for convenience upon sixty (60) days prior written notice, "
            "paying only for completed and accepted milestones."
        ),
        "client_protective": (
            "Neither Party may terminate for material breach without providing a thirty (30) day "
            "written cure period specifying the breach in reasonable detail. Customer may "
            "terminate this Agreement or any Statement of Work for convenience upon thirty (30) "
            "days prior written notice without early termination penalty, paying solely for "
            "accepted work completed to date with a pro-rata refund of prepaid unearned fees. "
            "Upon any termination, Vendor shall provide up to sixty (60) days of structured "
            "transition assistance and complete data export."
        ),
    },
    {
        "id": "governing-law-viac",
        "code": "RDL-ARB-05",
        "title": "Governing Law & VIAC Arbitration",
        "category": "Dispute Resolution & Venue",
        "statutory_focus": "Law on Commercial Arbitration 2010 Art. 5 & 16 · New York Convention 1958",
        "vendor_standard": (
            "This Agreement is governed exclusively by the laws of Vendor home foreign "
            "jurisdiction, and Vendor may elect at its sole discretion to bring proceedings in "
            "any local court while Customer waives jury trial, class remedies, and objections to "
            "inconvenient forum."
        ),
        "balanced_commercial": (
            "This Agreement is governed by the laws of the Socialist Republic of Vietnam. Any "
            "unresolved dispute after fifteen (15) days of good-faith executive negotiation shall "
            "be finally settled by confidential arbitration at the Vietnam International "
            "Arbitration Centre (VIAC) in Ho Chi Minh City under VIAC Rules."
        ),
        "client_protective": (
            "This Agreement shall be governed by and construed under the substantive laws of the "
            "Socialist Republic of Vietnam (Civil Code 2015 and Commercial Law 2005). Following a "
            "mandatory fifteen (15) day executive negotiation window, any dispute shall be finally "
            "and confidentially resolved by arbitration administered by the Vietnam International "
            "Arbitration Centre (VIAC) in Ho Chi Minh City before a bilingual tribunal in English "
            "and Vietnamese, with arbitral awards enforceable globally under the 1958 New York "
            "Convention and reasonable attorneys fees awarded to the prevailing Party."
        ),
    },
]


def tokenize_words(text: str) -> list[str]:
    stripped = text.strip()
    if not stripped:
        return []
    return stripped.split()


def _normalize_hunks(tokens: list[DiffTokenModel]) -> list[DiffTokenModel]:
    output: list[DiffTokenModel] = []
    deletes: list[DiffTokenModel] = []
    inserts: list[DiffTokenModel] = []

    def flush() -> None:
        if deletes:
            output.extend(deletes)
            deletes.clear()
        if inserts:
            output.extend(inserts)
            inserts.clear()

    for token in tokens:
        if token.type == "equal":
            flush()
            output.append(token)
        elif token.type == "delete":
            deletes.append(token)
        else:
            inserts.append(token)
    flush()
    return output


def compute_word_diff(original_text: str, revised_text: str) -> list[DiffTokenModel]:
    """Deterministic word-level LCS diff with prefix/suffix pruning & hunk normalization."""
    orig = tokenize_words(original_text)
    rev = tokenize_words(revised_text)

    if not orig and not rev:
        return []
    if not orig:
        return [DiffTokenModel(type="insert", value=w) for w in rev]
    if not rev:
        return [DiffTokenModel(type="delete", value=w) for w in orig]

    prefix_len = 0
    min_len = min(len(orig), len(rev))
    while prefix_len < min_len and orig[prefix_len] == rev[prefix_len]:
        prefix_len += 1

    suffix_len = 0
    while (
        suffix_len < min_len - prefix_len
        and orig[len(orig) - 1 - suffix_len] == rev[len(rev) - 1 - suffix_len]
    ):
        suffix_len += 1

    prefix_tokens = [DiffTokenModel(type="equal", value=w) for w in orig[:prefix_len]]
    suffix_tokens = (
        [DiffTokenModel(type="equal", value=w) for w in orig[len(orig) - suffix_len :]]
        if suffix_len > 0
        else []
    )

    mid_orig = orig[prefix_len : len(orig) - suffix_len]
    mid_rev = rev[prefix_len : len(rev) - suffix_len]
    m, n = len(mid_orig), len(mid_rev)

    if m == 0 and n == 0:
        return prefix_tokens + suffix_tokens
    if m == 0:
        return prefix_tokens + [DiffTokenModel(type="insert", value=w) for w in mid_rev] + suffix_tokens
    if n == 0:
        return prefix_tokens + [DiffTokenModel(type="delete", value=w) for w in mid_orig] + suffix_tokens

    if m * n > MAX_EXACT_DP_CELLS:
        rev_counts: dict[str, int] = {}
        for w in mid_rev:
            rev_counts[w] = rev_counts.get(w, 0) + 1
        fallback: list[DiffTokenModel] = []
        for w in mid_orig:
            rem = rev_counts.get(w, 0)
            if rem > 0:
                fallback.append(DiffTokenModel(type="equal", value=w))
                rev_counts[w] = rem - 1
            else:
                fallback.append(DiffTokenModel(type="delete", value=w))
        orig_counts: dict[str, int] = {}
        for w in mid_orig:
            orig_counts[w] = orig_counts.get(w, 0) + 1
        for w in mid_rev:
            rem = orig_counts.get(w, 0)
            if rem > 0:
                orig_counts[w] = rem - 1
            else:
                fallback.append(DiffTokenModel(type="insert", value=w))
        return prefix_tokens + _normalize_hunks(fallback) + suffix_tokens

    # Bottom-up suffix LCS DP table
    dp: list[list[int]] = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m - 1, -1, -1):
        word_a = mid_orig[i]
        row_curr = dp[i]
        row_next = dp[i + 1]
        for j in range(n - 1, -1, -1):
            if word_a == mid_rev[j]:
                row_curr[j] = row_next[j + 1] + 1
            else:
                down = row_next[j]
                right = row_curr[j + 1]
                row_curr[j] = down if down >= right else right

    mid_tokens: list[DiffTokenModel] = []
    i = 0
    j = 0
    while i < m and j < n:
        if mid_orig[i] == mid_rev[j]:
            mid_tokens.append(DiffTokenModel(type="equal", value=mid_orig[i]))
            i += 1
            j += 1
        elif dp[i + 1][j] >= dp[i][j + 1]:
            mid_tokens.append(DiffTokenModel(type="delete", value=mid_orig[i]))
            i += 1
        else:
            mid_tokens.append(DiffTokenModel(type="insert", value=mid_rev[j]))
            j += 1
    while i < m:
        mid_tokens.append(DiffTokenModel(type="delete", value=mid_orig[i]))
        i += 1
    while j < n:
        mid_tokens.append(DiffTokenModel(type="insert", value=mid_rev[j]))
        j += 1

    return prefix_tokens + _normalize_hunks(mid_tokens) + suffix_tokens


def summarize_diff_stats(tokens: list[DiffTokenModel]) -> DiffStatsModel:
    equal_words = sum(1 for t in tokens if t.type == "equal")
    deleted_words = sum(1 for t in tokens if t.type == "delete")
    inserted_words = sum(1 for t in tokens if t.type == "insert")
    orig_count = equal_words + deleted_words
    rev_count = equal_words + inserted_words
    denom = max(1, orig_count + inserted_words)
    change_ratio = (
        0.0
        if orig_count == 0 and rev_count == 0
        else round((deleted_words + inserted_words) / denom, 3)
    )
    return DiffStatsModel(
        original_word_count=orig_count,
        revised_word_count=rev_count,
        equal_words=equal_words,
        deleted_words=deleted_words,
        inserted_words=inserted_words,
        change_ratio=change_ratio,
    )


def evaluate_clause_risk(
    clause_text: str, clause_id: Optional[str] = None
) -> tuple[int, list[StatutoryWarningFlag], list[Decree13CitationModel]]:
    lower = clause_text.strip().lower()
    flags: list[StatutoryWarningFlag] = []
    exposure = 14

    is_data_ctx = clause_id == "decree-13-cross-border" or (
        bool(re.search(r"personal data", lower))
        and bool(re.search(r"cross-border|sub-processor|transfer|data processor|breach", lower))
    )
    is_liability_ctx = clause_id == "limitation-of-liability"
    is_ip_ctx = clause_id == "ip-ownership-work-for-hire"
    is_termination_ctx = clause_id == "termination-convenience-cure"
    is_arb_ctx = clause_id == "governing-law-viac"

    # 1. Liability checks
    has_uncapped = bool(
        re.search(r"(customer|client).{0,60}(uncapped|unlimited)\s+liability", lower)
    ) or (
        bool(re.search(r"(uncapped|unlimited)\s+liability", lower))
        and not bool(
            re.search(r"uncapped\s+solely\s+for|willful misconduct|fraud|ip infringement", lower)
        )
    )
    if has_uncapped:
        exposure += 34
        flags.append(
            StatutoryWarningFlag(
                code="UNCAPPED_LIABILITY",
                label="uncapped liability",
                severity="critical",
                statute="Civil Code 2015 Art. 360 & 419",
                detail="Clause imposes uncapped financial exposure without proportional carve-out boundaries.",
                penalty_points=34,
            )
        )

    has_submarket_cap = bool(
        re.search(r"one\s*\(1\)\s*month|1\s*month\s+of\s+fees|thirty\s*\(30\)\s*days\s+of\s+fees", lower)
    )
    if has_submarket_cap:
        exposure += 36
        flags.append(
            StatutoryWarningFlag(
                code="SUBMARKET_CAP",
                label="sub-market 1-month liability cap",
                severity="critical",
                statute="Commercial Law 2005 Art. 302–303",
                detail="1-month fee cap shifts outage and data breach losses onto Customer.",
                penalty_points=36,
            )
        )
    elif is_liability_ctx and not re.search(
        r"100%|one hundred percent|twelve\s*\(12\)\s*months", lower
    ):
        exposure += 18

    if is_liability_ctx and re.search(r"200%|super-cap", lower):
        exposure -= 6
    if (
        is_liability_ctx
        and re.search(r"willful misconduct|fraud", lower)
        and re.search(r"intellectual property infringement|ip infringement", lower)
    ):
        exposure -= 5

    # 2. Decree 13/2023 PDPD checks
    has_72h = bool(
        re.search(
            r"(72[\s-]*hour|72\s*hours|48[\s-]*hour|48\s*hours|24[\s-]*hour|24\s*hours).{0,80}(breach|incident|notify|article 23|art\.\s*23)",
            lower,
        )
        or re.search(
            r"(breach|incident|notify).{0,80}(72[\s-]*hour|72\s*hours|48[\s-]*hour|48\s*hours|article 23|art\.\s*23)",
            lower,
        )
    )
    if is_data_ctx and not has_72h:
        exposure += 28
        flags.append(
            StatutoryWarningFlag(
                code="MISSING_72H_BREACH_WINDOW",
                label="missing 72h breach window",
                severity="critical",
                statute="Decree 13/2023/ND-CP Art. 23",
                detail="Missing mandatory <=72-hour personal data breach notification window for MPS A05 filing.",
                penalty_points=28,
            )
        )

    has_tia = bool(re.search(r"(article\s*25|art\.\s*25|transfer impact assessment|\btia\b)", lower))
    if is_data_ctx and not has_tia:
        exposure += 26
        flags.append(
            StatutoryWarningFlag(
                code="MISSING_CROSS_BORDER_TIA",
                label="missing Art. 25 cross-border TIA",
                severity="critical",
                statute="Decree 13/2023/ND-CP Art. 25",
                detail="Outbound personal data transfer lacks Art. 25 TIA 60-day MPS A05 dossier commitment.",
                penalty_points=26,
            )
        )

    has_dpia = bool(
        re.search(r"(article\s*24|art\.\s*24|data processing impact assessment|\bdpia\b)", lower)
    )
    if is_data_ctx and not has_dpia:
        exposure += 18
        flags.append(
            StatutoryWarningFlag(
                code="MISSING_DPIA_GOVERNANCE",
                label="missing Art. 24 DPIA governance",
                severity="high",
                statute="Decree 13/2023/ND-CP Art. 24",
                detail="Missing Art. 24 Data Processing Impact Assessment and sub-processor controls.",
                penalty_points=18,
            )
        )

    if is_data_ctx:
        if re.search(r"48\s*hours|48-hour", lower):
            exposure -= 4
        if re.search(r"article\s*11|art\.\s*11|opt-in consent", lower):
            exposure -= 4
        if re.search(r"60\s*days|a05", lower):
            exposure -= 4
        if re.search(r"erase|erasure|return all personal data", lower):
            exposure -= 3
        if re.search(r"prior written authorization|prior written consent", lower):
            exposure -= 3
        if re.search(r"sole discretion without prior written notice|sole regulatory liability", lower):
            exposure += 12

    # 3. IP Ownership checks
    has_unilateral_ip = bool(
        re.search(
            r"unilateral ip assignment|vendor retains sole and exclusive|revocable,\s*non-transferable license",
            lower,
        )
    )
    if has_unilateral_ip:
        exposure += 64
        flags.append(
            StatutoryWarningFlag(
                code="UNILATERAL_IP_ASSIGNMENT",
                label="unilateral IP assignment",
                severity="critical",
                statute="Vietnam IP Law 2022 Art. 39 & 41",
                detail="Vendor retains ownership of commissioned deliverables with revocable license only.",
                penalty_points=64,
            )
        )
    elif is_ip_ctx and not re.search(r"assigns to customer|work-for-hire|owned exclusively", lower):
        exposure += 32

    if is_ip_ctx:
        if re.search(r"work-for-hire|irrevocably worldwide", lower):
            exposure -= 4
        if re.search(r"copyleft|open-source", lower):
            exposure -= 4
        if re.search(r"indemnifies customer|ip infringement", lower):
            exposure -= 4
        if re.search(r"background ip", lower) and re.search(r"perpetual", lower):
            exposure -= 2

    # 4. Termination & Cure checks
    has_no_cure = bool(
        re.search(
            r"without prior written notice or cure period|immediately suspend|no right to terminate for convenience|forfeits all prepaid fees",
            lower,
        )
    )
    if has_no_cure:
        exposure += 62
        flags.append(
            StatutoryWarningFlag(
                code="NO_CURE_PERIOD",
                label="missing cure period & lock-in trap",
                severity="critical",
                statute="Civil Code 2015 Art. 428 · Commercial Law 2005 Art. 310",
                detail="Immediate suspension without written cure window and 36-month lock-in forfeiture.",
                penalty_points=62,
            )
        )
    elif is_termination_ctx and not re.search(r"cure", lower):
        exposure += 28

    if is_termination_ctx:
        if re.search(r"thirty\s*\(30\)\s*day", lower):
            exposure -= 4
        if re.search(r"transition assistance", lower):
            exposure -= 4
        if re.search(r"pro-rata refund", lower):
            exposure -= 4

    # 5. Governing Law & VIAC Arbitration checks
    has_asymmetric_venue = bool(
        re.search(
            r"vendor home foreign jurisdiction|sole discretion to bring proceedings|waives.*objections to inconvenient forum",
            lower,
        )
    )
    if has_asymmetric_venue:
        exposure += 60
        flags.append(
            StatutoryWarningFlag(
                code="ASYMMETRIC_VENUE",
                label="asymmetric foreign court venue",
                severity="high",
                statute="Law on Commercial Arbitration 2010 Art. 5 & 16",
                detail="Unilateral foreign litigation forum without neutral VIAC/SIAC arbitration.",
                penalty_points=60,
            )
        )
    elif is_arb_ctx and not re.search(r"viac|siac|arbitration", lower):
        exposure += 28

    if is_arb_ctx:
        if re.search(r"viac", lower):
            exposure -= 4
        if re.search(r"new york convention", lower):
            exposure -= 4
        if re.search(r"prevailing party|attorneys fees", lower):
            exposure -= 3

    # Balanced tier separation when client-protective upgrades are not yet present
    if (
        is_data_ctx
        and has_72h
        and has_tia
        and has_dpia
        and not re.search(r"48\s*hours|article\s*11|60\s*days", lower)
    ):
        exposure += 18
    if (
        is_liability_ctx
        and not has_submarket_cap
        and not has_uncapped
        and not re.search(r"200%|super-cap", lower)
    ):
        exposure += 16
    if (
        is_ip_ctx
        and not has_unilateral_ip
        and not re.search(r"work-for-hire|copyleft|indemnifies customer", lower)
    ):
        exposure += 18
    if (
        is_termination_ctx
        and not has_no_cure
        and not re.search(r"transition assistance|pro-rata refund", lower)
    ):
        exposure += 18
    if (
        is_arb_ctx
        and not has_asymmetric_venue
        and not re.search(r"new york convention|prevailing party", lower)
    ):
        exposure += 18

    score = max(5, min(98, round(exposure)))
    citations = build_decree_citations(lower, clause_id)
    return score, flags, citations


def build_decree_citations(
    lower_text: str, clause_id: Optional[str]
) -> list[Decree13CitationModel]:
    citations: list[Decree13CitationModel] = []
    include_pdpd = clause_id == "decree-13-cross-border" or bool(
        re.search(r"personal data|decree 13|pdpd|cross-border|data breach|data protection", lower_text)
    )
    if include_pdpd:
        has_art25 = bool(
            re.search(r"(article\s*25|art\.\s*25|transfer impact assessment|\btia\b)", lower_text)
        )
        has_60d = bool(re.search(r"60\s*days|a05", lower_text))
        citations.append(
            Decree13CitationModel(
                article="Art. 25",
                statute="Decree 13/2023/ND-CP",
                topic="Cross-Border Transfer Impact Assessment (TIA)",
                status="addressed" if (has_art25 and has_60d) else ("partial" if has_art25 else "missing"),
                guidance="Submit Form 06 Cross-Border TIA to MPS Dept. A05 within 60 days of transfer start.",
            )
        )
        has_art24 = bool(
            re.search(r"(article\s*24|art\.\s*24|data processing impact assessment|\bdpia\b)", lower_text)
        )
        citations.append(
            Decree13CitationModel(
                article="Art. 24",
                statute="Decree 13/2023/ND-CP",
                topic="Data Processing Impact Assessment (DPIA)",
                status="addressed" if has_art24 else "missing",
                guidance="Maintain auditable DPIA dossier (Form 04) filed with MPS Dept. A05 within 60 days.",
            )
        )
        has_art23 = bool(
            re.search(
                r"(72[\s-]*hour|72\s*hours|48[\s-]*hour|48\s*hours|article\s*23|art\.\s*23)",
                lower_text,
            )
        )
        citations.append(
            Decree13CitationModel(
                article="Art. 23",
                statute="Decree 13/2023/ND-CP",
                topic="72-Hour Personal Data Breach Notification",
                status="addressed" if has_art23 else "missing",
                guidance="Report confirmed personal data violations to MPS Dept. A05 within 72 hours.",
            )
        )
        has_art11 = bool(re.search(r"(article\s*11|art\.\s*11|granular|opt-in consent)", lower_text))
        citations.append(
            Decree13CitationModel(
                article="Art. 11",
                statute="Decree 13/2023/ND-CP",
                topic="Granular & Verifiable Data Subject Consent",
                status="addressed" if has_art11 else "partial",
                guidance="Consent must be opt-in, purpose-specific, and verifiable; silence is non-compliant.",
            )
        )

    if clause_id == "limitation-of-liability":
        has_cap = bool(re.search(r"100%|one hundred percent", lower_text))
        has_super = bool(re.search(r"200%|super-cap", lower_text))
        citations.append(
            Decree13CitationModel(
                article="Art. 360 & 419",
                statute="Civil Code 2015",
                topic="Direct Commercial Damages & Liability Cap",
                status="addressed" if (has_cap and has_super) else ("partial" if has_cap else "missing"),
                guidance="Align cap to 100% annual fees with 200% data/security super-cap.",
            )
        )
    elif clause_id == "ip-ownership-work-for-hire":
        has_ip = bool(re.search(r"assigns to customer|work-for-hire|owned exclusively", lower_text))
        citations.append(
            Decree13CitationModel(
                article="Art. 39 & 41",
                statute="Vietnam IP Law 2022",
                topic="Commissioned Software Copyright & Work-for-Hire",
                status="addressed" if has_ip else "missing",
                guidance="Expressly vest Foreground Deliverables IP in commissioning party.",
            )
        )
    elif clause_id == "termination-convenience-cure":
        has_cure = bool(re.search(r"cure", lower_text))
        has_trans = bool(re.search(r"transition assistance|pro-rata refund", lower_text))
        citations.append(
            Decree13CitationModel(
                article="Art. 428",
                statute="Civil Code 2015",
                topic="Unilateral Termination & Cure Window",
                status="addressed" if (has_cure and has_trans) else ("partial" if has_cure else "missing"),
                guidance="Require prior written notice, cure period, and transition assistance.",
            )
        )
    elif clause_id == "governing-law-viac":
        has_viac = bool(re.search(r"viac", lower_text))
        has_ny = bool(re.search(r"new york convention", lower_text))
        citations.append(
            Decree13CitationModel(
                article="Art. 5 & 16",
                statute="Law on Commercial Arbitration 2010",
                topic="VIAC Arbitration Agreement & Enforceability",
                status="addressed" if (has_viac and has_ny) else ("partial" if has_viac else "missing"),
                guidance="Designate VIAC HCMC in writing with New York Convention enforceability.",
            )
        )

    return citations


def analyze_redline_diff(
    original_text: str, revised_text: str, clause_id: Optional[str] = None
) -> RedlineDiffResponse:
    tokens = compute_word_diff(original_text, revised_text)
    stats = summarize_diff_stats(tokens)
    orig_score, orig_flags, _ = evaluate_clause_risk(original_text, clause_id)
    rev_score, rev_flags, rev_citations = evaluate_clause_risk(revised_text, clause_id)

    rev_codes = {f.code for f in rev_flags}
    resolved = [f.code for f in orig_flags if f.code not in rev_codes]
    delta = rev_score - orig_score

    if delta < 0:
        summary = (
            f"Redline reduces contractual risk exposure by {abs(delta)} points "
            f"({orig_score} -> {rev_score}) and resolves {len(resolved)} statutory warning flag(s)."
        )
    elif delta > 0:
        summary = (
            f"Redline increases contractual risk exposure by +{delta} points "
            f"({orig_score} -> {rev_score}); review {len(rev_flags)} active statutory warning flag(s)."
        )
    else:
        summary = (
            f"Risk exposure unchanged at {rev_score}/100 with "
            f"{stats.deleted_words} deletions and {stats.inserted_words} insertions."
        )

    return RedlineDiffResponse(
        clause_id=clause_id,
        tokens=tokens,
        stats=stats,
        original_risk_score=orig_score,
        revised_risk_score=rev_score,
        risk_delta=delta,
        original_warnings=orig_flags,
        revised_warnings=rev_flags,
        resolved_warnings=resolved,
        decree_13_citations=rev_citations,
        summary=summary,
    )


def get_clause_templates() -> list[ClauseTemplateItem]:
    items: list[ClauseTemplateItem] = []
    for raw in RAW_CLAUSE_TEMPLATES:
        cid = str(raw["id"])
        vendor_txt = str(raw["vendor_standard"])
        balanced_txt = str(raw["balanced_commercial"])
        client_txt = str(raw["client_protective"])

        v_score, _, _ = evaluate_clause_risk(vendor_txt, cid)
        b_score, _, _ = evaluate_clause_risk(balanced_txt, cid)
        c_score, _, _ = evaluate_clause_risk(client_txt, cid)

        items.append(
            ClauseTemplateItem(
                id=cid,
                code=str(raw["code"]),
                title=str(raw["title"]),
                category=str(raw["category"]),
                statutory_focus=str(raw["statutory_focus"]),
                postures=ClauseTemplatePostures(
                    vendor_standard=vendor_txt,
                    balanced_commercial=balanced_txt,
                    client_protective=client_txt,
                ),
                risk_metadata=ClauseTemplateMetadata(
                    vendor_exposure_score=v_score,
                    balanced_exposure_score=b_score,
                    client_protective_exposure_score=c_score,
                    risk_reduction_potential=max(0, v_score - c_score),
                ),
            )
        )
    return items
