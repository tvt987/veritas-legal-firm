import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  solveFiveVesselWaterfall,
  type FiveVesselRegime,
  type FiveVesselWaterfallInput,
} from '../fiveVesselWaterfallEngine';
import { compareContractClause } from '../contractRedlineEngine';
import { evaluatePdpdCompliance, type PdpdAuditInput } from '../pdpdEngine';
import {
  ConsultationRegistryEngine,
  type ConsultationBookPayload,
} from '../conflictBookingEngine';
import type { RedlineClauseId } from '../../types/legal';

interface GoldenVectorsDoc {
  schema_version: string;
  project: string;
  ma_waterfall_vectors: Array<{
    id: string;
    input: FiveVesselWaterfallInput;
    expected: {
      exit_proceeds_cents: number;
      exit_proceeds_usd: number;
      total_payout_cents: number;
      total_payout_usd: number;
      conservation_error_usd: number;
      series_b_converted: boolean;
      series_a_converted: boolean;
      vessels: Array<{
        id: string;
        payout_cents: number;
        payout_usd: number;
        status: string;
      }>;
    };
  }>;
  redline_lcs_vectors: Array<{
    id: string;
    input: {
      clause_id: RedlineClauseId;
      original_text: string;
      revised_text: string;
    };
    expected: {
      original_risk_score: number;
      revised_risk_score: number;
      risk_delta: number;
      stats: {
        original_word_count: number;
        revised_word_count: number;
        equal_words: number;
        deleted_words: number;
        inserted_words: number;
        change_ratio: number;
      };
      tokens: Array<{ type: 'equal' | 'delete' | 'insert'; value: string }>;
      resolved_warnings: string[];
    };
  }>;
  pdpd_decree13_vectors: Array<{
    id: string;
    input: PdpdAuditInput;
    expected: {
      compliance_score: number;
      risk_tier: string;
      breach_sla_compliant: boolean;
      dpia_filing_deadline: string;
      tia_filing_deadline: string | null;
    };
  }>;
  idempotent_booking_sequence: Array<{
    id: string;
    idempotency_key: string;
    payload: ConsultationBookPayload;
    expected: {
      status_code: number;
      idempotent_replay: boolean | null;
      matter_code: string | null;
      slot_key: string | null;
      error_code: string | null;
    };
  }>;
}

const goldenDoc: GoldenVectorsDoc = JSON.parse(
  readFileSync(new URL('../../../tests/golden_vectors.json', import.meta.url), 'utf-8'),
);

