import { describe, expect, it } from 'vitest';
import {
  assertRule14Consistency,
  ClientPerfTelemetryGuard,
  formatTelemetryPill,
} from '../clientPerfTelemetryGuard';
import {
  exportArchitectureRfcMarkdown,
  exportPrintableA4Html,
  sanitizeSafeHref,
  type ArchitectureDossierInput,
} from '../interactiveArchitectureRfcExporter';

describe('Wave 13 ClientPerfTelemetryGuard & Closing Memo / RFC Proof Exporter', () => {
  it('skips skipFirstN=5 shader warmup frames and enforces Rule 3 + Rule 14 intra-pill consistency', () => {
    let t = 100;
    const guard = new ClientPerfTelemetryGuard({
      skipFirstN: 5,
      windowSize: 8,
      domUpdateStride: 2,
      tierLabel: 'SW',
      clock: () => t,
    });
    const el = { textContent: null as string | null };
    guard.bindElement(el);
    expect(el.textContent).toBe('WARMUP | SW');

    // 5 heavy shader-compile warmup frames (e.g., 180ms each) skipped cleanly
    for (let i = 0; i < 5; i += 1) {
      guard.beginFrame(t);
      t += 180;
      expect(guard.endFrame(t)).toBe(false);
    }
    expect(guard.getSnapshot().sampleCount).toBe(0);
    expect(guard.getSnapshot().warmupFramesSkipped).toBe(5);

    // Frame 6: steady-state 2.2ms render work
    guard.beginFrame(t);
    t += 2.2;
    expect(guard.endFrame(t)).toBe(true);

    const snap = guard.getSnapshot();
    expect(snap.sampleCount).toBe(1);
    expect(snap.displayedFps).toBe(60);
    expect(snap.displayedMs).toBeCloseTo(2.2, 1);
    expect(assertRule14Consistency(snap.displayedFps, snap.displayedMs)).toBe(true);
    expect(el.textContent).toBe('60 FPS · 2.2ms | SW');

    // Reject contradictory clock pairings
    expect(assertRule14Consistency(51, 354.6)).toBe(false);
    expect(assertRule14Consistency(120, 4.0)).toBe(false);

    guard.setPaused(true);
    expect(formatTelemetryPill(guard.getSnapshot())).toBe('0 FPS · PAUSED | SW');
    guard.dispose();
  });

  it('exports strict-CSP A4 HTML & Markdown Closing Memo while neutralizing XSS & javascript: URLs', () => {
    expect(sanitizeSafeHref('javascript:alert(1)')).toBeNull();
    expect(sanitizeSafeHref('https://github.com/tvt987/veritas-legal-firm')).toBe(
      'https://github.com/tvt987/veritas-legal-firm',
    );

    const sample: ArchitectureDossierInput = {
      adrId: 'MEMO-MNA-2026-01',
      title: 'Series B M&A Waterfall & Decree 13 Closing Proof <script>alert(1)</script>',
      projectSlug: 'veritas-legal-firm',
      author: 'Ls. Nguyen Minh Quan',
      generatedAtIso: '2026-12-05T10:00:00Z',
      status: 'Verified',
      summary: 'Exact $0.01 conservation across 5 tranches and Decree 13 Art. 23-25 verification.',
      liveUrl: 'javascript:evil()',
      repositoryUrl: 'https://github.com/tvt987/veritas-legal-firm',
      telemetry: {
        displayedFps: 60,
        displayedMs: 2.1,
        tierLabel: 'SW',
        warmupFramesSkipped: 5,
        drawCalls: 54,
        totalTriangles: 35800,
        heroLineOfSightClear: true,
      },
      replayProof: {
        seed: 20261205,
        prngCheck: 'NVCA-5V-EXACT-CENT',
        sha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
      },
      chaosSlo: {
        totalRequests: 1200,
        failedRequests: 0,
        availabilityPct: 100,
        sloTargetPct: 99.95,
        burnRate: 0.0,
        errorBudgetConsumedPct: 0.0,
        mttrSec: 0.4,
        p50Ms: 1.8,
        p95Ms: 4.2,
        p99Ms: 7.5,
        faultSummary: 'Idempotent Conflict & Slot Lock Guard',
      },
      audit: {
        overallRiskScore: 14,
        grade: 'Institutional A+',
        monthlyWasteUsd: 18500,
        remediationDays: 4,
        findings: [
          {
            id: 'VRT-D13-023',
            severity: 'HIGH',
            category: 'Decree 13 PDPD',
            title: 'Enforce <= 48h Processor Breach Notice',
            impact: 'Guarantees Form 03 filing with MPS A05 inside 72h statutory window.',
            monthlyWasteUsd: 18500,
            remediationDays: 4,
            remediationCode: 'Article 23.1: Notify Controller within ```48 hours``` of incident.',
            remediationLang: 'txt',
          },
        ],
      },
    };

    const html = exportPrintableA4Html(sample);
    expect(html).toContain("Content-Security-Policy");
    expect(html).toContain("default-src 'none'");
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;&#x2F;script&gt;');
    expect(html).toContain('Live: [blocked]');
    expect(html).toContain('CONSISTENT');
    expect(html).toContain('CLEAR');

    const md = exportArchitectureRfcMarkdown(sample);
    expect(md).toContain('# MEMO-MNA-2026-01:');
    expect(md).toContain('````txt');
    expect(md).toContain('PASS (CONSISTENT)');
  });
});
