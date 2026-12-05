/** Wave 14 Zero-Dep Architecture RFC & Strict-CSP A4 Dossier Exporter (< 5 kB raw gz). */

export type RfcStatus = 'Proposed' | 'Accepted' | 'Verified' | 'Superseded';
export type AuditSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export interface TelemetrySectionInput {
  displayedFps: number;
  displayedMs: number;
  tierLabel?: string;
  warmupFramesSkipped?: number;
  drawCalls?: number;
  totalTriangles?: number;
  heroLineOfSightClear?: boolean | null;
}
export interface ReplayProofSectionInput {
  seed: number;
  prngCheck: string;
  sha256: string;
  replayToken?: string;
  replayHref?: string;
}
export interface ChaosSloSectionInput {
  totalRequests: number;
  failedRequests: number;
  availabilityPct: number;
  sloTargetPct: number;
  burnRate: number;
  errorBudgetConsumedPct: number;
  mttrSec: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  p999Ms?: number;
  faultSummary?: string;
}
export interface ArchitectureFindingInput {
  id: string;
  severity: AuditSeverity | string;
  category: string;
  title: string;
  impact: string;
  monthlyWasteUsd?: number;
  remediationDays?: number;
  remediationCode?: string;
  remediationLang?: string;
}
export interface ArchitectureAuditSectionInput {
  overallRiskScore: number;
  grade: string;
  monthlyWasteUsd: number;
  annualSavingsUsd?: number;
  remediationDays: number;
  estimatedSowUsd?: number;
  findings: readonly ArchitectureFindingInput[];
}
export interface ArchitectureDossierInput {
  adrId: string;
  title: string;
  projectSlug: string;
  author: string;
  generatedAtIso: string;
  status?: RfcStatus | string;
  summary: string;
  environment?: string;
  repositoryUrl?: string;
  liveUrl?: string;
  telemetry: TelemetrySectionInput;
  replayProof: ReplayProofSectionInput;
  chaosSlo: ChaosSloSectionInput;
  audit: ArchitectureAuditSectionInput;
}

const MAX_F = 64;
const MAX_C = 4096;
const MAX_U = 4352;
const CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none';";
const HMAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '/': '&#x2F;',
};

const strip = (v: unknown, nl: boolean, max: number): string =>
  v == null
    ? ''
    : String(v)
        .replace(
          nl ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g,
          nl ? '' : ' ',
        )
        .slice(0, max);

