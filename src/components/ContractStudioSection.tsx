import { useState } from 'react';
import type {
  ClauseId,
  ContractDraftConfig,
  ContractRiskReport,
  ContractTemplateId,
  Currency,
  JurisdictionId,
  Locale,
} from '../types/legal';
import {
  CONTRACT_TEMPLATES,
  formatContractCurrency,
  getJurisdictionById,
  getTemplateById,
  JURISDICTIONS,
  LEGAL_CLAUSES,
  USD_VND_RATE,
} from '../engines/contractEngine';
import {
  AlertTriangleIcon,
  BookmarkIcon,
  CheckIcon,
  DocumentIcon,
  DownloadIcon,
  PrinterIcon,
  ShieldCheckIcon,
  VeritasCrestIcon,
} from './Icons';

interface ContractStudioSectionProps {
  locale: Locale;
  currency: Currency;
  config: ContractDraftConfig;
  riskReport: ContractRiskReport;
  onChangeTemplate: (templateId: ContractTemplateId) => void;
  onUpdateConfig: (patch: Partial<ContractDraftConfig>) => void;
  onToggleClause: (clauseId: ClauseId) => void;
  onApplyPreset: (preset: 'full' | 'recommended' | 'stress-test') => void;
  onSaveDraft: () => void;
  onDownloadMarkdown: () => void;
  onPrintPdf: () => void;
}

