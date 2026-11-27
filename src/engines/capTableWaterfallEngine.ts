import type {
  BilingualText,
  CapTableStakeholderRow,
  CapTableWaterfallInput,
  CapTableWaterfallResult,
  ClauseDeltaComparison,
  DealScenarioPreset,
  LiquidationPreferenceClause,
  LiquidationPreferenceInflections,
  Locale,
  PayoutRegime,
  SafeConversionMechanism,
  SafeConversionSummary,
  StakeholderId,
  WaterfallCurvePoint,
  WaterfallPayoutRow,
} from '../types/legal';

export const INITIAL_FOUNDER_SHARES = 10_000_000;
export const CAP_TABLE_USD_VND_RATE = 25_400;

export const CAP_TABLE_RANGES = {
  safeInvestmentUsd: { min: 500_000, max: 3_000_000, step: 100_000 },
  safeValuationCapUsd: { min: 5_000_000, max: 20_000_000, step: 500_000 },
  safeDiscountPct: { min: 0, max: 30, step: 5 },
  seriesAInvestmentUsd: { min: 3_000_000, max: 15_000_000, step: 500_000 },
  seriesAPreMoneyUsd: { min: 15_000_000, max: 60_000_000, step: 1_000_000 },
  esopPoolRefreshPct: { min: 10, max: 15, step: 0.5 },
  exitValuationUsd: { min: 5_000_000, max: 150_000_000, step: 1_000_000 },
} as const;

export const DEFAULT_CAP_TABLE_INPUT: CapTableWaterfallInput = {
  safeInvestmentUsd: 1_500_000,
  safeValuationCapUsd: 10_000_000,
  safeDiscountPct: 20,
  seriesAInvestmentUsd: 8_000_000,
  seriesAPreMoneyUsd: 32_000_000,
  esopPoolRefreshPct: 12,
  liquidationPreference: '1x-non-participating',
  exitValuationUsd: 50_000_000,
};

export const DEAL_SCENARIO_PRESETS: DealScenarioPreset[] = [
  {
    id: 'vn-sg-series-a',
    code: 'M&A-01',
    title: {
      en: 'VN–SG Standard Series A (1x Non-Participating)',
      vi: 'Series A Chuẩn VN–SG (1x Không Tham Gia)',
    },
    subtitle: {
      en: '$1.5M SAFE @ $10M Cap · $8M on $32M Pre · 12% ESOP',
      vi: 'SAFE $1.5M @ Trần $10M · $8M trên Pre $32M · 12% ESOP',
    },
    input: { ...DEFAULT_CAP_TABLE_INPUT },
  },
  {
    id: 'participating-trap',
    code: 'M&A-02',
    title: {
      en: 'Participating "Double-Dip" Term Sheet Trap',
      vi: 'Bẫy Điều Khoản 1x Tham Gia (Double-Dip)',
    },
    subtitle: {
      en: '$2.5M SAFE @ $12M Cap · $12M Series A · 1x Participating',
      vi: 'SAFE $2.5M @ Trần $12M · Series A $12M · 1x Tham Gia',
    },
    input: {
      safeInvestmentUsd: 2_500_000,
      safeValuationCapUsd: 12_000_000,
      safeDiscountPct: 20,
      seriesAInvestmentUsd: 12_000_000,
      seriesAPreMoneyUsd: 38_000_000,
      esopPoolRefreshPct: 14,
      liquidationPreference: '1x-participating',
      exitValuationUsd: 55_000_000,
    },
  },
  {
    id: 'discount-triggered-bridge',
    code: 'M&A-03',
    title: {
      en: 'Discount-Triggered Bridge SAFE & 2x Structured A',
      vi: 'SAFE Kích Hoạt Chiết Khấu 20% & Series A 2x',
    },
    subtitle: {
      en: '$2M SAFE @ $20M Cap (20% Disc wins) · $5M on $15M Pre · 2x NP',
      vi: 'SAFE $2M @ Trần $20M (Chiết khấu 20% thắng) · Pre $15M · 2x',
    },
    input: {
      safeInvestmentUsd: 2_000_000,
      safeValuationCapUsd: 20_000_000,
      safeDiscountPct: 20,
      seriesAInvestmentUsd: 5_000_000,
      seriesAPreMoneyUsd: 15_000_000,
      esopPoolRefreshPct: 10,
      liquidationPreference: '2x-non-participating',
      exitValuationUsd: 35_000_000,
    },
  },
];

const STAKEHOLDER_META: Record<
  StakeholderId,
  { label: BilingualText; shareClass: BilingualText }