export const escapeHtml = (v: unknown, max = 2048, nl = false): string =>
  strip(v, nl, max).replace(/[&<>"'/]/g, (c) => HMAP[c] ?? c);

export function sanitizeSafeHref(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s || s.length > MAX_U || /[\u0000-\u0020\u007F\\<>"]/.test(s) || s.startsWith('//')) {
    return null;
  }
  if (s.startsWith('https://')) {
    try {
      const u = new URL(s);
      if (u.protocol !== 'https:' || u.username || u.password) return null;
      if (u.port && (+u.port < 1 || +u.port > 65535)) return null;
      const host = s.slice(8).split(/[/?#:]/, 1)[0];
      return host
        .split('.')
        .every((x) => /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(x))
        ? s
        : null;
    } catch {
      return null;
    }
  }
  return /^(?:\.\.?\/|\/(?!\/)|\?|#)[A-Za-z0-9._~/?#[\]@!$&'()*+,;=%-]*$/.test(s) &&
    !s.split(/[?#]/, 1)[0].includes(':')
    ? s
    : null;
}

export const escapeMarkdownInline = (v: unknown, max = 1024): string =>
  strip(v, false, max)
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/([\\`*[\]|])/g, '\\$1')
    .replace(/[&<>]/g, (c) => HMAP[c] ?? c);

export function formatSafeMarkdownFence(code: unknown, lang = ''): string {
  const safeLang = String(lang || '').replace(/[^A-Za-z0-9_+-]/g, '').slice(0, 20);
  const body = strip(code, true, MAX_C).replace(/\r\n?/g, '\n');
  let maxRun = 0;
  for (let i = 0, cur = 0; i < body.length; i += 1) {
    cur = body.charCodeAt(i) === 96 ? cur + 1 : 0;
    if (cur > maxRun) maxRun = cur;
  }
  const f = '`'.repeat(Math.max(3, maxRun + 1));
  return `${f}${safeLang}\n${body}\n${f}`;
}

const fin = (v: unknown, fb = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? (Object.is(v, -0) ? 0 : v) : fb;
const pos = (v: unknown): number => Math.max(0, fin(v));
const num = (v: unknown, d = 1): string => pos(v).toFixed(d);
const fmt = (v: unknown): string => Math.round(pos(v)).toLocaleString('en-US');
const usd = (v: unknown): string => `$${fmt(v)}`;
const r14Ok = (fV: unknown, mV: unknown): boolean => {
  const f = fin(fV, -1);
  const m = fin(mV, -1);
  return (
    f >= 0 &&
    f <= 60 &&
    m >= 0 &&
    (m === 0 ? f === 0 : f <= Math.min(60, Math.ceil(1000 / Math.max(0.1, m))))
  );
};
const normSev = (v: unknown): AuditSeverity => {
  const u = String(v || '').toUpperCase();
  return u === 'CRITICAL' || u === 'HIGH' || u === 'MEDIUM' || u === 'LOW' ? u : 'MEDIUM';
};
const normStatus = (v: unknown): RfcStatus =>
  v === 'Proposed' || v === 'Accepted' || v === 'Verified' || v === 'Superseded' ? v : 'Verified';

const CSS =
  '@page{size:A4;margin:14mm;}*{box-sizing:border-box;}body{margin:0;padding:16px;font:13px/1.45 system-ui,sans-serif;color:#141a24;background:#f8f5ee;}' +
  '.s{max-width:860px;margin:0 auto;background:#fff;border:1px solid #d4c8b4;padding:20px;}header{border-bottom:2px solid #1e3a5f;padding-bottom:8px;}' +
  '.ey,h2{text-transform:uppercase;}.ey{font:700 11px monospace;color:#9a7238;}h1{margin:4px 0;font-size:20px;color:#141a24;}' +
  'h2{margin:14px 0 6px;font-size:13px;border-bottom:1px solid #e6dfd1;color:#1e3a5f;}.mt{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:12px;color:#555;}' +
  '.g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:6px 0;}.k,.finding{border:1px solid #d4c8b4;padding:8px;}.k{background:#faf8f3;}' +
  '.k b{display:block;font-size:15px;}.k span{font-size:10px;color:#555;text-transform:uppercase;}' +
  'table{width:100%;border-collapse:collapse;font-size:12px;margin:6px 0;}th,td{border:1px solid #d4c8b4;padding:5px;text-align:left;}th{background:#f3efe4;}' +
  'code,pre{font:11.5px ui-monospace,monospace;}pre{background:#141a24;color:#f8f5ee;padding:8px;white-space:pre-wrap;word-break:break-word;}' +
  '.b{padding:2px 6px;font:700 10px monospace;}.s-CRITICAL,.fl{background:#fee;color:#911;}.s-HIGH{background:#fed;color:#931;}' +
  '.s-MEDIUM{background:#ffc;color:#850;}.s-LOW{background:#def;color:#058;}.ok{background:#dfd;color:#163;}' +
  '.finding{margin:8px 0;break-inside:avoid;}.m{color:#555;}@media print{body{background:#fff;padding:0;}.s{border:0;padding:0;}}';

function prep(d: ArchitectureDossierInput) {
  const { telemetry: t, replayProof: r, chaosSlo: c, audit: a } = d;
  const links = (
    [
      ['Live', d.liveUrl],
      ['Repo', d.repositoryUrl],
      ['Replay', r.replayHref],
    ] as Array<[string, unknown]>
  ).filter(([, u]) => u !== undefined);
  const r14 = r14Ok(t.displayedFps, t.displayedMs);
  const los =
    t.heroLineOfSightClear === false
      ? 'BLOCKED'
      : t.heroLineOfSightClear === true
      ? 'CLEAR'
      : 'N/A';
  const findings = Array.isArray(a.findings)
    ? a.findings
        .filter((x): x is ArchitectureFindingInput => Boolean(x) && typeof x === 'object')
        .slice(0, MAX_F)
    : [];
  return {
    t,
    r,
    c,
    a,
    links,
    findings,
    r14,
    r14Txt: r14 ? 'CONSISTENT' : 'VIOLATION',
    sloCols: ['Reqs', 'Fails', 'Avail', 'SLO', 'Burn', 'Budget', 'p50', 'p95', 'p99', 'p99.9', 'MTTR'],
    sloVals: [
      fmt(c.totalRequests),
      fmt(c.failedRequests),
      `${Math.min(100, pos(c.availabilityPct)).toFixed(3)}%`,
      `${Math.min(100, pos(c.sloTargetPct)).toFixed(3)}%`,
      `${num(c.burnRate, 2)}x`,
      `${num(c.errorBudgetConsumedPct, 2)}%`,
      `${num(c.p50Ms)}ms`,
      `${num(c.p95Ms)}ms`,
      `${num(c.p99Ms)}ms`,
      `${num(c.p999Ms ?? c.p99Ms)}ms`,
      `${num(c.mttrSec)}s`,
    ],
    repCols: ['Seed', 'PRNG', 'SHA-256'],
    telCols: ['Warmup', 'Draws', 'Tris', 'Sightline'],
    telVals: [num(t.warmupFramesSkipped, 0), num(t.drawCalls, 0), fmt(t.totalTriangles), los],
    fpsStr: fin(t.displayedFps).toFixed(0),
    msStr: fin(t.displayedMs).toFixed(1),
    status: normStatus(d.status),
    annual: a.annualSavingsUsd ?? pos(a.monthlyWasteUsd) * 12,
    sow: a.estimatedSowUsd ?? pos(a.remediationDays) * 650,
    risk: Math.min(100, pos(a.overallRiskScore)),
    seed: Math.trunc(fin(r.seed)),
    env: d.environment ?? 'Production',
    tier: t.tierLabel ?? 'SW',
    fault: c.faultSummary ?? 'Nominal',
  };
}

const kpi = (k: string, v: string) => `<div class="k"><span>${k}</span><b>${v}</b></div>`;
const htbl = (hs: string[], cs: string[]) =>
  `<table><tr>${hs.map((h) => `<th>${h}</th>`).join('')}</tr><tr>${cs
    .map((v) => `<td>${v}</td>`)
    .join('')}</tr></table>`;
const mtbl = (hs: string[], cs: string[]) =>
  `| ${hs.join(' | ')} |\n| ${hs.map(() => ':---').join(' | ')} |\n| ${cs.join(' | ')} |`;

export function exportPrintableA4Html(d: ArchitectureDossierInput): string {
  const p = prep(d);
  const h = escapeHtml;
  const lHtml = p.links
    .map(([l, u]) => {
      const s = sanitizeSafeHref(u);
      return s
        ? `<span><a href="${h(s, MAX_U)}" rel="noopener noreferrer">${h(l)}</a></span>`
        : `<span class="m">${h(l)}: [blocked]</span>`;
    })
    .join('');
  const fHtml = p.findings.length
    ? p.findings
        .map((f) => {
          const sev = normSev(f.severity);
          return `<article class="finding"><div><span class="b s-${sev}">${sev}</span> <strong>${h(
            f.id,
          )}</strong> &mdash; ${h(f.title)} <span class="m">(${h(f.category)})</span></div><p>${h(
            f.impact,
          )}</p><div class="mt"><span>Exposure: <strong>${usd(
            f.monthlyWasteUsd,
          )}/mo</strong></span><span>Effort: <strong>${num(f.remediationDays)}d</strong></span></div>${
            f.remediationCode ? `<pre><code>${h(f.remediationCode, MAX_C, true)}</code></pre>` : ''
          }</article>`;
        })
        .join('')
    : '<p class="m">Zero defects.</p>';

  return (
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta http-equiv="Content-Security-Policy" content="${CSP}"><title>${h(d.adrId)} — ${h(
      d.title,
    )}</title><style>${CSS}</style></head><body><main class="s">` +
    `<header><div class="ey">${h(d.adrId)} &middot; ${h(d.projectSlug)} &middot; ${
      p.status
    }</div><h1>${h(d.title)}</h1><p>${h(d.summary)}</p>` +
    `<div class="mt"><span>Counsel: <strong>${h(d.author)}</strong></span><span>Generated: <code>${h(
      d.generatedAtIso,
    )}</code></span><span>Env: ${h(p.env)}</span>${lHtml}</div></header>` +
    `<h2>1. Stage Telemetry &amp; Rule 14</h2><div class="g">` +
    kpi('Rate', `${p.fpsStr} FPS`) +
    kpi('Frame', `${p.msStr} ms`) +
    kpi('Tier', h(p.tier)) +
    kpi('Rule 14', `<span class="b ${p.r14 ? 'ok' : 'fl'}">${p.r14Txt}</span>`) +
    `</div>` +
    htbl(p.telCols, p.telVals) +
    `<h2>2. Closing Ledger Digest &amp; SHA-256</h2>` +
    htbl(p.repCols, [
      `<code>${p.seed}</code>`,
      `<code>${h(p.r.prngCheck)}</code>`,
      `<code>${h(p.r.sha256)}</code>`,
    ]) +
    (p.r.replayToken
      ? `<p class="m" style="word-break:break-all;">Token: <code>${h(
          p.r.replayToken,
          MAX_C,
        )}</code></p>`
      : '') +
    `<h2>3. Chambers API &amp; SLA</h2><p class="m">Posture: ${h(p.fault)}</p>` +
    htbl(p.sloCols, p.sloVals) +
    `<h2>4. Statutory Audit &amp; Closing SOW</h2><div class="g">` +
    kpi('Risk', `${num(p.risk, 0)} (${h(p.a.grade)})`) +
    kpi('Exposure/mo', usd(p.a.monthlyWasteUsd)) +
    kpi('Shielded/yr', usd(p.annual)) +
    kpi('Closing SOW', `${num(p.a.remediationDays)}d / ${usd(p.sow)}`) +
    `</div>${fHtml}</main></body></html>`
  );
}

export function exportArchitectureRfcMarkdown(d: ArchitectureDossierInput): string {
  const p = prep(d);
  const m = escapeMarkdownInline;
  const mdLinks = p.links.map(([l, u]) => {
    const s = sanitizeSafeHref(u);
    return s ? `[${m(l)}](<${s}>)` : `${m(l)} (blocked)`;
  });
  const out: string[] = [
    `# ${m(d.adrId)}: ${m(d.title)}`,
    '',
    `- **Project:** ${m(d.projectSlug)} | **Status:** ${p.status} | **Counsel:** ${m(d.author)}`,
    `- **Generated:** ${m(d.generatedAtIso)} | **Env:** ${m(p.env)}`,
    ...(mdLinks.length ? [`- **Links:** ${mdLinks.join(' | ')}`] : []),
    '',
    '## Summary',
    '',
    m(d.summary),
    '',
    '## 1. Telemetry (Rule 14)',
    '',
    mtbl(
      ['Rate', 'Rule 14', ...p.telCols],
      [
        `${p.fpsStr} FPS · ${p.msStr}ms (${m(p.tier)})`,
        `${p.r14 ? 'PASS' : 'FAIL'} (${p.r14Txt})`,
        ...p.telVals,
      ],
    ),
    '',
    '## 2. Closing Ledger Digest & SHA-256',
    '',
    mtbl(p.repCols, [String(p.seed), m(p.r.prngCheck), m(p.r.sha256)]),
    ...(p.r.replayToken ? ['', `Token: ${m(p.r.replayToken, MAX_C)}`] : []),
    '',
    '## 3. Chambers API & SLA',
    '',
    `Posture: ${m(p.fault)}`,
    '',
    mtbl(p.sloCols, p.sloVals),
    '',
    '## 4. Statutory Audit & Closing SOW',
    '',
    `- **Risk:** ${num(p.risk, 0)}/100 (${m(p.a.grade)}) | **Exposure:** ${usd(
      p.a.monthlyWasteUsd,
    )}/mo | **Annual Shield:** ${usd(p.annual)}/yr | **SOW:** ${num(
      p.a.remediationDays,
    )}d (${usd(p.sow)})`,
    '',
  ];
  for (const f of p.findings) {
    out.push(
      `### [${normSev(f.severity)}] ${m(f.id)} — ${m(f.title)}`,
      `- **Category:** ${m(f.category)} | **Exposure:** ${usd(
        f.monthlyWasteUsd,
      )}/mo | **Effort:** ${num(f.remediationDays)}d`,
      `- **Impact:** ${m(f.impact)}`,
      ...(f.remediationCode ? ['', formatSafeMarkdownFence(f.remediationCode, f.remediationLang ?? 'txt')] : []),
      '',
    );
  }
  return out.join('\n');
}
