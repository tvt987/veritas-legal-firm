import * as THREE from 'three';
import type { ChambersPhaseId } from '../engines/chambersActivityDirector';
import type {
  FiveVesselId,
  FiveVesselTranche,
  FiveVesselWaterfallResult,
} from '../engines/fiveVesselWaterfallEngine';
import { buildLivingChambersActors } from './livingChambersActors';
import {
  createBronzeCrownAnisotropicMaterial,
  createCarraraMarbleVesselMaterial,
  createChambersPmremPair,
  createChambersTextureBundle,
  createLiquidGoldWaterfallMaterial,
  createMonumentCutawayMaterial,
  normalizeWorldBoxUVs,
  StageDisposableRegistry,
  type ChambersPmremPair,
} from './veritasShadersAndPbr';

export type ChambersLightingMode = 'daylight' | 'evening';
export type CounselDeskTabId = 'waterfall' | 'redline' | 'pdpd' | 'conflict';

export interface CameraFramingPreset {
  readonly id: string;
  readonly position: readonly [number, number, number];
  readonly target: readonly [number, number, number];
  readonly fov: number;
}

export const DESK_CAMERA_PRESETS: Record<CounselDeskTabId, CameraFramingPreset> = {
  waterfall: {
    id: 'waterfall',
    position: [0.18, 3.84, 10.85],
    target: [0.08, 1.76, 0.35],
    fov: 39,
  },
  redline: {
    id: 'redline',
    position: [-2.70, 3.65, 9.95],
    target: [-0.45, 1.88, 0.30],
    fov: 38,
  },
  pdpd: {
    id: 'pdpd',
    position: [2.55, 3.95, 10.15],
    target: [0.25, 1.88, 0.30],
    fov: 39,
  },
  conflict: {
    id: 'conflict',
    position: [-0.85, 4.35, 9.75],
    target: [-0.45, 2.08, 0.25],
    fov: 39,
  },
};

export const CUTAWAY_CAMERA_PRESET: CameraFramingPreset = {
  id: 'cutaway',
  position: [0.32, 3.12, 8.75],
  target: [0.08, 1.66, 0.35],
  fov: 38,
};

interface VesselPlacementSpec {
  readonly id: FiveVesselId;
  readonly x: number;
  readonly terraceY: number;
  readonly z: number;
  readonly radius: number;
  readonly height: number;
}

export const VESSEL_PLACEMENTS: readonly VesselPlacementSpec[] = [
  { id: 'senior_debt', x: -3.28, terraceY: 2.32, z: -0.32, radius: 0.68, height: 1.04 },
  { id: 'series_b', x: -1.64, terraceY: 1.78, z: -0.10, radius: 0.74, height: 1.10 },
  { id: 'series_a', x: 0.04, terraceY: 1.26, z: 0.12, radius: 0.76, height: 1.10 },
  { id: 'esop', x: 1.72, terraceY: 0.76, z: 0.30, radius: 0.72, height: 1.06 },
  { id: 'founders', x: 3.44, terraceY: 0.28, z: 0.46, radius: 0.88, height: 1.18 },
];

interface VesselRigItem {
  readonly id: FiveVesselId;
  readonly spec: VesselPlacementSpec;
  readonly marbleMat: THREE.ShaderMaterial;
  readonly meniscusMesh: THREE.Mesh;
  readonly meniscusMat: THREE.ShaderMaterial;
  readonly streamMesh: THREE.Mesh;
  readonly streamMat: THREE.ShaderMaterial;
  readonly worldCalloutAnchor: readonly [number, number, number];
  currentFill: number;
  targetFill: number;
  currentFlow: number;
  targetFlow: number;
}

export interface VeritasChambersSceneHandle {
  readonly scene: THREE.Scene;
  readonly registry: StageDisposableRegistry;
  readonly pmremPair: ChambersPmremPair;
  readonly pickableVesselMeshes: readonly THREE.Object3D[];
  readonly vesselAnchors: Readonly<Record<FiveVesselId, readonly [number, number, number]>>;
  applyLighting(mode: ChambersLightingMode, renderer: THREE.WebGLRenderer): boolean;
  syncDomainState(
    waterfall: FiveVesselWaterfallResult,
    selectedVessel: FiveVesselId,
    cutawayActive: boolean,
    conflictAlert: boolean,
  ): boolean;
  stepAnimation(
    dt: number,
    elapsedSec: number,
    phase?: ChambersPhaseId,
    phaseElapsedSec?: number,
  ): void;
  evaluateHeroLineOfSight(camera: THREE.Camera, raycaster: THREE.Raycaster): {
    ratio: number;
    clear: boolean;
    signboardClear: boolean;
  };
  dispose(): void;
}

