import { describe, expect, it } from 'vitest';
import {
  compareContractClause,
  computeWordDiff,
  evaluateClauseRisk,
  exportRedlineMemo,
  getRedlineClauseById,
  REDLINE_CLAUSE_TEMPLATES,
  summarizeDiffStats,
  tokenizeWords,
} from '../contractRedlineEngine';
import type { RedlineClauseId } from '../../types/legal';

describe('contractRedlineEngine — LCS Word-Level Diff, Risk Scorer & Decree 13 Citations', () => {
  it('exposes exactly 5 high-stakes commercial contract clauses with 3 postures each', () => {
    expect(REDLINE_CLAUSE_TEMPLATES).toHaveLength(5);
    const ids = REDLINE_CLAUSE_TEMPLATES.map((c) => c.id);
    expect(ids).toEqual([
      'decree-13-cross-border',
      'limitation-of-liability',
      'ip-ownership-work-for-hire',
      'termination-convenience-cure',
      'governing-law-viac',
    ]);
    for (const tmpl of REDLINE_CLAUSE_TEMPLATES) {
      expect(tmpl.postures['vendor-standard'].length).toBeGreaterThan(60);
      expect(tmpl.postures['balanced-commercial'].length).toBeGreaterThan(60);
      expect(tmpl.postures['client-protective'].length).toBeGreaterThan(60);
    }
  });

  it('returns empty token list when both original and revised texts are empty or whitespace', () => {
    expect(computeWordDiff('', '')).toEqual([]);
    expect(computeWordDiff('   \n\t  ', '   ')).toEqual([]);
    expect(summarizeDiffStats([])).toEqual({
      originalWordCount: 0,
      revisedWordCount: 0,
      equalWords: 0,
      deletedWords: 0,
      insertedWords: 0,
      changeRatio: 0,
    });
  });

  it('marks every word as insert when original text is blank and revised text is populated', () => {
    const tokens = computeWordDiff('   ', 'Vendor notifies Customer within 72 hours.');
    expect(tokens).toHaveLength(6);
    expect(tokens.every((t) => t.type === 'insert')).toBe(true);
    expect(tokens.map((t) => t.value).join(' ')).toBe('Vendor notifies Customer within 72 hours.');
  });

  it('marks every word as delete when revised text is blank and original text is populated', () => {
    const tokens = computeWordDiff('Uncapped customer liability.', '');
    expect(tokens).toHaveLength(3);
    expect(tokens.every((t) => t.type === 'delete')).toBe(true);
    expect(tokens.map((t) => t.value).join(' ')).toBe('Uncapped customer liability.');
  });

  it('marks all words equal with zero deletions/insertions for identical clauses', () => {
    const text = 'Liability is capped at 100% of annual fees paid in twelve months.';
    const tokens = computeWordDiff(text, text);
    const stats = summarizeDiffStats(tokens);
    expect(tokens.every((t) => t.type === 'equal')).toBe(true);
    expect(stats.deletedWords).toBe(0);
    expect(stats.insertedWords).toBe(0);
    expect(stats.changeRatio).toBe(0);
  });

  it('computes exact word-level LCS diff with deletions normalized before insertions', () => {
    const orig = 'Vendor notifies Customer after thirty days of forensic review.';
    const rev = 'Vendor notifies Customer within 72 hours of forensic review.';
    const tokens = computeWordDiff(orig, rev);

    expect(tokens).toEqual([
      { type: 'equal', value: 'Vendor' },
      { type: 'equal', value: 'notifies' },
      { type: 'equal', value: 'Customer' },
      { type: 'delete', value: 'after' },
      { type: 'delete', value: 'thirty' },
      { type: 'delete', value: 'days' },
      { type: 'insert', value: 'within' },
      { type: 'insert', value: '72' },
      { type: 'insert', value: 'hours' },
      { type: 'equal', value: 'of' },
      { type: 'equal', value: 'forensic' },
      { type: 'equal', value: 'review.' },
    ]);
  });

  it('preserves exact word reconstruction invariants across all 5 templates (Vendor -> Client-Protective)', () => {
    for (const tmpl of REDLINE_CLAUSE_TEMPLATES) {
      const orig = tmpl.postures['vendor-standard'];
      const rev = tmpl.postures['client-protective'];
      const tokens = computeWordDiff(orig, rev);

      const reconstructedOrig = tokens
        .filter((t) => t.type !== 'insert')
        .map((t) => t.value);
      const reconstructedRev = tokens
        .filter((t) => t.type !== 'delete')
        .map((t) => t.value);

      expect(reconstructedOrig).toEqual(tokenizeWords(orig));
      expect(reconstructedRev).toEqual(tokenizeWords(rev));
    }
  });

  it('handles prefix-only and suffix-only edits deterministically', () => {
    const prefixDiff = computeWordDiff('Strict liability applies.', 'Mutual liability applies.');
    expect(prefixDiff[0]).toEqual({ type: 'delete', value: 'Strict' });
    expect(prefixDiff[1]).toEqual({ type: 'insert', value: 'Mutual' });
    expect(prefixDiff[2]).toEqual({ type: 'equal', value: 'liability' });

    const suffixDiff = computeWordDiff('Governed by Vietnam law.', 'Governed by Vietnam law under VIAC.');
    expect(suffixDiff.slice(-2)).toEqual([
      { type: 'insert', value: 'under' },
      { type: 'insert', value: 'VIAC.' },
    ]);
  });

  it('handles very large custom inputs gracefully via bounded fallback without crashing', () => {
    const largeA = Array.from({ length: 550 }, (_, idx) => `clauseA_${idx}`).join(' ');
    const largeB = Array.from({ length: 550 }, (_, idx) => (idx % 3 === 0 ? `clauseA_${idx}` : `clauseB_${idx}`)).join(' ');
    const tokens = computeWordDiff(largeA, largeB);
    const stats = summarizeDiffStats(tokens);
    expect(stats.originalWordCount).toBe(550);
    expect(stats.revisedWordCount).toBe(550);
    expect(stats.equalWords).toBeGreaterThan(150);
  });

  it('drops Risk Exposure Score monotonically from Vendor-Standard -> Balanced -> Client-Protective on Decree 13 Cross-Border clause', () => {
    const vendor = compareContractClause({
      clauseId: 'decree-13-cross-border',
      posture: 'vendor-standard',
    });
    const balanced = compareContractClause({
      clauseId: 'decree-13-cross-border',
      posture: 'balanced-commercial',
    });
    const client = compareContractClause({
      clauseId: 'decree-13-cross-border',
      posture: 'client-protective',
    });

    expect(vendor.proposedRisk.exposureScore).toBeGreaterThanOrEqual(75);
    expect(balanced.proposedRisk.exposureScore).toBeLessThan(vendor.proposedRisk.exposureScore);
    expect(client.proposedRisk.exposureScore).toBeLessThan(balanced.proposedRisk.exposureScore);
    expect(client.proposedRisk.exposureScore).toBeLessThanOrEqual(20);
    expect(client.riskDelta).toBeLessThan(-50);
  });

  it('drops Risk Exposure Score monotonically on Limitation of Liability clause', () => {
    const vendor = compareContractClause({
      clauseId: 'limitation-of-liability',
      posture: 'vendor-standard',
    });
    const balanced = compareContractClause({
      clauseId: 'limitation-of-liability',
      posture: 'balanced-commercial',
    });
    const client = compareContractClause({
      clauseId: 'limitation-of-liability',
      posture: 'client-protective',
    });

    expect(vendor.proposedRisk.exposureScore).toBeGreaterThanOrEqual(75);
    expect(balanced.proposedRisk.exposureScore).toBeLessThan(vendor.proposedRisk.exposureScore);
    expect(client.proposedRisk.exposureScore).toBeLessThan(balanced.proposedRisk.exposureScore);
    expect(client.resolvedFlagCodes).toContain('UNCAPPED_LIABILITY');
    expect(client.resolvedFlagCodes).toContain('SUBMARKET_CAP');
  });

  it('drops Risk Exposure Score monotonically on IP Ownership & Work-for-Hire clause', () => {
    const vendor = compareContractClause({
      clauseId: 'ip-ownership-work-for-hire',
      posture: 'vendor-standard',
    });
    const balanced = compareContractClause({
      clauseId: 'ip-ownership-work-for-hire',
      posture: 'balanced-commercial',
    });
    const client = compareContractClause({
      clauseId: 'ip-ownership-work-for-hire',
      posture: 'client-protective',
    });

    expect(vendor.proposedRisk.flags.some((f) => f.code === 'UNILATERAL_IP_ASSIGNMENT')).toBe(true);
    expect(balanced.proposedRisk.exposureScore).toBeLessThan(vendor.proposedRisk.exposureScore);
    expect(client.proposedRisk.exposureScore).toBeLessThan(balanced.proposedRisk.exposureScore);
    expect(client.resolvedFlagCodes).toContain('UNILATERAL_IP_ASSIGNMENT');
  });

  it('drops Risk Exposure Score monotonically on Termination for Convenience & Cure Period clause', () => {
    const vendor = compareContractClause({
      clauseId: 'termination-convenience-cure',
      posture: 'vendor-standard',
    });
    const balanced = compareContractClause({
      clauseId: 'termination-convenience-cure',
      posture: 'balanced-commercial',
    });
    const client = compareContractClause({
      clauseId: 'termination-convenience-cure',
      posture: 'client-protective',
    });

    expect(vendor.proposedRisk.flags.some((f) => f.code === 'NO_CURE_PERIOD')).toBe(true);
    expect(balanced.proposedRisk.exposureScore).toBeLessThan(vendor.proposedRisk.exposureScore);
    expect(client.proposedRisk.exposureScore).toBeLessThan(balanced.proposedRisk.exposureScore);
    expect(client.resolvedFlagCodes).toContain('NO_CURE_PERIOD');
  });

  it('drops Risk Exposure Score monotonically on Governing Law & VIAC Arbitration clause', () => {
    const vendor = compareContractClause({
      clauseId: 'governing-law-viac',
      posture: 'vendor-standard',
    });
    const balanced = compareContractClause({
      clauseId: 'governing-law-viac',
      posture: 'balanced-commercial',
    });
    const client = compareContractClause({
      clauseId: 'governing-law-viac',
      posture: 'client-protective',
    });

    expect(vendor.proposedRisk.flags.some((f) => f.code === 'ASYMMETRIC_VENUE')).toBe(true);
    expect(balanced.proposedRisk.exposureScore).toBeLessThan(vendor.proposedRisk.exposureScore);
    expect(client.proposedRisk.exposureScore).toBeLessThan(balanced.proposedRisk.exposureScore);
    expect(client.resolvedFlagCodes).toContain('ASYMMETRIC_VENUE');
  });

  it('cites Decree 13/2023 Art. 25 (Cross-Border TIA), Art. 24 (DPIA), Art. 23 (72h Breach) & Art. 11 (Consent) as missing on Vendor baseline', () => {
    const tmpl = getRedlineClauseById('decree-13-cross-border');
    const risk = evaluateClauseRisk(tmpl.postures['vendor-standard'], 'decree-13-cross-border');

    const art25 = risk.citations.find((c) => c.article === 'Art. 25');
    const art24 = risk.citations.find((c) => c.article === 'Art. 24');
    const art23 = risk.citations.find((c) => c.article === 'Art. 23');
    const art11 = risk.citations.find((c) => c.article === 'Art. 11');

    expect(art25?.status).toBe('missing');
    expect(art24?.status).toBe('missing');
    expect(art23?.status).toBe('missing');
    expect(art11?.status).toBe('partial');
  });

  it('flips Decree 13/2023 Art. 25, Art. 24, Art. 23 & Art. 11 citations to addressed on Client-Protective redline', () => {
    const tmpl = getRedlineClauseById('decree-13-cross-border');
    const risk = evaluateClauseRisk(tmpl.postures['client-protective'], 'decree-13-cross-border');

    const articles = ['Art. 25', 'Art. 24', 'Art. 23', 'Art. 11'];
    for (const art of articles) {
      const citation = risk.citations.find((c) => c.article === art);
      expect(citation).toBeDefined();
      expect(citation?.status).toBe('addressed');
      expect(citation?.statute).toBe('Decree 13/2023/ND-CP');
    }
    expect(risk.flags).toHaveLength(0);
  });

  it('auto-triggers Decree 13 citations when custom pasted clause mentions personal data on any template', () => {
    const custom =
      'Vendor transfers Customer personal data cross-border without notification or DPIA.';
    const risk = evaluateClauseRisk(custom, 'limitation-of-liability');

    expect(risk.citations.some((c) => c.article === 'Art. 25')).toBe(true);
    expect(risk.citations.some((c) => c.article === 'Art. 23')).toBe(true);
    expect(risk.flags.some((f) => f.code === 'MISSING_72H_BREACH_WINDOW')).toBe(true);
    expect(risk.flags.some((f) => f.code === 'MISSING_CROSS_BORDER_TIA')).toBe(true);
  });

  it('flags uncapped liability on arbitrary custom pasted clause', () => {
    const custom = 'Customer assumes unlimited liability for any operational claim whatsoever.';
    const risk = evaluateClauseRisk(custom, 'limitation-of-liability');

    expect(risk.flags.some((f) => f.code === 'UNCAPPED_LIABILITY')).toBe(true);
    expect(risk.exposureScore).toBeGreaterThanOrEqual(50);
  });

  it('scores blank custom clause at maximum 100 critical exposure', () => {
    const risk = evaluateClauseRisk('   ', 'ip-ownership-work-for-hire');
    expect(risk.exposureScore).toBe(100);
    expect(risk.exposureLevel).toBe('critical');
    expect(risk.flags).toHaveLength(1);
  });

  it('recomputes diff and lowers exposure immediately when user edits custom Decree 13 clause to add 72h & TIA', () => {
    const base = getRedlineClauseById('decree-13-cross-border').postures['vendor-standard'];
    const customFix =
      'Vendor shall notify Customer of any personal data breach within 72 hours under Decree 13/2023/ND-CP Article 23, maintain an Article 24 DPIA dossier, and file an Article 25 Cross-Border Transfer Impact Assessment (TIA) with MPS A05 within 60 days.';
    const result = compareContractClause({
      clauseId: 'decree-13-cross-border',
      posture: 'vendor-standard',
      baselineText: base,
      proposedText: customFix,
    });

    expect(result.riskDelta).toBeLessThan(-40);
    expect(result.resolvedFlagCodes).toContain('MISSING_72H_BREACH_WINDOW');
    expect(result.resolvedFlagCodes).toContain('MISSING_CROSS_BORDER_TIA');
    expect(result.resolvedFlagCodes).toContain('MISSING_DPIA_GOVERNANCE');
  });

  it('exports clean Markdown redline memo with strikethrough deletions, bold insertions, score delta & citations', () => {
    const res = compareContractClause({
      clauseId: 'decree-13-cross-border',
      posture: 'client-protective',
    });
    const md = exportRedlineMemo(res, 'md', 'en');

    expect(md).toContain('# VERITAS LEGAL STUDIO v2.0 — EXECUTIVE REDLINE MEMO');
    expect(md).toContain('RDL-PDPD-01');
    expect(md).toContain('~~');
    expect(md).toContain('**+');
    expect(md).toContain('Art. 25');
    expect(md).toContain('Art. 24');
    expect(md).toContain('Art. 23');
    expect(md).not.toContain('<script');
  });

  it('exports plain-text redline memo using [-deleted-] / [+inserted+] brackets in Vietnamese locale', () => {
    const res = compareContractClause({
      clauseId: 'limitation-of-liability',
      posture: 'client-protective',
    });
    const txt = exportRedlineMemo(res, 'txt', 'vi');

    expect(txt).toContain('VERITAS LEGAL STUDIO v2.0');
    expect(txt).toContain('[-');
    expect(txt).toContain('[+');
    expect(txt).toContain('CLEAN PROPOSED CLAUSE:');
    expect(txt).toContain('STATUTORY & DECREE 13/2023 CITATIONS:');
  });

  it('falls back safely to the first clause template when given an unknown clause id cast', () => {
    const fallback = getRedlineClauseById('non-existent' as RedlineClauseId);
    expect(fallback.id).toBe('decree-13-cross-border');
  });

  it('reports zero risk delta and zero change ratio when comparing Vendor baseline against itself', () => {
    for (const tmpl of REDLINE_CLAUSE_TEMPLATES) {
      const res = compareContractClause({
        clauseId: tmpl.id,
        posture: 'vendor-standard',
      });
      expect(res.riskDelta).toBe(0);
      expect(res.stats.changeRatio).toBe(0);
      expect(res.stats.deletedWords).toBe(0);
      expect(res.stats.insertedWords).toBe(0);
    }
  });

  it('computes bounded changeRatio strictly between 0 and 1 for non-empty diffs', () => {
    const res = compareContractClause({
      clauseId: 'governing-law-viac',
      posture: 'balanced-commercial',
    });
    expect(res.stats.changeRatio).toBeGreaterThan(0);
    expect(res.stats.changeRatio).toBeLessThanOrEqual(1);
  });

  it('preserves punctuation attached to words without stripping statutory references like Decree 13/2023/ND-CP', () => {
    const tokens = computeWordDiff(
      'Under Decree 13/2023/ND-CP, notice is delayed.',
      'Under Decree 13/2023/ND-CP, notice is within 72h.'
    );
    expect(tokens.find((t) => t.value === '13/2023/ND-CP,')?.type).toBe('equal');
    expect(tokens.find((t) => t.value === 'delayed.')?.type).toBe('delete');
    expect(tokens.find((t) => t.value === '72h.')?.type).toBe('insert');
  });
});
