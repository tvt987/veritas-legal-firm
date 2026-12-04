import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  CAMERA_PRESETS,
  computeWaterfall3dState,
  DEFAULT_EXIT_VALUATION_M,
  EXIT_VALUATION_MAX_M,
  EXIT_VALUATION_MIN_M,
  EXIT_VALUATION_PRESETS,
  formatSignedUsdM,
  formatUsdM,
  getMonolithById,
  MONOLITH_SPECS,
  type CameraPresetId,
  type MonolithId,
  type PrefMode,
} from '../engines/capTable3dEngine';
import {
  STUDIO_EVENTS,
  clampFrameDelta,
  createFpsTelemetryTracker,
  createRafLifecycleController,
  resolveMotionScale,
  smoothExpAlpha,
} from '../engines/studioRuntime';
import type { Locale } from '../types/legal';
import { ScaleIcon, ShieldCheckIcon } from './Icons';

interface CapTableMonument3DStageProps {
  locale: Locale;
}

export default function CapTableMonument3DStage({ locale }: CapTableMonument3DStageProps) {
  const [exitValuationM, setExitValuationM] = useState<number>(DEFAULT_EXIT_VALUATION_M);
  const [prefMode, setPrefMode] = useState<PrefMode>('1x_np');
  const [selectedId, setSelectedId] = useState<MonolithId>('founders');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('monument');
  const [simPaused, setSimPaused] = useState<boolean>(false);

  const stageRootRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const simPausedRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(false);
  const fpsTextRef = useRef<HTMLSpanElement | null>(null);
  const fpsDotRef = useRef<HTMLSpanElement | null>(null);
  const resetOrbitRef = useRef<(() => void) | null>(null);

  const waterfall = useMemo(
    () => computeWaterfall3dState(exitValuationM, prefMode),
    [exitValuationM, prefMode]
  );

  const selectedMonolith = useMemo(
    () => getMonolithById(waterfall, selectedId),
    [waterfall, selectedId]
  );

  const stateRef = useRef({ waterfall, selectedId, cameraPreset });
  useEffect(() => {
    stateRef.current = { waterfall, selectedId, cameraPreset };
  }, [waterfall, selectedId, cameraPreset]);

  useEffect(() => {
    simPausedRef.current = simPaused;
    if (fpsTextRef.current && simPaused) {
      fpsTextRef.current.textContent = locale === 'vi' ? 'TẠM DỪNG' : 'PAUSED';
    }
    if (fpsDotRef.current) {
      fpsDotRef.current.style.backgroundColor = simPaused ? '#f59e0b' : '#4ade80';
    }
  }, [simPaused, locale]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth || 720);
    const height = Math.max(320, container.clientHeight || 410);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f4efe6');
    scene.fog = new THREE.Fog('#f4efe6', 16, 36);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
    camera.position.set(0.35, 4.15, 11.4);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    // Swiss Law Library Daylight Illumination
    scene.add(new THREE.HemisphereLight('#fffdf8', '#d6cbb8', 1.4));
    const sunLight = new THREE.DirectionalLight('#fff6e5', 1.5);
    sunLight.position.set(7, 12, 9);
    scene.add(sunLight);
    const fillLight = new THREE.DirectionalLight('#cbd5e1', 0.7);
    fillLight.position.set(-8, 6, -6);
    scene.add(fillLight);

    // Architectural Mahogany Plinth & Brass Grid
    const plinthGeo = new THREE.BoxGeometry(11.6, 0.36, 4.4);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#2a1c17',
      roughness: 0.42,
      metalness: 0.22,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.18;
    scene.add(plinth);

    const brassTrimGeo = new THREE.BoxGeometry(11.72, 0.05, 4.52);
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#c6984a',
      roughness: 0.24,
      metalness: 0.82,
    });
    const brassTrim = new THREE.Mesh(brassTrimGeo, brassMat);
    brassTrim.position.y = 0.01;
    scene.add(brassTrim);

    const floorGrid = new THREE.GridHelper(24, 32, '#c6984a', '#dfd5c3');
    floorGrid.position.y = -0.37;
    scene.add(floorGrid);

    // Rotating Exit Valuation Brass Crown
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 5.2, 0);
    scene.add(crownGroup);
    const crownRingGeo = new THREE.TorusGeometry(1.15, 0.055, 16, 64);
    const crownRing = new THREE.Mesh(crownRingGeo, brassMat);
    crownRing.rotation.x = Math.PI / 2;
    crownGroup.add(crownRing);

    const crownInnerGeo = new THREE.OctahedronGeometry(0.28, 0);
    const crownInnerMat = new THREE.MeshPhysicalMaterial({
      color: '#b88940',
      emissive: '#9f732e',
      emissiveIntensity: 0.25,
      roughness: 0.16,
      metalness: 0.75,
    });
    crownGroup.add(new THREE.Mesh(crownInnerGeo, crownInnerMat));

    // 5 Clickable Shareholder Monoliths (Glass Body + Preference Base Chamber + Brass Cap)
    const unitTowerGeo = new THREE.BoxGeometry(1.26, 1, 1.26);
    const capGeo = new THREE.BoxGeometry(1.36, 0.09, 1.36);
    const basePlateGeo = new THREE.BoxGeometry(1.44, 0.07, 1.44);

    const clickableMeshes: THREE.Mesh[] = [];
    const towerRefs: Array<{
      id: MonolithId;
      commonMesh: THREE.Mesh;
      prefMesh: THREE.Mesh;
      capMesh: THREE.Mesh;
      commonMat: THREE.MeshPhysicalMaterial;
      prefMat: THREE.MeshStandardMaterial;
      currentHeight: number;
      currentPrefRatio: number;
      xPos: number;
    }> = [];

    for (const spec of MONOLITH_SPECS) {
      const commonMat = new THREE.MeshPhysicalMaterial({
        color: spec.glassHex,
        emissive: spec.glassHex,
        emissiveIntensity: 0.12,
        roughness: 0.18,
        metalness: 0.15,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.9,
      });

      const prefMat = new THREE.MeshStandardMaterial({
        color: spec.brassHex,
        emissive: spec.brassHex,
        emissiveIntensity: 0.2,
        roughness: 0.26,
        metalness: 0.65,
      });

      const commonMesh = new THREE.Mesh(unitTowerGeo, commonMat);
      commonMesh.position.set(spec.xPosition, 1, 0);
      commonMesh.userData = { monolithId: spec.id };
      scene.add(commonMesh);
      clickableMeshes.push(commonMesh);

      const prefMesh = new THREE.Mesh(unitTowerGeo, prefMat);
      prefMesh.position.set(spec.xPosition, 0.2, 0);
      prefMesh.userData = { monolithId: spec.id };
      scene.add(prefMesh);
      clickableMeshes.push(prefMesh);

      const capMesh = new THREE.Mesh(capGeo, brassMat);
      capMesh.position.set(spec.xPosition, 2, 0);
      scene.add(capMesh);

      const plate = new THREE.Mesh(basePlateGeo, brassMat);
      plate.position.set(spec.xPosition, 0.04, 0);
      scene.add(plate);

      towerRefs.push({
        id: spec.id,
        commonMesh,
        prefMesh,
        capMesh,
        commonMat,
        prefMat,
        currentHeight: 1.5,
        currentPrefRatio: 0.2,
        xPos: spec.xPosition,
      });
    }

    // 150 Instanced Gold/Crimson Capital Waterfall Conduits pouring from Exit Crown -> Monoliths
    const CONDUITS_PER_TOWER = 30;
    const TOTAL_CONDUITS = MONOLITH_SPECS.length * CONDUITS_PER_TOWER;
    const dropGeo = new THREE.SphereGeometry(0.048, 8, 8);
    const dropMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const dropMesh = new THREE.InstancedMesh(dropGeo, dropMat, TOTAL_CONDUITS);
    scene.add(dropMesh);

    const dropPhases = new Float32Array(TOTAL_CONDUITS);
    for (let i = 0; i < TOTAL_CONDUITS; i += 1) {
      dropPhases[i] = (i % CONDUITS_PER_TOWER) / CONDUITS_PER_TOWER;
    }

    // Orbit Drag + Click Raycasting
    let isDragging = false;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let orbitYaw = 0;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      downX = e.clientX;
      downY = e.clientY;
      lastX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      orbitYaw = Math.max(-0.95, Math.min(0.95, orbitYaw + (e.clientX - lastX) * 0.006));
      lastX = e.clientX;
    };
    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      isDragging = false;
      if (moved < 6) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData?.monolithId as MonolithId | undefined;
          if (hitId) setSelectedId(hitId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, Math.floor(entry.contentRect.width));
        const h = Math.max(300, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    const dummy = new THREE.Object3D();
    const colGold = new THREE.Color('#c6984a');
    const colEmerald = new THREE.Color('#15803d');
    const colCrimson = new THREE.Color('#b91c1c');
    const camTarget = new THREE.Vector3(0, 2.25, 0);
    const tmpBasePos = new THREE.Vector3();
    const targetCamPos = new THREE.Vector3();
    const targetLook = new THREE.Vector3();

    let rafId = 0;
    let prev = performance.now();
    let simElapsedSec = 0;
    const lifecycle = createRafLifecycleController(!document.hidden, true);
    const fpsTracker = createFpsTelemetryTracker(500);

    // Respect OS prefers-reduced-motion dynamically
    const motionMql =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    reducedMotionRef.current = motionMql ? motionMql.matches : false;
    const handleReducedMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotionRef.current = ev.matches;
    };
    motionMql?.addEventListener?.('change', handleReducedMotionChange);

    // Wire VIP Pro Studio Play/Pause (Space) & Reset Camera (R) hotkeys
    resetOrbitRef.current = () => {
      orbitYaw = 0;
      setCameraPreset('monument');
    };
    const handleStudioToggleSim = () => {
      setSimPaused((p) => !p);
    };
    const handleStudioResetCam = () => {
      resetOrbitRef.current?.();
    };
    window.addEventListener(STUDIO_EVENTS.toggleSim, handleStudioToggleSim);
    window.addEventListener(STUDIO_EVENTS.resetCamera, handleStudioResetCam);

    const animate = (now: number) => {
      if (!lifecycle.shouldRun()) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(animate);
      const rawFrameMs = now - prev;
      const dt = clampFrameDelta(now, prev, 0.05);
      prev = now;
      const motionScale = resolveMotionScale(reducedMotionRef.current, simPausedRef.current);
      const simDt = dt * motionScale;
      simElapsedSec += simDt;

      // Throttled 500ms Live FPS / Frame-Time update via DOM ref (zero 60Hz React re-renders)
      const fpsSnap = fpsTracker.recordFrame(rawFrameMs, now);
      if (fpsSnap && fpsTextRef.current && !simPausedRef.current) {
        fpsTextRef.current.textContent = reducedMotionRef.current
          ? `${fpsSnap.label} · RM`
          : fpsSnap.label;
      }

      const { waterfall: wf, selectedId: sel, cameraPreset: camId } = stateRef.current;

      // Frame-rate-independent smooth camera preset transition + user yaw orbit
      const camCfg = CAMERA_PRESETS.find((c) => c.id === camId) ?? CAMERA_PRESETS[0];
      tmpBasePos.set(...camCfg.position);
      const cosY = Math.cos(orbitYaw);
      const sinY = Math.sin(orbitYaw);
      targetCamPos.set(
        tmpBasePos.x * cosY + tmpBasePos.z * sinY,
        tmpBasePos.y,
        -tmpBasePos.x * sinY + tmpBasePos.z * cosY
      );
      targetLook.set(...camCfg.target);
      const camAlpha = smoothExpAlpha(5.0, dt);
      camera.position.lerp(targetCamPos, camAlpha);
      camTarget.lerp(targetLook, camAlpha);
      camera.lookAt(camTarget);

      // Crown elevation & spin
      crownGroup.position.y += (wf.crownElevation - crownGroup.position.y) * smoothExpAlpha(5.2, dt);
      crownGroup.rotation.y += simDt * (wf.isToxicDoubleDip ? 1.4 : 0.55);
      crownGroup.scale.setScalar(wf.crownScale);

      // Smoothly animate 5 monoliths
      const lerpK = smoothExpAlpha(6.5, dt);
      let dIdx = 0;
      for (let i = 0; i < towerRefs.length; i += 1) {
        const ref = towerRefs[i];
        const m = wf.monoliths[i];
        ref.currentHeight += (m.targetElevation - ref.currentHeight) * lerpK;
        ref.currentPrefRatio += (m.preferenceHeightRatio - ref.currentPrefRatio) * lerpK;

        const prefH = Math.max(0.02, ref.currentHeight * ref.currentPrefRatio);
        const commonH = Math.max(0.02, ref.currentHeight - prefH);

        ref.prefMesh.scale.y = prefH;
        ref.prefMesh.position.y = 0.08 + prefH / 2;
        ref.prefMesh.visible = ref.currentPrefRatio > 0.01;

        ref.commonMesh.scale.y = commonH;
        ref.commonMesh.position.y = 0.08 + prefH + commonH / 2;

        ref.capMesh.position.y = 0.08 + ref.currentHeight + 0.045;

        const isSel = ref.id === sel;
        if (m.alertTone === 'crimson') {
          ref.commonMat.emissive.set('#b91c1c');
          ref.commonMat.emissiveIntensity =
            0.35 + Math.sin(simElapsedSec * 8) * (reducedMotionRef.current ? 0.04 : 0.16);
        } else if (isSel) {
          ref.commonMat.emissive.set('#c6984a');
          ref.commonMat.emissiveIntensity = 0.32;
        } else {
          ref.commonMat.emissive.set(m.glassHex);
          ref.commonMat.emissiveIntensity = 0.1;
        }

        // Capital conduit droplets streaming from Exit Crown -> Monolith Cap
        const speed = 0.28 + m.conduitFlowIntensity * 0.55;
        const dropColor =
          m.alertTone === 'crimson'
            ? colCrimson
            : m.id === 'founders' && wf.prefMode === '1x_np'
              ? colEmerald
              : colGold;

        for (let j = 0; j < CONDUITS_PER_TOWER; j += 1) {
          dropPhases[dIdx] = (dropPhases[dIdx] + simDt * speed) % 1;
          const t = dropPhases[dIdx];
          const x = ref.xPos * t;
          const topY = crownGroup.position.y;
          const endY = 0.12 + ref.currentHeight;
          const y = topY + (endY - topY) * t + Math.sin(t * Math.PI) * 0.55;
          const z = Math.sin(t * Math.PI * 2 + i) * 0.18;
          dummy.position.set(x, y, z);
          const sc = 0.5 + m.conduitFlowIntensity * 0.85;
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          dropMesh.setMatrixAt(dIdx, dummy.matrix);
          dropMesh.setColorAt(dIdx, dropColor);
          dIdx += 1;
        }
      }
      dropMesh.instanceMatrix.needsUpdate = true;
      if (dropMesh.instanceColor) dropMesh.instanceColor.needsUpdate = true;

      renderer.render(scene, camera);
    };

    const startLoop = () => {
      if (!lifecycle.shouldRun() || rafId !== 0) return;
      prev = performance.now();
      fpsTracker.reset(prev);
      rafId = window.requestAnimationFrame(animate);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (fpsTextRef.current && !lifecycle.shouldRun()) {
        fpsTextRef.current.textContent = 'IDLE · 0% GPU';
      }
    };

    const syncLoopState = () => {
      if (lifecycle.shouldRun()) {
        startLoop();
      } else {
        stopLoop();
      }
    };

    const handleVisibilityChange = () => {
      lifecycle.setTabVisible(!document.hidden);
      syncLoopState();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          lifecycle.setInViewport(entry.isIntersecting);
          syncLoopState();
        },
        { threshold: 0.05 }
      );
      intersectionObserver.observe(stageRootRef.current ?? container);
    }

    syncLoopState();

    return () => {
      lifecycle.markDisposed();
      stopLoop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      intersectionObserver?.disconnect();
      motionMql?.removeEventListener?.('change', handleReducedMotionChange);
      window.removeEventListener(STUDIO_EVENTS.toggleSim, handleStudioToggleSim);
      window.removeEventListener(STUDIO_EVENTS.resetCamera, handleStudioResetCam);
      resetOrbitRef.current = null;
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Line ||
          obj instanceof THREE.Points
        ) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      plinthGeo.dispose();
      plinthMat.dispose();
      brassTrimGeo.dispose();
      brassMat.dispose();
      crownRingGeo.dispose();
      crownInnerGeo.dispose();
      crownInnerMat.dispose();
      unitTowerGeo.dispose();
      capGeo.dispose();
      basePlateGeo.dispose();
      dropGeo.dispose();
      dropMat.dispose();
      renderer.dispose();
    };
  }, []);

  const verdictTone =
    waterfall.prefMode === '2x_participating'
      ? 'border-[#b91c1c]/40 bg-[#b91c1c]/12 text-[#b91c1c] dark:text-[#fca5a5]'
      : waterfall.prefMode === '1x_participating'
        ? 'border-[#b88940]/45 bg-[#b88940]/12 text-[#9f732e] dark:text-[#d4a962]'
        : 'border-[#15803d]/40 bg-[#15803d]/12 text-[#15803d] dark:text-[#4ade80]';

  return (
    <div
      ref={stageRootRef}
      data-testid="veritas-3d-monument-stage"
      className="overflow-hidden rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)] shadow-xl"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[#13151b] px-4 py-2.5 text-[#f2efe8]">
        <div className="flex flex-wrap items-center gap-2">
          <ScaleIcon className="h-4 w-4 text-[#d4a962]" />
          <span className="font-mono-legal text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d4a962]">
            {locale === 'vi'
              ? 'THÁP THÁC VỐN M&A 3D · THREE.JS v4.0'
              : '3D M&A CAP-TABLE WATERFALL · THREE.JS v4.0'}
          </span>

          {/* Wave 9 Throttled 500ms Live FPS / Frame-Time Telemetry Pill (Zero 60Hz Re-renders) */}
          <div
            data-testid="stage-fps-pill"
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#b88940]/35 bg-[#1b1f29] px-2 py-0.5 font-mono-legal text-[9.5px] font-semibold text-[#e6dfd1]"
            title={locale === 'vi' ? 'Space: Dừng/Chạy · R: Đặt lại Camera' : 'Space: Pause/Play · R: Reset Camera'}
          >
            <span
              ref={fpsDotRef}
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: simPaused ? '#f59e0b' : '#4ade80' }}
            />
            <span ref={fpsTextRef}>60 FPS · 16.7ms</span>
            <button
              type="button"
              data-testid="stage-toggle-sim"
              onClick={() => setSimPaused((p) => !p)}
              aria-label={simPaused ? 'Resume 3D monument' : 'Pause 3D monument'}
              className="ml-0.5 cursor-pointer rounded-sm border border-[#b88940]/40 bg-[#13151b] px-1 text-[8.5px] font-bold uppercase text-[#f2efe8] transition hover:border-[#d4a962]"
            >
              {simPaused ? (locale === 'vi' ? 'Chạy' : 'Play') : (locale === 'vi' ? 'Dừng' : 'Pause')}
            </button>
            <button
              type="button"
              data-testid="stage-reset-camera"
              onClick={() => resetOrbitRef.current?.()}
              aria-label={locale === 'vi' ? 'Đặt lại camera 3D (R)' : 'Reset 3D camera (R)'}
              className="cursor-pointer rounded-sm border border-[#b88940]/40 bg-[#13151b] px-1 text-[8.5px] font-bold uppercase text-[#d4a962] transition hover:border-[#d4a962]"
            >
              R
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {CAMERA_PRESETS.map((cam) => (
            <button
              key={cam.id}
              type="button"
              data-testid={`veritas-cam-${cam.id}`}
              onClick={() => setCameraPreset(cam.id)}
              className={`cursor-pointer rounded-sm px-2 py-0.5 font-mono-legal text-[10px] font-semibold transition ${
                cameraPreset === cam.id
                  ? 'bg-[#b88940] text-[#0c0d10]'
                  : 'bg-[#1f232e] text-[#cfc9bc] hover:text-white'
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Three.js Viewport */}
      <div className="relative">
        <div
          ref={mountRef}
          className="h-[320px] w-full cursor-grab active:cursor-grabbing sm:h-[360px]"
          aria-label="Interactive 3D M&A Cap-Table Liquidation Preference Waterfall Monument"
        />

        {/* Top-Left Exit Verdict Badge */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
          <span
            className={`rounded-sm border px-2.5 py-1 font-mono-legal text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm ${verdictTone}`}
          >
            {waterfall.legalVerdict}
          </span>
          <span className="rounded-sm border border-[#b88940]/40 bg-[#faf7f0]/92 px-2.5 py-1 font-mono-legal text-[10px] font-semibold text-[#1c1917]">
            EXIT {formatUsdM(waterfall.exitValuationM)} · FOUNDERS {formatUsdM(waterfall.founderPayoutM)} (
            {waterfall.founderEffectivePct.toFixed(1)}%)
          </span>
        </div>

        {/* Bottom 5 Monolith Quick Selector */}
        <div className="absolute bottom-2.5 left-3 right-3 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap gap-1 rounded border border-[#b88940]/35 bg-[#faf7f0]/92 p-1 shadow-xs backdrop-blur-sm">
            {waterfall.monoliths.map((m) => (
              <button
                key={m.id}
                type="button"
                data-testid={`veritas-tower-${m.id}`}
                onClick={() => setSelectedId(m.id)}
                className={`cursor-pointer rounded-sm px-2 py-1 font-mono-legal text-[10px] font-bold transition ${
                  selectedId === m.id
                    ? 'bg-[#172940] text-[#f8f5ef]'
                    : 'text-[#3f3831] hover:bg-[#ebe3d4]'
                }`}
              >
                {m.shortLabel} · {formatUsdM(m.payoutM)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Direct Clause Stress-Test Controls */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        {/* Exit Valuation Scrubber + Presets */}
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--ink-primary)]">
              {locale === 'vi' ? 'Định Giá Thoái Vốn (M&A Exit)' : 'M&A Exit Valuation'}
            </span>
            <div className="flex items-center gap-1.5">
              {EXIT_VALUATION_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setExitValuationM(p.exitValuationM)}
                  className={`cursor-pointer rounded-sm border px-2 py-0.5 font-mono-legal text-[10px] font-semibold transition ${
                    exitValuationM === p.exitValuationM
                      ? 'border-[#b88940] bg-[#b88940] text-[#0c0d10]'
                      : 'border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[#b88940]'
                  }`}
                >
                  {p.shortLabel}
                </button>
              ))}
            </div>
          </div>
          <input
            type="range"
            min={EXIT_VALUATION_MIN_M}
            max={EXIT_VALUATION_MAX_M}
            step={1}
            value={exitValuationM}
            onChange={(e) => setExitValuationM(Number(e.target.value))}
            aria-label="M&A Exit Valuation in millions USD"
            className="h-2 w-full cursor-pointer accent-[#b88940]"
          />
        </div>

        {/* Toxic Clause Injection vs Auto-Redline Action Strip */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            data-testid="veritas-mode-1x-np"
            onClick={() => setPrefMode('1x_np')}
            className={`cursor-pointer rounded border px-2.5 py-2 text-left font-mono-legal text-[11px] font-bold transition ${
              prefMode === '1x_np'
                ? 'border-[#15803d] bg-[#15803d] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:border-[#15803d]'
            }`}
          >
            AUTO-REDLINE CLEAN 1X NP
          </button>
          <button
            type="button"
            data-testid="veritas-mode-1x-part"
            onClick={() => setPrefMode('1x_participating')}
            className={`cursor-pointer rounded border px-2.5 py-2 text-left font-mono-legal text-[11px] font-bold transition ${
              prefMode === '1x_participating'
                ? 'border-[#b88940] bg-[#b88940] text-[#0c0d10]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:border-[#b88940]'
            }`}
          >
            1X PARTICIPATING DRAG
          </button>
          <button
            type="button"
            data-testid="veritas-mode-2x-toxic"
            onClick={() => setPrefMode('2x_participating')}
            className={`cursor-pointer rounded border px-2.5 py-2 text-left font-mono-legal text-[11px] font-bold transition ${
              prefMode === '2x_participating'
                ? 'border-[#b91c1c] bg-[#b91c1c] text-white'
                : 'border-[#b91c1c]/40 bg-[#b91c1c]/8 text-[#b91c1c] dark:text-[#fca5a5] hover:bg-[#b91c1c] hover:text-white'
            }`}
          >
            INJECT TOXIC 2X DOUBLE-DIP
          </button>
        </div>

        {/* Selected Monolith Inspector + Live Clause Redline Diff */}
        <div className="grid grid-cols-1 gap-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between text-[10px] font-mono-legal uppercase tracking-wider text-[var(--ink-muted)]">
              <span>{selectedMonolith.seniorityLabel[locale]}</span>
              <span>{selectedMonolith.ownershipPct}% Cap</span>
            </div>
            <div className="mt-0.5 font-editorial text-base font-bold text-[var(--ink-primary)]">
              {selectedMonolith.label[locale]} —{' '}
              <span className="font-mono-legal text-[#b88940]">{formatUsdM(selectedMonolith.payoutM)}</span>
            </div>
            <div className="mt-1 font-mono-legal text-[11px] text-[var(--ink-secondary)]">
              Pref {formatUsdM(selectedMonolith.preferencePortionM)} · Common{' '}
              {formatUsdM(selectedMonolith.commonPortionM)} · Δ vs Clean:{' '}
              <strong
                className={
                  selectedMonolith.deltaVsCleanM < 0 ? 'text-[#b91c1c]' : 'text-[#15803d]'
                }
              >
                {formatSignedUsdM(selectedMonolith.deltaVsCleanM)}
              </strong>
            </div>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
            <div className="flex items-center gap-1.5 font-mono-legal text-[10px] font-bold uppercase text-[#9f732e] dark:text-[#d4a962]">
              <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{waterfall.clauseDiff.clauseRef}</span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-[var(--ink-secondary)]">
              {waterfall.clauseDiff.rationale[locale]}
            </p>
            {waterfall.founderRecoveryOnCleanRedlineM > 0 && (
              <div className="mt-1 font-mono-legal text-[11px] font-bold text-[#b91c1c] dark:text-[#fca5a5]">
                {locale === 'vi' ? 'Sáng lập bị bào mòn:' : 'Founder Clawback Loss:'} -
                {formatUsdM(waterfall.founderRecoveryOnCleanRedlineM)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
