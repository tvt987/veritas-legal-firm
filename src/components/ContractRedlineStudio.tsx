import { Fragment, startTransition, useDeferredValue, useMemo, useState } from 'react';
import type { Locale, RedlineClauseId, RedlinePosture } from '../types/legal';
import {
  compareContractClause,
  exportRedlineMemo,
  getRedlineClauseById,
  REDLINE_CLAUSE_TEMPLATES,
} from '../engines/contractRedlineEngine';
import {
  AlertTriangleIcon,
  CheckIcon,
  CopyIcon,
  DiffCompareIcon,
  DocumentIcon,
  DownloadIcon,
  ResetIcon,
  ScaleIcon,
  ShieldCheckIcon,
} from './Icons';

interface ContractRedlineStudioProps {
  locale: Locale;
  onExportMemo: (filename: string, content: string, mimeType: string, toastText: string) => void;
}

const POSTURE_OPTIONS: {
  id: RedlinePosture;
  label: { en: string; vi: string };
  sublabel: { en: string; vi: string };
}[] = [
  {
    id: 'vendor-standard',
    label: { en: 'Vendor-Favorable Standard', vi: 'Chuẩn Thiên Bên Bán' },
    sublabel: { en: 'Unredlined Baseline', vi: 'Bản Gốc Đối Tác' },
  },
  {
    id: 'balanced-commercial',
    label: { en: 'Balanced Commercial', vi: 'Thương Mại Cân Bằng' },
    sublabel: { en: 'Market-Standard Mutual', vi: 'Chuẩn Song Phương' },
  },
  {
    id: 'client-protective',
    label: { en: 'Client-Protective Redline', vi: 'Redline Bảo Vệ Khách Hàng' },
    sublabel: { en: 'Institutional Shield', vi: 'Lá Chắn Định Chế' },
  },
];

