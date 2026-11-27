from __future__ import annotations

from typing import Literal

from .models import (
    CapTableStakeholderModel,
    CapTableWaterfallRequest,
    CapTableWaterfallResponse,
    ClauseComparisonDeltaModel,
    LiquidationInflectionsModel,
    SafeConversionSummaryModel,
    WaterfallCurvePointModel,
    WaterfallPayoutModel,
)

INITIAL_FOUNDER_SHARES = 10_000_000
USD_VND_RATE = 25_400
CURVE_MIN_EXIT_USD = 5_000_000
CURVE_MAX_EXIT_USD = 150_000_000

LiquidationClause = Literal[
    "1x-non-participating",
    "1x-participating",
    "2x-non-participating",
]

PayoutRegime = Literal[
    "common-pro-rata",
    "preference-underwater",
    "preference-held",
    "converted-to-common",
    "participating-double-dip",
]

STAKEHOLDER_LABELS: dict[str, tuple[str, str]] = {
    "founders": ("Founders", "Common Stock"),
    "safe-angels": ("SAFE Angels", "Series A-1 Shadow Preferred"),
    "series-a": ("Series A Investors", "Series A Preferred Stock"),
    "esop-pool": ("ESOP Pool", "Unallocated Option Pool"),
}


def _round2(value: float) -> float:
    return round(value, 2)


def _round4(value: float) -> float:
    return round(value, 4)


def _balance_rounded_totals(
    raw_values: list[float], target_total: int
) -> list[int]:
    rounded = [int(round(v)) for v in raw_values]
    diff = int(round(target_total)) - sum(rounded)
    if diff != 0:
        max_idx = max(range(len(raw_values)), key=lambda i: raw_values[i])
        rounded[max_idx] += diff
    return rounded


def _balance_ownership_percentages(
    fractions: dict[str, float],
) -> dict[str, float]:
    keys = ["founders", "safe-angels", "series-a", "esop-pool"]
    pcts = {k: _round2(fractions[k] * 100.0) for k in keys}
    delta = _round2(100.0 - sum(pcts.values()))
    if delta != 0.0:
        pcts["founders"] = _round2(pcts["founders"] + delta)
    return pcts


