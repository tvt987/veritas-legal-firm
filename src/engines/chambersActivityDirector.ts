export type ChambersPhaseId =
  | 'brief_review'
  | 'clause_audit'
  | 'arbitration'
  | 'final_award';

export interface ChambersPhaseDefinition {
  readonly id: ChambersPhaseId;
  readonly index: number;
  readonly code: string;
  readonly labelEn: string;
  readonly labelVi: string;
  readonly shortEn: string;
  readonly shortVi: string;
  readonly summaryEn: string;
  readonly summaryVi: string;
  readonly durationSec: number;
}

export const CHAMBERS_PHASES: readonly ChambersPhaseDefinition[] = [
  {
    id: 'brief_review',
    index: 0,
    code: '01',
    labelEn: 'Brief Review',
    labelVi: 'Thẩm Định Hồ Sơ',
    shortEn: 'Brief Review',
    shortVi: 'Thẩm Định',
    summaryEn: 'Managing Partner reviews glowing M&A folio while Senior Associate prepares exhibits.',
    summaryVi: 'Luật Sư Trưởng thẩm định hồ sơ M&A phát sáng cùng Luật Sư Cộng Sự.',
    durationSec: 8.0,
  },
  {
    id: 'clause_audit',
    index: 1,
    code: '02',
    labelEn: 'Clause Audit',
    labelVi: 'Soát Xét Điều Khoản',
    shortEn: 'Clause Audit',
    shortVi: 'Soát Xét',
    summaryEn: 'Golden verification beams scan contract clauses while the Brass Scales balance.',
    summaryVi: 'Tia kiểm định vàng quét điều khoản hợp đồng và cân bằng Cán Cân Công Lý.',
    durationSec: 8.0,
  },
  {
    id: 'arbitration',
    index: 2,
    code: '03',
    labelEn: 'Arbitration',
    labelVi: 'Tranh Tụng Trọng Tài',
    shortEn: 'Arbitration',
    shortVi: 'Tranh Tụng',
    summaryEn: 'Senior Associate presents oral evidence emphatically as Managing Partner weighs exhibits.',
    summaryVi: 'Luật Sư Cộng Sự trình bày chứng cứ sôi nổi, Luật Sư Trưởng cân nhắc hồ sơ.',
    durationSec: 8.0,
  },
  {
    id: 'final_award',
    index: 3,
    code: '04',
    labelEn: 'Final Award',
    labelVi: 'Tuyên Phán Quyết',
    shortEn: 'Final Award',
    shortVi: 'Phán Quyết',
    summaryEn: 'Managing Partner strikes the walnut gavel as the Champagne Case Seal locks.',
    summaryVi: 'Luật Sư Trưởng gõ búa gỗ óc chó, kích hoạt Dấu Ấn Phán Quyết vàng sâm panh.',
    durationSec: 8.0,
  },
] as const;

export const CHAMBERS_PHASE_ORDER: readonly ChambersPhaseId[] = CHAMBERS_PHASES.map((p) => p.id);

export interface ChambersDirectorState {
  readonly phase: ChambersPhaseId;
  readonly phaseElapsedSec: number;
  readonly autoCycle: boolean;
  readonly cycleCount: number;
}

export interface ChambersRigPose {
  // Senior Managing Partner seated behind Mahogany Chambers Desk
  readonly partnerTorsoPitch: number;
  readonly partnerTorsoYaw: number;
  readonly partnerHeadYaw: number;
  readonly partnerHeadPitch: number;
  readonly partnerLeftArmPitch: number;
  readonly partnerLeftForearmBend: number;
  readonly partnerRightArmPitch: number;
  readonly partnerGavelSwing: number; // 0 = struck on block, 1 = raised high
  readonly partnerGavelImpact: number; // 0..1 sharp pulse right at impact
  readonly partnerBrowLift: number;
  readonly partnerBreath: number;

  // Senior Associate standing beside Illuminated Evidence Lectern
  readonly associateTorsoYaw: number;
  readonly associateTorsoLean: number;
  readonly associateHeadYaw: number;
  readonly associateHeadPitch: number;
  readonly associateRightArmRaise: number; // 0..1 lift toward rings/scales
  readonly associateRightArmSweep: number; // -1..1 horizontal gesture sweep
  readonly associateRightForearmBend: number;
  readonly associateLeftFolioTilt: number;
  readonly associateBrowLift: number;
  readonly associateBreath: number;

  // Brass Scales of Justice + Holographic Verification Rings & Case Seal
  readonly scalesTiltRad: number;
  readonly ringSpinSpeed: number;
  readonly ringExpandScale: number;
  readonly auditBeamOpacity: number;
  readonly sealBloom: number;
  readonly sealRingPulse: number;
  readonly folioGlow: number;
  readonly lecternGlow: number;
  readonly packetSpeed: number;
}

