import { memo, startTransition, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  CHAMBERS_PHASES,
  createInitialChambersDirectorState,
  evaluateChambersChoreography,
  getChambersPhaseMeta,
  selectChambersPhase,
  stepChambersDirector,
  toggleChambersAutoCycle,
  type ChambersDirectorState,
  type ChambersPhaseId,
} from '../engines/chambersActivityDirector';
import { ChambersAudioFoley } from '../engines/chambersAudioFoley';
import {
  cancelChambersTour,
  CHAMBERS_TOUR_STOPS,
  createInitialChambersTourState,
  getChambersTourStop,
  jumpToChambersTourStop,
  startChambersTour,
  stepChambersTour,
  type ChambersTourState,
} from '../engines/chambersGuidedTour';
import { ClientPerfTelemetryGuard } from '../engines/clientPerfTelemetryGuard';
import {
  FIVE_VESSEL_LABELS,
  formatMillionsUsd,
  type FiveVesselId,
  type FiveVesselWaterfallResult,
} from '../engines/fiveVesselWaterfallEngine';
import { STUDIO_EVENTS, resolveMotionScale } from '../engines/studioRuntime';
import type { Locale } from '../types/legal';
import {
  loadLazyChambersPostFx,
  type GpuHardwareClass,
  type LazyChambersPostFxHandle,
} from './lazyChambersPostFx';
import {
  buildVeritasChambersScene,
  CUTAWAY_CAMERA_PRESET,
  DESK_CAMERA_PRESETS,
  resolveChambersShadowConfig,
  type ChambersLightingMode,
  type CounselDeskTabId,
} from './veritasChambersScene';

export interface TvtStageMetricsVeritas {
  mode: 'threejs';
  sceneHasEnvironment: boolean;
  totalTriangles: number;
  drawCalls: number;
  activeCustomShaders: number;
  pbrTextureCount: number;
  hasShadows: boolean;
  hasRaycast: boolean;
  renderTier: 'high-gpu' | 'balanced-swiftshader';
  fpsRolling: number;
  frameMsAvg: number;
  warmupFramesSkipped: number;
  heroLineOfSightRatio: number;
  heroLineOfSightClear: boolean;
  signboardClear: boolean;
  paused: boolean;
  disposed: boolean;
}

declare global {
  interface Window {
    __TVT_STAGE_METRICS__?: TvtStageMetricsVeritas;
  }
}

export interface VeritasChambersStage3DProps {
  locale: Locale;
  waterfall: FiveVesselWaterfallResult;
  selectedVessel: FiveVesselId;
  onSelectVessel: (id: FiveVesselId) => void;
  lightingMode: ChambersLightingMode;
  onToggleLighting: () => void;
  cutawayActive: boolean;
  onToggleCutaway: () => void;
  activeDeskTab: CounselDeskTabId;
  conflictAlert: boolean;
  onTriggerDeepWorkbench: () => void;
  onTelemetryUpdate?: (snapshot: {
    fps: number;
    ms: number;
    tier: string;
    draws: number;
    tris: number;
    losClear: boolean;
  }) => void;
}

const SOFTWARE_RENDERER_RE =
  /swiftshader|llvmpipe|softpipe|mesa\s+offscreen|microsoft\s+basic\s+render|virtualbox|vmware|swrast/i;
const INTEGRATED_GPU_RE =
  /intel|iris|uhd|vega|radeon\s+graphics|apple\s+m/i;

let cachedGpuClass: GpuHardwareClass | null = null;

function classifyGpuContext(
  gl: WebGLRenderingContext | WebGL2RenderingContext | null,
): GpuHardwareClass {
  if (!gl) return 'software';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    );
    const vendorStr = String(
      ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
    );
    if (SOFTWARE_RENDERER_RE.test(rendererStr) || SOFTWARE_RENDERER_RE.test(vendorStr)) {
      return 'software';
    }
    if (INTEGRATED_GPU_RE.test(rendererStr) || INTEGRATED_GPU_RE.test(vendorStr)) {
      return 'integrated';
    }
    return 'discrete';
  } catch {
    return 'discrete';
  }
}

function probeGpuClassBeforeInit(): GpuHardwareClass {
  if (cachedGpuClass) return cachedGpuClass;
  if (typeof document === 'undefined') return 'software';
  try {
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 1;
    probeCanvas.height = 1;
    const gl =
      (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ??
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    cachedGpuClass = classifyGpuContext(gl);
    return cachedGpuClass;
  } catch {
    cachedGpuClass = 'discrete';
    return cachedGpuClass;
  }
}

const PBR_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'bumpMap',
  'emissiveMap',
  'aoMap',
] as const;

function countSceneGraphAssets(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
): {
  totalTriangles: number;
  drawCalls: number;
  activeCustomShaders: number;
  pbrTextureCount: number;
  hasShadows: boolean;
} {
  const shaders = new Set<string>();
  const textures = new Set<string>();
  let walkedTris = 0;
  let shadowCasterFound = false;

  if (scene.environment instanceof THREE.Texture) {
    textures.add(scene.environment.uuid);
  }

  scene.traverse((obj) => {
    if (!obj.visible) return;
    if (obj instanceof THREE.Light && obj.castShadow) {
      shadowCasterFound = true;
    }
    if (obj instanceof THREE.Mesh) {
      if (obj.castShadow || obj.receiveShadow) shadowCasterFound = true;
      const idx = obj.geometry.getIndex();
      const pos = obj.geometry.getAttribute('position');
      const tris = idx ? Math.floor(idx.count / 3) : pos ? Math.floor(pos.count / 3) : 0;
      walkedTris += obj instanceof THREE.InstancedMesh ? tris * obj.count : tris;

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if (m instanceof THREE.ShaderMaterial || Boolean(m.userData?.tvtCustomShader)) {
          shaders.add(
            typeof m.userData?.tvtCustomShader === 'string' ? m.userData.tvtCustomShader : m.uuid,
          );
        }
        const rec = m as unknown as Record<string, unknown>;
        for (const slot of PBR_SLOTS) {
          const tex = rec[slot];
          if (tex instanceof THREE.Texture) {
            textures.add(tex.uuid);
          }
        }
      }
    }
  });

  const infoTris = renderer.info.render.triangles;
  const infoCalls = renderer.info.render.calls;
  return {
    totalTriangles: infoTris > 0 ? infoTris : walkedTris,
    drawCalls: infoCalls,
    activeCustomShaders: shaders.size,
    pbrTextureCount: textures.size,
    hasShadows: renderer.shadowMap.enabled && shadowCasterFound,
  };
}

