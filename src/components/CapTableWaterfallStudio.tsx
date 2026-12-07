import { memo, startTransition, useDeferredValue, useMemo, useState } from 'react';
import type {
  CapTableWaterfallInput,
  Currency,
  LiquidationPreferenceClause,
  Locale,
  PayoutRegime,
  StakeholderId,
} from '../types/legal';
import {
  CAP_TABLE_RANGES,
  DEAL_SCENARIO_PRESETS,
  DEFAULT_CAP_TABLE_INPUT,
  calculateCapTableWaterfall,
  exportCapTableMemo,
  formatUsdCompact,
  formatVndCompact,
} from '../engines/capTableWaterfallEngine';
import {
  AlertTriangleIcon,
  CheckIcon,
  DownloadIcon,
  ResetIcon,
  ScaleIcon,
  ShieldCheckIcon,
  WaterfallChartIcon,
} from './Icons';

interface CapTableWaterfallStudioProps {
  locale: Locale;
  currency: Currency;
  onExportMemo: (filename: string, content: string, mimeType: string, toastText: string) => void;
}

const CLAUSE_OPTIONS: {
  id: LiquidationPreferenceClause;
  title: { en: string; vi: string };
  tag: { en: string; vi: string };
  summary: { en: string; vi: string };
}[] = [
  {
    id: '1x-non-participating',
    title: { en: '1x Non-Participating', vi: '1x Không Tham Gia' },
    tag: { en: 'NVCA Founder Standard', vi: 'Chuẩn NVCA Bảo Vệ Founder' },
    summary: {
      en: 'Preferred chooses max(1x cash, pro-rata Common). Clean conversion above 1x post-money.',
      vi: 'Ưu đãi chọn max(1x vốn gốc, tỷ lệ Phổ thông). Chuyển đổi sạch trên mốc 1x Post-Money.',
    },
  },
  {
    id: '1x-participating',
    title: { en: '1x Participating', vi: '1x Tham Gia (Double-Dip)' },
    tag: { en: 'Double-Dip Warning', vi: 'Cảnh Báo Hưởng Kép' },
    summary: {
      en: 'Preferred collects 1x off the top AND splits remaining proceeds pro-rata. Never converts.',
      vi: 'Ưu đãi lấy trọn 1x vốn gốc trước VÀ tiếp tục chia phần dư theo tỷ lệ. Không bao giờ chuyển đổi.',
    },
  },
  {
    id: '2x-non-participating',
    title: { en: '2x Non-Participating', vi: '2x Không Tham Gia' },
    tag: { en: 'Structured 2x Multiple', vi: 'Bội Số Bảo Vệ 2x' },
    summary: {
      en: 'Preferred takes 2x preference until exit exceeds 2x post-money valuation.',
      vi: 'Ưu đãi giữ quyền nhận gấp 2x vốn cho tới khi định giá thoái vốn vượt 2x Post-Money.',
    },
  },
];

const DISCOUNT_CHOICES = [0, 10, 15, 20, 25, 30] as const;
const QUICK_EXIT_MILESTONES = [10_000_000, 25_000_000, 40_000_000, 50_000_000, 80_000_000, 120_000_000] as const;

const STAKEHOLDER_COLORS: Record<
  StakeholderId,
  { hex: string; barClass: string; dotClass: string }
> = {
  founders: {
    hex: '#1e3a5f',
    barClass: 'bg-[#1e3a5f]',
    dotClass: 'bg-[#1e3a5f]',
  },
  'safe-angels': {
    hex: '#b88940',
    barClass: 'bg-[#b88940]',
    dotClass: 'bg-[#b88940]',
  },
  'series-a': {
    hex: '#7f1d2d',
    barClass: 'bg-[#7f1d2d]',
    dotClass: 'bg-[#7f1d2d]',
  },
  'esop-pool': {
    hex: '#15803d',
    barClass: 'bg-[#15803d]',
    dotClass: 'bg-[#15803d]',
  },
};

function regimeLabel(regime: PayoutRegime, locale: Locale): { text: string; tone: string } {
  switch (regime) {
    case 'converted-to-common':
      return {
        text: locale === 'vi' ? 'Chuyển Đổi Phổ Thông' : 'Converted to Common',
        tone: 'border-[#15803d]/35 bg-[#15803d]/12 text-[#15803d] dark:text-[#4ade80]',
      };
    case 'participating-double-dip':
      return {
        text: locale === 'vi' ? 'Tham Gia Hưởng Kép' : 'Participating Double-Dip',
        tone: 'border-[#7f1d2d]/40 bg-[#7f1d2d]/12 text-[#7f1d2d] dark:text-[#fda4af]',
      };
    case 'preference-held':
      return {
        text: locale === 'vi' ? 'Giữ Quyền Ưu Đãi' : 'Preference Held',
        tone: 'border-[#b88940]/45 bg-[#b88940]/14 text-[#8a6122] dark:text-[#f0c987]',
      };
    case 'preference-underwater':
      return {
        text: locale === 'vi' ? 'Dưới Ngưỡng Ưu Đãi' : 'Preference Stack Only',
        tone: 'border-[#7f1d2d]/40 bg-[#7f1d2d]/12 text-[#7f1d2d] dark:text-[#fda4af]',
      };
    default:
      return {
        text: locale === 'vi' ? 'Phổ Thông Tỷ Lệ' : 'Common Pro-Rata',
        tone: 'border-[#1e3a5f]/30 bg-[#1e3a5f]/10 text-[#1e3a5f] dark:text-[#93c5fd]',
      };
  }
}

