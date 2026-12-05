from __future__ import annotations

import math
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

FiveVesselRegime = Literal["nvca_standard", "clean_1x_np", "toxic_2x_double_dip"]
FiveVesselId = Literal["senior_debt", "series_b", "series_a", "esop", "founders"]
FiveVesselStatus = Literal[
    "DEBT_SATISFIED",
    "DEBT_IMPAIRED",
    "PREFERENCE_HELD",
    "PARTICIPATING_UNCAPPED",
    "PARTICIPATING_CAPPED",
    "CONVERTED_COMMON",
    "COMMON_PRO_RATA",
    "UNDERWATER",
]


class FiveVesselWaterfallRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    exit_proceeds_usd: float = Field(default=65_000_000.0, ge=0.0, le=500_000_000.0)
    regime: FiveVesselRegime = "nvca_standard"
    senior_debt_usd: float = Field(default=4_500_000.0, ge=0.0, le=100_000_000.0)
    series_b_invested_usd: float = Field(default=16_000_000.0, ge=100_000.0, le=150_000_000.0)
    series_a_invested_usd: float = Field(default=8_500_000.0, ge=100_000.0, le=100_000_000.0)
    series_b_multiple_override: Optional[float] = Field(default=None, ge=1.0, le=3.0)
    series_a_multiple_override: Optional[float] = Field(default=None, ge=1.0, le=3.0)
    series_a_cap_multiple_override: Optional[float] = Field(default=None, ge=1.0, le=10.0)


class FiveVesselTrancheModel(BaseModel):
    id: FiveVesselId
    seniority_rank: int = Field(ge=1, le=5)
    label_en: str
    label_vi: str
    ownership_pct: float = Field(ge=0.0, le=100.0)
    invested_usd: float = Field(ge=0.0)
    liquidation_multiple: float = Field(ge=0.0)
    participating: bool
    participation_cap_multiple: Optional[float] = None
    payout_cents: int = Field(ge=0)
    payout_usd: float = Field(ge=0.0)
    share_of_exit_pct: float = Field(ge=0.0, le=100.0)
    fill_ratio: float = Field(ge=0.0, le=1.0)
    moic: Optional[float] = None
    status: FiveVesselStatus


class FiveVesselWaterfallResponse(BaseModel):
    exit_proceeds_cents: int = Field(ge=0)
    exit_proceeds_usd: float = Field(ge=0.0)
    total_payout_cents: int = Field(ge=0)
    total_payout_usd: float = Field(ge=0.0)
    conservation_error_usd: float = Field(ge=0.0)
    regime: FiveVesselRegime
    series_b_converted: bool
    series_a_converted: bool
    conflict_or_double_dip_alert: bool
    vessels: list[FiveVesselTrancheModel]


EQUITY_WEIGHTS = {
    "series_b": 0.22,
    "series_a": 0.18,
    "esop": 0.12,
    "founders": 0.48,
}

VESSEL_LABELS: dict[FiveVesselId, tuple[str, str]] = {
    "senior_debt": ("1. Senior Debt & Fees", "1. Nợ Ưu Tiên & Phí M&A"),
    "series_b": ("2. Series B Liquidation Pref", "2. Ưu Đãi Thanh Khoản Series B"),
    "series_a": ("3. Series A Participating", "3. Ưu Đãi Tham Gia Series A"),
    "esop": ("4. Employee ESOP Pool", "4. Quỹ Quyền Chọn ESOP"),
    "founders": ("5. Common Founders", "5. Cổ Phần Phổ Thông Sáng Lập"),
}


def _resolve_regime_terms(
    payload: FiveVesselWaterfallRequest,
) -> tuple[float, bool, float, bool, Optional[float]]:
    if payload.regime == "clean_1x_np":
        mult_b, part_b = 1.0, False
        mult_a, part_a, cap_a = 1.0, False, None
    elif payload.regime == "toxic_2x_double_dip":
        mult_b, part_b = 2.0, True
        mult_a, part_a, cap_a = 1.5, True, None
    else:
        mult_b, part_b = 1.0, False
        mult_a, part_a, cap_a = 1.0, True, 3.0

    if payload.series_b_multiple_override is not None:
        mult_b = float(payload.series_b_multiple_override)
    if payload.series_a_multiple_override is not None:
        mult_a = float(payload.series_a_multiple_override)
    if payload.series_a_cap_multiple_override is not None and part_a:
        cap_a = float(payload.series_a_cap_multiple_override)

    return mult_b, part_b, mult_a, part_a, cap_a