def _evaluate_waterfall_at_exit(
    exit_valuation_usd: float,
    safe_investment_usd: float,
    series_a_investment_usd: float,
    fractions: dict[str, float],
    clause: LiquidationClause,
) -> dict[str, object]:
    exit_val = max(0.0, float(exit_valuation_usd))
    multiple = 2.0 if clause == "2x-non-participating" else 1.0
    is_participating = clause == "1x-participating"

    safe_pref = multiple * safe_investment_usd
    series_a_pref = multiple * series_a_investment_usd
    total_pref = safe_pref + series_a_pref

    p_f = fractions["founders"]
    p_s = fractions["safe-angels"]
    p_a = fractions["series-a"]
    p_e = fractions["esop-pool"]
    p_common = p_f + p_e

    if is_participating:
        if exit_val <= total_pref:
            safe_share = safe_pref / total_pref if total_pref > 0 else 0.0
            series_a_share = series_a_pref / total_pref if total_pref > 0 else 0.0
            return {
                "founders": 0.0,
                "esop-pool": 0.0,
                "safe-angels": exit_val * safe_share,
                "series-a": exit_val * series_a_share,
                "regimes": {
                    "founders": "preference-underwater",
                    "esop-pool": "preference-underwater",
                    "safe-angels": "preference-underwater",
                    "series-a": "preference-underwater",
                },
                "safe_converted": False,
                "series_a_converted": False,
                "total_pref": total_pref,
                "safe_pref": safe_pref,
                "series_a_pref": series_a_pref,
                "safe_inflection": None,
                "series_a_inflection": None,
            }

        residual = exit_val - total_pref
        return {
            "founders": p_f * residual,
            "esop-pool": p_e * residual,
            "safe-angels": safe_pref + p_s * residual,
            "series-a": series_a_pref + p_a * residual,
            "regimes": {
                "founders": "common-pro-rata",
                "esop-pool": "common-pro-rata",
                "safe-angels": "participating-double-dip",
                "series-a": "participating-double-dip",
            },
            "safe_converted": False,
            "series_a_converted": False,
            "total_pref": total_pref,
            "safe_pref": safe_pref,
            "series_a_pref": series_a_pref,
            "safe_inflection": None,
            "series_a_inflection": None,
        }

    # Non-Participating Preferred (1x or 2x): Exact rational conversion equilibrium
    theta_s = safe_pref / p_s
    theta_a = series_a_pref / p_a

    if theta_s <= theta_a:
        safe_inflection = series_a_pref + theta_s * (1.0 - p_a)
        series_a_inflection = theta_a

        if exit_val <= total_pref:
            safe_share = safe_pref / total_pref if total_pref > 0 else 0.0
            series_a_share = series_a_pref / total_pref if total_pref > 0 else 0.0
            return {
                "founders": 0.0,
                "esop-pool": 0.0,
                "safe-angels": exit_val * safe_share,
                "series-a": exit_val * series_a_share,
                "regimes": {
                    "founders": "preference-underwater",
                    "esop-pool": "preference-underwater",
                    "safe-angels": "preference-underwater",
                    "series-a": "preference-underwater",
                },
                "safe_converted": False,
                "series_a_converted": False,
                "total_pref": total_pref,
                "safe_pref": safe_pref,
                "series_a_pref": series_a_pref,
                "safe_inflection": safe_inflection,
                "series_a_inflection": series_a_inflection,
            }

        if exit_val <= safe_inflection:
            residual = exit_val - total_pref
            return {
                "founders": residual * (p_f / p_common),
                "esop-pool": residual * (p_e / p_common),
                "safe-angels": safe_pref,
                "series-a": series_a_pref,
                "regimes": {
                    "founders": "common-pro-rata",
                    "esop-pool": "common-pro-rata",
                    "safe-angels": "preference-held",
                    "series-a": "preference-held",
                },
                "safe_converted": False,
                "series_a_converted": False,
                "total_pref": total_pref,
                "safe_pref": safe_pref,
                "series_a_pref": series_a_pref,
                "safe_inflection": safe_inflection,
                "series_a_inflection": series_a_inflection,
            }

        if exit_val < series_a_inflection:
            residual = exit_val - series_a_pref
            non_a = 1.0 - p_a
            return {
                "founders": residual * (p_f / non_a),
                "esop-pool": residual * (p_e / non_a),
                "safe-angels": residual * (p_s / non_a),
                "series-a": series_a_pref,
                "regimes": {
                    "founders": "common-pro-rata",
                    "esop-pool": "common-pro-rata",
                    "safe-angels": "converted-to-common",
                    "series-a": "preference-held",
                },
                "safe_converted": True,
                "series_a_converted": False,
                "total_pref": total_pref,
                "safe_pref": safe_pref,
                "series_a_pref": series_a_pref,
                "safe_inflection": safe_inflection,
                "series_a_inflection": series_a_inflection,
            }

        return {
            "founders": exit_val * p_f,
            "esop-pool": exit_val * p_e,
            "safe-angels": exit_val * p_s,
            "series-a": exit_val * p_a,
            "regimes": {
                "founders": "common-pro-rata",
                "esop-pool": "common-pro-rata",
                "safe-angels": "converted-to-common",
                "series-a": "converted-to-common",
            },
            "safe_converted": True,
            "series_a_converted": True,
            "total_pref": total_pref,
            "safe_pref": safe_pref,
            "series_a_pref": series_a_pref,
            "safe_inflection": safe_inflection,
            "series_a_inflection": series_a_inflection,
        }

    # Symmetric branch (defensive completeness when theta_s > theta_a)
    series_a_inflection = safe_pref + theta_a * (1.0 - p_s)
    safe_inflection = theta_s

    if exit_val <= total_pref:
        return {
            "founders": 0.0,
            "esop-pool": 0.0,
            "safe-angels": exit_val * (safe_pref / total_pref),
            "series-a": exit_val * (series_a_pref / total_pref),
            "regimes": {
                "founders": "preference-underwater",
                "esop-pool": "preference-underwater",
                "safe-angels": "preference-underwater",
                "series-a": "preference-underwater",
            },
            "safe_converted": False,
            "series_a_converted": False,
            "total_pref": total_pref,
            "safe_pref": safe_pref,
            "series_a_pref": series_a_pref,
            "safe_inflection": safe_inflection,
            "series_a_inflection": series_a_inflection,
        }

    if exit_val <= series_a_inflection:
        residual = exit_val - total_pref
        return {
            "founders": residual * (p_f / p_common),
            "esop-pool": residual * (p_e / p_common),
            "safe-angels": safe_pref,
            "series-a": series_a_pref,
            "regimes": {
                "founders": "common-pro-rata",
                "esop-pool": "common-pro-rata",
                "safe-angels": "preference-held",
                "series-a": "preference-held",
            },
            "safe_converted": False,
            "series_a_converted": False,
            "total_pref": total_pref,
            "safe_pref": safe_pref,
            "series_a_pref": series_a_pref,
            "safe_inflection": safe_inflection,
            "series_a_inflection": series_a_inflection,
        }

    if exit_val < safe_inflection:
        residual = exit_val - safe_pref
        non_s = 1.0 - p_s
        return {
            "founders": residual * (p_f / non_s),
            "esop-pool": residual * (p_e / non_s),
            "safe-angels": safe_pref,
            "series-a": residual * (p_a / non_s),
            "regimes": {
                "founders": "common-pro-rata",
                "esop-pool": "common-pro-rata",
                "safe-angels": "preference-held",
                "series-a": "converted-to-common",
            },
            "safe_converted": False,
            "series_a_converted": True,
            "total_pref": total_pref,
            "safe_pref": safe_pref,
            "series_a_pref": series_a_pref,
            "safe_inflection": safe_inflection,
            "series_a_inflection": series_a_inflection,
        }

    return {
        "founders": exit_val * p_f,
        "esop-pool": exit_val * p_e,
        "safe-angels": exit_val * p_s,
        "series-a": exit_val * p_a,
        "regimes": {
            "founders": "common-pro-rata",
            "esop-pool": "common-pro-rata",
            "safe-angels": "converted-to-common",
            "series-a": "converted-to-common",
        },
        "safe_converted": True,
        "series_a_converted": True,
        "total_pref": total_pref,
        "safe_pref": safe_pref,
        "series_a_pref": series_a_pref,
        "safe_inflection": safe_inflection,
        "series_a_inflection": series_a_inflection,
    }