> = {
  founders: {
    label: { en: 'Founders', vi: 'Nhà Sáng Lập' },
    shareClass: { en: 'Common Stock', vi: 'Cổ Phần Phổ Thông' },
  },
  'safe-angels': {
    label: { en: 'SAFE Angels', vi: 'Nhà Đầu Tư SAFE' },
    shareClass: { en: 'Series A-1 Shadow Preferred', vi: 'Ưu Đãi Chuyển Đổi Series A-1' },
  },
  'series-a': {
    label: { en: 'Series A Investors', vi: 'Quỹ Đầu Tư Series A' },
    shareClass: { en: 'Series A Preferred Stock', vi: 'Cổ Phần Ưu Đãi Series A' },
  },
  'esop-pool': {
    label: { en: 'ESOP Pool', vi: 'Quỹ Cổ Phần Nhân Sự (ESOP)' },
    shareClass: { en: 'Unallocated Option Pool', vi: 'Quỹ Quyền Chọn Nhân Sự' },
  },
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round4(n: number): number {
  return Math.round(n * 10_000) / 10_000;
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function sanitizeCapTableInput(input: CapTableWaterfallInput): CapTableWaterfallInput {
  const safeValuationCapUsd = Math.max(1_000_000, input.safeValuationCapUsd);
  const safeInvestmentUsd = clamp(
    input.safeInvestmentUsd,
    100_000,
    Math.min(safeValuationCapUsd * 0.85, 10_000_000)
  );
  const safeDiscountPct = clamp(input.safeDiscountPct, 0, 50);
  const seriesAInvestmentUsd = Math.max(500_000, input.seriesAInvestmentUsd);
  const seriesAPreMoneyUsd = Math.max(2_000_000, input.seriesAPreMoneyUsd);
  const esopPoolRefreshPct = clamp(input.esopPoolRefreshPct, 0, 25);
  const exitValuationUsd = Math.max(0, input.exitValuationUsd);

  return {
    safeInvestmentUsd,
    safeValuationCapUsd,
    safeDiscountPct,
    seriesAInvestmentUsd,
    seriesAPreMoneyUsd,
    esopPoolRefreshPct,
    liquidationPreference: input.liquidationPreference,
    exitValuationUsd,
  };
}

interface InternalOwnershipFractions {
  founders: number;
  safeAngels: number;
  seriesA: number;
  esopPool: number;
}

interface InternalWaterfallAtExit {
  foundersUsd: number;
  safeAngelsUsd: number;
  seriesAUsd: number;
  esopPoolUsd: number;
  regimes: Record<StakeholderId, PayoutRegime>;
  safeConvertedAtExit: boolean;
  seriesAConvertedAtExit: boolean;
  totalPreferenceStackUsd: number;
  safePrefUsd: number;
  seriesAPrefUsd: number;
  safeConversionInflectionUsd: number | null;
  seriesAConversionInflectionUsd: number | null;
}

/**
 * Computes exact YC Post-Money SAFE conversion + NVCA Series A Priced Round
 * with pre-money ESOP option pool refresh.
 *
 * Algebraic closed-form verification:
 *   Let V_post = V_pre + I_A, p_A = I_A / V_post, p_E = esopPoolRefreshPct / 100.
 *   Effective valuation shared by Founders + SAFE holders after pre-money ESOP shuffle:
 *     V_eff = V_post * (1 - p_A - p_E) = V_pre - p_E * V_post.
 *   SAFE converts at min(capPrice, discountPrice):
 *     - Valuation Cap wins iff C <= (1 - d) * V_eff:
 *         p_SAFE = (I_SAFE / C) * (1 - p_A - p_E)
 *         p_F    = (1 - I_SAFE / C) * (1 - p_A - p_E)
 *     - Discount Rate wins iff (1 - d) * V_eff < C:
 *         p_SAFE = I_SAFE / ((1 - d) * V_post)
 *         p_F    = 1 - p_A - p_E - p_SAFE
 *   In BOTH regimes:
 *     S_total = S_F / p_F
 *     P_A     = V_post / S_total = V_pre / (S_F + S_SAFE + S_E)
 *     P_cap   = C / (S_F + S_SAFE)
 *     P_disc  = (1 - d) * P_A
 *     P_SAFE  = min(P_cap, P_disc)  [exact continuous algebraic identity!]
 *     p_F + p_SAFE + p_A + p_E === 1.000000
 */
function solvePostRoundCapitalization(input: CapTableWaterfallInput): {
  conversion: SafeConversionSummary;
  fractions: InternalOwnershipFractions;
} {
  const {
    safeInvestmentUsd,
    safeValuationCapUsd,
    safeDiscountPct,
    seriesAInvestmentUsd,
    seriesAPreMoneyUsd,
    esopPoolRefreshPct,
  } = input;

  const seriesAPostMoneyUsd = seriesAPreMoneyUsd + seriesAInvestmentUsd;
  const pSeriesA = seriesAInvestmentUsd / seriesAPostMoneyUsd;
  const pEsop = esopPoolRefreshPct / 100;
  const existingPoolShare = 1 - pSeriesA - pEsop;

  if (existingPoolShare <= 0.01) {
    throw new Error('Series A ownership plus ESOP pool cannot exceed 99% of post-money equity.');
  }

  const effectivePreMoneyForExistingUsd = seriesAPostMoneyUsd * existingPoolShare;
  const discountFactor = 1 - safeDiscountPct / 100;

  const capThresholdValuation = discountFactor * effectivePreMoneyForExistingUsd;
  const capWins = safeValuationCapUsd <= capThresholdValuation + 1e-9;

  let mechanism: SafeConversionMechanism;
  let pSafe: number;
  let pFounders: number;

  if (capWins) {
    mechanism = 'valuation-cap';
    const safePreRoundFraction = safeInvestmentUsd / safeValuationCapUsd;
    pSafe = safePreRoundFraction * existingPoolShare;
    pFounders = (1 - safePreRoundFraction) * existingPoolShare;
  } else {
    mechanism = 'discount-rate';
    pSafe = safeInvestmentUsd / (discountFactor * seriesAPostMoneyUsd);
    pFounders = existingPoolShare - pSafe;
  }

  if (pFounders <= 0.005) {
    throw new Error('SAFE + Series A + ESOP structure leaves insufficient Founder common equity.');
  }

  const founderShares = INITIAL_FOUNDER_SHARES;
  const totalPostRoundShares = founderShares / pFounders;
  const safeSharesExact = pSafe * totalPostRoundShares;
  const seriesASharesExact = pSeriesA * totalPostRoundShares;
  const esopSharesExact = pEsop * totalPostRoundShares;

  const seriesAPricePerShareUsd = seriesAPostMoneyUsd / totalPostRoundShares;
  const capPricePerShareUsd = safeValuationCapUsd / (founderShares + safeSharesExact);
  const discountPricePerShareUsd = discountFactor * seriesAPricePerShareUsd;
  const conversionPricePerShareUsd = Math.min(capPricePerShareUsd, discountPricePerShareUsd);

  const impliedSafeDiscountPct = Math.max(
    0,
    (1 - conversionPricePerShareUsd / seriesAPricePerShareUsd) * 100
  );
  const safePreSeriesAOwnershipPct = (safeSharesExact / (founderShares + safeSharesExact)) * 100;

  return {
    conversion: {
      mechanism,
      capPricePerShareUsd: round4(capPricePerShareUsd),
      discountPricePerShareUsd: round4(discountPricePerShareUsd),
      conversionPricePerShareUsd: round4(conversionPricePerShareUsd),
      seriesAPricePerShareUsd: round4(seriesAPricePerShareUsd),
      impliedSafeDiscountPct: round2(impliedSafeDiscountPct),
      safeSharesIssued: Math.round(safeSharesExact),
      seriesASharesIssued: Math.round(seriesASharesExact),
      esopSharesIssued: Math.round(esopSharesExact),
      founderShares,
      totalPostRoundShares: Math.round(totalPostRoundShares),
      seriesAPostMoneyUsd,
      effectivePreMoneyForExistingUsd: Math.round(effectivePreMoneyForExistingUsd),
      safePreSeriesAOwnershipPct: round2(safePreSeriesAOwnershipPct),
    },
    fractions: {
      founders: pFounders,
      safeAngels: pSafe,
      seriesA: pSeriesA,
      esopPool: pEsop,
    },
  };
}

/**
 * Computes exact multi-class Liquidation Preference Exit Waterfall for any exit valuation E.
 * Series A Preferred and Series A-1 Shadow Preferred (converted SAFE) sit pari passu
 * with liquidation preference based on their respective invested capital (no preference overhang).
 */
export function evaluateWaterfallAtExit(
  exitValuationUsd: number,
  safeInvestmentUsd: number,
  seriesAInvestmentUsd: number,
  fractions: InternalOwnershipFractions,
  clause: LiquidationPreferenceClause
): InternalWaterfallAtExit {
  const E = Math.max(0, exitValuationUsd);
  const multiple = clause === '2x-non-participating' ? 2 : 1;
  const isParticipating = clause === '1x-participating';

  const safePrefUsd = multiple * safeInvestmentUsd;
  const seriesAPrefUsd = multiple * seriesAInvestmentUsd;
  const totalPreferenceStackUsd = safePrefUsd + seriesAPrefUsd;

  const pF = fractions.founders;
  const pS = fractions.safeAngels;
  const pA = fractions.seriesA;
  const pE = fractions.esopPool;
  const pCommon = pF + pE;

  // Case A: Participating Preferred (1x Double-Dip — uncapped, never converts)
  if (isParticipating) {
    if (E <= totalPreferenceStackUsd) {
      const safeShare = totalPreferenceStackUsd > 0 ? safePrefUsd / totalPreferenceStackUsd : 0;
      const seriesAShare = totalPreferenceStackUsd > 0 ? seriesAPrefUsd / totalPreferenceStackUsd : 0;
      return {
        foundersUsd: 0,
        esopPoolUsd: 0,
        safeAngelsUsd: E * safeShare,
        seriesAUsd: E * seriesAShare,
        regimes: {
          founders: 'preference-underwater',
          'esop-pool': 'preference-underwater',
          'safe-angels': 'preference-underwater',
          'series-a': 'preference-underwater',
        },
        safeConvertedAtExit: false,
        seriesAConvertedAtExit: false,
        totalPreferenceStackUsd,
        safePrefUsd,
        seriesAPrefUsd,
        safeConversionInflectionUsd: null,
        seriesAConversionInflectionUsd: null,
      };
    }

    const residual = E - totalPreferenceStackUsd;
    return {
      foundersUsd: pF * residual,
      esopPoolUsd: pE * residual,
      safeAngelsUsd: safePrefUsd + pS * residual,
      seriesAUsd: seriesAPrefUsd + pA * residual,
      regimes: {
        founders: 'common-pro-rata',
        'esop-pool': 'common-pro-rata',
        'safe-angels': 'participating-double-dip',
        'series-a': 'participating-double-dip',
      },
      safeConvertedAtExit: false,
      seriesAConvertedAtExit: false,
      totalPreferenceStackUsd,
      safePrefUsd,
      seriesAPrefUsd,
      safeConversionInflectionUsd: null,
      seriesAConversionInflectionUsd: null,
    };
  }

  // Case B: Non-Participating Preferred (1x or 2x) — Exact Rational Conversion Equilibrium
  // Per-equity conversion thresholds: theta_S = L_S / p_S, theta_A = L_A / p_A
  const thetaS = safePrefUsd / pS;
  const thetaA = seriesAPrefUsd / pA;

  // Handle standard ordering (thetaS <= thetaA, always true when SAFE price <= Series A price)
  // and defensive fallback if thetaS > thetaA
  if (thetaS <= thetaA) {
    const safeConversionInflectionUsd = seriesAPrefUsd + thetaS * (1 - pA);
    const seriesAConversionInflectionUsd = thetaA;

    // Zone 1: Underwater (E <= L_A + L_S)
    if (E <= totalPreferenceStackUsd) {
      const safeShare = totalPreferenceStackUsd > 0 ? safePrefUsd / totalPreferenceStackUsd : 0;
      const seriesAShare = totalPreferenceStackUsd > 0 ? seriesAPrefUsd / totalPreferenceStackUsd : 0;
      return {
        foundersUsd: 0,
        esopPoolUsd: 0,
        safeAngelsUsd: E * safeShare,
        seriesAUsd: E * seriesAShare,
        regimes: {
          founders: 'preference-underwater',
          'esop-pool': 'preference-underwater',
          'safe-angels': 'preference-underwater',
          'series-a': 'preference-underwater',
        },
        safeConvertedAtExit: false,
        seriesAConvertedAtExit: false,
        totalPreferenceStackUsd,
        safePrefUsd,
        seriesAPrefUsd,
        safeConversionInflectionUsd,
        seriesAConversionInflectionUsd,
      };
    }

    // Zone 2: Both Preferred hold preference; Common splits residual
    if (E <= safeConversionInflectionUsd) {
      const residual = E - totalPreferenceStackUsd;
      return {
        foundersUsd: residual * (pF / pCommon),
        esopPoolUsd: residual * (pE / pCommon),
        safeAngelsUsd: safePrefUsd,
        seriesAUsd: seriesAPrefUsd,
        regimes: {
          founders: 'common-pro-rata',
          'esop-pool': 'common-pro-rata',
          'safe-angels': 'preference-held',
          'series-a': 'preference-held',
        },
        safeConvertedAtExit: false,
        seriesAConvertedAtExit: false,
        totalPreferenceStackUsd,
        safePrefUsd,
        seriesAPrefUsd,
        safeConversionInflectionUsd,
        seriesAConversionInflectionUsd,
      };
    }

    // Zone 3: SAFE Shadow Preferred converts to Common; Series A still holds preference
    if (E < seriesAConversionInflectionUsd) {
      const residual = E - seriesAPrefUsd;
      const nonSeriesAWeight = 1 - pA;
      return {
        foundersUsd: residual * (pF / nonSeriesAWeight),
        esopPoolUsd: residual * (pE / nonSeriesAWeight),
        safeAngelsUsd: residual * (pS / nonSeriesAWeight),
        seriesAUsd: seriesAPrefUsd,
        regimes: {
          founders: 'common-pro-rata',
          'esop-pool': 'common-pro-rata',
          'safe-angels': 'converted-to-common',
          'series-a': 'preference-held',
        },
        safeConvertedAtExit: true,
        seriesAConvertedAtExit: false,
        totalPreferenceStackUsd,
        safePrefUsd,
        seriesAPrefUsd,
        safeConversionInflectionUsd,
        seriesAConversionInflectionUsd,
      };
    }

    // Zone 4: Full Conversion to Common (E >= seriesAConversionInflectionUsd)
    return {
      foundersUsd: E * pF,
      esopPoolUsd: E * pE,
      safeAngelsUsd: E * pS,
      seriesAUsd: E * pA,
      regimes: {
        founders: 'common-pro-rata',
        'esop-pool': 'common-pro-rata',
        'safe-angels': 'converted-to-common',
        'series-a': 'converted-to-common',
      },
      safeConvertedAtExit: true,
      seriesAConvertedAtExit: true,
      totalPreferenceStackUsd,
      safePrefUsd,
      seriesAPrefUsd,
      safeConversionInflectionUsd,
      seriesAConversionInflectionUsd,
    };
  }

  // Symmetric fallback (only if SAFE conversion price somehow exceeded Series A price)
  const seriesAConversionInflectionUsd = safePrefUsd + thetaA * (1 - pS);
  const safeConversionInflectionUsd = thetaS;

  if (E <= totalPreferenceStackUsd) {
    const safeShare = safePrefUsd / totalPreferenceStackUsd;
    const seriesAShare = seriesAPrefUsd / totalPreferenceStackUsd;
    return {
      foundersUsd: 0,
      esopPoolUsd: 0,
      safeAngelsUsd: E * safeShare,
      seriesAUsd: E * seriesAShare,
      regimes: {
        founders: 'preference-underwater',
        'esop-pool': 'preference-underwater',
        'safe-angels': 'preference-underwater',
        'series-a': 'preference-underwater',
      },
      safeConvertedAtExit: false,
      seriesAConvertedAtExit: false,
      totalPreferenceStackUsd,
      safePrefUsd,
      seriesAPrefUsd,
      safeConversionInflectionUsd,
      seriesAConversionInflectionUsd,
    };
  }
  if (E <= seriesAConversionInflectionUsd) {
    const residual = E - totalPreferenceStackUsd;
    return {
      foundersUsd: residual * (pF / pCommon),
      esopPoolUsd: residual * (pE / pCommon),
      safeAngelsUsd: safePrefUsd,
      seriesAUsd: seriesAPrefUsd,
      regimes: {
        founders: 'common-pro-rata',
        'esop-pool': 'common-pro-rata',
        'safe-angels': 'preference-held',
        'series-a': 'preference-held',
      },
      safeConvertedAtExit: false,
      seriesAConvertedAtExit: false,
      totalPreferenceStackUsd,
      safePrefUsd,
      seriesAPrefUsd,
      safeConversionInflectionUsd,
      seriesAConversionInflectionUsd,
    };
  }
  if (E < safeConversionInflectionUsd) {
    const residual = E - safePrefUsd;
    const nonSafeWeight = 1 - pS;
    return {
      foundersUsd: residual * (pF / nonSafeWeight),
      esopPoolUsd: residual * (pE / nonSafeWeight),
      safeAngelsUsd: safePrefUsd,
      seriesAUsd: residual * (pA / nonSafeWeight),
      regimes: {
        founders: 'common-pro-rata',
        'esop-pool': 'common-pro-rata',
        'safe-angels': 'preference-held',
        'series-a': 'converted-to-common',
      },
      safeConvertedAtExit: false,
      seriesAConvertedAtExit: true,
      totalPreferenceStackUsd,
      safePrefUsd,
      seriesAPrefUsd,
      safeConversionInflectionUsd,
      seriesAConversionInflectionUsd,
    };
  }

  return {
    foundersUsd: E * pF,
    esopPoolUsd: E * pE,
    safeAngelsUsd: E * pS,
    seriesAUsd: E * pA,
    regimes: {
      founders: 'common-pro-rata',
      'esop-pool': 'common-pro-rata',
      'safe-angels': 'converted-to-common',
      'series-a': 'converted-to-common',
    },
    safeConvertedAtExit: true,
    seriesAConvertedAtExit: true,
    totalPreferenceStackUsd,
    safePrefUsd,
    seriesAPrefUsd,
    safeConversionInflectionUsd,
    seriesAConversionInflectionUsd,
  };
}

/**
 * Distributes rounded whole-dollar payouts so the sum strictly equals totalUsd.
 */
function balanceRoundedTotals(
  rawValues: [number, number, number, number],
  targetTotal: number
): [number, number, number, number] {
  const rounded = rawValues.map((v) => Math.round(v)) as [number, number, number, number];
  const diff = Math.round(targetTotal) - (rounded[0] + rounded[1] + rounded[2] + rounded[3]);
  if (diff !== 0) {
    // Apply 1-dollar rounding adjustment to largest positive stakeholder
    let maxIdx = 0;
    for (let i = 1; i < 4; i++) {
      if (rawValues[i] > rawValues[maxIdx]) maxIdx = i;
    }
    rounded[maxIdx] += diff;
  }
  return rounded;
}

/**
 * Distributes 2-decimal percentages so sum strictly equals 100.00%.
 */
function balanceOwnershipPercentages(
  fractions: InternalOwnershipFractions
): Record<StakeholderId, number> {
  const raw: [StakeholderId, number][] = [
    ['founders', round2(fractions.founders * 100)],
    ['safe-angels', round2(fractions.safeAngels * 100)],
    ['series-a', round2(fractions.seriesA * 100)],
    ['esop-pool', round2(fractions.esopPool * 100)],
  ];
  const sum = round2(raw.reduce((acc, [, pct]) => acc + pct, 0));
  const delta = round2(100 - sum);
  if (delta !== 0) {
    raw[0][1] = round2(raw[0][1] + delta);
  }
  return {
    founders: raw[0][1],
    'safe-angels': raw[1][1],
    'series-a': raw[2][1],
    'esop-pool': raw[3][1],
  };
}

function generateWaterfallCurve(
  safeInvestmentUsd: number,
  seriesAInvestmentUsd: number,
  fractions: InternalOwnershipFractions,
  activeClause: LiquidationPreferenceClause,
  activeInflections: LiquidationPreferenceInflections,
  activeExitValuationUsd: number
): WaterfallCurvePoint[] {
  const minExit = CAP_TABLE_RANGES.exitValuationUsd.min;
  const maxExit = CAP_TABLE_RANGES.exitValuationUsd.max;

  const sampleExits = new Set<number>();
  for (let v = minExit; v <= maxExit; v += 5_000_000) {
    sampleExits.add(v);
  }

  // Inject exact piecewise-linear inflection knots so SVG curves bend sharply at true dollar triggers
  const candidateKnots = [
    activeInflections.totalPreferenceStackUsd,
    activeInflections.safeConversionInflectionUsd,
    activeInflections.seriesAConversionInflectionUsd,
    safeInvestmentUsd + seriesAInvestmentUsd,
    seriesAInvestmentUsd / fractions.seriesA,
    activeExitValuationUsd,
  ];
  for (const knot of candidateKnots) {
    if (knot !== null && Number.isFinite(knot) && knot >= minExit && knot <= maxExit) {
      sampleExits.add(Math.round(knot));
    }
  }

  const sortedExits = Array.from(sampleExits).sort((a, b) => a - b);

  return sortedExits.map((exitVal) => {
    const active = evaluateWaterfallAtExit(
      exitVal,
      safeInvestmentUsd,
      seriesAInvestmentUsd,
      fractions,
      activeClause
    );
    const baseline1xNP = evaluateWaterfallAtExit(
      exitVal,
      safeInvestmentUsd,
      seriesAInvestmentUsd,
      fractions,
      '1x-non-participating'
    );
    const baseline1xPart = evaluateWaterfallAtExit(
      exitVal,
      safeInvestmentUsd,
      seriesAInvestmentUsd,
      fractions,
      '1x-participating'
    );

    return {
      exitValuationUsd: exitVal,
      foundersUsd: Math.round(active.foundersUsd),
      founders1xNonParticipatingUsd: Math.round(baseline1xNP.foundersUsd),
      founders1xParticipatingUsd: Math.round(baseline1xPart.foundersUsd),
      safeAngelsUsd: Math.round(active.safeAngelsUsd),
      seriesAUsd: Math.round(active.seriesAUsd),
      esopPoolUsd: Math.round(active.esopPoolUsd),
    };
  });
}

export function calculateCapTableWaterfall(
  rawInput: CapTableWaterfallInput
): CapTableWaterfallResult {
  const input = sanitizeCapTableInput(rawInput);
  const { conversion, fractions } = solvePostRoundCapitalization(input);
  const pctMap = balanceOwnershipPercentages(fractions);

  const impliedValues = balanceRoundedTotals(
    [
      fractions.founders * conversion.seriesAPostMoneyUsd,
      fractions.safeAngels * conversion.seriesAPostMoneyUsd,
      fractions.seriesA * conversion.seriesAPostMoneyUsd,
      fractions.esopPool * conversion.seriesAPostMoneyUsd,
    ],
    conversion.seriesAPostMoneyUsd
  );

  const capTable: CapTableStakeholderRow[] = [
    {
      id: 'founders',
      label: STAKEHOLDER_META.founders.label,
      shareClass: STAKEHOLDER_META.founders.shareClass,
      shares: conversion.founderShares,
      ownershipPct: pctMap.founders,
      investedCapitalUsd: 0,
      impliedPostMoneyValueUsd: impliedValues[0],
      impliedPostMoneyValueVnd: impliedValues[0] * CAP_TABLE_USD_VND_RATE,
      pricePerShareUsd: null,
    },
    {
      id: 'safe-angels',
      label: STAKEHOLDER_META['safe-angels'].label,
      shareClass: STAKEHOLDER_META['safe-angels'].shareClass,
      shares: conversion.safeSharesIssued,
      ownershipPct: pctMap['safe-angels'],
      investedCapitalUsd: input.safeInvestmentUsd,
      impliedPostMoneyValueUsd: impliedValues[1],
      impliedPostMoneyValueVnd: impliedValues[1] * CAP_TABLE_USD_VND_RATE,
      pricePerShareUsd: conversion.conversionPricePerShareUsd,
    },
    {
      id: 'series-a',
      label: STAKEHOLDER_META['series-a'].label,
      shareClass: STAKEHOLDER_META['series-a'].shareClass,
      shares: conversion.seriesASharesIssued,
      ownershipPct: pctMap['series-a'],
      investedCapitalUsd: input.seriesAInvestmentUsd,
      impliedPostMoneyValueUsd: impliedValues[2],
      impliedPostMoneyValueVnd: impliedValues[2] * CAP_TABLE_USD_VND_RATE,
      pricePerShareUsd: conversion.seriesAPricePerShareUsd,
    },
    {
      id: 'esop-pool',
      label: STAKEHOLDER_META['esop-pool'].label,
      shareClass: STAKEHOLDER_META['esop-pool'].shareClass,
      shares: conversion.esopSharesIssued,
      ownershipPct: pctMap['esop-pool'],
      investedCapitalUsd: 0,
      impliedPostMoneyValueUsd: impliedValues[3],
      impliedPostMoneyValueVnd: impliedValues[3] * CAP_TABLE_USD_VND_RATE,
      pricePerShareUsd: null,
    },
  ];

  const ownershipSumPct = round2(capTable.reduce((acc, row) => acc + row.ownershipPct, 0));

  const activeWaterfall = evaluateWaterfallAtExit(
    input.exitValuationUsd,
    input.safeInvestmentUsd,
    input.seriesAInvestmentUsd,
    fractions,
    input.liquidationPreference
  );

  const w1xNP = evaluateWaterfallAtExit(
    input.exitValuationUsd,
    input.safeInvestmentUsd,
    input.seriesAInvestmentUsd,
    fractions,
    '1x-non-participating'
  );
  const w1xPart = evaluateWaterfallAtExit(
    input.exitValuationUsd,
    input.safeInvestmentUsd,
    input.seriesAInvestmentUsd,
    fractions,
    '1x-participating'
  );
  const w2xNP = evaluateWaterfallAtExit(
    input.exitValuationUsd,
    input.safeInvestmentUsd,
    input.seriesAInvestmentUsd,
    fractions,
    '2x-non-participating'
  );

  const balancedPayouts = balanceRoundedTotals(
    [
      activeWaterfall.foundersUsd,
      activeWaterfall.safeAngelsUsd,
      activeWaterfall.seriesAUsd,
      activeWaterfall.esopPoolUsd,
    ],
    input.exitValuationUsd
  );

  const safeExitDenom = input.exitValuationUsd > 0 ? input.exitValuationUsd : 1;

  const payouts: WaterfallPayoutRow[] = [
    {
      id: 'founders',
      label: STAKEHOLDER_META.founders.label,
      ownershipPct: pctMap.founders,
      liquidationPreferenceUsd: 0,
      payoutUsd: balancedPayouts[0],
      payoutVnd: balancedPayouts[0] * CAP_TABLE_USD_VND_RATE,
      effectiveExitSharePct: round2((balancedPayouts[0] / safeExitDenom) * 100),
      moic: null,
      regime: activeWaterfall.regimes.founders,
    },
    {
      id: 'safe-angels',
      label: STAKEHOLDER_META['safe-angels'].label,
      ownershipPct: pctMap['safe-angels'],
      liquidationPreferenceUsd: activeWaterfall.safePrefUsd,
      payoutUsd: balancedPayouts[1],
      payoutVnd: balancedPayouts[1] * CAP_TABLE_USD_VND_RATE,
      effectiveExitSharePct: round2((balancedPayouts[1] / safeExitDenom) * 100),
      moic: round2(balancedPayouts[1] / input.safeInvestmentUsd),
      regime: activeWaterfall.regimes['safe-angels'],
    },
    {
      id: 'series-a',
      label: STAKEHOLDER_META['series-a'].label,
      ownershipPct: pctMap['series-a'],
      liquidationPreferenceUsd: activeWaterfall.seriesAPrefUsd,
      payoutUsd: balancedPayouts[2],
      payoutVnd: balancedPayouts[2] * CAP_TABLE_USD_VND_RATE,
      effectiveExitSharePct: round2((balancedPayouts[2] / safeExitDenom) * 100),
      moic: round2(balancedPayouts[2] / input.seriesAInvestmentUsd),
      regime: activeWaterfall.regimes['series-a'],
    },
    {
      id: 'esop-pool',
      label: STAKEHOLDER_META['esop-pool'].label,
      ownershipPct: pctMap['esop-pool'],
      liquidationPreferenceUsd: 0,
      payoutUsd: balancedPayouts[3],
      payoutVnd: balancedPayouts[3] * CAP_TABLE_USD_VND_RATE,
      effectiveExitSharePct: round2((balancedPayouts[3] / safeExitDenom) * 100),
      moic: null,
      regime: activeWaterfall.regimes['esop-pool'],
    },
  ];

  const inflections: LiquidationPreferenceInflections = {
    totalPreferenceStackUsd: Math.round(activeWaterfall.totalPreferenceStackUsd),
    safeConversionInflectionUsd:
      activeWaterfall.safeConversionInflectionUsd !== null
        ? Math.round(activeWaterfall.safeConversionInflectionUsd)
        : null,
    seriesAConversionInflectionUsd:
      activeWaterfall.seriesAConversionInflectionUsd !== null
        ? Math.round(activeWaterfall.seriesAConversionInflectionUsd)
        : null,
    seriesAConvertedAtExit: activeWaterfall.seriesAConvertedAtExit,
    safeConvertedAtExit: activeWaterfall.safeConvertedAtExit,
  };

  const founders1xNP = Math.round(w1xNP.foundersUsd);
  const founders1xPart = Math.round(w1xPart.foundersUsd);
  const founders2xNP = Math.round(w2xNP.foundersUsd);
  const seriesA1xNP = Math.round(w1xNP.seriesAUsd);
  const seriesA1xPart = Math.round(w1xPart.seriesAUsd);

  const founderDoubleDipDeltaUsd = founders1xPart - founders1xNP;
  const founderActiveVs1xNonPartDeltaUsd = balancedPayouts[0] - founders1xNP;
  const investorDoubleDipGainUsd =
    Math.round(w1xPart.seriesAUsd + w1xPart.safeAngelsUsd) -
    Math.round(w1xNP.seriesAUsd + w1xNP.safeAngelsUsd);

  const deltaComparison: ClauseDeltaComparison = {
    foundersAt1xNonParticipatingUsd: founders1xNP,
    foundersAt1xParticipatingUsd: founders1xPart,
    foundersAt2xNonParticipatingUsd: founders2xNP,
    seriesAAt1xNonParticipatingUsd: seriesA1xNP,
    seriesAAt1xParticipatingUsd: seriesA1xPart,
    founderDoubleDipDeltaUsd,
    founderDoubleDipDeltaVnd: founderDoubleDipDeltaUsd * CAP_TABLE_USD_VND_RATE,
    founderActiveVs1xNonPartDeltaUsd,
    founderActiveVs1xNonPartDeltaVnd: founderActiveVs1xNonPartDeltaUsd * CAP_TABLE_USD_VND_RATE,
    investorDoubleDipGainUsd,
  };

  const curvePoints = generateWaterfallCurve(
    input.safeInvestmentUsd,
    input.seriesAInvestmentUsd,
    fractions,
    input.liquidationPreference,
    inflections,
    input.exitValuationUsd
  );

  const totalPayoutUsd = balancedPayouts[0] + balancedPayouts[1] + balancedPayouts[2] + balancedPayouts[3];

  return {
    input,
    usdVndRate: CAP_TABLE_USD_VND_RATE,
    conversion,
    capTable,
    ownershipSumPct,
    inflections,
    payouts,
    totalPayoutUsd,
    totalPayoutVnd: totalPayoutUsd * CAP_TABLE_USD_VND_RATE,
    deltaComparison,
    curvePoints,
  };
}

export function formatUsdCompact(amountUsd: number): string {
  const sign = amountUsd < 0 ? '-' : '';
  const abs = Math.abs(amountUsd);
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}$${Math.round(abs / 1_000).toLocaleString('en-US')}K`;
  }
  return `${sign}$${Math.round(abs).toLocaleString('en-US')}`;
}

export function formatVndCompact(amountVnd: number, locale: Locale): string {
  const sign = amountVnd < 0 ? '-' : '';
  const abs = Math.abs(amountVnd);
  if (abs >= 1_000_000_000) {
    const billions = abs / 1_000_000_000;
    const formatted = billions >= 100 ? billions.toFixed(1) : billions.toFixed(2);
    return locale === 'vi' ? `${sign}${formatted} tỷ VNĐ` : `${sign}VND ${formatted}B`;
  }
  if (abs >= 1_000_000) {
    const millions = Math.round(abs / 1_000_000);
    return locale === 'vi' ? `${sign}${millions} triệu VNĐ` : `${sign}VND ${millions}M`;
  }
  return locale === 'vi'
    ? `${sign}${Math.round(abs).toLocaleString('vi-VN')} VNĐ`
    : `${sign}VND ${Math.round(abs).toLocaleString('en-US')}`;
}

export function exportCapTableMemo(result: CapTableWaterfallResult, locale: Locale): string {
  const { input, conversion, capTable, inflections, payouts, deltaComparison } = result;
  const clauseLabel =
    input.liquidationPreference === '1x-non-participating'
      ? '1x Non-Participating Preferred (NVCA Standard)'
      : input.liquidationPreference === '1x-participating'
      ? '1x Participating Preferred (Double-Dip)'
      : '2x Non-Participating Preferred (Structured Multiple)';

  const lines: string[] = [
    locale === 'vi'
      ? '# VERITAS CHAMBERS — BÁO CÁO PHÂN TÍCH PHA LOÃNG CAP-TABLE & THÁC THANH KHOẢN M&A'
      : '# VERITAS CHAMBERS — CORPORATE M&A CAP-TABLE DILUTION & EXIT WATERFALL MEMO',
    '',
    `- **Liquidation Preference Clause:** ${clauseLabel}`,
    `- **Post-Money SAFE:** ${formatUsdCompact(input.safeInvestmentUsd)} @ ${formatUsdCompact(input.safeValuationCapUsd)} Cap / ${input.safeDiscountPct}% Discount`,
    `- **SAFE Conversion Price:** $${conversion.conversionPricePerShareUsd.toFixed(4)}/sh (${conversion.mechanism === 'valuation-cap' ? 'Valuation Cap Applied' : 'Discount Rate Applied'} — min($${conversion.capPricePerShareUsd.toFixed(4)}, $${conversion.discountPricePerShareUsd.toFixed(4)}))`,
    `- **Series A Priced Round:** ${formatUsdCompact(input.seriesAInvestmentUsd)} on ${formatUsdCompact(input.seriesAPreMoneyUsd)} Pre-Money (${formatUsdCompact(conversion.seriesAPostMoneyUsd)} Post-Money @ $${conversion.seriesAPricePerShareUsd.toFixed(4)}/sh)`,
    `- **Post-Round ESOP Refresh:** ${input.esopPoolRefreshPct.toFixed(1)}%`,
    `- **Target Exit Valuation:** ${formatUsdCompact(input.exitValuationUsd)} (${formatVndCompact(result.totalPayoutVnd, locale)})`,
    '',
    '## 1. Post-Series A Fully Diluted Cap Table (100.00%)',
    '',
    '| Stakeholder | Share Class | Shares | Ownership % | Post-Money Value (USD) |',
    '| :--- | :--- | ---: | ---: | ---: |',
    ...capTable.map(
      (row) =>
        `| ${row.label[locale]} | ${row.shareClass[locale]} | ${row.shares.toLocaleString('en-US')} | ${row.ownershipPct.toFixed(2)}% | ${formatUsdCompact(row.impliedPostMoneyValueUsd)} |`
    ),
    `| **Total** | **Fully Diluted** | **${conversion.totalPostRoundShares.toLocaleString('en-US')}** | **${result.ownershipSumPct.toFixed(2)}%** | **${formatUsdCompact(conversion.seriesAPostMoneyUsd)}** |`,
    '',
    '## 2. Exit Liquidation Preference Waterfall Breakdown',
    '',
    `- **Total Preference Stack:** ${formatUsdCompact(inflections.totalPreferenceStackUsd)}`,
    `- **SAFE Conversion Inflection Point:** ${inflections.safeConversionInflectionUsd !== null ? formatUsdCompact(inflections.safeConversionInflectionUsd) : 'Never Converts (Participating)'}`,
    `- **Series A Conversion Inflection Point:** ${inflections.seriesAConversionInflectionUsd !== null ? formatUsdCompact(inflections.seriesAConversionInflectionUsd) : 'Never Converts (Participating Double-Dip)'}`,
    '',
    '| Stakeholder | Payout (USD) | Payout (VND) | Effective Share | MOIC | Regime |',
    '| :--- | ---: | ---: | ---: | ---: | :--- |',
    ...payouts.map(
      (p) =>
        `| ${p.label[locale]} | ${formatUsdCompact(p.payoutUsd)} | ${formatVndCompact(p.payoutVnd, locale)} | ${p.effectiveExitSharePct.toFixed(2)}% | ${p.moic !== null ? `${p.moic.toFixed(2)}x` : '—'} | ${p.regime} |`
    ),
    '',
    '## 3. Founder Double-Dip Advisory Delta (1x Non-Participating vs 1x Participating)',
    '',
    `- **Founders @ 1x Non-Participating:** ${formatUsdCompact(deltaComparison.foundersAt1xNonParticipatingUsd)}`,
    `- **Founders @ 1x Participating:** ${formatUsdCompact(deltaComparison.foundersAt1xParticipatingUsd)}`,
    `- **Exact Founder Double-Dip Impact:** ${formatUsdCompact(deltaComparison.founderDoubleDipDeltaUsd)} (${formatVndCompact(deltaComparison.founderDoubleDipDeltaVnd, locale)})`,
    '',
    '---',
    'Prepared deterministically by Veritas Legal Studio v3.0 (Ho Chi Minh City & Singapore Chambers).',
  ];

  return lines.join('\n');
}