function createFlutedChaliceGeometry(
  outerRadius: number,
  height: number,
  radialSegments = 56,
): THREE.BufferGeometry {
  // Precision-lathed chalice profile (foot -> stem waist -> curved bowl -> lip -> inner cavity)
  const profile: Array<[number, number]> = [
    [0.0, 0.0],
    [outerRadius * 0.68, 0.0],
    [outerRadius * 0.72, height * 0.06],
    [outerRadius * 0.56, height * 0.14],
    [outerRadius * 0.46, height * 0.22],
    [outerRadius * 0.58, height * 0.34],
    [outerRadius * 0.78, height * 0.52],
    [outerRadius * 0.92, height * 0.72],
    [outerRadius * 0.98, height * 0.90],
    [outerRadius * 1.0, height * 0.97],
    [outerRadius * 0.95, height * 1.0],
    // Inner bowl wall descending cleanly to inner floor
    [outerRadius * 0.85, height * 0.97],
    [outerRadius * 0.81, height * 0.78],
    [outerRadius * 0.70, height * 0.54],
    [outerRadius * 0.52, height * 0.34],
    [0.0, height * 0.28],
  ];

  const rings = profile.length;
  const cols = radialSegments + 1;
  const positions = new Float32Array(rings * cols * 3);
  const indices: number[] = [];

  for (let r = 0; r < rings; r += 1) {
    const [baseRad, py] = profile[r];
    const isOuterFluted = r >= 5 && r <= 9;
    for (let c = 0; c <= radialSegments; c += 1) {
      const u = c / radialSegments;
      const theta = u * Math.PI * 2;
      const fluteMod = isOuterFluted ? 1 + 0.026 * Math.cos(theta * 24) : 1;
      const rad = baseRad * fluteMod;
      const idx = (r * cols + c) * 3;
      positions[idx] = Math.cos(theta) * rad;
      positions[idx + 1] = py;
      positions[idx + 2] = Math.sin(theta) * rad;
    }
  }

  for (let r = 0; r < rings - 1; r += 1) {
    for (let c = 0; c < radialSegments; c += 1) {
      const a = r * cols + c;
      const b = (r + 1) * cols + c;
      const d = (r + 1) * cols + (c + 1);
      const e = r * cols + (c + 1);
      indices.push(a, b, e);
      indices.push(b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  const normalized = normalizeWorldBoxUVs(geo, 0.52);
  normalized.computeBoundingSphere();
  return normalized;
}

export interface ChambersShadowConfig {
  readonly mapSize: 512 | 1024;
  readonly shadowType: THREE.ShadowMapType;
}

/**
 * Clamps shadow maps strictly to 512 BasicShadowMap on SwiftShader (eliminates 9-tap PCF
 * software stalls) and <=1024 PCFSoftShadowMap on discrete/integrated GPUs.
 */
export function resolveChambersShadowConfig(isSwiftShader: boolean): ChambersShadowConfig {
  return isSwiftShader
    ? { mapSize: 512, shadowType: THREE.BasicShadowMap }
    : { mapSize: 1024, shadowType: THREE.PCFSoftShadowMap };
}

export function buildVeritasChambersScene(
  renderer: THREE.WebGLRenderer,
  isSwiftShader: boolean,
): VeritasChambersSceneHandle {
  const registry = new StageDisposableRegistry();
  const textures = createChambersTextureBundle(registry, isSwiftShader);
  const pmremPair = createChambersPmremPair(renderer);
  const shadowCfg = resolveChambersShadowConfig(isSwiftShader);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f4efe6');
  scene.fog = new THREE.Fog('#f4efe6', 18, 38);

  // Rule 10: ZERO PointLights! Directional + Hemisphere lighting only.
  const hemiLight = new THREE.HemisphereLight('#fffdf8', '#c9baa2', 0.92);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff6e5', 2.05);
  keyLight.position.set(6.5, 11.5, 7.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(shadowCfg.mapSize, shadowCfg.mapSize);
  keyLight.shadow.camera.near = 1.5;
  keyLight.shadow.camera.far = 28;
  keyLight.shadow.camera.left = -7.2;
  keyLight.shadow.camera.right = 7.2;
  keyLight.shadow.camera.top = 7.5;
  keyLight.shadow.camera.bottom = -3.8;
  keyLight.shadow.bias = isSwiftShader ? -0.0012 : -0.0006;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#bfd6f5', 0.85);
  rimLight.position.set(-7.5, 6.8, -5.5);
  scene.add(rimLight);

  // Shared PBR Materials (Rule 2: normalScale <= 0.22)
  const floorMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: textures.travertineFloor.map,
      normalMap: textures.travertineFloor.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: textures.travertineFloor.roughnessMap,
      aoMap: textures.travertineFloor.aoMap,
      roughness: 0.42,
      metalness: 0.06,
    }),
  );

  const carraraArchMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: textures.carrara.map,
      normalMap: textures.carrara.normalMap,
      normalScale: new THREE.Vector2(0.20, 0.20),
      roughnessMap: textures.carrara.roughnessMap,
      aoMap: textures.carrara.aoMap,
      roughness: 0.30,
      metalness: 0.04,
    }),
  );

  const flutedBronzeMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: textures.flutedBronze.map,
      normalMap: textures.flutedBronze.normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: textures.flutedBronze.roughnessMap,
      metalnessMap: textures.flutedBronze.metalnessMap,
      roughness: 0.28,
      metalness: 0.88,
    }),
  );

  const champagneGoldMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: textures.champagneGold.map,
      normalMap: textures.champagneGold.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: textures.champagneGold.roughnessMap,
      metalnessMap: textures.champagneGold.metalnessMap,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );

  const walnutMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: textures.walnutWood.map,
      normalMap: textures.walnutWood.normalMap,
      normalScale: new THREE.Vector2(0.20, 0.20),
      roughnessMap: textures.walnutWood.roughnessMap,
      roughness: 0.46,
      metalness: 0.08,
    }),
  );

  const contactAoMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#1c1610',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );

  // -------------------------------------------------------------------------
  // 1. Gallery Floor & Private M&A Chambers Architectural Colonnade Backdrop
  // -------------------------------------------------------------------------
  const floorGeo = registry.track(normalizeWorldBoxUVs(new THREE.PlaneGeometry(28, 22), 0.36));
  floorGeo.rotateX(-Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  // Rear Walnut Library Wainscoting Wall (z = -2.85 — well behind monument)
  const backWallGeo = registry.track(normalizeWorldBoxUVs(new THREE.BoxGeometry(15.2, 6.2, 0.28), 0.42));
  const backWall = new THREE.Mesh(backWallGeo, walnutMat);
  backWall.position.set(0, 3.0, -2.85);
  backWall.receiveShadow = true;
  scene.add(backWall);

  // Upper Carrara Marble Entablature Frieze
  const friezeGeo = registry.track(normalizeWorldBoxUVs(new THREE.BoxGeometry(15.4, 1.15, 0.44), 0.45));
  const frieze = new THREE.Mesh(friezeGeo, carraraArchMat);
  frieze.position.set(0, 5.15, -2.65);
  scene.add(frieze);

  const friezeTrimGeo = registry.track(normalizeWorldBoxUVs(new THREE.BoxGeometry(15.5, 0.09, 0.50), 0.5));
  const friezeTrim = new THREE.Mesh(friezeTrimGeo, flutedBronzeMat);
  friezeTrim.position.set(0, 4.56, -2.62);
  scene.add(friezeTrim);

  // 6 Batched Fluted Carrara Pilaster Columns along z = -2.58 (1 InstancedMesh draw call)
  const pilasterGeo = registry.track(
    normalizeWorldBoxUVs(
      new THREE.CylinderGeometry(0.22, 0.25, 4.52, isSwiftShader ? 18 : 28, isSwiftShader ? 1 : 4),
      0.5,
    ),
  );
  const pilasters = new THREE.InstancedMesh(pilasterGeo, carraraArchMat, 6);
  pilasters.castShadow = true;
  pilasters.receiveShadow = true;
  const colXs = [-6.4, -4.1, -1.85, 3.75, 5.25, 6.5];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < colXs.length; i += 1) {
    dummy.position.set(colXs[i], 2.26, -2.58);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    pilasters.setMatrixAt(i, dummy.matrix);
  }
  pilasters.instanceMatrix.needsUpdate = true;
  scene.add(pilasters);

  // Unobstructed Architectural Signboard Plaque in Recessed Walnut Bay (Rule 13 verified: 0% arch or HUD overlap)
  const signFrameGeo = registry.track(normalizeWorldBoxUVs(new THREE.BoxGeometry(4.42, 0.78, 0.08), 0.5));
  const signFrame = new THREE.Mesh(signFrameGeo, champagneGoldMat);
  signFrame.position.set(0.92, 3.76, -2.40);
  scene.add(signFrame);

  const signFaceGeo = registry.track(new THREE.PlaneGeometry(4.24, 0.64));
  const signMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: textures.signboardMap,
      emissiveMap: textures.signboardEmissive,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.22,
    }),
  );
  const signFace = new THREE.Mesh(signFaceGeo, signMat);
  signFace.position.set(0.92, 3.76, -2.35);
  signFace.userData.isSignboard = true;
  scene.add(signFace);

  // -------------------------------------------------------------------------
  // 2. Stepped Monument Dais & SectionCutawayGLSL Fascia + Internal Manifold
  // -------------------------------------------------------------------------
  const monumentCutawayMat = createMonumentCutawayMaterial(registry);

  const plinthBaseGeo = registry.track(normalizeWorldBoxUVs(new THREE.BoxGeometry(9.9, 0.28, 2.75), 0.44));
  const plinthBase = new THREE.Mesh(plinthBaseGeo, carraraArchMat);
  plinthBase.position.set(0.08, 0.14, 0.06);
  plinthBase.receiveShadow = true;
  plinthBase.castShadow = true;
  plinthBase.userData.isHeroTarget = true;
  scene.add(plinthBase);

  const plinthBrassLipGeo = registry.track(normalizeWorldBoxUVs(new THREE.BoxGeometry(10.04, 0.05, 2.88), 0.5));
  const plinthBrassLip = new THREE.Mesh(plinthBrassLipGeo, champagneGoldMat);
  plinthBrassLip.position.set(0.08, 0.29, 0.06);
  plinthBrassLip.userData.isHeroTarget = true;
  scene.add(plinthBrassLip);

  // 5 Stepped Cutaway-Enabled Marble Terraces supporting Vessels 1..5
  for (let i = 0; i < VESSEL_PLACEMENTS.length; i += 1) {
    const vp = VESSEL_PLACEMENTS[i];
    const stepH = Math.max(0.14, vp.terraceY - 0.28);
    if (stepH > 0.15) {
      const stepGeo = registry.track(
        normalizeWorldBoxUVs(new THREE.BoxGeometry(1.68, stepH, 1.66), 0.46),
      );
      const stepMesh = new THREE.Mesh(stepGeo, monumentCutawayMat);
      stepMesh.position.set(vp.x, 0.28 + stepH * 0.5, vp.z);
      stepMesh.castShadow = true;
      stepMesh.receiveShadow = true;
      stepMesh.userData.isHeroTarget = true;
      scene.add(stepMesh);

      const capTrimGeo = registry.track(
        normalizeWorldBoxUVs(new THREE.BoxGeometry(1.74, 0.045, 1.72), 0.5),
      );
      const capTrim = new THREE.Mesh(capTrimGeo, flutedBronzeMat);
      capTrim.position.set(vp.x, vp.terraceY - 0.02, vp.z);
      capTrim.userData.isHeroTarget = true;
      scene.add(capTrim);
    }
  }

  // Internal Recessed Bronze Hydraulic Valuation Manifold Bus (revealed when Section Cutaway is ON!)
  const manifoldCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.3, 1.35, -0.32),
    new THREE.Vector3(-1.64, 1.05, -0.10),
    new THREE.Vector3(0.04, 0.78, 0.12),
    new THREE.Vector3(1.72, 0.54, 0.26),
    new THREE.Vector3(3.38, 0.42, 0.36),
  ]);
  const manifoldGeo = registry.track(
    normalizeWorldBoxUVs(new THREE.TubeGeometry(manifoldCurve, 36, 0.075, 12, false), 0.55),
  );
  const manifoldMesh = new THREE.Mesh(manifoldGeo, champagneGoldMat);
  manifoldMesh.userData.isHeroTarget = true;
  scene.add(manifoldMesh);

  // -------------------------------------------------------------------------
  // 3. Rule 4 Grounded Sovereign Suspension Arch + Brushed-Gold Exit Crown
  // -------------------------------------------------------------------------
  const crownAnisoMat = createBronzeCrownAnisotropicMaterial(registry);

  // Twin bolted bronze arch piers rising high above the Presidential Plaque Bay (>1.1m vertical clearance!)
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.62, 0.28, -1.02),
    new THREE.Vector3(-4.48, 3.92, -0.92),
    new THREE.Vector3(-2.55, 5.42, -0.58),
    new THREE.Vector3(1.12, 5.28, -0.55),
    new THREE.Vector3(3.98, 4.46, -0.76),
    new THREE.Vector3(4.68, 0.28, -0.96),
  ]);
  const archGeo = registry.track(
    normalizeWorldBoxUVs(new THREE.TubeGeometry(archCurve, 44, 0.072, 12, false), 0.5),
  );
  const archMesh = new THREE.Mesh(archGeo, flutedBronzeMat);
  archMesh.castShadow = true;
  archMesh.userData.isHeroTarget = true;
  scene.add(archMesh);

  // Bolted Base Collars for the Sovereign Suspension Arch (Rule 4 mechanical grounding)
  const archFootGeo = registry.track(
    normalizeWorldBoxUVs(new THREE.CylinderGeometry(0.18, 0.24, 0.16, 24), 0.5),
  );
  for (const [fx, fz] of [
    [-4.62, -1.02],
    [4.68, -0.96],
  ] as const) {
    const foot = new THREE.Mesh(archFootGeo, champagneGoldMat);
    foot.position.set(fx, 0.36, fz);
    foot.userData.isHeroTarget = true;
    scene.add(foot);
  }

  // Twin Bronze Tension Struts bolting the Arch (y=5.26) down to the Exit Valuation Crown Gimbal
  const crownPos = new THREE.Vector3(-2.65, 4.32, -0.34);
  const hangerGeo = registry.track(
    normalizeWorldBoxUVs(new THREE.CylinderGeometry(0.032, 0.032, 0.96, 14), 0.5),
  );
  for (const dx of [-0.46, 0.46]) {
    const hanger = new THREE.Mesh(hangerGeo, champagneGoldMat);
    hanger.position.set(crownPos.x + dx, 4.80, crownPos.z - 0.10);
    hanger.rotation.x = 0.22;
    hanger.userData.isHeroTarget = true;
    scene.add(hanger);
  }

  // Brushed-Gold Exit Valuation Crown Assembly (BronzeCrownAnisotropicGLSL)
  const crownGroup = new THREE.Group();
  crownGroup.position.copy(crownPos);
  scene.add(crownGroup);

  const outerCrownGeo = registry.track(
    normalizeWorldBoxUVs(
      new THREE.TorusGeometry(0.76, 0.082, isSwiftShader ? 12 : 18, isSwiftShader ? 32 : 56),
      0.55,
    ),
  );
  outerCrownGeo.rotateX(Math.PI / 2);
  const outerCrown = new THREE.Mesh(outerCrownGeo, crownAnisoMat);
  outerCrown.castShadow = true;
  outerCrown.userData.isHeroTarget = true;
  crownGroup.add(outerCrown);

  const innerCrownGeo = registry.track(
    normalizeWorldBoxUVs(
      new THREE.TorusGeometry(0.52, 0.046, isSwiftShader ? 10 : 14, isSwiftShader ? 28 : 48),
      0.55,
    ),
  );
  innerCrownGeo.rotateX(Math.PI / 2 - 0.28);
  const innerCrown = new THREE.Mesh(innerCrownGeo, crownAnisoMat);
  innerCrown.userData.isHeroTarget = true;
  crownGroup.add(innerCrown);

  // Precision-lathed Nozzle Funnel beneath the Exit Valuation Crown
  const nozzlePoints = [
    new THREE.Vector2(0.0, -0.26),
    new THREE.Vector2(0.11, -0.24),
    new THREE.Vector2(0.22, -0.10),
    new THREE.Vector2(0.38, 0.08),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.0, 0.14),
  ];
  const nozzleGeo = registry.track(
    normalizeWorldBoxUVs(new THREE.LatheGeometry(nozzlePoints, 36), 0.55),
  );
  const nozzleMesh = new THREE.Mesh(nozzleGeo, crownAnisoMat);
  nozzleMesh.userData.isHeroTarget = true;
  crownGroup.add(nozzleMesh);

  // -------------------------------------------------------------------------
  // 4. Five Stepped Fluted Alabaster-and-Bronze Waterfall Vessels + Cascades
  // -------------------------------------------------------------------------
  const pickableVesselMeshes: THREE.Object3D[] = [];
  const vesselRigs: VesselRigItem[] = [];
  const vesselAnchors = {} as Record<FiveVesselId, readonly [number, number, number]>;
  const aoDiscGeo = registry.track(new THREE.CircleGeometry(1.0, 32));
  aoDiscGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < VESSEL_PLACEMENTS.length; i += 1) {
    const vp = VESSEL_PLACEMENTS[i];

    // Contact-shadow grounding disc (Rule 4)
    const aoDisc = new THREE.Mesh(aoDiscGeo, contactAoMat);
    aoDisc.position.set(vp.x, vp.terraceY + 0.004, vp.z);
    aoDisc.scale.setScalar(vp.radius * 0.96);
    scene.add(aoDisc);

    // Bolted Bronze Base Pedestal Flange
    const baseCollarGeo = registry.track(
      normalizeWorldBoxUVs(
        new THREE.CylinderGeometry(vp.radius * 0.72, vp.radius * 0.80, 0.09, 36),
        0.52,
      ),
    );
    const baseCollar = new THREE.Mesh(baseCollarGeo, flutedBronzeMat);
    baseCollar.position.set(vp.x, vp.terraceY + 0.045, vp.z);
    baseCollar.userData = { isHeroTarget: true, vesselId: vp.id };
    scene.add(baseCollar);
    pickableVesselMeshes.push(baseCollar);

    // Precision-Lathed Fluted Carrara-Alabaster Chalice (CarraraMarbleVesselGLSL)
    const chaliceGeo = registry.track(
      createFlutedChaliceGeometry(vp.radius, vp.height, isSwiftShader ? 24 : 48),
    );
    const marbleMat = createCarraraMarbleVesselMaterial(registry, 0.04);
    const chaliceMesh = new THREE.Mesh(chaliceGeo, marbleMat);
    chaliceMesh.position.set(vp.x, vp.terraceY + 0.06, vp.z);
    chaliceMesh.castShadow = true;
    chaliceMesh.receiveShadow = true;
    chaliceMesh.userData = { isHeroTarget: true, vesselId: vp.id };
    scene.add(chaliceMesh);
    pickableVesselMeshes.push(chaliceMesh);

    // Brushed Bronze Rim Collar at Chalice Lip
    const rimGeo = registry.track(
      normalizeWorldBoxUVs(
        new THREE.TorusGeometry(vp.radius * 0.96, 0.036, isSwiftShader ? 10 : 14, isSwiftShader ? 26 : 48),
        0.55,
      ),
    );
    rimGeo.rotateX(Math.PI / 2);
    const rimMesh = new THREE.Mesh(rimGeo, champagneGoldMat);
    rimMesh.position.set(vp.x, vp.terraceY + 0.06 + vp.height * 0.985, vp.z);
    rimMesh.userData = { isHeroTarget: true, vesselId: vp.id };
    scene.add(rimMesh);
    pickableVesselMeshes.push(rimMesh);

    // Internal Bronze Standpipe Weir & Calibration Ring (exposed in Section Cutaway!)
    const weirH = vp.height * 0.62;
    const weirGeo = registry.track(
      normalizeWorldBoxUVs(new THREE.CylinderGeometry(0.065, 0.085, weirH, isSwiftShader ? 12 : 20), 0.55),
    );
    const weirMesh = new THREE.Mesh(weirGeo, champagneGoldMat);
    weirMesh.position.set(vp.x, vp.terraceY + 0.06 + vp.height * 0.28 + weirH * 0.5, vp.z - 0.04);
    weirMesh.userData = { isHeroTarget: true, vesselId: vp.id };
    scene.add(weirMesh);

    // Rising Molten Liquid-Gold Meniscus Column inside the Vessel
    const fluidMaxR = vp.radius * 0.78;
    const fluidGeo = registry.track(
      normalizeWorldBoxUVs(
        new THREE.CylinderGeometry(fluidMaxR, fluidMaxR * 0.68, 1.0, isSwiftShader ? 22 : 36, isSwiftShader ? 1 : 3),
        0.55,
      ),
    );
    const meniscusMat = createLiquidGoldWaterfallMaterial(registry, 0.8);
    const meniscusMesh = new THREE.Mesh(fluidGeo, meniscusMat);
    const cavityBottomY = vp.terraceY + 0.06 + vp.height * 0.30;
    meniscusMesh.position.set(vp.x, cavityBottomY + 0.25, vp.z);
    meniscusMesh.userData = { isHeroTarget: true, vesselId: vp.id, cavityBottomY, maxFluidH: vp.height * 0.63 };
    scene.add(meniscusMesh);
    pickableVesselMeshes.push(meniscusMesh);

    // Cantilevered Bronze Pour Spout Lip to the next lower basin (for Vessels 1..4)
    if (i < VESSEL_PLACEMENTS.length - 1) {
      const nextVp = VESSEL_PLACEMENTS[i + 1];
      const spoutStart = new THREE.Vector3(
        vp.x + vp.radius * 0.86,
        vp.terraceY + vp.height * 0.96,
        vp.z + 0.04,
      );
      const spoutEnd = new THREE.Vector3(
        vp.x + vp.radius * 1.18,
        vp.terraceY + vp.height * 0.90,
        (vp.z + nextVp.z) * 0.5,
      );
      const spoutCurve = new THREE.LineCurve3(spoutStart, spoutEnd);
      const spoutGeo = registry.track(
        normalizeWorldBoxUVs(new THREE.TubeGeometry(spoutCurve, 12, 0.062, 10, false), 0.55),
      );
      const spoutMesh = new THREE.Mesh(spoutGeo, flutedBronzeMat);
      spoutMesh.userData = { isHeroTarget: true, vesselId: vp.id };
      scene.add(spoutMesh);
    }

    // Cascading Molten Liquid-Gold Stream pouring INTO this Vessel
    let streamCurve: THREE.Curve<THREE.Vector3>;
    if (i === 0) {
      // Stream #0: From Exit Valuation Crown Nozzle -> Vessel 1 (Senior Debt)
      const p0 = new THREE.Vector3(crownPos.x, crownPos.y - 0.24, crownPos.z);
      const p1 = new THREE.Vector3(
        (crownPos.x + vp.x) * 0.5 - 0.08,
        (crownPos.y + vp.terraceY + vp.height) * 0.5 + 0.16,
        (crownPos.z + vp.z) * 0.5,
      );
      const p2 = new THREE.Vector3(vp.x + 0.08, vp.terraceY + vp.height * 0.72, vp.z);
      streamCurve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    } else {
      // Streams #1..#4: Pouring parabolically from previous Vessel's spout into current Vessel
      const prev = VESSEL_PLACEMENTS[i - 1];
      const p0 = new THREE.Vector3(
        prev.x + prev.radius * 1.14,
        prev.terraceY + prev.height * 0.91,
        (prev.z + vp.z) * 0.5,
      );
      const p1 = new THREE.Vector3(
        (prev.x + vp.x) * 0.5 + 0.14,
        prev.terraceY + prev.height * 0.88,
        vp.z,
      );
      const p2 = new THREE.Vector3(
        vp.x - vp.radius * 0.18,
        vp.terraceY + vp.height * 0.68,
        vp.z,
      );
      streamCurve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    }

    const streamGeo = registry.track(
      normalizeWorldBoxUVs(
        new THREE.TubeGeometry(streamCurve, isSwiftShader ? 20 : 36, 0.068, isSwiftShader ? 8 : 14, false),
        0.55,
      ),
    );
    const streamMat = createLiquidGoldWaterfallMaterial(registry, 0.9);
    const streamMesh = new THREE.Mesh(streamGeo, streamMat);
    streamMesh.userData = { isHeroTarget: true, vesselId: vp.id };
    scene.add(streamMesh);

    const anchorTuple: readonly [number, number, number] = [
      vp.x,
      vp.terraceY + vp.height + 0.24,
      vp.z,
    ];
    vesselAnchors[vp.id] = anchorTuple;

    vesselRigs.push({
      id: vp.id,
      spec: vp,
      marbleMat,
      meniscusMesh,
      meniscusMat,
      streamMesh,
      streamMat,
      worldCalloutAnchor: anchorTuple,
      currentFill: 0.55,
      targetFill: 0.55,
      currentFlow: 0.75,
      targetFlow: 0.75,
    });
  }

  // -------------------------------------------------------------------------
  // 5. Wave 18 Living Law Chambers Actors (Partner, Associate, Scales, Gavel)
  // -------------------------------------------------------------------------
  const livingActors = buildLivingChambersActors(scene, registry, textures, isSwiftShader);

  // -------------------------------------------------------------------------
  // Dirty-Checked Lighting & Domain Sync Controllers
  // -------------------------------------------------------------------------
  let currentLighting: ChambersLightingMode | null = null;
  let lastShadowSig = '';

  const applyLighting = (mode: ChambersLightingMode, targetRenderer: THREE.WebGLRenderer): boolean => {
    if (currentLighting === mode) return false;
    currentLighting = mode;

    const isEve = mode === 'evening';
    const eveningFactor = isEve ? 1.0 : 0.0;

    // Rule 10: Dirty-check scene.environment — assigned ONLY on mode transition!
    scene.environment = isEve
      ? pmremPair.eveningTarget.texture
      : pmremPair.daylightTarget.texture;
    scene.environmentIntensity = isEve ? 1.08 : 1.02;

    const bgHex = isEve ? '#0d1320' : '#f4efe6';
    (scene.background as THREE.Color).set(bgHex);
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.set(bgHex);
    }

    targetRenderer.toneMappingExposure = isEve ? 1.16 : 1.05;
    hemiLight.color.set(isEve ? '#7aa4e6' : '#fffdf8');
    hemiLight.groundColor.set(isEve ? '#2b1e14' : '#c9baa2');
    hemiLight.intensity = isEve ? 0.62 : 0.92;

    keyLight.color.set(isEve ? '#ffc978' : '#fff6e5');
    keyLight.intensity = isEve ? 2.45 : 2.05;
    keyLight.position.set(isEve ? 5.2 : 6.5, isEve ? 9.8 : 11.5, isEve ? 6.8 : 7.5);

    rimLight.color.set(isEve ? '#4e8df5' : '#bfd6f5');
    rimLight.intensity = isEve ? 1.15 : 0.85;
    signMat.emissiveIntensity = isEve ? 0.92 : 0.36;

    crownAnisoMat.uniforms.uEveningFactor.value = eveningFactor;
    monumentCutawayMat.uniforms.uEveningFactor.value = eveningFactor;
    for (const rig of vesselRigs) {
      rig.marbleMat.uniforms.uEveningFactor.value = eveningFactor;
      rig.meniscusMat.uniforms.uEveningFactor.value = eveningFactor;
      rig.streamMat.uniforms.uEveningFactor.value = eveningFactor;
    }
    livingActors.applyEveningFactor(eveningFactor);

    return true;
  };

  const syncDomainState = (
    waterfall: FiveVesselWaterfallResult,
    selectedVessel: FiveVesselId,
    cutawayActive: boolean,
    conflictAlert: boolean,
  ): boolean => {
    const alertVal = conflictAlert || waterfall.conflict_or_double_dip_alert ? 1.0 : 0.0;
    crownAnisoMat.uniforms.uSealCrimson.value = alertVal;
    livingActors.applyConflictAlert(alertVal);

    const cutVal = cutawayActive ? 1.0 : 0.0;
    monumentCutawayMat.uniforms.uCutEnabled.value = cutVal;

    // Scale crown elevation subtly with exit valuation ($0M -> $150M+)
    const exitNorm = Math.min(1, Math.max(0, waterfall.exit_proceeds_usd / 120_000_000));
    crownGroup.scale.setScalar(0.92 + 0.18 * exitNorm);

    const byId = new Map<FiveVesselId, FiveVesselTranche>();
    for (const v of waterfall.vessels) {
      byId.set(v.id, v);
    }

    // Compute cumulative downstream flow so upstream pours reflect downstream volume!
    const downstreamCents = new Array<number>(vesselRigs.length).fill(0);
    let running = 0;
    for (let i = vesselRigs.length - 1; i >= 0; i -= 1) {
      const tr = byId.get(vesselRigs[i].id);
      running += tr ? tr.payout_cents : 0;
      downstreamCents[i] = running;
    }
    const maxCents = Math.max(waterfall.exit_proceeds_cents, 100);

    for (let i = 0; i < vesselRigs.length; i += 1) {
      const rig = vesselRigs[i];
      const tr = byId.get(rig.id);
      const fill = tr ? tr.fill_ratio : 0;
      const streamShare = downstreamCents[i] / maxCents;
      const flow =
        downstreamCents[i] <= 0
          ? 0.04
          : Math.min(1.0, Math.max(0.18, Math.pow(streamShare, 0.52)));

      rig.targetFill = fill;
      rig.targetFlow = flow;
      rig.marbleMat.uniforms.uSelected.value = rig.id === selectedVessel ? 1.0 : 0.0;
      rig.marbleMat.uniforms.uCutEnabled.value = cutVal;
      rig.marbleMat.uniforms.uAlertTint.value =
        alertVal > 0.5 && (rig.id === 'founders' || rig.id === 'esop') ? 1.0 : 0.0;

      rig.meniscusMat.uniforms.uAlertFactor.value = alertVal;
      rig.streamMat.uniforms.uAlertFactor.value = alertVal;
    }

    const nextShadowSig = `${currentLighting ?? 'daylight'}::${cutawayActive ? 'cut' : 'full'}`;
    if (nextShadowSig !== lastShadowSig) {
      lastShadowSig = nextShadowSig;
      return true;
    }
    return false;
  };

  const stepAnimation = (
    dt: number,
    elapsedSec: number,
    phase: ChambersPhaseId = 'brief_review',
    phaseElapsedSec = 0,
  ): void => {
    const k = 1 - Math.exp(-7.5 * dt);
    crownAnisoMat.uniforms.uTime.value = elapsedSec;
    outerCrown.rotation.z = elapsedSec * 0.28;
    innerCrown.rotation.z = -elapsedSec * 0.42;

    for (const rig of vesselRigs) {
      rig.marbleMat.uniforms.uTime.value = elapsedSec;
      rig.meniscusMat.uniforms.uTime.value = elapsedSec;
      rig.streamMat.uniforms.uTime.value = elapsedSec;

      rig.currentFill += (rig.targetFill - rig.currentFill) * k;
      rig.currentFlow += (rig.targetFlow - rig.currentFlow) * k;

      rig.meniscusMat.uniforms.uFlowRate.value = Math.max(0.15, rig.currentFill);
      rig.streamMat.uniforms.uFlowRate.value = rig.currentFlow;

      const { cavityBottomY, maxFluidH } = rig.meniscusMesh.userData as {
        cavityBottomY: number;
        maxFluidH: number;
      };
      const h = Math.max(0.03, maxFluidH * Math.max(0.04, rig.currentFill));
      const rScale = 0.64 + 0.36 * rig.currentFill;
      rig.meniscusMesh.scale.set(rScale, h, rScale);
      rig.meniscusMesh.position.y = cavityBottomY + h * 0.5;
      rig.meniscusMesh.visible = rig.currentFill > 0.015;

      const tubeScale = 0.26 + 0.84 * rig.currentFlow;
      rig.streamMesh.scale.set(1, tubeScale, tubeScale);
      rig.streamMesh.visible = rig.currentFlow > 0.05;
    }

    livingActors.update(dt, elapsedSec, phase, phaseElapsedSec);
  };

  // -------------------------------------------------------------------------
  // Rule 13: 5-Ray Hero Frustum Line-of-Sight & 4-Corner Signboard Guard
  // -------------------------------------------------------------------------
  const heroCenter = new THREE.Vector3(0.04, 1.78, 0.12);
  const heroRadius = 1.55;
  const tmpRight = new THREE.Vector3();
  const tmpUp = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();

  // Pre-collect opaque meshes with bounding spheres for O(1) LOS culling
  const losCandidateMeshes: THREE.Mesh[] = [];
  scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (mat && mat.transparent && typeof mat.opacity === 'number' && mat.opacity < 0.5) {
      return;
    }
    if (!obj.geometry.boundingSphere) {
      obj.geometry.computeBoundingSphere();
    }
    losCandidateMeshes.push(obj);
  });

  const evaluateHeroLineOfSight = (
    camera: THREE.Camera,
    raycaster: THREE.Raycaster,
  ): { ratio: number; clear: boolean; signboardClear: boolean } => {
    camera.updateMatrixWorld();
    tmpRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    tmpUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();

    const offsets: ReadonlyArray<readonly [number, number]> = [
      [0, 0],
      [0.35 * heroRadius, 0],
      [-0.35 * heroRadius, 0],
      [0, 0.35 * heroRadius],
      [0, -0.35 * heroRadius],
    ];

    let clearHits = 0;
    for (const [ox, oy] of offsets) {
      tmpTarget
        .copy(heroCenter)
        .addScaledVector(tmpRight, ox)
        .addScaledVector(tmpUp, oy);
      tmpDir.copy(tmpTarget).sub(camera.position);
      const distToTarget = tmpDir.length();
      tmpDir.normalize();

      raycaster.set(camera.position, tmpDir);
      raycaster.far = distToTarget + heroRadius * 1.25;
      const hits = raycaster.intersectObjects(losCandidateMeshes, false);

      let blockedByEnclosure = false;
      let hitHero = false;
      for (const hit of hits) {
        const mesh = hit.object as THREE.Mesh;
        if (mesh.userData?.isHeroTarget) {
          hitHero = true;
          break;
        }
        if (hit.distance < distToTarget - 0.15) {
          blockedByEnclosure = true;
          break;
        }
      }
      if (!blockedByEnclosure && (hitHero || hits.length === 0)) {
        clearHits += 1;
      }
    }

    // Verify 9 signboard sample points (center + 4 corners + 4 midpoints) have 0 foreground mesh occlusion
    let signClearCount = 0;
    const signSamples: ReadonlyArray<readonly [number, number, number]> = [
      [0.92, 3.76, -2.35],
      [-1.12, 4.04, -2.35],
      [2.96, 4.04, -2.35],
      [-1.12, 3.48, -2.35],
      [2.96, 3.48, -2.35],
      [0.92, 4.04, -2.35],
      [0.92, 3.48, -2.35],
      [-1.12, 3.76, -2.35],
      [2.96, 3.76, -2.35],
    ];
    for (const [sx, sy, sz] of signSamples) {
      tmpTarget.set(sx, sy, sz);
      tmpDir.copy(tmpTarget).sub(camera.position);
      const distToSign = tmpDir.length();
      tmpDir.normalize();
      raycaster.set(camera.position, tmpDir);
      raycaster.far = distToSign - 0.08;
      const hits = raycaster.intersectObjects(losCandidateMeshes, false);
      const hasOpaqueBlocker = hits.some((h) => !h.object.userData?.isSignboard);
      if (!hasOpaqueBlocker) {
        signClearCount += 1;
      }
    }

    raycaster.far = Infinity;
    const ratio = Math.round((clearHits / 5) * 100) / 100;
    return {
      ratio,
      clear: clearHits >= 4 && signClearCount === signSamples.length,
      signboardClear: signClearCount === signSamples.length,
    };
  };

  // Initialize Daylight Chambers by default
  applyLighting('daylight', renderer);

  return {
    scene,
    registry,
    pmremPair,
    pickableVesselMeshes,
    vesselAnchors,
    applyLighting,
    syncDomainState,
    stepAnimation,
    evaluateHeroLineOfSight,
    dispose(): void {
      pmremPair.dispose();
      registry.disposeAll();
    },
  };
}