export function getChambersPhaseMeta(phase: ChambersPhaseId): ChambersPhaseDefinition {
  const found = CHAMBERS_PHASES.find((p) => p.id === phase);
  return found ?? CHAMBERS_PHASES[0];
}

export function createInitialChambersDirectorState(
  initialPhase: ChambersPhaseId = 'brief_review',
  autoCycle = true,
): ChambersDirectorState {
  return {
    phase: initialPhase,
    phaseElapsedSec: 0,
    autoCycle,
    cycleCount: 0,
  };
}

export function selectChambersPhase(
  state: ChambersDirectorState,
  phase: ChambersPhaseId,
  disableAutoCycle = true,
): ChambersDirectorState {
  return {
    phase,
    phaseElapsedSec: 0,
    autoCycle: disableAutoCycle ? false : state.autoCycle,
    cycleCount: state.cycleCount,
  };
}

export function toggleChambersAutoCycle(state: ChambersDirectorState): ChambersDirectorState {
  return {
    ...state,
    autoCycle: !state.autoCycle,
  };
}

export function advanceChambersPhase(
  state: ChambersDirectorState,
  direction: 1 | -1 = 1,
): ChambersDirectorState {
  const idx = CHAMBERS_PHASE_ORDER.indexOf(state.phase);
  const safeIdx = idx >= 0 ? idx : 0;
  const count = CHAMBERS_PHASE_ORDER.length;
  const nextIdx = (safeIdx + direction + count) % count;
  const wrapped = direction > 0 && nextIdx === 0;
  return {
    phase: CHAMBERS_PHASE_ORDER[nextIdx],
    phaseElapsedSec: 0,
    autoCycle: state.autoCycle,
    cycleCount: wrapped ? state.cycleCount + 1 : state.cycleCount,
  };
}

