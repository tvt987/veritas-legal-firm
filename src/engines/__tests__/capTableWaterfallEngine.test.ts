import { describe, expect, it } from 'vitest';
import {
  CAP_TABLE_RANGES,
  CAP_TABLE_USD_VND_RATE,
  DEAL_SCENARIO_PRESETS,
  DEFAULT_CAP_TABLE_INPUT,
  INITIAL_FOUNDER_SHARES,
  calculateCapTableWaterfall,
  exportCapTableMemo,
  formatUsdCompact,
  formatVndCompact,
} from '../capTableWaterfallEngine';

describe('Cap-Table Dilution, Post-Money SAFE Conversion & Liquidation Preference Waterfall Engine', () => {
  it('computes exact post-Series A ownership strictly summing to 100.00% on default NVCA deal', () => {
    const res = calculateCapTableWaterfall(DEFAULT_CAP_TABLE_INPUT);

    expect(res.ownershipSumPct).toBe(100);
    const founders = res.capTable.find((r) => r.id === 'founders')!;
    const safe = res.capTable.find((r) => r.id === 'safe-angels')!;
    const seriesA = res.capTable.find((r) => r.id === 'series-a')!;
    const esop = res.capTable.find((r) => r.id === 'esop-pool')!;

    // Default: $1.5M SAFE / $10M Cap (15% pre-Series A), $8M Series A / $40M Post (20%), 12% ESOP
    // Remaining existing pool = 68% => Founders = 85% * 68% = 57.80%, SAFE = 15% * 68% = 10.20%
    expect(founders.ownershipPct).toBe(57.8);
    expect(safe.ownershipPct).toBe(10.2);
    expect(seriesA.ownershipPct).toBe(20);
    expect(esop.ownershipPct).toBe(12);
    expect(res.conversion.seriesAPostMoneyUsd).toBe(40_000_000);
    expect(res.conversion.founderShares).toBe(INITIAL_FOUNDER_SHARES);
  });

  it('selects Valuation Cap conversion price when capPrice < discountPrice', () => {
    const res = calculateCapTableWaterfall(DEFAULT_CAP_TABLE_INPUT);
    expect(res.conversion.mechanism).toBe('valuation-cap');
    expect(res.conversion.capPricePerShareUsd).toBeLessThan(res.conversion.discountPricePerShareUsd);
    expect(res.conversion.conversionPricePerShareUsd).toBe(res.conversion.capPricePerShareUsd);
    expect(res.conversion.capPricePerShareUsd).toBeCloseTo(0.85, 3);
    expect(res.conversion.seriesAPricePerShareUsd).toBeCloseTo(2.312, 3);
    expect(res.conversion.discountPricePerShareUsd).toBeCloseTo(2.312 * 0.8, 3);
  });

  it('selects Discount Rate conversion price when discountPrice < capPrice', () => {
    const res = calculateCapTableWaterfall({
      safeInvestmentUsd: 2_000_000,
      safeValuationCapUsd: 20_000_000,
      safeDiscountPct: 20,
      seriesAInvestmentUsd: 5_000_000,
      seriesAPreMoneyUsd: 15_000_000,
      esopPoolRefreshPct: 12,
      liquidationPreference: '1x-non-participating',
      exitValuationUsd: 40_000_000,
    });

    expect(res.conversion.mechanism).toBe('discount-rate');
    expect(res.conversion.discountPricePerShareUsd).toBeLessThan(res.conversion.capPricePerShareUsd);
    expect(res.conversion.conversionPricePerShareUsd).toBe(res.conversion.discountPricePerShareUsd);
    // p_SAFE = $2M / (0.8 * $20M) = 12.50%; p_A = 25%; p_E = 12%; p_F = 50.50%
    expect(res.capTable.find((r) => r.id === 'safe-angels')!.ownershipPct).toBe(12.5);
    expect(res.capTable.find((r) => r.id === 'founders')!.ownershipPct).toBe(50.5);
    expect(res.ownershipSumPct).toBe(100);
  });

  it('is algebraically continuous across the exact capPrice === discountPrice boundary', () => {
    // V_post = $40M, p_A = 20%, p_E = 12% => V_eff = $27.2M. With d = 20%, exact boundary C = 0.8 * $27.2M = $21.76M
    const boundaryCap = 21_760_000;
    const justBelow = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      safeValuationCapUsd: boundaryCap - 10_000,
    });
    const justAbove = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      safeValuationCapUsd: boundaryCap + 10_000,
    });

    expect(justBelow.conversion.mechanism).toBe('valuation-cap');
    expect(justAbove.conversion.mechanism).toBe('discount-rate');
    expect(
      Math.abs(
        justBelow.conversion.conversionPricePerShareUsd -
          justAbove.conversion.conversionPricePerShareUsd
      )
    ).toBeLessThan(0.002);
    expect(
      Math.abs(
        justBelow.capTable[0].ownershipPct - justAbove.capTable[0].ownershipPct
      )
    ).toBeLessThan(0.05);
  });

  it('maintains exact Series A share issuance identity (shares * price === investment)', () => {
    const res = calculateCapTableWaterfall(DEFAULT_CAP_TABLE_INPUT);
    const impliedSeriesACash =
      res.conversion.seriesASharesIssued * res.conversion.seriesAPricePerShareUsd;
    expect(Math.abs(impliedSeriesACash - DEFAULT_CAP_TABLE_INPUT.seriesAInvestmentUsd)).toBeLessThan(
      500
    );

    const impliedSafeCash =
      res.conversion.safeSharesIssued * res.conversion.conversionPricePerShareUsd;
    expect(Math.abs(impliedSafeCash - DEFAULT_CAP_TABLE_INPUT.safeInvestmentUsd)).toBeLessThan(500);
  });

  it('maintains 100.00% cap-table sum across extreme slider boundary combinations', () => {
    const extremes = [
      {
        safeInvestmentUsd: CAP_TABLE_RANGES.safeInvestmentUsd.min,
        safeValuationCapUsd: CAP_TABLE_RANGES.safeValuationCapUsd.max,
        safeDiscountPct: 0,
        seriesAInvestmentUsd: CAP_TABLE_RANGES.seriesAInvestmentUsd.min,
        seriesAPreMoneyUsd: CAP_TABLE_RANGES.seriesAPreMoneyUsd.max,
        esopPoolRefreshPct: CAP_TABLE_RANGES.esopPoolRefreshPct.min,
      },
      {
        safeInvestmentUsd: CAP_TABLE_RANGES.safeInvestmentUsd.max,
        safeValuationCapUsd: CAP_TABLE_RANGES.safeValuationCapUsd.min,
        safeDiscountPct: 30,
        seriesAInvestmentUsd: CAP_TABLE_RANGES.seriesAInvestmentUsd.max,
        seriesAPreMoneyUsd: CAP_TABLE_RANGES.seriesAPreMoneyUsd.min,
        esopPoolRefreshPct: CAP_TABLE_RANGES.esopPoolRefreshPct.max,
      },
    ];

    for (const cfg of extremes) {
      const res = calculateCapTableWaterfall({
        ...cfg,
        liquidationPreference: '1x-non-participating',
        exitValuationUsd: 60_000_000,
      });
      expect(res.ownershipSumPct).toBe(100);
      expect(res.capTable.every((row) => row.ownershipPct > 0)).toBe(true);
      const impliedSum = res.capTable.reduce((acc, r) => acc + r.impliedPostMoneyValueUsd, 0);
      expect(impliedSum).toBe(res.conversion.seriesAPostMoneyUsd);
    }
  });

  it('distributes underwater exits pari passu to preferred holders with zero founder payout', () => {
    // Total 1x preference stack = $1.5M + $8M = $9.5M; exit at $6M is underwater
    const res = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '1x-non-participating',
      exitValuationUsd: 6_000_000,
    });

    const founders = res.payouts.find((p) => p.id === 'founders')!;
    const esop = res.payouts.find((p) => p.id === 'esop-pool')!;
    const safe = res.payouts.find((p) => p.id === 'safe-angels')!;
    const seriesA = res.payouts.find((p) => p.id === 'series-a')!;

    expect(founders.payoutUsd).toBe(0);
    expect(esop.payoutUsd).toBe(0);
    expect(founders.regime).toBe('preference-underwater');
    expect(safe.payoutUsd).toBeCloseTo((6_000_000 * 1.5) / 9.5, -1);
    expect(seriesA.payoutUsd).toBeCloseTo((6_000_000 * 8.0) / 9.5, -1);
    expect(res.totalPayoutUsd).toBe(6_000_000);
  });

  it('holds both preferences in Zone 2 (between preference stack and SAFE conversion inflection)', () => {
    // Preference stack = $9.5M, SAFE converts at ~$19.76M => test at $15M
    const res = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '1x-non-participating',
      exitValuationUsd: 15_000_000,
    });

    const safe = res.payouts.find((p) => p.id === 'safe-angels')!;
    const seriesA = res.payouts.find((p) => p.id === 'series-a')!;
    const founders = res.payouts.find((p) => p.id === 'founders')!;

    expect(safe.payoutUsd).toBe(1_500_000);
    expect(safe.regime).toBe('preference-held');
    expect(seriesA.payoutUsd).toBe(8_000_000);
    expect(seriesA.regime).toBe('preference-held');
    expect(founders.payoutUsd).toBeGreaterThan(0);
    expect(res.inflections.safeConvertedAtExit).toBe(false);
    expect(res.inflections.seriesAConvertedAtExit).toBe(false);
    expect(res.totalPayoutUsd).toBe(15_000_000);
  });

  it('converts SAFE to common in Zone 3 while Series A retains 1x liquidation preference', () => {
    // SAFE converts at $19.76M, Series A converts at $40.00M => test at $30M
    const res = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '1x-non-participating',
      exitValuationUsd: 30_000_000,
    });

    const safe = res.payouts.find((p) => p.id === 'safe-angels')!;
    const seriesA = res.payouts.find((p) => p.id === 'series-a')!;
    const founders = res.payouts.find((p) => p.id === 'founders')!;

    expect(res.inflections.safeConvertedAtExit).toBe(true);
    expect(res.inflections.seriesAConvertedAtExit).toBe(false);
    expect(safe.regime).toBe('converted-to-common');
    expect(seriesA.regime).toBe('preference-held');
    expect(seriesA.payoutUsd).toBe(8_000_000);
    // Residual $22M split among Founders (57.8/80), SAFE (10.2/80), ESOP (12/80)
    expect(founders.payoutUsd).toBeCloseTo(22_000_000 * (57.8 / 80), -1);
    expect(safe.payoutUsd).toBeCloseTo(22_000_000 * (10.2 / 80), -1);
    expect(res.totalPayoutUsd).toBe(30_000_000);
  });

  it('converts both Preferred classes to common pro-rata at and above 1x post-money valuation', () => {
    const res = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '1x-non-participating',
      exitValuationUsd: 50_000_000,
    });

    expect(res.inflections.seriesAConversionInflectionUsd).toBe(40_000_000);
    expect(res.inflections.safeConvertedAtExit).toBe(true);
    expect(res.inflections.seriesAConvertedAtExit).toBe(true);

    expect(res.payouts.find((p) => p.id === 'founders')!.payoutUsd).toBe(28_900_000);
    expect(res.payouts.find((p) => p.id === 'safe-angels')!.payoutUsd).toBe(5_100_000);
    expect(res.payouts.find((p) => p.id === 'series-a')!.payoutUsd).toBe(10_000_000);
    expect(res.payouts.find((p) => p.id === 'esop-pool')!.payoutUsd).toBe(6_000_000);
    expect(res.payouts.find((p) => p.id === 'series-a')!.moic).toBe(1.25);
    expect(res.payouts.find((p) => p.id === 'safe-angels')!.moic).toBe(3.4);
  });

  it('computes exact double-dip penalty under 1x Participating Preferred with null conversion inflection', () => {
    const res = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '1x-participating',
      exitValuationUsd: 50_000_000,
    });

    expect(res.inflections.safeConversionInflectionUsd).toBeNull();
    expect(res.inflections.seriesAConversionInflectionUsd).toBeNull();
    expect(res.inflections.seriesAConvertedAtExit).toBe(false);

    const founders = res.payouts.find((p) => p.id === 'founders')!;
    const seriesA = res.payouts.find((p) => p.id === 'series-a')!;
    const safe = res.payouts.find((p) => p.id === 'safe-angels')!;

    // Pref off top = $9.5M, residual = $40.5M
    // Founders = 57.8% * $40.5M = $23,409,000 => loses $5,491,000 vs $28,900,000 (1x NP)!
    expect(founders.payoutUsd).toBe(23_409_000);
    expect(seriesA.payoutUsd).toBe(16_100_000);
    expect(safe.payoutUsd).toBe(5_631_000);
    expect(seriesA.regime).toBe('participating-double-dip');
    expect(res.deltaComparison.founderDoubleDipDeltaUsd).toBe(-5_491_000);
    expect(res.deltaComparison.founderActiveVs1xNonPartDeltaUsd).toBe(-5_491_000);
    expect(res.deltaComparison.investorDoubleDipGainUsd).toBe(6_631_000);
  });

  it('doubles Series A conversion inflection to 2x post-money under 2x Non-Participating Preferred', () => {
    const at50M = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '2x-non-participating',
      exitValuationUsd: 50_000_000,
    });
    const at100M = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '2x-non-participating',
      exitValuationUsd: 100_000_000,
    });

    expect(at50M.inflections.seriesAConversionInflectionUsd).toBe(80_000_000);
    expect(at50M.inflections.totalPreferenceStackUsd).toBe(19_000_000);
    expect(at50M.inflections.seriesAConvertedAtExit).toBe(false);
    expect(at50M.payouts.find((p) => p.id === 'series-a')!.payoutUsd).toBe(16_000_000);
    expect(at50M.payouts.find((p) => p.id === 'founders')!.payoutUsd).toBe(24_565_000);

    // Above $80M, 2x Non-Participating converts cleanly to pro-rata Common
    expect(at100M.inflections.seriesAConvertedAtExit).toBe(true);
    expect(at100M.payouts.find((p) => p.id === 'series-a')!.payoutUsd).toBe(20_000_000);
    expect(at100M.payouts.find((p) => p.id === 'founders')!.payoutUsd).toBe(57_800_000);
  });

  it('enforces exact payout conservation across all exit valuations ($5M-$150M) and all 3 clauses', () => {
    const clauses = ['1x-non-participating', '1x-participating', '2x-non-participating'] as const;
    const exits = [5_000_000, 9_500_000, 19_000_000, 25_000_000, 40_000_000, 80_000_000, 150_000_000];

    for (const clause of clauses) {
      for (const exitVal of exits) {
        const res = calculateCapTableWaterfall({
          ...DEFAULT_CAP_TABLE_INPUT,
          liquidationPreference: clause,
          exitValuationUsd: exitVal,
        });
        const sumUsd = res.payouts.reduce((acc, p) => acc + p.payoutUsd, 0);
        expect(sumUsd).toBe(exitVal);
        expect(res.totalPayoutUsd).toBe(exitVal);
        expect(res.totalPayoutVnd).toBe(exitVal * CAP_TABLE_USD_VND_RATE);
      }
    }
  });

  it('maintains exact USD-to-VND parity on every stakeholder payout and delta comparison', () => {
    const res = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '1x-participating',
      exitValuationUsd: 65_000_000,
    });

    for (const row of res.payouts) {
      expect(row.payoutVnd).toBe(row.payoutUsd * CAP_TABLE_USD_VND_RATE);
    }
    expect(res.deltaComparison.founderDoubleDipDeltaVnd).toBe(
      res.deltaComparison.founderDoubleDipDeltaUsd * CAP_TABLE_USD_VND_RATE
    );
  });

  it('guarantees Founders earn strictly less under 1x Participating than 1x Non-Participating above preference stack', () => {
    for (let exitVal = 15_000_000; exitVal <= 150_000_000; exitVal += 15_000_000) {
      const nonPart = calculateCapTableWaterfall({
        ...DEFAULT_CAP_TABLE_INPUT,
        liquidationPreference: '1x-non-participating',
        exitValuationUsd: exitVal,
      });
      const part = calculateCapTableWaterfall({
        ...DEFAULT_CAP_TABLE_INPUT,
        liquidationPreference: '1x-participating',
        exitValuationUsd: exitVal,
      });
      expect(part.payouts[0].payoutUsd).toBeLessThan(nonPart.payouts[0].payoutUsd);
      expect(part.payouts[2].payoutUsd).toBeGreaterThan(nonPart.payouts[2].payoutUsd);
    }
  });

  it('increases Founder dilution monotonically as ESOP Pool Refresh increases from 10% to 15%', () => {
    const lowEsop = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      esopPoolRefreshPct: 10,
    });
    const highEsop = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      esopPoolRefreshPct: 15,
    });
    expect(highEsop.capTable[0].ownershipPct).toBeLessThan(lowEsop.capTable[0].ownershipPct);
    expect(highEsop.capTable[3].ownershipPct).toBe(15);
    expect(lowEsop.capTable[3].ownershipPct).toBe(10);
  });

  it('increases SAFE ownership monotonically as SAFE Valuation Cap decreases', () => {
    const highCap = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      safeValuationCapUsd: 18_000_000,
    });
    const lowCap = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      safeValuationCapUsd: 6_000_000,
    });
    expect(lowCap.capTable[1].ownershipPct).toBeGreaterThan(highCap.capTable[1].ownershipPct);
    expect(lowCap.conversion.conversionPricePerShareUsd).toBeLessThan(
      highCap.conversion.conversionPricePerShareUsd
    );
  });

  it('generates sorted monotonic SVG curve points spanning $5M to $150M including exact inflection knots', () => {
    const res = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '1x-non-participating',
      exitValuationUsd: 53_000_000,
    });

    expect(res.curvePoints.length).toBeGreaterThanOrEqual(30);
    expect(res.curvePoints[0].exitValuationUsd).toBe(5_000_000);
    expect(res.curvePoints[res.curvePoints.length - 1].exitValuationUsd).toBe(150_000_000);

    const exits = res.curvePoints.map((pt) => pt.exitValuationUsd);
    for (let i = 1; i < exits.length; i++) {
      expect(exits[i]).toBeGreaterThan(exits[i - 1]);
      expect(res.curvePoints[i].foundersUsd).toBeGreaterThanOrEqual(
        res.curvePoints[i - 1].foundersUsd
      );
      expect(res.curvePoints[i].seriesAUsd).toBeGreaterThanOrEqual(
        res.curvePoints[i - 1].seriesAUsd
      );
    }

    // Exact inflection knots injected into curve for sharp SVG kinks
    expect(exits).toContain(res.inflections.seriesAConversionInflectionUsd);
    expect(exits).toContain(res.inflections.safeConversionInflectionUsd);
    expect(exits).toContain(53_000_000);
  });

  it('curve preserves zero continuity jump around Series A conversion inflection point', () => {
    const below = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      exitValuationUsd: 39_999_000,
    });
    const above = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      exitValuationUsd: 40_001_000,
    });
    expect(Math.abs(above.payouts[0].payoutUsd - below.payouts[0].payoutUsd)).toBeLessThan(2_000);
    expect(Math.abs(above.payouts[2].payoutUsd - below.payouts[2].payoutUsd)).toBeLessThan(1_000);
  });

  it('evaluates all 3 institutional Deal Scenario Presets cleanly without error', () => {
    expect(DEAL_SCENARIO_PRESETS).toHaveLength(3);
    for (const preset of DEAL_SCENARIO_PRESETS) {
      const res = calculateCapTableWaterfall(preset.input);
      expect(res.ownershipSumPct).toBe(100);
      expect(res.totalPayoutUsd).toBe(preset.input.exitValuationUsd);
    }
    const bridge = calculateCapTableWaterfall(DEAL_SCENARIO_PRESETS[2].input);
    expect(bridge.conversion.mechanism).toBe('discount-rate');
  });

  it('keeps cap-table ownership invariant when switching Liquidation Preference clauses', () => {
    const r1 = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '1x-non-participating',
    });
    const r2 = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '1x-participating',
    });
    const r3 = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '2x-non-participating',
    });
    expect(r1.capTable.map((r) => r.ownershipPct)).toEqual(r2.capTable.map((r) => r.ownershipPct));
    expect(r2.capTable.map((r) => r.ownershipPct)).toEqual(r3.capTable.map((r) => r.ownershipPct));
  });

  it('sanitizes out-of-range numeric inputs safely without producing NaN or negative equity', () => {
    const res = calculateCapTableWaterfall({
      safeInvestmentUsd: -500_000,
      safeValuationCapUsd: 100,
      safeDiscountPct: 95,
      seriesAInvestmentUsd: 0,
      seriesAPreMoneyUsd: 100,
      esopPoolRefreshPct: -10,
      liquidationPreference: '1x-non-participating',
      exitValuationUsd: -1_000_000,
    });
    expect(res.ownershipSumPct).toBe(100);
    expect(res.totalPayoutUsd).toBe(0);
    expect(Number.isNaN(res.conversion.conversionPricePerShareUsd)).toBe(false);
  });

  it('formats USD and VND compact strings accurately across both locales', () => {
    expect(formatUsdCompact(28_900_000)).toBe('$28.90M');
    expect(formatUsdCompact(-5_491_000)).toBe('-$5.49M');
    expect(formatUsdCompact(500_000)).toBe('$500K');
    expect(formatVndCompact(734_060_000_000, 'vi')).toBe('734.1 tỷ VNĐ');
    expect(formatVndCompact(734_060_000_000, 'en')).toBe('VND 734.1B');
  });

  it('exports structured bilingual Markdown M&A advisory memo containing cap table and double-dip delta', () => {
    const res = calculateCapTableWaterfall({
      ...DEFAULT_CAP_TABLE_INPUT,
      liquidationPreference: '1x-participating',
      exitValuationUsd: 50_000_000,
    });
    const enMemo = exportCapTableMemo(res, 'en');
    const viMemo = exportCapTableMemo(res, 'vi');

    expect(enMemo).toContain('CORPORATE M&A CAP-TABLE DILUTION & EXIT WATERFALL MEMO');
    expect(enMemo).toContain('100.00%');
    expect(enMemo).toContain('-$5.49M');
    expect(enMemo).toContain('1x Participating Preferred');
    expect(viMemo).toContain('BÁO CÁO PHÂN TÍCH PHA LOÃNG CAP-TABLE');
    expect(viMemo).toContain('Nhà Sáng Lập');
  });
});
