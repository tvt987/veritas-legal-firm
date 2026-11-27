from __future__ import annotations

from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class HealthResponse(BaseModel):
    status: Literal["ok"]
    service: str
    version: str
    python_version: str
    decree_reference: str


# ---------------------------------------------------------------------------
# Clause Templates
# ---------------------------------------------------------------------------

class ClauseTemplatePostures(BaseModel):
    vendor_standard: str
    balanced_commercial: str
    client_protective: str


class ClauseTemplateMetadata(BaseModel):
    vendor_exposure_score: int = Field(ge=0, le=100)
    balanced_exposure_score: int = Field(ge=0, le=100)
    client_protective_exposure_score: int = Field(ge=0, le=100)
    risk_reduction_potential: int


class ClauseTemplateItem(BaseModel):
    id: str
    code: str
    title: str
    category: str
    statutory_focus: str
    postures: ClauseTemplatePostures
    risk_metadata: ClauseTemplateMetadata


class ClauseTemplatesResponse(BaseModel):
    count: int
    decree_reference: str
    templates: list[ClauseTemplateItem]


# ---------------------------------------------------------------------------
# Vietnam Decree 13/2023/ND-CP PDPD Compliance Audit
# ---------------------------------------------------------------------------

class PdpdAuditRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    organization_name: str = Field(min_length=2, max_length=200)
    role: Literal["controller", "processor", "controller_and_processor"] = "controller_and_processor"
    processes_sensitive_data: bool = False
    sensitive_data_categories: list[str] = Field(default_factory=list, max_length=20)
    cross_border_transfer: bool = False
    destination_countries: list[str] = Field(default_factory=list, max_length=30)
    data_subject_count: int = Field(default=1000, ge=0, le=500_000_000)
    has_dpia_dossier: bool = False
    has_tia_dossier: bool = False
    breach_notification_sla_hours: int = Field(default=72, ge=1, le=720)
    has_dpo_appointed: bool = False
    has_granular_consent: bool = True
    has_encryption_at_rest: bool = True
    processing_start_date: date = Field(default_factory=lambda: date(2026, 11, 1))

    @field_validator("sensitive_data_categories", "destination_countries")
    @classmethod
    def normalize_list_items(cls, value: list[str]) -> list[str]:
        cleaned = [item.strip() for item in value if item and item.strip()]
        return list(dict.fromkeys(cleaned))


class PdpdArticleCheck(BaseModel):
    article: str
    title: str
    status: Literal["pass", "warn", "fail"]
    weight: int = Field(ge=0, le=100)
    earned: int = Field(ge=0, le=100)
    citation: str


class PdpdRemediationItem(BaseModel):
    priority: Literal["critical", "high", "medium"]
    article: str
    action: str
    owner: str
    statutory_deadline: Optional[str] = None


class PdpdStatutoryDeadlines(BaseModel):
    dpia_filing_deadline: str
    tia_filing_deadline: Optional[str] = None
    breach_notification_limit_hours: int
    breach_sla_compliant: bool
    mps_authority: str


class PdpdAuditResponse(BaseModel):
    organization_name: str
    role: str
    decree_reference: str
    compliance_score: int = Field(ge=0, le=100)
    risk_tier: Literal["compliant", "remediation_required", "high_regulatory_exposure"]
    sensitive_data_flagged: bool
    cross_border_flagged: bool
    statutory_deadlines: PdpdStatutoryDeadlines
    article_checks: list[PdpdArticleCheck]
    remediation_checklist: list[PdpdRemediationItem]


# ---------------------------------------------------------------------------
# Contract Clause Redline Diff & Statutory Risk Scorer
# ---------------------------------------------------------------------------

class RedlineDiffRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    clause_id: Optional[str] = Field(default=None, max_length=80)
    original_text: str = Field(min_length=1, max_length=20_000)
    revised_text: str = Field(min_length=1, max_length=20_000)


class DiffTokenModel(BaseModel):
    type: Literal["equal", "delete", "insert"]
    value: str


