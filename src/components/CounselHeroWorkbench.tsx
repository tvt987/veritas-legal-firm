import {
  lazy,
  memo,
  startTransition,
  Suspense,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ConsultationRegistryEngine,
  type ConsultationBookOutcome,
  type PartnerApiId,
  type TimeSlotApi,
} from '../engines/conflictBookingEngine';
import {
  compareContractClause,
  getRedlineClauseById,
  REDLINE_CLAUSE_TEMPLATES,
} from '../engines/contractRedlineEngine';
import {
  formatMillionsUsd,
  type FiveVesselId,
  type FiveVesselRegime,
  type FiveVesselWaterfallResult,
} from '../engines/fiveVesselWaterfallEngine';
import { evaluatePdpdCompliance, type PdpdAuditResult } from '../engines/pdpdEngine';
import type { ChambersLightingMode, CounselDeskTabId } from '../stage3d/veritasChambersScene';
import type { Locale, RedlineClauseId, RedlinePosture } from '../types/legal';

const VeritasChambersStage3D = lazy(() => import('../stage3d/VeritasChambersStage3D'));

export interface StagePerfSummary {
  fps: number;
  ms: number;
  tier: string;
  draws: number;
  tris: number;
  losClear: boolean;
}

export interface CounselHeroWorkbenchProps {
  locale: Locale;
  exitProceedsM: number;
  onExitProceedsMChange: (nextM: number) => void;
  regime: FiveVesselRegime;
  onRegimeChange: (next: FiveVesselRegime) => void;
  seriesBMult: number | null;
  onSeriesBMultChange: (mult: number | null) => void;
  seriesAMult: number | null;
  onSeriesAMultChange: (mult: number | null) => void;
  seriesACap: number | null;
  onSeriesACapChange: (cap: number | null) => void;
  waterfall: FiveVesselWaterfallResult;
  selectedVessel: FiveVesselId;
  onSelectVessel: (id: FiveVesselId) => void;
  lightingMode: ChambersLightingMode;
  onToggleLighting: () => void;
  cutawayActive: boolean;
  onToggleCutaway: () => void;
  activeDeskTab: CounselDeskTabId;
  onChangeDeskTab: (tab: CounselDeskTabId) => void;
  conflictAlert: boolean;
  onConflictAlertChange: (flag: boolean) => void;
  onTriggerDeepWorkbench: () => void;
  onTelemetryUpdate: (snap: StagePerfSummary) => void;
  onPdpdAuditChange: (audit: PdpdAuditResult) => void;
}

