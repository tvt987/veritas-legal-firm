export type PrefMode = '1x_np' | '1x_participating' | '2x_participating';

export type MonolithId = 'founders' | 'esop' | 'seed_safe' | 'series_a' | 'series_b';

export type LegalClauseVerdict = 'FOUNDER-ALIGNED' | 'PARTICIPATING DRAG' | 'TOXIC DOUBLE-DIP';

export type MonolithPayoutStatus =
  | 'CONVERTED_COMMON'
  | 'PREFERENCE_HELD'
  | 'DOUBLE_DIP_ACTIVE'
  | 'COMMON_PRO_RATA'
  | 'UNDERWATER';

export type MonolithAlertTone = 'calm' | 'emerald' | 'amber' | 'crimson';

export type CameraPresetId = 'monument' | 'founder-impact' | 'top-matrix';

export interface BilingualLabel {
  en: string;
  vi: string;
}

export interface ShareholderMonolithSpec {
  id: MonolithId;
  label: BilingualLabel;
  shortLabel: string;
  equityClass: BilingualLabel;
  ownershipPct: number;
  investedCapitalM: number;
  seniorityRank: 1 | 2 | 3 | 4;
  seniorityLabel: BilingualLabel;
  xPosition: number;
  glassHex: string;
  brassHex: string;
}

export interface Monolith3dState {
  id: MonolithId;
  label: BilingualLabel;
  shortLabel: string;
  equityClass: BilingualLabel;
  ownershipPct: number;
  investedCapitalM: number;
  seniorityRank: 1 | 2 | 3 | 4;
  seniorityLabel: BilingualLabel;
  payoutM: number;
  effectiveExitPct: number;
  preferencePortionM: number;
  commonPortionM: number;
  preferenceHeightRatio: number;
  moic: number | null;
  clean1xNpPayoutM: number;
  toxic2xPayoutM: number;
  deltaVsCleanM: number;
  deltaVsToxicM: number;
  targetElevation: number;
  conduitFlowIntensity: number;
  payoutStatus: MonolithPayoutStatus;
  alertTone: MonolithAlertTone;
  xPosition: number;
  glassHex: string;
  brassHex: string;
}

export interface ClauseDiffPreview {
  mode: PrefMode;
  clauseRef: string;
  removedLine: string;
  addedLine: string;
  rationale: BilingualLabel;
}

export interface Waterfall3dBreakpoints {
  seriesB1xM: number;
  seriesA1xM: number;
  prefStack1xM: number;
  seedConvertM: number;
  seriesAConvertM: number;
  seriesBConvertM: number;
  prefStack2xM: number;
}

export interface Waterfall3dState {
  exitValuationM: number;
  prefMode: PrefMode;
  totalPayoutM: number;
  conservationErrorM: number;
  totalInvestedPreferredM: number;
  totalPreferenceStackM: number;
  monoliths: Monolith3dState[];
  founderPayoutM: number;
  founderClean1xNpPayoutM: number;
  founderToxic2xPayoutM: number;
  founderClawbackDeltaM: number;
  founderRecoveryOnCleanRedlineM: number;
  founderCleanVsToxicSpreadM: number;
  teamCleanVsToxicSpreadM: number;
  founderEffectivePct: number;
  founderDilutionDeltaPct: number;
  legalVerdict: LegalClauseVerdict;
  isToxicDoubleDip: boolean;
  crownElevation: number;
  crownScale: number;
  breakpoints: Waterfall3dBreakpoints;
  clauseDiff: ClauseDiffPreview;
  exitRegimeLabel: BilingualLabel;
}

export interface ExitValuationPreset {
  id: 'fire-sale' | 'mid-exit' | 'growth-exit';
  exitValuationM: number;
  label: BilingualLabel;
  shortLabel: string;
}

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  subtitle: BilingualLabel;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export const EXIT_VALUATION_MIN_M = 10;
export const EXIT_VALUATION_MAX_M = 150;
export const DEFAULT_EXIT_VALUATION_M = 45;

export const MIN_MONOLITH_ELEVATION = 0.24;
export const MAX_MONOLITH_ELEVATION = 5.84;

