import type { ChambersPhaseId } from './chambersActivityDirector';

export type Vec3Tuple = readonly [number, number, number];

export type ChambersTourStopId =
  | 'partner_console'
  | 'scales_redline'
  | 'dossier_vault'
  | 'chambers_overview';

export interface ChambersTourStop {
  readonly id: ChambersTourStopId;
  readonly index: number;
  readonly code: string;
  readonly titleEn: string;
  readonly titleVi: string;
  readonly subtitleEn: string;
  readonly subtitleVi: string;
  readonly position: Vec3Tuple;
  readonly target: Vec3Tuple;
  readonly fov: number;
  readonly glideDurationSec: number;
  readonly dwellDurationSec: number;
  readonly linkedPhase: ChambersPhaseId;
}

export interface ChambersTourCameraPose {
  readonly position: Vec3Tuple;
  readonly target: Vec3Tuple;
  readonly fov: number;
}

export interface ChambersTourState {
  readonly active: boolean;
  readonly stopIndex: number;
  readonly segment: 'glide' | 'dwell';
  readonly segmentElapsedSec: number;
  readonly fromPosition: Vec3Tuple;
  readonly fromTarget: Vec3Tuple;
  readonly fromFov: number;
  readonly completedStops: number;
}

export interface ChambersTourStepResult {
  readonly state: ChambersTourState;
  readonly pose: ChambersTourCameraPose | null;
  readonly arrivedStopIndex: number | null;
  readonly transitionedStopIndex: number | null;
}

export const CHAMBERS_TOUR_STOPS: readonly ChambersTourStop[] = [
  {
    id: 'partner_console',
    index: 0,
    code: '01',
    titleEn: 'Managing Partner & Contract Console',
    titleVi: 'Luật Sư Trưởng & Bàn Hợp Đồng',
    subtitleEn: 'Grand mahogany desk, glowing M&A brief folio, and walnut gavel over sounding block.',
    subtitleVi: 'Bàn gỗ gụ điều hành, hồ sơ M&A phát sáng và búa gỗ óc chó trên đế gõ.',
    position: [-2.42, 2.28, 5.95],
    target: [-1.04, 1.24, 2.58],
    fov: 38,
    glideDurationSec: 1.25,
    dwellDurationSec: 4.5,
    linkedPhase: 'brief_review',
  },
  {
    id: 'scales_redline',
    index: 1,
    code: '02',
    titleEn: 'Brass Scales of Justice & Redline Core',
    titleVi: 'Cán Cân Công Lý & Lõi Đối Chiếu',
    subtitleEn: 'Animated brass scales, holographic clause verification rings, and Senior Associate lectern.',
    subtitleVi: 'Cán cân đồng thau, vòng kiểm định điều khoản và bục chứng cứ Luật sư cộng sự.',
    position: [2.42, 2.42, 6.32],
    target: [0.76, 1.44, 2.66],
    fov: 38,
    glideDurationSec: 1.35,
    dwellDurationSec: 4.5,
    linkedPhase: 'clause_audit',
  },
  {
    id: 'dossier_vault',
    index: 2,
    code: '03',
    titleEn: 'Sealed M&A Dossier Vault',
    titleVi: 'Kho Hồ Sơ Thác Vốn M&A',
    subtitleEn: '5 fluted Carrara marble vessels, molten gold waterfall cascades, and exit valuation crown.',
    subtitleVi: '5 bồn đá cẩm thạch Carrara, thác vàng phân bổ vốn và vương miện định giá thoái vốn.',
    position: [-0.22, 3.36, 7.65],
    target: [-0.05, 2.08, -0.05],
    fov: 39,
    glideDurationSec: 1.4,
    dwellDurationSec: 4.5,
    linkedPhase: 'final_award',
  },
  {
    id: 'chambers_overview',
    index: 3,
    code: '04',
    titleEn: 'Full Executive Legal Chambers Overview',
    titleVi: 'Toàn Cảnh Phòng Luật Điều Hành',
    subtitleEn: 'Grand walnut colonnade uniting counsel, brass scales, and the 5-vessel M&A monument.',
    subtitleVi: 'Toàn cảnh hành lang gỗ óc chó kết nối ban luật sư, cán cân và đài thác vốn M&A.',
    position: [0.18, 3.84, 10.85],
    target: [0.08, 1.76, 0.35],
    fov: 39,
    glideDurationSec: 1.4,
    dwellDurationSec: 4.5,
    linkedPhase: 'arbitration',
  },
] as const;

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

