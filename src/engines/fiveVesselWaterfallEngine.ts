export type FiveVesselRegime = 'nvca_standard' | 'clean_1x_np' | 'toxic_2x_double_dip';
export type FiveVesselId = 'senior_debt' | 'series_b' | 'series_a' | 'esop' | 'founders';
export type FiveVesselStatus =
  | 'DEBT_SATISFIED'
  | 'DEBT_IMPAIRED'
  | 'PREFERENCE_HELD'
  | 'PARTICIPATING_UNCAPPED'
  | 'PARTICIPATING_CAPPED'
  | 'CONVERTED_COMMON'
  | 'COMMON_PRO_RATA'
  | 'UNDERWATER';

export interface FiveVesselWaterfallInput {
  exit_proceeds_usd?: number;
  regime?: FiveVesselRegime;
  senior_debt_usd?: number;
  series_b_invested_usd?: number;
  series_a_invested_usd?: number;
  series_b_multiple_override?: number | null;
  series_a_multiple_override?: number | null;
  series_a_cap_multiple_override?: number | null;
}

export interface FiveVesselTranche {
  id: FiveVesselId;
  seniority_rank: number;
  label_en: string;
  label_vi: string;
  ownership_pct: number;
  invested_usd: number;
  liquidation_multiple: number;
  participating: boolean;
  participation_cap_multiple: number | null;
  payout_cents: number;
  payout_usd: number;
  share_of_exit_pct: number;
  fill_ratio: number;
  moic: number | null;
  status: FiveVesselStatus;
}

export interface FiveVesselWaterfallResult {
  exit_proceeds_cents: number;
  exit_proceeds_usd: number;
  total_payout_cents: number;
  total_payout_usd: number;
  conservation_error_usd: number;
  regime: FiveVesselRegime;
  series_b_converted: boolean;
  series_a_converted: boolean;
  conflict_or_double_dip_alert: boolean;
  vessels: FiveVesselTranche[];
}

const EQUITY_WEIGHTS = {
  series_b: 0.22,
  series_a: 0.18,
  esop: 0.12,
  founders: 0.48,
} as const;

export const FIVE_VESSEL_LABELS: Record<FiveVesselId, { en: string; vi: string; shortEn: string; shortVi: string }> = {
  senior_debt: {
    en: '1. Senior Debt & Fees',
    vi: '1. Nợ Ưu Tiên & Phí M&A',
    shortEn: '1. Debt',
    shortVi: '1. Nợ Ưu Tiên',
  },
  series_b: {
    en: '2. Series B Liquidation Pref',
    vi: '2. Ưu Đãi Thanh Khoản Series B',
    shortEn: '2. Series B',
    shortVi: '2. Series B',
  },
  series_a: {
    en: '3. Series A Participating',
    vi: '3. Ưu Đãi Tham Gia Series A',
    shortEn: '3. Series A',
    shortVi: '3. Series A',
  },
  esop: {
    en: '4. Employee ESOP Pool',
    vi: '4. Quỹ Quyền Chọn ESOP',
    shortEn: '4. ESOP',
    shortVi: '4. ESOP',
  },
  founders: {
    en: '5. Common Founders',
    vi: '5. Cổ Phần Phổ Thông Sáng Lập',
    shortEn: '5. Founders',
    shortVi: '5. Sáng Lập',
  },
};

function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

function round4(v: number): number {
  return Math.round((v + Number.EPSILON) * 10000) / 10000;
}

function resolveRegimeTerms(input: FiveVesselWaterfallInput): {
  multB: number;
  partB: boolean;
  multA: number;
  partA: boolean;
  capMultA: number | null;
} {
  const regime = input.regime ?? 'nvca_standard';
  let multB = 1.0;
  let partB = false;
  let multA = 1.0;
  let partA = true;
  let capMultA: number | null = 3.0;

  if (regime === 'clean_1x_np') {
    multB = 1.0;
    partB = false;
    multA = 1.0;
    partA = false;
    capMultA = null;
  } else if (regime === 'toxic_2x_double_dip') {
    multB = 2.0;
    partB = true;
    multA = 1.5;
    partA = true;
    capMultA = null;
  }

  if (typeof input.series_b_multiple_override === 'number' && Number.isFinite(input.series_b_multiple_override)) {
    multB = input.series_b_multiple_override;
  }
  if (typeof input.series_a_multiple_override === 'number' && Number.isFinite(input.series_a_multiple_override)) {
    multA = input.series_a_multiple_override;
  }
  if (
    typeof input.series_a_cap_multiple_override === 'number' &&
    Number.isFinite(input.series_a_cap_multiple_override) &&
    partA
  ) {
    capMultA = input.series_a_cap_multiple_override;
  }

  return { multB, partB, multA, partA, capMultA };
}