/**
 * Canonical Series-B Corporate M&A Capitalization Structure.
 * Ownership sums strictly to 100.00% across 5 institutional classes.
 * Stacked Liquidation Seniority:
 *   Rank 1: Series B Preferred ($12.0M invested, 22%)
 *   Rank 2: Series A Preferred ($6.0M invested, 18%)
 *   Rank 3: Seed Post-Money SAFE Shadow Preferred ($1.5M invested, 10%)
 *   Rank 4: Founders Common (38%) & ESOP Option Pool (12%) — pari passu Junior Common
 */
export const MONOLITH_SPECS: readonly ShareholderMonolithSpec[] = [
  {
    id: 'founders',
    label: { en: 'Founders Common', vi: 'Cổ Đông Sáng Lập' },
    shortLabel: 'FOUNDERS',
    equityClass: { en: 'Class F Common Stock', vi: 'Cổ Phần Phổ Thông Sáng Lập' },
    ownershipPct: 38,
    investedCapitalM: 0,
    seniorityRank: 4,
    seniorityLabel: { en: 'Junior Common (#4)', vi: 'Phổ Thông Hậu Thứ (#4)' },
    xPosition: -4.2,
    glassHex: '#1e3a5f',
    brassHex: '#c6984a',
  },
  {
    id: 'esop',
    label: { en: 'ESOP Option Pool', vi: 'Quỹ Quyền Chọn ESOP' },
    shortLabel: 'ESOP POOL',
    equityClass: { en: 'Employee Common Pool', vi: 'Quỹ Nhân Sự Phổ Thông' },
    ownershipPct: 12,
    investedCapitalM: 0,
    seniorityRank: 4,
    seniorityLabel: { en: 'Junior Common (#4)', vi: 'Phổ Thông Hậu Thứ (#4)' },
    xPosition: -2.1,
    glassHex: '#3f566b',
    brassHex: '#a9854c',
  },
  {
    id: 'seed_safe',
    label: { en: 'Seed Post-Money SAFE', vi: 'SAFE Hạt Giống (Post-Money)' },
    shortLabel: 'SEED SAFE',
    equityClass: { en: 'Series Seed Shadow Pref', vi: 'Ưu Đãi Chuyển Đổi SAFE' },
    ownershipPct: 10,
    investedCapitalM: 1.5,
    seniorityRank: 3,
    seniorityLabel: { en: 'Junior Preferred (#3)', vi: 'Ưu Đãi Thứ Ba (#3)' },
    xPosition: 0.0,
    glassHex: '#7d5b2b',
    brassHex: '#d2a556',
  },
  {
    id: 'series_a',
    label: { en: 'Series A Preferred', vi: 'Cổ Phần Ưu Đãi Series A' },
    shortLabel: 'SERIES A',
    equityClass: { en: 'Series A Institutional Pref', vi: 'Ưu Đãi Định Chế Series A' },
    ownershipPct: 18,
    investedCapitalM: 6.0,
    seniorityRank: 2,
    seniorityLabel: { en: 'Mezzanine Preferred (#2)', vi: 'Ưu Đãi Thứ Hai (#2)' },
    xPosition: 2.1,
    glassHex: '#5c2620',
    brassHex: '#b88940',
  },
  {
    id: 'series_b',
    label: { en: 'Series B Preferred', vi: 'Cổ Phần Ưu Đãi Series B' },
    shortLabel: 'SERIES B',
    equityClass: { en: 'Senior Lead Preferred', vi: 'Ưu Đãi Cấp Cao Nhất Series B' },
    ownershipPct: 22,
    investedCapitalM: 12.0,
    seniorityRank: 1,
    seniorityLabel: { en: 'Senior-Most Preferred (#1)', vi: 'Ưu Đãi Cao Nhất (#1)' },
    xPosition: 4.2,
    glassHex: '#172940',
    brassHex: '#d4a962',
  },
] as const;

export const EXIT_VALUATION_PRESETS: readonly ExitValuationPreset[] = [
  {
    id: 'fire-sale',
    exitValuationM: 15,
    label: { en: '$15M Fire-Sale', vi: '$15M Thoái Vốn Thấp' },
    shortLabel: '$15M Fire-Sale',
  },
  {
    id: 'mid-exit',
    exitValuationM: 45,
    label: { en: '$45M Mid-Exit', vi: '$45M Thoái Vốn Chuẩn' },
    shortLabel: '$45M Mid-Exit',
  },
  {
    id: 'growth-exit',
    exitValuationM: 120,
    label: { en: '$120M Growth Exit', vi: '$120M M&A Tăng Trưởng' },
    shortLabel: '$120M Growth Exit',
  },
] as const;