def compute_cap_table_waterfall(
    payload: CapTableWaterfallRequest,
) -> CapTableWaterfallResponse:
    """Deterministic YC Post-Money SAFE + NVCA Series A Cap-Table Dilution
    & Liquidation Preference Exit Waterfall calculator (strict parity with TS engine).
    """
    safe_inv = float(payload.safe_investment_usd)
    safe_cap = float(payload.safe_valuation_cap_usd)
    safe_disc_pct = float(payload.safe_discount_pct)
    series_a_inv = float(payload.series_a_investment_usd)
    series_a_pre = float(payload.series_a_pre_money_usd)
    esop_pct = float(payload.esop_pool_refresh_pct)
    clause = payload.liquidation_preference
    exit_val = float(payload.exit_valuation_usd)

    series_a_post = series_a_pre + series_a_inv
    p_series_a = series_a_inv / series_a_post
    p_esop = esop_pct / 100.0
    existing_pool_share = 1.0 - p_series_a - p_esop

    if existing_pool_share <= 0.01:
        raise ValueError(
            "Series A ownership plus ESOP pool refresh cannot exceed 99% of post-money equity."
        )

    eff_pre_for_existing = series_a_post * existing_pool_share
    discount_factor = 1.0 - (safe_disc_pct / 100.0)
    cap_threshold = discount_factor * eff_pre_for_existing

    if safe_cap <= cap_threshold + 1e-9:
        mechanism: Literal["valuation-cap", "discount-rate"] = "valuation-cap"
        safe_pre_round_frac = safe_inv / safe_cap
        if safe_pre_round_frac >= 0.99:
            raise ValueError(
                "SAFE investment exceeds or saturates the SAFE Post-Money Valuation Cap."
            )
        p_safe = safe_pre_round_frac * existing_pool_share
        p_founders = (1.0 - safe_pre_round_frac) * existing_pool_share
    else:
        mechanism = "discount-rate"
        p_safe = safe_inv / (discount_factor * series_a_post)
        p_founders = existing_pool_share - p_safe

    if p_founders <= 0.005:
        raise ValueError(
            "Combined SAFE, Series A, and ESOP dilution leaves insufficient Founder common equity."
        )

    fractions = {
        "founders": p_founders,
        "safe-angels": p_safe,
        "series-a": p_series_a,
        "esop-pool": p_esop,
    }

    founder_shares = INITIAL_FOUNDER_SHARES
    total_shares_exact = founder_shares / p_founders
    safe_shares_exact = p_safe * total_shares_exact
    series_a_shares_exact = p_series_a * total_shares_exact
    esop_shares_exact = p_esop * total_shares_exact

    series_a_price = series_a_post / total_shares_exact
    cap_price = safe_cap / (founder_shares + safe_shares_exact)
    discount_price = discount_factor * series_a_price
    conversion_price = min(cap_price, discount_price)

    implied_safe_disc_pct = max(0.0, (1.0 - conversion_price / series_a_price) * 100.0)
    safe_pre_series_a_pct = (safe_shares_exact / (founder_shares + safe_shares_exact)) * 100.0

    conversion = SafeConversionSummaryModel(
        mechanism=mechanism,
        cap_price_per_share_usd=_round4(cap_price),
        discount_price_per_share_usd=_round4(discount_price),
        conversion_price_per_share_usd=_round4(conversion_price),
        series_a_price_per_share_usd=_round4(series_a_price),
        implied_safe_discount_pct=_round2(implied_safe_disc_pct),
        safe_shares_issued=int(round(safe_shares_exact)),
        series_a_shares_issued=int(round(series_a_shares_exact)),
        esop_shares_issued=int(round(esop_shares_exact)),
        founder_shares=founder_shares,
        total_post_round_shares=int(round(total_shares_exact)),
        series_a_post_money_usd=int(round(series_a_post)),
        effective_pre_money_for_existing_usd=int(round(eff_pre_for_existing)),
        safe_pre_series_a_ownership_pct=_round2(safe_pre_series_a_pct),
    )

    pct_map = _balance_ownership_percentages(fractions)
    implied_vals = _balance_rounded_totals(
        [
            p_founders * series_a_post,
            p_safe * series_a_post,
            p_series_a * series_a_post,
            p_esop * series_a_post,
        ],
        int(round(series_a_post)),
    )

    cap_table = [
        CapTableStakeholderModel(
            id="founders",
            label=STAKEHOLDER_LABELS["founders"][0],
            share_class=STAKEHOLDER_LABELS["founders"][1],
            shares=founder_shares,
            ownership_pct=pct_map["founders"],
            invested_capital_usd=0,
            implied_post_money_value_usd=implied_vals[0],
            implied_post_money_value_vnd=implied_vals[0] * USD_VND_RATE,
            price_per_share_usd=None,
        ),
        CapTableStakeholderModel(
            id="safe-angels",
            label=STAKEHOLDER_LABELS["safe-angels"][0],
            share_class=STAKEHOLDER_LABELS["safe-angels"][1],
            shares=conversion.safe_shares_issued,
            ownership_pct=pct_map["safe-angels"],
            invested_capital_usd=int(round(safe_inv)),
            implied_post_money_value_usd=implied_vals[1],
            implied_post_money_value_vnd=implied_vals[1] * USD_VND_RATE,
            price_per_share_usd=conversion.conversion_price_per_share_usd,
        ),
        CapTableStakeholderModel(
            id="series-a",
            label=STAKEHOLDER_LABELS["series-a"][0],
            share_class=STAKEHOLDER_LABELS["series-a"][1],
            shares=conversion.series_a_shares_issued,
            ownership_pct=pct_map["series-a"],
            invested_capital_usd=int(round(series_a_inv)),
            implied_post_money_value_usd=implied_vals[2],
            implied_post_money_value_vnd=implied_vals[2] * USD_VND_RATE,
            price_per_share_usd=conversion.series_a_price_per_share_usd,
        ),
        CapTableStakeholderModel(
            id="esop-pool",
            label=STAKEHOLDER_LABELS["esop-pool"][0],
            share_class=STAKEHOLDER_LABELS["esop-pool"][1],
            shares=conversion.esop_shares_issued,
            ownership_pct=pct_map["esop-pool"],
            invested_capital_usd=0,
            implied_post_money_value_usd=implied_vals[3],
            implied_post_money_value_vnd=implied_vals[3] * USD_VND_RATE,
            price_per_share_usd=None,
        ),
    ]

    ownership_sum_pct = _round2(sum(r.ownership_pct for r in cap_table))

    active_wf = _evaluate_waterfall_at_exit(exit_val, safe_inv, series_a_inv, fractions, clause)
    wf_1x_np = _evaluate_waterfall_at_exit(
        exit_val, safe_inv, series_a_inv, fractions, "1x-non-participating"
    )
    wf_1x_part = _evaluate_waterfall_at_exit(
        exit_val, safe_inv, series_a_inv, fractions, "1x-participating"
    )
    wf_2x_np = _evaluate_waterfall_at_exit(
        exit_val, safe_inv, series_a_inv, fractions, "2x-non-participating"
    )

    balanced_payouts = _balance_rounded_totals(
        [
            float(active_wf["founders"]),
            float(active_wf["safe-angels"]),
            float(active_wf["series-a"]),
            float(active_wf["esop-pool"]),
        ],
        int(round(exit_val)),
    )

    denom = exit_val if exit_val > 0 else 1.0
    regimes = active_wf["regimes"]
    assert isinstance(regimes, dict)

    payouts = [
        WaterfallPayoutModel(
            id="founders",
            label=STAKEHOLDER_LABELS["founders"][0],
            ownership_pct=pct_map["founders"],
            liquidation_preference_usd=0,
            payout_usd=balanced_payouts[0],
            payout_vnd=balanced_payouts[0] * USD_VND_RATE,
            effective_exit_share_pct=_round2((balanced_payouts[0] / denom) * 100.0),
            moic=None,
            regime=regimes["founders"],
        ),
        WaterfallPayoutModel(
            id="safe-angels",
            label=STAKEHOLDER_LABELS["safe-angels"][0],
            ownership_pct=pct_map["safe-angels"],
            liquidation_preference_usd=int(round(float(active_wf["safe_pref"]))),
            payout_usd=balanced_payouts[1],
            payout_vnd=balanced_payouts[1] * USD_VND_RATE,
            effective_exit_share_pct=_round2((balanced_payouts[1] / denom) * 100.0),
            moic=_round2(balanced_payouts[1] / safe_inv),
            regime=regimes["safe-angels"],
        ),
        WaterfallPayoutModel(
            id="series-a",
            label=STAKEHOLDER_LABELS["series-a"][0],
            ownership_pct=pct_map["series-a"],
            liquidation_preference_usd=int(round(float(active_wf["series_a_pref"]))),
            payout_usd=balanced_payouts[2],
            payout_vnd=balanced_payouts[2] * USD_VND_RATE,
            effective_exit_share_pct=_round2((balanced_payouts[2] / denom) * 100.0),
            moic=_round2(balanced_payouts[2] / series_a_inv),
            regime=regimes["series-a"],
        ),
        WaterfallPayoutModel(
            id="esop-pool",
            label=STAKEHOLDER_LABELS["esop-pool"][0],
            ownership_pct=pct_map["esop-pool"],
            liquidation_preference_usd=0,
            payout_usd=balanced_payouts[3],
            payout_vnd=balanced_payouts[3] * USD_VND_RATE,
            effective_exit_share_pct=_round2((balanced_payouts[3] / denom) * 100.0),
            moic=None,
            regime=regimes["esop-pool"],
        ),
    ]

    safe_inf = active_wf["safe_inflection"]
    series_a_inf = active_wf["series_a_inflection"]

    inflections = LiquidationInflectionsModel(
        total_preference_stack_usd=int(round(float(active_wf["total_pref"]))),
        safe_conversion_inflection_usd=int(round(float(safe_inf))) if safe_inf is not None else None,
        series_a_conversion_inflection_usd=(
            int(round(float(series_a_inf))) if series_a_inf is not None else None
        ),
        safe_converted_at_exit=bool(active_wf["safe_converted"]),
        series_a_converted_at_exit=bool(active_wf["series_a_converted"]),
    )

    founders_1x_np = int(round(float(wf_1x_np["founders"])))
    founders_1x_part = int(round(float(wf_1x_part["founders"])))
    founders_2x_np = int(round(float(wf_2x_np["founders"])))
    series_a_1x_np = int(round(float(wf_1x_np["series-a"])))
    series_a_1x_part = int(round(float(wf_1x_part["series-a"])))

    founder_double_dip_delta = founders_1x_part - founders_1x_np
    founder_active_delta = balanced_payouts[0] - founders_1x_np
    investor_double_dip_gain = int(
        round(float(wf_1x_part["series-a"]) + float(wf_1x_part["safe-angels"]))
    ) - int(round(float(wf_1x_np["series-a"]) + float(wf_1x_np["safe-angels"])))

    delta_comparison = ClauseComparisonDeltaModel(
        founders_at_1x_non_participating_usd=founders_1x_np,
        founders_at_1x_participating_usd=founders_1x_part,
        founders_at_2x_non_participating_usd=founders_2x_np,
        series_a_at_1x_non_participating_usd=series_a_1x_np,
        series_a_at_1x_participating_usd=series_a_1x_part,
        founder_double_dip_delta_usd=founder_double_dip_delta,
        founder_double_dip_delta_vnd=founder_double_dip_delta * USD_VND_RATE,
        founder_active_vs_1x_non_part_delta_usd=founder_active_delta,
        founder_active_vs_1x_non_part_delta_vnd=founder_active_delta * USD_VND_RATE,
        investor_double_dip_gain_usd=investor_double_dip_gain,
    )

    # Generate multi-stakeholder waterfall curve ($5M -> $150M) with exact inflection knots
    sample_exits: set[int] = set(range(CURVE_MIN_EXIT_USD, CURVE_MAX_EXIT_USD + 1, 5_000_000))
    candidate_knots: list[float | None] = [
        inflections.total_preference_stack_usd,
        inflections.safe_conversion_inflection_usd,
        inflections.series_a_conversion_inflection_usd,
        safe_inv + series_a_inv,
        series_a_inv / p_series_a,
        exit_val,
    ]
    for knot in candidate_knots:
        if knot is not None and CURVE_MIN_EXIT_USD <= knot <= CURVE_MAX_EXIT_USD:
            sample_exits.add(int(round(knot)))

    curve_points: list[WaterfallCurvePointModel] = []
    for sample_exit in sorted(sample_exits):
        pt_active = _evaluate_waterfall_at_exit(
            sample_exit, safe_inv, series_a_inv, fractions, clause
        )
        pt_1x_np = _evaluate_waterfall_at_exit(
            sample_exit, safe_inv, series_a_inv, fractions, "1x-non-participating"
        )
        pt_1x_part = _evaluate_waterfall_at_exit(
            sample_exit, safe_inv, series_a_inv, fractions, "1x-participating"
        )
        curve_points.append(
            WaterfallCurvePointModel(
                exit_valuation_usd=sample_exit,
                founders_usd=int(round(float(pt_active["founders"]))),
                founders_1x_non_participating_usd=int(round(float(pt_1x_np["founders"]))),
                founders_1x_participating_usd=int(round(float(pt_1x_part["founders"]))),
                safe_angels_usd=int(round(float(pt_active["safe-angels"]))),
                series_a_usd=int(round(float(pt_active["series-a"]))),
                esop_pool_usd=int(round(float(pt_active["esop-pool"]))),
            )
        )

    total_payout_usd = sum(balanced_payouts)

    return CapTableWaterfallResponse(
        liquidation_preference=clause,
        exit_valuation_usd=int(round(exit_val)),
        usd_vnd_rate=USD_VND_RATE,
        conversion=conversion,
        cap_table=cap_table,
        ownership_sum_pct=ownership_sum_pct,
        inflections=inflections,
        payouts=payouts,
        total_payout_usd=total_payout_usd,
        total_payout_vnd=total_payout_usd * USD_VND_RATE,
        delta_comparison=delta_comparison,
        curve_points=curve_points,
    )