function VeritasChambersStage3DInner({
  locale,
  waterfall,
  selectedVessel,
  onSelectVessel,
  lightingMode,
  onToggleLighting,
  cutawayActive,
  onToggleCutaway,
  activeDeskTab,
  conflictAlert,
  onTriggerDeepWorkbench,
  onTelemetryUpdate,
}: VeritasChambersStage3DProps) {
  const [simPaused, setSimPaused] = useState(false);
  const [zoomScale, setZoomScale] = useState(1.0);
  const [activePhase, setActivePhase] = useState<ChambersPhaseId>('brief_review');
  const [autoCycle, setAutoCycle] = useState<boolean>(true);
  const [tourActive, setTourActive] = useState<boolean>(false);
  const [tourStopIndex, setTourStopIndex] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const fpsPillRef = useRef<HTMLSpanElement | null>(null);
  const calloutOverlayRef = useRef<HTMLDivElement | null>(null);

  const zoomScaleRef = useRef(1.0);
  const simPausedRef = useRef(false);
  const orbitRef = useRef({ yaw: 0, pitch: 0 });
  const directorRef = useRef<ChambersDirectorState>(
    createInitialChambersDirectorState('brief_review', true),
  );
  const tourRef = useRef<ChambersTourState>(createInitialChambersTourState());
  const cameraPoseRef = useRef<{
    position: [number, number, number];
    target: [number, number, number];
    fov: number;
  }>({
    position: [0.18, 3.84, 10.85],
    target: [0.08, 1.76, 0.35],
    fov: 39,
  });
  const audioFoleyRef = useRef<ChambersAudioFoley | null>(null);
  if (!audioFoleyRef.current) {
    audioFoleyRef.current = new ChambersAudioFoley();
  }
  const propsRef = useRef({
    waterfall,
    selectedVessel,
    lightingMode,
    cutawayActive,
    activeDeskTab,
    conflictAlert,
    onSelectVessel,
    onTelemetryUpdate,
  });

  useEffect(() => {
    propsRef.current = {
      waterfall,
      selectedVessel,
      lightingMode,
      cutawayActive,
      activeDeskTab,
      conflictAlert,
      onSelectVessel,
      onTelemetryUpdate,
    };
  }, [
    waterfall,
    selectedVessel,
    lightingMode,
    cutawayActive,
    activeDeskTab,
    conflictAlert,
    onSelectVessel,
    onTelemetryUpdate,
  ]);

  useEffect(() => {
    zoomScaleRef.current = zoomScale;
  }, [zoomScale]);

  const guardRef = useRef<ClientPerfTelemetryGuard | null>(null);
  const syncTriggerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    simPausedRef.current = simPaused;
    guardRef.current?.setPaused(simPaused);
    audioFoleyRef.current?.setPaused(simPaused || document.hidden);
  }, [simPaused]);

  // Trigger dirty-checked scene sync whenever domain/lighting/cutaway props change
  useEffect(() => {
    syncTriggerRef.current?.();
  }, [waterfall, selectedVessel, lightingMode, cutawayActive, conflictAlert]);

  useEffect(() => {
    const container = canvasHostRef.current;
    if (!container) return;

    const preGpuClass = probeGpuClassBeforeInit();
    let renderer: THREE.WebGLRenderer;
    try {
      // Rule 10: ALWAYS preserveDrawingBuffer: false (eliminates SwiftShader compositor stalls!)
      renderer = new THREE.WebGLRenderer({
        antialias: preGpuClass !== 'software',
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
    } catch {
      return;
    }

    const gl = renderer.getContext();
    const gpuClass = classifyGpuContext(gl);
    cachedGpuClass = gpuClass;
    const isSwiftShader = gpuClass === 'software';
    const shadowCfg = resolveChambersShadowConfig(isSwiftShader);
    const maxDpr =
      gpuClass === 'software' ? 0.85 : gpuClass === 'integrated' ? 1.25 : 1.5;
    const tierName: 'high-gpu' | 'balanced-swiftshader' = isSwiftShader
      ? 'balanced-swiftshader'
      : 'high-gpu';
    const tierShort = isSwiftShader ? 'SW' : 'GPU';

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = shadowCfg.shadowType;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.replaceChildren();
    container.appendChild(canvas);

    const telemetryGuard = new ClientPerfTelemetryGuard({
      skipFirstN: 5,
      windowSize: 16,
      domUpdateStride: 4,
      tierLabel: tierShort,
    });
    telemetryGuard.bindElement(fpsPillRef.current);
    guardRef.current = telemetryGuard;

    const camera = new THREE.PerspectiveCamera(39, 16 / 10, 0.1, 65);
    camera.position.set(0.18, 3.84, 10.85);

    const chambers = buildVeritasChambersScene(renderer, isSwiftShader);
    let postFx: LazyChambersPostFxHandle | null = null;

    // Cached bounding rect + dirty-guarded resize + hardware adaptive DPR step-down
    let lastW = 0;
    let lastH = 0;
    let currentDpr = 0;
    let dprCeiling = maxDpr;
    let slowGpuFrames = 0;
    let shadowSkipFrames = 0;
    let steadyReady = false;
    let cachedRect = { left: 0, top: 0, width: 0, height: 0 };

    const refreshCachedRect = () => {
      const r = canvas.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        cachedRect = { left: r.left, top: r.top, width: r.width, height: r.height };
      }
    };

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width || container.clientWidth || 880));
      const h = Math.max(240, Math.floor(rect.height || container.clientHeight || 600));
      const rawDpr = window.devicePixelRatio || 1;
      const targetDpr = Math.min(rawDpr, dprCeiling);
      cachedRect = { left: rect.left, top: rect.top, width: w, height: h };
      if (w === lastW && h === lastH && Math.abs(targetDpr - currentDpr) < 1e-3) return;
      lastW = w;
      lastH = h;
      currentDpr = targetDpr;

      renderer.setPixelRatio(currentDpr);
      renderer.setSize(w, h, false);
      postFx?.setSize(w, h, currentDpr);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov = aspect < 1.15 ? 49 : 39;
      camera.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate = true;
      if (steadyReady) {
        shadowSkipFrames = Math.max(shadowSkipFrames, 2);
      }
    };
    handleResize();

    const syncSceneNow = () => {
      const p = propsRef.current;
      const litChanged = chambers.applyLighting(p.lightingMode, renderer);
      postFx?.setEveningMode(p.lightingMode === 'evening');
      chambers.syncDomainState(
        p.waterfall,
        p.selectedVessel,
        p.cutawayActive,
        p.conflictAlert,
      );
      if (litChanged) {
        renderer.shadowMap.needsUpdate = true;
        if (steadyReady) {
          shadowSkipFrames = Math.max(shadowSkipFrames, 2);
        }
      }
    };
    syncTriggerRef.current = syncSceneNow;
    syncSceneNow();

    // Prewarm all custom GLSL shaders upfront so mode/cutaway clicks never stall on shader JIT
    try {
      renderer.compile(chambers.scene, camera);
    } catch {
      // Ignore headless shader prewarm warnings
    }

    // Lazy discrete-GPU-only bloom composer (bypassed completely on SwiftShader & integrated GPUs)
    let disposed = false;
    void loadLazyChambersPostFx(
      gpuClass,
      renderer,
      chambers.scene,
      camera,
      lastW,
      lastH,
      currentDpr,
    ).then((handle) => {
      if (!handle) return;
      if (disposed) {
        handle.dispose();
        return;
      }
      postFx = handle;
      postFx.setEveningMode(propsRef.current.lightingMode === 'evening');
    });

    const cancelActiveTourFromManualInput = () => {
      if (!tourRef.current.active) return;
      tourRef.current = cancelChambersTour(tourRef.current);
      startTransition(() => setTourActive(false));
    };

    // Pointer Orbit + Throttled Hover (>=50ms) + Click Raycasting on the 5 Waterfall Vessels
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let prevX = 0;
    let prevY = 0;
    let lastHoverMs = 0;
    let lastHoverKey: FiveVesselId | null = null;

    const pickVesselAtClient = (clientX: number, clientY: number): FiveVesselId | null => {
      if (cachedRect.width <= 0 || cachedRect.height <= 0) {
        refreshCachedRect();
      }
      if (cachedRect.width <= 0 || cachedRect.height <= 0) return null;
      pointerNdc.x = ((clientX - cachedRect.left) / cachedRect.width) * 2 - 1;
      pointerNdc.y = -((clientY - cachedRect.top) / cachedRect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(
        chambers.pickableVesselMeshes as THREE.Object3D[],
        false,
      );
      if (hits.length > 0) {
        return (hits[0].object.userData?.vesselId as FiveVesselId | undefined) ?? null;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      prevX = e.clientX;
      prevY = e.clientY;
      canvas.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        prevX = e.clientX;
        prevY = e.clientY;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 4) {
          cancelActiveTourFromManualInput();
        }
        orbitRef.current.yaw = Math.max(-0.78, Math.min(0.78, orbitRef.current.yaw + dx * 0.0055));
        orbitRef.current.pitch = Math.max(-0.28, Math.min(0.32, orbitRef.current.pitch + dy * 0.004));
        return;
      }
      const now = performance.now();
      if (now - lastHoverMs < 50) return;
      lastHoverMs = now;
      if (
        e.clientX < cachedRect.left ||
        e.clientX > cachedRect.left + cachedRect.width ||
        e.clientY < cachedRect.top ||
        e.clientY > cachedRect.top + cachedRect.height
      ) {
        return;
      }
      const nextVessel = pickVesselAtClient(e.clientX, e.clientY);
      if (lastHoverKey !== nextVessel) {
        lastHoverKey = nextVessel;
        canvas.style.cursor = nextVessel ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      canvas.style.cursor = lastHoverKey ? 'pointer' : 'grab';
      const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
      if (dist < 6) {
        const vid = pickVesselAtClient(e.clientX, e.clientY);
        if (vid) {
          propsRef.current.onSelectVessel(vid);
          audioFoleyRef.current?.playSealClick();
        }
      }
    };

    // Rule 12: NEVER preventDefault on bare wheel! Only zoom when Ctrl/Meta/Alt is held.
    let scrollingUntilMs = 0;
    const onPassiveScrollOrWheel = () => {
      scrollingUntilMs = performance.now() + 220;
      refreshCachedRect();
    };

    const onCanvasWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey || e.altKey)) {
        scrollingUntilMs = performance.now() + 220;
        return;
      }
      e.preventDefault();
      cancelActiveTourFromManualInput();
      const step = e.deltaY > 0 ? 1.08 : 0.92;
      setZoomScale((prev) => Math.min(1.42, Math.max(0.72, Number((prev * step).toFixed(3)))));
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    canvas.addEventListener('wheel', onCanvasWheel, { passive: false });
    window.addEventListener('scroll', onPassiveScrollOrWheel, { passive: true });
    window.addEventListener('wheel', onPassiveScrollOrWheel, { passive: true });

    // Reduced motion + visibilitychange + IntersectionObserver({ threshold: 0.05 }) + modal pause
    const motionMql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let reducedMotion = motionMql ? motionMql.matches : false;
    const onMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotion = ev.matches;
    };
    motionMql?.addEventListener?.('change', onMotionChange);

    let docHidden = document.hidden;
    let inView = true;
    let externalPaused = false;

    const syncAudioPause = () => {
      audioFoleyRef.current?.setPaused(docHidden || externalPaused || simPausedRef.current);
    };
    syncAudioPause();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => handleResize()) : null;
    resizeObserver?.observe(container);

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const first = entries[0];
              if (!first) return;
              inView = first.isIntersecting;
              if (inView && !docHidden && !externalPaused) scheduleNextTick();
            },
            { threshold: 0.05 },
          )
        : null;
    intersectionObserver?.observe(container);

    const onVisibilityChange = () => {
      docHidden = document.hidden;
      syncAudioPause();
      if (!docHidden && inView && !externalPaused) scheduleNextTick();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onExternalWebglPause = (ev: Event) => {
      const nextPaused = Boolean((ev as CustomEvent<{ paused?: boolean }>).detail?.paused);
      if (externalPaused === nextPaused) return;
      externalPaused = nextPaused;
      telemetryGuard.setPaused(externalPaused || simPausedRef.current);
      syncAudioPause();
      if (externalPaused) {
        if (rafHandle !== null) {
          window.cancelAnimationFrame(rafHandle);
          rafHandle = null;
        }
        if (timerHandle !== null) {
          window.clearTimeout(timerHandle);
          timerHandle = null;
        }
        publishMetricsNow(true);
      } else {
        prevTickMs = performance.now();
        scheduleNextTick();
      }
    };
    window.addEventListener('tvt:pause-bg-webgl', onExternalWebglPause);

    // Studio global hotkeys (Space toggle pause, R reset camera)
    const onToggleSimEvent = () => setSimPaused((p) => !p);
    const onResetCamEvent = () => {
      cancelActiveTourFromManualInput();
      orbitRef.current = { yaw: 0, pitch: 0 };
      setZoomScale(1.0);
    };
    window.addEventListener(STUDIO_EVENTS.toggleSim, onToggleSimEvent);
    window.addEventListener(STUDIO_EVENTS.resetCamera, onResetCamEvent);

    // Non-blocking WebGL2 fenceSync + strictly paced 130ms SwiftShader scheduler
    const gl2 =
      typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext
        ? gl
        : null;
    let pendingSync: WebGLSync | null = null;
    let deferredFenceFrames = 0;
    let rafHandle: number | null = null;
    let timerHandle: number | null = null;
    let bootFrames = 0;
    let publishedFrameSeq = 0;
    let prevTickMs = performance.now();
    let lastRenderDoneMs = 0;
    let lastLosEvalMs = 0;
    let lastLosCamSig = '';
    let elapsedSec = 0;

    const camLookTarget = new THREE.Vector3(0.08, 1.95, -0.05);
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();
    const projScratch = new THREE.Vector3();
    let cachedLos = { ratio: 1, clear: true, signboardClear: true };
    let cachedSceneCounts: ReturnType<typeof countSceneGraphAssets> | null = null;

    const publishMetricsNow = (forceWhenPaused = false) => {
      const snap = telemetryGuard.getSnapshot();
      if (snap.sampleCount < 1 && !disposed && !forceWhenPaused) return;

      steadyReady = true;
      if (!cachedSceneCounts || publishedFrameSeq % 8 === 0) {
        cachedSceneCounts = countSceneGraphAssets(chambers.scene, renderer);
      }
      const counts = cachedSceneCounts;
      const nowEval = performance.now();
      const camSig = `${propsRef.current.activeDeskTab}:${propsRef.current.cutawayActive ? 1 : 0}:${orbitRef.current.yaw.toFixed(2)}:${orbitRef.current.pitch.toFixed(2)}`;
      if (publishedFrameSeq === 0 || (camSig !== lastLosCamSig && nowEval - lastLosEvalMs > 1500)) {
        cachedLos = chambers.evaluateHeroLineOfSight(camera, raycaster);
        lastLosCamSig = camSig;
        lastLosEvalMs = nowEval;
      }
      publishedFrameSeq += 1;

      const payload: TvtStageMetricsVeritas = {
        mode: 'threejs',
        sceneHasEnvironment: chambers.scene.environment !== null,
        totalTriangles: counts.totalTriangles,
        drawCalls: counts.drawCalls,
        activeCustomShaders: counts.activeCustomShaders,
        pbrTextureCount: counts.pbrTextureCount,
        hasShadows: counts.hasShadows,
        hasRaycast: true,
        renderTier: tierName,
        fpsRolling: snap.displayedFps,
        frameMsAvg: snap.displayedMs,
        warmupFramesSkipped: snap.warmupFramesSkipped,
        heroLineOfSightRatio: cachedLos.ratio,
        heroLineOfSightClear: cachedLos.clear,
        signboardClear: cachedLos.signboardClear,
        paused: externalPaused || snap.paused,
        disposed,
      };
      window.__TVT_STAGE_METRICS__ = payload;

      if (publishedFrameSeq === 1 || publishedFrameSeq % 24 === 0) {
        propsRef.current.onTelemetryUpdate?.({
          fps: snap.displayedFps,
          ms: snap.displayedMs,
          tier: tierShort,
          draws: counts.drawCalls,
          tris: counts.totalTriangles,
          losClear: cachedLos.clear,
        });
      }
    };

    const scheduleNextTick = (overrideDelayMs?: number) => {
      if (disposed || docHidden || !inView || externalPaused) return;
      if (rafHandle !== null || timerHandle !== null) return;

      if (overrideDelayMs !== undefined && overrideDelayMs > 0) {
        timerHandle = window.setTimeout(() => {
          timerHandle = null;
          if (!disposed && !docHidden && inView && !externalPaused) {
            rafHandle = window.requestAnimationFrame(runFrame);
          }
        }, overrideDelayMs);
        return;
      }

      if (isSwiftShader && steadyReady) {
        const sinceLast = performance.now() - lastRenderDoneMs;
        const paceMs = Math.max(24, 130 - Math.max(0, Math.round(sinceLast)));
        timerHandle = window.setTimeout(() => {
          timerHandle = null;
          if (!disposed && !docHidden && inView && !externalPaused) {
            rafHandle = window.requestAnimationFrame(runFrame);
          }
        }, paceMs);
      } else {
        rafHandle = window.requestAnimationFrame(runFrame);
      }
    };

    const runFrame = (nowMs: number) => {
      rafHandle = null;
      if (disposed || docHidden || !inView || externalPaused) return;

      // Scroll-burst 220ms GPU yield so wheel/touch scrolling stays 60fps
      if (steadyReady && nowMs < scrollingUntilMs) {
        prevTickMs = nowMs;
        scheduleNextTick(Math.max(28, Math.ceil(scrollingUntilMs - nowMs)));
        return;
      }

      // Non-blocking WebGL2 fenceSync check (defer up to 2 rAFs if GPU command buffer busy)
      if (gl2 && pendingSync) {
        const waitRes = gl2.clientWaitSync(pendingSync, gl2.SYNC_FLUSH_COMMANDS_BIT, 0);
        if (bootFrames >= 2 && waitRes === gl2.TIMEOUT_EXPIRED && deferredFenceFrames < 2) {
          deferredFenceFrames += 1;
          scheduleNextTick(isSwiftShader ? 20 : undefined);
          return;
        }
        gl2.deleteSync(pendingSync);
        pendingSync = null;
        deferredFenceFrames = 0;
      }

      const rawDtMs = nowMs - prevTickMs;
      const rawDtSec = rawDtMs * 0.001;
      prevTickMs = nowMs;

      // Smooth hardware GPU adaptive DPR step-down (never traps hardware GPU in a timer!)
      if (!isSwiftShader && steadyReady && !simPausedRef.current && rawDtMs < 250) {
        if (rawDtMs > 24 && currentDpr > 0.85) {
          slowGpuFrames += 1;
          if (slowGpuFrames >= 6) {
            slowGpuFrames = 0;
            const nextDpr = currentDpr > 1.25 ? 1.25 : currentDpr > 1.0 ? 1.0 : 0.85;
            dprCeiling = nextDpr;
            currentDpr = nextDpr;
            renderer.setPixelRatio(currentDpr);
            renderer.setSize(lastW, lastH, false);
            postFx?.setSize(lastW, lastH, currentDpr);
            shadowSkipFrames = Math.max(shadowSkipFrames, 2);
          }
        } else {
          slowGpuFrames = 0;
        }
      }

      const dt = Math.min(Math.max(Number.isFinite(rawDtSec) ? rawDtSec : 0.016, 0), 0.05);
      const motionScale = resolveMotionScale(reducedMotion, simPausedRef.current);
      const effectiveDt = dt * motionScale;
      elapsedSec += effectiveDt;

      // Advance Living Chambers Activity Director cleanly (React state synced ONLY on phase switch)
      if (effectiveDt > 0) {
        const prevPhase = directorRef.current.phase;
        const nextDirector = stepChambersDirector(directorRef.current, effectiveDt);
        directorRef.current = nextDirector;
        if (nextDirector.phase !== prevPhase) {
          audioFoleyRef.current?.playPhaseCue(nextDirector.phase);
          startTransition(() => setActivePhase(nextDirector.phase));
        }
      }

      const p = propsRef.current;
      const aspectRatio = lastW / Math.max(lastH, 1);
      const isNarrowViewport = aspectRatio < 1.15;

      if (tourRef.current.active) {
        const tourDt = simPausedRef.current
          ? 0
          : Math.min(Math.max(Number.isFinite(rawDtSec) ? rawDtSec : 0.016, 0), 0.15);
        const step = stepChambersTour(tourRef.current, tourDt);
        tourRef.current = step.state;
        if (step.arrivedStopIndex !== null) {
          audioFoleyRef.current?.playSealClick();
        }
        if (step.transitionedStopIndex !== null) {
          const nextStop = getChambersTourStop(step.transitionedStopIndex);
          directorRef.current = selectChambersPhase(
            directorRef.current,
            nextStop.linkedPhase,
            true,
          );
          audioFoleyRef.current?.playPhaseCue(nextStop.linkedPhase);
          startTransition(() => {
            setTourStopIndex(nextStop.index);
            setActivePhase(nextStop.linkedPhase);
            setAutoCycle(false);
          });
        }
        if (step.pose) {
          desiredPos.set(step.pose.position[0], step.pose.position[1], step.pose.position[2]);
          desiredLook.set(step.pose.target[0], step.pose.target[1], step.pose.target[2]);
          if (isNarrowViewport) {
            desiredPos.sub(desiredLook).multiplyScalar(1.18).add(desiredLook);
          }
          camera.position.copy(desiredPos);
          camLookTarget.copy(desiredLook);
          const targetFov = isNarrowViewport ? step.pose.fov + 8 : step.pose.fov;
          if (Math.abs(camera.fov - targetFov) > 0.05) {
            camera.fov = targetFov;
            camera.updateProjectionMatrix();
          }
          camera.lookAt(camLookTarget);
        }
      } else {
        const preset = p.cutawayActive
          ? CUTAWAY_CAMERA_PRESET
          : DESK_CAMERA_PRESETS[p.activeDeskTab] ?? DESK_CAMERA_PRESETS.waterfall;

        const baseVec = desiredPos.set(
          preset.position[0],
          preset.position[1] + orbitRef.current.pitch * 2.2,
          preset.position[2],
        );
        desiredLook.set(preset.target[0], preset.target[1], preset.target[2]);

        // Apply yaw rotation + modifier-gated zoom scale (+ mobile aspect pullback for all 5 vessels)
        const mobilePullback = isNarrowViewport ? 1.24 : 1.0;
        baseVec.sub(desiredLook).multiplyScalar(zoomScaleRef.current * mobilePullback);
        const cosY = Math.cos(orbitRef.current.yaw);
        const sinY = Math.sin(orbitRef.current.yaw);
        const rx = baseVec.x * cosY + baseVec.z * sinY;
        const rz = -baseVec.x * sinY + baseVec.z * cosY;
        baseVec.set(rx + desiredLook.x, baseVec.y + desiredLook.y, rz + desiredLook.z);

        const camAlpha = bootFrames === 0 ? 1.0 : 1 - Math.exp(-6.0 * Math.max(dt, 0.016));
        camera.position.lerp(baseVec, camAlpha);
        camLookTarget.lerp(desiredLook, camAlpha);
        const targetFov = isNarrowViewport ? 49 : preset.fov;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov += (targetFov - camera.fov) * camAlpha;
          camera.updateProjectionMatrix();
        }
        camera.lookAt(camLookTarget);
      }

      // Mutate pre-allocated camera snapshot for smooth Guided Tour starts (zero allocations!)
      const poseSnap = cameraPoseRef.current;
      poseSnap.position[0] = camera.position.x;
      poseSnap.position[1] = camera.position.y;
      poseSnap.position[2] = camera.position.z;
      poseSnap.target[0] = camLookTarget.x;
      poseSnap.target[1] = camLookTarget.y;
      poseSnap.target[2] = camLookTarget.z;
      poseSnap.fov = camera.fov;

      chambers.stepAnimation(
        Math.max(dt, 0.016),
        elapsedSec,
        directorRef.current.phase,
        directorRef.current.phaseElapsedSec,
      );

      // Trigger synchronized mahogany gavel tap foley on gavel impact rising edge (only when sound ON)
      if (
        directorRef.current.phase === 'final_award' &&
        audioFoleyRef.current?.isEnabled()
      ) {
        const curImpact = evaluateChambersChoreography(
          'final_award',
          directorRef.current.phaseElapsedSec,
          elapsedSec,
        ).partnerGavelImpact;
        if (curImpact > 0.62 && prevGavelImpact <= 0.62) {
          audioFoleyRef.current.playGavelTap();
        }
        prevGavelImpact = curImpact;
      } else {
        prevGavelImpact = 0;
      }

      // Update projected 3D vessel callout card position via direct DOM transform (Rule 9: zero rAF setState!)
      const calloutEl = calloutOverlayRef.current;
      if (calloutEl && lastW > 320 && lastH > 240 && !tourRef.current.active) {
        const anchor = chambers.vesselAnchors[p.selectedVessel];
        projScratch.set(anchor[0], anchor[1], anchor[2]).project(camera);
        const sx = (projScratch.x * 0.5 + 0.5) * lastW;
        const sy = (-projScratch.y * 0.5 + 0.5) * lastH;
        const clampedX = Math.min(Math.max(12, sx - 96), Math.max(12, lastW - 210));
        const clampedY = Math.min(Math.max(36, sy - 96), Math.max(36, lastH - 96));
        calloutEl.style.transform = `translate3d(${Math.round(clampedX)}px, ${Math.round(clampedY)}px, 0)`;
      }

      const recordSample = shadowSkipFrames === 0 && !simPausedRef.current;
      if (shadowSkipFrames > 0) shadowSkipFrames -= 1;

      if (recordSample) {
        telemetryGuard.beginFrame(performance.now());
      }
      if (postFx) {
        postFx.render();
      } else {
        renderer.render(chambers.scene, camera);
      }
      lastRenderDoneMs = performance.now();
      if (recordSample) {
        telemetryGuard.endFrame(lastRenderDoneMs);
      }

      if (gl2 && !pendingSync && bootFrames >= 2) {
        pendingSync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
      }

      bootFrames += 1;
      if (telemetryGuard.getSnapshot().sampleCount >= 1) {
        if (publishedFrameSeq < 3 || bootFrames % 6 === 0) {
          publishMetricsNow();
        }
      }

      scheduleNextTick();
    };

    let prevGavelImpact = 0;
    scheduleNextTick();

    return () => {
      disposed = true;
      syncTriggerRef.current = null;
      if (rafHandle !== null) window.cancelAnimationFrame(rafHandle);
      if (timerHandle !== null) window.clearTimeout(timerHandle);
      if (gl2 && pendingSync) {
        gl2.deleteSync(pendingSync);
        pendingSync = null;
      }

      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('wheel', onCanvasWheel);
      window.removeEventListener('scroll', onPassiveScrollOrWheel);
      window.removeEventListener('wheel', onPassiveScrollOrWheel);
      motionMql?.removeEventListener?.('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('tvt:pause-bg-webgl', onExternalWebglPause);
      window.removeEventListener(STUDIO_EVENTS.toggleSim, onToggleSimEvent);
      window.removeEventListener(STUDIO_EVENTS.resetCamera, onResetCamEvent);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();

      audioFoleyRef.current?.dispose();
      audioFoleyRef.current = null;
      postFx?.dispose();
      postFx = null;
      telemetryGuard.dispose();
      chambers.dispose();
      renderer.dispose();
      container.replaceChildren();

      if (window.__TVT_STAGE_METRICS__) {
        window.__TVT_STAGE_METRICS__ = {
          ...window.__TVT_STAGE_METRICS__,
          disposed: true,
        };
      }
    };
  }, []);

  const activeTranche =
    waterfall.vessels.find((v) => v.id === selectedVessel) ?? waterfall.vessels[0];

  const deskLabelMap: Record<CounselDeskTabId, { en: string; vi: string }> = {
    waterfall: { en: 'M&A WATERFALL', vi: 'THÁC VỐN M&A' },
    redline: { en: 'REDLINE LCS', vi: 'ĐỐI CHIẾU LCS' },
    pdpd: { en: 'VN DECREE 13', vi: 'NGHỊ ĐỊNH 13' },
    conflict: { en: 'CONFLICT 409', vi: 'XUNG ĐỘT 409' },
  };

  const lightingText =
    lightingMode === 'evening'
      ? locale === 'vi'
        ? 'PHÒNG TỐI'
        : 'EVENING SALON'
      : locale === 'vi'
      ? 'ÁNH SÁNG NGÀY'
      : 'DAYLIGHT CHAMBERS';

  const cutText = cutawayActive
    ? locale === 'vi'
      ? 'MẶT CẮT MỞ'
      : 'SECTION CUTAWAY'
    : locale === 'vi'
    ? 'TOÀN KHỐI'
    : 'FULL MONUMENT';

  const activePhaseMeta = getChambersPhaseMeta(activePhase);
  const activeTourStop = getChambersTourStop(tourStopIndex);

  const handleSelectPhase = (phaseId: ChambersPhaseId) => {
    directorRef.current = selectChambersPhase(directorRef.current, phaseId, true);
    audioFoleyRef.current?.playPhaseCue(phaseId);
    startTransition(() => {
      setActivePhase(phaseId);
      setAutoCycle(false);
    });
  };

  const handleToggleAutoCycle = () => {
    const next = toggleChambersAutoCycle(directorRef.current);
    directorRef.current = next;
    startTransition(() => setAutoCycle(next.autoCycle));
  };

  const handleToggleTour = () => {
    if (tourRef.current.active) {
      tourRef.current = cancelChambersTour(tourRef.current);
      startTransition(() => setTourActive(false));
      return;
    }
    const snap = cameraPoseRef.current;
    orbitRef.current = { yaw: 0, pitch: 0 };
    zoomScaleRef.current = 1.0;
    const firstStop = getChambersTourStop(0);
    tourRef.current = startChambersTour(snap.position, snap.target, snap.fov, 0);
    directorRef.current = selectChambersPhase(directorRef.current, firstStop.linkedPhase, true);
    audioFoleyRef.current?.playSealClick();
    startTransition(() => {
      setZoomScale(1.0);
      setTourStopIndex(0);
      setTourActive(true);
      setActivePhase(firstStop.linkedPhase);
      setAutoCycle(false);
    });
  };

  const handleJumpTourStop = (idx: number) => {
    const snap = cameraPoseRef.current;
    const targetStop = getChambersTourStop(idx);
    orbitRef.current = { yaw: 0, pitch: 0 };
    zoomScaleRef.current = 1.0;
    tourRef.current = jumpToChambersTourStop(
      tourRef.current,
      targetStop.index,
      snap.position,
      snap.target,
      snap.fov,
    );
    directorRef.current = selectChambersPhase(directorRef.current, targetStop.linkedPhase, true);
    audioFoleyRef.current?.playPhaseCue(targetStop.linkedPhase);
    startTransition(() => {
      setZoomScale(1.0);
      setTourStopIndex(targetStop.index);
      setTourActive(true);
      setActivePhase(targetStop.linkedPhase);
      setAutoCycle(false);
    });
  };

  const handleToggleSound = () => {
    const foley = audioFoleyRef.current;
    if (!foley) return;
    const nextOn = foley.toggle();
    setSoundEnabled(nextOn);
  };

  const isEvening = lightingMode === 'evening';
  const hudPillSurface = isEvening
    ? 'border-[#c89b3c]/45 bg-[#0e1524]/92 text-[#f8f5ee]'
    : 'border-[#9a7238]/40 bg-[#f8f5ee]/94 text-[#141a24]';

  return (
    <div className="flex flex-col">
      {/* Top Architectural Status & Wave 13 Telemetry Strip (docked above canvas -> 0% signboard occlusion!) */}
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div
          data-hud-pill="chambers-status"
          className={`pointer-events-none flex min-w-0 items-center gap-1.5 rounded border px-2 py-1 font-mono-legal text-[10px] font-semibold tracking-[0.06em] sm:gap-2 sm:px-2.5 sm:tracking-[0.08em] ${hudPillSurface}`}
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              conflictAlert || waterfall.conflict_or_double_dip_alert
                ? 'bg-[#dc2626]'
                : 'bg-[#16a34a]'
            }`}
          />
          <span className="truncate">
            {lightingText} · {deskLabelMap[activeDeskTab][locale]} · {cutText}
          </span>
        </div>

        <div
          className={`pointer-events-none shrink-0 rounded border px-2 py-1 font-mono-legal text-[10px] font-semibold tracking-[0.06em] sm:px-2.5 ${hudPillSurface}`}
        >
          <span ref={fpsPillRef} data-testid="stage-fps-pill">
            WARMUP | SW
          </span>
        </div>
      </div>

      {/* Main 3D WebGL2 Hero Stage Wrapper (>=62% desktop width, >=600px desktop height, crisp opaque surfaces) */}
      <div className="relative h-[360px] w-full overflow-hidden rounded-lg border border-[#9a7238]/35 bg-[#f4efe6] sm:h-[596px] lg:h-[602px]">
        <div ref={canvasHostRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

        {/* Dynamic 3D Projected Vessel Callout Card (hidden during Guided Tour for unobstructed close-up framing!) */}
        <div
          ref={calloutOverlayRef}
          className={`pointer-events-none absolute left-0 top-0 z-10 w-[202px] rounded border px-2.5 py-1.5 shadow-sm ${
            tourActive ? 'hidden' : 'hidden sm:block'
          } ${hudPillSurface}`}
          style={{ transform: 'translate3d(24px, 72px, 0)' }}
        >
          <div className="font-mono-legal text-[9px] font-bold uppercase tracking-[0.08em] text-[#9a7238]">
            {FIVE_VESSEL_LABELS[activeTranche.id][locale === 'vi' ? 'vi' : 'en']}
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-2 font-mono-legal text-xs font-bold">
            <span>{formatMillionsUsd(activeTranche.payout_usd)}</span>
            <span className="text-[10px] font-semibold text-[#1e3a5f] dark:text-[#93c5fd]">
              {activeTranche.share_of_exit_pct.toFixed(1)}%
            </span>
          </div>
          <div className="mt-0.5 font-mono-legal text-[9px] opacity-80">
            {activeTranche.liquidation_multiple > 0
              ? `${activeTranche.liquidation_multiple.toFixed(1)}x · ${activeTranche.status}`
              : `${activeTranche.ownership_pct.toFixed(0)}% Common · ${activeTranche.status}`}
          </div>
        </div>

        {/* Desktop Bottom-Left Interactive 3D Controls Bar (Auto-Discovery Ready: Evening Salon / Section Cutaway / Deep Workbench) */}
        <div className="absolute bottom-3 left-3 z-10 hidden flex-wrap items-center gap-1.5 sm:flex">
          <button
            type="button"
            data-testid="toggle-lighting-btn"
            onClick={onToggleLighting}
            aria-label={lightingMode === 'daylight' ? 'Evening Salon Lighting' : 'Daylight Chambers Lighting'}
            className={`rounded border px-2.5 py-1 font-mono-legal text-[10px] font-semibold transition-colors cursor-pointer ${
              isEvening
                ? 'border-[#c89b3c] bg-[#c89b3c] text-[#0d1320]'
                : 'border-[#9a7238]/50 bg-[#f8f5ee]/95 text-[#141a24] hover:border-[#9a7238]'
            }`}
          >
            {lightingMode === 'daylight'
              ? locale === 'vi'
                ? 'Phòng Tư Vấn Tối'
                : 'Evening Salon'
              : locale === 'vi'
              ? 'Ánh Sáng Ngày'
              : 'Daylight Chambers'}
          </button>

          <button
            type="button"
            data-testid="toggle-cutaway-btn"
            onClick={onToggleCutaway}
            aria-label="Section Cutaway"
            className={`rounded border px-2.5 py-1 font-mono-legal text-[10px] font-semibold transition-colors cursor-pointer ${
              cutawayActive
                ? 'border-[#1e3a5f] bg-[#1e3a5f] text-[#f8f5ee]'
                : hudPillSurface
            }`}
          >
            {locale === 'vi' ? 'Mặt Cắt 3D' : 'Section Cutaway'}
          </button>

          <button
            type="button"
            data-testid="workbench-jump-btn"
            onClick={onTriggerDeepWorkbench}
            aria-label="Deep Workbench & Shock Test"
            className="rounded border border-[#7f1d2d] bg-[#7f1d2d] px-2.5 py-1 font-mono-legal text-[10px] font-semibold text-[#f8f5ee] transition-colors hover:bg-[#991b1b] cursor-pointer"
          >
            {locale === 'vi' ? 'Bàn Chuyên Sâu' : 'Deep Workbench'}
          </button>
        </div>

        {/* Bottom-Right Explicit Zoom (+/-) & Pause Controls (Rule 12: Ctrl+Scroll hint + explicit buttons) */}
        <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1">
          <span
            className={`hidden rounded border px-2 py-1 font-mono-legal text-[9px] lg:inline-block ${hudPillSurface}`}
          >
            {locale === 'vi' ? 'Ctrl+Lăn thu phóng' : 'Ctrl+Scroll Zoom'}
          </span>
          <button
            type="button"
            aria-label="Zoom in 3D stage"
            onClick={() => {
              if (tourRef.current.active) {
                tourRef.current = cancelChambersTour(tourRef.current);
                setTourActive(false);
              }
              setZoomScale((z) => Math.max(0.72, Number((z * 0.9).toFixed(3))));
            }}
            className={`h-6 w-6 rounded border font-mono-legal text-xs font-bold cursor-pointer ${hudPillSurface}`}
          >
            +
          </button>
          <button
            type="button"
            aria-label="Zoom out 3D stage"
            onClick={() => {
              if (tourRef.current.active) {
                tourRef.current = cancelChambersTour(tourRef.current);
                setTourActive(false);
              }
              setZoomScale((z) => Math.min(1.42, Number((z * 1.1).toFixed(3))));
            }}
            className={`h-6 w-6 rounded border font-mono-legal text-xs font-bold cursor-pointer ${hudPillSurface}`}
          >
            -
          </button>
          <button
            type="button"
            aria-label="Reset 3D camera"
            onClick={() => {
              if (tourRef.current.active) {
                tourRef.current = cancelChambersTour(tourRef.current);
                setTourActive(false);
              }
              orbitRef.current = { yaw: 0, pitch: 0 };
              setZoomScale(1.0);
            }}
            className={`rounded border px-2 py-1 font-mono-legal text-[9px] font-semibold cursor-pointer ${hudPillSurface}`}
          >
            {locale === 'vi' ? 'Đặt Lại' : 'Reset'}
          </button>
          <button
            type="button"
            aria-label={simPaused ? 'Resume simulation' : 'Pause simulation'}
            onClick={() => setSimPaused((p) => !p)}
            className={`rounded border px-2 py-1 font-mono-legal text-[9px] font-semibold cursor-pointer ${hudPillSurface}`}
          >
            {simPaused
              ? locale === 'vi'
                ? 'Chạy'
                : 'Play'
              : locale === 'vi'
              ? 'Dừng'
              : 'Pause'}
          </button>
        </div>
      </div>

      {/* Wave 18-19F Chambers Living Proceeding Bar (4 Choreography Phases + Guided Tour + Procedural Foley) */}
      <div
        data-testid="chambers-proceeding-bar"
        className={`mt-2 rounded-lg border px-2.5 py-2 ${
          isEvening
            ? 'border-[#c89b3c]/40 bg-[#101829] text-[#f8f5ee]'
            : 'border-[#9a7238]/38 bg-[#faf7f0] text-[#141a24]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#c89b3c]" />
            <span className="shrink-0 font-mono-legal text-[10px] font-bold uppercase tracking-[0.10em] text-[#9a7238]">
              {locale === 'vi' ? 'PHIÊN PHÒNG LUẬT SỐNG' : 'CHAMBERS PROCEEDING'}
            </span>
            <span className="hidden truncate font-mono-legal text-[10px] opacity-80 2xl:inline">
              · {locale === 'vi' ? activePhaseMeta.summaryVi : activePhaseMeta.summaryEn}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {/* 4-Stop Guided Cinematic Camera Tour Pill */}
            <button
              type="button"
              data-testid="chambers-tour-btn"
              aria-pressed={tourActive}
              aria-label={
                locale === 'vi'
                  ? tourActive
                    ? 'Dừng Tour Camera 3D'
                    : 'Bắt đầu Tour Camera 3D'
                  : tourActive
                  ? 'Stop Guided Camera Tour'
                  : 'Start 4-Stop Guided Camera Tour'
              }
              onClick={handleToggleTour}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded border px-2 py-0.5 font-mono-legal text-[10px] font-semibold transition-colors cursor-pointer ${
                tourActive
                  ? 'border-[#1e3a5f] bg-[#1e3a5f] text-[#f8f5ee]'
                  : isEvening
                  ? 'border-[#c89b3c]/40 bg-[#182236] text-[#e7decb] hover:border-[#c89b3c]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[#9a7238]'
              }`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="h-3 w-3 shrink-0"
              >
                <circle cx="8" cy="8" r="5.5" />
                <path d="M6.5 5.75L10.75 8L6.5 10.25V5.75Z" fill="currentColor" stroke="none" />
              </svg>
              <span>
                {tourActive
                  ? `Tour ${activeTourStop.code}/04`
                  : locale === 'vi'
                  ? 'Tour 3D'
                  : 'Tour'}
              </span>
            </button>

            {/* Opt-In Procedural Web Audio Chambers Foley Pill (OFF by default!) */}
            <button
              type="button"
              data-testid="chambers-sound-btn"
              aria-pressed={soundEnabled}
              aria-label={
                locale === 'vi'
                  ? soundEnabled
                    ? 'Tắt âm thanh phòng luật'
                    : 'Bật âm thanh phòng luật'
                  : soundEnabled
                  ? 'Mute chambers foley audio'
                  : 'Enable chambers foley audio'
              }
              onClick={handleToggleSound}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded border px-2 py-0.5 font-mono-legal text-[10px] font-semibold transition-colors cursor-pointer ${
                soundEnabled
                  ? 'border-[#15803d] bg-[#15803d] text-[#f8f5ee]'
                  : isEvening
                  ? 'border-[#c89b3c]/40 bg-[#182236] text-[#e7decb] hover:border-[#c89b3c]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[#9a7238]'
              }`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 shrink-0"
              >
                <path d="M2.5 6.25H5.25L8.75 3.5V12.5L5.25 9.75H2.5V6.25Z" />
                {soundEnabled ? (
                  <>
                    <path d="M11 6C11.75 6.75 11.75 9.25 11 10" />
                    <path d="M12.8 4.5C14.2 6.2 14.2 9.8 12.8 11.5" />
                  </>
                ) : (
                  <>
                    <path d="M11 6L14 10" />
                    <path d="M14 6L11 10" />
                  </>
                )}
              </svg>
              <span>
                {locale === 'vi'
                  ? soundEnabled
                    ? 'Âm Thanh: BẬT'
                    : 'Âm Thanh: TẮT'
                  : soundEnabled
                  ? 'Sound: ON'
                  : 'Sound: OFF'}
              </span>
            </button>

            <button
              type="button"
              data-testid="chambers-autocycle-btn"
              aria-pressed={autoCycle}
              onClick={handleToggleAutoCycle}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded border px-2 py-0.5 font-mono-legal text-[10px] font-semibold transition-colors cursor-pointer ${
                autoCycle
                  ? 'border-[#9a7238] bg-[#9a7238] text-[#f8f5ee]'
                  : isEvening
                  ? 'border-[#c89b3c]/40 bg-[#182236] text-[#e7decb] hover:border-[#c89b3c]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[#9a7238]'
              }`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-3 w-3 shrink-0"
              >
                <path d="M13 8a5 5 0 0 1-8.5 3.5" strokeLinecap="round" />
                <path d="M3 8a5 5 0 0 1 8.5-3.5" strokeLinecap="round" />
                <path d="M11.5 2.5v2.5H9" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M4.5 13.5V11H7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>
                {locale === 'vi'
                  ? autoCycle
                    ? 'Tự Động: BẬT'
                    : 'Tự Động: TẮT'
                  : autoCycle
                  ? 'Auto-Cycle: ON'
                  : 'Auto-Cycle: OFF'}
              </span>
            </button>
          </div>
        </div>

        {/* Active 4-Stop Guided Tour Navigator Strip (cleanly docked below canvas, 0% actor occlusion) */}
        {tourActive && (
          <div
            data-testid="chambers-tour-strip"
            className={`mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded border px-2.5 py-1.5 font-mono-legal text-[10px] ${
              isEvening
                ? 'border-[#c89b3c]/35 bg-[#152035] text-[#f5f1e8]'
                : 'border-[#1e3a5f]/25 bg-[#f1ecdf] text-[#141a24]'
            }`}
          >
            <div className="min-w-0 truncate">
              <span className="font-bold text-[#9a7238]">{activeTourStop.code}/04</span>{' '}
              <span className="font-semibold">
                {locale === 'vi' ? activeTourStop.titleVi : activeTourStop.titleEn}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {CHAMBERS_TOUR_STOPS.map((stop) => {
                const isCurr = stop.index === tourStopIndex;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-testid={`tour-stop-${stop.code}`}
                    onClick={() => handleJumpTourStop(stop.index)}
                    aria-label={`${stop.code} ${locale === 'vi' ? stop.titleVi : stop.titleEn}`}
                    className={`rounded border px-1.5 py-0.5 text-[9px] font-bold transition-colors cursor-pointer ${
                      isCurr
                        ? 'border-[#1e3a5f] bg-[#1e3a5f] text-[#f8f5ee]'
                        : isEvening
                        ? 'border-[#c89b3c]/35 bg-[#101829] text-[#e7decb] hover:border-[#c89b3c]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[#9a7238]'
                    }`}
                  >
                    {stop.code}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div
          role="group"
          aria-label={locale === 'vi' ? 'Các pha phiên tòa tư vấn' : 'Chambers proceeding phases'}
          className="mt-1.5 grid w-full grid-cols-2 gap-1.5 sm:grid-cols-4"
        >
          {CHAMBERS_PHASES.map((phase) => {
            const isActive = phase.id === activePhase;
            return (
              <button
                key={phase.id}
                type="button"
                data-testid={`chambers-phase-${phase.id}`}
                aria-pressed={isActive}
                onClick={() => handleSelectPhase(phase.id)}
                className={`flex min-w-0 items-center justify-between gap-1.5 rounded border px-2 py-1.5 text-left font-mono-legal text-[10px] transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#7f1d2d] bg-[#7f1d2d] font-semibold text-[#f8f5ee]'
                    : isEvening
                    ? 'border-[#c89b3c]/30 bg-[#152035] text-[#f5f1e8] hover:border-[#c89b3c]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[#9a7238]'
                }`}
              >
                <span className="truncate">
                  {locale === 'vi' ? phase.labelVi : phase.labelEn}
                </span>
                <span
                  className={`shrink-0 text-[9px] font-bold ${
                    isActive ? 'text-[#f3cf7a]' : 'text-[#9a7238]'
                  }`}
                >
                  {phase.code}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5-Vessel Selector Strip + Mobile Controls cleanly BELOW canvas (0% canvas occlusion on 390x844!) */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
        <div className="grid w-full grid-cols-2 gap-1.5 sm:grid-cols-5">
          {waterfall.vessels.map((v) => {
            const isSelected = v.id === selectedVessel;
            const shortTxt =
              FIVE_VESSEL_LABELS[v.id][locale === 'vi' ? 'shortVi' : 'shortEn'];
            return (
              <button
                key={v.id}
                type="button"
                data-testid={`vessel-chip-${v.id}`}
                onClick={() => onSelectVessel(v.id)}
                className={`flex items-center justify-between gap-1 rounded border px-2 py-1.5 text-left font-mono-legal text-[10px] transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#1e3a5f] bg-[#1e3a5f] font-semibold text-[#f8f5ee]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[#9a7238]'
                }`}
              >
                <span>{shortTxt}</span>
                <span className={isSelected ? 'text-[#e8c468]' : 'text-[#9a7238]'}>
                  {formatMillionsUsd(v.payout_usd)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Mobile-only (<640px) quick lighting / cutaway / workbench row */}
        <div className="flex w-full flex-wrap gap-1.5 sm:hidden">
          <button
            type="button"
            onClick={onToggleLighting}
            className="flex-1 rounded border border-[var(--border-brass)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono-legal text-[10px] font-semibold text-[var(--ink-primary)]"
          >
            {lightingMode === 'daylight'
              ? locale === 'vi'
                ? 'Phòng Tối'
                : 'Evening Salon'
              : locale === 'vi'
              ? 'Ban Ngày'
              : 'Daylight'}
          </button>
          <button
            type="button"
            onClick={onToggleCutaway}
            className="flex-1 rounded border border-[var(--border-brass)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono-legal text-[10px] font-semibold text-[var(--ink-primary)]"
          >
            {locale === 'vi' ? 'Mặt Cắt 3D' : 'Cutaway'}
          </button>
          <button
            type="button"
            onClick={onTriggerDeepWorkbench}
            className="flex-1 rounded border border-[#7f1d2d] bg-[#7f1d2d] px-2 py-1.5 font-mono-legal text-[10px] font-semibold text-[#f8f5ee]"
          >
            {locale === 'vi' ? 'Chuyên Sâu' : 'Workbench'}
          </button>
        </div>
      </div>
    </div>
  );
}

const VeritasChambersStage3D = memo(VeritasChambersStage3DInner);
export default VeritasChambersStage3D;