export function ContractStudioSection({
  locale,
  currency,
  config,
  riskReport,
  onChangeTemplate,
  onUpdateConfig,
  onToggleClause,
  onApplyPreset,
  onSaveDraft,
  onDownloadMarkdown,
  onPrintPdf,
}: ContractStudioSectionProps) {
  const [previewMode, setPreviewMode] = useState<'bilingual' | 'single'>('bilingual');
  const template = getTemplateById(config.templateId);
  const jurisdiction = getJurisdictionById(config.jurisdictionId);
  const formattedValue = formatContractCurrency(config.contractValueVnd, currency, locale);
  const enabledSet = new Set<ClauseId>(config.enabledClauses);
  const activeClauses = LEGAL_CLAUSES.filter((c) => enabledSet.has(c.id));

  const displayNumericValue =
    currency === 'USD'
      ? Math.round(config.contractValueVnd / USD_VND_RATE)
      : Math.round(config.contractValueVnd);

  const handleNumericValueChange = (raw: string) => {
    const cleaned = Number(raw.replace(/[^0-9]/g, '')) || 0;
    const nextVnd = currency === 'USD' ? cleaned * USD_VND_RATE : cleaned;
    onUpdateConfig({ contractValueVnd: nextVnd });
  };

  const scoreAccent =
    riskReport.grade === 'institutional'
      ? {
          ring: '#15803d',
          badge: 'bg-[#15803d]/15 text-[#15803d] dark:text-[#22c55e] border-[#15803d]/35',
          label: locale === 'vi' ? 'BẢO VỆ CHUẨN ĐỊNH CHẾ' : 'INSTITUTIONAL SHIELD',
        }
      : riskReport.grade === 'guarded'
      ? {
          ring: '#b88940',
          badge: 'bg-[#b88940]/15 text-[#9f732e] dark:text-[#d4a962] border-[#b88940]/35',
          label: locale === 'vi' ? 'MỨC TRUNG BÌNH · CẦN BỔ SUNG' : 'GUARDED · REDLINES ADVISED',
        }
      : {
          ring: '#b91c1c',
          badge: 'bg-[#b91c1c]/15 text-[#b91c1c] dark:text-[#ef4444] border-[#b91c1c]/35',
          label: locale === 'vi' ? 'RỦI RO PHÁP LÝ NGHIÊM TRỌNG' : 'HIGH LEGAL EXPOSURE',
        };

  const gaugeRadius = 38;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCirc * (1 - riskReport.score / 100);

  const quickValues = [
    { label: currency === 'USD' ? '$10K' : '250M', vnd: 254_000_000 },
    { label: currency === 'USD' ? '$25K' : '635M', vnd: 635_000_000 },
    { label: currency === 'USD' ? '$50K' : '1.27B', vnd: 1_270_000_000 },
  ];

  const partyADisplay = config.partyA.trim() || '[PARTY A LEGAL ENTITY]';
  const partyBDisplay = config.partyB.trim() || '[PARTY B LEGAL ENTITY]';

  return (
    <section
      id="contract-studio"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="no-print flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="text-[11px] font-mono-legal uppercase tracking-[0.2em] text-[#b88940]">
              01 · {locale === 'vi' ? 'PHÒNG LAB SOẠN THẢO HỢP ĐỒNG' : 'INTERACTIVE LEGALTECH WORKBENCH'}
            </div>
            <h2 className="font-editorial mt-2 text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
              {locale === 'vi'
                ? 'Trình Soạn Thảo Hợp Đồng Song Ngữ & Kiểm Toán Rủi Ro'
                : 'Bilingual Contract Clause Builder & Risk Analyzer'}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)]">
              {locale === 'vi'
                ? 'Chọn 1 trong 4 khung hợp đồng thương mại thực tiễn, bật/tắt 8 điều khoản bảo vệ cốt lõi và theo dõi điểm an toàn pháp lý cùng bản xem trước chuẩn in A4 ngay tức thì.'
                : 'Select from 4 commercial templates, toggle 8 protective clauses, audit real-time legal risk warnings, and export print-ready A4 PDF or bilingual Markdown drafts.'}
            </p>
          </div>

          {/* Preset Quick Buttons */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onApplyPreset('full')}
              data-testid="preset-full-btn"
              className="whitespace-nowrap rounded border border-[#15803d]/40 bg-[#15803d]/10 px-3 py-1.5 text-xs font-medium text-[#15803d] dark:text-[#22c55e] transition-colors hover:bg-[#15803d]/20 cursor-pointer"
            >
              {locale === 'vi' ? 'Khiên Tối Đa (8/8)' : 'Full Shield (8/8)'}
            </button>
            <button
              type="button"
              onClick={() => onApplyPreset('recommended')}
              className="whitespace-nowrap rounded border border-[var(--border-brass)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[#b88940] cursor-pointer"
            >
              {locale === 'vi' ? 'Chuẩn Khuyến Nghị' : 'Recommended'}
            </button>
            <button
              type="button"
              onClick={() => onApplyPreset('stress-test')}
              data-testid="preset-stress-btn"
              className="whitespace-nowrap rounded border border-[#b91c1c]/40 bg-[#b91c1c]/10 px-3 py-1.5 text-xs font-medium text-[#b91c1c] dark:text-[#ef4444] transition-colors hover:bg-[#b91c1c]/20 cursor-pointer"
            >
              {locale === 'vi' ? 'Kiểm Thử Rủi Ro' : 'Stress-Test Risks'}
            </button>
          </div>
        </div>

        {/* 4 Real Commercial Template Tabs */}
        <div
          className="no-print mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          role="tablist"
          aria-label={locale === 'vi' ? 'Mẫu hợp đồng thương mại' : 'Commercial contract templates'}
        >
          {CONTRACT_TEMPLATES.map((t) => {
            const selected = t.id === config.templateId;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`template-tab-${t.id}`}
                onClick={() => onChangeTemplate(t.id)}
                className={`group rounded-lg border p-4 text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-[#b88940] bg-[#b88940]/10 shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-brass)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b88940]">
                    {t.code}
                  </span>
                  {selected && (
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#b88940] text-[#0c0d10]">
                      <CheckIcon className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
                <div className="mt-1.5 font-editorial text-lg font-semibold leading-snug text-[var(--ink-primary)]">
                  {t.name[locale]}
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                  {t.tagline[locale]}
                </p>
              </button>
            );
          })}
        </div>

        {/* Main 2-Column Studio Grid */}
        <div className="mt-8 grid grid-cols-1 gap-8 xl:grid-cols-12">
          {/* LEFT CONTROLS: Metadata + Risk Analyzer + 8 Protective Clauses */}
          <div className="no-print space-y-6 xl:col-span-5">
            {/* 1. Live Risk Score & Warnings Panel */}
            <div className="rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono-legal uppercase tracking-[0.15em] text-[#b88940]">
                    <ShieldCheckIcon className="h-4 w-4 shrink-0" />
                    <span>
                      {locale === 'vi' ? 'Điểm Bảo Vệ & Rủi Ro Pháp Lý' : 'Protection & Legal Risk Score'}
                    </span>
                  </div>
                  <div className="mt-2">
                    <span
                      data-testid="risk-grade-badge"
                      className={`inline-block rounded border px-2 py-0.5 font-mono-legal text-[10px] font-semibold tracking-wider ${scoreAccent.badge}`}
                    >
                      {scoreAccent.label}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                    {riskReport.warnings.length === 0
                      ? locale === 'vi'
                        ? 'Toàn bộ lá chắn pháp lý trọng yếu đã kích hoạt, sẵn sàng rà soát ký kết.'
                        : 'All critical legal safeguards enabled. Draft meets institutional closing standards.'
                      : locale === 'vi'
                      ? `Phát hiện ${riskReport.warnings.length} cảnh báo pháp lý cần xử lý trước khi ký.`
                      : `${riskReport.warnings.length} itemized legal risk warning(s) flagged prior to execution.`}
                  </p>
                </div>

                {/* Radial Score Gauge */}
                <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                  <svg className="h-24 w-24 -rotate-90" viewBox="0 0 92 92" aria-hidden="true">
                    <circle
                      cx="46"
                      cy="46"
                      r={gaugeRadius}
                      fill="none"
                      stroke="currentColor"
                      className="text-[var(--border-subtle)]"
                      strokeWidth="6"
                    />
                    <circle
                      cx="46"
                      cy="46"
                      r={gaugeRadius}
                      fill="none"
                      stroke={scoreAccent.ring}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={gaugeCirc}
                      strokeDashoffset={gaugeOffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span
                      data-testid="risk-score-value"
                      className="font-mono-legal text-2xl font-bold leading-none text-[var(--ink-primary)]"
                    >
                      {riskReport.score}
                    </span>
                    <span className="mt-0.5 font-mono-legal text-[10px] text-[var(--ink-muted)]">
                      / 100
                    </span>
                  </div>
                </div>
              </div>

              {/* 3 Category Sub-Scores */}
              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-4 text-[11px]">
                <div>
                  <div className="flex items-center justify-between text-[var(--ink-muted)]">
                    <span>IP &amp; Data</span>
                    <span className="font-mono-legal font-semibold text-[var(--ink-primary)]">
                      {riskReport.categoryScores.ipAndData}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full bg-[#b88940] transition-all duration-300"
                      style={{ width: `${riskReport.categoryScores.ipAndData}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[var(--ink-muted)]">
                    <span>{locale === 'vi' ? 'Tài Chính' : 'Financial'}</span>
                    <span className="font-mono-legal font-semibold text-[var(--ink-primary)]">
                      {riskReport.categoryScores.financial}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full bg-[#15803d] transition-all duration-300"
                      style={{ width: `${riskReport.categoryScores.financial}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[var(--ink-muted)]">
                    <span>{locale === 'vi' ? 'Quản Trị' : 'Governance'}</span>
                    <span className="font-mono-legal font-semibold text-[var(--ink-primary)]">
                      {riskReport.categoryScores.governance}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full bg-[#1e3a5f] dark:bg-[#60a5fa] transition-all duration-300"
                      style={{ width: `${riskReport.categoryScores.governance}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Itemized Risk Warnings */}
              {riskReport.warnings.length > 0 && (
                <div
                  data-testid="risk-warnings-list"
                  className="mt-4 max-h-60 space-y-2.5 overflow-y-auto border-t border-[var(--border-subtle)] pt-4 pr-1"
                >
                  {riskReport.warnings.map((w) => {
                    const tone =
                      w.severity === 'critical'
                        ? 'border-[#b91c1c]/40 bg-[#b91c1c]/8 text-[#b91c1c] dark:text-[#fca5a5]'
                        : w.severity === 'high'
                        ? 'border-[#b88940]/45 bg-[#b88940]/10 text-[#9f732e] dark:text-[#f0c987]'
                        : 'border-[#1e3a5f]/40 bg-[#1e3a5f]/10 text-[#1e3a5f] dark:text-[#93c5fd]';

                    return (
                      <div key={w.id} className={`rounded border p-3 text-xs ${tone}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2">
                            <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <div>
                              <div className="font-semibold leading-snug">
                                <span className="mr-1.5 font-mono-legal text-[10px] uppercase opacity-80">
                                  [{w.code}]
                                </span>
                                {w.title[locale]}
                              </div>
                              <p className="mt-1 text-[11px] leading-relaxed opacity-90">
                                {w.detail[locale]}
                              </p>
                            </div>
                          </div>
                        </div>

                        {w.suggestedClauseId && (
                          <div className="mt-2 flex justify-end">
                            <button
                              type="button"
                              onClick={() => onToggleClause(w.suggestedClauseId!)}
                              className="rounded border border-current px-2.5 py-1 text-[11px] font-semibold transition-opacity hover:opacity-80 cursor-pointer"
                            >
                              {locale === 'vi' ? '+ Bật Điều Khoản Này' : '+ Enable Clause'}
                            </button>
                          </div>
                        )}
                        {w.conflictClauseId && (
                          <div className="mt-2 flex justify-end">
                            <button
                              type="button"
                              onClick={() => onToggleClause(w.conflictClauseId!)}
                              className="rounded border border-current px-2.5 py-1 text-[11px] font-semibold transition-opacity hover:opacity-80 cursor-pointer"
                            >
                              {locale === 'vi' ? 'Gỡ Điều Khoản Dư Thừa' : 'Remove Mismatched Clause'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Editable Counterparty, Value & Jurisdiction Panel */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#b88940]">
                {locale === 'vi' ? 'Thông Tin Giao Kết & Tài Phán' : 'Counterparties, Value & Jurisdiction'}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="partyA-input"
                    className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                  >
                    {locale === 'vi' ? 'Bên A (Khách Hàng / Bên Tiết Lộ)' : 'Party A (Client / Disclosing)'}
                  </label>
                  <input
                    id="partyA-input"
                    type="text"
                    value={config.partyA}
                    onChange={(e) => onUpdateConfig({ partyA: e.target.value })}
                    className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#b88940] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="partyB-input"
                    className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                  >
                    {locale === 'vi' ? 'Bên B (Nhà Cung Cấp / Bên Nhận)' : 'Party B (Provider / Receiving)'}
                  </label>
                  <input
                    id="partyB-input"
                    type="text"
                    value={config.partyB}
                    onChange={(e) => onUpdateConfig({ partyB: e.target.value })}
                    className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#b88940] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="contract-value-input"
                      className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                    >
                      {locale === 'vi' ? `Giá Trị Hợp Đồng (${currency})` : `Contract Value (${currency})`}
                    </label>
                    <div className="flex gap-1">
                      {quickValues.map((qv) => (
                        <button
                          key={qv.label}
                          type="button"
                          onClick={() => onUpdateConfig({ contractValueVnd: qv.vnd })}
                          className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono-legal text-[9px] text-[var(--ink-muted)] hover:border-[#b88940] hover:text-[#b88940] cursor-pointer"
                        >
                          {qv.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    id="contract-value-input"
                    type="text"
                    inputMode="numeric"
                    value={displayNumericValue.toLocaleString('en-US')}
                    onChange={(e) => handleNumericValueChange(e.target.value)}
                    className="font-mono-legal mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#b88940] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="effective-date-input"
                    className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                  >
                    {locale === 'vi' ? 'Ngày Có Hiệu Lực' : 'Effective Date'}
                  </label>
                  <input
                    id="effective-date-input"
                    type="date"
                    value={config.effectiveDate}
                    onChange={(e) => onUpdateConfig({ effectiveDate: e.target.value })}
                    className="font-mono-legal mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#b88940] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="jurisdiction-select"
                  className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  {locale === 'vi' ? 'Luật Điều Chỉnh & Tài Phán' : 'Governing Law & Jurisdiction'}
                </label>
                <select
                  id="jurisdiction-select"
                  value={config.jurisdictionId}
                  onChange={(e) =>
                    onUpdateConfig({ jurisdictionId: e.target.value as JurisdictionId })
                  }
                  className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#b88940] focus:outline-none"
                >
                  {JURISDICTIONS.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.label[locale]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. 8 Protective Legal Clauses Matrix */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#b88940]">
                  {locale === 'vi' ? '8 Điều Khoản Bảo Vệ Pháp Lý' : '8 Protective Legal Clauses'}
                </h3>
                <span className="font-mono-legal text-[11px] text-[var(--ink-muted)]">
                  {config.enabledClauses.length}/8 {locale === 'vi' ? 'đã bật' : 'active'}
                </span>
              </div>

              <div className="mt-3.5 space-y-2.5">
                {LEGAL_CLAUSES.map((clause) => {
                  const active = enabledSet.has(clause.id);
                  const isCritical =
                    template.criticalClauses.includes(clause.id) ||
                    clause.omissionSeverity === 'critical';

                  return (
                    <button
                      key={clause.id}
                      type="button"
                      data-testid={`clause-toggle-${clause.id}`}
                      aria-pressed={active}
                      onClick={() => onToggleClause(clause.id)}
                      className={`flex w-full items-start gap-3 rounded-md border p-3 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#b88940]/60 bg-[#b88940]/8'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-85 hover:opacity-100'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          active
                            ? 'border-[#b88940] bg-[#b88940] text-[#0c0d10]'
                            : 'border-[var(--ink-muted)]/45 bg-transparent'
                        }`}
                      >
                        {active && <CheckIcon className="h-3.5 w-3.5" />}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-xs font-semibold text-[var(--ink-primary)]">
                            {clause.title[locale]}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-legal text-[10px] text-[var(--ink-muted)]">
                              +{clause.weight}pt
                            </span>
                            {isCritical && (
                              <span className="rounded bg-[#1e3a5f]/15 px-1.5 py-0.5 font-mono-legal text-[9px] font-semibold uppercase tracking-wider text-[#1e3a5f] dark:bg-[#1e3a5f]/50 dark:text-[#bfdbfe]">
                                {locale === 'vi' ? 'Trọng yếu' : 'Core'}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                          {clause.summary[locale]}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT PREVIEW: Formal Bilingual Archival Legal Contract Sheet */}
          <div className="xl:col-span-7 flex flex-col">
            {/* Document Action Toolbar */}
            <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
              <div className="flex items-center gap-2">
                <DocumentIcon className="h-4 w-4 text-[#b88940]" />
                <div className="inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('bilingual')}
                    className={`rounded-sm px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                      previewMode === 'bilingual'
                        ? 'bg-[#1e3a5f] text-white'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    {locale === 'vi' ? 'Song Ngữ EN | VI' : 'Bilingual EN | VI'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('single')}
                    className={`rounded-sm px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                      previewMode === 'single'
                        ? 'bg-[#1e3a5f] text-white'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    {locale === 'vi' ? 'Chỉ Tiếng Việt' : 'English Only'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onSaveDraft}
                  data-testid="save-draft-btn"
                  className="inline-flex items-center gap-1.5 rounded border border-[var(--border-brass)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[#b88940] hover:text-[#b88940] cursor-pointer"
                >
                  <BookmarkIcon className="h-3.5 w-3.5 text-[#b88940]" />
                  <span>{locale === 'vi' ? 'Lưu Bản Nháp' : 'Save Draft'}</span>
                </button>
                <button
                  type="button"
                  onClick={onDownloadMarkdown}
                  data-testid="download-md-btn"
                  className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[#b88940] hover:text-[#b88940] cursor-pointer"
                >
                  <DownloadIcon className="h-3.5 w-3.5" />
                  <span>.MD</span>
                </button>
                <button
                  type="button"
                  onClick={onPrintPdf}
                  data-testid="print-pdf-btn"
                  className="inline-flex items-center gap-1.5 rounded bg-[#b88940] px-3.5 py-1.5 text-xs font-semibold text-[#0c0d10] transition-colors hover:bg-[#cfa157] cursor-pointer"
                >
                  <PrinterIcon className="h-3.5 w-3.5" />
                  <span>{locale === 'vi' ? 'In A4 PDF' : 'Print A4 PDF'}</span>
                </button>
              </div>
            </div>

            {/* Formal Archival Paper Contract Sheet (also print target!) */}
            <article
              id="veritas-print-contract"
              className="print-only-sheet contract-paper flex-1 rounded-lg p-6 sm:p-8 lg:p-10"
            >
              {/* Formal Law House Letterhead */}
              <div className="flex flex-col justify-between gap-4 border-b-2 border-[#1e3a5f] pb-5 sm:flex-row sm:items-start">
                <div className="flex items-center gap-3">
                  <VeritasCrestIcon className="h-10 w-10 shrink-0 text-[#9f732e]" />
                  <div>
                    <div className="font-editorial text-xl font-bold tracking-[0.18em] text-[#12141a]">
                      VERITAS CHAMBERS
                    </div>
                    <div className="font-mono-legal text-[10px] uppercase tracking-[0.15em] text-[#5c606b]">
                      Ho Chi Minh City · Singapore · Corporate Law Studio
                    </div>
                  </div>
                </div>
                <div className="sm:text-right font-mono-legal text-[10px] text-[#4a4d57]">
                  <div className="font-semibold text-[#1e3a5f]">
                    REF: {template.code}-{config.effectiveDate.replace(/-/g, '')}
                  </div>
                  <div>DATE: {config.effectiveDate}</div>
                  <div>
                    AUDIT SCORE:{' '}
                    <span className="font-bold text-[#15803d]">{riskReport.score}/100</span>
                  </div>
                </div>
              </div>

              {/* Document Title Banner */}
              <div className="mt-6 text-center">
                <div className="font-mono-legal text-[10px] uppercase tracking-[0.2em] text-[#9f732e]">
                  {template.statutoryBasis[locale]}
                </div>
                <h3 className="font-editorial mt-2 text-2xl font-bold uppercase tracking-[0.06em] text-[#12141a] sm:text-3xl">
                  {previewMode === 'bilingual' ? template.name.en : template.name[locale]}
                </h3>
                {previewMode === 'bilingual' && (
                  <div className="font-editorial mt-1 text-lg font-semibold italic text-[#1e3a5f]">
                    {template.name.vi}
                  </div>
                )}
              </div>

              {/* Counterparties Summary Table */}
              <div className="mt-6 grid grid-cols-1 gap-3 rounded border border-[#d6cfc0] bg-[#f3efe5] p-4 text-xs sm:grid-cols-2">
                <div>
                  <div className="font-mono-legal text-[10px] font-semibold uppercase tracking-wider text-[#9f732e]">
                    PARTY A / BÊN A
                  </div>
                  <div className="mt-1 font-semibold text-[#12141a]">{partyADisplay}</div>
                  <div className="mt-0.5 text-[11px] text-[#4a4d57]">{config.partyARep}</div>
                </div>
                <div>
                  <div className="font-mono-legal text-[10px] font-semibold uppercase tracking-wider text-[#9f732e]">
                    PARTY B / BÊN B
                  </div>
                  <div className="mt-1 font-semibold text-[#12141a]">{partyBDisplay}</div>
                  <div className="mt-0.5 text-[11px] text-[#4a4d57]">{config.partyBRep}</div>
                </div>
                <div className="border-t border-[#d6cfc0] pt-2.5 sm:col-span-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span>
                    <strong className="text-[#1e3a5f]">
                      {locale === 'vi' ? 'Tài phán:' : 'Jurisdiction:'}
                    </strong>{' '}
                    {jurisdiction.label[locale]}
                  </span>
                  <span className="font-mono-legal font-semibold text-[#12141a]">
                    {locale === 'vi' ? 'Giá trị:' : 'Value:'} {formattedValue}
                  </span>
                </div>
              </div>

              {/* Articles 1 - 3: Recitals, Scope & Governing Law */}
              <div className="mt-6 space-y-5 text-[12px] leading-relaxed text-[#252831]">
                <div className="print-article-block border-b border-[#e5dfd2] pb-4">
                  <div className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.15em] text-[#1e3a5f]">
                    ARTICLE 01 · RECITALS &amp; COMMERCIAL SCOPE / XÉT RẰNG &amp; PHẠM VI
                  </div>
                  {previewMode === 'bilingual' ? (
                    <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <p>{template.recitals.en}</p>
                        <p className="mt-2">{template.coreScope.en}</p>
                      </div>
                      <div className="md:border-l md:border-[#dfd8ca] md:pl-4">
                        <p>{template.recitals.vi}</p>
                        <p className="mt-2">{template.coreScope.vi}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 space-y-2">
                      <p>{template.recitals[locale]}</p>
                      <p>{template.coreScope[locale]}</p>
                    </div>
                  )}
                </div>

                <div className="print-article-block border-b border-[#e5dfd2] pb-4">
                  <div className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.15em] text-[#1e3a5f]">
                    ARTICLE 02 · GOVERNING LAW / LUẬT ĐIỀU CHỈNH
                  </div>
                  {previewMode === 'bilingual' ? (
                    <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2">
                      <p>{jurisdiction.governingLawClause.en}</p>
                      <p className="md:border-l md:border-[#dfd8ca] md:pl-4">
                        {jurisdiction.governingLawClause.vi}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2">{jurisdiction.governingLawClause[locale]}</p>
                  )}
                </div>

                {/* Dynamically Rendered Toggled Protective Clauses */}
                {activeClauses.length === 0 ? (
                  <div className="rounded border border-[#b91c1c]/40 bg-[#fef2f2] p-4 text-center text-xs text-[#991b1b]">
                    {locale === 'vi'
                      ? 'CẢNH BÁO: Chưa có điều khoản bảo vệ nào được bật. Hãy kích hoạt các điều khoản bên trái để hoàn thiện hợp đồng.'
                      : 'WARNING: Zero protective clauses enabled. Toggle legal safeguards in the left panel to populate operative articles.'}
                  </div>
                ) : (
                  activeClauses.map((clause, index) => {
                    const rendered = clause.renderText({
                      partyA: partyADisplay,
                      partyB: partyBDisplay,
                      formattedValue,
                      jurisdictionNameEn: jurisdiction.arbitrationSeat.en,
                      jurisdictionNameVi: jurisdiction.arbitrationSeat.vi,
                    });
                    const articleNum = String(index + 3).padStart(2, '0');

                    return (
                      <div
                        key={clause.id}
                        className="print-article-block border-b border-[#e5dfd2] pb-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1e3a5f]">
                            ARTICLE {articleNum} ·{' '}
                            {previewMode === 'bilingual'
                              ? `${clause.title.en} / ${clause.title.vi}`
                              : clause.title[locale]}
                          </div>
                          <span className="font-mono-legal text-[9px] text-[#9f732e]">
                            {clause.articleCode}
                          </span>
                        </div>
                        {previewMode === 'bilingual' ? (
                          <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2">
                            <p>{rendered.en}</p>
                            <p className="md:border-l md:border-[#dfd8ca] md:pl-4">
                              {rendered.vi}
                            </p>
                          </div>
                        ) : (
                          <p className="mt-2">{rendered[locale]}</p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Execution & Signature Schedule */}
              <div className="print-article-block mt-8 border-t-2 border-[#1e3a5f] pt-6">
                <div className="text-center font-mono-legal text-[10px] uppercase tracking-[0.18em] text-[#5c606b]">
                  IN WITNESS WHEREOF, THE PARTIES HAVE EXECUTED THIS AGREEMENT / ĐẠI DIỆN HỢP PHÁP KÝ XÁC NHẬN
                </div>
                <div className="mt-6 grid grid-cols-2 gap-6 text-xs">
                  <div>
                    <div className="font-mono-legal text-[10px] font-semibold uppercase text-[#9f732e]">
                      FOR PARTY A / ĐẠI DIỆN BÊN A
                    </div>
                    <div className="mt-1 font-semibold text-[#12141a]">{partyADisplay}</div>
                    <div className="mt-10 border-b border-dashed border-[#8a8d96]" />
                    <div className="mt-1.5 text-[11px] text-[#4a4d57]">{config.partyARep}</div>
                  </div>
                  <div>
                    <div className="font-mono-legal text-[10px] font-semibold uppercase text-[#9f732e]">
                      FOR PARTY B / ĐẠI DIỆN BÊN B
                    </div>
                    <div className="mt-1 font-semibold text-[#12141a]">{partyBDisplay}</div>
                    <div className="mt-10 border-b border-dashed border-[#8a8d96]" />
                    <div className="mt-1.5 text-[11px] text-[#4a4d57]">{config.partyBRep}</div>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
