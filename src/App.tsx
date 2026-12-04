import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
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
  ThemeMode,
} from './types/legal';
import {
  buildSavedDraftRecord,
  createDefaultContractConfig,
  evaluateContractRisk,
  generateContractMarkdown,
  getTemplateById,
  LEGAL_CLAUSES,
  loadSavedDrafts,
  persistSavedDrafts,
} from './engines/contractEngine';
import {
  estimateCorporateRetainer,
  generateConsultationIcs,
  loadLockedConsultations,
  lockConsultationSlot,
  persistLockedConsultations,
} from './engines/retainer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { Footer } from './components/Footer';
import { StudioShortcutLegend } from './components/StudioShortcutLegend';
import {
  STUDIO_EVENTS,
  shouldIgnoreKeyboardEvent,
} from './engines/studioRuntime';

const ContractStudioSection = lazy(() =>
  import('./components/ContractStudioSection').then((m) => ({
    default: m.ContractStudioSection,
  }))
);

const ContractRedlineStudio = lazy(() => import('./components/ContractRedlineStudio'));

const CapTableWaterfallStudio = lazy(() => import('./components/CapTableWaterfallStudio'));

const PracticeAndRetainerSection = lazy(() =>
  import('./components/PracticeAndRetainerSection').then((m) => ({
    default: m.PracticeAndRetainerSection,
  }))
);

const PartnersSection = lazy(() =>
  import('./components/PartnersSection').then((m) => ({
    default: m.PartnersSection,
  }))
);

const ConsultationSection = lazy(() =>
  import('./components/ConsultationSection').then((m) => ({
    default: m.ConsultationSection,
  }))
);

const SavedDraftsDrawer = lazy(() =>
  import('./components/SavedDraftsDrawer').then((m) => ({
    default: m.SavedDraftsDrawer,
  }))
);

function SectionLoadingShell({ label }: { label: string }) {
  return (
    <div
      className="no-print border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14"
      aria-busy="true"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="font-mono-legal text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            {label}
          </div>
          <div className="mt-4 h-4 w-56 rounded bg-[var(--bg-elevated)]" />
          <div className="mt-3 h-28 w-full rounded bg-[var(--bg-elevated)]/70" />
        </div>
      </div>
    </div>
  );
}

function triggerTextFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [locale, setLocale] = useState<Locale>('vi');
  const [currency, setCurrency] = useState<Currency>('VND');
  const [theme, setTheme] = useState<ThemeMode>('light');

  // Contract Studio state
  const [contractConfig, setContractConfig] = useState<ContractDraftConfig>(() =>
    createDefaultContractConfig('software-msa')
  );
  const [savedDrafts, setSavedDrafts] = useState<SavedContractDraft[]>(() => loadSavedDrafts());
  const [vaultOpen, setVaultOpen] = useState<boolean>(false);

  // Corporate Fee & Retainer Estimator state
  const [retainerInput, setRetainerInput] = useState<RetainerEstimateInput>({
    practiceAreaId: 'ma-due-diligence',
    engagementModel: 'fixed-project',
    companyTier: 'scaleup',
    deliverableIds: ['bilingual-redline'],
  });

  // Consultation Locker state
  const [consultPartnerId, setConsultPartnerId] = useState<string>('partner-quan');
  const [consultPracticeId, setConsultPracticeId] = useState<PracticeAreaId>('ma-due-diligence');
  const [lockedBookings, setLockedBookings] = useState<ConsultationBooking[]>(() =>
    loadLockedConsultations()
  );
  const [latestBooking, setLatestBooking] = useState<ConsultationBooking | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [shortcutLegendOpen, setShortcutLegendOpen] = useState<boolean>(false);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Wave 9 VIP Pro Studio Global Keyboard Shortcuts
  useEffect(() => {
    const sectionHotkeys: Record<string, string> = {
      '1': 'top',
      '2': 'contract-studio',
      '3': 'redline-studio',
      '4': 'cap-table-studio',
      '5': 'consultation',
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShortcutLegendOpen((open) => (open ? false : open));
        setVaultOpen((open) => (open ? false : open));
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        shouldIgnoreKeyboardEvent(
          target,
          e.key,
          e.ctrlKey || e.metaKey || e.altKey
        )
      ) {
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setShortcutLegendOpen((open) => !open);
        return;
      }
      const mappedSection = sectionHotkeys[e.key];
      if (mappedSection) {
        e.preventDefault();
        if (mappedSection === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(mappedSection)?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }
        return;
      }
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent(STUDIO_EVENTS.toggleSim));
        return;
      }
      const lower = e.key.toLowerCase();
      if (lower === 'r') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent(STUDIO_EVENTS.resetCamera));
        return;
      }
      if (lower === 'l') {
        e.preventDefault();
        setLocale((prev) => (prev === 'vi' ? 'en' : 'vi'));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const activeTemplate = useMemo(
    () => getTemplateById(contractConfig.templateId),
    [contractConfig.templateId]
  );

  const riskReport = useMemo(() => evaluateContractRisk(contractConfig), [contractConfig]);

  const retainerEstimate = useMemo(
    () => estimateCorporateRetainer(retainerInput),
    [retainerInput]
  );

  const handleChangeTemplate = (templateId: ContractTemplateId) => {
    const tmpl = getTemplateById(templateId);
    setContractConfig((prev) => ({
      ...prev,
      templateId,
      contractValueVnd: tmpl.defaultValueVnd,
      enabledClauses: [...tmpl.recommendedClauses],
    }));
  };

  const handleUpdateContractConfig = (patch: Partial<ContractDraftConfig>) => {
    setContractConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleClause = (clauseId: ClauseId) => {
    setContractConfig((prev) => {
      const exists = prev.enabledClauses.includes(clauseId);
      const next = exists
        ? prev.enabledClauses.filter((id) => id !== clauseId)
        : [...prev.enabledClauses, clauseId];
      return { ...prev, enabledClauses: next };
    });
  };

  const handleApplyPreset = (preset: 'full' | 'recommended' | 'stress-test') => {
    if (preset === 'full') {
      setContractConfig((prev) => ({
        ...prev,
        enabledClauses: LEGAL_CLAUSES.map((c) => c.id),
      }));
      return;
    }
    if (preset === 'recommended') {
      const tmpl = getTemplateById(contractConfig.templateId);
      setContractConfig((prev) => ({
        ...prev,
        enabledClauses: [...tmpl.recommendedClauses],
      }));
      return;
    }
    setContractConfig((prev) => ({
      ...prev,
      enabledClauses: ['force_majeure', 'non_solicitation'],
    }));
  };

  const handleSaveDraft = () => {
    const record = buildSavedDraftRecord(contractConfig);
    const updated = [record, ...savedDrafts];
    setSavedDrafts(updated);
    persistSavedDrafts(updated);
    showToast(
      locale === 'vi'
        ? `Đã lưu bản nháp ${record.refCode} (Điểm bảo vệ: ${record.score}/100)`
        : `Saved draft ${record.refCode} to Vault (Protection Score: ${record.score}/100)`
    );
  };

  const handleDeleteDraft = (id: string) => {
    const updated = savedDrafts.filter((d) => d.id !== id);
    setSavedDrafts(updated);
    persistSavedDrafts(updated);
  };

  const handleLoadDraft = (draft: SavedContractDraft) => {
    setContractConfig({
      ...draft.config,
      enabledClauses: [...draft.config.enabledClauses],
    });
    showToast(
      locale === 'vi'
        ? `Đã nạp bản nháp ${draft.refCode} vào Contract Studio`
        : `Loaded ${draft.refCode} into Contract Studio`
    );
  };

  const handleDownloadMarkdown = (draftConfig = contractConfig) => {
    const tmpl = getTemplateById(draftConfig.templateId);
    const md = generateContractMarkdown(draftConfig, currency, locale);
    const slug = `${tmpl.code.toLowerCase()}-${draftConfig.effectiveDate}.md`;
    triggerTextFileDownload(slug, md, 'text/markdown');
    showToast(
      locale === 'vi'
        ? `Đã xuất bản nháp song ngữ ${slug}`
        : `Exported bilingual legal draft ${slug}`
    );
  };

  const handleExportRedlineMemo = (
    filename: string,
    content: string,
    mimeType: string,
    toastText: string
  ) => {
    triggerTextFileDownload(filename, content, mimeType);
    showToast(toastText);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleUpdateRetainerInput = (patch: Partial<RetainerEstimateInput>) => {
    setRetainerInput((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleDeliverable = (id: DeliverableId) => {
    setRetainerInput((prev) => {
      const exists = prev.deliverableIds.includes(id);
      return {
        ...prev,
        deliverableIds: exists
          ? prev.deliverableIds.filter((d) => d !== id)
          : [...prev.deliverableIds, id],
      };
    });
  };

  const handleProceedToConsultation = (
    practiceId: PracticeAreaId,
    partnerId: string,
    _retainerVnd: number
  ) => {
    setConsultPracticeId(practiceId);
    setConsultPartnerId(partnerId);
    document.getElementById('consultation')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectPartnerForConsult = (partnerId: string, practiceId: PracticeAreaId) => {
    setConsultPartnerId(partnerId);
    setConsultPracticeId(practiceId);
    setRetainerInput((prev) => ({ ...prev, practiceAreaId: practiceId }));
    document.getElementById('consultation')?.scrollIntoView({ behavior: 'smooth' });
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
    showToast(
      locale === 'vi'
        ? `Đã khóa khung giờ ${res.booking.dateIso} ${res.booking.time} · Mã hồ sơ ${res.booking.matterCode}`
        : `Locked slot ${res.booking.dateIso} ${res.booking.time} · Matter ${res.booking.matterCode}`
    );
    return { ok: true };
  };

  const handleDownloadIcs = (booking: ConsultationBooking) => {
    const ics = generateConsultationIcs(booking, locale);
    triggerTextFileDownload(`${booking.matterCode.toLowerCase()}-veritas.ics`, ics, 'text/calendar');
    showToast(
      locale === 'vi'
        ? `Đã tải vé lịch ${booking.matterCode}.ics`
        : `Downloaded calendar pass ${booking.matterCode}.ics`
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors duration-200">
      <Header
        locale={locale}
        onLocaleChange={setLocale}
        currency={currency}
        onCurrencyChange={setCurrency}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        savedCount={savedDrafts.length}
        onOpenVault={() => setVaultOpen(true)}
        onToggleShortcuts={() => setShortcutLegendOpen((prev) => !prev)}
      />

      <main>
        <HeroSection
          locale={locale}
          activeTemplate={activeTemplate}
          riskReport={riskReport}
        />

        <Suspense fallback={<SectionLoadingShell label="Loading Bilingual Contract Studio..." />}>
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
            onPrintPdf={handlePrintPdf}
          />
        </Suspense>

        <Suspense fallback={<SectionLoadingShell label="Loading Contract Redline Diff Studio..." />}>
          <ContractRedlineStudio locale={locale} onExportMemo={handleExportRedlineMemo} />
        </Suspense>

        <Suspense
          fallback={
            <SectionLoadingShell label="Loading M&A Cap-Table Dilution & Liquidation Waterfall..." />
          }
        >
          <CapTableWaterfallStudio
            locale={locale}
            currency={currency}
            onExportMemo={handleExportRedlineMemo}
          />
        </Suspense>

        <Suspense fallback={<SectionLoadingShell label="Loading Practice Desks & Fee Estimator..." />}>
          <PracticeAndRetainerSection
            locale={locale}
            currency={currency}
            input={retainerInput}
            estimate={retainerEstimate}
            onUpdateInput={handleUpdateRetainerInput}
            onToggleDeliverable={handleToggleDeliverable}
            onProceedToConsultation={handleProceedToConsultation}
          />
        </Suspense>

        <Suspense fallback={<SectionLoadingShell label="Loading Senior Partner Directory..." />}>
          <PartnersSection
            locale={locale}
            selectedPartnerId={consultPartnerId}
            onSelectPartnerForConsult={handleSelectPartnerForConsult}
          />
        </Suspense>

        <Suspense fallback={<SectionLoadingShell label="Loading Confidential Consultation Locker..." />}>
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
        </Suspense>
      </main>

      <Footer locale={locale} />

      <StudioShortcutLegend
        open={shortcutLegendOpen}
        locale={locale}
        onClose={() => setShortcutLegendOpen(false)}
      />

      {vaultOpen && (
        <Suspense fallback={null}>
          <SavedDraftsDrawer
            open={vaultOpen}
            onClose={() => setVaultOpen(false)}
            locale={locale}
            currency={currency}
            drafts={savedDrafts}
            onLoadDraft={handleLoadDraft}
            onDeleteDraft={handleDeleteDraft}
            onExportDraftMarkdown={(draft) => handleDownloadMarkdown(draft.config)}
          />
        </Suspense>
      )}

      {/* Non-intrusive Executive Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 max-w-sm rounded-md border border-[#b88940] bg-[#1e3a5f] px-4 py-3 text-xs font-medium text-[#faf8f3] shadow-2xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