export const CAMERA_PRESETS: readonly CameraPresetConfig[] = [
  {
    id: 'monument',
    label: 'WATERFALL MONUMENT',
    subtitle: { en: 'Chambers Gallery Elevation', vi: 'Góc Nhìn Toàn Cảnh Thác Vốn' },
    position: [0.35, 4.15, 11.4],
    target: [0, 2.25, 0],
    fov: 38,
  },
  {
    id: 'founder-impact',
    label: 'FOUNDER IMPACT ANGLE',
    subtitle: { en: 'Founders vs Senior Stack Lens', vi: 'Cận Cảnh Tác Động Sáng Lập' },
    position: [-7.2, 2.65, 6.9],
    target: [-0.9, 1.95, 0],
    fov: 37,
  },
  {
    id: 'top-matrix',
    label: 'TOP CAP-TABLE MATRIX',
    subtitle: { en: 'Planimetric Equity Ledger', vi: 'Góc Nhìn Ma Trận Cổ Phần' },
    position: [0, 11.2, 5.2],
    target: [0, 1.3, 0],
    fov: 39,
  },
] as const;

const TOTAL_INVESTED_PREFERRED_M = 19.5; // 1.5 + 6.0 + 12.0

// Exact continuous conversion breakpoints under stacked 1x Non-Participating Preferred:
// - Seed ($1.5M, 10%) converts when (E - 18) * (0.10 / 0.60) >= 1.5  => E >= $27.00M
// - Series A ($6.0M, 18%) converts when (E - 12) * (0.18 / 0.78) >= 6.0 => E >= $38.00M
// - Series B ($12.0M, 22%) converts when E * 0.22 >= 12.0 => E >= $54.5455M
const SEED_CONVERT_M = 27.0;
const SERIES_A_CONVERT_M = 38.0;
const SERIES_B_CONVERT_M = 12.0 / 0.22; // 54.545454...

interface RawPayoutSlice {
  payoutM: number;
  preferencePortionM: number;
  commonPortionM: number;
  status: MonolithPayoutStatus;
}

type RawPayoutMap = Record<MonolithId, RawPayoutSlice>;

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function round3(n: number): number {
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
}