export function ContractRedlineStudio({ locale, onExportMemo }: ContractRedlineStudioProps) {
  const [selectedClauseId, setSelectedClauseId] = useState<RedlineClauseId>(
    'decree-13-cross-border'
  );
  const [posture, setPosture] = useState<RedlinePosture>('vendor-standard');
  const [customDraft, setCustomDraft] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'markup' | 'clean'>('markup');
  const [copiedClean, setCopiedClean] = useState<boolean>(false);

  const activeTemplate = useMemo(
    () => getRedlineClauseById(selectedClauseId),
    [selectedClauseId]
  );

  const activeProposedText = customDraft ?? activeTemplate.postures[posture];
  const deferredClauseId = useDeferredValue(selectedClauseId);
  const deferredPosture = useDeferredValue(posture);
  const deferredProposedText = useDeferredValue(activeProposedText);

  const comparison = useMemo(() => {
    const tmpl = getRedlineClauseById(deferredClauseId);
    return compareContractClause({
      clauseId: deferredClauseId,
      posture: deferredPosture,
      baselineText: tmpl.postures['vendor-standard'],
      proposedText: deferredProposedText,
    });
  }, [deferredClauseId, deferredPosture, deferredProposedText]);

  const handleSelectClause = (id: RedlineClauseId) => {
    startTransition(() => {
      setSelectedClauseId(id);
      setCustomDraft(null);
    });
  };

  const handleSelectPosture = (nextPosture: RedlinePosture) => {
    startTransition(() => {
      setPosture(nextPosture);
      setCustomDraft(null);
    });
  };

  const handleExport = (format: 'md' | 'txt') => {
    const content = exportRedlineMemo(comparison, format, locale);
    const filename = `${activeTemplate.code.toLowerCase()}-${posture}-redline.${format}`;
    const mime = format === 'md' ? 'text/markdown' : 'text/plain';
    const toast =
      locale === 'vi'
        ? `Đã xuất bản đối chiếu Redline ${filename}`
        : `Exported contract redline memo ${filename}`;
    onExportMemo(filename, content, mime, toast);
  };

  const handleCopyClean = async () => {
    try {
      await navigator.clipboard.writeText(comparison.proposedText);
      setCopiedClean(true);
      window.setTimeout(() => setCopiedClean(false), 2000);
    } catch {
      setCopiedClean(false);
    }
  };

  const exposureScore = comparison.proposedRisk.exposureScore;
  const exposureLevel = comparison.proposedRisk.exposureLevel;
  const exposureTone =
    exposureLevel === 'low'
      ? {
          ring: '#15803d',
          badge: 'border-[#15803d]/35 bg-[#15803d]/12 text-[#15803d] dark:text-[#4ade80]',
          label: locale === 'vi' ? 'PHƠI NHIỄM THẤP · ĐÃ BẢO VỆ' : 'LOW EXPOSURE · PROTECTED',
        }
      : exposureLevel === 'moderate'
      ? {
          ring: '#b88940',
          badge: 'border-[#b88940]/40 bg-[#b88940]/14 text-[#9f732e] dark:text-[#e2ba74]',
          label: locale === 'vi' ? 'RỦI RO TRUNG BÌNH' : 'MODERATE EXPOSURE',
        }
      : exposureLevel === 'high'
      ? {
          ring: '#b45309',
          badge: 'border-[#b45309]/40 bg-[#b45309]/12 text-[#b45309] dark:text-[#fbbf24]',
          label: locale === 'vi' ? 'PHƠI NHIỄM CAO · CẦN REDLINE' : 'HIGH EXPOSURE · REDLINE',
        }
      : {
          ring: '#7f1d2d',
          badge: 'border-[#7f1d2d]/40 bg-[#7f1d2d]/12 text-[#7f1d2d] dark:text-[#fda4af]',
          label: locale === 'vi' ? 'RỦI RO NGHIÊM TRỌNG' : 'CRITICAL EXPOSURE',
        };

  const gaugeRadius = 34;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCirc * (1 - exposureScore / 100);

  return (
    <section
      id="redline-studio"
      className="no-print border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 py-14 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 font-mono-legal text-[11px] uppercase tracking-[0.2em] text-[#7f1d2d] dark:text-[#f43f5e]">
              <DiffCompareIcon className="h-3.5 w-3.5 shrink-0" />
              <span>
                02 ·{' '}
                {locale === 'vi'
                  ? 'ĐỐI CHIẾU REDLINE & CHẤM ĐIỂM RỦI RO NGHỊ ĐỊNH 13'
                  : 'SIDE-BY-SIDE CONTRACT REDLINE & DECREE 13 RISK SCORER'}
              </span>
            </div>
            <h2 className="font-editorial mt-2 text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
              {locale === 'vi'
                ? 'Phòng Thẩm Định Redline Điều Khoản & Trích Dẫn Nghị Định 13/2023'
                : 'Contract Clause Redline Diff & Decree 13/2023 Risk Engine'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {locale === 'vi'
                ? 'So sánh từng từ bằng thuật toán LCS thuần React (không dùng innerHTML) trên 5 điều khoản thương mại trọng yếu, chuyển đổi lập trường đàm phán hoặc dán điều khoản tùy chỉnh để đo lường mức phơi nhiễm rủi ro và trích dẫn Điều 23–25 Nghị định 13/2023/NĐ-CP.'
                : 'Deterministic word-level LCS redline engine rendered purely with React JSX spans across 5 high-stakes commercial clauses. Switch negotiation postures or paste any custom clause to audit live Risk Exposure (0–100) and Vietnam Decree 13/2023/ND-CP statutory citations.'}
            </p>
          </div>

          {/* 1-Click Export Toolbar */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="export-redline-md"
              onClick={() => handleExport('md')}
              className="inline-flex items-center gap-1.5 rounded bg-[#1e3a5f] px-3.5 py-2 text-xs font-semibold text-[#faf8f3] transition-colors hover:bg-[#7f1d2d] cursor-pointer"
            >
              <DownloadIcon className="h-3.5 w-3.5" />
              <span>{locale === 'vi' ? 'Xuất Memo Redline (.MD)' : 'Export Redline Memo (.MD)'}</span>
            </button>
            <button
              type="button"
              data-testid="export-redline-txt"
              onClick={() => handleExport('txt')}
              className="inline-flex items-center gap-1.5 rounded border border-[var(--border-brass)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[#b88940] hover:text-[#b88940] cursor-pointer"
            >
              <DocumentIcon className="h-3.5 w-3.5 text-[#b88940]" />
              <span>{locale === 'vi' ? 'Xuất Bản Đánh Dấu (.TXT)' : 'Export Marked-Up (.TXT)'}</span>
            </button>
          </div>
        </div>

        {/* 5 Commercial Clause Selector Tabs */}
        <div
          className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5"
          role="tablist"
          aria-label={locale === 'vi' ? '5 Điều khoản thương mại trọng yếu' : '5 Commercial redline clauses'}
        >
          {REDLINE_CLAUSE_TEMPLATES.map((tmpl) => {
            const active = tmpl.id === selectedClauseId;
            return (
              <button
                key={tmpl.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`redline-clause-${tmpl.id}`}
                onClick={() => handleSelectClause(tmpl.id)}
                className={`flex flex-col justify-between rounded-lg border p-3.5 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#1e3a5f] bg-[#1e3a5f] text-[#faf8f3] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[#b88940]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono-legal text-[10px] font-semibold uppercase tracking-[0.12em] ${
                        active ? 'text-[#e2ba74]' : 'text-[#7f1d2d] dark:text-[#f43f5e]'
                      }`}
                    >
                      {tmpl.code}
                    </span>
                    <span
                      className={`font-mono-legal text-[9px] uppercase ${
                        active ? 'text-[#faf8f3]/80' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {tmpl.category[locale]}
                    </span>
                  </div>
                  <div className="font-editorial mt-1.5 text-base font-semibold leading-snug">
                    {tmpl.title[locale]}
                  </div>
                </div>
                <div
                  className={`mt-2 border-t pt-2 font-mono-legal text-[10px] leading-snug ${
                    active
                      ? 'border-white/15 text-[#faf8f3]/85'
                      : 'border-[var(--border-subtle)] text-[var(--ink-muted)]'
                  }`}
                >
                  {tmpl.statutoryFocus}
                </div>
              </button>
            );
          })}
        </div>

        {/* Posture Switcher + Live Risk Exposure Telemetry Banner */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Posture Selector */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 lg:col-span-7 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1e3a5f] dark:text-[#93c5fd]">
                <ScaleIcon className="h-4 w-4 text-[#b88940]" />
                <span>
                  {locale === 'vi' ? 'Lập Trường Đàm Phán Redline' : 'Negotiation Posture Preset'}
                </span>
              </div>
              {customDraft !== null && (
                <button
                  type="button"
                  data-testid="reset-custom-clause-btn"
                  onClick={() => setCustomDraft(null)}
                  className="inline-flex items-center gap-1 rounded border border-[var(--border-brass)] px-2 py-0.5 font-mono-legal text-[10px] font-medium text-[#7f1d2d] dark:text-[#fda4af] hover:bg-[#7f1d2d]/10 cursor-pointer"
                >
                  <ResetIcon className="h-3 w-3" />
                  <span>{locale === 'vi' ? 'Khôi Phục Mẫu Chuẩn' : 'Reset to Posture Preset'}</span>
                </button>
              )}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {POSTURE_OPTIONS.map((opt) => {
                const isSelected = posture === opt.id && customDraft === null;
                const activeClasses =
                  opt.id === 'vendor-standard'
                    ? 'border-[#7f1d2d] bg-[#7f1d2d]/10 text-[#7f1d2d] dark:text-[#fda4af]'
                    : opt.id === 'balanced-commercial'
                    ? 'border-[#b88940] bg-[#b88940]/12 text-[#8a6122] dark:text-[#f0c987]'
                    : 'border-[#15803d] bg-[#15803d]/12 text-[#15803d] dark:text-[#4ade80]';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`posture-${opt.id}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectPosture(opt.id)}
                    className={`rounded-md border p-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? `${activeClasses} shadow-xs`
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:border-[var(--border-brass)]'
                    }`}
                  >
                    <div className="text-xs font-semibold leading-snug">{opt.label[locale]}</div>
                    <div className="mt-0.5 font-mono-legal text-[10px] opacity-80">
                      {opt.sublabel[locale]}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Key Negotiation Leverage Strip */}
            <div className="mt-3.5 border-t border-[var(--border-subtle)] pt-3 space-y-1">
              {activeTemplate.keyNegotiationPoints.map((pt) => (
                <div
                  key={pt.en}
                  className="flex items-start gap-1.5 text-[11px] text-[var(--ink-secondary)]"
                >
                  <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b88940]" />
                  <span>{pt[locale]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Live Risk Exposure Telemetry Card */}
          <div className="rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)] p-4 lg:col-span-5 flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b88940]">
                <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {locale === 'vi'
                    ? 'Chỉ Số Phơi Nhiễm Rủi Ro (Thấp = An Toàn)'
                    : 'Risk Exposure Score (Lower = Safer)'}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span
                  data-testid="redline-exposure-badge"
                  className={`inline-block rounded border px-2 py-0.5 font-mono-legal text-[10px] font-semibold tracking-wider ${exposureTone.badge}`}
                >
                  {exposureTone.label}
                </span>
                <span
                  data-testid="redline-risk-delta"
                  className={`rounded px-2 py-0.5 font-mono-legal text-[10px] font-semibold ${
                    comparison.riskDelta < 0
                      ? 'bg-[#15803d]/15 text-[#15803d] dark:text-[#4ade80]'
                      : comparison.riskDelta > 0
                      ? 'bg-[#7f1d2d]/15 text-[#7f1d2d] dark:text-[#fda4af]'
                      : 'bg-[var(--bg-elevated)] text-[var(--ink-muted)]'
                  }`}
                >
                  {comparison.riskDelta === 0
                    ? locale === 'vi'
                      ? 'Bản gốc (0đ)'
                      : 'Baseline (0 pts)'
                    : `${comparison.riskDelta > 0 ? '+' : ''}${comparison.riskDelta} pts`}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-2.5 font-mono-legal text-[11px]">
                <div>
                  <div className="text-[9px] uppercase text-[var(--ink-muted)]">
                    {locale === 'vi' ? 'Xóa bỏ' : 'Deleted'}
                  </div>
                  <div
                    data-testid="diff-deleted-count"
                    className="font-semibold text-[#7f1d2d] dark:text-[#fda4af]"
                  >
                    -{comparison.stats.deletedWords}w
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-[var(--ink-muted)]">
                    {locale === 'vi' ? 'Bổ sung' : 'Inserted'}
                  </div>
                  <div
                    data-testid="diff-inserted-count"
                    className="font-semibold text-[#15803d] dark:text-[#4ade80]"
                  >
                    +{comparison.stats.insertedWords}w
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-[var(--ink-muted)]">
                    {locale === 'vi' ? 'Thay đổi' : 'Churn'}
                  </div>
                  <div className="font-semibold text-[var(--ink-primary)]">
                    {Math.round(comparison.stats.changeRatio * 100)}%
                  </div>
                </div>
              </div>
            </div>

            {/* Radial Risk Exposure Gauge */}
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 84 84" aria-hidden="true">
                <circle
                  cx="42"
                  cy="42"
                  r={gaugeRadius}
                  fill="none"
                  stroke="currentColor"
                  className="text-[var(--border-subtle)]"
                  strokeWidth="6"
                />
                <circle
                  cx="42"
                  cy="42"
                  r={gaugeRadius}
                  fill="none"
                  stroke={exposureTone.ring}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={gaugeCirc}
                  strokeDashoffset={gaugeOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  data-testid="redline-risk-score"
                  className="font-mono-legal text-2xl font-bold leading-none text-[var(--ink-primary)]"
                >
                  {exposureScore}
                </span>
                <span className="mt-0.5 font-mono-legal text-[9px] text-[var(--ink-muted)]">
                  / 100
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Side-by-Side Comparison Workspace */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Baseline Reference + Editable Custom Clause Textarea */}
          <div className="space-y-4 lg:col-span-5 min-w-0">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7f1d2d] dark:text-[#fda4af]">
                  {locale === 'vi'
                    ? 'Bản Gốc Counterparty (Vendor Standard)'
                    : 'Counterparty Baseline (Vendor Standard)'}
                </span>
                <span className="font-mono-legal text-[10px] text-[var(--ink-muted)]">
                  {locale === 'vi' ? 'Rủi ro gốc:' : 'Baseline:'}{' '}
                  <strong>{comparison.baselineRisk.exposureScore}/100</strong>
                </span>
              </div>
              <p className="mt-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {comparison.baselineText}
              </p>
            </div>

            <div className="rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="redline-custom-clause-input"
                  className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1e3a5f] dark:text-[#93c5fd]"
                >
                  {locale === 'vi'
                    ? 'Điều Khoản Đề Xuất / Tự Chỉnh Sửa Trực Tiếp'
                    : 'Proposed Redline / Custom Clause Editor'}
                </label>
                <span className="font-mono-legal text-[10px] text-[var(--ink-muted)]">
                  {comparison.stats.revisedWordCount} {locale === 'vi' ? 'từ' : 'words'}
                </span>
              </div>
              <textarea
                id="redline-custom-clause-input"
                data-testid="redline-custom-textarea"
                rows={7}
                value={activeProposedText}
                onChange={(e) => setCustomDraft(e.target.value)}
                placeholder={
                  locale === 'vi'
                    ? 'Dán hoặc chỉnh sửa trực tiếp bất kỳ điều khoản hợp đồng nào để đối chiếu Redline và kiểm toán Nghị định 13...'
                    : 'Paste or tweak any commercial contract clause to compute live LCS word-level redlines and Decree 13 risk scoring...'
                }
                className="mt-2.5 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono-legal text-xs leading-relaxed text-[var(--ink-primary)] focus:border-[#1e3a5f] focus:outline-none"
              />
              <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
                {locale === 'vi'
                  ? 'Mọi thay đổi được tính toán cục bộ tức thì bằng bộ đối chiếu LCS và chấm điểm pháp lý xác định.'
                  : 'Edits recompute deterministically in-browser via pure LCS diffing with zero external telemetry.'}
              </p>
            </div>
          </div>

          {/* RIGHT: Archival Parchment Marked-Up Diff Sheet (Pure React JSX Spans) */}
          <div className="lg:col-span-7 flex flex-col min-w-0">
            <div className="contract-paper flex-1 rounded-lg border border-[#b88940]/40 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#1e3a5f] pb-3.5">
                <div>
                  <div className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.15em] text-[#1e3a5f]">
                    {activeTemplate.code} · VERITAS REDLINE COMPARISON SHEET
                  </div>
                  <h3 className="font-editorial mt-0.5 text-xl font-bold text-[#141a24]">
                    {activeTemplate.title[locale]}
                  </h3>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="inline-flex rounded border border-[#1e3a5f]/25 bg-[#f3efe4] p-0.5 text-[10px] font-mono-legal">
                    <button
                      type="button"
                      onClick={() => setViewMode('markup')}
                      className={`rounded-sm px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                        viewMode === 'markup'
                          ? 'bg-[#1e3a5f] text-[#faf8f3]'
                          : 'text-[#434b59] hover:text-[#141a24]'
                      }`}
                    >
                      {locale === 'vi' ? 'Đánh Dấu Diff' : 'Inline Redline'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('clean')}
                      className={`rounded-sm px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                        viewMode === 'clean'
                          ? 'bg-[#1e3a5f] text-[#faf8f3]'
                          : 'text-[#434b59] hover:text-[#141a24]'
                      }`}
                    >
                      {locale === 'vi' ? 'Bản Sạch' : 'Clean Clause'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyClean}
                    aria-label="Copy clean proposed clause"
                    className="inline-flex items-center gap-1 rounded border border-[#b88940]/45 bg-white px-2.5 py-1 font-mono-legal text-[10px] font-medium text-[#141a24] hover:border-[#1e3a5f] cursor-pointer"
                  >
                    {copiedClean ? (
                      <>
                        <CheckIcon className="h-3 w-3 text-[#15803d]" />
                        <span>{locale === 'vi' ? 'Đã chép' : 'Copied'}</span>
                      </>
                    ) : (
                      <>
                        <CopyIcon className="h-3 w-3 text-[#1e3a5f]" />
                        <span>{locale === 'vi' ? 'Chép' : 'Copy'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Legend */}
              <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] font-mono-legal text-[#434b59]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block rounded bg-[#fde8ec] px-1.5 py-0.5 text-[#7f1d2d] line-through">
                    {locale === 'vi' ? 'Bị gạch bỏ' : 'Deleted text'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block rounded bg-[#dcfce7] px-1.5 py-0.5 font-medium text-[#14532d] underline decoration-[#15803d]">
                    {locale === 'vi' ? 'Bổ sung mới' : 'Inserted text'}
                  </span>
                </span>
                <span className="text-[#666e7d]">
                  {locale === 'vi' ? 'Giữ nguyên' : 'Retained anchor'}
                </span>
              </div>

              {/* Pure React JSX Diff Output — ZERO innerHTML */}
              <div
                data-testid="redline-diff-viewer"
                className="mt-4 min-h-[190px] rounded border border-[#ded7c7] bg-[#ffffff] p-4 text-[13px] leading-[1.85] text-[#141a24] break-words"
              >
                {viewMode === 'clean' ? (
                  <p className="whitespace-pre-wrap">
                    {comparison.proposedText.trim() ||
                      (locale === 'vi'
                        ? '(Điều khoản đang trống — nhập nội dung ở khung bên trái)'
                        : '(Empty clause — enter text in the left editor)')}
                  </p>
                ) : comparison.tokens.length === 0 ? (
                  <p className="italic text-[#666e7d]">
                    {locale === 'vi'
                      ? 'Chưa có nội dung để đối chiếu.'
                      : 'No clause text to compare.'}
                  </p>
                ) : (
                  <p className="leading-[1.9]">
                    {comparison.tokens.map((token, idx) => (
                      <Fragment key={`${token.type}-${idx}-${token.value}`}>
                        {idx > 0 ? ' ' : ''}
                        {token.type === 'delete' ? (
                          <del
                            data-diff-type="delete"
                            className="rounded-xs bg-[#fde8ec] px-1 py-0.5 text-[#7f1d2d] decoration-[#7f1d2d] decoration-2"
                          >
                            {token.value}
                          </del>
                        ) : token.type === 'insert' ? (
                          <ins
                            data-diff-type="insert"
                            className="rounded-xs bg-[#dcfce7] px-1 py-0.5 font-medium text-[#14532d] no-underline border-b-2 border-[#15803d]"
                          >
                            {token.value}
                          </ins>
                        ) : (
                          <span data-diff-type="equal">{token.value}</span>
                        )}
                      </Fragment>
                    ))}
                  </p>
                )}
              </div>

              {/* Resolved Flags Summary Footer */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e5dfd2] pt-3 text-[11px]">
                <span className="font-mono-legal text-[#434b59]">
                  {locale === 'vi' ? 'Cơ sở luật:' : 'Statutory Anchor:'}{' '}
                  <strong className="text-[#1e3a5f]">{activeTemplate.statutoryFocus}</strong>
                </span>
                {comparison.resolvedFlagCodes.length > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded bg-[#dcfce7] px-2 py-0.5 font-mono-legal text-[10px] font-semibold text-[#14532d]">
                    <CheckIcon className="h-3 w-3" />
                    <span>
                      {comparison.resolvedFlagCodes.length}{' '}
                      {locale === 'vi' ? 'bẫy pháp lý đã gỡ bỏ' : 'statutory trap(s) resolved'}
                    </span>
                  </span>
                ) : (
                  <span className="font-mono-legal text-[10px] text-[#7f1d2d]">
                    {comparison.proposedRisk.flags.length}{' '}
                    {locale === 'vi' ? 'cảnh báo đang mở' : 'open statutory flag(s)'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Intelligence Grid: Decree 13 Citations + Statutory Flags */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Decree 13/2023 & Commercial Statutory Citations */}
          <div
            data-testid="redline-citations"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-7"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1e3a5f] dark:text-[#93c5fd]">
                {locale === 'vi'
                  ? 'Trích Dẫn Nghị Định 13/2023/NĐ-CP & Luật Việt Nam'
                  : 'Decree 13/2023/ND-CP & Vietnam Statutory Citations'}
              </h3>
              <span className="font-mono-legal text-[10px] text-[var(--ink-muted)]">
                {comparison.proposedRisk.citations.length}{' '}
                {locale === 'vi' ? 'điều luật' : 'articles'}
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {comparison.proposedRisk.citations.map((cit) => {
                const statusBadge =
                  cit.status === 'addressed'
                    ? 'border-[#15803d]/35 bg-[#15803d]/12 text-[#15803d] dark:text-[#4ade80]'
                    : cit.status === 'partial'
                    ? 'border-[#b88940]/40 bg-[#b88940]/12 text-[#8a6122] dark:text-[#f0c987]'
                    : 'border-[#7f1d2d]/40 bg-[#7f1d2d]/12 text-[#7f1d2d] dark:text-[#fda4af]';
                return (
                  <div
                    key={`${cit.statute}-${cit.article}`}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-legal text-[11px] font-bold text-[#1e3a5f] dark:text-[#93c5fd]">
                        {cit.article} · {cit.statute}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono-legal text-[9px] font-semibold uppercase ${statusBadge}`}
                      >
                        {cit.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[var(--ink-primary)]">
                      {cit.topic[locale]}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                      {cit.guidance[locale]}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Statutory Risk Flags */}
          <div
            data-testid="redline-flags"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7f1d2d] dark:text-[#fda4af]">
                {locale === 'vi' ? 'Cảnh Báo Rủi Ro Pháp Lý' : 'Statutory Risk Flags'}
              </h3>
              <span className="font-mono-legal text-[10px] text-[var(--ink-muted)]">
                {comparison.proposedRisk.flags.length}{' '}
                {locale === 'vi' ? 'cảnh báo' : 'flagged'}
              </span>
            </div>

            {comparison.proposedRisk.flags.length === 0 ? (
              <div className="mt-3.5 rounded-md border border-[#15803d]/35 bg-[#15803d]/10 p-4 text-xs text-[#15803d] dark:text-[#4ade80]">
                <div className="flex items-center gap-2 font-semibold">
                  <ShieldCheckIcon className="h-4 w-4 shrink-0" />
                  <span>
                    {locale === 'vi'
                      ? 'Không Còn Cờ Đỏ Pháp Lý Trọng Yếu'
                      : 'Zero Critical Statutory Red-Flags Remaining'}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed opacity-90">
                  {locale === 'vi'
                    ? 'Bản Redline đề xuất đã xử lý toàn bộ bẫy thương mại và đáp ứng tiêu chuẩn tuân thủ của Veritas Chambers.'
                    : 'Proposed execution language neutralizes counterparty risk traps and meets Veritas Chambers institutional redline standards.'}
                </p>
              </div>
            ) : (
              <div className="mt-3.5 space-y-2.5">
                {comparison.proposedRisk.flags.map((flag) => (
                  <div
                    key={flag.code}
                    className="rounded-md border border-[#7f1d2d]/35 bg-[#7f1d2d]/8 p-3 text-xs text-[#7f1d2d] dark:text-[#fda4af]"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-semibold leading-snug">
                          <span className="mr-1.5 font-mono-legal text-[10px] uppercase opacity-80">
                            [{flag.code}]
                          </span>
                          {flag.title[locale]}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed opacity-90">
                          {flag.detail[locale]}
                        </p>
                        <div className="mt-1 font-mono-legal text-[10px] opacity-80">
                          {flag.statute} · +{flag.penaltyPoints} risk pts
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default ContractRedlineStudio;