class DiffStatsModel(BaseModel):
    original_word_count: int = Field(ge=0)
    revised_word_count: int = Field(ge=0)
    equal_words: int = Field(ge=0)
    deleted_words: int = Field(ge=0)
    inserted_words: int = Field(ge=0)
    change_ratio: float = Field(ge=0.0, le=1.0)


class StatutoryWarningFlag(BaseModel):
    code: str
    label: str
    severity: Literal["critical", "high", "medium"]
    statute: str
    detail: str
    penalty_points: int = Field(ge=0)


class Decree13CitationModel(BaseModel):
    article: str
    statute: str
    topic: str
    status: Literal["addressed", "partial", "missing"]
    guidance: str


class RedlineDiffResponse(BaseModel):
    clause_id: Optional[str] = None
    tokens: list[DiffTokenModel]
    stats: DiffStatsModel
    original_risk_score: int = Field(ge=0, le=100)
    revised_risk_score: int = Field(ge=0, le=100)
    risk_delta: int
    original_warnings: list[StatutoryWarningFlag]
    revised_warnings: list[StatutoryWarningFlag]
    resolved_warnings: list[str]
    decree_13_citations: list[Decree13CitationModel]
    summary: str


# ---------------------------------------------------------------------------
# Idempotent Partner Consultation & Conflict-Check Booking
# ---------------------------------------------------------------------------

class ConsultationBookRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    partner_id: Literal["partner-quan", "partner-vy", "partner-khang", "partner-linh"]
    practice_area_id: Literal[
        "ma-due-diligence", "tech-ip", "labor-compliance", "cross-border-tax"
    ]
    date_iso: date
    time_slot: Literal["09:00", "10:30", "14:00", "15:30", "17:00"]
    client_name: str = Field(min_length=2, max_length=120)
    client_email: str = Field(
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
        min_length=5,
        max_length=160,
    )
    organization: str = Field(min_length=2, max_length=160)
    opposing_party: Optional[str] = Field(default=None, max_length=160)
    confidentiality: Literal["standard-privilege", "board-sensitive"] = "standard-privilege"
    matter_summary: str = Field(default="", max_length=2000)


class ConsultationBookResponse(BaseModel):
    matter_code: str
    idempotency_key: str
    idempotent_replay: bool
    conflict_check_status: Literal["CLEARED"]
    slot_key: str
    partner_id: str
    partner_name: str
    practice_area_id: str
    date_iso: str
    time_slot: str
    client_name: str
    client_email: str
    organization: str
    opposing_party: Optional[str] = None
    confidentiality: str
    booked_at_iso: str


# ---------------------------------------------------------------------------
# Corporate M&A Cap-Table Dilution, Post-Money SAFE & Exit Waterfall
# ---------------------------------------------------------------------------


class CapTableWaterfallRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    safe_investment_usd: float = Field(
        default=1_500_000,
        ge=100_000,
        le=20_000_000,
        description="Pre-Seed / Seed Post-Money SAFE principal invested (USD)",
    )
    safe_valuation_cap_usd: float = Field(
        default=10_000_000,
        ge=1_000_000,
        le=250_000_000,
        description="Post-Money SAFE Valuation Cap (USD)",
    )
    safe_discount_pct: float = Field(
        default=20.0,
        ge=0.0,
        le=50.0,
        description="SAFE conversion discount percentage (0–50%, standard 20%)",
    )
    series_a_investment_usd: float = Field(
        default=8_000_000,
        ge=500_000,
        le=200_000_000,
        description="Series A priced round new-money investment (USD)",
    )
    series_a_pre_money_usd: float = Field(
        default=32_000_000,
        ge=2_000_000,
        le=1_000_000_000,
        description="Series A Pre-Money Valuation (USD)",
    )
    esop_pool_refresh_pct: float = Field(
        default=12.0,
        ge=0.0,
        le=25.0,
        description="Post-Series A target unallocated Employee Option Pool % (standard 10–15%)",
    )
    liquidation_preference: Literal[
        "1x-non-participating",
        "1x-participating",
        "2x-non-participating",
    ] = "1x-non-participating"
    exit_valuation_usd: float = Field(
        default=50_000_000,
        ge=0.0,
        le=2_000_000_000,
        description="Simulated M&A / IPO Exit Valuation (USD)",
    )