function CounselHeroWorkbenchInner({
  locale,
  exitProceedsM,
  onExitProceedsMChange,
  regime,
  onRegimeChange,
  onSeriesBMultChange,
  onSeriesAMultChange,
  seriesACap,
  onSeriesACapChange,
  waterfall,
  selectedVessel,
  onSelectVessel,
  lightingMode,
  onToggleLighting,
  cutawayActive,
  onToggleCutaway,
  activeDeskTab,
  onChangeDeskTab,
  conflictAlert,
  onConflictAlertChange,
  onTriggerDeepWorkbench,
  onTelemetryUpdate,
  onPdpdAuditChange,
}: CounselHeroWorkbenchProps) {
  const [localExitM, setLocalExitM] = useState<number>(exitProceedsM);
  useEffect(() => {
    setLocalExitM(exitProceedsM);
  }, [exitProceedsM]);
  // Tab 2: Pure-LCS Clause Redline state (deferred to keep interactive INP <16ms)
  const [redlineClauseId, setRedlineClauseId] = useState<RedlineClauseId>('decree-13-cross-border');
  const [redlinePosture, setRedlinePosture] = useState<RedlinePosture>('client-protective');
  const [customClauseText, setCustomClauseText] = useState<string | null>(null);
  const deferredRedlineClauseId = useDeferredValue(redlineClauseId);
  const deferredRedlinePosture = useDeferredValue(redlinePosture);
  const deferredCustomClauseText = useDeferredValue(customClauseText);

  const activeRedlineTmpl = useMemo(
    () => getRedlineClauseById(deferredRedlineClauseId),
    [deferredRedlineClauseId],
  );
  const redlineResult = useMemo(
    () =>
      compareContractClause({
        clauseId: deferredRedlineClauseId,
        posture: deferredRedlinePosture,
        baselineText: activeRedlineTmpl.postures['vendor-standard'],
        proposedText: deferredCustomClauseText ?? activeRedlineTmpl.postures[deferredRedlinePosture],
      }),
    [deferredRedlineClauseId, deferredRedlinePosture, activeRedlineTmpl, deferredCustomClauseText],
  );

  // Tab 3: Vietnam Decree 13/2023/ND-CP 100-Point Matrix state (deferred for <16ms INP)
  const [pdpdSlaHours, setPdpdSlaHours] = useState<number>(48);
  const [pdpdStartDate, setPdpdStartDate] = useState<string>('2026-11-01');
  const [pdpdConsent, setPdpdConsent] = useState<boolean>(true);
  const [pdpdDpia, setPdpdDpia] = useState<boolean>(true);
  const [pdpdCrossBorder, setPdpdCrossBorder] = useState<boolean>(true);
  const [pdpdTia, setPdpdTia] = useState<boolean>(true);
  const [pdpdEncryption, setPdpdEncryption] = useState<boolean>(true);
  const [pdpdDpo, setPdpdDpo] = useState<boolean>(true);

  const deferredPdpdSlaHours = useDeferredValue(pdpdSlaHours);
  const deferredPdpdStartDate = useDeferredValue(pdpdStartDate);
  const deferredPdpdConsent = useDeferredValue(pdpdConsent);
  const deferredPdpdDpia = useDeferredValue(pdpdDpia);
  const deferredPdpdCrossBorder = useDeferredValue(pdpdCrossBorder);
  const deferredPdpdTia = useDeferredValue(pdpdTia);
  const deferredPdpdEncryption = useDeferredValue(pdpdEncryption);
  const deferredPdpdDpo = useDeferredValue(pdpdDpo);

  const pdpdResult = useMemo(() => {
    const res = evaluatePdpdCompliance({
      organization_name: 'Saigon Sovereign Capital JSC',
      role: 'controller_and_processor',
      processes_sensitive_data: true,
      sensitive_data_categories: ['financial'],
      cross_border_transfer: deferredPdpdCrossBorder,
      destination_countries: ['Singapore'],
      data_subject_count: 180_000,
      has_dpia_dossier: deferredPdpdDpia,
      has_tia_dossier: deferredPdpdTia,
      breach_notification_sla_hours: deferredPdpdSlaHours,
      has_dpo_appointed: deferredPdpdDpo,
      has_granular_consent: deferredPdpdConsent,
      has_encryption_at_rest: deferredPdpdEncryption,
      processing_start_date: deferredPdpdStartDate,
    });
    return res;
  }, [
    deferredPdpdSlaHours,
    deferredPdpdStartDate,
    deferredPdpdConsent,
    deferredPdpdDpia,
    deferredPdpdCrossBorder,
    deferredPdpdTia,
    deferredPdpdEncryption,
    deferredPdpdDpo,
  ]);

  // Tab 4: Idempotent Conflict-Check & Counsel Booking state
  const registryRef = useRef<ConsultationRegistryEngine | null>(null);
  if (!registryRef.current) {
    registryRef.current = new ConsultationRegistryEngine();
  }
  const [partnerId, setPartnerId] = useState<PartnerApiId>('partner-quan');
  const [timeSlot, setTimeSlot] = useState<TimeSlotApi>('10:30');
  const [orgName, setOrgName] = useState<string>('Lotus Sovereign Capital JSC');
  const [opposingParty, setOpposingParty] = useState<string>('Orion Industrial Holdings');
  const [idemKey, setIdemKey] = useState<string>('vrt-chambers-key-01');
  const [bookingOutcome, setBookingOutcome] = useState<ConsultationBookOutcome | null>(null);

  const runBookingAttempt = (
    overrideKey?: string,
    overrideSlot?: TimeSlotApi,
    overrideOrg?: string,
    overrideOpp?: string | null,
  ) => {
    const keyToUse = overrideKey ?? idemKey;
    const slotToUse = overrideSlot ?? timeSlot;
    const orgToUse = overrideOrg ?? orgName;
    const oppToUse = overrideOpp !== undefined ? overrideOpp : opposingParty;

    const outcome = registryRef.current!.book(keyToUse, {
      partner_id: partnerId,
      practice_area_id: 'ma-due-diligence',
      date_iso: '2026-12-14',
      time_slot: slotToUse,
      client_name: 'Tran Minh Khoa',
      client_email: 'khoa.tran@lotuscapital.vn',
      organization: orgToUse,
      opposing_party: oppToUse && oppToUse.trim() !== '' ? oppToUse : null,
      confidentiality: 'board-sensitive',
      matter_summary: 'Series B M&A Waterfall & SPA Closing.',
    });
    setBookingOutcome(outcome);
    onConflictAlertChange(!outcome.ok && outcome.detail.code === 'CONFLICT_OF_INTEREST');
  };

  const activeVessel =
    waterfall.vessels.find((v) => v.id === selectedVessel) ?? waterfall.vessels[0];

  const deskTabs: Array<{ id: CounselDeskTabId; en: string; vi: string }> = [
    { id: 'waterfall', en: 'Waterfall', vi: 'Thác Vốn' },
    { id: 'redline', en: 'Redline', vi: 'Đối Chiếu' },
    { id: 'pdpd', en: 'Decree 13', vi: 'Nghị Định 13' },
    { id: 'conflict', en: 'Conflict', vi: 'Xung Đột' },
  ];

  return (
    <section
      id="top"
      className="no-print border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
    >
      <div className="mx-auto max-w-[1600px] px-3 py-3 sm:px-4">
        <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1.94fr)_minmax(350px,1fr)]">
          {/* LEFT (>=64% Desktop Width): Full-Bleed 5-Vessel Carrara & Bronze 3D Hero Stage */}
          <div className="min-w-0">
            <Suspense
              fallback={
                <div className="flex h-[360px] items-center justify-center rounded-lg border border-[#9a7238]/35 bg-[#f4efe6] font-mono-legal text-xs text-[#434b59] sm:h-[580px] lg:h-[640px]">
                  {locale === 'vi'
                    ? 'Đang khởi tạo Phòng Đàm Phán M&A 3D...'
                    : 'Initializing 3D M&A Chambers Monument...'}
                </div>
              }
            >
              <VeritasChambersStage3D
                locale={locale}
                waterfall={waterfall}
                selectedVessel={selectedVessel}
                onSelectVessel={onSelectVessel}
                lightingMode={lightingMode}
                onToggleLighting={onToggleLighting}
                cutawayActive={cutawayActive}
                onToggleCutaway={onToggleCutaway}
                activeDeskTab={activeDeskTab}
                conflictAlert={conflictAlert}
                onTriggerDeepWorkbench={onTriggerDeepWorkbench}
                onTelemetryUpdate={onTelemetryUpdate}
              />
            </Suspense>
          </div>

          {/* RIGHT (<=36% Desktop Width): Focused 4-Tab Counsel Workbench Drawer */}
          <aside
            aria-label={locale === 'vi' ? 'Bàn Thẩm Định Luật Sư' : 'Counsel Workbench'}
            className="min-w-0 rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)] p-3.5 shadow-sm"
          >
            {/* Chambers Header Eyebrow */}
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
              <div>
                <div className="font-mono-legal text-[10px] font-bold uppercase tracking-[0.12em] text-[#9a7238]">
                  {locale === 'vi' ? 'BÀN LUẬT SƯ ĐIỀU HÀNH' : 'COUNSEL WORKBENCH'}
                </div>
                <h1 className="font-editorial text-lg font-bold leading-tight text-[var(--ink-primary)]">
                  {locale === 'vi'
                    ? 'Thác Vốn M&A, Redline & Nghị Định 13'
                    : 'M&A Waterfall, LCS & Decree 13 Desk'}
                </h1>
              </div>
              <span className="rounded border border-[#9a7238]/35 bg-[var(--bg-elevated)] px-2 py-0.5 font-mono-legal text-[10px] font-semibold text-[#9a7238]">
                {formatMillionsUsd(waterfall.exit_proceeds_usd)}
              </span>
            </div>

            {/* 4-Tab Counsel Mode Bar */}
            <div
              role="tablist"
              aria-label="Counsel workbench tabs"
              className="mt-2.5 grid grid-cols-4 gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
            >
              {deskTabs.map((tab) => {
                const active = tab.id === activeDeskTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`counsel-tab-${tab.id}`}
                    onClick={() => {
                      onChangeDeskTab(tab.id);
                      if (tab.id === 'pdpd') {
                        onPdpdAuditChange(pdpdResult);
                      }
                    }}
                    className={`rounded px-1.5 py-1.5 text-center font-mono-legal text-[10px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1e3a5f] text-[#f8f5ee]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {locale === 'vi' ? tab.vi : tab.en}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: 5-Vessel M&A Cap-Table Waterfall */}
            {activeDeskTab === 'waterfall' && (
              <div className="mt-3 space-y-3">
                {/* Exit Valuation Slider ($15M - $120M) */}
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="exit-proceeds-slider"
                      className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-secondary)]"
                    >
                      {locale === 'vi' ? 'Giá Trị Thoái Vốn M&A' : 'Exit Valuation Proceeds'}
                    </label>
                    <span className="font-mono-legal text-sm font-bold text-[#9a7238]">
                      ${localExitM.toFixed(1)}M
                    </span>
                  </div>
                  <input
                    id="exit-proceeds-slider"
                    data-testid="exit-proceeds-slider"
                    type="range"
                    min={15}
                    max={120}
                    step={0.5}
                    value={localExitM}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      setLocalExitM(nextVal);
                      startTransition(() => {
                        onExitProceedsMChange(nextVal);
                      });
                    }}
                    className="mt-2 h-2 w-full accent-[#9a7238] cursor-pointer"
                  />
                  <div className="mt-2 grid grid-cols-4 gap-1">
                    {[15, 45, 65, 120].map((valM) => (
                      <button
                        key={valM}
                        type="button"
                        onClick={() => {
                          setLocalExitM(valM);
                          startTransition(() => {
                            onExitProceedsMChange(valM);
                          });
                        }}
                        className={`rounded border py-1 font-mono-legal text-[10px] font-semibold cursor-pointer ${
                          Math.abs(localExitM - valM) < 0.25
                            ? 'border-[#9a7238] bg-[#9a7238] text-[#f8f5ee]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        ${valM}M
                      </button>
                    ))}
                  </div>
                </div>

                {/* Liquidation Regime Selector */}
                <div>
                  <div className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
                    {locale === 'vi' ? 'Cấu Trúc Ưu Đãi Thanh Khoản' : 'Charter Liquidation Regime'}
                  </div>
                  <div className="mt-1.5 grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'nvca_standard', en: 'NVCA Std', vi: 'Chuẩn NVCA' },
                        { id: 'clean_1x_np', en: 'Clean 1x', vi: '1x Thuần' },
                        { id: 'toxic_2x_double_dip', en: '2x Toxic', vi: 'Bẫy 2x' },
                      ] as const
                    ).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        data-testid={`regime-${r.id}`}
                        onClick={() => {
                          onRegimeChange(r.id);
                          onSeriesBMultChange(null);
                          onSeriesAMultChange(null);
                          onSeriesACapChange(null);
                          onConflictAlertChange(r.id === 'toxic_2x_double_dip');
                        }}
                        className={`rounded border px-2 py-1.5 font-mono-legal text-[10px] font-semibold cursor-pointer ${
                          regime === r.id
                            ? r.id === 'toxic_2x_double_dip'
                              ? 'border-[#b91c1c] bg-[#b91c1c] text-[#f8f5ee]'
                              : 'border-[#1e3a5f] bg-[#1e3a5f] text-[#f8f5ee]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]'
                        }`}
                      >
                        {locale === 'vi' ? r.vi : r.en}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Selected 3D Vessel Tranche Inspector */}
                <div className="rounded border border-[var(--border-brass)] bg-[var(--bg-elevated)]/65 p-2.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono-legal text-[9px] font-bold uppercase tracking-[0.1em] text-[#9a7238]">
                        {locale === 'vi'
                          ? `BỒN #${activeVessel.seniority_rank} ĐANG CHỌN`
                          : `SELECTED VESSEL #${activeVessel.seniority_rank}`}
                      </div>
                      <div className="font-editorial text-base font-bold text-[var(--ink-primary)]">
                        {locale === 'vi' ? activeVessel.label_vi : activeVessel.label_en}
                      </div>
                    </div>
                    <div className="text-right font-mono-legal">
                      <div className="text-sm font-bold text-[var(--ink-primary)]">
                        $
                        {activeVessel.payout_usd.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </div>
                      <div className="text-[10px] text-[#9a7238]">
                        {activeVessel.share_of_exit_pct.toFixed(2)}% ·{' '}
                        {activeVessel.moic !== null ? `${activeVessel.moic.toFixed(2)}x` : 'Common'}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Multiple Override when inspecting Series B or Series A */}
                  {(activeVessel.id === 'series_b' || activeVessel.id === 'series_a') && (
                    <div className="border-t border-[var(--border-subtle)] pt-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-legal text-[10px] text-[var(--ink-secondary)]">
                          {locale === 'vi' ? 'Hệ số ưu đãi:' : 'Liquidation Multiple:'}
                        </span>
                        <div className="inline-flex gap-1">
                          {[1.0, 1.5, 2.0].map((mVal) => {
                            const curMult = activeVessel.liquidation_multiple;
                            return (
                              <button
                                key={mVal}
                                type="button"
                                onClick={() => {
                                  if (activeVessel.id === 'series_b') {
                                    onSeriesBMultChange(mVal);
                                  } else {
                                    onSeriesAMultChange(mVal);
                                  }
                                }}
                                className={`rounded border px-2 py-0.5 font-mono-legal text-[10px] font-semibold cursor-pointer ${
                                  Math.abs(curMult - mVal) < 0.05
                                    ? 'border-[#9a7238] bg-[#9a7238] text-[#f8f5ee]'
                                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                                }`}
                              >
                                {mVal.toFixed(1)}x
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      {activeVessel.id === 'series_a' && activeVessel.participating && (
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="font-mono-legal text-[10px] text-[var(--ink-secondary)]">
                            {locale === 'vi' ? 'Trần tham gia:' : 'Participation Cap:'}
                          </span>
                          <div className="inline-flex gap-1">
                            {[2.0, 3.0, 5.0].map((cVal) => (
                              <button
                                key={cVal}
                                type="button"
                                onClick={() => onSeriesACapChange(cVal)}
                                className={`rounded border px-2 py-0.5 font-mono-legal text-[10px] font-semibold cursor-pointer ${
                                  (seriesACap ?? activeVessel.participation_cap_multiple) === cVal
                                    ? 'border-[#1e3a5f] bg-[#1e3a5f] text-[#f8f5ee]'
                                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                                }`}
                              >
                                {cVal.toFixed(0)}x Cap
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Compact 5-Tranche Ledger Table */}
                  <div className="space-y-1 border-t border-[var(--border-subtle)] pt-2">
                    {waterfall.vessels.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onSelectVessel(v.id)}
                        className={`flex w-full items-center justify-between rounded px-1.5 py-1 text-left font-mono-legal text-[10px] cursor-pointer ${
                          v.id === selectedVessel
                            ? 'bg-[#1e3a5f]/12 font-bold text-[var(--ink-primary)]'
                            : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]'
                        }`}
                      >
                        <span>{locale === 'vi' ? v.label_vi : v.label_en}</span>
                        <span>
                          $
                          {v.payout_usd.toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Exact $0.01 Conservation Invariant Proof */}
                <div className="flex items-center justify-between rounded border border-[#15803d]/35 bg-[#15803d]/10 px-2.5 py-1.5 font-mono-legal text-[10px] font-semibold text-[#15803d] dark:text-[#4ade80]">
                  <span>
                    {locale === 'vi' ? 'Bảo toàn $0.01 tuyệt đối' : 'Exact $0.01 Conservation'}
                  </span>
                  <span>Drift: ${waterfall.conservation_error_usd.toFixed(2)}</span>
                </div>
              </div>
            )}

            {/* TAB 2: XSS-Free Pure-LCS Clause Redline */}
            {activeDeskTab === 'redline' && (
              <div className="mt-3 space-y-2.5">
                <div>
                  <label
                    htmlFor="quick-redline-select"
                    className="block font-mono-legal text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-secondary)]"
                  >
                    {locale === 'vi' ? 'Điều Khoản Thương Mại' : 'Commercial Clause'}
                  </label>
                  <select
                    id="quick-redline-select"
                    value={redlineClauseId}
                    onChange={(e) => {
                      setRedlineClauseId(e.target.value as RedlineClauseId);
                      setCustomClauseText(null);
                    }}
                    className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1.5 pl-2.5 pr-8 font-mono-legal text-[11px] text-[var(--ink-primary)]"
                  >
                    {REDLINE_CLAUSE_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.code} · {t.title[locale]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'vendor-standard', en: 'Vendor', vi: 'Bên Bán' },
                      { id: 'balanced-commercial', en: 'Balanced', vi: 'Cân Bằng' },
                      { id: 'client-protective', en: 'Protective', vi: 'Bảo Vệ' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setRedlinePosture(p.id);
                        setCustomClauseText(null);
                      }}
                      className={`rounded border py-1 font-mono-legal text-[10px] font-semibold cursor-pointer ${
                        redlinePosture === p.id && customClauseText === null
                          ? 'border-[#1e3a5f] bg-[#1e3a5f] text-[#f8f5ee]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]'
                      }`}
                    >
                      {locale === 'vi' ? p.vi : p.en}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono-legal text-[10px]">
                  <span>
                    {locale === 'vi' ? 'Điểm rủi ro:' : 'Risk Score:'}{' '}
                    <strong>{redlineResult.baselineRisk.exposureScore}</strong> {'->'}{' '}
                    <strong className="text-[#15803d] dark:text-[#4ade80]">
                      {redlineResult.proposedRisk.exposureScore}
                    </strong>{' '}
                    ({redlineResult.riskDelta > 0 ? `+${redlineResult.riskDelta}` : redlineResult.riskDelta})
                  </span>
                  <button
                    type="button"
                    data-testid="xss-probe-btn"
                    onClick={() =>
                      setCustomClauseText(
                        'Vendor notifies <script>alert(1)</script> Customer within 72 hours under Article 23 and files Article 24 DPIA and Article 25 TIA within 60 days.',
                      )
                    }
                    className="rounded border border-[#9a7238]/50 px-2 py-0.5 text-[9px] font-bold text-[#9a7238] cursor-pointer"
                  >
                    {locale === 'vi' ? 'Thử XSS Guard' : 'Test XSS Guard'}
                  </button>
                </div>

                {/* Pure-LCS Structured React Token Stream (Zero innerHTML!) */}
                <div
                  data-testid="pure-lcs-token-box"
                  className="scroll-contain max-h-[260px] overflow-y-auto rounded border border-[var(--border-subtle)] bg-[#fbf9f4] p-2.5 text-xs leading-relaxed text-[#16181f]"
                >
                  {redlineResult.tokens.map((tok, idx) => {
                    if (tok.type === 'delete') {
                      return (
                        <span
                          key={idx}
                          className="mr-1 rounded-sm bg-[#fee2e2] px-0.5 text-[#991b1b] line-through"
                        >
                          {tok.value}
                        </span>
                      );
                    }
                    if (tok.type === 'insert') {
                      return (
                        <span
                          key={idx}
                          className="mr-1 rounded-sm bg-[#dcfce7] px-0.5 font-medium text-[#166534]"
                        >
                          {tok.value}
                        </span>
                      );
                    }
                    return <span key={idx}>{tok.value} </span>;
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: Vietnam Decree 13/2023/ND-CP 100-Point Matrix */}
            {activeDeskTab === 'pdpd' && (
              <div className="mt-3 space-y-2.5">
                <div className="flex items-center justify-between rounded border border-[var(--border-brass)] bg-[var(--bg-canvas)] px-2.5 py-2">
                  <div>
                    <div className="font-mono-legal text-[9px] uppercase text-[var(--ink-muted)]">
                      Decree 13/2023/ND-CP
                    </div>
                    <div className="font-mono-legal text-sm font-bold text-[var(--ink-primary)]">
                      {pdpdResult.compliance_score}/100 pts
                    </div>
                  </div>
                  <span
                    data-testid="pdpd-tier-badge"
                    className={`rounded px-2 py-1 font-mono-legal text-[10px] font-bold uppercase ${
                      pdpdResult.risk_tier === 'compliant'
                        ? 'bg-[#15803d]/15 text-[#15803d] dark:text-[#4ade80]'
                        : pdpdResult.risk_tier === 'remediation_required'
                        ? 'bg-[#b45309]/15 text-[#b45309] dark:text-[#fbbf24]'
                        : 'bg-[#b91c1c]/15 text-[#b91c1c] dark:text-[#fda4af]'
                    }`}
                  >
                    {pdpdResult.risk_tier}
                  </span>
                </div>

                {/* Art. 23 72h Breach SLA Selector */}
                <div>
                  <div className="flex items-center justify-between font-mono-legal text-[10px] text-[var(--ink-secondary)]">
                    <span>{locale === 'vi' ? 'SLA Báo Cáo Cục A05 (<=72h):' : 'Art. 23 Breach SLA (<=72h):'}</span>
                    <strong>{pdpdSlaHours}h</strong>
                  </div>
                  <div className="mt-1 grid grid-cols-5 gap-1">
                    {[24, 48, 72, 73, 120].map((hrs) => (
                      <button
                        key={hrs}
                        type="button"
                        data-testid={`sla-btn-${hrs}`}
                        onClick={() => setPdpdSlaHours(hrs)}
                        className={`rounded border py-1 font-mono-legal text-[10px] font-semibold cursor-pointer ${
                          pdpdSlaHours === hrs
                            ? hrs <= 72
                              ? 'border-[#15803d] bg-[#15803d] text-white'
                              : 'border-[#b91c1c] bg-[#b91c1c] text-white'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]'
                        }`}
                      >
                        {hrs}h
                      </button>
                    ))}
                  </div>
                </div>

                {/* Statutory Check Toggles */}
                <div className="grid grid-cols-2 gap-1.5 font-mono-legal text-[10px]">
                  {[
                    {
                      label: locale === 'vi' ? 'Đ.11 Đồng ý tách bạch' : 'Art.11 Consent (15)',
                      val: pdpdConsent,
                      set: setPdpdConsent,
                    },
                    {
                      label: locale === 'vi' ? 'Đ.24 Hồ sơ DPIA (20)' : 'Art.24 DPIA (20)',
                      val: pdpdDpia,
                      set: setPdpdDpia,
                    },
                    {
                      label: locale === 'vi' ? 'Đ.25 Hồ sơ TIA (20)' : 'Art.25 X-Border TIA',
                      val: pdpdTia,
                      set: setPdpdTia,
                    },
                    {
                      label: locale === 'vi' ? 'Đ.26 Mã hóa AES-256' : 'Art.26 Encryption',
                      val: pdpdEncryption,
                      set: setPdpdEncryption,
                    },
                    {
                      label: locale === 'vi' ? 'Đ.28 Bổ nhiệm DPO' : 'Art.28 DPO (15)',
                      val: pdpdDpo,
                      set: setPdpdDpo,
                    },
                    {
                      label: locale === 'vi' ? 'Chuyển dữ liệu quốc tế' : 'Cross-Border Flow',
                      val: pdpdCrossBorder,
                      set: setPdpdCrossBorder,
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => item.set(!item.val)}
                      className={`flex items-center justify-between rounded border px-2 py-1.5 text-left cursor-pointer ${
                        item.val
                          ? 'border-[#1e3a5f] bg-[#1e3a5f]/10 font-semibold text-[var(--ink-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-muted)]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span>{item.val ? 'ON' : 'OFF'}</span>
                    </button>
                  ))}
                </div>

                {/* +60 Calendar-Day Statutory Filing Deadlines */}
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 font-mono-legal text-[10px] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="pdpd-start-input" className="text-[var(--ink-secondary)]">
                      {locale === 'vi' ? 'Ngày bắt đầu xử lý:' : 'Start Date:'}
                    </label>
                    <input
                      id="pdpd-start-input"
                      type="date"
                      value={pdpdStartDate}
                      onChange={(e) => {
                        if (e.target.value) setPdpdStartDate(e.target.value);
                      }}
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px]"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[var(--ink-primary)]">
                    <span>{locale === 'vi' ? 'Hạn nộp DPIA (+60 ngày):' : 'DPIA Deadline (+60d):'}</span>
                    <strong className="text-[#9a7238]">
                      {pdpdResult.statutory_deadlines.dpia_filing_deadline}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: Idempotent Conflict-Check & Counsel Booking */}
            {activeDeskTab === 'conflict' && (
              <div className="mt-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label
                      htmlFor="quick-partner-select"
                      className="block font-mono-legal text-[9px] uppercase text-[var(--ink-secondary)]"
                    >
                      {locale === 'vi' ? 'Luật sư' : 'Partner'}
                    </label>
                    <select
                      id="quick-partner-select"
                      value={partnerId}
                      onChange={(e) => setPartnerId(e.target.value as PartnerApiId)}
                      className="mt-0.5 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1 pl-2 pr-7 font-mono-legal text-[10px]"
                    >
                      <option value="partner-quan">Ls. Minh Quan</option>
                      <option value="partner-vy">Ls. Thao Vy</option>
                      <option value="partner-khang">Ls. Hoang Khang</option>
                      <option value="partner-linh">Ls. Ngoc Linh</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="quick-slot-select"
                      className="block font-mono-legal text-[9px] uppercase text-[var(--ink-secondary)]"
                    >
                      {locale === 'vi' ? 'Khung giờ' : 'Slot (2026-12-14)'}
                    </label>
                    <select
                      id="quick-slot-select"
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value as TimeSlotApi)}
                      className="mt-0.5 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1 pl-2 pr-7 font-mono-legal text-[10px]"
                    >
                      <option value="09:00">09:00 ICT</option>
                      <option value="10:30">10:30 ICT</option>
                      <option value="14:00">14:00 ICT</option>
                      <option value="15:30">15:30 ICT</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={idemKey}
                    onChange={(e) => setIdemKey(e.target.value)}
                    aria-label="Idempotency-Key"
                    placeholder="Idempotency-Key"
                    className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 font-mono-legal text-[10px]"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      aria-label="Client Organization"
                      placeholder="Organization"
                      className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 font-mono-legal text-[10px]"
                    />
                    <input
                      type="text"
                      value={opposingParty}
                      onChange={(e) => setOpposingParty(e.target.value)}
                      aria-label="Opposing Party"
                      placeholder="Opposing Party"
                      className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 font-mono-legal text-[10px]"
                    />
                  </div>
                </div>

                {/* 1-Click Idempotency & Conflict Verification Matrix */}
                <div className="grid grid-cols-2 gap-1 font-mono-legal text-[10px]">
                  <button
                    type="button"
                    data-testid="book-clean-btn"
                    onClick={() => runBookingAttempt()}
                    className="rounded bg-[#1e3a5f] px-2 py-1.5 font-semibold text-[#f8f5ee] cursor-pointer"
                  >
                    {locale === 'vi' ? 'Đặt Lịch / Replay' : 'Book / Replay'}
                  </button>
                  <button
                    type="button"
                    data-testid="book-mismatch-btn"
                    onClick={() =>
                      runBookingAttempt(idemKey, timeSlot === '10:30' ? '15:30' : '10:30')
                    }
                    className="rounded border border-[#b45309] bg-[#b45309]/12 px-2 py-1.5 font-semibold text-[#b45309] dark:text-[#fbbf24] cursor-pointer"
                  >
                    409 Mismatch
                  </button>
                  <button
                    type="button"
                    data-testid="book-conflict-btn"
                    onClick={() =>
                      runBookingAttempt(
                        'vrt-conflict-probe-99',
                        '09:00',
                        'Challenger Corp',
                        'Apex Meridian Ventures JSC',
                      )
                    }
                    className="rounded border border-[#b91c1c] bg-[#b91c1c]/12 px-2 py-1.5 font-semibold text-[#b91c1c] dark:text-[#fda4af] cursor-pointer"
                  >
                    409 Conflict
                  </button>
                  <button
                    type="button"
                    data-testid="book-slotlock-btn"
                    onClick={() =>
                      runBookingAttempt(
                        `vrt-lock-${registryRef.current!.getLockedSlotCount() + 10}`,
                        timeSlot,
                        'Mekong Clean Energy JSC',
                        null,
                      )
                    }
                    className="rounded border border-[var(--border-brass)] bg-[var(--bg-canvas)] px-2 py-1.5 font-semibold text-[var(--ink-primary)] cursor-pointer"
                  >
                    409 Slot Lock
                  </button>
                </div>

                {/* Live HTTP Verdict Box */}
                {bookingOutcome && (
                  <div
                    data-testid="booking-verdict-box"
                    className={`rounded border p-2 font-mono-legal text-[10px] ${
                      bookingOutcome.ok
                        ? 'border-[#15803d]/40 bg-[#15803d]/10 text-[#15803d] dark:text-[#4ade80]'
                        : 'border-[#b91c1c]/40 bg-[#b91c1c]/10 text-[#b91c1c] dark:text-[#fda4af]'
                    }`}
                  >
                    {bookingOutcome.ok ? (
                      <div>
                        <div className="font-bold">
                          HTTP {bookingOutcome.status_code} ·{' '}
                          {bookingOutcome.record.idempotent_replay
                            ? 'IDEMPOTENT REPLAY'
                            : 'CREATED · CLEARED'}
                        </div>
                        <div className="mt-0.5">
                          Matter: {bookingOutcome.record.matter_code} · {bookingOutcome.record.slot_key}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="font-bold">
                          HTTP 409 · {bookingOutcome.detail.code}
                        </div>
                        <div className="mt-0.5 leading-snug">{bookingOutcome.detail.message}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}

export const CounselHeroWorkbench = memo(CounselHeroWorkbenchInner);