export function stepChambersDirector(
  state: ChambersDirectorState,
  dtSec: number,
): ChambersDirectorState {
  const clampedDt = Number.isFinite(dtSec) ? Math.min(Math.max(dtSec, 0), 0.05) : 0;
  if (clampedDt <= 0) return state;

  const meta = getChambersPhaseMeta(state.phase);
  const nextElapsed = state.phaseElapsedSec + clampedDt;

  if (state.autoCycle && nextElapsed >= meta.durationSec) {
    const advanced = advanceChambersPhase(state, 1);
    return {
      ...advanced,
      phaseElapsedSec: Math.max(0, nextElapsed - meta.durationSec),
    };
  }

  return {
    ...state,
    phaseElapsedSec: nextElapsed,
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Computes a clean double-strike judicial gavel trajectory inside Final Award.
 * Returns lift (0 = contact on sounding block, 1 = raised apex) and impact pulse (0..1).
 */
function computeGavelStrikeCadence(phaseElapsedSec: number): { lift: number; impact: number } {
  // Repeating 3.2s dignified judicial gavel cadence so impact is visible right after clicking Final Award
  const cycleT = phaseElapsedSec % 3.2;

  // Strike 1: raise 0.0..0.42s, crisp drop 0.42..0.58s, rebound 0.58..0.82s
  // Strike 2: raise 0.82..1.20s, crisp drop 1.20..1.36s, settle 1.36..3.20s
  let lift = 0.14;
  let impact = 0;

  if (cycleT < 0.42) {
    const u = cycleT / 0.42;
    lift = 0.14 + 0.86 * Math.sin(u * Math.PI * 0.5);
  } else if (cycleT < 0.58) {
    const u = (cycleT - 0.42) / 0.16;
    lift = 1.0 - u * u;
  } else if (cycleT < 0.82) {
    const u = (cycleT - 0.58) / 0.24;
    lift = 0.28 * Math.sin(u * Math.PI);
    impact = Math.exp(-u * 5.2);
  } else if (cycleT < 1.20) {
    const u = (cycleT - 0.82) / 0.38;
    lift = 0.12 + 0.78 * Math.sin(u * Math.PI * 0.5);
  } else if (cycleT < 1.36) {
    const u = (cycleT - 1.20) / 0.16;
    lift = 0.90 * (1.0 - u * u);
  } else if (cycleT < 1.80) {
    const u = (cycleT - 1.36) / 0.44;
    lift = 0.22 * Math.sin(Math.min(1, u * 1.4) * Math.PI) * (1 - u);
    impact = Math.exp(-u * 4.5);
  } else {
    lift = 0.10 + 0.03 * Math.sin((cycleT - 1.80) * 2.2);
  }

  return { lift: clamp01(lift), impact: clamp01(impact) };
}

/**
 * Pure deterministic solver translating the active chambers phase and elapsed clocks
 * into sculpted character & prop kinematics for the 3D Veritas Law Chambers stage.
 */
export function evaluateChambersChoreography(
  phase: ChambersPhaseId,
  phaseElapsedSec: number,
  globalTimeSec: number,
): ChambersRigPose {
  const t = Number.isFinite(globalTimeSec) ? globalTimeSec : 0;
  const pt = Math.max(0, Number.isFinite(phaseElapsedSec) ? phaseElapsedSec : 0);

  const partnerBreath = 0.5 + 0.5 * Math.sin(t * 1.55);
  const associateBreath = 0.5 + 0.5 * Math.sin(t * 1.72 + 1.1);

  switch (phase) {
    case 'brief_review': {
      return {
        partnerTorsoPitch: 0.11 + 0.02 * Math.sin(t * 1.1),
        partnerTorsoYaw: -0.06 + 0.04 * Math.sin(t * 0.75),
        partnerHeadYaw: -0.10 + 0.10 * Math.sin(t * 0.85),
        partnerHeadPitch: 0.16 + 0.04 * Math.sin(t * 1.2),
        partnerLeftArmPitch: 0.36 + 0.06 * Math.sin(t * 1.3),
        partnerLeftForearmBend: 0.52 + 0.08 * Math.sin(t * 1.4),
        partnerRightArmPitch: 0.22,
        partnerGavelSwing: 0.12 + 0.03 * Math.sin(t * 1.1),
        partnerGavelImpact: 0,
        partnerBrowLift: 0.08 + 0.04 * Math.sin(t * 0.9),
        partnerBreath,

        associateTorsoYaw: -0.05 + 0.04 * Math.sin(t * 0.8),
        associateTorsoLean: 0.04,
        associateHeadYaw: 0.12 + 0.08 * Math.sin(t * 0.7),
        associateHeadPitch: 0.06 + 0.03 * Math.sin(t * 1.1),
        associateRightArmRaise: 0.26 + 0.07 * Math.sin(t * 1.25),
        associateRightArmSweep: 0.18 * Math.sin(t * 0.9),
        associateRightForearmBend: 0.42,
        associateLeftFolioTilt: 0.14 + 0.04 * Math.sin(t * 1.0),
        associateBrowLift: 0.10,
        associateBreath,

        scalesTiltRad: 0.045 * Math.sin(t * 0.95),
        ringSpinSpeed: 0.55,
        ringExpandScale: 0.94,
        auditBeamOpacity: 0.14 + 0.04 * Math.sin(t * 1.6),
        sealBloom: 0.12,
        sealRingPulse: 0.0,
        folioGlow: 0.92 + 0.08 * Math.sin(t * 2.2),
        lecternGlow: 0.68,
        packetSpeed: 0.52,
      };
    }

    case 'clause_audit': {
      // Scales oscillate smoothly then converge to balanced equilibrium
      const settleEnv = Math.exp(-pt * 0.38);
      const scalesTilt = 0.14 * settleEnv * Math.sin(pt * 3.4) + 0.015 * Math.sin(t * 1.4);

      return {
        partnerTorsoPitch: 0.06 + 0.02 * Math.sin(t * 1.2),
        partnerTorsoYaw: 0.12 + 0.04 * Math.sin(t * 0.8),
        partnerHeadYaw: 0.18 + 0.09 * Math.sin(t * 1.15),
        partnerHeadPitch: -0.04 + 0.03 * Math.sin(t * 1.3),
        partnerLeftArmPitch: 0.44 + 0.08 * Math.sin(t * 1.6),
        partnerLeftForearmBend: 0.62,
        partnerRightArmPitch: 0.28,
        partnerGavelSwing: 0.18 + 0.04 * Math.sin(t * 1.5),
        partnerGavelImpact: 0,
        partnerBrowLift: 0.32 + 0.08 * Math.sin(t * 1.4),
        partnerBreath,

        associateTorsoYaw: 0.08 + 0.04 * Math.sin(t * 0.9),
        associateTorsoLean: 0.06,
        associateHeadYaw: 0.24 + 0.06 * Math.sin(t * 1.1),
        associateHeadPitch: -0.04 + 0.03 * Math.sin(t * 1.2),
        associateRightArmRaise: 0.62 + 0.10 * Math.sin(t * 1.85),
        associateRightArmSweep: 0.35 * Math.sin(t * 1.35),
        associateRightForearmBend: 0.26 + 0.06 * Math.sin(t * 1.7),
        associateLeftFolioTilt: 0.28 + 0.05 * Math.sin(t * 1.2),
        associateBrowLift: 0.28,
        associateBreath,

        scalesTiltRad: scalesTilt,
        ringSpinSpeed: 1.85,
        ringExpandScale: 1.16 + 0.04 * Math.sin(t * 2.4),
        auditBeamOpacity: 0.56 + 0.12 * Math.sin(t * 3.1),
        sealBloom: 0.42 + 0.08 * Math.sin(t * 2.5),
        sealRingPulse: 0.25 + 0.15 * (0.5 + 0.5 * Math.sin(t * 2.6)),
        folioGlow: 1.0,
        lecternGlow: 0.96,
        packetSpeed: 1.45,
      };
    }

    case 'arbitration': {
      return {
        partnerTorsoPitch: 0.15 + 0.03 * Math.sin(t * 1.6),
        partnerTorsoYaw: 0.16 + 0.05 * Math.sin(t * 1.1),
        partnerHeadYaw: 0.28 + 0.07 * Math.sin(t * 1.4),
        partnerHeadPitch: 0.03 + 0.05 * Math.sin(t * 2.1),
        partnerLeftArmPitch: 0.48 + 0.09 * Math.sin(t * 2.0),
        partnerLeftForearmBend: 0.68,
        partnerRightArmPitch: 0.34,
        partnerGavelSwing: 0.26 + 0.08 * Math.sin(t * 2.3),
        partnerGavelImpact: 0,
        partnerBrowLift: 0.22 + 0.10 * Math.sin(t * 2.0),
        partnerBreath,

        associateTorsoYaw: 0.16 + 0.07 * Math.sin(t * 1.45),
        associateTorsoLean: 0.11 + 0.03 * Math.sin(t * 1.9),
        associateHeadYaw: 0.30 + 0.09 * Math.sin(t * 1.75),
        associateHeadPitch: -0.02 + 0.05 * Math.sin(t * 2.4),
        associateRightArmRaise: 0.84 + 0.14 * Math.sin(t * 2.9),
        associateRightArmSweep: 0.62 * Math.sin(t * 2.2),
        associateRightForearmBend: 0.34 + 0.18 * Math.sin(t * 2.9 + 0.6),
        associateLeftFolioTilt: 0.42 + 0.08 * Math.sin(t * 2.1),
        associateBrowLift: 0.44 + 0.12 * Math.sin(t * 2.6),
        associateBreath,

        scalesTiltRad: 0.21 * Math.sin(t * 1.85),
        ringSpinSpeed: 1.35,
        ringExpandScale: 1.06,
        auditBeamOpacity: 0.34 + 0.10 * Math.sin(t * 2.8),
        sealBloom: 0.26,
        sealRingPulse: 0.18 * (0.5 + 0.5 * Math.sin(t * 3.0)),
        folioGlow: 0.84,
        lecternGlow: 1.0,
        packetSpeed: 1.15,
      };
    }

    case 'final_award': {
      const gavel = computeGavelStrikeCadence(pt);
      const sealRamp = clamp01(0.55 + pt * 0.45);
      const ringPulse = clamp01(gavel.impact * 0.9 + 0.32 * (0.5 + 0.5 * Math.sin(t * 3.2)));

      return {
        partnerTorsoPitch: 0.04 + 0.06 * (1 - gavel.lift),
        partnerTorsoYaw: 0.04,
        partnerHeadYaw: 0.06 + 0.05 * Math.sin(t * 0.9),
        partnerHeadPitch: 0.02 + 0.06 * gavel.impact,
        partnerLeftArmPitch: 0.32,
        partnerLeftForearmBend: 0.48,
        partnerRightArmPitch: 0.38 + 0.30 * gavel.lift,
        partnerGavelSwing: gavel.lift,
        partnerGavelImpact: gavel.impact,
        partnerBrowLift: 0.36 + 0.14 * gavel.impact,
        partnerBreath,

        associateTorsoYaw: 0.10,
        associateTorsoLean: 0.03 + 0.04 * Math.sin(Math.min(pt, 1.5) * 2.0),
        associateHeadYaw: 0.18,
        associateHeadPitch: 0.08 + 0.04 * Math.sin(t * 1.3),
        associateRightArmRaise: 0.34 + 0.05 * Math.sin(t * 1.1),
        associateRightArmSweep: 0.12,
        associateRightForearmBend: 0.48,
        associateLeftFolioTilt: 0.16,
        associateBrowLift: 0.16,
        associateBreath,

        // Dead-level golden equilibrium at Final Award
        scalesTiltRad: 0.008 * Math.sin(t * 2.2) * (1 - sealRamp * 0.8),
        ringSpinSpeed: 1.05,
        ringExpandScale: 1.20 + 0.08 * gavel.impact,
        auditBeamOpacity: 0.44 + 0.24 * gavel.impact,
        sealBloom: clamp01(sealRamp + gavel.impact * 0.25),
        sealRingPulse: ringPulse,
        folioGlow: 0.95 + 0.05 * gavel.impact,
        lecternGlow: 0.82,
        packetSpeed: 0.92,
      };
    }
  }
}