class SafeConversionSummaryModel(BaseModel):
    mechanism: Literal["valuation-cap", "discount-rate"]
    cap_price_per_share_usd: float
    discount_price_per_share_usd: float
    conversion_price_per_share_usd: float
    series_a_price_per_share_usd: float
    implied_safe_discount_pct: float
    safe_shares_issued: int
    series_a_shares_issued: int
    esop_shares_issued: int
    founder_shares: int
    total_post_round_shares: int
    series_a_post_money_usd: int
    effective_pre_money_for_existing_usd: int
    safe_pre_series_a_ownership_pct: float


class CapTableStakeholderModel(BaseModel):
    id: Literal["founders", "safe-angels", "series-a", "esop-pool"]
    label: str
    share_class: str
    shares: int
    ownership_pct: float = Field(ge=0.0, le=100.0)
    invested_capital_usd: int = Field(ge=0)
    implied_post_money_value_usd: int = Field(ge=0)
    implied_post_money_value_vnd: int = Field(ge=0)
    price_per_share_usd: Optional[float] = None


class LiquidationInflectionsModel(BaseModel):
    total_preference_stack_usd: int = Field(ge=0)
    safe_conversion_inflection_usd: Optional[int] = None
    series_a_conversion_inflection_usd: Optional[int] = None
    safe_converted_at_exit: bool
    series_a_converted_at_exit: bool


class WaterfallPayoutModel(BaseModel):
    id: Literal["founders", "safe-angels", "series-a", "esop-pool"]
    label: str
    ownership_pct: float = Field(ge=0.0, le=100.0)
    liquidation_preference_usd: int = Field(ge=0)
    payout_usd: int = Field(ge=0)
    payout_vnd: int = Field(ge=0)
    effective_exit_share_pct: float = Field(ge=0.0, le=100.0)
    moic: Optional[float] = None
    regime: Literal[
        "common-pro-rata",
        "preference-underwater",
        "preference-held",
        "converted-to-common",
        "participating-double-dip",
    ]


class ClauseComparisonDeltaModel(BaseModel):
    founders_at_1x_non_participating_usd: int = Field(ge=0)
    founders_at_1x_participating_usd: int = Field(ge=0)
    founders_at_2x_non_participating_usd: int = Field(ge=0)
    series_a_at_1x_non_participating_usd: int = Field(ge=0)
    series_a_at_1x_participating_usd: int = Field(ge=0)
    founder_double_dip_delta_usd: int
    founder_double_dip_delta_vnd: int
    founder_active_vs_1x_non_part_delta_usd: int
    founder_active_vs_1x_non_part_delta_vnd: int
    investor_double_dip_gain_usd: int


class WaterfallCurvePointModel(BaseModel):
    exit_valuation_usd: int = Field(ge=0)
    founders_usd: int = Field(ge=0)
    founders_1x_non_participating_usd: int = Field(ge=0)
    founders_1x_participating_usd: int = Field(ge=0)
    safe_angels_usd: int = Field(ge=0)
    series_a_usd: int = Field(ge=0)
    esop_pool_usd: int = Field(ge=0)


class CapTableWaterfallResponse(BaseModel):
    liquidation_preference: Literal[
        "1x-non-participating",
        "1x-participating",
        "2x-non-participating",
    ]
    exit_valuation_usd: int = Field(ge=0)
    usd_vnd_rate: int
    conversion: SafeConversionSummaryModel
    cap_table: list[CapTableStakeholderModel]
    ownership_sum_pct: float
    inflections: LiquidationInflectionsModel
    payouts: list[WaterfallPayoutModel]
    total_payout_usd: int = Field(ge=0)
    total_payout_vnd: int = Field(ge=0)
    delta_comparison: ClauseComparisonDeltaModel
    curve_points: list[WaterfallCurvePointModel]