function CapTableWaterfallStudioInner({
  locale,
  currency,
  onExportMemo,
}: CapTableWaterfallStudioProps) {
  const [input, setInput] = useState<CapTableWaterfallInput>(() => ({
    ...DEFAULT_CAP_TABLE_INPUT,
  }));
  const [activePresetId, setActivePresetId] = useState<string>('vn-sg-series-a');
  const deferredInput = useDeferredValue(input);

  const result = useMemo(() => calculateCapTableWaterfall(deferredInput), [deferredInput]);

  const updateField = <K extends keyof CapTableWaterfallInput>(
    key: K,
    value: CapTableWaterfallInput[K]
  ) => {
    setActivePresetId('custom');
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (presetId: string) => {
    const found = DEAL_SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    startTransition(() => {
      setActivePresetId(found.id);
      setInput({ ...found.input });
    });
  };

  const handleReset = () => {
    startTransition(() => {
      setActivePresetId('vn-sg-series-a');
      setInput({ ...DEFAULT_CAP_TABLE_INPUT });
    });
  };

  const handleExport = () => {
    const md = exportCapTableMemo(result, locale);
    const filename = `veritas-cap-table-${input.liquidationPreference}-${Math.round(
      input.exitValuationUsd / 1_000_000
    )}m.md`;
    const toast =
      locale === 'vi'
        ? `Đã xuất báo cáo Cap-Table & Thác Thanh Khoản ${filename}`
        : `Exported M&A Cap-Table & Waterfall Memo ${filename}`;
    onExportMemo(filename, md, 'text/markdown', toast);
  };

  const foundersPayout = result.payouts.find((p) => p.id === 'founders')!;
  const safePayout = result.payouts.find((p) => p.id === 'safe-angels')!;
  const seriesAPayout = result.payouts.find((p) => p.id === 'series-a')!;
  const esopPayout = result.payouts.find((p) => p.id === 'esop-pool')!;

  // SVG Chart geometry (responsive 720x328 coordinate space)
  const svgW = 720;
  const svgH = 328;
  const padL = 62;
  const padR = 24;
  const padT = 24;
  const padB = 46;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const minExit = CAP_TABLE_RANGES.exitValuationUsd.min;
  const maxExit = CAP_TABLE_RANGES.exitValuationUsd.max;

  // Dynamic Y-max rounded up to clean $10M step so curves use full vertical canvas cleanly
  const rawMaxY = useMemo(() => {
    let peak = 30_000_000;
    for (const pt of result.curvePoints) {
      peak = Math.max(
        peak,
        pt.foundersUsd,
        pt.founders1xNonParticipatingUsd,
        pt.seriesAUsd,
        pt.safeAngelsUsd,
        pt.esopPoolUsd
      );
    }
    return Math.ceil(peak / 10_000_000) * 10_000_000;
  }, [result.curvePoints]);

  const xScale = (exitUsd: number) =>
    padL + ((exitUsd - minExit) / (maxExit - minExit)) * plotW;
  const yScale = (payoutUsd: number) => padT + plotH - (payoutUsd / rawMaxY) * plotH;

  const buildPath = (selector: (pt: (typeof result.curvePoints)[number]) => number) =>
    result.curvePoints
      .map(
        (pt, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${xScale(pt.exitValuationUsd).toFixed(1)} ${yScale(
            selector(pt)
          ).toFixed(1)}`
      )
      .join(' ');

  const foundersActivePath = buildPath((pt) => pt.foundersUsd);
  const founders1xNpPath = buildPath((pt) => pt.founders1xNonParticipatingUsd);
  const seriesAPath = buildPath((pt) => pt.seriesAUsd);
  const safePath = buildPath((pt) => pt.safeAngelsUsd);
  const esopPath = buildPath((pt) => pt.esopPoolUsd);

  // Shaded Founder Double-Dip Delta Polygon between 1x Non-Participating (upper) & 1x Participating (lower)
  const doubleDipBandPolygon = useMemo(() => {
    const upper = result.curvePoints.map(
      (pt) =>
        `${xScale(pt.exitValuationUsd).toFixed(1)},${yScale(
          pt.founders1xNonParticipatingUsd
        ).toFixed(1)}`
    );
    const lower = [...result.curvePoints]
      .reverse()
      .map(
        (pt) =>
          `${xScale(pt.exitValuationUsd).toFixed(1)},${yScale(
            pt.founders1xParticipatingUsd
          ).toFixed(1)}`
      );
    return [...upper, ...lower].join(' ');
  }, [result.curvePoints, rawMaxY]);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((frac) => Math.round(rawMaxY * frac));
  const xTicks = [5_000_000, 30_000_000, 60_000_000, 90_000_000, 120_000_000, 150_000_000];

  const activeExitX = xScale(input.exitValuationUsd);
  const seriesAInflectionInBounds =
    result.inflections.seriesAConversionInflectionUsd !== null &&
    result.inflections.seriesAConversionInflectionUsd >= minExit &&
    result.inflections.seriesAConversionInflectionUsd <= maxExit
      ? result.inflections.seriesAConversionInflectionUsd
      : null;

  const safeInflectionInBounds =
    result.inflections.safeConversionInflectionUsd !== null &&
    result.inflections.safeConversionInflectionUsd >= minExit &&
    result.inflections.safeConversionInflectionUsd <= maxExit
      ? result.inflections.safeConversionInflectionUsd
      : null;

  const formatPrimaryCurrency = (usd: number, vnd: number) =>
    currency === 'VND' ? formatVndCompact(vnd, locale) : formatUsdCompact(usd);
  const formatSecondaryCurrency = (usd: number, vnd: number) =>
    currency === 'VND' ? formatUsdCompact(usd) : formatVndCompact(vnd, locale);

  return (
    <section
      id="cap-table-studio"
      className="no-print border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 font-mono-legal text-[11px] uppercase tracking-[0.2em] text-[#1e3a5f] dark:text-[#93c5fd]">
              <WaterfallChartIcon className="h-3.5 w-3.5 shrink-0 text-[#b88940]" />
              <span>
                03 ·{' '}
                {locale === 'vi'
                  ? 'PHA LOÃNG CAP-TABLE M&A, SAFE POST-MONEY & THÁC THANH KHOẢN'
                  : 'CORPORATE M&A CAP-TABLE DILUTION, SAFE CONVERSION & EXIT WATERFALL'}
              </span>
            </div>
            <h2 className="font-editorial mt-2 text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
              {locale === 'vi'
                ? 'Phòng Mô Phỏng Cap-Table Series A, Chuyển Đổi SAFE & Ưu Đãi Thanh Khoản'
                : 'Startup M&A Cap-Table Dilution, Post-Money SAFE & Exit Waterfall Studio'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {locale === 'vi'
                ? 'Mô hình hóa chính xác điều khoản pháp lý M&A theo chuẩn YC Post-Money SAFE và NVCA Series A: tự động tính giá chuyển đổi min(Trần Định Giá, Chiết Khấu), làm mới quỹ ESOP tiền đầu tư, bảng sở hữu 100.00% và biểu đồ thác thanh khoản đa cổ đông từ $5M đến $150M.'
                : 'Model real venture-law deal mechanics under YC Post-Money SAFE and NVCA Series A term sheets: deterministic min(Cap Price, Discount Price) conversion, pre-money ESOP refresh, 100.00% post-round ownership, and a live $5M–$150M multi-stakeholder liquidation preference waterfall.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="reset-cap-table-btn"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[#b88940] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              <ResetIcon className="h-3.5 w-3.5" />
              <span>{locale === 'vi' ? 'Khôi Phục Mặc Định' : 'Reset Terms'}</span>
            </button>
            <button
              type="button"
              data-testid="export-cap-table-memo"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded bg-[#1e3a5f] px-3.5 py-2 text-xs font-semibold text-[#faf8f3] transition-colors hover:bg-[#7f1d2d] cursor-pointer"
            >
              <DownloadIcon className="h-3.5 w-3.5" />
              <span>
                {locale === 'vi' ? 'Xuất Memo Cap-Table (.MD)' : 'Export M&A Waterfall (.MD)'}
              </span>
            </button>
          </div>
        </div>

        {/* 3 Institutional Deal Scenario Presets */}
        <div
          className="mt-7 grid grid-cols-1 gap-3 md:grid-cols-3"
          role="group"
          aria-label={locale === 'vi' ? 'Kịch bản giao dịch M&A mẫu' : 'M&A Deal Scenario Presets'}
        >
          {DEAL_SCENARIO_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`preset-${preset.id}`}
                onClick={() => applyPreset(preset.id)}
                className={`rounded-lg border p-3.5 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#1e3a5f] bg-[#1e3a5f] text-[#faf8f3] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[#b88940]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] ${
                      isSelected ? 'text-[#e2ba74]' : 'text-[#7f1d2d] dark:text-[#fda4af]'
                    }`}
                  >
                    {preset.code}
                  </span>
                  <span
                    className={`font-mono-legal text-[9px] uppercase ${
                      isSelected ? 'text-[#faf8f3]/80' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {preset.input.liquidationPreference}
                  </span>
                </div>
                <div className="font-editorial mt-1 text-base font-semibold leading-snug">
                  {preset.title[locale]}
                </div>
                <div
                  className={`mt-1.5 font-mono-legal text-[10px] ${
                    isSelected ? 'text-[#faf8f3]/80' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {preset.subtitle[locale]}
                </div>
              </button>
            );
          })}
        </div>

        {/* Liquidation Preference Clause Toggle + Exit Valuation Control Bar */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Liquidation Preference 3-Way Clause Switcher */}
          <div className="rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)] p-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1e3a5f] dark:text-[#93c5fd]">
                <ScaleIcon className="h-4 w-4 text-[#b88940]" />
                <span>
                  {locale === 'vi'
                    ? 'Điều Khoản Ưu Đãi Thanh Khoản (Liquidation Preference)'
                    : 'Liquidation Preference Clause Structure'}
                </span>
              </div>
              <span className="font-mono-legal text-[10px] text-[var(--ink-muted)]">
                {locale === 'vi' ? 'Tổng tầng ưu đãi:' : 'Preference Stack:'}{' '}
                <strong className="text-[var(--ink-primary)]">
                  {formatUsdCompact(result.inflections.totalPreferenceStackUsd)}
                </strong>
              </span>
            </div>

            <div
              className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
              role="radiogroup"
              aria-label="Liquidation preference clause"
            >
              {CLAUSE_OPTIONS.map((opt) => {
                const active = input.liquidationPreference === opt.id;
                const activeTone =
                  opt.id === '1x-non-participating'
                    ? 'border-[#15803d] bg-[#15803d]/12 text-[#15803d] dark:text-[#4ade80]'
                    : opt.id === '1x-participating'
                    ? 'border-[#7f1d2d] bg-[#7f1d2d]/12 text-[#7f1d2d] dark:text-[#fda4af]'
                    : 'border-[#b88940] bg-[#b88940]/14 text-[#8a6122] dark:text-[#f0c987]';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`pref-${opt.id}`}
                    onClick={() => updateField('liquidationPreference', opt.id)}
                    className={`rounded-md border p-3 text-left transition-all cursor-pointer ${
                      active
                        ? `${activeTone} shadow-xs`
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:border-[var(--border-brass)]'
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">{opt.title[locale]}</div>
                    <div className="mt-0.5 font-mono-legal text-[10px] opacity-85">
                      {opt.tag[locale]}
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="mt-3 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
              {CLAUSE_OPTIONS.find((c) => c.id === input.liquidationPreference)?.summary[locale]}
            </p>
          </div>

          {/* Exit Valuation Slider ($5M - $150M) */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 lg:col-span-5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div>
                <label
                  htmlFor="exit-valuation-slider-input"
                  className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7f1d2d] dark:text-[#fda4af]"
                >
                  {locale === 'vi'
                    ? 'Định Giá Thoái Vốn M&A / IPO ($5M – $150M)'
                    : 'M&A / IPO Exit Valuation ($5M – $150M)'}
                </label>
                <div className="mt-1 flex flex-wrap items-baseline gap-2">
                  <span
                    data-testid="exit-valuation-display"
                    className="font-mono-legal text-2xl font-bold text-[var(--ink-primary)]"
                  >
                    {formatUsdCompact(input.exitValuationUsd)}
                  </span>
                  <span className="font-mono-legal text-xs text-[var(--ink-muted)]">
                    ({formatVndCompact(result.totalPayoutVnd, locale)})
                  </span>
                </div>
              </div>
              <span className="rounded border border-[var(--border-brass)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono-legal text-[10px] font-semibold text-[#1e3a5f] dark:text-[#93c5fd]">
                {(input.exitValuationUsd / result.conversion.seriesAPostMoneyUsd).toFixed(2)}x Post
              </span>
            </div>

            <div className="mt-3">
              <input
                id="exit-valuation-slider-input"
                data-testid="exit-valuation-slider"
                type="range"
                min={CAP_TABLE_RANGES.exitValuationUsd.min}
                max={CAP_TABLE_RANGES.exitValuationUsd.max}
                step={CAP_TABLE_RANGES.exitValuationUsd.step}
                value={input.exitValuationUsd}
                onChange={(e) => updateField('exitValuationUsd', Number(e.target.value))}
                className="w-full accent-[#7f1d2d] cursor-pointer"
              />
              <div className="mt-1 flex justify-between font-mono-legal text-[10px] text-[var(--ink-muted)]">
                <span>$5M</span>
                <span>$50M</span>
                <span>$100M</span>
                <span>$150M</span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {QUICK_EXIT_MILESTONES.map((val) => {
                const isCurr = input.exitValuationUsd === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => updateField('exitValuationUsd', val)}
                    className={`rounded border px-2 py-0.5 font-mono-legal text-[10px] font-medium transition-colors cursor-pointer ${
                      isCurr
                        ? 'border-[#1e3a5f] bg-[#1e3a5f] text-[#faf8f3]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[#b88940]'
                    }`}
                  >
                    ${val / 1_000_000}M
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Executive KPI Summary Strip */}
        <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {/* Card 1: Founder Exit Payout */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1e3a5f] dark:text-[#93c5fd]">
              {locale === 'vi' ? 'Tiền Thực Nhận Nhà Sáng Lập' : 'Founders Exit Payout'}
            </div>
            <div
              data-testid="founder-payout-usd"
              className="mt-1.5 font-mono-legal text-2xl font-bold text-[var(--ink-primary)]"
            >
              {formatUsdCompact(foundersPayout.payoutUsd)}
            </div>
            <div className="mt-0.5 font-mono-legal text-[11px] text-[var(--ink-muted)]">
              {formatVndCompact(foundersPayout.payoutVnd, locale)}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 font-mono-legal text-[10px]">
              <span className="text-[var(--ink-muted)]">
                {locale === 'vi' ? 'Tỷ trọng thoái vốn:' : 'Effective Exit %:'}
              </span>
              <span className="font-semibold text-[#1e3a5f] dark:text-[#93c5fd]">
                {foundersPayout.effectiveExitSharePct.toFixed(2)}% (vs{' '}
                {foundersPayout.ownershipPct.toFixed(2)}% cap)
              </span>
            </div>
          </div>

          {/* Card 2: Series A Investor Payout */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7f1d2d] dark:text-[#fda4af]">
              {locale === 'vi' ? 'Tiền Nhận Quỹ Series A' : 'Series A Investor Payout'}
            </div>
            <div
              data-testid="series-a-payout-usd"
              className="mt-1.5 font-mono-legal text-2xl font-bold text-[var(--ink-primary)]"
            >
              {formatUsdCompact(seriesAPayout.payoutUsd)}
            </div>
            <div className="mt-0.5 font-mono-legal text-[11px] text-[var(--ink-muted)]">
              {formatVndCompact(seriesAPayout.payoutVnd, locale)}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 font-mono-legal text-[10px]">
              <span className="text-[var(--ink-muted)]">MOIC:</span>
              <span className="font-semibold text-[#7f1d2d] dark:text-[#fda4af]">
                {seriesAPayout.moic?.toFixed(2)}x ({seriesAPayout.effectiveExitSharePct.toFixed(1)}%)
              </span>
            </div>
          </div>

          {/* Card 3: Preferred Conversion Inflection Point */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b88940]">
              {locale === 'vi' ? 'Điểm Bùng Nổ Chuyển Đổi Ưu Đãi' : 'Preferred Conversion Inflection'}
            </div>
            <div
              data-testid="conversion-inflection-value"
              className="mt-1.5 font-mono-legal text-xl font-bold text-[var(--ink-primary)]"
            >
              {result.inflections.seriesAConversionInflectionUsd !== null
                ? formatUsdCompact(result.inflections.seriesAConversionInflectionUsd)
                : locale === 'vi'
                ? 'Không Chuyển Đổi'
                : 'Never Converts'}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
              {result.inflections.safeConversionInflectionUsd !== null
                ? `${locale === 'vi' ? 'SAFE chuyển đổi tại' : 'SAFE converts @'} ${formatUsdCompact(
                    result.inflections.safeConversionInflectionUsd
                  )}`
                : locale === 'vi'
                ? 'Hưởng kép vĩnh viễn trên mọi mức thoái vốn'
                : 'Permanent participating double-dip'}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 font-mono-legal text-[10px]">
              <span className="text-[var(--ink-muted)]">
                {locale === 'vi' ? 'Trạng thái hiện tại:' : 'At Current Exit:'}
              </span>
              <span
                className={`font-semibold ${
                  result.inflections.seriesAConvertedAtExit
                    ? 'text-[#15803d] dark:text-[#4ade80]'
                    : 'text-[#7f1d2d] dark:text-[#fda4af]'
                }`}
              >
                {result.inflections.seriesAConvertedAtExit
                  ? locale === 'vi'
                    ? 'Đã Chuyển Phổ Thông'
                    : 'Converted to Common'
                  : input.liquidationPreference === '1x-participating'
                  ? locale === 'vi'
                    ? 'Hưởng Kép'
                    : 'Double-Dipping'
                  : locale === 'vi'
                  ? 'Giữ Ưu Đãi'
                  : 'Holding Preference'}
              </span>
            </div>
          </div>

          {/* Card 4: Founder Double-Dip Delta (1x Non-Part vs 1x Part) */}
          <div className="rounded-lg border border-[#7f1d2d]/35 bg-[#7f1d2d]/6 p-4">
            <div className="flex items-center gap-1.5 font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7f1d2d] dark:text-[#fda4af]">
              <AlertTriangleIcon className="h-3.5 w-3.5 shrink-0" />
              <span>
                {locale === 'vi' ? 'Thiệt Hại Double-Dip (1x Part)' : 'Double-Dip Delta (1x Part)'}
              </span>
            </div>
            <div
              data-testid="founder-double-dip-delta"
              className="mt-1.5 font-mono-legal text-2xl font-bold text-[#7f1d2d] dark:text-[#fda4af]"
            >
              {formatUsdCompact(result.deltaComparison.founderDoubleDipDeltaUsd)}
            </div>
            <div className="mt-0.5 font-mono-legal text-[11px] text-[#7f1d2d]/85 dark:text-[#fda4af]/85">
              {formatVndCompact(result.deltaComparison.founderDoubleDipDeltaVnd, locale)}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-[#7f1d2d]/20 pt-2 font-mono-legal text-[10px]">
              <span className="text-[var(--ink-secondary)]">
                {locale === 'vi' ? 'Nhà đầu tư hưởng thêm:' : 'Investor Extra Capture:'}
              </span>
              <span className="font-semibold text-[#7f1d2d] dark:text-[#fda4af]">
                +{formatUsdCompact(result.deltaComparison.investorDoubleDipGainUsd)}
              </span>
            </div>
          </div>
        </div>

        {/* Main 12-Column Workbench: Left Deal Term Sliders (5 cols) | Right SVG Waterfall & Cap-Table (7 cols) */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Deal Term Parameters (SAFE + Series A + Post-Round Cap Table) */}
          <div className="space-y-4 lg:col-span-5 min-w-0">
            {/* Post-Money SAFE Parameters */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono-legal text-[11px] font-semibold uppercase tracking-[0.14em] text-[#b88940]">
                  {locale === 'vi'
                    ? '01 · Vòng Pre-Seed / Seed Post-Money SAFE'
                    : '01 · Pre-Seed / Seed Post-Money SAFE'}
                </h3>
                <span
                  data-testid="safe-conversion-mechanism-badge"
                  className={`shrink-0 whitespace-nowrap rounded border px-2 py-0.5 font-mono-legal text-[9px] font-semibold uppercase ${
                    result.conversion.mechanism === 'valuation-cap'
                      ? 'border-[#1e3a5f]/35 bg-[#1e3a5f]/10 text-[#1e3a5f] dark:text-[#93c5fd]'
                      : 'border-[#b88940]/45 bg-[#b88940]/15 text-[#8a6122] dark:text-[#f0c987]'
                  }`}
                >
                  {result.conversion.mechanism === 'valuation-cap'
                    ? locale === 'vi'
                      ? 'Trần Định Giá Thắng'
                      : 'Cap Price Applied'
                    : locale === 'vi'
                    ? 'Chiết Khấu Thắng'
                    : 'Discount Applied'}
                </span>
              </div>

              <div className="mt-3.5 space-y-3.5">
                {/* SAFE Investment */}
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="safe-investment-input" className="text-[var(--ink-secondary)]">
                      {locale === 'vi' ? 'Tổng Vốn SAFE ($500K – $3M)' : 'SAFE Principal ($500K – $3M)'}
                    </label>
                    <span className="font-mono-legal font-semibold text-[var(--ink-primary)]">
                      {formatUsdCompact(input.safeInvestmentUsd)}
                    </span>
                  </div>
                  <input
                    id="safe-investment-input"
                    data-testid="safe-investment-slider"
                    type="range"
                    min={CAP_TABLE_RANGES.safeInvestmentUsd.min}
                    max={CAP_TABLE_RANGES.safeInvestmentUsd.max}
                    step={CAP_TABLE_RANGES.safeInvestmentUsd.step}
                    value={input.safeInvestmentUsd}
                    onChange={(e) => updateField('safeInvestmentUsd', Number(e.target.value))}
                    className="mt-1 w-full accent-[#b88940] cursor-pointer"
                  />
                </div>

                {/* SAFE Valuation Cap */}
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="safe-cap-input" className="text-[var(--ink-secondary)]">
                      {locale === 'vi'
                        ? 'Trần Định Giá Post-Money ($5M – $20M)'
                        : 'Post-Money Valuation Cap ($5M – $20M)'}
                    </label>
                    <span className="font-mono-legal font-semibold text-[var(--ink-primary)]">
                      {formatUsdCompact(input.safeValuationCapUsd)}
                    </span>
                  </div>
                  <input
                    id="safe-cap-input"
                    data-testid="safe-cap-slider"
                    type="range"
                    min={CAP_TABLE_RANGES.safeValuationCapUsd.min}
                    max={CAP_TABLE_RANGES.safeValuationCapUsd.max}
                    step={CAP_TABLE_RANGES.safeValuationCapUsd.step}
                    value={input.safeValuationCapUsd}
                    onChange={(e) => updateField('safeValuationCapUsd', Number(e.target.value))}
                    className="mt-1 w-full accent-[#b88940] cursor-pointer"
                  />
                </div>

                {/* SAFE Discount Pills */}
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--ink-secondary)]">
                      {locale === 'vi' ? 'Tỷ Lệ Chiết Khấu SAFE' : 'SAFE Discount Rate'}
                    </span>
                    <span className="font-mono-legal font-semibold text-[var(--ink-primary)]">
                      {input.safeDiscountPct}%
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-6 gap-1.5">
                    {DISCOUNT_CHOICES.map((disc) => (
                      <button
                        key={disc}
                        type="button"
                        data-testid={`safe-discount-${disc}`}
                        onClick={() => updateField('safeDiscountPct', disc)}
                        className={`rounded border py-1 font-mono-legal text-[10px] font-semibold transition-colors cursor-pointer ${
                          input.safeDiscountPct === disc
                            ? 'border-[#b88940] bg-[#b88940] text-[#0c0d10]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[#b88940]'
                        }`}
                      >
                        {disc}%
                      </button>
                    ))}
                  </div>
                </div>

                {/* SAFE Price Parity Box: min(capPrice, discountPrice) */}
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono-legal text-[10px]">
                  <div className="flex items-center justify-between text-[var(--ink-muted)]">
                    <span>min(CapPrice, DiscountPrice)</span>
                    <span className="font-semibold text-[#15803d] dark:text-[#4ade80]">
                      ${result.conversion.conversionPricePerShareUsd.toFixed(4)}/sh
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-1.5">
                    <div>
                      <span className="text-[var(--ink-muted)]">Cap Price: </span>
                      <strong
                        className={
                          result.conversion.mechanism === 'valuation-cap'
                            ? 'text-[#1e3a5f] dark:text-[#93c5fd] underline'
                            : 'text-[var(--ink-secondary)]'
                        }
                      >
                        ${result.conversion.capPricePerShareUsd.toFixed(4)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[var(--ink-muted)]">Disc Price: </span>
                      <strong
                        className={
                          result.conversion.mechanism === 'discount-rate'
                            ? 'text-[#b88940] underline'
                            : 'text-[var(--ink-secondary)]'
                        }
                      >
                        ${result.conversion.discountPricePerShareUsd.toFixed(4)}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Series A Priced Round Parameters */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono-legal text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1e3a5f] dark:text-[#93c5fd]">
                  {locale === 'vi'
                    ? '02 · Vòng Gọi Vốn Series A & Làm Mới ESOP'
                    : '02 · Series A Priced Round & ESOP Refresh'}
                </h3>
                <span className="font-mono-legal text-[10px] font-semibold text-[var(--ink-primary)]">
                  Post: {formatUsdCompact(result.conversion.seriesAPostMoneyUsd)}
                </span>
              </div>

              <div className="mt-3.5 space-y-3.5">
                {/* Series A Investment */}
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="series-a-investment-input" className="text-[var(--ink-secondary)]">
                      {locale === 'vi' ? 'Vốn Đầu Tư Series A ($3M – $15M)' : 'Series A New Money ($3M – $15M)'}
                    </label>
                    <span className="font-mono-legal font-semibold text-[var(--ink-primary)]">
                      {formatUsdCompact(input.seriesAInvestmentUsd)}
                    </span>
                  </div>
                  <input
                    id="series-a-investment-input"
                    data-testid="series-a-investment-slider"
                    type="range"
                    min={CAP_TABLE_RANGES.seriesAInvestmentUsd.min}
                    max={CAP_TABLE_RANGES.seriesAInvestmentUsd.max}
                    step={CAP_TABLE_RANGES.seriesAInvestmentUsd.step}
                    value={input.seriesAInvestmentUsd}
                    onChange={(e) => updateField('seriesAInvestmentUsd', Number(e.target.value))}
                    className="mt-1 w-full accent-[#1e3a5f] cursor-pointer"
                  />
                </div>

                {/* Series A Pre-Money Valuation */}
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="series-a-premoney-input" className="text-[var(--ink-secondary)]">
                      {locale === 'vi'
                        ? 'Định Giá Pre-Money ($15M – $60M)'
                        : 'Series A Pre-Money ($15M – $60M)'}
                    </label>
                    <span className="font-mono-legal font-semibold text-[var(--ink-primary)]">
                      {formatUsdCompact(input.seriesAPreMoneyUsd)}
                    </span>
                  </div>
                  <input
                    id="series-a-premoney-input"
                    data-testid="series-a-premoney-slider"
                    type="range"
                    min={CAP_TABLE_RANGES.seriesAPreMoneyUsd.min}
                    max={CAP_TABLE_RANGES.seriesAPreMoneyUsd.max}
                    step={CAP_TABLE_RANGES.seriesAPreMoneyUsd.step}
                    value={input.seriesAPreMoneyUsd}
                    onChange={(e) => updateField('seriesAPreMoneyUsd', Number(e.target.value))}
                    className="mt-1 w-full accent-[#1e3a5f] cursor-pointer"
                  />
                </div>

                {/* Employee Option Pool Refresh */}
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="esop-pool-input" className="text-[var(--ink-secondary)]">
                      {locale === 'vi'
                        ? 'Làm Mới Quỹ ESOP Sau Series A (10% – 15%)'
                        : 'Post-Series A ESOP Refresh (10% – 15%)'}
                    </label>
                    <span className="font-mono-legal font-semibold text-[#15803d] dark:text-[#4ade80]">
                      {input.esopPoolRefreshPct.toFixed(1)}%
                    </span>
                  </div>
                  <input
                    id="esop-pool-input"
                    data-testid="esop-pool-slider"
                    type="range"
                    min={CAP_TABLE_RANGES.esopPoolRefreshPct.min}
                    max={CAP_TABLE_RANGES.esopPoolRefreshPct.max}
                    step={CAP_TABLE_RANGES.esopPoolRefreshPct.step}
                    value={input.esopPoolRefreshPct}
                    onChange={(e) => updateField('esopPoolRefreshPct', Number(e.target.value))}
                    className="mt-1 w-full accent-[#15803d] cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono-legal text-[10px]">
                  <div>
                    <div className="text-[var(--ink-muted)]">Series A Price</div>
                    <div className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                      ${result.conversion.seriesAPricePerShareUsd.toFixed(4)}/sh
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--ink-muted)]">
                      {locale === 'vi' ? 'Pre-Money Thực Sau ESOP' : 'Eff. Pre-Money ex-ESOP'}
                    </div>
                    <div className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                      {formatUsdCompact(result.conversion.effectivePreMoneyForExistingUsd)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Post-Series A Ownership Bar (Strictly 100.00%) */}
            <div className="rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1e3a5f] dark:text-[#93c5fd]">
                  {locale === 'vi'
                    ? 'Cơ Cấu Sở Hữu Sau Series A (Fully Diluted)'
                    : 'Post-Series A Ownership (Fully Diluted)'}
                </span>
                <span
                  data-testid="cap-table-sum-pct"
                  className="inline-flex items-center gap-1 rounded bg-[#15803d]/12 px-2 py-0.5 font-mono-legal text-[10px] font-bold text-[#15803d] dark:text-[#4ade80]"
                >
                  <CheckIcon className="h-3 w-3" />
                  <span>{result.ownershipSumPct.toFixed(2)}%</span>
                </span>
              </div>

              {/* Stacked Bar */}
              <div
                className="mt-3 flex h-4 w-full overflow-hidden rounded-sm border border-[var(--border-subtle)]"
                aria-label="Post-Series A ownership distribution"
              >
                {result.capTable.map((row) => (
                  <div
                    key={row.id}
                    style={{ width: `${row.ownershipPct}%` }}
                    title={`${row.label[locale]}: ${row.ownershipPct.toFixed(2)}%`}
                    className={`${STAKEHOLDER_COLORS[row.id].barClass} transition-all duration-300`}
                  />
                ))}
              </div>

              {/* Ownership Grid */}
              <div className="mt-3 grid grid-cols-2 gap-2">
                {result.capTable.map((row) => (
                  <div
                    key={row.id}
                    data-testid={`cap-row-${row.id}`}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-xs ${STAKEHOLDER_COLORS[row.id].dotClass}`}
                      />
                      <span>{row.label[locale]}</span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between gap-1 font-mono-legal">
                      <span className="text-sm font-bold text-[var(--ink-primary)]">
                        {row.ownershipPct.toFixed(2)}%
                      </span>
                      <span className="text-[10px] text-[var(--ink-muted)]">
                        {formatPrimaryCurrency(
                          row.impliedPostMoneyValueUsd,
                          row.impliedPostMoneyValueVnd
                        )}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono-legal text-[9px] text-[var(--ink-muted)] leading-snug">
                      {row.shares.toLocaleString('en-US')} sh · {row.shareClass[locale]}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Archival Parchment SVG Multi-Stakeholder Exit Waterfall Curve + Payout Ledger */}
          <div className="lg:col-span-7 flex flex-col gap-4 min-w-0">
            {/* SVG Exit Payout Waterfall Curve Card */}
            <div className="contract-paper rounded-lg border border-[#b88940]/45 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[#1e3a5f] pb-3">
                <div>
                  <div className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.15em] text-[#1e3a5f]">
                    VERITAS M&amp;A WATERFALL ENGINE · $5M → $150M EXIT CURVE
                  </div>
                  <h3 className="font-editorial mt-0.5 text-xl font-bold text-[#141a24]">
                    {locale === 'vi'
                      ? 'Biểu Đồ Thác Thanh Khoản Đa Cổ Đông & Khoảng Chênh Double-Dip'
                      : 'Multi-Stakeholder Exit Payout Waterfall & Double-Dip Delta Curve'}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 rounded border border-[#7f1d2d]/30 bg-[#fde8ec] px-2 py-0.5 font-mono-legal text-[10px] font-semibold text-[#7f1d2d]">
                  {input.liquidationPreference === '1x-non-participating'
                    ? '1x Non-Participating'
                    : input.liquidationPreference === '1x-participating'
                    ? '1x Participating (Double-Dip)'
                    : '2x Non-Participating'}
                </span>
              </div>

              {/* Legend */}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono-legal text-[10px] text-[#434b59]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-4 bg-[#1e3a5f]" />
                  <span>{locale === 'vi' ? 'Founders (Hiện tại)' : 'Founders (Active)'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#15803d]" />
                  <span>{locale === 'vi' ? 'Founders 1x NP Chuẩn' : 'Founders 1x NP Baseline'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-4 bg-[#7f1d2d]" />
                  <span>Series A</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-4 bg-[#b88940]" />
                  <span>SAFE Angels</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-3.5 rounded-xs border border-[#7f1d2d]/40 bg-[#7f1d2d]/15" />
                  <span>
                    {locale === 'vi'
                      ? 'Vùng Mất Mát Double-Dip (1x NP vs 1x Part)'
                      : 'Double-Dip Founder Delta Band'}
                  </span>
                </span>
              </div>

              {/* Responsive Inline SVG Chart (Zero External Chart Libraries, Zero innerHTML) */}
              <div className="mt-3 rounded border border-[#ded7c7] bg-[#ffffff] p-2 sm:p-3">
                <svg
                  data-testid="waterfall-svg-chart"
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  role="img"
                  aria-label={
                    locale === 'vi'
                      ? 'Biểu đồ thác thanh khoản cổ đông từ 5 triệu đến 150 triệu USD'
                      : 'Multi-stakeholder exit payout waterfall curve from $5M to $150M'
                  }
                  className="h-auto w-full select-none"
                >
                  {/* Horizontal Gridlines & Y-Axis Labels */}
                  {yTicks.map((tick) => {
                    const y = yScale(tick);
                    return (
                      <g key={tick}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={svgW - padR}
                          y2={y}
                          stroke="#e6dfd0"
                          strokeWidth="1"
                        />
                        <text
                          x={padL - 8}
                          y={y + 3.5}
                          textAnchor="end"
                          fill="#5b6270"
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          ${Math.round(tick / 1_000_000)}M
                        </text>
                      </g>
                    );
                  })}

                  {/* X-Axis Baseline & Ticks */}
                  <line
                    x1={padL}
                    y1={padT + plotH}
                    x2={svgW - padR}
                    y2={padT + plotH}
                    stroke="#1e3a5f"
                    strokeWidth="1.2"
                  />
                  {xTicks.map((tick) => {
                    const x = xScale(tick);
                    return (
                      <g key={tick}>
                        <line
                          x1={x}
                          y1={padT + plotH}
                          x2={x}
                          y2={padT + plotH + 5}
                          stroke="#1e3a5f"
                          strokeWidth="1"
                        />
                        <text
                          x={x}
                          y={padT + plotH + 18}
                          textAnchor="middle"
                          fill="#434b59"
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          ${tick / 1_000_000}M
                        </text>
                      </g>
                    );
                  })}

                  {/* Axis Captions */}
                  <text
                    x={padL + plotW / 2}
                    y={svgH - 6}
                    textAnchor="middle"
                    fill="#1e3a5f"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {locale === 'vi'
                      ? 'ĐỊNH GIÁ THOÁI VỐN M&A / IPO (USD)'
                      : 'EXIT VALUATION (USD · $5M → $150M)'}
                  </text>

                  {/* Shaded Founder Double-Dip Delta Band (1x Non-Part vs 1x Participating) */}
                  <polygon
                    data-testid="double-dip-delta-band"
                    points={doubleDipBandPolygon}
                    fill="#7f1d2d"
                    fillOpacity="0.14"
                  />

                  {/* SAFE Conversion Inflection Line */}
                  {safeInflectionInBounds !== null && (
                    <g>
                      <line
                        x1={xScale(safeInflectionInBounds)}
                        y1={padT}
                        x2={xScale(safeInflectionInBounds)}
                        y2={padT + plotH}
                        stroke="#b88940"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={xScale(safeInflectionInBounds) + 4}
                        y={padT + 11}
                        fill="#8a6122"
                        fontSize="9"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        SAFE→Com {formatUsdCompact(safeInflectionInBounds)}
                      </text>
                    </g>
                  )}

                  {/* Series A Conversion Inflection Line */}
                  {seriesAInflectionInBounds !== null && (
                    <g data-testid="series-a-inflection-marker">
                      <line
                        x1={xScale(seriesAInflectionInBounds)}
                        y1={padT}
                        x2={xScale(seriesAInflectionInBounds)}
                        y2={padT + plotH}
                        stroke="#15803d"
                        strokeWidth="1.2"
                        strokeDasharray="4 3"
                      />
                      <rect
                        x={Math.min(xScale(seriesAInflectionInBounds) - 4, svgW - padR - 118)}
                        y={padT + 20}
                        width="116"
                        height="16"
                        rx="2"
                        fill="#dcfce7"
                        stroke="#15803d"
                        strokeWidth="0.7"
                      />
                      <text
                        x={Math.min(xScale(seriesAInflectionInBounds) + 2, svgW - padR - 112)}
                        y={padT + 31}
                        fill="#14532d"
                        fontSize="9"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        Ser.A→Com {formatUsdCompact(seriesAInflectionInBounds)}
                      </text>
                    </g>
                  )}

                  {/* ESOP Pool Curve */}
                  <path
                    d={esopPath}
                    fill="none"
                    stroke="#15803d"
                    strokeWidth="1.5"
                    strokeOpacity="0.65"
                  />

                  {/* SAFE Angels Curve */}
                  <path
                    d={safePath}
                    fill="none"
                    stroke="#b88940"
                    strokeWidth="2.1"
                  />

                  {/* Series A Investors Curve */}
                  <path
                    d={seriesAPath}
                    fill="none"
                    stroke="#7f1d2d"
                    strokeWidth="2.4"
                  />

                  {/* Founders 1x Non-Participating Reference Curve (dashed emerald) */}
                  <path
                    data-testid="founders-1x-np-reference-curve"
                    d={founders1xNpPath}
                    fill="none"
                    stroke="#15803d"
                    strokeWidth="1.7"
                    strokeDasharray="5 4"
                  />

                  {/* Founders Active Curve (solid Judicial Navy) */}
                  <path
                    data-testid="founders-active-curve"
                    d={foundersActivePath}
                    fill="none"
                    stroke="#1e3a5f"
                    strokeWidth="2.9"
                  />

                  {/* Active Exit Valuation Vertical Crosshair */}
                  <line
                    data-testid="active-exit-crosshair"
                    x1={activeExitX}
                    y1={padT}
                    x2={activeExitX}
                    y2={padT + plotH}
                    stroke="#b88940"
                    strokeWidth="1.5"
                  />

                  {/* Active Exit Nodes */}
                  <circle
                    cx={activeExitX}
                    cy={yScale(foundersPayout.payoutUsd)}
                    r="5"
                    fill="#1e3a5f"
                    stroke="#ffffff"
                    strokeWidth="1.8"
                  />
                  <circle
                    cx={activeExitX}
                    cy={yScale(seriesAPayout.payoutUsd)}
                    r="4.5"
                    fill="#7f1d2d"
                    stroke="#ffffff"
                    strokeWidth="1.6"
                  />
                  <circle
                    cx={activeExitX}
                    cy={yScale(safePayout.payoutUsd)}
                    r="4"
                    fill="#b88940"
                    stroke="#ffffff"
                    strokeWidth="1.4"
                  />
                  <circle
                    cx={activeExitX}
                    cy={yScale(esopPayout.payoutUsd)}
                    r="3.5"
                    fill="#15803d"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                  />

                  {/* Active Exit Pill Label */}
                  <g
                    transform={`translate(${Math.min(
                      Math.max(activeExitX - 38, padL),
                      svgW - padR - 78
                    )}, ${padT - 18})`}
                  >
                    <rect width="78" height="16" rx="3" fill="#1e3a5f" />
                    <text
                      x="39"
                      y="11"
                      textAnchor="middle"
                      fill="#faf8f3"
                      fontSize="9"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      Exit {formatUsdCompact(input.exitValuationUsd)}
                    </text>
                  </g>
                </svg>
              </div>

              {/* Advisory Note Strip */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#434b59]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0 text-[#1e3a5f]" />
                  <span>
                    {locale === 'vi'
                      ? `Tỷ giá quy đổi cố định: 1 USD = ${result.usdVndRate.toLocaleString('vi-VN')} VNĐ · Tổng phân bổ khớp 100.00% giá trị thoái vốn.`
                      : `Fixed FX reference: 1 USD = ${result.usdVndRate.toLocaleString('en-US')} VND · Payouts strictly conserve 100.00% of exit proceeds.`}
                  </span>
                </span>
              </div>
            </div>

            {/* Detailed Exit Payout Waterfall Ledger Table (USD & VND) */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1e3a5f] dark:text-[#93c5fd]">
                  {locale === 'vi'
                    ? `Bảng Phân Bổ Thác Thanh Khoản Tại Mốc ${formatUsdCompact(input.exitValuationUsd)}`
                    : `Exit Liquidation Waterfall Breakdown @ ${formatUsdCompact(input.exitValuationUsd)}`}
                </h3>
                <span className="font-mono-legal text-[10px] text-[var(--ink-muted)]">
                  {locale === 'vi' ? 'Hiển thị song song USD & VNĐ' : 'Dual USD & VND Ledger'}
                </span>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] font-mono-legal text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                      <th className="py-2 pr-3">{locale === 'vi' ? 'Cổ Đông' : 'Stakeholder'}</th>
                      <th className="py-2 px-2 text-right">{locale === 'vi' ? 'Cap %' : 'Cap %'}</th>
                      <th className="py-2 px-2 text-right">
                        {locale === 'vi' ? 'Thực Nhận (USD)' : 'Payout (USD)'}
                      </th>
                      <th className="py-2 px-2 text-right">
                        {locale === 'vi' ? 'Thực Nhận (VNĐ)' : 'Payout (VND)'}
                      </th>
                      <th className="py-2 px-2 text-right">MOIC</th>
                      <th className="py-2 pl-2 text-right">
                        {locale === 'vi' ? 'Cơ Chế' : 'Waterfall Regime'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {result.payouts.map((row) => {
                      const badge = regimeLabel(row.regime, locale);
                      return (
                        <tr
                          key={row.id}
                          data-testid={`waterfall-row-${row.id}`}
                          className="hover:bg-[var(--bg-canvas)]/70"
                        >
                          <td className="py-2.5 pr-3">
                            <div className="flex items-center gap-2 font-semibold text-[var(--ink-primary)]">
                              <span
                                className={`h-2.5 w-2.5 shrink-0 rounded-xs ${STAKEHOLDER_COLORS[row.id].dotClass}`}
                              />
                              <span>{row.label[locale]}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono-legal text-[var(--ink-secondary)]">
                            {row.ownershipPct.toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono-legal font-bold text-[var(--ink-primary)]">
                            {formatUsdCompact(row.payoutUsd)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono-legal text-[11px] text-[var(--ink-secondary)]">
                            {formatVndCompact(row.payoutVnd, locale)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono-legal font-semibold text-[#1e3a5f] dark:text-[#93c5fd]">
                            {row.moic !== null ? `${row.moic.toFixed(2)}x` : '—'}
                          </td>
                          <td className="py-2.5 pl-2 text-right">
                            <span
                              className={`inline-block whitespace-nowrap rounded border px-1.5 py-0.5 font-mono-legal text-[9px] font-semibold ${badge.tone}`}
                            >
                              {badge.text}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-[var(--border-brass)] font-mono-legal text-xs font-bold text-[var(--ink-primary)]">
                      <td className="pt-2.5 pr-3">
                        {locale === 'vi' ? 'Tổng Cộng (100.00%)' : 'Total Proceeds (100.00%)'}
                      </td>
                      <td className="pt-2.5 px-2 text-right">{result.ownershipSumPct.toFixed(2)}%</td>
                      <td className="pt-2.5 px-2 text-right">
                        {formatUsdCompact(result.totalPayoutUsd)}
                      </td>
                      <td className="pt-2.5 px-2 text-right text-[11px]">
                        {formatVndCompact(result.totalPayoutVnd, locale)}
                      </td>
                      <td className="pt-2.5 px-2 text-right">—</td>
                      <td className="pt-2.5 pl-2 text-right text-[10px] text-[#15803d] dark:text-[#4ade80]">
                        {formatSecondaryCurrency(result.totalPayoutUsd, result.totalPayoutVnd)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export const CapTableWaterfallStudio = memo(CapTableWaterfallStudioInner);
export default CapTableWaterfallStudio;