function evalEquityState(
  eqCents: number,
  prefB: number,
  partB: boolean,
  prefA: number,
  partA: boolean,
  capA: number | null,
  convB: boolean,
  convA: boolean,
): { rawB: number; rawA: number; rawE: number; rawF: number; aHitCap: boolean } {
  const wB = EQUITY_WEIGHTS.series_b;
  const wA = EQUITY_WEIGHTS.series_a;
  const wE = EQUITY_WEIGHTS.esop;
  const wF = EQUITY_WEIGHTS.founders;

  if (eqCents <= 0) {
    return { rawB: 0, rawA: 0, rawE: 0, rawF: 0, aHitCap: false };
  }

  const liqB = convB ? 0 : Math.min(eqCents, prefB);
  const rem1 = Math.max(0, eqCents - liqB);

  const liqA = convA ? 0 : Math.min(rem1, prefA);
  const rem2 = Math.max(0, rem1 - liqA);

  const bInPool = convB || partB;
  const aInPool = convA || partA;

  const poolW = wE + wF + (bInPool ? wB : 0) + (aInPool ? wA : 0);
  let rawB = liqB + (bInPool ? rem2 * (wB / poolW) : 0);
  let rawA = liqA + (aInPool ? rem2 * (wA / poolW) : 0);
  let rawE = rem2 * (wE / poolW);
  let rawF = rem2 * (wF / poolW);

  let aHitCap = false;
  if (!convA && partA && capA !== null && rawA > capA + 1e-6) {
    aHitCap = true;
    const cappedA = Math.min(rem1, Math.max(liqA, capA));
    const remAfterCap = Math.max(0, rem1 - cappedA);
    const poolNoA = wE + wF + (bInPool ? wB : 0);
    rawA = cappedA;
    rawB = liqB + (bInPool ? remAfterCap * (wB / poolNoA) : 0);
    rawE = remAfterCap * (wE / poolNoA);
    rawF = remAfterCap * (wF / poolNoA);
  }

  return { rawB, rawA, rawE, rawF, aHitCap };
}

function largestRemainderCents(rawValues: readonly number[], targetCents: number): number[] {
  if (targetCents <= 0) {
    return rawValues.map(() => 0);
  }
  const clamped = rawValues.map((v) => Math.max(0, v));
  const floors = clamped.map((v) => Math.floor(v + 1e-9));
  let diff = targetCents - floors.reduce((a, b) => a + b, 0);

  if (diff > 0) {
    const order = clamped
      .map((v, i) => ({ i, rem: Math.round((v - floors[i]) * 1e9) / 1e9 }))
      .sort((a, b) => (b.rem !== a.rem ? b.rem - a.rem : a.i - b.i));
    for (let k = 0; k < diff && k < order.length; k += 1) {
      floors[order[k].i] += 1;
    }
  } else if (diff < 0) {
    const order = clamped
      .map((v, i) => ({ i, pos: floors[i] > 0 ? 1 : 0, rem: Math.round((v - floors[i]) * 1e9) / 1e9 }))
      .sort((a, b) => {
        if (b.pos !== a.pos) return b.pos - a.pos;
        if (a.rem !== b.rem) return a.rem - b.rem;
        return b.i - a.i;
      });
    for (const item of order) {
      if (diff === 0) break;
      const take = Math.min(floors[item.i], -diff);
      floors[item.i] -= take;
      diff += take;
    }
  }

  return floors;
}

