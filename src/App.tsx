import { useEffect, useMemo, useState } from 'react';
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
import { ContractStudioSection } from './components/ContractStudioSection';
import { PracticeAndRetainerSection } from './components/PracticeAndRetainerSection';
import { PartnersSection } from './components/PartnersSection';
import { ConsultationSection } from './components/ConsultationSection';
import { SavedDraftsDrawer } from './components/SavedDraftsDrawer';
import { Footer } from './components/Footer';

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
  const [theme, setTheme] = useState<ThemeMode>('dark');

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
    // Stress-test mode: remove critical IP, Liability Cap & Milestone Escrow to highlight risk engine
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
      />

      <main>
        <HeroSection
          locale={locale}
          activeTemplate={activeTemplate}
          riskReport={riskReport}
        />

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

        <PracticeAndRetainerSection
          locale={locale}
          currency={currency}
          input={retainerInput}
          estimate={retainerEstimate}
          onUpdateInput={handleUpdateRetainerInput}
          onToggleDeliverable={handleToggleDeliverable}
          onProceedToConsultation={handleProceedToConsultation}
        />

        <PartnersSection
          locale={locale}
          selectedPartnerId={consultPartnerId}
          onSelectPartnerForConsult={handleSelectPartnerForConsult}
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
      </main>

      <Footer locale={locale} />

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

      {/* Non-intrusive Executive Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 max-w-sm rounded-md border border-[#b88940] bg-[#13151b] px-4 py-3 text-xs font-medium text-[#f2efe8] shadow-2xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
