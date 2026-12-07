import {
  lazy,
  startTransition,
  Suspense,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CounselHeroWorkbench,
  type StagePerfSummary,
} from './components/CounselHeroWorkbench';
import type { VeritasDeepTabId } from './components/WorkbenchDeepSuite';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { StudioShortcutLegend } from './components/StudioShortcutLegend';
import {
  solveFiveVesselWaterfall,
  type FiveVesselId,
  type FiveVesselRegime,
} from './engines/fiveVesselWaterfallEngine';
import { evaluatePdpdCompliance, type PdpdAuditResult } from './engines/pdpdEngine';
import { STUDIO_EVENTS, shouldIgnoreKeyboardEvent } from './engines/studioRuntime';
import type { ChambersLightingMode, CounselDeskTabId } from './stage3d/veritasChambersScene';
import type { Currency, Locale, ThemeMode } from './types/legal';

const WorkbenchDeepSuite = lazy(() => import('./components/WorkbenchDeepSuite'));
const ProjectDocsDrawer = lazy(() => import('./components/ProjectDocsDrawer'));

function readInitialVaultCount(): number {
  try {
    const raw = window.localStorage.getItem('veritas_saved_drafts_v1');
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

function triggerTextDownload(filename: string, content: string, mimeType: string): void {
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
  const [locale, setLocale] = useState<Locale>('en');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [lightingMode, setLightingMode] = useState<ChambersLightingMode>('daylight');
  const [cutawayActive, setCutawayActive] = useState<boolean>(false);
  const [activeDeskTab, setActiveDeskTab] = useState<CounselDeskTabId>('waterfall');
  const [conflictAlert, setConflictAlert] = useState<boolean>(false);

  // 5-Vessel M&A Cap-Table Waterfall state ($15M - $120M hero control, $0 - $500M engine)
  const [exitProceedsM, setExitProceedsM] = useState<number>(65);
  const [regime, setRegime] = useState<FiveVesselRegime>('nvca_standard');
  const [selectedVessel, setSelectedVessel] = useState<FiveVesselId>('founders');
  const [seriesBMult, setSeriesBMult] = useState<number | null>(null);
  const [seriesAMult, setSeriesAMult] = useState<number | null>(null);
  const [seriesACap, setSeriesACap] = useState<number | null>(null);

  // Deferred deep workbench (Rule 5: <=4 eager T=0 chunks + 1 deferred workbench-deep chunk)
  const [deepMounted, setDeepMounted] = useState<boolean>(false);
  const [requestedDeepTab, setRequestedDeepTab] = useState<VeritasDeepTabId>('closing-rfc-brief');
  const [requestSeq, setRequestSeq] = useState<number>(0);
  const [vaultOpen, setVaultOpen] = useState<boolean>(false);
  const [docsOpen, setDocsOpen] = useState<boolean>(false);
  const [docsMounted, setDocsMounted] = useState<boolean>(false);
  const [savedCount, setSavedCount] = useState<number>(() => readInitialVaultCount());
  const [shortcutLegendOpen, setShortcutLegendOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const deepMountedRef = useRef<boolean>(false);
  deepMountedRef.current = deepMounted;

  const [perfSummary, setPerfSummary] = useState<StagePerfSummary>({
    fps: 60,
    ms: 2.1,
    tier: 'SW',
    draws: 52,
    tris: 38400,
    losClear: true,
  });

  const handleTelemetryUpdate = useCallback((snap: StagePerfSummary) => {
    if (!deepMountedRef.current) return;
    startTransition(() => {
      setPerfSummary((prev) => {
        if (
          prev.tier === snap.tier &&
          prev.losClear === snap.losClear &&
          Math.abs(prev.fps - snap.fps) < 8
        ) {
          return prev;
        }
        return snap;
      });
    });
  }, []);

  const [pdpdAudit, setPdpdAudit] = useState<PdpdAuditResult>(() =>
    evaluatePdpdCompliance({
      organization_name: 'Saigon Sovereign Capital JSC',
      role: 'controller_and_processor',
      processes_sensitive_data: true,
      sensitive_data_categories: ['financial'],
      cross_border_transfer: true,
      destination_countries: ['Singapore'],
      data_subject_count: 180_000,
      has_dpia_dossier: true,
      has_tia_dossier: true,
      breach_notification_sla_hours: 48,
      has_dpo_appointed: true,
      has_granular_consent: true,
      has_encryption_at_rest: true,
      processing_start_date: '2026-11-01',
    }),
  );

  const deferredExitProceedsM = useDeferredValue(exitProceedsM);
  const deferredRegime = useDeferredValue(regime);
  const deferredSeriesBMult = useDeferredValue(seriesBMult);
  const deferredSeriesAMult = useDeferredValue(seriesAMult);
  const deferredSeriesACap = useDeferredValue(seriesACap);

  const waterfall = useMemo(
    () =>
      solveFiveVesselWaterfall({
        exit_proceeds_usd: deferredExitProceedsM * 1_000_000,
        regime: deferredRegime,
        series_b_multiple_override: deferredSeriesBMult,
        series_a_multiple_override: deferredSeriesAMult,
        series_a_cap_multiple_override: deferredSeriesACap,
      }),
    [
      deferredExitProceedsM,
      deferredRegime,
      deferredSeriesBMult,
      deferredSeriesAMult,
      deferredSeriesACap,
    ],
  );

  const deferredWaterfall = useDeferredValue(waterfall);

  const theme: ThemeMode = lightingMode === 'evening' ? 'dark' : 'light';

  useEffect(() => {
    const anyModalOpen = vaultOpen || shortcutLegendOpen || docsOpen;
    window.dispatchEvent(
      new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: anyModalOpen } }),
    );
  }, [vaultOpen, shortcutLegendOpen, docsOpen]);

  useEffect(() => {
    const root = document.documentElement;
    if (lightingMode === 'evening') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [lightingMode]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Wave 15 Anti-Lag: post-scroll 280ms settle mount via startTransition (never mid-wheel-burst!)
  useEffect(() => {
    if (deepMounted) return;
    let settleTimer = 0;
    const prefetchTimer = window.setTimeout(() => {
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      const run = () => { void import('./components/WorkbenchDeepSuite').catch(() => {}); };
      if (ric) ric(run, { timeout: 2400 });
      else run();
    }, 2800);
    const armSettle = () => {
      if (window.scrollY > 28) {
        if (settleTimer) window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => {
          startTransition(() => setDeepMounted(true));
        }, 280);
      }
    };
    window.addEventListener('scroll', armSettle, { passive: true });
    window.addEventListener('wheel', armSettle, { passive: true });
    return () => {
      window.clearTimeout(prefetchTimer);
      if (settleTimer) window.clearTimeout(settleTimer);
      window.removeEventListener('scroll', armSettle);
      window.removeEventListener('wheel', armSettle);
    };
  }, [deepMounted]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3000);
  }, []);

  const handleExportToast = useCallback(
    (filename: string, content: string, mimeType: string, toastText: string) => {
      triggerTextDownload(filename, content, mimeType);
      showToast(toastText);
    },
    [showToast],
  );

  const handleToggleLighting = useCallback(() => {
    startTransition(() => {
      setLightingMode((prev) => (prev === 'daylight' ? 'evening' : 'daylight'));
    });
  }, []);

  const handleToggleCutaway = useCallback(() => {
    startTransition(() => {
      setCutawayActive((prev) => !prev);
    });
  }, []);

  const handleChangeDeskTab = useCallback((nextTab: CounselDeskTabId) => {
    startTransition(() => {
      setActiveDeskTab(nextTab);
    });
  }, []);

  const handleChangeCurrency = useCallback((nextCurrency: Currency) => {
    startTransition(() => {
      setCurrency(nextCurrency);
    });
  }, []);

  const handleChangeLocale = useCallback((nextLocale: Locale) => {
    startTransition(() => {
      setLocale(nextLocale);
    });
  }, []);

  const handleTriggerDeepWorkbench = useCallback(() => {
    startTransition(() => {
      setDeepMounted(true);
      setRequestedDeepTab('closing-rfc-brief');
      setRequestSeq((s) => s + 1);
      setCutawayActive(false);
      setExitProceedsM(38);
      setRegime('toxic_2x_double_dip');
      setConflictAlert(true);
      setActiveDeskTab('conflict');
    });
  }, []);

  const handleJumpSection = useCallback((sectionId: string) => {
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    const validTabIds: VeritasDeepTabId[] = [
      'closing-rfc-brief',
      'contract-studio',
      'redline-studio',
      'cap-table-studio',
      'consultation',
    ];
    const matchedTab = validTabIds.includes(sectionId as VeritasDeepTabId)
      ? (sectionId as VeritasDeepTabId)
      : 'closing-rfc-brief';
    startTransition(() => {
      setDeepMounted(true);
      setRequestedDeepTab(matchedTab);
      setRequestSeq((s) => s + 1);
    });
    window.setTimeout(() => {
      const targetEl =
        document.getElementById(sectionId) ?? document.getElementById('deep-workbench-suite');
      targetEl?.scrollIntoView({
        behavior: 'auto',
        block: 'start',
      });
    }, 60);
  }, []);

  // Global Studio Keyboard Shortcuts (1-5 sections, Space pause, R reset, L locale, ? help)
  useEffect(() => {
    const sectionHotkeys: Record<string, string> = {
      '1': 'top',
      '2': 'closing-rfc-brief',
      '3': 'contract-studio',
      '4': 'redline-studio',
      '5': 'consultation',
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShortcutLegendOpen(false);
        setVaultOpen(false);
        setDocsOpen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (shouldIgnoreKeyboardEvent(target, e.key, e.ctrlKey || e.metaKey || e.altKey)) {
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setShortcutLegendOpen((open) => !open);
        return;
      }
      const mapped = sectionHotkeys[e.key];
      if (mapped) {
        e.preventDefault();
        handleJumpSection(mapped);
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
  }, [handleJumpSection]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors duration-200">
      <Header
        locale={locale}
        onLocaleChange={handleChangeLocale}
        currency={currency}
        onCurrencyChange={handleChangeCurrency}
        theme={theme}
        onToggleTheme={handleToggleLighting}
        savedCount={savedCount}
        onOpenVault={() => {
          startTransition(() => {
            setDeepMounted(true);
            setVaultOpen(true);
          });
        }}
        onJumpSection={handleJumpSection}
        onToggleShortcuts={() => setShortcutLegendOpen((prev) => !prev)}
        docsTriggerSlot={
          <button
            type="button"
            data-testid="project-docs-launcher"
            onPointerEnter={() => {
              void import('./components/ProjectDocsDrawer').catch(() => {});
            }}
            onFocus={() => {
              void import('./components/ProjectDocsDrawer').catch(() => {});
            }}
            onPointerDown={() => {
              void import('./components/ProjectDocsDrawer').catch(() => {});
            }}
            onClick={() => {
              setDocsMounted(true);
              setDocsOpen(true);
            }}
            aria-label={
              locale === 'vi'
                ? 'Mở Tài Liệu Dự Án & Kiến Trúc Kỹ Thuật'
                : 'Open Project Docs & Tech Architecture'
            }
            className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[#9a7238] bg-[#1e3a5f] px-1.5 font-mono-legal text-[10px] font-semibold text-[#f8f5ee] transition-colors hover:bg-[#9a7238] md:px-2.5 md:text-[11px] cursor-pointer"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-[#f3cf7a]"
            >
              <path d="M3.5 4.25A1.75 1.75 0 0 1 5.25 2.5H15.5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5.25A1.75 1.75 0 0 1 3.5 15.75V4.25Z" />
              <path d="M6.5 2.5v15" />
              <path d="M9.25 6.75h4.5" />
              <path d="M9.25 10h4.5" />
              <path d="M9.25 13.25h3" />
            </svg>
            <span className="md:hidden">Docs</span>
            <span className="hidden md:inline">
              {locale === 'vi' ? 'Tài Liệu' : 'Docs & Tech'}
            </span>
          </button>
        }
      />

      <main>
        <CounselHeroWorkbench
          locale={locale}
          exitProceedsM={exitProceedsM}
          onExitProceedsMChange={(nextM) => startTransition(() => setExitProceedsM(nextM))}
          regime={regime}
          onRegimeChange={(nextRegime) => startTransition(() => setRegime(nextRegime))}
          seriesBMult={seriesBMult}
          onSeriesBMultChange={(m) => startTransition(() => setSeriesBMult(m))}
          seriesAMult={seriesAMult}
          onSeriesAMultChange={(m) => startTransition(() => setSeriesAMult(m))}
          seriesACap={seriesACap}
          onSeriesACapChange={(c) => startTransition(() => setSeriesACap(c))}
          waterfall={waterfall}
          selectedVessel={selectedVessel}
          onSelectVessel={(id) => startTransition(() => setSelectedVessel(id))}
          lightingMode={lightingMode}
          onToggleLighting={handleToggleLighting}
          cutawayActive={cutawayActive}
          onToggleCutaway={handleToggleCutaway}
          activeDeskTab={activeDeskTab}
          onChangeDeskTab={handleChangeDeskTab}
          conflictAlert={conflictAlert}
          onConflictAlertChange={(flag) => startTransition(() => setConflictAlert(flag))}
          onTriggerDeepWorkbench={handleTriggerDeepWorkbench}
          onTelemetryUpdate={handleTelemetryUpdate}
          onPdpdAuditChange={(audit) => startTransition(() => setPdpdAudit(audit))}
        />

        {deepMounted ? (
          <Suspense
            fallback={
              <section className="no-print min-h-[840px] border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 py-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)] p-6 font-mono-legal text-xs text-[var(--ink-muted)]">
                    {locale === 'vi'
                      ? 'Đang nạp Hồ Sơ Khóa Sổ A4, Contract Studio & VietQR...'
                      : 'Loading Closing Memo A4 Dossier, Contract Studio & VietQR Desk...'}
                  </div>
                </div>
              </section>
            }
          >
            <WorkbenchDeepSuite
              locale={locale}
              currency={currency}
              waterfall={deferredWaterfall}
              pdpdAudit={pdpdAudit}
              perfSummary={perfSummary}
              vaultOpen={vaultOpen}
              requestedTab={requestedDeepTab}
              requestSeq={requestSeq}
              onCloseVault={() => setVaultOpen(false)}
              onSavedCountChange={setSavedCount}
              onExportToast={handleExportToast}
            />
          </Suspense>
        ) : (
          <section
            id="deep-workbench-preview"
            className="no-print min-h-[820px] border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 py-10"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)] p-6 shadow-sm">
                <div className="font-mono-legal text-[10px] font-bold uppercase tracking-[0.16em] text-[#9a7238]">
                  MEMO-VRT-MNA-2026 ·{' '}
                  {locale === 'vi'
                    ? 'TỔ HỢP SOẠN THẢO HỢP ĐỒNG, REDLINE & KHÓA SỔ A4'
                    : 'CLOSING MEMO A4 DOSSIER, BILINGUAL CONTRACT STUDIO & VIETQR'}
                </div>
                <h2 className="font-editorial mt-2 text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
                  {locale === 'vi'
                    ? 'Cuộn xuống hoặc mở Bàn Pháp Chế Chuyên Sâu'
                    : 'Scroll or Open Full Closing Memo & Bilingual Legal Suite'}
                </h2>
                <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {locale === 'vi'
                    ? 'Bao gồm Hồ sơ Khóa sổ A4 chuẩn Strict-CSP, Trình tạo Hợp đồng Song ngữ 8 điều khoản, Phòng đối chiếu Redline LCS toàn văn, Mô phỏng SAFE Post-Money và Khóa lịch Luật sư qua Techcombank VietQR.'
                    : 'Includes the Strict-CSP Printable A4 Closing Memo & Architecture RFC Exporter, 8-Clause Bilingual Contract Builder, Full-Text LCS Redline Studio, Post-Money SAFE Dilution Matrix, and Techcombank VietQR Retainer Desk.'}
                </p>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => setDeepMounted(true)}
                    className="rounded bg-[#1e3a5f] px-4 py-2 font-mono-legal text-xs font-semibold text-[#f8f5ee] transition-colors hover:bg-[#9a7238] cursor-pointer"
                  >
                    {locale === 'vi'
                      ? 'Mở Toàn Bộ Bàn Pháp Chế'
                      : 'Mount Full Closing Suite'}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer locale={locale} />

      <StudioShortcutLegend
        open={shortcutLegendOpen}
        locale={locale}
        onClose={() => setShortcutLegendOpen(false)}
      />

      {docsMounted && (
        <Suspense fallback={null}>
          <ProjectDocsDrawer
            locale={locale}
            open={docsOpen}
            onClose={() => setDocsOpen(false)}
          />
        </Suspense>
      )}

      {/* Top-right transient toast (Rule 14: zero fixed bottom-dock overlap!) */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed right-4 top-16 z-50 max-w-sm rounded border border-[#9a7238] bg-[#1e3a5f] px-4 py-2.5 text-xs font-medium text-[#f8f5ee] shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