describe('Cross-Language Golden Vectors Parity (FE TypeScript <-> BE FastAPI)', () => {
  it('enforces exact $0.01 cent conservation & 1:1 parity across $0–$500M M&A waterfall vectors', () => {
    for (const vec of goldenDoc.ma_waterfall_vectors) {
      const res = solveFiveVesselWaterfall(vec.input);
      expect(res.exit_proceeds_cents, vec.id).toBe(vec.expected.exit_proceeds_cents);
      expect(res.total_payout_cents, vec.id).toBe(vec.expected.total_payout_cents);
      expect(res.total_payout_cents, vec.id).toBe(res.exit_proceeds_cents);
      expect(Math.abs(res.total_payout_usd - res.exit_proceeds_usd), vec.id).toBeLessThanOrEqual(0.01);
      expect(res.conservation_error_usd, vec.id).toBe(0);
      expect(res.series_b_converted, vec.id).toBe(vec.expected.series_b_converted);
      expect(res.series_a_converted, vec.id).toBe(vec.expected.series_a_converted);

      res.vessels.forEach((v, idx) => {
        const expV = vec.expected.vessels[idx];
        expect(v.id, `${vec.id}[${idx}]`).toBe(expV.id);
        expect(v.payout_cents, `${vec.id}[${idx}]`).toBe(expV.payout_cents);
        expect(v.payout_usd, `${vec.id}[${idx}]`).toBe(expV.payout_usd);
        expect(v.status, `${vec.id}[${idx}]`).toBe(expV.status);
      });
    }

    const regimes: FiveVesselRegime[] = ['nvca_standard', 'clean_1x_np', 'toxic_2x_double_dip'];
    for (const regime of regimes) {
      for (const stepM of [0, 0.01, 4.5, 15, 24.5, 45, 65, 99.99, 120, 250.37, 500]) {
        const proceeds =
          stepM > 0 && stepM < 500
            ? Math.round((stepM * 1_000_000 + 0.13) * 100) / 100
            : stepM * 1_000_000;
        const r = solveFiveVesselWaterfall({ exit_proceeds_usd: proceeds, regime });
        const sumUsd = Math.round(r.vessels.reduce((acc, v) => acc + v.payout_usd, 0) * 100) / 100;
        expect(Math.abs(sumUsd - proceeds)).toBeLessThanOrEqual(0.01);
        expect(r.total_payout_cents).toBe(r.exit_proceeds_cents);
      }
    }
  });

  it('enforces XSS-free pure-LCS clause redline token & risk parity against golden vectors', () => {
    for (const vec of goldenDoc.redline_lcs_vectors) {
      const cmp = compareContractClause({
        clauseId: vec.input.clause_id,
        posture: 'client-protective',
        baselineText: vec.input.original_text,
        proposedText: vec.input.revised_text,
      });

      expect(cmp.baselineRisk.exposureScore, vec.id).toBe(vec.expected.original_risk_score);
      expect(cmp.proposedRisk.exposureScore, vec.id).toBe(vec.expected.revised_risk_score);
      expect(cmp.riskDelta, vec.id).toBe(vec.expected.risk_delta);
      expect(cmp.tokens, vec.id).toEqual(vec.expected.tokens);
      expect(cmp.resolvedFlagCodes, vec.id).toEqual(vec.expected.resolved_warnings);
      expect(
        {
          original_word_count: cmp.stats.originalWordCount,
          revised_word_count: cmp.stats.revisedWordCount,
          equal_words: cmp.stats.equalWords,
          deleted_words: cmp.stats.deletedWords,
          inserted_words: cmp.stats.insertedWords,
          change_ratio: cmp.stats.changeRatio,
        },
        vec.id,
      ).toEqual(vec.expected.stats);
    }
  });

  it('enforces Vietnam Decree 13/2023/ND-CP biconditional compliance & +60 day DPIA deadline parity', () => {
    for (const vec of goldenDoc.pdpd_decree13_vectors) {
      const res = evaluatePdpdCompliance(vec.input);
      expect(res.compliance_score, vec.id).toBe(vec.expected.compliance_score);
      expect(res.risk_tier, vec.id).toBe(vec.expected.risk_tier);
      expect(res.statutory_deadlines.breach_sla_compliant, vec.id).toBe(
        vec.expected.breach_sla_compliant,
      );
      expect(res.statutory_deadlines.dpia_filing_deadline, vec.id).toBe(
        vec.expected.dpia_filing_deadline,
      );
      expect(res.statutory_deadlines.tia_filing_deadline, vec.id).toBe(
        vec.expected.tia_filing_deadline,
      );

      const sla = vec.input.breach_notification_sla_hours ?? 72;
      const expectedCompliant = res.compliance_score >= 80 && sla <= 72;
      expect(res.risk_tier === 'compliant', vec.id).toBe(expectedCompliant);
    }
  });

  it('enforces Idempotent Conflict-Check & Counsel Booking (201, 200 replay, 409 codes & exact SHA-256 matter_code)', () => {
    const engine = new ConsultationRegistryEngine();
    for (const step of goldenDoc.idempotent_booking_sequence) {
      const out = engine.book(step.idempotency_key, step.payload);
      expect(out.status_code, step.id).toBe(step.expected.status_code);
      if (out.ok) {
        expect(out.record.idempotent_replay, step.id).toBe(step.expected.idempotent_replay);
        expect(out.record.matter_code, step.id).toBe(step.expected.matter_code);
        expect(out.record.slot_key, step.id).toBe(step.expected.slot_key);
      } else {
        expect(out.detail.code, step.id).toBe(step.expected.error_code);
      }
    }
  });
});
