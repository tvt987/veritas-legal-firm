import { describe, expect, it } from 'vitest';
import {
  buildSavedDraftRecord,
  CONTRACT_TEMPLATES,
  createDefaultContractConfig,
  evaluateContractRisk,
  formatContractCurrency,
  generateContractMarkdown,
  LEGAL_CLAUSES,
} from '../contractEngine';

describe('contractEngine — Clause Builder, Risk Analyzer & Markdown Generator', () => {
  it('exposes exactly 4 commercial templates and 8 protective legal clauses', () => {
    expect(CONTRACT_TEMPLATES).toHaveLength(4);
    expect(LEGAL_CLAUSES).toHaveLength(8);
    const ids = new Set(LEGAL_CLAUSES.map((c) => c.id));
    expect(ids.size).toBe(8);
  });

  it('scores 100 (institutional grade) with zero warnings when all 8 Software MSA clauses are enabled', () => {
    const config = createDefaultContractConfig('software-msa');
    const report = evaluateContractRisk(config);

    expect(report.score).toBe(100);
    expect(report.grade).toBe('institutional');
    expect(report.warnings).toHaveLength(0);
    expect(report.categoryScores).toEqual({
      ipAndData: 100,
      financial: 100,
      governance: 100,
    });
  });

  it('triggers critical omission warning when IP Ownership Transfer is omitted on Software MSA', () => {
    const config = createDefaultContractConfig('software-msa');
    config.enabledClauses = config.enabledClauses.filter((id) => id !== 'ip_transfer');

    const report = evaluateContractRisk(config);
    expect(report.score).toBeLessThan(80);
    const ipWarn = report.warnings.find((w) => w.suggestedClauseId === 'ip_transfer');
    expect(ipWarn).toBeDefined();
    expect(ipWarn?.severity).toBe('critical');
  });

  it('triggers critical omission warning when Liability Cap 100% is omitted', () => {
    const config = createDefaultContractConfig('software-msa');
    config.enabledClauses = config.enabledClauses.filter((id) => id !== 'liability_cap');

    const report = evaluateContractRisk(config);
    expect(report.score).toBe(78);
    expect(report.grade).toBe('guarded');
    const capWarn = report.warnings.find((w) => w.suggestedClauseId === 'liability_cap');
    expect(capWarn?.severity).toBe('critical');
  });

  it('scores 0 (exposed grade) and lists all 8 omitted clauses when none are enabled', () => {
    const config = createDefaultContractConfig('software-msa');
    config.enabledClauses = [];

    const report = evaluateContractRisk(config);
    expect(report.score).toBe(0);
    expect(report.grade).toBe('exposed');
    expect(report.enabledCount).toBe(0);
    expect(report.warnings.filter((w) => w.id.startsWith('omit-'))).toHaveLength(8);
  });

  it('raises Decree 13/2023 PDPD critical alert when SaaS DPA omits Confidentiality 3-Year Survival', () => {
    const config = createDefaultContractConfig('saas-dpa');
    config.enabledClauses = config.enabledClauses.filter(
      (id) => id !== 'confidentiality_survival'
    );

    const report = evaluateContractRisk(config);
    const pdpdWarn = report.warnings.find((w) => w.code === 'PDPD-13/2023');
    expect(pdpdWarn).toBeDefined();
    expect(pdpdWarn?.severity).toBe('critical');
    expect(pdpdWarn?.suggestedClauseId).toBe('confidentiality_survival');
  });

  it('flags High-Value Transaction alert when value >= 500M VND without Milestone Escrow or VIAC Arbitration', () => {
    const config = createDefaultContractConfig('b2b-contractor');
    config.contractValueVnd = 750_000_000;
    config.enabledClauses = config.enabledClauses.filter((id) => id !== 'milestone_escrow');

    const report = evaluateContractRisk(config);
    const hvWarn = report.warnings.find((w) => w.code === 'VAL-500M+');
    expect(hvWarn).toBeDefined();
    expect(hvWarn?.severity).toBe('high');
    expect(hvWarn?.suggestedClauseId).toBe('milestone_escrow');
  });

  it('does not raise High-Value Transaction alert for contracts below 500M VND', () => {
    const config = createDefaultContractConfig('b2b-contractor');
    config.contractValueVnd = 250_000_000;
    config.enabledClauses = config.enabledClauses.filter((id) => id !== 'milestone_escrow');

    const report = evaluateContractRisk(config);
    expect(report.warnings.find((w) => w.code === 'VAL-500M+')).toBeUndefined();
  });

  it('detects structural clause conflicts when commercial payment clauses are toggled onto a Mutual NDA', () => {
    const config = createDefaultContractConfig('mutual-nda');
    config.enabledClauses = [
      ...config.enabledClauses,
      'milestone_escrow',
      'late_payment_penalty',
    ];

    const report = evaluateContractRisk(config);
    const c1 = report.warnings.find((w) => w.code === 'CONFLICT-NDA-01');
    const c2 = report.warnings.find((w) => w.code === 'CONFLICT-NDA-02');
    expect(c1?.conflictClauseId).toBe('milestone_escrow');
    expect(c2?.conflictClauseId).toBe('late_payment_penalty');
    expect(c1?.severity).toBe('advisory');
  });

  it('flags missing legal entity name with EXEC-PARTY warning and score deduction', () => {
    const config = createDefaultContractConfig('software-msa');
    config.partyA = '   ';

    const report = evaluateContractRisk(config);
    expect(report.score).toBe(95);
    expect(report.warnings.some((w) => w.code === 'EXEC-PARTY')).toBe(true);
  });

  it('computes category breakdown scores accurately when financial clauses are removed', () => {
    const config = createDefaultContractConfig('software-msa');
    config.enabledClauses = config.enabledClauses.filter(
      (id) => id !== 'liability_cap' && id !== 'milestone_escrow' && id !== 'late_payment_penalty'
    );

    const report = evaluateContractRisk(config);
    expect(report.categoryScores.financial).toBe(0);
    expect(report.categoryScores.ipAndData).toBe(100);
    expect(report.categoryScores.governance).toBe(100);
  });

  it('generates structured bilingual Markdown draft containing interpolated parties, clauses, audit notes & signatures', () => {
    const config = createDefaultContractConfig('software-msa');
    config.partyA = 'Saigon Capital Holdings JSC';
    config.partyB = 'Veritas Tech Engineering Ltd.';
    config.enabledClauses = config.enabledClauses.filter((id) => id !== 'force_majeure');

    const md = generateContractMarkdown(config, 'USD', 'en');
    expect(md).toContain('# VERITAS CORPORATE LAW & CONTRACT STUDIO');
    expect(md).toContain('Saigon Capital Holdings JSC');
    expect(md).toContain('Veritas Tech Engineering Ltd.');
    expect(md).toContain('IP Ownership Transfer upon Full Settlement');
    expect(md).toContain('Chuyển Giao Quyền SHTT Khi Thanh Toán Đủ');
    expect(md).toContain('VERITAS RISK AUDIT NOTES');
    expect(md).toContain('EXECUTION & SIGNATURES');
  });

  it('formats currency cleanly in both VND and USD', () => {
    expect(formatContractCurrency(254_000_000, 'USD', 'en')).toBe('$10,000');
    expect(formatContractCurrency(254_000_000, 'VND', 'vi')).toContain('VNĐ');
    expect(formatContractCurrency(254_000_000, 'VND', 'en')).toContain('VND 254,000,000');
  });

  it('builds an immutable SavedContractDraft snapshot with refCode and score', () => {
    const config = createDefaultContractConfig('saas-dpa');
    const saved = buildSavedDraftRecord(config, 'Series A Cloud DPA', '2026-11-27T09:00:00.000Z');
    config.enabledClauses.push('non_solicitation');

    expect(saved.title).toBe('Series A Cloud DPA');
    expect(saved.refCode).toMatch(/^VRT-DPA-04-/);
    expect(saved.score).toBeGreaterThanOrEqual(80);
    expect(saved.config.enabledClauses).not.toContain('non_solicitation');
  });
});