def _eval_equity_state(
    eq_cents: float,
    pref_b: float,
    part_b: bool,
    pref_a: float,
    part_a: bool,
    cap_a: Optional[float],
    conv_b: bool,
    conv_a: bool,
) -> tuple[float, float, float, float, bool]:
    w_b = EQUITY_WEIGHTS["series_b"]
    w_a = EQUITY_WEIGHTS["series_a"]
    w_e = EQUITY_WEIGHTS["esop"]
    w_f = EQUITY_WEIGHTS["founders"]

    if eq_cents <= 0.0:
        return 0.0, 0.0, 0.0, 0.0, False

    liq_b = 0.0 if conv_b else min(eq_cents, pref_b)
    rem1 = max(0.0, eq_cents - liq_b)

    liq_a = 0.0 if conv_a else min(rem1, pref_a)
    rem2 = max(0.0, rem1 - liq_a)

    b_in_pool = conv_b or part_b
    a_in_pool = conv_a or part_a

    pool_w = w_e + w_f + (w_b if b_in_pool else 0.0) + (w_a if a_in_pool else 0.0)
    raw_b = liq_b + (rem2 * (w_b / pool_w) if b_in_pool else 0.0)
    raw_a = liq_a + (rem2 * (w_a / pool_w) if a_in_pool else 0.0)
    raw_e = rem2 * (w_e / pool_w)
    raw_f = rem2 * (w_f / pool_w)

    a_hit_cap = False
    if (not conv_a) and part_a and (cap_a is not None) and raw_a > cap_a + 1e-6:
        a_hit_cap = True
        capped_a = min(rem1, max(liq_a, cap_a))
        rem_after_cap = max(0.0, rem1 - capped_a)
        pool_no_a = w_e + w_f + (w_b if b_in_pool else 0.0)
        raw_a = capped_a
        raw_b = liq_b + (rem_after_cap * (w_b / pool_no_a) if b_in_pool else 0.0)
        raw_e = rem_after_cap * (w_e / pool_no_a)
        raw_f = rem_after_cap * (w_f / pool_no_a)

    return raw_b, raw_a, raw_e, raw_f, a_hit_cap


def _largest_remainder_cents(raw_values: list[float], target_cents: int) -> list[int]:
    if target_cents <= 0:
        return [0 for _ in raw_values]
    clamped = [max(0.0, v) for v in raw_values]
    floors = [int(math.floor(v + 1e-9)) for v in clamped]
    diff = target_cents - sum(floors)
    if diff > 0:
        order = sorted(
            range(len(clamped)),
            key=lambda i: (round(clamped[i] - floors[i], 9), -i),
            reverse=True,
        )
        for idx in order[:diff]:
            floors[idx] += 1
    elif diff < 0:
        order = sorted(
            range(len(clamped)),
            key=lambda i: (floors[i] > 0, -round(clamped[i] - floors[i], 9), i),
            reverse=True,
        )
        for idx in order:
            if diff == 0:
                break
            take = min(floors[idx], -diff)
            floors[idx] -= take
            diff += take
    return floors


