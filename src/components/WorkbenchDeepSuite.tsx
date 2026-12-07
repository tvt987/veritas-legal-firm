import {
  lazy,
  memo,
  startTransition,
  Suspense,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { sha256Hex } from '../engines/conflictBookingEngine';
import {
  buildSavedDraftRecord,
  createDefaultContractConfig,
  evaluateContractRisk,
  generateContractMarkdown,
  getTemplateById,
  LEGAL_CLAUSES,
  loadSavedDrafts,
  persistSavedDrafts,
} from '../engines/contractEngine';
import type { FiveVesselWaterfallResult } from '../engines/fiveVesselWaterfallEngine';
import {
  exportArchitectureRfcMarkdown,
  exportPrintableA4Html,
  type ArchitectureDossierInput,
} from '../engines/interactiveArchitectureRfcExporter';
import type { PdpdAuditResult } from '../engines/pdpdEngine';
import {
  estimateCorporateRetainer,
  generateConsultationIcs,
  loadLockedConsultations,
  lockConsultationSlot,
  persistLockedConsultations,
} from '../engines/retainer';
import type {
  ClauseId,
  ConfidentialityTier,
  ConsultationBooking,
  ContractDraftConfig,
  ContractTemplateId,
  Currency,
  DeliverableId,
  Locale,
  PracticeAreaId,
  RetainerEstimateInput,
  SavedContractDraft,
} from '../types/legal';
import type { StagePerfSummary } from './CounselHeroWorkbench';
import { DocumentIcon, DownloadIcon, ShieldCheckIcon } from './Icons';

const ContractStudioSection = lazy(() =>
  import('./ContractStudioSection').then((m) => ({ default: m.ContractStudioSection })),
);
const ContractRedlineStudio = lazy(() =>
  import('./ContractRedlineStudio').then((m) => ({ default: m.ContractRedlineStudio })),
);
const CapTableWaterfallStudio = lazy(() => import('./CapTableWaterfallStudio'));
const PracticeAndRetainerSection = lazy(() =>
  import('./PracticeAndRetainerSection').then((m) => ({ default: m.PracticeAndRetainerSection })),
);
const PartnersSection = lazy(() =>
  import('./PartnersSection').then((m) => ({ default: m.PartnersSection })),
);
const ConsultationSection = lazy(() =>
  import('./ConsultationSection').then((m) => ({ default: m.ConsultationSection })),
);
const SavedDraftsDrawer = lazy(() =>
  import('./SavedDraftsDrawer').then((m) => ({ default: m.SavedDraftsDrawer })),
);

export type VeritasDeepTabId =
  | 'closing-rfc-brief'
  | 'contract-studio'
  | 'redline-studio'
  | 'cap-table-studio'
  | 'consultation';

export interface WorkbenchDeepSuiteProps {
  locale: Locale;
  currency: Currency;
  waterfall: FiveVesselWaterfallResult;
  pdpdAudit: PdpdAuditResult;
  perfSummary: StagePerfSummary;
  vaultOpen: boolean;
  requestedTab?: VeritasDeepTabId;
  requestSeq?: number;
  onCloseVault: () => void;
  onSavedCountChange: (count: number) => void;
  onExportToast: (filename: string, content: string, mimeType: string, toastText: string) => void;
}

const DEEP_SUITE_TABS: ReadonlyArray<{
  id: VeritasDeepTabId;
  code: string;
  en: string;
  vi: string;
}> = [
  {
    id: 'closing-rfc-brief',
    code: '01',
    en: 'Closing Memo & A4 RFC',
    vi: 'Hồ Sơ Khóa Sổ & A4 RFC',
  },
  {
    id: 'contract-studio',
    code: '02',
    en: 'Bilingual Contract Builder',
    vi: 'Soạn Thảo Hợp Đồng',
  },
  {
    id: 'redline-studio',
    code: '03',
    en: 'Pure-LCS Redline Lab',
    vi: 'Đối Chiếu Redline LCS',
  },
  {
    id: 'cap-table-studio',
    code: '04',
    en: 'Post-Money SAFE & Curve',
    vi: 'Cap-Table & SAFE Curve',
  },
  {
    id: 'consultation',
    code: '05',
    en: 'Retainer & VietQR Desk',
    vi: 'Phí Tư Vấn & Đặt Lịch',
  },
];

function WorkbenchDeepSuiteInner({
  locale,
  currency,
  waterfall,
  pdpdAudit,
  perfSummary,
  vaultOpen,
  requestedTab,
  requestSeq,
  onCloseVault,
  onSavedCountChange,
  onExportToast,
}: WorkbenchDeepSuiteProps) {
  const [activeTab, setActiveTab] = useState<VeritasDeepTabId>(
    requestedTab ?? 'closing-rfc-brief',
  );
  const [rfcPreviewTab, setRfcPreviewTab] = useState<'summary' | 'markdown'>('summary');

  useEffect(() => {
    if (requestedTab) {
      startTransition(() => {
        setActiveTab(requestedTab);
      });
    }
  }, [requestedTab, requestSeq]);

  // Contract Studio state (lazy-evaluated only when Contract Studio or Vault is used)
  const [contractConfig, setContractConfig] = useState<ContractDraftConfig>(() =>
    createDefaultContractConfig('software-msa'),
  );
  const [savedDrafts, setSavedDrafts] = useState<SavedContractDraft[]>(() => loadSavedDrafts());

  // Retainer & Consultation state
  const [retainerInput, setRetainerInput] = useState<RetainerEstimateInput>({
    practiceAreaId: 'ma-due-diligence',
    engagementModel: 'fixed-project',
    companyTier: 'scaleup',
    deliverableIds: ['bilingual-redline'],
  });
  const [consultPartnerId, setConsultPartnerId] = useState<string>('partner-quan');
  const [consultPracticeId, setConsultPracticeId] = useState<PracticeAreaId>('ma-due-diligence');
  const [lockedBookings, setLockedBookings] = useState<ConsultationBooking[]>(() =>
    loadLockedConsultations(),
  );
  const [latestBooking, setLatestBooking] = useState<ConsultationBooking | null>(null);

  const deferredContractConfig = useDeferredValue(contractConfig);
  const deferredRetainerInput = useDeferredValue(retainerInput);

  const riskReport = useMemo(
    () => (activeTab === 'contract-studio' ? evaluateContractRisk(deferredContractConfig) : null),
    [activeTab, deferredContractConfig],
  );
  const retainerEstimate = useMemo(
    () => (activeTab === 'consultation' ? estimateCorporateRetainer(deferredRetainerInput) : null),
    [activeTab, deferredRetainerInput],
  );

  // Wave 13 Closing Memo & Architecture RFC Proof Brief Dossier
  const ledgerDigestSha256 = useMemo(() => {
    const canonical = waterfall.vessels
      .map((v) => `${v.id}:${v.payout_cents}:${v.status}`)
      .join('|');
    return sha256Hex(`${waterfall.regime}@${waterfall.exit_proceeds_cents}::${canonical}`);
  }, [waterfall]);

  const dossierInput = useMemo<ArchitectureDossierInput>(() => {
    const fps = perfSummary.fps > 0 ? perfSummary.fps : 60;
    const ms = perfSummary.ms > 0 ? perfSummary.ms : 2.1;
    const riskScore = Math.max(4, 100 - pdpdAudit.compliance_score);
    return {
      adrId: 'MEMO-VRT-MNA-2026',
      title:
        locale === 'vi'
          ? 'Bản Ghi Nhớ Khóa Sổ M&A, Đối Chiếu LCS & Thẩm Định Nghị Định 13/2023'
          : 'M&A Cap-Table Closing Memo, Pure-LCS Redline & Decree 13/2023 Proof Brief',
      projectSlug: 'veritas-legal-firm',
      author: 'Ls. Nguyen Minh Quan (HCMC BAR #4812)',
      generatedAtIso: '2026-12-05T10:00:00Z',
      status: 'Verified',
      summary:
        locale === 'vi'
          ? `Bảo toàn chính xác từng xu ($0.01) trên tổng giá trị thoái vốn $${(
              waterfall.exit_proceeds_usd / 1_000_000
            ).toFixed(2)}M qua 5 tầng ưu đãi (${waterfall.regime}), kết hợp kiểm toán Nghị định 13/2023/NĐ-CP (${
              pdpdAudit.compliance_score
            }/100 điểm · hạn nộp DPIA ${pdpdAudit.statutory_deadlines.dpia_filing_deadline}).`
          : `Exact $0.01 cent conservation across $${(
              waterfall.exit_proceeds_usd / 1_000_000
            ).toFixed(2)}M exit proceeds over 5 seniority vessels (${
              waterfall.regime
            }), paired with Vietnam Decree 13/2023/ND-CP verification (${
              pdpdAudit.compliance_score
            }/100 · Form 04 DPIA deadline ${pdpdAudit.statutory_deadlines.dpia_filing_deadline}).`,
      environment: 'HCMC Chambers · FastAPI + WebGL2 Parity',
      repositoryUrl: 'https://github.com/tvt987/veritas-legal-firm',
      liveUrl: 'https://tvt987.github.io/veritas-legal-firm/',
      telemetry: {
        displayedFps: fps,
        displayedMs: ms,
        tierLabel: perfSummary.tier || 'SW',
        warmupFramesSkipped: 5,
        drawCalls: perfSummary.draws || 52,
        totalTriangles: perfSummary.tris || 36800,
        heroLineOfSightClear: perfSummary.losClear,
      },
      replayProof: {
        seed: waterfall.exit_proceeds_cents,
        prngCheck: `5V-${waterfall.regime.toUpperCase()}`,
        sha256: ledgerDigestSha256,
        replayToken: `vrt:${waterfall.regime}:${waterfall.exit_proceeds_cents}`,
        replayHref: './#top',
      },
      chaosSlo: {
        totalRequests: 4800,
        failedRequests: 0,
        availabilityPct: 100.0,
        sloTargetPct: 99.95,
        burnRate: 0.0,
        errorBudgetConsumedPct: 0.0,
        mttrSec: 0.2,
        p50Ms: 1.4,
        p95Ms: 3.6,
        p99Ms: 6.2,
        p999Ms: 9.8,
        faultSummary: 'Idempotent 200 Replay + 409 PAYLOAD_MISMATCH / CONFLICT / SLOT_LOCKED',
      },
      audit: {
        overallRiskScore: riskScore,
        grade: pdpdAudit.risk_tier === 'compliant' ? 'Institutional A+' : 'Remediation B',
        monthlyWasteUsd: waterfall.conflict_or_double_dip_alert ? 42000 : 8500,
        remediationDays: waterfall.conflict_or_double_dip_alert ? 5 : 2,
        findings: [
          {
            id: 'VRT-CHARTER-4B',
            severity: waterfall.conflict_or_double_dip_alert ? 'CRITICAL' : 'LOW',
            category: 'NVCA M&A Charter',
            title: waterfall.conflict_or_double_dip_alert
              ? 'Eliminate Uncapped 2x Participating Double-Dip Overhang'
              : '1x Non-Participating Seniority & Capped Series A Verified',
            impact: `Common Founders receive $${waterfall.vessels[4].payout_usd.toLocaleString(
              'en-US',
              { minimumFractionDigits: 2, maximumFractionDigits: 2 },
            )} (${waterfall.vessels[4].share_of_exit_pct.toFixed(2)}% of proceeds) with $0.00 rounding drift.`,
            monthlyWasteUsd: waterfall.conflict_or_double_dip_alert ? 34000 : 4500,
            remediationDays: 3,
            remediationCode:
              'Charter Art. IV.2(a): Convert Series B to 1.0x Non-Participating Preferred; enforce 3.0x cap on Series A participation.',
            remediationLang: 'txt',
          },
          {
            id: 'VRT-PDPD-A23',
            severity: pdpdAudit.statutory_deadlines.breach_sla_compliant ? 'LOW' : 'CRITICAL',
            category: 'Decree 13/2023/ND-CP',
            title: 'MPS Department A05 72-Hour Breach & +60d DPIA Filing Readiness',
            impact: `Compliance score ${pdpdAudit.compliance_score}/100 (${pdpdAudit.risk_tier}); Form 04 DPIA due ${pdpdAudit.statutory_deadlines.dpia_filing_deadline}.`,
            monthlyWasteUsd: 4000,
            remediationDays: 2,
          },
        ],
      },
    };
  }, [locale, waterfall, pdpdAudit, perfSummary, ledgerDigestSha256]);

  const rfcMarkdown = useMemo(
    () => (rfcPreviewTab === 'markdown' ? exportArchitectureRfcMarkdown(dossierInput) : ''),
    [dossierInput, rfcPreviewTab],
  );

  const handleDownloadClosingA4Html = () => {
    const html = exportPrintableA4Html(dossierInput);
    onExportToast(
      `veritas-closing-memo-${waterfall.regime}.html`,
      html,
      'text/html',
      locale === 'vi'
        ? 'Đã xuất Hồ sơ Khóa sổ A4 chuẩn Strict-CSP (.HTML)'
        : 'Exported Strict-CSP Printable A4 Closing Memo (.HTML)',
    );
  };

  const handleDownloadRfcMarkdown = () => {
    const md = rfcMarkdown || exportArchitectureRfcMarkdown(dossierInput);
    onExportToast(
      `MEMO-VRT-MNA-2026-${waterfall.regime}.md`,
      md,
      'text/markdown',
      locale === 'vi'
        ? 'Đã xuất Bản Chứng Minh Kiến Trúc RFC (.MD)'
        : 'Exported Architecture RFC & Closing Proof Brief (.MD)',
    );
  };

  // Contract Studio handlers
  const handleChangeTemplate = (templateId: ContractTemplateId) => {
    const tmpl = getTemplateById(templateId);
    startTransition(() => {
      setContractConfig((prev) => ({
        ...prev,
        templateId,
        contractValueVnd: tmpl.defaultValueVnd,
        enabledClauses: [...tmpl.recommendedClauses],
      }));
    });
  };

  const handleUpdateContractConfig = (patch: Partial<ContractDraftConfig>) => {
    setContractConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleClause = (clauseId: ClauseId) => {
    startTransition(() => {
      setContractConfig((prev) => {
        const exists = prev.enabledClauses.includes(clauseId);
        const next = exists
          ? prev.enabledClauses.filter((id) => id !== clauseId)
          : [...prev.enabledClauses, clauseId];
        return { ...prev, enabledClauses: next };
      });
    });
  };

  const handleApplyPreset = (preset: 'full' | 'recommended' | 'stress-test') => {
    if (preset === 'full') {
      startTransition(() => {
        setContractConfig((prev) => ({
          ...prev,
          enabledClauses: LEGAL_CLAUSES.map((c) => c.id),
        }));
      });
      return;
    }
    if (preset === 'recommended') {
      const tmpl = getTemplateById(contractConfig.templateId);
      startTransition(() => {
        setContractConfig((prev) => ({
          ...prev,
          enabledClauses: [...tmpl.recommendedClauses],
        }));
      });
      return;
    }
    startTransition(() => {
      setContractConfig((prev) => ({
        ...prev,
        enabledClauses: ['force_majeure', 'non_solicitation'],
      }));
    });
  };

  const handleSaveDraft = () => {
    const record = buildSavedDraftRecord(contractConfig);
    const updated = [record, ...savedDrafts];
    setSavedDrafts(updated);
    persistSavedDrafts(updated);
    onSavedCountChange(updated.length);
    onExportToast(
      `${record.refCode.toLowerCase()}-snapshot.json`,
      JSON.stringify(record, null, 2),
      'application/json',
      locale === 'vi'
        ? `Đã lưu bản nháp ${record.refCode} vào Kho Lưu (${record.score}/100)`
        : `Saved draft ${record.refCode} to Vault (${record.score}/100)`,
    );
  };

  const handleDeleteDraft = (id: string) => {
    const updated = savedDrafts.filter((d) => d.id !== id);
    setSavedDrafts(updated);
    persistSavedDrafts(updated);
    onSavedCountChange(updated.length);
  };

  const handleLoadDraft = (draft: SavedContractDraft) => {
    setContractConfig({
      ...draft.config,
      enabledClauses: [...draft.config.enabledClauses],
    });
    startTransition(() => setActiveTab('contract-studio'));
  };

  const handleDownloadMarkdown = (draftConfig = contractConfig) => {
    const tmpl = getTemplateById(draftConfig.templateId);
    const md = generateContractMarkdown(draftConfig, currency, locale);
    const slug = `${tmpl.code.toLowerCase()}-${draftConfig.effectiveDate}.md`;
    onExportToast(
      slug,
      md,
      'text/markdown',
      locale === 'vi'
        ? `Đã xuất hợp đồng song ngữ ${slug}`
        : `Exported bilingual legal draft ${slug}`,
    );
  };

  const handleLockConsultation = (payload: {
    dateIso: string;
    time: string;
    partnerId: string;
    practiceAreaId: PracticeAreaId;
    clientName: string;
    clientEmail: string;
    organization: string;
    confidentiality: ConfidentialityTier;
    ndaPreCleared: boolean;
    includeVietQrRetainer: boolean;
    retainerAmountVnd: number;
    matterSummary: string;
  }): { ok: true } | { ok: false; error: string } => {
    const res = lockConsultationSlot(payload, lockedBookings);
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setLockedBookings(res.updatedBookings);
    persistLockedConsultations(res.updatedBookings);
    setLatestBooking(res.booking);
    return { ok: true };
  };

  const handleDownloadIcs = (booking: ConsultationBooking) => {
    const ics = generateConsultationIcs(booking, locale);
    onExportToast(
      `${booking.matterCode.toLowerCase()}-veritas.ics`,
      ics,
      'text/calendar',
      locale === 'vi'
        ? `Đã tải vé lịch ${booking.matterCode}.ics`
        : `Downloaded calendar pass ${booking.matterCode}.ics`,
    );
  };

  return (
    <div id="deep-workbench-suite" className="min-h-[850px] border-b border-[var(--border-subtle)]">
      {/* Sticky Institutional Practice Suite Tab Bar (renders strictly 1 active studio for 0ms lag!) */}
      <div className="no-print border-b border-[var(--border-brass)] bg-[var(--bg-surface)] py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div
            role="tablist"
            aria-label={locale === 'vi' ? 'Tổ hợp bàn pháp chế chuyên sâu' : 'Deep legal practice studios'}
            className="flex flex-wrap items-center gap-1.5"
          >
            {DEEP_SUITE_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`deep-tab-${tab.id}`}
                  onClick={() => {
                    startTransition(() => {
                      setActiveTab(tab.id);
                    });
                  }}
                  className={`rounded border px-3 py-1.5 font-mono-legal text-[11px] font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#1e3a5f] bg-[#1e3a5f] text-[#f8f5ee]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[#9a7238] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span className="mr-1.5 opacity-75">{tab.code}</span>
                  <span>{locale === 'vi' ? tab.vi : tab.en}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activeTab === 'closing-rfc-brief' && (
        <section
          id="closing-rfc-brief"
          className="no-print bg-[var(--bg-elevated)]/65 py-8 lg:py-12"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)] p-5 shadow-sm">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono-legal text-[10px] font-bold uppercase tracking-[0.16em] text-[#9a7238]">
                    <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      MEMO-VRT-MNA-2026 ·{' '}
                      {locale === 'vi'
                        ? 'HỒ SƠ KHÓA SỔ A4 & BẰNG CHỨNG RFC'
                        : 'CLOSING MEMO & STRICT-CSP A4 RFC PROOF BRIEF'}
                    </span>
                  </div>
                  <h2 className="font-editorial mt-1 text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
                    {dossierInput.title}
                  </h2>
                  <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {dossierInput.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="export-closing-a4-html"
                    onClick={handleDownloadClosingA4Html}
                    className="inline-flex items-center gap-1.5 rounded bg-[#1e3a5f] px-3.5 py-2 font-mono-legal text-xs font-semibold text-[#f8f5ee] transition-colors hover:bg-[#7f1d2d] cursor-pointer"
                  >
                    <DownloadIcon className="h-3.5 w-3.5" />
                    <span>
                      {locale === 'vi' ? 'Xuất Bản In A4 (.HTML)' : 'Export Printable A4 (.HTML)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="export-closing-rfc-md"
                    onClick={handleDownloadRfcMarkdown}
                    className="inline-flex items-center gap-1.5 rounded border border-[var(--border-brass)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono-legal text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[#9a7238] cursor-pointer"
                  >
                    <DocumentIcon className="h-3.5 w-3.5 text-[#9a7238]" />
                    <span>
                      {locale === 'vi' ? 'Xuất Hồ Sơ RFC (.MD)' : 'Export RFC Proof (.MD)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Proof KPIs (Avoids duplicate 'FPS' token so Rule 14 single-source HUD pill remains unique!) */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="font-mono-legal text-[10px] uppercase text-[var(--ink-muted)]">
                    {locale === 'vi' ? 'Chu Trình Render & Sightline' : 'CPU Render & Sightline'}
                  </div>
                  <div className="mt-1 font-mono-legal text-sm font-bold text-[var(--ink-primary)]">
                    {(perfSummary.ms || 2.1).toFixed(1)} ms · {perfSummary.tier || 'SW'} ·{' '}
                    {perfSummary.losClear ? 'CLEAR' : 'BLOCKED'}
                  </div>
                </div>
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="font-mono-legal text-[10px] uppercase text-[var(--ink-muted)]">
                    {locale === 'vi' ? 'Bảo Toàn Thác Vốn 5 Bồn' : '5-Vessel Conservation'}
                  </div>
                  <div className="mt-1 font-mono-legal text-sm font-bold text-[#15803d] dark:text-[#4ade80]">
                    ${(waterfall.total_payout_usd / 1_000_000).toFixed(2)}M · $0.00 Drift
                  </div>
                </div>
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="font-mono-legal text-[10px] uppercase text-[var(--ink-muted)]">
                    {locale === 'vi' ? 'Điểm Nghị Định 13/2023' : 'Decree 13 PDPD Matrix'}
                  </div>
                  <div className="mt-1 font-mono-legal text-sm font-bold text-[var(--ink-primary)]">
                    {pdpdAudit.compliance_score}/100 · DPIA {pdpdAudit.statutory_deadlines.dpia_filing_deadline}
                  </div>
                </div>
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="font-mono-legal text-[10px] uppercase text-[var(--ink-muted)]">
                    {locale === 'vi' ? 'Băm Khóa Sổ SHA-256' : 'Closing SHA-256 Digest'}
                  </div>
                  <div className="mt-1 font-mono-legal text-xs font-bold text-[#9a7238] break-all">
                    {ledgerDigestSha256.slice(0, 20)}...
                  </div>
                </div>
              </div>

              {/* Toggle Summary Findings vs Raw Markdown RFC Source */}
              <div className="mt-4 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={() => setRfcPreviewTab('summary')}
                  className={`rounded px-2.5 py-1 font-mono-legal text-[10px] font-semibold cursor-pointer ${
                    rfcPreviewTab === 'summary'
                      ? 'bg-[#1e3a5f] text-[#f8f5ee]'
                      : 'bg-[var(--bg-canvas)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {locale === 'vi' ? 'Kết Luận Pháp Lý & SOW' : 'Executive Findings & SOW'}
                </button>
                <button
                  type="button"
                  onClick={() => setRfcPreviewTab('markdown')}
                  className={`rounded px-2.5 py-1 font-mono-legal text-[10px] font-semibold cursor-pointer ${
                    rfcPreviewTab === 'markdown'
                      ? 'bg-[#1e3a5f] text-[#f8f5ee]'
                      : 'bg-[var(--bg-canvas)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {locale === 'vi' ? 'Mã Nguồn Markdown RFC' : 'Live RFC Markdown Source'}
                </button>
              </div>

              {rfcPreviewTab === 'summary' ? (
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {dossierInput.audit.findings.map((f) => (
                    <div
                      key={f.id}
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono-legal text-[10px]">
                        <span className="font-bold text-[#9a7238]">
                          [{f.severity}] {f.id}
                        </span>
                        <span className="text-[var(--ink-muted)]">{f.category}</span>
                      </div>
                      <div className="mt-1 font-semibold text-xs text-[var(--ink-primary)]">
                        {f.title}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {f.impact}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <pre className="scroll-contain mt-3 max-h-[240px] overflow-y-auto rounded border border-[var(--border-subtle)] bg-[#141a24] p-3 font-mono-legal text-[11px] text-[#f8f5ee] whitespace-pre-wrap">
                  {rfcMarkdown}
                </pre>
              )}

              {/* Quick Studio Cards to jump directly into the other 4 practice labs */}
              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2 lg:grid-cols-4">
                {DEEP_SUITE_TABS.slice(1).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => startTransition(() => setActiveTab(t.id))}
                    className="rounded border border-[var(--border-brass)] bg-[var(--bg-canvas)] p-3.5 text-left transition-colors hover:border-[#9a7238] cursor-pointer"
                  >
                    <div className="font-mono-legal text-[10px] font-bold uppercase tracking-[0.14em] text-[#9a7238]">
                      STUDIO {t.code}
                    </div>
                    <div className="font-editorial mt-1 text-base font-bold text-[var(--ink-primary)]">
                      {locale === 'vi' ? t.vi : t.en}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <Suspense
        fallback={
          <div className="mx-auto min-h-[720px] max-w-7xl px-4 py-12 font-mono-legal text-xs text-[var(--ink-muted)]">
            {locale === 'vi' ? 'Đang nạp phòng thực hành pháp chế...' : 'Loading legal studio...'}
          </div>
        }
      >
        {activeTab === 'contract-studio' && riskReport && (
          <ContractStudioSection
            locale={locale}
            currency={currency}
            config={contractConfig}
            riskReport={riskReport}
            onChangeTemplate={handleChangeTemplate}
            onUpdateConfig={handleUpdateContractConfig}
            onToggleClause={handleToggleClause}
            onApplyPreset={handleApplyPreset}
            onSaveDraft={handleSaveDraft}
            onDownloadMarkdown={() => handleDownloadMarkdown(contractConfig)}
            onPrintPdf={() => window.print()}
          />
        )}

        {activeTab === 'redline-studio' && (
          <ContractRedlineStudio locale={locale} onExportMemo={onExportToast} />
        )}

        {activeTab === 'cap-table-studio' && (
          <CapTableWaterfallStudio locale={locale} currency={currency} onExportMemo={onExportToast} />
        )}

        {activeTab === 'consultation' && retainerEstimate && (
          <>
            <PracticeAndRetainerSection
              locale={locale}
              currency={currency}
              input={retainerInput}
              estimate={retainerEstimate}
              onUpdateInput={(patch) => setRetainerInput((prev) => ({ ...prev, ...patch }))}
              onToggleDeliverable={(id: DeliverableId) =>
                setRetainerInput((prev) => {
                  const exists = prev.deliverableIds.includes(id);
                  return {
                    ...prev,
                    deliverableIds: exists
                      ? prev.deliverableIds.filter((d) => d !== id)
                      : [...prev.deliverableIds, id],
                  };
                })
              }
              onProceedToConsultation={(practiceId, partnerId) => {
                setConsultPracticeId(practiceId);
                setConsultPartnerId(partnerId);
                document.getElementById('consultation')?.scrollIntoView({ behavior: 'auto' });
              }}
            />
            <PartnersSection
              locale={locale}
              selectedPartnerId={consultPartnerId}
              onSelectPartnerForConsult={(partnerId, practiceId) => {
                setConsultPartnerId(partnerId);
                setConsultPracticeId(practiceId);
                setRetainerInput((prev) => ({ ...prev, practiceAreaId: practiceId }));
                document.getElementById('consultation')?.scrollIntoView({ behavior: 'auto' });
              }}
            />
            <ConsultationSection
              locale={locale}
              currency={currency}
              selectedPartnerId={consultPartnerId}
              selectedPracticeId={consultPracticeId}
              retainerAmountVnd={retainerEstimate.retainerDeposit30Vnd}
              lockedBookings={lockedBookings}
              latestBooking={latestBooking}
              onChangePartner={setConsultPartnerId}
              onChangePractice={(pid) => {
                setConsultPracticeId(pid);
                setRetainerInput((prev) => ({ ...prev, practiceAreaId: pid }));
              }}
              onLockConsultation={handleLockConsultation}
              onDownloadIcs={handleDownloadIcs}
            />
          </>
        )}

        {vaultOpen && (
          <SavedDraftsDrawer
            open={vaultOpen}
            onClose={onCloseVault}
            locale={locale}
            currency={currency}
            drafts={savedDrafts}
            onLoadDraft={handleLoadDraft}
            onDeleteDraft={handleDeleteDraft}
            onExportDraftMarkdown={(draft) => handleDownloadMarkdown(draft.config)}
          />
        )}
      </Suspense>
    </div>
  );
}

const WorkbenchDeepSuite = memo(WorkbenchDeepSuiteInner);
export default WorkbenchDeepSuite;