/**
 * C2-continuous quintic smoothstep (zero velocity and zero acceleration at t=0 and t=1).
 */
export function quinticSmoothstep(t: number): number {
  const u = clamp01(Number.isFinite(t) ? t : 0);
  return u * u * u * (u * (u * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface SphericalOffset {
  readonly radius: number;
  readonly azimuth: number;
  readonly polar: number;
}

function toSphericalOffset(position: Vec3Tuple, target: Vec3Tuple): SphericalOffset {
  const dx = position[0] - target[0];
  const dy = position[1] - target[1];
  const dz = position[2] - target[2];
  const radius = Math.max(0.05, Math.hypot(dx, dy, dz));
  const azimuth = Math.atan2(dx, dz);
  const cosPolar = Math.max(-0.995, Math.min(0.995, dy / radius));
  const polar = Math.acos(cosPolar);
  return { radius, azimuth, polar };
}

function shortestAngleDelta(fromRad: number, toRad: number): number {
  return Math.atan2(Math.sin(toRad - fromRad), Math.cos(toRad - fromRad));
}

/**
 * Computes a C2-smooth spherical/target camera pose between two viewpoints so the
 * camera arcs gracefully around the chambers instead of clipping linearly through props.
 */
export function interpolateSphericalCameraPose(
  fromPos: Vec3Tuple,
  fromTarget: Vec3Tuple,
  fromFov: number,
  toPos: Vec3Tuple,
  toTarget: Vec3Tuple,
  toFov: number,
  rawT: number,
): ChambersTourCameraPose {
  const s = quinticSmoothstep(rawT);

  const tx = lerp(fromTarget[0], toTarget[0], s);
  const ty = lerp(fromTarget[1], toTarget[1], s);
  const tz = lerp(fromTarget[2], toTarget[2], s);

  const sphA = toSphericalOffset(fromPos, fromTarget);
  const sphB = toSphericalOffset(toPos, toTarget);

  const radius = lerp(sphA.radius, sphB.radius, s);
  const azimuth = sphA.azimuth + shortestAngleDelta(sphA.azimuth, sphB.azimuth) * s;
  const polar = lerp(sphA.polar, sphB.polar, s);

  const sinP = Math.sin(polar);
  const px = tx + radius * sinP * Math.sin(azimuth);
  const py = ty + radius * Math.cos(polar);
  const pz = tz + radius * sinP * Math.cos(azimuth);

  return {
    position: [px, py, pz],
    target: [tx, ty, tz],
    fov: lerp(fromFov, toFov, s),
  };
}

export function getChambersTourStop(index: number): ChambersTourStop {
  const len = CHAMBERS_TOUR_STOPS.length;
  const safe = ((Math.trunc(index) % len) + len) % len;
  return CHAMBERS_TOUR_STOPS[safe];
}

export function createInitialChambersTourState(): ChambersTourState {
  const overview = CHAMBERS_TOUR_STOPS[3];
  return {
    active: false,
    stopIndex: 0,
    segment: 'glide',
    segmentElapsedSec: 0,
    fromPosition: overview.position,
    fromTarget: overview.target,
    fromFov: overview.fov,
    completedStops: 0,
  };
}

export function startChambersTour(
  currentPosition: Vec3Tuple,
  currentTarget: Vec3Tuple,
  currentFov: number,
  startStopIndex = 0,
): ChambersTourState {
  const stop = getChambersTourStop(startStopIndex);
  return {
    active: true,
    stopIndex: stop.index,
    segment: 'glide',
    segmentElapsedSec: 0,
    fromPosition: [currentPosition[0], currentPosition[1], currentPosition[2]],
    fromTarget: [currentTarget[0], currentTarget[1], currentTarget[2]],
    fromFov: currentFov,
    completedStops: 0,
  };
}

export function jumpToChambersTourStop(
  state: ChambersTourState,
  stopIndex: number,
  currentPosition: Vec3Tuple,
  currentTarget: Vec3Tuple,
  currentFov: number,
): ChambersTourState {
  const stop = getChambersTourStop(stopIndex);
  return {
    active: true,
    stopIndex: stop.index,
    segment: 'glide',
    segmentElapsedSec: 0,
    fromPosition: [currentPosition[0], currentPosition[1], currentPosition[2]],
    fromTarget: [currentTarget[0], currentTarget[1], currentTarget[2]],
    fromFov: currentFov,
    completedStops: state.completedStops,
  };
}

export function cancelChambersTour(state: ChambersTourState): ChambersTourState {
  if (!state.active) return state;
  return {
    ...state,
    active: false,
    segmentElapsedSec: 0,
  };
}

/**
 * Advances the active 4-stop guided camera tour deterministically.
 * Uses analytic C2 quintic smoothstep so camera glides remain silky and bounded.
 */
export function stepChambersTour(
  state: ChambersTourState,
  dtSec: number,
  maxDtSec = 0.15,
): ChambersTourStepResult {
  if (!state.active) {
    return {
      state,
      pose: null,
      arrivedStopIndex: null,
      transitionedStopIndex: null,
    };
  }

  const clampedDt = Number.isFinite(dtSec)
    ? Math.min(Math.max(dtSec, 0), Math.max(0.05, maxDtSec))
    : 0;
  const stop = getChambersTourStop(state.stopIndex);

  if (clampedDt <= 0) {
    const pose =
      state.segment === 'glide'
        ? interpolateSphericalCameraPose(
            state.fromPosition,
            state.fromTarget,
            state.fromFov,
            stop.position,
            stop.target,
            stop.fov,
            state.segmentElapsedSec / stop.glideDurationSec,
          )
        : {
            position: stop.position,
            target: stop.target,
            fov: stop.fov,
          };
    return {
      state,
      pose,
      arrivedStopIndex: null,
      transitionedStopIndex: null,
    };
  }

  const nextElapsed = state.segmentElapsedSec + clampedDt;

  if (state.segment === 'glide') {
    if (nextElapsed >= stop.glideDurationSec) {
      const overflow = Math.max(0, nextElapsed - stop.glideDurationSec);
      const nextState: ChambersTourState = {
        ...state,
        segment: 'dwell',
        segmentElapsedSec: overflow,
      };
      return {
        state: nextState,
        pose: {
          position: stop.position,
          target: stop.target,
          fov: stop.fov,
        },
        arrivedStopIndex: stop.index,
        transitionedStopIndex: null,
      };
    }

    const pose = interpolateSphericalCameraPose(
      state.fromPosition,
      state.fromTarget,
      state.fromFov,
      stop.position,
      stop.target,
      stop.fov,
      nextElapsed / stop.glideDurationSec,
    );
    return {
      state: {
        ...state,
        segmentElapsedSec: nextElapsed,
      },
      pose,
      arrivedStopIndex: null,
      transitionedStopIndex: null,
    };
  }

  // Dwell segment: hold viewpoint with gentle micro-breathing until advancing to next stop
  if (nextElapsed >= stop.dwellDurationSec) {
    const nextIdx = (stop.index + 1) % CHAMBERS_TOUR_STOPS.length;
    const nextStop = getChambersTourStop(nextIdx);
    const overflow = Math.max(0, nextElapsed - stop.dwellDurationSec);
    const nextState: ChambersTourState = {
      active: true,
      stopIndex: nextStop.index,
      segment: 'glide',
      segmentElapsedSec: overflow,
      fromPosition: stop.position,
      fromTarget: stop.target,
      fromFov: stop.fov,
      completedStops: state.completedStops + 1,
    };
    const pose = interpolateSphericalCameraPose(
      stop.position,
      stop.target,
      stop.fov,
      nextStop.position,
      nextStop.target,
      nextStop.fov,
      overflow / nextStop.glideDurationSec,
    );
    return {
      state: nextState,
      pose,
      arrivedStopIndex: null,
      transitionedStopIndex: nextStop.index,
    };
  }

  return {
    state: {
      ...state,
      segmentElapsedSec: nextElapsed,
    },
    pose: {
      position: stop.position,
      target: stop.target,
      fov: stop.fov,
    },
    arrivedStopIndex: null,
    transitionedStopIndex: null,
  };
}