def compute_five_vessel_waterfall(
    payload: FiveVesselWaterfallRequest,
) -> FiveVesselWaterfallResponse:
    total_cents = int(round(max(0.0, float(payload.exit_proceeds_usd)) * 100.0))
    debt_cents_cap = int(round(max(0.0, float(payload.senior_debt_usd)) * 100.0))
    b_inv_cents = int(round(max(0.0, float(payload.series_b_invested_usd)) * 100.0))
    a_inv_cents = int(round(max(0.0, float(payload.series_a_invested_usd)) * 100.0))

    mult_b, part_b, mult_a, part_a, cap_mult_a = _resolve_regime_terms(payload)
    pref_b = mult_b * float(b_inv_cents)
    pref_a = mult_a * float(a_inv_cents)
    cap_a = (cap_mult_a * float(a_inv_cents)) if cap_mult_a is not None else None

    pay_debt_cents = min(total_cents, debt_cents_cap)
    eq_cents = float(total_cents - pay_debt_cents)

    def best_a_for(conv_b_flag: bool) -> bool:
        if eq_cents <= 0.0 or (part_a and cap_a is None):
            return False
        _, pay_a_hold, _, _, _ = _eval_equity_state(
            eq_cents, pref_b, part_b, pref_a, part_a, cap_a, conv_b_flag, False
        )
        _, pay_a_conv, _, _, _ = _eval_equity_state(
            eq_cents, pref_b, part_b, pref_a, part_a, cap_a, conv_b_flag, True
        )
        return pay_a_conv > pay_a_hold + 1e-3

    if eq_cents <= 0.0 or part_b:
        conv_b = False
        conv_a = best_a_for(False)
    else:
        conv_a_if_hold = best_a_for(False)
        pay_b_hold, _, _, _, _ = _eval_equity_state(
            eq_cents, pref_b, part_b, pref_a, part_a, cap_a, False, conv_a_if_hold
        )
        conv_a_if_conv = best_a_for(True)
        pay_b_conv, _, _, _, _ = _eval_equity_state(
            eq_cents, pref_b, part_b, pref_a, part_a, cap_a, True, conv_a_if_conv
        )
        if pay_b_conv > pay_b_hold + 1e-3:
            conv_b = True
            conv_a = conv_a_if_conv
        else:
            conv_b = False
            conv_a = conv_a_if_hold

    raw_b, raw_a, raw_e, raw_f, a_hit_cap = _eval_equity_state(
        eq_cents, pref_b, part_b, pref_a, part_a, cap_a, conv_b, conv_a
    )

    cents_alloc = _largest_remainder_cents(
        [float(pay_debt_cents), raw_b, raw_a, raw_e, raw_f],
        total_cents,
    )
    c_debt, c_b, c_a, c_e, c_f = cents_alloc

    if debt_cents_cap == 0 or c_debt >= debt_cents_cap:
        st_debt: FiveVesselStatus = "DEBT_SATISFIED" if c_debt > 0 or total_cents > 0 else "UNDERWATER"
    else:
        st_debt = "DEBT_IMPAIRED" if c_debt > 0 else "UNDERWATER"

    if c_b <= 0:
        st_b: FiveVesselStatus = "UNDERWATER"
    elif conv_b:
        st_b = "CONVERTED_COMMON"
    elif part_b and raw_f > 0.5:
        st_b = "PARTICIPATING_UNCAPPED"
    else:
        st_b = "PREFERENCE_HELD"

    if c_a <= 0:
        st_a: FiveVesselStatus = "UNDERWATER"
    elif conv_a:
        st_a = "CONVERTED_COMMON"
    elif part_a and a_hit_cap:
        st_a = "PARTICIPATING_CAPPED"
    elif part_a and raw_f > 0.5:
        st_a = "PARTICIPATING_UNCAPPED"
    else:
        st_a = "PREFERENCE_HELD"

    st_e: FiveVesselStatus = "COMMON_PRO_RATA" if c_e > 0 else "UNDERWATER"
    st_f: FiveVesselStatus = "COMMON_PRO_RATA" if c_f > 0 else "UNDERWATER"

    denom_cents = float(total_cents) if total_cents > 0 else 1.0

    def fill_norm(cents_val: int, ref_cents: float) -> float:
        if cents_val <= 0:
            return 0.0
        ratio = float(cents_val) / max(ref_cents, 100.0)
        return round(min(1.0, max(0.06, math.pow(min(ratio, 1.35) / 1.35, 0.72))), 4)

    vessels = [
        FiveVesselTrancheModel(
            id="senior_debt",
            seniority_rank=1,
            label_en=VESSEL_LABELS["senior_debt"][0],
            label_vi=VESSEL_LABELS["senior_debt"][1],
            ownership_pct=0.0,
            invested_usd=round(debt_cents_cap / 100.0, 2),
            liquidation_multiple=1.0,
            participating=False,
            participation_cap_multiple=None,
            payout_cents=c_debt,
            payout_usd=round(c_debt / 100.0, 2),
            share_of_exit_pct=round((c_debt / denom_cents) * 100.0, 2) if total_cents > 0 else 0.0,
            fill_ratio=round(min(1.0, c_debt / max(float(debt_cents_cap), 1.0)), 4) if c_debt > 0 else 0.0,
            moic=round(c_debt / float(debt_cents_cap), 2) if debt_cents_cap > 0 else None,
            status=st_debt,
        ),
        FiveVesselTrancheModel(
            id="series_b",
            seniority_rank=2,
            label_en=VESSEL_LABELS["series_b"][0],
            label_vi=VESSEL_LABELS["series_b"][1],
            ownership_pct=22.0,
            invested_usd=round(b_inv_cents / 100.0, 2),
            liquidation_multiple=mult_b,
            participating=part_b,
            participation_cap_multiple=None,
            payout_cents=c_b,
            payout_usd=round(c_b / 100.0, 2),
            share_of_exit_pct=round((c_b / denom_cents) * 100.0, 2) if total_cents > 0 else 0.0,
            fill_ratio=fill_norm(c_b, max(pref_b * 1.35, 2_800_000_000.0)),
            moic=round(c_b / float(b_inv_cents), 2) if b_inv_cents > 0 else None,
            status=st_b,
        ),
        FiveVesselTrancheModel(
            id="series_a",
            seniority_rank=3,
            label_en=VESSEL_LABELS["series_a"][0],
            label_vi=VESSEL_LABELS["series_a"][1],
            ownership_pct=18.0,
            invested_usd=round(a_inv_cents / 100.0, 2),
            liquidation_multiple=mult_a,
            participating=part_a,
            participation_cap_multiple=cap_mult_a,
            payout_cents=c_a,
            payout_usd=round(c_a / 100.0, 2),
            share_of_exit_pct=round((c_a / denom_cents) * 100.0, 2) if total_cents > 0 else 0.0,
            fill_ratio=fill_norm(c_a, max(cap_a or (pref_a * 2.4), 2_400_000_000.0)),
            moic=round(c_a / float(a_inv_cents), 2) if a_inv_cents > 0 else None,
            status=st_a,
        ),
        FiveVesselTrancheModel(
            id="esop",
            seniority_rank=4,
            label_en=VESSEL_LABELS["esop"][0],
            label_vi=VESSEL_LABELS["esop"][1],
            ownership_pct=12.0,
            invested_usd=0.0,
            liquidation_multiple=0.0,
            participating=True,
            participation_cap_multiple=None,
            payout_cents=c_e,
            payout_usd=round(c_e / 100.0, 2),
            share_of_exit_pct=round((c_e / denom_cents) * 100.0, 2) if total_cents > 0 else 0.0,
            fill_ratio=fill_norm(c_e, 1_500_000_000.0),
            moic=None,
            status=st_e,
        ),
        FiveVesselTrancheModel(
            id="founders",
            seniority_rank=5,
            label_en=VESSEL_LABELS["founders"][0],
            label_vi=VESSEL_LABELS["founders"][1],
            ownership_pct=48.0,
            invested_usd=0.0,
            liquidation_multiple=0.0,
            participating=True,
            participation_cap_multiple=None,
            payout_cents=c_f,
            payout_usd=round(c_f / 100.0, 2),
            share_of_exit_pct=round((c_f / denom_cents) * 100.0, 2) if total_cents > 0 else 0.0,
            fill_ratio=fill_norm(c_f, 5_600_000_000.0),
            moic=None,
            status=st_f,
        ),
    ]

    sum_cents = sum(v.payout_cents for v in vessels)
    exit_usd = round(total_cents / 100.0, 2)
    sum_usd = round(sum_cents / 100.0, 2)
    err_usd = round(abs(sum_usd - exit_usd), 2)

    return FiveVesselWaterfallResponse(
        exit_proceeds_cents=total_cents,
        exit_proceeds_usd=exit_usd,
        total_payout_cents=sum_cents,
        total_payout_usd=sum_usd,
        conservation_error_usd=err_usd,
        regime=payload.regime,
        series_b_converted=conv_b,
        series_a_converted=conv_a,
        conflict_or_double_dip_alert=(payload.regime == "toxic_2x_double_dip"),
        vessels=vessels,
    )
