import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ChambersAudioFoley } from '../chambersAudioFoley';
import {
  cancelChambersTour,
  CHAMBERS_TOUR_STOPS,
  createInitialChambersTourState,
  getChambersTourStop,
  interpolateSphericalCameraPose,
  jumpToChambersTourStop,
  quinticSmoothstep,
  startChambersTour,
  stepChambersTour,
} from '../chambersGuidedTour';
import {
  loadLazyChambersPostFx,
  shouldEnableLazyBloom,
} from '../../stage3d/lazyChambersPostFx';
import { resolveChambersShadowConfig } from '../../stage3d/veritasChambersScene';

function readProjectFile(relativeToTest: string): string {
  return readFileSync(new URL(relativeToTest, import.meta.url), 'utf-8');
}

function createMockAudioContext() {
  const createdOscillators: Array<{ started: boolean; stopped: boolean }> = [];
  const createdSources: Array<{ started: boolean; stopped: boolean; loop: boolean }> = [];
  const gainValues: number[] = [];
  let state: 'running' | 'suspended' | 'closed' = 'running';
  let suspendCalls = 0;
  let resumeCalls = 0;
  let closeCalls = 0;

  const makeParam = () => ({
    setValueAtTime: vi.fn((v: number) => {
      gainValues.push(v);
    }),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn((v: number) => {
      gainValues.push(v);
    }),
    cancelScheduledValues: vi.fn(),
  });

  const makeNode = () => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
  });

  const ctx = {
    get state() {
      return state;
    },
    currentTime: 0,
    sampleRate: 44100,
    destination: makeNode(),
    createGain: vi.fn(() => ({
      ...makeNode(),
      gain: makeParam(),
    })),
    createBiquadFilter: vi.fn(() => ({
      ...makeNode(),
      type: 'lowpass',
      frequency: makeParam(),
      Q: makeParam(),
    })),
    createBuffer: vi.fn((_ch: number, len: number) => ({
      getChannelData: () => new Float32Array(len),
    })),
    createBufferSource: vi.fn(() => {
      const rec = { started: false, stopped: false, loop: false };
      createdSources.push(rec);
      return {
        ...makeNode(),
        buffer: null,
        get loop() {
          return rec.loop;
        },
        set loop(v: boolean) {
          rec.loop = v;
        },
        start: vi.fn(() => {
          rec.started = true;
        }),
        stop: vi.fn(() => {
          rec.stopped = true;
        }),
      };
    }),
    createOscillator: vi.fn(() => {
      const rec = { started: false, stopped: false };
      createdOscillators.push(rec);
      return {
        ...makeNode(),
        type: 'sine',
        frequency: makeParam(),
        start: vi.fn(() => {
          rec.started = true;
        }),
        stop: vi.fn(() => {
          rec.stopped = true;
        }),
      };
    }),
    suspend: vi.fn(async () => {
      suspendCalls += 1;
      state = 'suspended';
    }),
    resume: vi.fn(async () => {
      resumeCalls += 1;
      state = 'running';
    }),
    close: vi.fn(async () => {
      closeCalls += 1;
      state = 'closed';
    }),
  };

  return {
    ctx: ctx as unknown as AudioContext,
    stats: () => ({
      state,
      suspendCalls,
      resumeCalls,
      closeCalls,
      oscillatorCount: createdOscillators.length,
      sourceCount: createdSources.length,
      gainValues,
    }),
  };
}

