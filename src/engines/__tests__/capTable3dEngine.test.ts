import { describe, expect, it } from 'vitest';
import {
  CAMERA_PRESETS,
  clampExitValuationM,
  computeExitSweep3d,
  computeMonolithElevation,
  computeWaterfall3dState,
  DEFAULT_EXIT_VALUATION_M,
  EXIT_VALUATION_MAX_M,
  EXIT_VALUATION_MIN_M,
  EXIT_VALUATION_PRESETS,
  formatSignedUsdM,
  formatUsdM,
  getMonolithById,
  MAX_MONOLITH_ELEVATION,
  MIN_MONOLITH_ELEVATION,
  MONOLITH_SPECS,
  type PrefMode,
} from '../capTable3dEngine';

describe('3D Corporate M&A Cap-Table & Liquidation Preference Waterfall Engine (v4.0)', () => {
  // 1
  it('defines exactly 5 canonical Series-B shareholder monoliths whose ownership sums to 100.00%', () => {
    expect(MONOLITH_SPECS).toHaveLength(5);
    const ids = MONOLITH_SPECS.map((s) => s.id);
    expect(ids).toEqual(['founders', 'esop', 'seed_safe', 'series_a', 'series_b']);
    const totalOwnership = MONOLITH_SPECS.reduce((acc, s) => acc + s.ownershipPct, 0);
    expect(totalOwnership).toBe(100);
  });

  // 2
  it('arranges the 5 monoliths symmetrically across the travertine plinth with distinct X coordinates', () => {
    const xs = MONOLITH_SPECS.map((s) => s.xPosition);
    expect(xs).toEqual([-4.2, -2.1, 0.0, 2.1, 4.2]);
    expect(xs.reduce((acc, x) => acc + x, 0)).toBeCloseTo(0, 8);
  });

  // 3
  it('enforces exact conservation of exit proceeds (±$0.01M) across every integer exit ($10M–$150M) and all 3 pref modes', () => {
    const modes: PrefMode[] = ['1x_np', '1x_participating', '2x_participating'];
    for (const mode of modes) {
      for (let exitM = EXIT_VALUATION_MIN_M; exitM <= EXIT_VALUATION_MAX_M; exitM += 1) {
        const state = computeWaterfall3dState(exitM, mode);
        const sumPayouts = state.monoliths.reduce((acc, m) => acc + m.payoutM, 0);
        expect(Math.abs(sumPayouts - exitM)).toBeLessThanOrEqual(0.01);
        expect(state.conservationErrorM).toBeLessThanOrEqual(0.01);
        expect(state.totalPayoutM).toBeCloseTo(exitM, 3);
      }
    }
  });

  // 4
  it('ensures effectiveExitPct sums to 100% (±0.05%) across all modes and exit valuations', () => {
    const modes: PrefMode[] = ['1x_np', '1x_participating', '2x_participating'];
    const exits = [10, 15, 22, 30, 45, 55, 80, 120, 150];
    for (const mode of modes) {
      for (const exitM of exits) {
        const state = computeWaterfall3dState(exitM, mode);
        const pctSum = state.monoliths.reduce((acc, m) => acc + m.effectiveExitPct, 0);
        expect(Math.abs(pctSum - 100)).toBeLessThanOrEqual(0.05);
      }
    }
  });

  // 5
  it('ensures preferencePortionM + commonPortionM equals payoutM for every monolith', () => {
    const modes: PrefMode[] = ['1x_np', '1x_participating', '2x_participating'];
    for (const mode of modes) {
      for (const exitM of [12, 15, 25, 45, 75, 120]) {
        const state = computeWaterfall3dState(exitM, mode);
        for (const m of state.monoliths) {
          expect(m.preferencePortionM + m.commonPortionM).toBeCloseTo(m.payoutM, 3);
          expect(m.preferencePortionM).toBeGreaterThanOrEqual(0);
          expect(m.commonPortionM).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  // 6
  it('enforces stacked seniority in a $10M severe fire-sale where Series B sweeps 100%', () => {
    const state = computeWaterfall3dState(10, '1x_np');
    expect(getMonolithById(state, 'series_b').payoutM).toBeCloseTo(10.0, 2);
    expect(getMonolithById(state, 'series_a').payoutM).toBe(0);
    expect(getMonolithById(state, 'seed_safe').payoutM).toBe(0);
    expect(getMonolithById(state, 'esop').payoutM).toBe(0);
    expect(getMonolithById(state, 'founders').payoutM).toBe(0);
    expect(getMonolithById(state, 'founders').payoutStatus).toBe('UNDERWATER');
  });

  // 7
  it('allocates $15M fire-sale under 1x_np to Series B ($12M) and Series A ($3M) while junior tranches stay underwater', () => {
    const state = computeWaterfall3dState(15, '1x_np');
    expect(getMonolithById(state, 'series_b').payoutM).toBeCloseTo(12.0, 2);
    expect(getMonolithById(state, 'series_b').moic).toBeCloseTo(1.0, 2);
    expect(getMonolithById(state, 'series_a').payoutM).toBeCloseTo(3.0, 2);
    expect(getMonolithById(state, 'series_a').moic).toBeCloseTo(0.5, 2);
    expect(getMonolithById(state, 'seed_safe').payoutM).toBe(0);
    expect(getMonolithById(state, 'founders').payoutM).toBe(0);
    expect(getMonolithById(state, 'esop').payoutM).toBe(0);
  });

  // 8
  it('sweeps the entire $15M fire-sale to Series B under 2x_participating (wiping out Series A)', () => {
    const state = computeWaterfall3dState(15, '2x_participating');
    expect(getMonolithById(state, 'series_b').payoutM).toBeCloseTo(15.0, 2);
    expect(getMonolithById(state, 'series_b').moic).toBeCloseTo(1.25, 2);
    expect(getMonolithById(state, 'series_a').payoutM).toBe(0);
    expect(getMonolithById(state, 'founders').payoutM).toBe(0);
    expect(state.legalVerdict).toBe('TOXIC DOUBLE-DIP');
  });

  // 9
  it('enters Common pro-rata zone above $19.5M while all 3 preferred tranches hold 1x pref up to $27M', () => {
    const state = computeWaterfall3dState(24, '1x_np');
    // Residual = 24 - 19.5 = 4.5 split 38/50 (76%) Founders, 12/50 (24%) ESOP
    expect(getMonolithById(state, 'series_b').payoutM).toBeCloseTo(12.0, 2);
    expect(getMonolithById(state, 'series_a').payoutM).toBeCloseTo(6.0, 2);
    expect(getMonolithById(state, 'seed_safe').payoutM).toBeCloseTo(1.5, 2);
    expect(getMonolithById(state, 'founders').payoutM).toBeCloseTo(3.42, 2);
    expect(getMonolithById(state, 'esop').payoutM).toBeCloseTo(1.08, 2);
  });

  // 10
  it('is strictly continuous across the Seed SAFE conversion breakpoint ($27.0M)', () => {
    const below = computeWaterfall3dState(26.99, '1x_np');
    const exact = computeWaterfall3dState(27.0, '1x_np');
    const above = computeWaterfall3dState(27.01, '1x_np');

    for (const spec of MONOLITH_SPECS) {
      const pBelow = getMonolithById(below, spec.id).payoutM;
      const pExact = getMonolithById(exact, spec.id).payoutM;
      const pAbove = getMonolithById(above, spec.id).payoutM;
      expect(Math.abs(pExact - pBelow)).toBeLessThan(0.02);
      expect(Math.abs(pAbove - pExact)).toBeLessThan(0.02);
    }
    expect(getMonolithById(above, 'seed_safe').payoutStatus).toBe('CONVERTED_COMMON');
    expect(getMonolithById(above, 'series_a').payoutStatus).toBe('PREFERENCE_HELD');
  });

  // 11
  it('is strictly continuous across the Series A conversion breakpoint ($38.0M)', () => {
    const below = computeWaterfall3dState(37.99, '1x_np');
    const exact = computeWaterfall3dState(38.0, '1x_np');
    const above = computeWaterfall3dState(38.01, '1x_np');

    for (const spec of MONOLITH_SPECS) {
      const pBelow = getMonolithById(below, spec.id).payoutM;
      const pExact = getMonolithById(exact, spec.id).payoutM;
      const pAbove = getMonolithById(above, spec.id).payoutM;
      expect(Math.abs(pExact - pBelow)).toBeLessThan(0.02);
      expect(Math.abs(pAbove - pExact)).toBeLessThan(0.02);
    }
    expect(getMonolithById(above, 'series_a').payoutStatus).toBe('CONVERTED_COMMON');
    expect(getMonolithById(above, 'series_b').payoutStatus).toBe('PREFERENCE_HELD');
  });

  // 12
  it('is strictly continuous across the Series B full conversion breakpoint ($54.55M)', () => {
    const below = computeWaterfall3dState(54.53, '1x_np');
    const above = computeWaterfall3dState(54.56, '1x_np');

    for (const spec of MONOLITH_SPECS) {
      const pBelow = getMonolithById(below, spec.id).payoutM;
      const pAbove = getMonolithById(above, spec.id).payoutM;
      expect(Math.abs(pAbove - pBelow)).toBeLessThan(0.03);
    }
    expect(getMonolithById(above, 'series_b').payoutStatus).toBe('CONVERTED_COMMON');
  });

  // 13
  it('computes exact $45M Mid-Exit payouts under Clean 1x Non-Participating', () => {
    const state = computeWaterfall3dState(45, '1x_np');
    // Series B holds $12M pref; remaining $33M shared across 78% (F 38, E 12, Seed 10, A 18)
    expect(getMonolithById(state, 'founders').payoutM).toBeCloseTo(16.0769, 3);
    expect(getMonolithById(state, 'esop').payoutM).toBeCloseTo(5.0769, 3);
    expect(getMonolithById(state, 'seed_safe').payoutM).toBeCloseTo(4.2308, 3);
    expect(getMonolithById(state, 'series_a').payoutM).toBeCloseTo(7.6154, 3);
    expect(getMonolithById(state, 'series_b').payoutM).toBeCloseTo(12.0, 3);
    expect(state.legalVerdict).toBe('FOUNDER-ALIGNED');
    expect(state.isToxicDoubleDip).toBe(false);
    expect(state.founderClawbackDeltaM).toBe(0);
  });

  // 14
  it('computes exact $45M Mid-Exit payouts under 1x Participating double-dip', () => {
    const state = computeWaterfall3dState(45, '1x_participating');
    // 1x pref stack = $19.5M, residual = $25.5M shared pro-rata across all 5
    expect(getMonolithById(state, 'founders').payoutM).toBeCloseTo(9.69, 2);
    expect(getMonolithById(state, 'esop').payoutM).toBeCloseTo(3.06, 2);
    expect(getMonolithById(state, 'seed_safe').payoutM).toBeCloseTo(4.05, 2);
    expect(getMonolithById(state, 'series_a').payoutM).toBeCloseTo(10.59, 2);
    expect(getMonolithById(state, 'series_b').payoutM).toBeCloseTo(17.61, 2);
    expect(state.legalVerdict).toBe('PARTICIPATING DRAG');
    expect(state.founderRecoveryOnCleanRedlineM).toBeCloseTo(6.3869, 2);
  });

  // 15
  it('computes catastrophic $45M Founder crush under Toxic 2x Participating and exact +$13.80M Auto-Redline recovery', () => {
    const state = computeWaterfall3dState(45, '2x_participating');
    // 2x pref stack = $39.0M, residual = $6.0M shared pro-rata
    expect(getMonolithById(state, 'founders').payoutM).toBeCloseTo(2.28, 2);
    expect(getMonolithById(state, 'esop').payoutM).toBeCloseTo(0.72, 2);
    expect(getMonolithById(state, 'seed_safe').payoutM).toBeCloseTo(3.6, 2);
    expect(getMonolithById(state, 'series_a').payoutM).toBeCloseTo(13.08, 2);
    expect(getMonolithById(state, 'series_b').payoutM).toBeCloseTo(25.32, 2);

    expect(state.legalVerdict).toBe('TOXIC DOUBLE-DIP');
    expect(state.isToxicDoubleDip).toBe(true);
    expect(state.founderClawbackDeltaM).toBeCloseTo(-13.7969, 2);
    expect(state.founderRecoveryOnCleanRedlineM).toBeGreaterThan(8.4);
    expect(state.founderRecoveryOnCleanRedlineM).toBeCloseTo(13.7969, 2);
    expect(state.teamCleanVsToxicSpreadM).toBeCloseTo(18.1538, 2);
  });

  // 16
  it('reaches pure pro-rata alignment at $120M Growth Exit under 1x_np while 2x_participating still claws back $14.82M', () => {
    const clean = computeWaterfall3dState(120, '1x_np');
    expect(getMonolithById(clean, 'founders').payoutM).toBeCloseTo(45.6, 2);
    expect(getMonolithById(clean, 'esop').payoutM).toBeCloseTo(14.4, 2);
    expect(getMonolithById(clean, 'seed_safe').payoutM).toBeCloseTo(12.0, 2);
    expect(getMonolithById(clean, 'series_a').payoutM).toBeCloseTo(21.6, 2);
    expect(getMonolithById(clean, 'series_b').payoutM).toBeCloseTo(26.4, 2);
    expect(clean.founderDilutionDeltaPct).toBeCloseTo(0, 2);

    const toxic = computeWaterfall3dState(120, '2x_participating');
    expect(getMonolithById(toxic, 'founders').payoutM).toBeCloseTo(30.78, 2);
    expect(toxic.founderRecoveryOnCleanRedlineM).toBeCloseTo(14.82, 2);
    expect(getMonolithById(toxic, 'series_b').payoutStatus).toBe('DOUBLE_DIP_ACTIVE');
  });

  // 17
  it('computes accurate MOIC multiples for invested preferred tranches and null for Common/ESOP', () => {
    const state = computeWaterfall3dState(120, '1x_np');
    expect(getMonolithById(state, 'founders').moic).toBeNull();
    expect(getMonolithById(state, 'esop').moic).toBeNull();
    expect(getMonolithById(state, 'seed_safe').moic).toBeCloseTo(8.0, 2); // $12M / $1.5M
    expect(getMonolithById(state, 'series_a').moic).toBeCloseTo(3.6, 2); // $21.6M / $6M
    expect(getMonolithById(state, 'series_b').moic).toBeCloseTo(2.2, 2); // $26.4M / $12M
  });

  // 18
  it('proves Founders payout is strictly dominated: 1x_np >= 1x_participating >= 2x_participating at every exit', () => {
    for (let exitM = EXIT_VALUATION_MIN_M; exitM <= EXIT_VALUATION_MAX_M; exitM += 5) {
      const sClean = computeWaterfall3dState(exitM, '1x_np');
      const s1xP = computeWaterfall3dState(exitM, '1x_participating');
      const s2xP = computeWaterfall3dState(exitM, '2x_participating');
      expect(sClean.founderPayoutM).toBeGreaterThanOrEqual(s1xP.founderPayoutM - 1e-4);
      expect(s1xP.founderPayoutM).toBeGreaterThanOrEqual(s2xP.founderPayoutM - 1e-4);
    }
  });

  // 19
  it('proves every shareholder payout is non-decreasing as exit valuation rises from $10M to $150M', () => {
    const modes: PrefMode[] = ['1x_np', '1x_participating', '2x_participating'];
    for (const mode of modes) {
      let prev = computeWaterfall3dState(EXIT_VALUATION_MIN_M, mode);
      for (let exitM = EXIT_VALUATION_MIN_M + 2; exitM <= EXIT_VALUATION_MAX_M; exitM += 2) {
        const curr = computeWaterfall3dState(exitM, mode);
        for (const spec of MONOLITH_SPECS) {
          expect(getMonolithById(curr, spec.id).payoutM).toBeGreaterThanOrEqual(
            getMonolithById(prev, spec.id).payoutM - 1e-4
          );
        }
        prev = curr;
      }
    }
  });

  // 20
  it('keeps all 3D monolith targetElevation values strictly inside architectural bounds [0.24, 5.84]', () => {
    const modes: PrefMode[] = ['1x_np', '1x_participating', '2x_participating'];
    for (const mode of modes) {
      for (const exitM of [10, 15, 25, 45, 80, 120, 150]) {
        const state = computeWaterfall3dState(exitM, mode);
        for (const m of state.monoliths) {
          expect(m.targetElevation).toBeGreaterThanOrEqual(MIN_MONOLITH_ELEVATION);
          expect(m.targetElevation).toBeLessThanOrEqual(MAX_MONOLITH_ELEVATION);
        }
      }
    }
  });

  // 21
  it('maps higher payout to strictly higher 3D targetElevation at any fixed exit valuation', () => {
    const state = computeWaterfall3dState(45, '1x_np');
    const sortedByPayout = [...state.monoliths].sort((a, b) => a.payoutM - b.payoutM);
    for (let i = 1; i < sortedByPayout.length; i++) {
      expect(sortedByPayout[i].targetElevation).toBeGreaterThan(sortedByPayout[i - 1].targetElevation);
    }
  });

  // 22
  it('dramatically compresses Founders 3D tower height (> 60% drop) and surges Series B when Toxic 2x is injected at $45M', () => {
    const clean = computeWaterfall3dState(45, '1x_np');
    const toxic = computeWaterfall3dState(45, '2x_participating');

    const foundersCleanH = getMonolithById(clean, 'founders').targetElevation;
    const foundersToxicH = getMonolithById(toxic, 'founders').targetElevation;
    const seriesBCleanH = getMonolithById(clean, 'series_b').targetElevation;
    const seriesBToxicH = getMonolithById(toxic, 'series_b').targetElevation;

    expect(foundersToxicH).toBeLessThan(foundersCleanH * 0.4);
    expect(seriesBToxicH).toBeGreaterThan(seriesBCleanH * 1.45);
  });

  // 23
  it('raises Founders 3D elevation smoothly when scrubbing from $45M Mid-Exit to $120M Growth Exit', () => {
    const mid = computeWaterfall3dState(45, '1x_np');
    const growth = computeWaterfall3dState(120, '1x_np');
    expect(getMonolithById(growth, 'founders').targetElevation).toBeGreaterThan(
      getMonolithById(mid, 'founders').targetElevation
    );
    expect(growth.crownElevation).toBeGreaterThan(mid.crownElevation);
    expect(growth.crownScale).toBeGreaterThan(mid.crownScale);
  });

  // 24
  it('sets preferenceHeightRatio to 0 for Common/Converted tranches and positive for Preference/Double-Dip tranches', () => {
    const clean45 = computeWaterfall3dState(45, '1x_np');
    expect(getMonolithById(clean45, 'founders').preferenceHeightRatio).toBe(0);
    expect(getMonolithById(clean45, 'series_a').preferenceHeightRatio).toBe(0); // converted at $45M
    expect(getMonolithById(clean45, 'series_b').preferenceHeightRatio).toBe(1); // held 1x pref

    const toxic45 = computeWaterfall3dState(45, '2x_participating');
    const sbRatio = getMonolithById(toxic45, 'series_b').preferenceHeightRatio;
    expect(sbRatio).toBeGreaterThan(0.9); // $24M pref out of $25.32M payout
    expect(sbRatio).toBeLessThan(1.0);
  });

  // 25
  it('drives conduitFlowIntensity proportionally inside [0.06, 1.0] so toxic double-dip starves Founders conduit', () => {
    const clean = computeWaterfall3dState(45, '1x_np');
    const toxic = computeWaterfall3dState(45, '2x_participating');

    for (const m of [...clean.monoliths, ...toxic.monoliths]) {
      expect(m.conduitFlowIntensity).toBeGreaterThanOrEqual(0.06);
      expect(m.conduitFlowIntensity).toBeLessThanOrEqual(1.0);
    }
    expect(getMonolithById(toxic, 'founders').conduitFlowIntensity).toBeLessThan(
      getMonolithById(clean, 'founders').conduitFlowIntensity * 0.45
    );
    expect(getMonolithById(toxic, 'series_b').conduitFlowIntensity).toBeGreaterThan(
      getMonolithById(clean, 'series_b').conduitFlowIntensity
    );
  });

  // 26
  it('clamps out-of-range and non-finite exit valuations safely into [$10M, $150M]', () => {
    expect(clampExitValuationM(-50)).toBe(EXIT_VALUATION_MIN_M);
    expect(clampExitValuationM(0)).toBe(EXIT_VALUATION_MIN_M);
    expect(clampExitValuationM(999)).toBe(EXIT_VALUATION_MAX_M);
    expect(clampExitValuationM(Number.NaN)).toBe(DEFAULT_EXIT_VALUATION_M);
    expect(clampExitValuationM(Number.POSITIVE_INFINITY)).toBe(DEFAULT_EXIT_VALUATION_M);

    const low = computeWaterfall3dState(-100, '1x_np');
    const high = computeWaterfall3dState(500, '1x_np');
    expect(low.exitValuationM).toBe(10);
    expect(high.exitValuationM).toBe(150);
  });

  // 27
  it('assigns exact alert tones: emerald Founders on clean 1x_np vs crimson Founders & surging Series B on 2x_participating', () => {
    const clean = computeWaterfall3dState(45, '1x_np');
    expect(getMonolithById(clean, 'founders').alertTone).toBe('emerald');
    expect(getMonolithById(clean, 'series_b').alertTone).toBe('calm');

    const toxic = computeWaterfall3dState(45, '2x_participating');
    expect(getMonolithById(toxic, 'founders').alertTone).toBe('crimson');
    expect(getMonolithById(toxic, 'esop').alertTone).toBe('crimson');
    expect(getMonolithById(toxic, 'series_b').alertTone).toBe('crimson');
    expect(getMonolithById(toxic, 'series_a').alertTone).toBe('crimson');
  });

  // 28
  it('provides accurate legal clause diff previews reflecting active prefMode and exact dollar recovery', () => {
    const toxic = computeWaterfall3dState(45, '2x_participating');
    expect(toxic.clauseDiff.clauseRef).toContain('2x Participating');
    expect(toxic.clauseDiff.addedLine).toContain('2.0x Senior Participating');
    expect(toxic.clauseDiff.rationale.en).toContain('$13.80M');

    const clean = computeWaterfall3dState(45, '1x_np');
    expect(clean.clauseDiff.clauseRef).toContain('NVCA 1x Non-Participating');
    expect(clean.clauseDiff.addedLine).toContain('1.0x Non-Participating');
    expect(clean.clauseDiff.rationale.en).toContain('+$13.80M');
  });

  // 29
  it('exposes the 3 institutional exit valuation presets ($15M, $45M, $120M) and 3 camera presets', () => {
    expect(EXIT_VALUATION_PRESETS.map((p) => p.exitValuationM)).toEqual([15, 45, 120]);
    expect(CAMERA_PRESETS.map((c) => c.id)).toEqual(['monument', 'founder-impact', 'top-matrix']);
    expect(CAMERA_PRESETS.map((c) => c.label)).toEqual([
      'WATERFALL MONUMENT',
      'FOUNDER IMPACT ANGLE',
      'TOP CAP-TABLE MATRIX',
    ]);
  });

  // 30
  it('generates a complete exit sweep from $10M to $150M inclusive with valid endpoint clamping', () => {
    const sweep = computeExitSweep3d('1x_np', 10);
    expect(sweep[0].exitValuationM).toBe(10);
    expect(sweep[sweep.length - 1].exitValuationM).toBe(150);
    expect(sweep).toHaveLength(15);

    const oddStepSweep = computeExitSweep3d('2x_participating', 13);
    expect(oddStepSweep[oddStepSweep.length - 1].exitValuationM).toBe(150);
  });

  // 31
  it('computes elevation bounds deterministically for 0% and 100% payout edge cases', () => {
    expect(computeMonolithElevation(0, 45)).toBe(MIN_MONOLITH_ELEVATION);
    expect(computeMonolithElevation(150, 150)).toBeCloseTo(MAX_MONOLITH_ELEVATION, 2);
    expect(computeMonolithElevation(15, 15)).toBeGreaterThan(3.5);
  });

  // 32
  it('formats USD millions and signed delta strings cleanly for legal HUD readouts', () => {
    expect(formatUsdM(16.0769)).toBe('$16.08M');
    expect(formatUsdM(0)).toBe('$0.00M');
    expect(formatSignedUsdM(13.7969)).toBe('+$13.80M');
    expect(formatSignedUsdM(-13.7969)).toBe('-$13.80M');
    expect(formatSignedUsdM(0.001)).toBe('$0.00M');
  });
});