export function solveFiveVesselWaterfall(input: FiveVesselWaterfallInput = {}): FiveVesselWaterfallResult {
  const regime: FiveVesselRegime = input.regime ?? 'nvca_standard';
  const rawExit = typeof input.exit_proceeds_usd === 'number' && Number.isFinite(input.exit_proceeds_usd)
    ? Math.min(500_000_000, Math.max(0, input.exit_proceeds_usd))
    : 65_000_000;
  const rawDebt = typeof input.senior_debt_usd === 'number' && Number.isFinite(input.senior_debt_usd)
    ? Math.max(0, input.senior_debt_usd)
    : 4_500_000;
  const rawBInv = typeof input.series_b_invested_usd === 'number' && Number.isFinite(input.series_b_invested_usd)
    ? Math.max(0, input.series_b_invested_usd)
    : 16_000_000;
  const rawAInv = typeof input.series_a_invested_usd === 'number' && Number.isFinite(input.series_a_invested_usd)
    ? Math.max(0, input.series_a_invested_usd)
    : 8_500_000;

  const totalCents = Math.round(rawExit * 100);
  const debtCentsCap = Math.round(rawDebt * 100);
  const bInvCents = Math.round(rawBInv * 100);
  const aInvCents = Math.round(rawAInv * 100);

  const { multB, partB, multA, partA, capMultA } = resolveRegimeTerms(input);
  const prefB = multB * bInvCents;
  const prefA = multA * aInvCents;
  const capA = capMultA !== null ? capMultA * aInvCents : null;

  const payDebtCents = Math.min(totalCents, debtCentsCap);
  const eqCents = totalCents - payDebtCents;

  const bestAFor = (convBFlag: boolean): boolean => {
    if (eqCents <= 0 || (partA && capA === null)) return false;
    const hold = evalEquityState(eqCents, prefB, partB, prefA, partA, capA, convBFlag, false);
    const conv = evalEquityState(eqCents, prefB, partB, prefA, partA, capA, convBFlag, true);
    return conv.rawA > hold.rawA + 1e-3;
  };

  let convB = false;
  let convA = false;
  if (eqCents <= 0 || partB) {
    convB = false;
    convA = bestAFor(false);
  } else {
    const convAIfHold = bestAFor(false);
    const holdB = evalEquityState(eqCents, prefB, partB, prefA, partA, capA, false, convAIfHold);
    const convAIfConv = bestAFor(true);
    const convBState = evalEquityState(eqCents, prefB, partB, prefA, partA, capA, true, convAIfConv);
    if (convBState.rawB > holdB.rawB + 1e-3) {
      convB = true;
      convA = convAIfConv;
    } else {
      convB = false;
      convA = convAIfHold;
    }
  }

  const { rawB, rawA, rawE, rawF, aHitCap } = evalEquityState(
    eqCents,
    prefB,
    partB,
    prefA,
    partA,
    capA,
    convB,
    convA,
  );

  const [cDebt, cB, cA, cE, cF] = largestRemainderCents(
    [payDebtCents, rawB, rawA, rawE, rawF],
    totalCents,
  );

  const stDebt: FiveVesselStatus =
    debtCentsCap === 0 || cDebt >= debtCentsCap
      ? cDebt > 0 || totalCents > 0
        ? 'DEBT_SATISFIED'
        : 'UNDERWATER'
      : cDebt > 0
      ? 'DEBT_IMPAIRED'
      : 'UNDERWATER';

  const stB: FiveVesselStatus =
    cB <= 0
      ? 'UNDERWATER'
      : convB
      ? 'CONVERTED_COMMON'
      : partB && rawF > 0.5
      ? 'PARTICIPATING_UNCAPPED'
      : 'PREFERENCE_HELD';

  const stA: FiveVesselStatus =
    cA <= 0
      ? 'UNDERWATER'
      : convA
      ? 'CONVERTED_COMMON'
      : partA && aHitCap
      ? 'PARTICIPATING_CAPPED'
      : partA && rawF > 0.5
      ? 'PARTICIPATING_UNCAPPED'
      : 'PREFERENCE_HELD';

  const stE: FiveVesselStatus = cE > 0 ? 'COMMON_PRO_RATA' : 'UNDERWATER';
  const stF: FiveVesselStatus = cF > 0 ? 'COMMON_PRO_RATA' : 'UNDERWATER';

  const denomCents = totalCents > 0 ? totalCents : 1;
  const fillNorm = (centsVal: number, refCents: number): number => {
    if (centsVal <= 0) return 0;
    const ratio = centsVal / Math.max(refCents, 100);
    return round4(Math.min(1, Math.max(0.06, Math.pow(Math.min(ratio, 1.35) / 1.35, 0.72))));
  };

  const vessels: FiveVesselTranche[] = [
    {
      id: 'senior_debt',
      seniority_rank: 1,
      label_en: FIVE_VESSEL_LABELS.senior_debt.en,
      label_vi: FIVE_VESSEL_LABELS.senior_debt.vi,
      ownership_pct: 0,
      invested_usd: round2(debtCentsCap / 100),
      liquidation_multiple: 1.0,
      participating: false,
      participation_cap_multiple: null,
      payout_cents: cDebt,
      payout_usd: round2(cDebt / 100),
      share_of_exit_pct: totalCents > 0 ? round2((cDebt / denomCents) * 100) : 0,
      fill_ratio: cDebt > 0 ? round4(Math.min(1, cDebt / Math.max(debtCentsCap, 1))) : 0,
      moic: debtCentsCap > 0 ? round2(cDebt / debtCentsCap) : null,
      status: stDebt,
    },
    {
      id: 'series_b',
      seniority_rank: 2,
      label_en: FIVE_VESSEL_LABELS.series_b.en,
      label_vi: FIVE_VESSEL_LABELS.series_b.vi,
      ownership_pct: 22.0,
      invested_usd: round2(bInvCents / 100),
      liquidation_multiple: multB,
      participating: partB,
      participation_cap_multiple: null,
      payout_cents: cB,
      payout_usd: round2(cB / 100),
      share_of_exit_pct: totalCents > 0 ? round2((cB / denomCents) * 100) : 0,
      fill_ratio: fillNorm(cB, Math.max(prefB * 1.35, 2_800_000_000)),
      moic: bInvCents > 0 ? round2(cB / bInvCents) : null,
      status: stB,
    },
    {
      id: 'series_a',
      seniority_rank: 3,
      label_en: FIVE_VESSEL_LABELS.series_a.en,
      label_vi: FIVE_VESSEL_LABELS.series_a.vi,
      ownership_pct: 18.0,
      invested_usd: round2(aInvCents / 100),
      liquidation_multiple: multA,
      participating: partA,
      participation_cap_multiple: capMultA,
      payout_cents: cA,
      payout_usd: round2(cA / 100),
      share_of_exit_pct: totalCents > 0 ? round2((cA / denomCents) * 100) : 0,
      fill_ratio: fillNorm(cA, Math.max(capA ?? prefA * 2.4, 2_400_000_000)),
      moic: aInvCents > 0 ? round2(cA / aInvCents) : null,
      status: stA,
    },
    {
      id: 'esop',
      seniority_rank: 4,
      label_en: FIVE_VESSEL_LABELS.esop.en,
      label_vi: FIVE_VESSEL_LABELS.esop.vi,
      ownership_pct: 12.0,
      invested_usd: 0,
      liquidation_multiple: 0,
      participating: true,
      participation_cap_multiple: null,
      payout_cents: cE,
      payout_usd: round2(cE / 100),
      share_of_exit_pct: totalCents > 0 ? round2((cE / denomCents) * 100) : 0,
      fill_ratio: fillNorm(cE, 1_500_000_000),
      moic: null,
      status: stE,
    },
    {
      id: 'founders',
      seniority_rank: 5,
      label_en: FIVE_VESSEL_LABELS.founders.en,
      label_vi: FIVE_VESSEL_LABELS.founders.vi,
      ownership_pct: 48.0,
      invested_usd: 0,
      liquidation_multiple: 0,
      participating: true,
      participation_cap_multiple: null,
      payout_cents: cF,
      payout_usd: round2(cF / 100),
      share_of_exit_pct: totalCents > 0 ? round2((cF / denomCents) * 100) : 0,
      fill_ratio: fillNorm(cF, 5_600_000_000),
      moic: null,
      status: stF,
    },
  ];

  const sumCents = cDebt + cB + cA + cE + cF;
  const exitUsd = round2(totalCents / 100);
  const sumUsd = round2(sumCents / 100);
  const errUsd = round2(Math.abs(sumUsd - exitUsd));

  return {
    exit_proceeds_cents: totalCents,
    exit_proceeds_usd: exitUsd,
    total_payout_cents: sumCents,
    total_payout_usd: sumUsd,
    conservation_error_usd: errUsd,
    regime,
    series_b_converted: convB,
    series_a_converted: convA,
    conflict_or_double_dip_alert: regime === 'toxic_2x_double_dip',
    vessels,
  };
}

export function formatMillionsUsd(usd: number): string {
  if (Math.abs(usd) >= 1_000_000) {
    return `$${(usd / 1_000_000).toFixed(2)}M`;
  }
  return `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
