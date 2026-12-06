import { describe, expect, it } from 'vitest';
import {
  advanceChambersPhase,
  CHAMBERS_PHASES,
  CHAMBERS_PHASE_ORDER,
  createInitialChambersDirectorState,
  evaluateChambersChoreography,
  getChambersPhaseMeta,
  selectChambersPhase,
  stepChambersDirector,
  toggleChambersAutoCycle,
} from '../chambersActivityDirector';

describe('Wave 18 ChambersActivityDirector (Living Veritas Law Chambers)', () => {
  it('defines 4 bilingual legal proceeding phases with zero UI emojis', () => {
    expect(CHAMBERS_PHASES).toHaveLength(4);
    expect(CHAMBERS_PHASE_ORDER).toEqual([
      'brief_review',
      'clause_audit',
      'arbitration',
      'final_award',
    ]);

    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    for (const phase of CHAMBERS_PHASES) {
      expect(phase.labelEn.length).toBeGreaterThan(3);
      expect(phase.labelVi.length).toBeGreaterThan(3);
      expect(phase.summaryEn.length).toBeGreaterThan(10);
      expect(phase.summaryVi.length).toBeGreaterThan(10);
      expect(phase.durationSec).toBeGreaterThan(0);
      expect(emojiRegex.test(phase.labelEn)).toBe(false);
      expect(emojiRegex.test(phase.labelVi)).toBe(false);
      expect(emojiRegex.test(phase.summaryEn)).toBe(false);
      expect(emojiRegex.test(phase.summaryVi)).toBe(false);
    }

    expect(getChambersPhaseMeta('clause_audit').labelEn).toContain('Audit');
    expect(getChambersPhaseMeta('final_award').labelVi).toBe('Tuyên Phán Quyết');
  });

  it('transitions deterministically via select, toggle, advance, and clamped stepChambersDirector', () => {
    const initial = createInitialChambersDirectorState('brief_review', true);
    expect(initial.phase).toBe('brief_review');
    expect(initial.autoCycle).toBe(true);
    expect(initial.cycleCount).toBe(0);

    // Manual phase selection disables autoCycle by default and resets phaseElapsedSec
    const selected = selectChambersPhase(initial, 'clause_audit');
    expect(selected.phase).toBe('clause_audit');
    expect(selected.phaseElapsedSec).toBe(0);
    expect(selected.autoCycle).toBe(false);

    // Toggling autoCycle flips cleanly
    const toggled = toggleChambersAutoCycle(selected);
    expect(toggled.autoCycle).toBe(true);

    // Advance cycles smoothly through all 4 phases and increments cycleCount on wrap
    const p3 = advanceChambersPhase(toggled, 1);
    expect(p3.phase).toBe('arbitration');
    const p4 = advanceChambersPhase(p3, 1);
    expect(p4.phase).toBe('final_award');
    const wrapped = advanceChambersPhase(p4, 1);
    expect(wrapped.phase).toBe('brief_review');
    expect(wrapped.cycleCount).toBe(1);

    const prev = advanceChambersPhase(wrapped, -1);
    expect(prev.phase).toBe('final_award');

    // stepChambersDirector clamps huge dt to 0.05s and ignores NaN / negative
    const ignoredNeg = stepChambersDirector(initial, -5);
    expect(ignoredNeg).toBe(initial);
    const ignoredNan = stepChambersDirector(initial, Number.NaN);
    expect(ignoredNan).toBe(initial);

    const clamped = stepChambersDirector(initial, 10.0);
    expect(clamped.phaseElapsedSec).toBeCloseTo(0.05, 5);
  });

  it('auto-cycles through phases when enabled and holds phase when autoCycle is disabled', () => {
    let autoState = createInitialChambersDirectorState('brief_review', true);
    const duration = getChambersPhaseMeta('brief_review').durationSec;
    const stepsNeeded = Math.ceil(duration / 0.05) + 1;

    for (let i = 0; i < stepsNeeded; i += 1) {
      autoState = stepChambersDirector(autoState, 0.05);
    }
    expect(autoState.phase).toBe('clause_audit');

    let manualState = selectChambersPhase(autoState, 'arbitration', true);
    for (let i = 0; i < stepsNeeded + 20; i += 1) {
      manualState = stepChambersDirector(manualState, 0.05);
    }
    expect(manualState.phase).toBe('arbitration');
    expect(manualState.phaseElapsedSec).toBeGreaterThan(duration);
  });

  it('produces distinct actor & prop kinematics for Brief Review, Clause Audit, Arbitration, and Final Award', () => {
    const brief = evaluateChambersChoreography('brief_review', 1.2, 1.2);
    const audit = evaluateChambersChoreography('clause_audit', 1.2, 1.2);
    const arbitration = evaluateChambersChoreography('arbitration', 1.2, 0.85);
    const awardLift = evaluateChambersChoreography('final_award', 0.40, 2.0);
    const awardStrike = evaluateChambersChoreography('final_award', 0.60, 2.2);

    // Clause Audit ramps up verification beams, ring spin, and telemetry packet speed
    expect(audit.auditBeamOpacity).toBeGreaterThan(brief.auditBeamOpacity);
    expect(audit.ringSpinSpeed).toBeGreaterThan(brief.ringSpinSpeed);
    expect(audit.packetSpeed).toBeGreaterThan(brief.packetSpeed);

    // Arbitration elevates Associate's right gesturing arm emphatically
    expect(arbitration.associateRightArmRaise).toBeGreaterThan(brief.associateRightArmRaise);
    expect(arbitration.associateLeftFolioTilt).toBeGreaterThan(brief.associateLeftFolioTilt);

    // Final Award raises gavel high before strike, fires sharp impact pulse on strike, and blooms Case Seal
    expect(awardLift.partnerGavelSwing).toBeGreaterThan(0.8);
    expect(awardStrike.partnerGavelImpact).toBeGreaterThan(0.45);
    expect(awardStrike.sealBloom).toBeGreaterThan(brief.sealBloom);
    expect(Math.abs(awardStrike.scalesTiltRad)).toBeLessThan(0.02);
  });
});