describe('Wave 19F — Zero-Lag Hardening, Procedural Chambers Foley & 4-Stop Guided Tour', () => {
  it('enforces lean T=0 vite.config.ts modulePreload exclusions and lightweight preload-helper chunking', () => {
    const viteCfg = readProjectFile('../../../vite.config.ts');
    expect(viteCfg).toContain('resolveDependencies');
    expect(viteCfg).toContain('ProjectDocsDrawer');
    expect(viteCfg).toContain('workbench-deep');
    expect(viteCfg).toContain('three-postprocessing');
    expect(viteCfg).toContain('postprocessing');
    expect(viteCfg).toContain('vite/preload-helper');

    // App.tsx keeps ProjectDocsDrawer truly lazy (mounted only after user click)
    const appSrc = readProjectFile('../../App.tsx');
    expect(appSrc).toContain('docsMounted');
    expect(appSrc).toContain('project-docs-launcher');
    expect(appSrc).toContain('useDeferredValue');
    expect(appSrc).toContain('startTransition');

    // Stage3D uses zero static postprocessing imports and zero PointLight instantiations
    const stageSrc = readProjectFile('../../stage3d/VeritasChambersStage3D.tsx');
    const sceneSrc = readProjectFile('../../stage3d/veritasChambersScene.ts');
    const actorsSrc = readProjectFile('../../stage3d/livingChambersActors.ts');
    const postFxSrc = readProjectFile('../../stage3d/lazyChambersPostFx.ts');

    expect(stageSrc).not.toMatch(/^import\s+.*(EffectComposer|UnrealBloomPass|OutputPass)/m);
    expect(postFxSrc).not.toMatch(/^import\s+.*(EffectComposer|UnrealBloomPass|OutputPass)/m);
    expect(postFxSrc).toContain("import('three/examples/jsm/postprocessing/EffectComposer.js')");
    expect(postFxSrc).toContain("import('three/examples/jsm/postprocessing/UnrealBloomPass.js')");
    expect(postFxSrc).toContain("import('three/examples/jsm/postprocessing/OutputPass.js')");

    expect(sceneSrc).not.toContain('new THREE.PointLight');
    expect(actorsSrc).not.toContain('new THREE.PointLight');
    expect(stageSrc).not.toContain('backdrop-filter');
    expect(stageSrc).not.toContain('backdrop-blur');
  });

  it('downscales shadows to 512 BasicShadowMap on SwiftShader and bypasses lazy bloom on software/integrated GPUs', async () => {
    const swCfg = resolveChambersShadowConfig(true);
    expect(swCfg.mapSize).toBe(512);
    expect(swCfg.shadowType).toBe(THREE.BasicShadowMap);

    const gpuCfg = resolveChambersShadowConfig(false);
    expect(gpuCfg.mapSize).toBeLessThanOrEqual(1024);
    expect(gpuCfg.shadowType).toBe(THREE.PCFSoftShadowMap);

    expect(shouldEnableLazyBloom('software')).toBe(false);
    expect(shouldEnableLazyBloom('integrated')).toBe(false);
    expect(shouldEnableLazyBloom('discrete')).toBe(true);

    // Must immediately short-circuit to null on software & integrated without touching renderer
    const swPost = await loadLazyChambersPostFx(
      'software',
      {} as THREE.WebGLRenderer,
      {} as THREE.Scene,
      {} as THREE.PerspectiveCamera,
      800,
      600,
      1,
    );
    const intPost = await loadLazyChambersPostFx(
      'integrated',
      {} as THREE.WebGLRenderer,
      {} as THREE.Scene,
      {} as THREE.PerspectiveCamera,
      800,
      600,
      1,
    );
    expect(swPost).toBeNull();
    expect(intPost).toBeNull();
  });

  it('wraps non-urgent React clause/redline/M&A/valuation computations in useDeferredValue and startTransition', () => {
    const files = [
      '../../App.tsx',
      '../../components/CounselHeroWorkbench.tsx',
      '../../components/ContractRedlineStudio.tsx',
      '../../components/CapTableWaterfallStudio.tsx',
      '../../components/WorkbenchDeepSuite.tsx',
    ];
    for (const rel of files) {
      const src = readProjectFile(rel);
      expect(src, `${rel} missing useDeferredValue`).toContain('useDeferredValue');
      expect(src, `${rel} missing startTransition`).toContain('startTransition');
    }
  });

  it('evaluates C2 quintic smoothstep and 4-stop spherical Guided Camera Tour transitions deterministically', () => {
    expect(CHAMBERS_TOUR_STOPS).toHaveLength(4);
    const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    for (const stop of CHAMBERS_TOUR_STOPS) {
      expect(emojiRe.test(stop.titleEn)).toBe(false);
      expect(emojiRe.test(stop.titleVi)).toBe(false);
      expect(stop.glideDurationSec).toBeGreaterThan(0.5);
      expect(stop.dwellDurationSec).toBeGreaterThan(1.0);
    }

    // C2 quintic smoothstep invariants
    expect(quinticSmoothstep(-1)).toBe(0);
    expect(quinticSmoothstep(0)).toBe(0);
    expect(quinticSmoothstep(0.5)).toBeCloseTo(0.5, 6);
    expect(quinticSmoothstep(1)).toBe(1);
    expect(quinticSmoothstep(2)).toBe(1);
    expect(quinticSmoothstep(Number.NaN)).toBe(0);
    expect(quinticSmoothstep(0.01)).toBeLessThan(0.0001);
    expect(1 - quinticSmoothstep(0.99)).toBeLessThan(0.0001);

    // Spherical/target interpolation exact endpoints + smooth midpoint
    const s0 = getChambersTourStop(0);
    const s1 = getChambersTourStop(1);
    const pStart = interpolateSphericalCameraPose(
      s0.position,
      s0.target,
      s0.fov,
      s1.position,
      s1.target,
      s1.fov,
      0,
    );
    const pMid = interpolateSphericalCameraPose(
      s0.position,
      s0.target,
      s0.fov,
      s1.position,
      s1.target,
      s1.fov,
      0.5,
    );
    const pEnd = interpolateSphericalCameraPose(
      s0.position,
      s0.target,
      s0.fov,
      s1.position,
      s1.target,
      s1.fov,
      1,
    );

    expect(pStart.position[0]).toBeCloseTo(s0.position[0], 4);
    expect(pStart.position[1]).toBeCloseTo(s0.position[1], 4);
    expect(pStart.position[2]).toBeCloseTo(s0.position[2], 4);
    expect(pEnd.position[0]).toBeCloseTo(s1.position[0], 4);
    expect(pEnd.position[1]).toBeCloseTo(s1.position[1], 4);
    expect(pEnd.position[2]).toBeCloseTo(s1.position[2], 4);
    expect(pMid.target[0]).toBeCloseTo((s0.target[0] + s1.target[0]) * 0.5, 4);

    // State machine lifecycle: idle -> start -> glide -> dwell -> advance -> jump -> cancel
    const idle = createInitialChambersTourState();
    expect(idle.active).toBe(false);
    expect(stepChambersTour(idle, 0.05).pose).toBeNull();

    let tour = startChambersTour([0.18, 3.84, 10.85], [0.08, 1.76, 0.35], 39, 0);
    expect(tour.active).toBe(true);
    expect(tour.stopIndex).toBe(0);

    let arrived: number | null = null;
    for (let i = 0; i < 20; i += 1) {
      const res = stepChambersTour(tour, 0.1);
      tour = res.state;
      if (res.arrivedStopIndex !== null) arrived = res.arrivedStopIndex;
    }
    expect(arrived).toBe(0);
    expect(tour.segment).toBe('dwell');

    let nextTransition: number | null = null;
    for (let i = 0; i < 60; i += 1) {
      const res = stepChambersTour(tour, 0.1);
      tour = res.state;
      if (res.transitionedStopIndex !== null) {
        nextTransition = res.transitionedStopIndex;
        break;
      }
    }
    expect(nextTransition).toBe(1);
    expect(tour.stopIndex).toBe(1);
    expect(tour.completedStops).toBe(1);

    const jumped = jumpToChambersTourStop(tour, 3, s1.position, s1.target, s1.fov);
    expect(jumped.stopIndex).toBe(3);
    expect(jumped.segment).toBe('glide');

    const cancelled = cancelChambersTour(jumped);
    expect(cancelled.active).toBe(false);
    expect(stepChambersTour(cancelled, 0.1).pose).toBeNull();
  });

  it('keeps Web Audio foley strictly opt-in (0 AudioContext while muted), auto-silences on pause, and safely falls back', () => {
    const mock = createMockAudioContext();
    const factory = vi.fn(() => mock.ctx);
    const foley = new ChambersAudioFoley({ createContext: factory });

    // Muted by default -> zero AudioContext created even if cue methods are called
    expect(foley.getSnapshot().enabled).toBe(false);
    expect(foley.getSnapshot().contextCreated).toBe(false);
    foley.playSealClick();
    foley.playScalesResonance();
    foley.playGavelTap();
    foley.playPhaseCue('final_award');
    expect(factory).not.toHaveBeenCalled();

    // User clicks Sound: ON -> lazily creates single AudioContext + room tone + seal click
    expect(foley.toggle()).toBe(true);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(foley.getSnapshot().enabled).toBe(true);
    expect(foley.getSnapshot().contextCreated).toBe(true);

    const beforeCues = mock.stats().oscillatorCount;
    foley.playPhaseCue('clause_audit');
    foley.playPhaseCue('final_award');
    expect(mock.stats().oscillatorCount).toBeGreaterThan(beforeCues);

    // Auto-silence on tvt:pause-bg-webgl / document.hidden / Docs drawer open
    foley.setPaused(true);
    expect(foley.getSnapshot().paused).toBe(true);
    expect(mock.stats().suspendCalls).toBeGreaterThanOrEqual(1);
    const oscWhilePaused = mock.stats().oscillatorCount;
    foley.playScalesResonance();
    expect(mock.stats().oscillatorCount).toBe(oscWhilePaused);

    // Resumes smoothly when unpaused while enabled
    foley.setPaused(false);
    expect(mock.stats().resumeCalls).toBeGreaterThanOrEqual(1);

    // Dispose closes AudioContext and turns future operations into safe no-ops
    foley.dispose();
    expect(foley.getSnapshot().disposed).toBe(true);
    expect(mock.stats().closeCalls).toBe(1);
    expect(foley.toggle()).toBe(false);

    // Safe no-op fallback when AudioContext is absent or throws
    const fallbackNull = new ChambersAudioFoley({ createContext: () => null });
    expect(fallbackNull.toggle()).toBe(false);
    expect(fallbackNull.getSnapshot().supported).toBe(false);
    expect(() => fallbackNull.playGavelTap()).not.toThrow();

    const fallbackThrow = new ChambersAudioFoley({
      createContext: () => {
        throw new Error('AudioContext blocked');
      },
    });
    expect(fallbackThrow.toggle()).toBe(false);
    expect(fallbackThrow.getSnapshot().supported).toBe(false);
    fallbackThrow.dispose();
  });
});