function round4(n: number): number {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

export function clampExitValuationM(exitValuationM: number): number {
  if (!Number.isFinite(exitValuationM)) return DEFAULT_EXIT_VALUATION_M;
  return Math.min(EXIT_VALUATION_MAX_M, Math.max(EXIT_VALUATION_MIN_M, round2(exitValuationM)));
}

/**
 * Solves exact stacked 1x Non-Participating Preferred liquidation waterfall
 * with globally continuous, strictly monotonic rational conversion thresholds.
 */
function solveStackedNonParticipating1x(E: number): RawPayoutMap {
  const wF = 0.38;
  const wE = 0.12;
  const wS = 0.10;
  const wA = 0.18;
  const wB = 0.22;

  const prefB = 12.0;
  const prefA = 6.0;
  const prefS = 1.5;
  const totalPref = prefB + prefA + prefS; // 19.5

  // Zone 1: Exit <= $19.5M — strict stacked seniority preference waterfall
  if (E <= totalPref) {
    let rem = E;
    const payB = Math.min(rem, prefB);
    rem -= payB;
    const payA = Math.min(rem, prefA);
    rem -= payA;
    const payS = Math.min(rem, prefS);

    return {
      founders: { payoutM: 0, preferencePortionM: 0, commonPortionM: 0, status: 'UNDERWATER' },
      esop: { payoutM: 0, preferencePortionM: 0, commonPortionM: 0, status: 'UNDERWATER' },
      seed_safe: {
        payoutM: payS,
        preferencePortionM: payS,
        commonPortionM: 0,
        status: payS > 0 ? 'PREFERENCE_HELD' : 'UNDERWATER',
      },
      series_a: {
        payoutM: payA,
        preferencePortionM: payA,
        commonPortionM: 0,
        status: payA > 0 ? 'PREFERENCE_HELD' : 'UNDERWATER',
      },
      series_b: {
        payoutM: payB,
        preferencePortionM: payB,
        commonPortionM: 0,
        status: payB > 0 ? 'PREFERENCE_HELD' : 'UNDERWATER',
      },
    };
  }

  // Zone 2: $19.5M < E <= $27.0M — all 3 preferred hold 1x pref; Common shares residual
  if (E <= SEED_CONVERT_M) {
    const residual = E - totalPref;
    const commonWeight = wF + wE;
    const payF = residual * (wF / commonWeight);
    const payE = residual * (wE / commonWeight);

    return {
      founders: { payoutM: payF, preferencePortionM: 0, commonPortionM: payF, status: 'COMMON_PRO_RATA' },
      esop: { payoutM: payE, preferencePortionM: 0, commonPortionM: payE, status: 'COMMON_PRO_RATA' },
      seed_safe: { payoutM: prefS, preferencePortionM: prefS, commonPortionM: 0, status: 'PREFERENCE_HELD' },
      series_a: { payoutM: prefA, preferencePortionM: prefA, commonPortionM: 0, status: 'PREFERENCE_HELD' },
      series_b: { payoutM: prefB, preferencePortionM: prefB, commonPortionM: 0, status: 'PREFERENCE_HELD' },
    };
  }

  // Zone 3: $27.0M < E <= $38.0M — Seed SAFE converts to common; Series A & B hold 1x pref
  if (E <= SERIES_A_CONVERT_M) {
    const residual = E - (prefB + prefA);
    const poolWeight = wF + wE + wS;
    const payF = residual * (wF / poolWeight);
    const payE = residual * (wE / poolWeight);
    const payS = residual * (wS / poolWeight);

    return {
      founders: { payoutM: payF, preferencePortionM: 0, commonPortionM: payF, status: 'COMMON_PRO_RATA' },
      esop: { payoutM: payE, preferencePortionM: 0, commonPortionM: payE, status: 'COMMON_PRO_RATA' },
      seed_safe: { payoutM: payS, preferencePortionM: 0, commonPortionM: payS, status: 'CONVERTED_COMMON' },
      series_a: { payoutM: prefA, preferencePortionM: prefA, commonPortionM: 0, status: 'PREFERENCE_HELD' },
      series_b: { payoutM: prefB, preferencePortionM: prefB, commonPortionM: 0, status: 'PREFERENCE_HELD' },
    };
  }

  // Zone 4: $38.0M < E <= $54.5455M — Seed SAFE & Series A convert; Series B holds 1x pref
  if (E <= SERIES_B_CONVERT_M) {
    const residual = E - prefB;
    const poolWeight = wF + wE + wS + wA;
    const payF = residual * (wF / poolWeight);
    const payE = residual * (wE / poolWeight);
    const payS = residual * (wS / poolWeight);
    const payA = residual * (wA / poolWeight);

    return {
      founders: { payoutM: payF, preferencePortionM: 0, commonPortionM: payF, status: 'COMMON_PRO_RATA' },
      esop: { payoutM: payE, preferencePortionM: 0, commonPortionM: payE, status: 'COMMON_PRO_RATA' },
      seed_safe: { payoutM: payS, preferencePortionM: 0, commonPortionM: payS, status: 'CONVERTED_COMMON' },
      series_a: { payoutM: payA, preferencePortionM: 0, commonPortionM: payA, status: 'CONVERTED_COMMON' },
      series_b: { payoutM: prefB, preferencePortionM: prefB, commonPortionM: 0, status: 'PREFERENCE_HELD' },
    };
  }

  // Zone 5: E > $54.5455M — All preferred tranches convert to common pro-rata
  return {
    founders: { payoutM: E * wF, preferencePortionM: 0, commonPortionM: E * wF, status: 'COMMON_PRO_RATA' },
    esop: { payoutM: E * wE, preferencePortionM: 0, commonPortionM: E * wE, status: 'COMMON_PRO_RATA' },
    seed_safe: { payoutM: E * wS, preferencePortionM: 0, commonPortionM: E * wS, status: 'CONVERTED_COMMON' },
    series_a: { payoutM: E * wA, preferencePortionM: 0, commonPortionM: E * wA, status: 'CONVERTED_COMMON' },
    series_b: { payoutM: E * wB, preferencePortionM: 0, commonPortionM: E * wB, status: 'CONVERTED_COMMON' },
  };
}

/**
 * Solves exact stacked Participating Preferred ("Double-Dip") waterfall for 1x or 2x multiple.
 * Preferred tranches collect m × Invested Capital in strict seniority order, then participate
 * pro-rata alongside Common & ESOP in all remaining proceeds.
 */
function solveStackedParticipating(E: number, multiple: 1 | 2): RawPayoutMap {
  const wF = 0.38;
  const wE = 0.12;
  const wS = 0.10;
  const wA = 0.18;
  const wB = 0.22;

  let rem = E;
  const prefB = Math.min(rem, multiple * 12.0);
  rem -= prefB;
  const prefA = Math.min(rem, multiple * 6.0);
  rem -= prefA;
  const prefS = Math.min(rem, multiple * 1.5);
  rem -= prefS;

  const residual = Math.max(0, rem);
  const comF = residual * wF;
  const comE = residual * wE;
  const comS = residual * wS;
  const comA = residual * wA;
  const comB = residual * wB;

  const prefStatus = (prefPay: number, comPay: number): MonolithPayoutStatus => {
    if (prefPay <= 0 && comPay <= 0) return 'UNDERWATER';
    if (comPay > 0) return 'DOUBLE_DIP_ACTIVE';
    return 'PREFERENCE_HELD';
  };

  return {
    founders: {
      payoutM: comF,
      preferencePortionM: 0,
      commonPortionM: comF,
      status: comF > 0 ? 'COMMON_PRO_RATA' : 'UNDERWATER',
    },
    esop: {
      payoutM: comE,
      preferencePortionM: 0,
      commonPortionM: comE,
      status: comE > 0 ? 'COMMON_PRO_RATA' : 'UNDERWATER',
    },
    seed_safe: {
      payoutM: prefS + comS,
      preferencePortionM: prefS,
      commonPortionM: comS,
      status: prefStatus(prefS, comS),
    },
    series_a: {
      payoutM: prefA + comA,
      preferencePortionM: prefA,
      commonPortionM: comA,
      status: prefStatus(prefA, comA),
    },
    series_b: {
      payoutM: prefB + comB,
      preferencePortionM: prefB,
      commonPortionM: comB,
      status: prefStatus(prefB, comB),
    },
  };
}

function solveByMode(E: number, mode: PrefMode): RawPayoutMap {
  if (mode === '1x_np') return solveStackedNonParticipating1x(E);
  if (mode === '1x_participating') return solveStackedParticipating(E, 1);
  return solveStackedParticipating(E, 2);
}

/**
 * Architectural 3D target elevation function.
 * Strictly monotonic with payout share for a fixed exit valuation, while smoothly expanding
 * the architectural envelope as total exit proceeds climb from $10M to $150M.
 */
export function computeMonolithElevation(payoutM: number, exitValuationM: number): number {
  const safeExit = Math.max(EXIT_VALUATION_MIN_M, exitValuationM);
  const exitNorm = Math.min(1, Math.max(0, (safeExit - EXIT_VALUATION_MIN_M) / (EXIT_VALUATION_MAX_M - EXIT_VALUATION_MIN_M)));
  const envelope = 0.68 + 0.32 * Math.sqrt(exitNorm);
  const shareNorm = Math.min(1, Math.max(0, payoutM / safeExit));
  const shareVisual = shareNorm <= 0 ? 0 : Math.pow(shareNorm, 0.72);
  const span = MAX_MONOLITH_ELEVATION - MIN_MONOLITH_ELEVATION;
  return round3(MIN_MONOLITH_ELEVATION + span * envelope * shareVisual);
}

function resolveAlertTone(
  id: MonolithId,
  prefMode: PrefMode,
  payoutM: number,
  deltaVsCleanM: number
): MonolithAlertTone {
  if (prefMode === '2x_participating') {
    if (id === 'founders' || id === 'esop') return 'crimson';
    if (deltaVsCleanM > 0.5) return 'crimson';
    return 'amber';
  }
  if (prefMode === '1x_participating') {
    if (id === 'founders' || id === 'esop') return 'amber';
    if (deltaVsCleanM > 0.25) return 'amber';
    return 'calm';
  }
  if (id === 'founders' && payoutM > 0) return 'emerald';
  return 'calm';
}

function buildClauseDiff(prefMode: PrefMode, founderRecoveryM: number, founderSpreadM: number): ClauseDiffPreview {
  if (prefMode === '2x_participating') {
    return {
      mode: '2x_participating',
      clauseRef: 'Charter Art. IV §2(b) — 2x Participating Double-Dip',
      removedLine: '1x Non-Participating Liquidation Preference (greater of 1x or as-converted).',
      addedLine:
        '2.0x Senior Participating Liquidation Preference, PLUS full pro-rata participation in all residual proceeds without cap.',
      rationale: {
        en: `Toxic double-dip strips $${founderRecoveryM.toFixed(2)}M from Founders; auto-redlining to NVCA 1x NP restores full upside alignment.`,
        vi: `Điều khoản 2x tham gia rút mất $${founderRecoveryM.toFixed(2)}M của Sáng lập; bật Auto-Redline 1x NP để khôi phục ngay giá trị cổ phần.`,
      },
    };
  }

  if (prefMode === '1x_participating') {
    return {
      mode: '1x_participating',
      clauseRef: 'Charter Art. IV §2(b) — 1x Participating Preferred',
      removedLine: 'Preferred holders elect either 1x preference OR conversion to Common.',
      addedLine:
        '1.0x Senior Participating Preference, PLUS pro-rata participation in residual proceeds alongside Common Stock.',
      rationale: {
        en: `1x Participating double-dip diverts $${founderRecoveryM.toFixed(2)}M from Founders across mid-market M&A exits.`,
        vi: `Cơ chế 1x tham gia tạo hiệu ứng thu kép, cắt giảm $${founderRecoveryM.toFixed(2)}M lợi ích của đội ngũ Sáng lập.`,
      },
    };
  }

  return {
    mode: '1x_np',
    clauseRef: 'Charter Art. IV §2(a) — Clean NVCA 1x Non-Participating',
    removedLine: '2.0x Senior Participating Preference with uncapped double-dip residual sweep.',
    addedLine:
      '1.0x Non-Participating Liquidation Preference (Preferred receives the GREATER of 1x invested capital OR as-converted pro-rata common share).',
    rationale: {
      en: `Institutional clean term sheet active: shields +$${founderSpreadM.toFixed(2)}M in Founder proceeds compared to a 2x Participating clause.`,
      vi: `Điều khoản chuẩn định chế đang kích hoạt: bảo toàn +$${founderSpreadM.toFixed(2)}M giá trị cho Sáng lập so với bẫy 2x Tham gia.`,
    },
  };
}

function resolveExitRegimeLabel(exitValuationM: number, prefMode: PrefMode): BilingualLabel {
  if (exitValuationM <= 19.5) {
    return {
      en: 'Fire-Sale Seniority Zone (Common Underwater)',
      vi: 'Vùng Thoái Vốn Thấp (Ưu Đãi Cấp Cao Hấp Thụ)',
    };
  }
  if (prefMode === '2x_participating' && exitValuationM <= 39.0) {
    return {
      en: '2x Preference Overhang (Common Wiped Out)',
      vi: 'Vùng Ngưỡng 2x Ưu Đãi (Phổ Thông Trắng Tay)',
    };
  }
  if (prefMode === '2x_participating') {
    return {
      en: 'Uncapped 2x Double-Dip Clawback Zone',
      vi: 'Vùng Bào Mòn Thu Kép 2x Không Trần',
    };
  }
  if (prefMode === '1x_participating') {
    return {
      en: '1x Participating Double-Dip Drag Zone',
      vi: 'Vùng Cắt Giảm Lợi Ích 1x Tham Gia',
    };
  }
  if (exitValuationM < SERIES_B_CONVERT_M) {
    return {
      en: 'Mid-Exit Partial Conversion (Series B Holds 1x)',
      vi: 'Thoái Vốn Trung Bình (Series B Giữ 1x, A/SAFE Chuyển Đổi)',
    };
  }
  return {
    en: 'Full Conversion Growth Exit (Pure Pro-Rata Alignment)',
    vi: 'Thoái Vốn Tăng Trưởng (Chuyển Đổi Hoàn Toàn Tỷ Lệ Vốn)',
  };
}

/**
 * Primary deterministic 3D M&A Cap-Table & Liquidation Preference Waterfall Solver.
 * Guarantees exact conservation of exit proceeds (sum(payoutM) === exitValuationM within ±$0.01M).
 */
export function computeWaterfall3dState(
  exitValuationM: number,
  prefMode: PrefMode = '1x_np'
): Waterfall3dState {
  const E = clampExitValuationM(exitValuationM);

  const activeMap = solveByMode(E, prefMode);
  const cleanMap = solveStackedNonParticipating1x(E);
  const toxicMap = solveStackedParticipating(E, 2);

  // Round to 4 decimals internally, then reconcile any 0.0001 rounding dust onto the largest positive recipient
  // so displayed 2-decimal payouts and exact totals conserve proceeds strictly within ±$0.01M.
  const exactPayouts: Record<MonolithId, number> = {
    founders: round4(activeMap.founders.payoutM),
    esop: round4(activeMap.esop.payoutM),
    seed_safe: round4(activeMap.seed_safe.payoutM),
    series_a: round4(activeMap.series_a.payoutM),
    series_b: round4(activeMap.series_b.payoutM),
  };

  const sumRaw =
    exactPayouts.founders +
    exactPayouts.esop +
    exactPayouts.seed_safe +
    exactPayouts.series_a +
    exactPayouts.series_b;
  const residualDust = round4(E - sumRaw);
  if (Math.abs(residualDust) > 0) {
    const largestId = (Object.keys(exactPayouts) as MonolithId[]).reduce((best, id) =>
      exactPayouts[id] > exactPayouts[best] ? id : best
    );
    exactPayouts[largestId] = round4(Math.max(0, exactPayouts[largestId] + residualDust));
  }

  const monoliths: Monolith3dState[] = MONOLITH_SPECS.map((spec) => {
    const slice = activeMap[spec.id];
    const payoutM = exactPayouts[spec.id];
    const clean1xNpPayoutM = round4(cleanMap[spec.id].payoutM);
    const toxic2xPayoutM = round4(toxicMap[spec.id].payoutM);
    const deltaVsCleanM = round4(payoutM - clean1xNpPayoutM);
    const deltaVsToxicM = round4(payoutM - toxic2xPayoutM);
    const effectiveExitPct = round2((payoutM / E) * 100);
    const preferencePortionM = round4(Math.min(payoutM, slice.preferencePortionM));
    const commonPortionM = round4(Math.max(0, payoutM - preferencePortionM));
    const preferenceHeightRatio = payoutM > 0 ? round3(preferencePortionM / payoutM) : 0;
    const moic = spec.investedCapitalM > 0 ? round2(payoutM / spec.investedCapitalM) : null;
    const targetElevation = computeMonolithElevation(payoutM, E);
    const conduitFlowIntensity = round3(Math.min(1, Math.max(0.06, Math.pow(payoutM / E, 0.65) * 1.15)));
    const alertTone = resolveAlertTone(spec.id, prefMode, payoutM, deltaVsCleanM);

    return {
      id: spec.id,
      label: spec.label,
      shortLabel: spec.shortLabel,
      equityClass: spec.equityClass,
      ownershipPct: spec.ownershipPct,
      investedCapitalM: spec.investedCapitalM,
      seniorityRank: spec.seniorityRank,
      seniorityLabel: spec.seniorityLabel,
      payoutM,
      effectiveExitPct,
      preferencePortionM,
      commonPortionM,
      preferenceHeightRatio,
      moic,
      clean1xNpPayoutM,
      toxic2xPayoutM,
      deltaVsCleanM,
      deltaVsToxicM,
      targetElevation,
      conduitFlowIntensity,
      payoutStatus: slice.status,
      alertTone,
      xPosition: spec.xPosition,
      glassHex: spec.glassHex,
      brassHex: spec.brassHex,
    };
  });

  const totalPayoutM = round4(monoliths.reduce((acc, m) => acc + m.payoutM, 0));
  const conservationErrorM = round4(Math.abs(totalPayoutM - E));

  const founder = monoliths[0];
  const esop = monoliths[1];

  const founderPayoutM = founder.payoutM;
  const founderClean1xNpPayoutM = founder.clean1xNpPayoutM;
  const founderToxic2xPayoutM = founder.toxic2xPayoutM;
  const founderClawbackDeltaM = round4(founderPayoutM - founderClean1xNpPayoutM);
  const founderRecoveryOnCleanRedlineM = round4(Math.max(0, founderClean1xNpPayoutM - founderPayoutM));
  const founderCleanVsToxicSpreadM = round4(Math.max(0, founderClean1xNpPayoutM - founderToxic2xPayoutM));
  const teamCleanVsToxicSpreadM = round4(
    Math.max(0, founderClean1xNpPayoutM + esop.clean1xNpPayoutM - (founderToxic2xPayoutM + esop.toxic2xPayoutM))
  );

  const founderEffectivePct = founder.effectiveExitPct;
  const founderDilutionDeltaPct = round2(founderEffectivePct - founder.ownershipPct);

  const legalVerdict: LegalClauseVerdict =
    prefMode === '2x_participating'
      ? 'TOXIC DOUBLE-DIP'
      : prefMode === '1x_participating'
      ? 'PARTICIPATING DRAG'
      : 'FOUNDER-ALIGNED';

  const exitNorm = (E - EXIT_VALUATION_MIN_M) / (EXIT_VALUATION_MAX_M - EXIT_VALUATION_MIN_M);
  const crownElevation = round3(4.95 + 0.72 * exitNorm);
  const crownScale = round3(0.86 + 0.30 * exitNorm);

  const totalPreferenceStackM =
    prefMode === '2x_participating' ? TOTAL_INVESTED_PREFERRED_M * 2 : TOTAL_INVESTED_PREFERRED_M;

  return {
    exitValuationM: E,
    prefMode,
    totalPayoutM,
    conservationErrorM,
    totalInvestedPreferredM: TOTAL_INVESTED_PREFERRED_M,
    totalPreferenceStackM,
    monoliths,
    founderPayoutM,
    founderClean1xNpPayoutM,
    founderToxic2xPayoutM,
    founderClawbackDeltaM,
    founderRecoveryOnCleanRedlineM,
    founderCleanVsToxicSpreadM,
    teamCleanVsToxicSpreadM,
    founderEffectivePct,
    founderDilutionDeltaPct,
    legalVerdict,
    isToxicDoubleDip: prefMode === '2x_participating',
    crownElevation,
    crownScale,
    breakpoints: {
      seriesB1xM: 12.0,
      seriesA1xM: 18.0,
      prefStack1xM: 19.5,
      seedConvertM: SEED_CONVERT_M,
      seriesAConvertM: SERIES_A_CONVERT_M,
      seriesBConvertM: round2(SERIES_B_CONVERT_M),
      prefStack2xM: TOTAL_INVESTED_PREFERRED_M * 2,
    },
    clauseDiff: buildClauseDiff(prefMode, founderRecoveryOnCleanRedlineM, founderCleanVsToxicSpreadM),
    exitRegimeLabel: resolveExitRegimeLabel(E, prefMode),
  };
}

export function getMonolithById(state: Waterfall3dState, id: MonolithId): Monolith3dState {
  return state.monoliths.find((m) => m.id === id) ?? state.monoliths[0];
}

export function computeExitSweep3d(prefMode: PrefMode, stepM = 5): Waterfall3dState[] {
  const safeStep = Math.max(1, Math.floor(stepM));
  const states: Waterfall3dState[] = [];
  for (let exitM = EXIT_VALUATION_MIN_M; exitM <= EXIT_VALUATION_MAX_M; exitM += safeStep) {
    states.push(computeWaterfall3dState(exitM, prefMode));
  }
  if (states[states.length - 1]?.exitValuationM !== EXIT_VALUATION_MAX_M) {
    states.push(computeWaterfall3dState(EXIT_VALUATION_MAX_M, prefMode));
  }
  return states;
}

export function formatUsdM(amountM: number): string {
  return `$${amountM.toFixed(2)}M`;
}

export function formatSignedUsdM(deltaM: number): string {
  if (Math.abs(deltaM) < 0.005) return '$0.00M';
  return `${deltaM > 0 ? '+' : '-'}$${Math.abs(deltaM).toFixed(2)}M`;
}
