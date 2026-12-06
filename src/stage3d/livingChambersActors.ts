import * as THREE from 'three';
import {
  evaluateChambersChoreography,
  type ChambersPhaseId,
} from '../engines/chambersActivityDirector';
import {
  normalizeWorldBoxUVs,
  type ChambersTextureBundle,
  type StageDisposableRegistry,
} from './veritasShadersAndPbr';

export interface LivingChambersActorsHandle {
  readonly root: THREE.Group;
  applyEveningFactor(eveningFactor: number): void;
  applyConflictAlert(alertFactor: number): void;
  update(
    dt: number,
    elapsedSec: number,
    phase: ChambersPhaseId,
    phaseElapsedSec: number,
  ): void;
}

interface CharacterHeadRig {
  readonly headPivot: THREE.Group;
  readonly leftEyeBlink: THREE.Group;
  readonly rightEyeBlink: THREE.Group;
  readonly leftBrow: THREE.Mesh;
  readonly rightBrow: THREE.Mesh;
  readonly baseLeftBrowY: number;
  readonly baseRightBrowY: number;
  readonly blinkOffset: number;
}

function createHeritageRugTexture(registry: StageDisposableRegistry): THREE.Texture {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([24, 38, 60, 255]), 1, 1);
    tex.needsUpdate = true;
    return registry.track(tex);
  }
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#18273e';
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle woven texture lines
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.04)';
    ctx.lineWidth = 1;
    for (let y = 0; y < c.height; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(c.width, y);
      ctx.stroke();
    }

    // Outer & inner champagne gold architectural borders
    ctx.strokeStyle = '#c89b3c';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, c.width - 28, c.height - 28);

    ctx.strokeStyle = '#9a7238';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, c.width - 56, c.height - 56);

    // Subtle geometric center diamond motif
    ctx.strokeStyle = 'rgba(200, 155, 60, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.width * 0.5, 52);
    ctx.lineTo(c.width * 0.68, c.height * 0.5);
    ctx.lineTo(c.width * 0.5, c.height - 52);
    ctx.lineTo(c.width * 0.32, c.height * 0.5);
    ctx.closePath();
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return registry.track(tex);
}

function createBriefFolioTexture(
  registry: StageDisposableRegistry,
  title: string,
  subtitle: string,
): THREE.Texture {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([248, 242, 226, 255]), 1, 1);
    tex.needsUpdate = true;
    return registry.track(tex);
  }
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fbf6e8';
    ctx.fillRect(0, 0, c.width, c.height);

    // Center spine crease
    const grad = ctx.createLinearGradient(236, 0, 276, 0);
    grad.addColorStop(0, 'rgba(60, 42, 24, 0)');
    grad.addColorStop(0.5, 'rgba(60, 42, 24, 0.28)');
    grad.addColorStop(1, 'rgba(60, 42, 24, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(236, 0, 40, c.height);

    // Left page header + golden highlighted clauses
    ctx.fillStyle = '#1e3a5f';
    ctx.font = '700 18px Georgia, serif';
    ctx.fillText(title, 28, 42);
    ctx.fillStyle = '#9a7238';
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.fillText(subtitle, 28, 64);

    for (let i = 0; i < 9; i += 1) {
      const y = 90 + i * 22;
      ctx.fillStyle = i === 2 || i === 5 ? 'rgba(200, 155, 60, 0.34)' : 'rgba(28, 38, 54, 0.16)';
      ctx.fillRect(28, y, 188 - (i % 3) * 24, 10);
    }

    // Right page exhibit chart + redline bar + gold seal stamp
    ctx.fillStyle = '#1e3a5f';
    ctx.font = '700 15px ui-monospace, monospace';
    ctx.fillText('CLAUSE AUDIT MATRIX', 286, 42);
    const barHeights = [46, 68, 54, 84, 62];
    for (let i = 0; i < barHeights.length; i += 1) {
      ctx.fillStyle = i === 3 ? '#c89b3c' : '#1e3a5f';
      ctx.fillRect(290 + i * 36, 165 - barHeights[i], 22, barHeights[i]);
    }
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = i === 1 ? 'rgba(185, 28, 28, 0.25)' : 'rgba(21, 128, 61, 0.22)';
      ctx.fillRect(286, 190 + i * 24, 194, 11);
    }

    ctx.strokeStyle = '#c89b3c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(446, 266, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return registry.track(tex);
}

function createAuditBeamTexture(registry: StageDisposableRegistry): THREE.Texture {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([212, 154, 42, 148]), 1, 1);
    tex.needsUpdate = true;
    return registry.track(tex);
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, c.width, c.height);
    const vGrad = ctx.createLinearGradient(0, 0, 0, c.height);
    vGrad.addColorStop(0.0, 'rgba(184, 128, 24, 0.0)');
    vGrad.addColorStop(0.20, 'rgba(202, 142, 32, 0.72)');
    vGrad.addColorStop(0.62, 'rgba(224, 168, 52, 0.46)');
    vGrad.addColorStop(1.0, 'rgba(184, 128, 24, 0.0)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, c.width, c.height);

    // Crisp architectural vertical clause-scan flutes
    for (let x = 0; x < c.width; x += 20) {
      ctx.fillStyle = 'rgba(255, 232, 162, 0.52)';
      ctx.fillRect(x, 22, 4, c.height - 44);
    }
    // Crisp horizontal scan calibration lines
    for (let y = 52; y < c.height - 48; y += 44) {
      ctx.fillStyle = 'rgba(154, 102, 18, 0.48)';
      ctx.fillRect(0, y, c.width, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return registry.track(tex);
}

function createHolographicCaseSealTexture(registry: StageDisposableRegistry): THREE.Texture {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([208, 152, 40, 180]), 1, 1);
    tex.needsUpdate = true;
    return registry.track(tex);
  }
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, c.width, c.height);
    const cx = 256;
    const cy = 256;

    const radial = ctx.createRadialGradient(cx, cy, 24, cx, cy, 236);
    radial.addColorStop(0, 'rgba(246, 206, 108, 0.62)');
    radial.addColorStop(0.58, 'rgba(196, 138, 32, 0.34)');
    radial.addColorStop(1, 'rgba(154, 104, 22, 0.0)');
    ctx.fillStyle = radial;
    ctx.beginPath();
    ctx.arc(cx, cy, 236, 0, Math.PI * 2);
    ctx.fill();

    // Rich antique-gold double filigree rings with crisp bronze contrast
    ctx.strokeStyle = 'rgba(138, 88, 16, 0.96)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 204, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(245, 202, 92, 0.98)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 204, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([14, 8]);
    ctx.strokeStyle = 'rgba(162, 108, 22, 0.92)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 178, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(146, 94, 18, 0.90)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 130, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp geometric scales emblem in center
    ctx.strokeStyle = '#7c4d0d';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 62);
    ctx.lineTo(cx, cy + 54);
    ctx.moveTo(cx - 52, cy + 54);
    ctx.lineTo(cx + 52, cy + 54);
    ctx.moveTo(cx - 72, cy - 30);
    ctx.lineTo(cx + 72, cy - 30);
    ctx.stroke();

    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx - 64, cy + 8, 22, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 64, cy + 8, 22, 0, Math.PI);
    ctx.stroke();

    ctx.fillStyle = '#5c3608';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px Georgia, serif';
    ctx.fillText('VERITAS AWARD', cx, cy - 150);
    ctx.font = '700 21px ui-monospace, monospace';
    ctx.fillText('VERIFIED SEAL', cx, cy + 150);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return registry.track(tex);
}

/**
 * Builds an expressive, open-faced sculpted 3D human head with:
 * - Back-tilted hair dome NEVER covering forehead (+Z) or eyes
 * - Distinct 3D eyes (white sclera + dark iris + bright white catchlight + animated blink)
 * - Arched eyebrows, sculpted nose, warm cheeks, ears, and welcoming confident smile
 */
function buildSculptedHead(
  registry: StageDisposableRegistry,
  opts: {
    skinHex: string;
    hairHex: string;
    silverTemples: boolean;
    chignonBun: boolean;
    radius: number;
    blinkOffset: number;
    segs: number;
  },
): CharacterHeadRig {
  const headPivot = new THREE.Group();
  const r = opts.radius;

  const skinMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: opts.skinHex,
      emissive: '#3b2114',
      emissiveIntensity: 0.14,
      roughness: 0.54,
      metalness: 0.02,
    }),
  );

  const hairMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: opts.hairHex,
      roughness: 0.62,
      metalness: 0.06,
    }),
  );

  const silverHairMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#d4d8e0',
      roughness: 0.48,
      metalness: 0.14,
    }),
  );

  const scleraMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#ffffff',
      emissiveIntensity: 0.16,
      roughness: 0.25,
      metalness: 0.0,
    }),
  );

  const irisMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#1b1a24',
      roughness: 0.18,
      metalness: 0.1,
    }),
  );

  const catchlightMat = registry.track(
    new THREE.MeshBasicMaterial({ color: '#ffffff' }),
  );

  const cheekMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#db8c7c',
      roughness: 0.68,
      metalness: 0.0,
      transparent: true,
      opacity: 0.34,
    }),
  );

  const lipMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#b45c54',
      roughness: 0.42,
      metalness: 0.02,
    }),
  );

  // Cranium + sculpted oval face
  const craniumGeo = registry.track(new THREE.SphereGeometry(r, opts.segs, opts.segs));
  const cranium = new THREE.Mesh(craniumGeo, skinMat);
  cranium.scale.set(0.94, 1.07, 0.96);
  cranium.castShadow = true;
  headPivot.add(cranium);

  // Hair crown tilted BACKWARD (thetaLength <= PI*0.46, rotation.x = -0.64, z = -0.038)
  // Guarantees forehead, eyebrows, eyes, nose, and smile on +Z remain 100% open & bright!
  const hairCapGeo = registry.track(
    new THREE.SphereGeometry(r * 1.07, opts.segs, 14, 0, Math.PI * 2, 0, Math.PI * 0.46),
  );
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.scale.set(0.98, 1.02, 0.98);
  hairCap.rotation.x = -0.64;
  hairCap.position.set(0, r * 0.24, -r * 0.26);
  hairCap.castShadow = true;
  headPivot.add(hairCap);

  // Tailored upper-crown swept crest strictly ABOVE forehead (y = +0.76*r -> never blocks brows/eyes!)
  const crownWaveGeo = registry.track(new THREE.SphereGeometry(r * 0.72, 14, 10));
  const crownWave = new THREE.Mesh(crownWaveGeo, hairMat);
  crownWave.scale.set(1.16, 0.36, 0.78);
  crownWave.position.set(0, r * 0.84, r * 0.14);
  crownWave.rotation.x = -0.26;
  headPivot.add(crownWave);

  // Rear occiput hair volume strictly behind center plane (z < 0)
  const backHairGeo = registry.track(new THREE.SphereGeometry(r * 0.98, opts.segs, 14));
  const backHair = new THREE.Mesh(backHairGeo, hairMat);
  backHair.scale.set(0.95, 0.92, 0.78);
  backHair.position.set(0, r * 0.02, -r * 0.34);
  headPivot.add(backHair);

  // Side temple sweeps tucked neatly behind forehead plane (z = -0.02)
  const templeGeo = registry.track(new THREE.CapsuleGeometry(r * 0.16, r * 0.34, 6, 10));
  for (const side of [-1, 1] as const) {
    const temple = new THREE.Mesh(templeGeo, opts.silverTemples ? silverHairMat : hairMat);
    temple.position.set(side * r * 0.86, r * 0.14, -r * 0.18);
    temple.rotation.z = side * 0.14;
    temple.rotation.x = -0.22;
    headPivot.add(temple);
  }

  // Optional sculpted chignon bun at back of head for Senior Associate
  if (opts.chignonBun) {
    const bunGeo = registry.track(new THREE.SphereGeometry(r * 0.44, 14, 12));
    const bun = new THREE.Mesh(bunGeo, hairMat);
    bun.scale.set(1.04, 0.92, 0.92);
    bun.position.set(0, -r * 0.08, -r * 1.04);
    headPivot.add(bun);

    const claspGeo = registry.track(new THREE.TorusGeometry(r * 0.36, r * 0.036, 8, 20));
    const clasp = new THREE.Mesh(claspGeo, silverHairMat);
    clasp.position.set(0, -r * 0.08, -r * 0.86);
    headPivot.add(clasp);
  }

  // Ears
  const earGeo = registry.track(new THREE.SphereGeometry(r * 0.17, 10, 8));
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.48, 1.0, 0.75);
    ear.position.set(side * r * 0.93, -r * 0.02, -r * 0.04);
    headPivot.add(ear);
  }

  // Sculpted 3D Eyes (White Sclera + Dark Iris + Bright White Catchlight + Subtle Eyelid Rim)
  const scleraGeo = registry.track(new THREE.SphereGeometry(r * 0.145, 12, 10));
  const irisGeo = registry.track(new THREE.SphereGeometry(r * 0.088, 10, 8));
  const catchGeo = registry.track(new THREE.SphereGeometry(r * 0.032, 8, 8));
  const lidGeo = registry.track(new THREE.TorusGeometry(r * 0.148, r * 0.014, 6, 14, Math.PI));

  const buildEye = (side: -1 | 1): THREE.Group => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * r * 0.33, r * 0.11, r * 0.85);
    eyeGroup.rotation.y = side * 0.16;

    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    sclera.scale.set(1.14, 0.96, 0.52);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.scale.set(1.0, 1.0, 0.56);
    iris.position.set(0, 0, r * 0.056);
    eyeGroup.add(iris);

    const catchlight = new THREE.Mesh(catchGeo, catchlightMat);
    catchlight.position.set(r * 0.034, r * 0.034, r * 0.095);
    eyeGroup.add(catchlight);

    const lid = new THREE.Mesh(lidGeo, hairMat);
    lid.position.set(0, r * 0.022, r * 0.044);
    eyeGroup.add(lid);

    headPivot.add(eyeGroup);
    return eyeGroup;
  };

  const leftEyeBlink = buildEye(-1);
  const rightEyeBlink = buildEye(1);

  // Symmetric Arched Eyebrows (centered arch at PI*0.5 -> neutral z = (PI - 0.72*PI)/2 = 0.44)
  const browGeo = registry.track(
    new THREE.TorusGeometry(r * 0.185, r * 0.024, 6, 12, Math.PI * 0.72),
  );
  const baseBrowY = r * 0.31;
  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.position.set(-r * 0.33, baseBrowY, r * 0.87);
  leftBrow.rotation.set(0.06, -0.18, 0.44 + 0.08);
  headPivot.add(leftBrow);

  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.position.set(r * 0.33, baseBrowY, r * 0.87);
  rightBrow.rotation.set(0.06, 0.18, 0.44 - 0.08);
  headPivot.add(rightBrow);

  // Sculpted Nose
  const noseGeo = registry.track(new THREE.CapsuleGeometry(r * 0.064, r * 0.11, 6, 8));
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.position.set(0, -r * 0.05, r * 0.94);
  nose.rotation.x = 0.24;
  headPivot.add(nose);

  // Subtle Warm Cheek Glows
  const cheekGeo = registry.track(new THREE.SphereGeometry(r * 0.135, 10, 8));
  for (const side of [-1, 1] as const) {
    const cheek = new THREE.Mesh(cheekGeo, cheekMat);
    cheek.scale.set(1.1, 0.72, 0.35);
    cheek.position.set(side * r * 0.49, -r * 0.17, r * 0.77);
    cheek.rotation.y = side * 0.36;
    headPivot.add(cheek);
  }

  // Expressive Warm Symmetric Smiling Mouth (arc centered at 1.5*PI bottom -> clean gentle upward smile!)
  const smileGeo = registry.track(
    new THREE.TorusGeometry(r * 0.145, r * 0.022, 8, 16, Math.PI * 0.58),
  );
  const smile = new THREE.Mesh(smileGeo, lipMat);
  smile.position.set(0, -r * 0.24, r * 0.89);
  smile.rotation.z = Math.PI * 1.21;
  headPivot.add(smile);

  return {
    headPivot,
    leftEyeBlink,
    rightEyeBlink,
    leftBrow,
    rightBrow,
    baseLeftBrowY: baseBrowY,
    baseRightBrowY: baseBrowY,
    blinkOffset: opts.blinkOffset,
  };
}

function stepHeadBlink(rig: CharacterHeadRig, elapsedSec: number, browLift: number): void {
  const period = 4.15;
  const phase = (elapsedSec + rig.blinkOffset) % period;
  const blinkScale = phase > period - 0.15 ? 0.12 : 1.0;
  rig.leftEyeBlink.scale.y = blinkScale;
  rig.rightEyeBlink.scale.y = blinkScale;
  const liftY = browLift * 0.018;
  rig.leftBrow.position.y = rig.baseLeftBrowY + liftY;
  rig.rightBrow.position.y = rig.baseRightBrowY + liftY;
}

export function buildLivingChambersActors(
  scene: THREE.Scene,
  registry: StageDisposableRegistry,
  textures: ChambersTextureBundle,
  isSwiftShader: boolean,
): LivingChambersActorsHandle {
  const segs = isSwiftShader ? 14 : 22;
  const root = new THREE.Group();
  root.name = 'LivingVeritasChambersActors';
  scene.add(root);

  // -------------------------------------------------------------------------
  // Shared Legal Luxury PBR Materials (ZERO PointLights!)
  // -------------------------------------------------------------------------
  const mahoganyMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#733824',
      map: textures.walnutWood.map,
      normalMap: textures.walnutWood.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: textures.walnutWood.roughnessMap,
      roughness: 0.34,
      metalness: 0.08,
    }),
  );

  const darkWalnutMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#4c2618',
      map: textures.walnutWood.map,
      roughness: 0.44,
      metalness: 0.06,
    }),
  );

  const brassMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: textures.champagneGold.map,
      normalMap: textures.champagneGold.normalMap,
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughnessMap: textures.champagneGold.roughnessMap,
      metalnessMap: textures.champagneGold.metalnessMap,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );

  const bronzeMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: textures.flutedBronze.map,
      roughness: 0.30,
      metalness: 0.86,
    }),
  );

  const blotterLeatherMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#1b3d33',
      roughness: 0.68,
      metalness: 0.05,
    }),
  );

  const oxbloodLeatherMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#5a1e26',
      roughness: 0.48,
      metalness: 0.08,
    }),
  );

  const charcoalSuitMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#252b38',
      roughness: 0.72,
      metalness: 0.04,
    }),
  );

  const charcoalLapelMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#1b202b',
      roughness: 0.56,
      metalness: 0.08,
    }),
  );

  const navyBlazerMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#1a365d',
      roughness: 0.64,
      metalness: 0.06,
    }),
  );

  const navyLapelMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#132846',
      roughness: 0.50,
      metalness: 0.08,
    }),
  );

  const ivoryShirtMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#f8f4eb',
      emissive: '#f8f4eb',
      emissiveIntensity: 0.08,
      roughness: 0.58,
      metalness: 0.02,
    }),
  );

  const burgundyTieMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#8f1d32',
      emissive: '#4d0e1a',
      emissiveIntensity: 0.14,
      roughness: 0.34,
      metalness: 0.12,
    }),
  );

  const oxfordShoeMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#1c1816',
      roughness: 0.28,
      metalness: 0.16,
    }),
  );

  const handSkinPartnerMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#eab794',
      emissive: '#3b2114',
      emissiveIntensity: 0.12,
      roughness: 0.56,
      metalness: 0.02,
    }),
  );

  const handSkinAssociateMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#ecc09d',
      emissive: '#3b2114',
      emissiveIntensity: 0.12,
      roughness: 0.56,
      metalness: 0.02,
    }),
  );

  // -------------------------------------------------------------------------
  // 1. Chambers Heritage Woven Rug (grounded cleanly at z = 1.54..3.94)
  // -------------------------------------------------------------------------
  const rugTex = createHeritageRugTexture(registry);
  const rugMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.86,
      metalness: 0.04,
    }),
  );
  const rugGeo = registry.track(new THREE.BoxGeometry(6.16, 0.016, 2.40));
  const rugMesh = new THREE.Mesh(rugGeo, rugMat);
  rugMesh.position.set(0.26, 0.008, 2.74);
  rugMesh.receiveShadow = true;
  root.add(rugMesh);

  // -------------------------------------------------------------------------
  // 2. Grand Mahogany Chambers Desk + Executive Chair + Banker's Lamp + Folio
  // -------------------------------------------------------------------------
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-0.82, 0.016, 2.84);
  deskGroup.rotation.y = 0.14;
  root.add(deskGroup);

  // Main Mahogany Slab Top (y = 0.78)
  const deskTopGeo = registry.track(
    normalizeWorldBoxUVs(new THREE.BoxGeometry(2.50, 0.075, 1.04), 0.55),
  );
  const deskTop = new THREE.Mesh(deskTopGeo, mahoganyMat);
  deskTop.position.set(0, 0.7425, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);

  // Gilded Brass Perimeter Edge Beading
  const deskBrassRimGeo = registry.track(new THREE.BoxGeometry(2.54, 0.024, 1.08));
  const deskBrassRim = new THREE.Mesh(deskBrassRimGeo, brassMat);
  deskBrassRim.position.set(0, 0.744, 0);
  deskGroup.add(deskBrassRim);

  // Recessed Savile Forest-Green Leather Blotter
  const blotterGeo = registry.track(new THREE.BoxGeometry(1.16, 0.008, 0.62));
  const blotter = new THREE.Mesh(blotterGeo, blotterLeatherMat);
  blotter.position.set(-0.22, 0.784, 0.02);
  blotter.receiveShadow = true;
  deskGroup.add(blotter);

  // Twin Mahogany Pedestal Cabinets (leaving wide central legroom for Partner!)
  const pedGeo = registry.track(
    normalizeWorldBoxUVs(new THREE.BoxGeometry(0.56, 0.70, 0.86), 0.55),
  );
  const kickGeo = registry.track(new THREE.BoxGeometry(0.59, 0.055, 0.89));
  for (const px of [-0.88, 0.88] as const) {
    const ped = new THREE.Mesh(pedGeo, mahoganyMat);
    ped.position.set(px, 0.35, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    deskGroup.add(ped);

    const kick = new THREE.Mesh(kickGeo, bronzeMat);
    kick.position.set(px, 0.028, 0);
    deskGroup.add(kick);
  }

  // Sculpted Front Modesty Panel + 3 Gilded Architectural Molding Frames facing camera
  const modestyGeo = registry.track(
    normalizeWorldBoxUVs(new THREE.BoxGeometry(1.24, 0.64, 0.06), 0.55),
  );
  const modesty = new THREE.Mesh(modestyGeo, mahoganyMat);
  modesty.position.set(0, 0.36, 0.40);
  modesty.castShadow = true;
  modesty.receiveShadow = true;
  deskGroup.add(modesty);

  const frameRailGeo = registry.track(new THREE.BoxGeometry(0.52, 0.42, 0.02));
  const panelInsetGeo = registry.track(new THREE.BoxGeometry(0.46, 0.36, 0.024));
  for (const fx of [-0.88, 0.0, 0.88] as const) {
    const frame = new THREE.Mesh(frameRailGeo, brassMat);
    frame.position.set(fx, 0.38, 0.436);
    deskGroup.add(frame);

    const inset = new THREE.Mesh(panelInsetGeo, darkWalnutMat);
    inset.position.set(fx, 0.38, 0.440);
    deskGroup.add(inset);
  }

  // Classic Chambers Emerald Banker's Lamp on far-left corner (emissive glow only — ZERO PointLights!)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-1.02, 0.78, -0.24);
  lampGroup.rotation.y = 0.45;
  deskGroup.add(lampGroup);

  const lampBaseGeo = registry.track(new THREE.CylinderGeometry(0.08, 0.105, 0.035, 16));
  lampGroup.add(new THREE.Mesh(lampBaseGeo, brassMat));

  const lampStemGeo = registry.track(new THREE.CylinderGeometry(0.016, 0.02, 0.32, 12));
  const lampStem = new THREE.Mesh(lampStemGeo, brassMat);
  lampStem.position.set(0, 0.17, 0);
  lampGroup.add(lampStem);

  const lampShadeMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#0f766e',
      emissive: '#34d399',
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.14,
    }),
  );
  const lampShadeGeo = registry.track(
    new THREE.CylinderGeometry(0.055, 0.072, 0.20, 14, 1, false, 0, Math.PI),
  );
  const lampShade = new THREE.Mesh(lampShadeGeo, lampShadeMat);
  lampShade.rotation.z = Math.PI / 2;
  lampShade.rotation.y = Math.PI / 2;
  lampShade.position.set(0, 0.33, 0.03);
  lampGroup.add(lampShade);

  const lampGlowPoolMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#ffdf96',
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const lampPoolGeo = registry.track(new THREE.CircleGeometry(0.36, 20));
  lampPoolGeo.rotateX(-Math.PI / 2);
  const lampPool = new THREE.Mesh(lampPoolGeo, lampGlowPoolMat);
  lampPool.position.set(0.08, 0.008, 0.14);
  lampGroup.add(lampPool);

  // Glowing Open M&A / Arbitration Brief Folio on Desk Blotter
  const folioTex = createBriefFolioTexture(
    registry,
    'VERITAS M&A BRIEF',
    'ARBITRAL DOCKET · SERIES B SPA',
  );
  const folioPagesMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: folioTex,
      emissive: '#ffd98a',
      emissiveMap: folioTex,
      emissiveIntensity: 0.38,
      roughness: 0.42,
      metalness: 0.04,
    }),
  );
  const folioCoverGeo = registry.track(new THREE.BoxGeometry(0.56, 0.016, 0.36));
  const folioCover = new THREE.Mesh(folioCoverGeo, oxbloodLeatherMat);
  folioCover.position.set(-0.16, 0.794, 0.02);
  deskGroup.add(folioCover);

  const folioPagesGeo = registry.track(new THREE.PlaneGeometry(0.52, 0.32));
  folioPagesGeo.rotateX(-Math.PI / 2);
  const folioPages = new THREE.Mesh(folioPagesGeo, folioPagesMat);
  folioPages.position.set(-0.16, 0.804, 0.02);
  deskGroup.add(folioPages);

  // Mahogany & Brass Sounding Block + Gavel Strike Shockwave Ring (at Partner's Right Hand!)
  const soundBlockPos = new THREE.Vector3(-0.56, 0.785, 0.11);
  const soundBlockGeo = registry.track(new THREE.CylinderGeometry(0.11, 0.128, 0.044, 20));
  const soundBlock = new THREE.Mesh(soundBlockGeo, darkWalnutMat);
  soundBlock.position.set(soundBlockPos.x, soundBlockPos.y + 0.022, soundBlockPos.z);
  soundBlock.castShadow = true;
  deskGroup.add(soundBlock);

  const soundBlockRingGeo = registry.track(new THREE.TorusGeometry(0.112, 0.012, 8, 24));
  soundBlockRingGeo.rotateX(Math.PI / 2);
  const soundBlockRing = new THREE.Mesh(soundBlockRingGeo, brassMat);
  soundBlockRing.position.set(soundBlockPos.x, soundBlockPos.y + 0.042, soundBlockPos.z);
  deskGroup.add(soundBlockRing);

  const gavelImpactRingMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#d49a2a',
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const gavelImpactRingGeo = registry.track(new THREE.RingGeometry(0.10, 0.17, 28));
  gavelImpactRingGeo.rotateX(-Math.PI / 2);
  const gavelImpactRing = new THREE.Mesh(gavelImpactRingGeo, gavelImpactRingMat);
  gavelImpactRing.position.set(soundBlockPos.x, soundBlockPos.y + 0.048, soundBlockPos.z);
  deskGroup.add(gavelImpactRing);

  // Sculpted Executive Oxblood-Leather Chambers Chair behind Desk
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-0.22, 0, -0.58);
  deskGroup.add(chairGroup);

  const chairBaseGeo = registry.track(new THREE.CylinderGeometry(0.24, 0.30, 0.06, 16));
  const chairBase = new THREE.Mesh(chairBaseGeo, bronzeMat);
  chairBase.position.set(0, 0.03, 0);
  chairGroup.add(chairBase);

  const chairPostGeo = registry.track(new THREE.CylinderGeometry(0.045, 0.052, 0.42, 12));
  const chairPost = new THREE.Mesh(chairPostGeo, bronzeMat);
  chairPost.position.set(0, 0.26, 0);
  chairGroup.add(chairPost);

  const chairSeatGeo = registry.track(new THREE.BoxGeometry(0.58, 0.10, 0.52));
  const chairSeat = new THREE.Mesh(chairSeatGeo, oxbloodLeatherMat);
  chairSeat.position.set(0, 0.48, 0);
  chairGroup.add(chairSeat);

  const chairBackGeo = registry.track(new THREE.BoxGeometry(0.56, 0.68, 0.10));
  const chairBack = new THREE.Mesh(chairBackGeo, oxbloodLeatherMat);
  chairBack.position.set(0, 0.86, -0.22);
  chairBack.castShadow = true;
  chairGroup.add(chairBack);

  const chairTrimGeo = registry.track(new THREE.BoxGeometry(0.60, 0.04, 0.12));
  const chairTrim = new THREE.Mesh(chairTrimGeo, brassMat);
  chairTrim.position.set(0, 1.21, -0.22);
  chairGroup.add(chairTrim);

  // -------------------------------------------------------------------------
  // 3. 3D Senior Managing Partner ("Luật Sư Trưởng / Managing Partner")
  //    Seated behind Grand Mahogany Desk holding Walnut-and-Brass Gavel
  // -------------------------------------------------------------------------
  const partnerRoot = new THREE.Group();
  partnerRoot.position.set(-0.22, 0.05, -0.53);
  deskGroup.add(partnerRoot);

  // Seated Pelvis, Thighs, Calves & Oxfords (cleanly under desk!)
  const pelvisGeo = registry.track(new THREE.BoxGeometry(0.42, 0.14, 0.34));
  const partnerPelvis = new THREE.Mesh(pelvisGeo, charcoalSuitMat);
  partnerPelvis.position.set(0, 0.52, 0.02);
  partnerRoot.add(partnerPelvis);

  const thighGeo = registry.track(new THREE.CapsuleGeometry(0.075, 0.24, 6, 10));
  const calfGeo = registry.track(new THREE.CapsuleGeometry(0.062, 0.32, 6, 10));
  const shoeGeo = registry.track(new THREE.BoxGeometry(0.11, 0.07, 0.22));
  for (const side of [-1, 1] as const) {
    const thigh = new THREE.Mesh(thighGeo, charcoalSuitMat);
    thigh.rotation.x = Math.PI / 2;
    thigh.position.set(side * 0.12, 0.52, 0.20);
    partnerRoot.add(thigh);

    const calf = new THREE.Mesh(calfGeo, charcoalSuitMat);
    calf.position.set(side * 0.12, 0.26, 0.34);
    partnerRoot.add(calf);

    const shoe = new THREE.Mesh(shoeGeo, oxfordShoeMat);
    shoe.position.set(side * 0.12, 0.036, 0.40);
    partnerRoot.add(shoe);
  }

  // Articulated Torso (Savile Row Charcoal Suit, Ivory Shirt, Burgundy Silk Tie)
  const partnerTorsoPivot = new THREE.Group();
  partnerTorsoPivot.position.set(0, 0.56, 0);
  partnerRoot.add(partnerTorsoPivot);

  const pTorsoGeo = registry.track(new THREE.CylinderGeometry(0.24, 0.20, 0.54, segs));
  const pTorso = new THREE.Mesh(pTorsoGeo, charcoalSuitMat);
  pTorso.scale.set(1.12, 1.0, 0.68);
  pTorso.position.set(0, 0.28, 0);
  pTorso.castShadow = true;
  partnerTorsoPivot.add(pTorso);

  // Broad tailored shoulder pad bar
  const pShouldersGeo = registry.track(new THREE.CapsuleGeometry(0.095, 0.38, 8, 12));
  const pShoulders = new THREE.Mesh(pShouldersGeo, charcoalSuitMat);
  pShoulders.rotation.z = Math.PI / 2;
  pShoulders.scale.set(1.0, 1.0, 0.78);
  pShoulders.position.set(0, 0.50, 0);
  pShoulders.castShadow = true;
  partnerTorsoPivot.add(pShoulders);

  // Crisp Ivory Dress Shirt V-Front & Collar
  const shirtFrontGeo = registry.track(new THREE.ConeGeometry(0.11, 0.30, 4));
  const shirtFront = new THREE.Mesh(shirtFrontGeo, ivoryShirtMat);
  shirtFront.rotation.x = Math.PI;
  shirtFront.rotation.y = Math.PI / 4;
  shirtFront.scale.set(1.05, 1.0, 0.32);
  shirtFront.position.set(0, 0.41, 0.122);
  partnerTorsoPivot.add(shirtFront);

  const collarGeo = registry.track(new THREE.TorusGeometry(0.072, 0.022, 8, 16));
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, ivoryShirtMat);
  collar.position.set(0, 0.56, 0.01);
  partnerTorsoPivot.add(collar);

  // Burgundy Silk Tie + Knot + Champagne Gold Tie Bar
  const tieKnotGeo = registry.track(new THREE.OctahedronGeometry(0.028, 1));
  const tieKnot = new THREE.Mesh(tieKnotGeo, burgundyTieMat);
  tieKnot.position.set(0, 0.525, 0.138);
  partnerTorsoPivot.add(tieKnot);

  const tieBladeGeo = registry.track(new THREE.BoxGeometry(0.044, 0.24, 0.014));
  const tieBlade = new THREE.Mesh(tieBladeGeo, burgundyTieMat);
  tieBlade.position.set(0, 0.39, 0.142);
  partnerTorsoPivot.add(tieBlade);

  const tieBarGeo = registry.track(new THREE.BoxGeometry(0.056, 0.010, 0.018));
  const tieBar = new THREE.Mesh(tieBarGeo, brassMat);
  tieBar.position.set(0, 0.38, 0.148);
  partnerTorsoPivot.add(tieBar);

  // Sculpted Notched Peak Lapels + Crisp Ivory Pocket Square
  const lapelGeo = registry.track(new THREE.BoxGeometry(0.068, 0.30, 0.024));
  for (const side of [-1, 1] as const) {
    const lapel = new THREE.Mesh(lapelGeo, charcoalLapelMat);
    lapel.position.set(side * 0.088, 0.40, 0.132);
    lapel.rotation.z = -side * 0.24;
    lapel.rotation.y = side * 0.22;
    partnerTorsoPivot.add(lapel);
  }

  const pocketSqGeo = registry.track(new THREE.BoxGeometry(0.056, 0.022, 0.016));
  const pocketSq = new THREE.Mesh(pocketSqGeo, ivoryShirtMat);
  pocketSq.position.set(0.145, 0.43, 0.134);
  pocketSq.rotation.z = -0.10;
  partnerTorsoPivot.add(pocketSq);

  // Neck + Sculpted Senior Managing Partner Head (Silver-Trimmed Back-Tilted Hair)
  const partnerNeckGeo = registry.track(new THREE.CylinderGeometry(0.056, 0.064, 0.11, 12));
  const partnerNeck = new THREE.Mesh(partnerNeckGeo, handSkinPartnerMat);
  partnerNeck.position.set(0, 0.60, 0.01);
  partnerTorsoPivot.add(partnerNeck);

  const partnerHeadRig = buildSculptedHead(registry, {
    skinHex: '#eab794',
    hairHex: '#2e2c32',
    silverTemples: true,
    chignonBun: false,
    radius: 0.148,
    blinkOffset: 0.6,
    segs,
  });
  partnerHeadRig.headPivot.position.set(0, 0.74, 0.02);
  partnerTorsoPivot.add(partnerHeadRig.headPivot);

  // Partner LEFT Arm (+X, resting over Glowing M&A Folio)
  const pUpperArmGeo = registry.track(new THREE.CapsuleGeometry(0.054, 0.22, 6, 10));
  const pForearmGeo = registry.track(new THREE.CapsuleGeometry(0.046, 0.22, 6, 10));
  const pCuffGeo = registry.track(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 12));
  const pHandGeo = registry.track(new THREE.SphereGeometry(0.046, 10, 8));

  const partnerLeftShoulder = new THREE.Group();
  partnerLeftShoulder.position.set(0.25, 0.49, 0.02);
  partnerTorsoPivot.add(partnerLeftShoulder);

  const pLeftUpper = new THREE.Mesh(pUpperArmGeo, charcoalSuitMat);
  pLeftUpper.position.set(0, -0.14, 0.06);
  pLeftUpper.rotation.x = -0.38;
  pLeftUpper.castShadow = true;
  partnerLeftShoulder.add(pLeftUpper);

  const partnerLeftElbow = new THREE.Group();
  partnerLeftElbow.position.set(-0.02, -0.25, 0.16);
  partnerLeftShoulder.add(partnerLeftElbow);

  const pLeftForearm = new THREE.Mesh(pForearmGeo, charcoalSuitMat);
  pLeftForearm.rotation.x = Math.PI / 2 - 0.14;
  pLeftForearm.position.set(-0.03, 0.01, 0.14);
  partnerLeftElbow.add(pLeftForearm);

  const pLeftCuff = new THREE.Mesh(pCuffGeo, ivoryShirtMat);
  pLeftCuff.rotation.x = Math.PI / 2;
  pLeftCuff.position.set(-0.05, 0.02, 0.26);
  partnerLeftElbow.add(pLeftCuff);

  const pLeftHand = new THREE.Mesh(pHandGeo, handSkinPartnerMat);
  pLeftHand.scale.set(1.0, 0.68, 1.25);
  pLeftHand.position.set(-0.06, 0.02, 0.31);
  partnerLeftElbow.add(pLeftHand);

  // Partner RIGHT Arm (-X, gripping Gleaming Walnut-and-Brass Judicial Gavel over Sounding Block!)
  const partnerRightShoulder = new THREE.Group();
  partnerRightShoulder.position.set(-0.25, 0.49, 0.02);
  partnerTorsoPivot.add(partnerRightShoulder);

  const pRightUpper = new THREE.Mesh(pUpperArmGeo, charcoalSuitMat);
  pRightUpper.position.set(-0.03, -0.14, 0.08);
  pRightUpper.rotation.x = -0.46;
  pRightUpper.castShadow = true;
  partnerRightShoulder.add(pRightUpper);

  const partnerRightElbow = new THREE.Group();
  partnerRightElbow.position.set(-0.07, -0.24, 0.19);
  partnerRightShoulder.add(partnerRightElbow);

  const pRightForearm = new THREE.Mesh(pForearmGeo, charcoalSuitMat);
  pRightForearm.rotation.x = Math.PI / 2 - 0.12;
  pRightForearm.position.set(-0.02, 0.01, 0.14);
  partnerRightElbow.add(pRightForearm);

  const pRightCuff = new THREE.Mesh(pCuffGeo, ivoryShirtMat);
  pRightCuff.rotation.x = Math.PI / 2;
  pRightCuff.position.set(-0.02, 0.02, 0.26);
  partnerRightElbow.add(pRightCuff);

  const pRightHand = new THREE.Mesh(pHandGeo, handSkinPartnerMat);
  pRightHand.scale.set(0.95, 0.86, 1.12);
  pRightHand.position.set(-0.02, 0.02, 0.31);
  partnerRightElbow.add(pRightHand);

  // Gleaming Walnut-and-Brass Judicial Gavel gripped cleanly in Partner's Right Hand
  const gavelGroup = new THREE.Group();
  gavelGroup.position.set(-0.02, 0.03, 0.31);
  partnerRightElbow.add(gavelGroup);

  const gavelHandleGeo = registry.track(new THREE.CylinderGeometry(0.015, 0.018, 0.27, 10));
  const gavelHandle = new THREE.Mesh(gavelHandleGeo, mahoganyMat);
  gavelHandle.rotation.x = Math.PI / 2;
  gavelHandle.position.set(0, 0, 0.09);
  gavelGroup.add(gavelHandle);

  const gavelFerruleGeo = registry.track(new THREE.CylinderGeometry(0.020, 0.020, 0.030, 12));
  const gavelFerrule = new THREE.Mesh(gavelFerruleGeo, brassMat);
  gavelFerrule.rotation.x = Math.PI / 2;
  gavelFerrule.position.set(0, 0, 0.16);
  gavelGroup.add(gavelFerrule);

  const gavelHeadGeo = registry.track(new THREE.CylinderGeometry(0.048, 0.048, 0.155, 16));
  const gavelHead = new THREE.Mesh(gavelHeadGeo, darkWalnutMat);
  gavelHead.position.set(0, 0, 0.21);
  gavelHead.castShadow = true;
  gavelGroup.add(gavelHead);

  const gavelCapGeo = registry.track(new THREE.CylinderGeometry(0.051, 0.051, 0.022, 16));
  for (const gy of [-0.072, 0.072] as const) {
    const cap = new THREE.Mesh(gavelCapGeo, brassMat);
    cap.position.set(0, gy, 0.21);
    gavelGroup.add(cap);
  }
  const gavelCenterBandGeo = registry.track(new THREE.CylinderGeometry(0.050, 0.050, 0.024, 16));
  const gavelCenterBand = new THREE.Mesh(gavelCenterBandGeo, brassMat);
  gavelCenterBand.position.set(0, 0, 0.21);
  gavelGroup.add(gavelCenterBand);

  // -------------------------------------------------------------------------
  // 4. Animated Brass Scales of Justice + Clause Verification Rings + Case Seal
  //    Mounted on Right Wing of Grand Mahogany Conference Desk
  // -------------------------------------------------------------------------
  const scalesGroup = new THREE.Group();
  scalesGroup.position.set(0.86, 0.78, -0.05);
  deskGroup.add(scalesGroup);

  const scalesPlinthGeo = registry.track(new THREE.CylinderGeometry(0.11, 0.155, 0.055, 20));
  const scalesPlinth = new THREE.Mesh(scalesPlinthGeo, brassMat);
  scalesPlinth.position.set(0, 0.028, 0);
  scalesPlinth.castShadow = true;
  scalesGroup.add(scalesPlinth);

  const scalesColGeo = registry.track(new THREE.CylinderGeometry(0.022, 0.036, 0.56, 16));
  const scalesCol = new THREE.Mesh(scalesColGeo, brassMat);
  scalesCol.position.set(0, 0.32, 0);
  scalesCol.castShadow = true;
  scalesGroup.add(scalesCol);

  const scalesFinialGeo = registry.track(new THREE.SphereGeometry(0.044, 14, 12));
  const scalesFinial = new THREE.Mesh(scalesFinialGeo, brassMat);
  scalesFinial.position.set(0, 0.63, 0);
  scalesGroup.add(scalesFinial);

  const scalesBeamPivot = new THREE.Group();
  scalesBeamPivot.position.set(0, 0.56, 0);
  scalesGroup.add(scalesBeamPivot);

  const scalesBeamGeo = registry.track(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 12));
  scalesBeamGeo.rotateZ(Math.PI / 2);
  const scalesBeam = new THREE.Mesh(scalesBeamGeo, brassMat);
  scalesBeamPivot.add(scalesBeam);

  // Twin Hanging Brass Pans (counter-rotated every frame to hang vertically!)
  const rodGeo = registry.track(new THREE.CylinderGeometry(0.004, 0.004, 0.25, 6));
  const panGeo = registry.track(
    new THREE.SphereGeometry(0.105, 16, 10, 0, Math.PI * 2, Math.PI * 0.64, Math.PI * 0.36),
  );
  const gemGeo = registry.track(new THREE.OctahedronGeometry(0.038, 0));

  const leftGemMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#e5b856',
      emissive: '#f5c75c',
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.35,
    }),
  );
  const rightGemMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#5fa4f5',
      emissive: '#60a5fa',
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.35,
    }),
  );

  const buildScalePan = (xPos: number, gemMat: THREE.Material): THREE.Group => {
    const panPivot = new THREE.Group();
    panPivot.position.set(xPos, 0, 0);
    scalesBeamPivot.add(panPivot);

    for (let k = 0; k < 3; k += 1) {
      const ang = (k * Math.PI * 2) / 3;
      const rod = new THREE.Mesh(rodGeo, brassMat);
      rod.position.set(Math.cos(ang) * 0.044, -0.125, Math.sin(ang) * 0.044);
      rod.rotation.z = Math.cos(ang) * 0.28;
      rod.rotation.x = -Math.sin(ang) * 0.28;
      panPivot.add(rod);
    }

    const dish = new THREE.Mesh(panGeo, brassMat);
    dish.position.set(0, -0.16, 0);
    panPivot.add(dish);

    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.set(0, -0.225, 0);
    panPivot.add(gem);

    return panPivot;
  };

  const leftPanPivot = buildScalePan(-0.29, leftGemMat);
  const rightPanPivot = buildScalePan(0.29, rightGemMat);

  // Floating Translucent Clause Verification Rings & Holographic Case Seal (opacity <= 0.48 -> zero LOS occlusion, rich burnished-gold Daylight legibility!)
  const holoGroup = new THREE.Group();
  holoGroup.position.set(0, 0.84, 0);
  scalesGroup.add(holoGroup);

  const ringMatOuter = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#c2881e',
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  );
  const outerRingGeo = registry.track(new THREE.TorusGeometry(0.46, 0.016, 8, isSwiftShader ? 32 : 48));
  const outerRingMesh = new THREE.Mesh(outerRingGeo, ringMatOuter);
  outerRingMesh.rotation.x = Math.PI / 2 - 0.34;
  holoGroup.add(outerRingMesh);

  const ringMatInner = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#d9a132',
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }),
  );
  const innerRingGroup = new THREE.Group();
  innerRingGroup.rotation.x = Math.PI / 2 - 0.24;
  holoGroup.add(innerRingGroup);

  const innerRingGeo = registry.track(new THREE.TorusGeometry(0.31, 0.013, 8, isSwiftShader ? 28 : 40));
  innerRingGroup.add(new THREE.Mesh(innerRingGeo, ringMatInner));

  const tickGeo = registry.track(new THREE.BoxGeometry(0.022, 0.066, 0.012));
  for (let i = 0; i < 8; i += 1) {
    const ang = (i * Math.PI * 2) / 8;
    const tick = new THREE.Mesh(tickGeo, ringMatInner);
    tick.position.set(Math.cos(ang) * 0.31, Math.sin(ang) * 0.31, 0);
    tick.rotation.z = ang + Math.PI / 2;
    innerRingGroup.add(tick);
  }

  // Sweeping Clause-Audit Calibration Ring rising/falling smoothly over the Scales & Table
  const scanRingMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#b87d14',
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
  );
  const scanRingGeo = registry.track(new THREE.TorusGeometry(0.42, 0.014, 8, isSwiftShader ? 28 : 40));
  scanRingGeo.rotateX(Math.PI / 2);
  const scanRingMesh = new THREE.Mesh(scanRingGeo, scanRingMat);
  scanRingMesh.position.set(0, -0.35, 0);
  holoGroup.add(scanRingMesh);

  // Rotating Clause-Audit Scan Beam (warm burnished-gold light curtain over conference table)
  const auditBeamTex = createAuditBeamTexture(registry);
  const auditBeamMat = registry.track(
    new THREE.MeshBasicMaterial({
      map: auditBeamTex,
      color: '#d69c2c',
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const auditBeamGeo = registry.track(
    new THREE.CylinderGeometry(0.16, 0.56, 0.82, isSwiftShader ? 18 : 28, 1, true),
  );
  const auditBeamMesh = new THREE.Mesh(auditBeamGeo, auditBeamMat);
  auditBeamMesh.position.set(0, -0.36, 0);
  holoGroup.add(auditBeamMesh);

  // Holographic Case Seal Medallion (blooms crisply above scales during Clause Audit & Final Award!)
  const sealTex = createHolographicCaseSealTexture(registry);
  const sealMat = registry.track(
    new THREE.MeshBasicMaterial({
      map: sealTex,
      color: '#ffffff',
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const sealGeo = registry.track(new THREE.PlaneGeometry(0.60, 0.60));
  const sealMesh = new THREE.Mesh(sealGeo, sealMat);
  sealMesh.position.set(0, 0.22, 0.04);
  sealMesh.rotation.y = -0.14; // face front camera directly
  holoGroup.add(sealMesh);

  // -------------------------------------------------------------------------
  // 5. Illuminated Evidence Lectern (Right-Center Foreground)
  // -------------------------------------------------------------------------
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(1.42, 0.016, 2.92);
  lecternGroup.rotation.y = -0.34;
  root.add(lecternGroup);

  const lecternBaseGeo = registry.track(new THREE.BoxGeometry(0.54, 0.06, 0.44));
  const lecternBase = new THREE.Mesh(lecternBaseGeo, bronzeMat);
  lecternBase.position.set(0, 0.03, 0);
  lecternBase.receiveShadow = true;
  lecternGroup.add(lecternBase);

  const lecternColGeo = registry.track(
    normalizeWorldBoxUVs(new THREE.BoxGeometry(0.24, 0.96, 0.22), 0.55),
  );
  const lecternCol = new THREE.Mesh(lecternColGeo, mahoganyMat);
  lecternCol.position.set(0, 0.54, 0);
  lecternCol.castShadow = true;
  lecternGroup.add(lecternCol);

  const lecternStripGeo = registry.track(new THREE.BoxGeometry(0.05, 0.88, 0.24));
  const lecternStrip = new THREE.Mesh(lecternStripGeo, brassMat);
  lecternStrip.position.set(0, 0.54, 0);
  lecternGroup.add(lecternStrip);

  const lecternTopGeo = registry.track(new THREE.BoxGeometry(0.66, 0.048, 0.46));
  const lecternTop = new THREE.Mesh(lecternTopGeo, mahoganyMat);
  lecternTop.position.set(0, 1.04, 0);
  lecternTop.rotation.x = 0.34;
  lecternTop.castShadow = true;
  lecternGroup.add(lecternTop);

  const lecternTex = createBriefFolioTexture(
    registry,
    'EXHIBIT DECK · ART. 23',
    'DECREE 13 PDPD · CLAUSE 14.2',
  );
  const lecternScreenMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: lecternTex,
      emissive: '#ffe099',
      emissiveMap: lecternTex,
      emissiveIntensity: 0.48,
      roughness: 0.30,
      metalness: 0.06,
    }),
  );
  const lecternScreenGeo = registry.track(new THREE.PlaneGeometry(0.58, 0.38));
  const lecternScreen = new THREE.Mesh(lecternScreenGeo, lecternScreenMat);
  lecternScreen.position.set(0, 1.072, 0.01);
  lecternScreen.rotation.x = -Math.PI / 2 + 0.34;
  lecternGroup.add(lecternScreen);

  // Floating translucent golden exhibit frame hovering gently above the lectern
  const lecternHoloMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#c88d22',
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const lecternHoloGeo = registry.track(new THREE.RingGeometry(0.15, 0.20, 24));
  const lecternHolo = new THREE.Mesh(lecternHoloGeo, lecternHoloMat);
  lecternHolo.position.set(0, 1.32, 0.02);
  lecternGroup.add(lecternHolo);

  // -------------------------------------------------------------------------
  // 6. 3D Senior Associate / Opposing Counsel standing beside Evidence Lectern
  //    Tailored Navy Blazer, Leather Case Folio & Expressive Gesturing Arm
  // -------------------------------------------------------------------------
  const associateRoot = new THREE.Group();
  associateRoot.position.set(2.06, 0.016, 2.66);
  associateRoot.rotation.y = -0.56;
  root.add(associateRoot);

  // Poised Trial-Advocate Contrapposto Stance (Tailored Navy Trousers & Polished Shoes)
  const aLegGeo = registry.track(new THREE.CylinderGeometry(0.068, 0.056, 0.80, 12));
  const aShoeGeo = registry.track(new THREE.BoxGeometry(0.098, 0.068, 0.21));
  for (const side of [-1, 1] as const) {
    const legZ = side === -1 ? 0.036 : -0.028;
    const leg = new THREE.Mesh(aLegGeo, navyBlazerMat);
    leg.position.set(side * 0.092, 0.44, legZ);
    leg.rotation.x = side === -1 ? -0.05 : 0.04;
    leg.castShadow = true;
    associateRoot.add(leg);

    const shoe = new THREE.Mesh(aShoeGeo, oxfordShoeMat);
    shoe.position.set(side * 0.094, 0.034, legZ + 0.055);
    shoe.rotation.y = side * 0.12;
    associateRoot.add(shoe);
  }

  // Pelvis / Blazer Skirt Hem
  const aHipGeo = registry.track(new THREE.CylinderGeometry(0.175, 0.195, 0.20, segs));
  const aHip = new THREE.Mesh(aHipGeo, navyBlazerMat);
  aHip.scale.set(1.06, 1.0, 0.68);
  aHip.position.set(0, 0.88, 0);
  associateRoot.add(aHip);

  // Articulated Upper Torso (Tailored Navy Blazer + Crisp Ivory Blouse + Gold Lapel Pin)
  const associateTorsoPivot = new THREE.Group();
  associateTorsoPivot.position.set(0, 0.94, 0);
  associateRoot.add(associateTorsoPivot);

  const aTorsoGeo = registry.track(new THREE.CylinderGeometry(0.205, 0.165, 0.48, segs));
  const aTorso = new THREE.Mesh(aTorsoGeo, navyBlazerMat);
  aTorso.scale.set(1.08, 1.0, 0.66);
  aTorso.position.set(0, 0.25, 0);
  aTorso.castShadow = true;
  associateTorsoPivot.add(aTorso);

  const aShouldersGeo = registry.track(new THREE.CapsuleGeometry(0.082, 0.33, 8, 12));
  const aShoulders = new THREE.Mesh(aShouldersGeo, navyBlazerMat);
  aShoulders.rotation.z = Math.PI / 2;
  aShoulders.scale.set(1.0, 1.0, 0.76);
  aShoulders.position.set(0, 0.46, 0);
  aShoulders.castShadow = true;
  associateTorsoPivot.add(aShoulders);

  const aBlouseGeo = registry.track(new THREE.ConeGeometry(0.095, 0.28, 4));
  const aBlouse = new THREE.Mesh(aBlouseGeo, ivoryShirtMat);
  aBlouse.rotation.x = Math.PI;
  aBlouse.rotation.y = Math.PI / 4;
  aBlouse.scale.set(1.0, 1.0, 0.30);
  aBlouse.position.set(0, 0.37, 0.106);
  associateTorsoPivot.add(aBlouse);

  const aLapelGeo = registry.track(new THREE.BoxGeometry(0.056, 0.27, 0.022));
  for (const side of [-1, 1] as const) {
    const lapel = new THREE.Mesh(aLapelGeo, navyLapelMat);
    lapel.position.set(side * 0.076, 0.36, 0.114);
    lapel.rotation.z = -side * 0.22;
    lapel.rotation.y = side * 0.20;
    associateTorsoPivot.add(lapel);
  }

  // Champagne-Gold Lapel Pin
  const pinGeo = registry.track(new THREE.SphereGeometry(0.016, 10, 8));
  const pin = new THREE.Mesh(pinGeo, brassMat);
  pin.position.set(0.096, 0.41, 0.128);
  associateTorsoPivot.add(pin);

  // Neck + Expressive Sculpted Associate Head (Back-Tilted Chestnut Hair + Low Chignon)
  const aNeckGeo = registry.track(new THREE.CylinderGeometry(0.048, 0.056, 0.10, 12));
  const aNeck = new THREE.Mesh(aNeckGeo, handSkinAssociateMat);
  aNeck.position.set(0, 0.55, 0.01);
  associateTorsoPivot.add(aNeck);

  const associateHeadRig = buildSculptedHead(registry, {
    skinHex: '#ecc09d',
    hairHex: '#3e271c',
    silverTemples: false,
    chignonBun: true,
    radius: 0.142,
    blinkOffset: 2.35,
    segs,
  });
  associateHeadRig.headPivot.position.set(0, 0.69, 0.015);
  associateTorsoPivot.add(associateHeadRig.headPivot);

  // Associate LEFT Arm (+X, outer side cradling Leather Case Folio!)
  const aUpperGeo = registry.track(new THREE.CapsuleGeometry(0.046, 0.22, 6, 10));
  const aForearmGeo = registry.track(new THREE.CapsuleGeometry(0.040, 0.21, 6, 10));
  const aHandGeo = registry.track(new THREE.SphereGeometry(0.042, 10, 8));

  const associateLeftShoulder = new THREE.Group();
  associateLeftShoulder.position.set(0.22, 0.44, 0.01);
  associateTorsoPivot.add(associateLeftShoulder);

  const aLeftUpper = new THREE.Mesh(aUpperGeo, navyBlazerMat);
  aLeftUpper.position.set(0.01, -0.14, 0.04);
  aLeftUpper.rotation.x = -0.26;
  aLeftUpper.castShadow = true;
  associateLeftShoulder.add(aLeftUpper);

  const associateLeftElbow = new THREE.Group();
  associateLeftElbow.position.set(0.01, -0.26, 0.11);
  associateLeftShoulder.add(associateLeftElbow);

  const aLeftForearm = new THREE.Mesh(aForearmGeo, navyBlazerMat);
  aLeftForearm.rotation.x = Math.PI / 2 - 0.30;
  aLeftForearm.position.set(-0.04, 0.04, 0.12);
  associateLeftElbow.add(aLeftForearm);

  const aLeftHand = new THREE.Mesh(aHandGeo, handSkinAssociateMat);
  aLeftHand.position.set(-0.07, 0.07, 0.23);
  associateLeftElbow.add(aLeftHand);

  // Burgundy-Leather Case Folio with Crisp White Exhibit Sheets held in Left Arm
  const caseFolioGroup = new THREE.Group();
  caseFolioGroup.position.set(-0.06, 0.10, 0.25);
  caseFolioGroup.rotation.set(0.55, -0.24, 0.18);
  associateLeftElbow.add(caseFolioGroup);

  const cFolioCoverGeo = registry.track(new THREE.BoxGeometry(0.28, 0.36, 0.026));
  caseFolioGroup.add(new THREE.Mesh(cFolioCoverGeo, oxbloodLeatherMat));

  const cFolioSheetGeo = registry.track(new THREE.BoxGeometry(0.24, 0.32, 0.032));
  caseFolioGroup.add(new THREE.Mesh(cFolioSheetGeo, ivoryShirtMat));

  const cFolioClaspGeo = registry.track(new THREE.BoxGeometry(0.034, 0.09, 0.038));
  const cFolioClasp = new THREE.Mesh(cFolioClaspGeo, brassMat);
  cFolioClasp.position.set(0.125, 0, 0);
  caseFolioGroup.add(cFolioClasp);

  // Associate RIGHT Arm (-X, inner side gesturing toward Clause Verification Rings & Scales!)
  const associateRightShoulder = new THREE.Group();
  associateRightShoulder.position.set(-0.22, 0.44, 0.01);
  associateTorsoPivot.add(associateRightShoulder);

  const aRightUpper = new THREE.Mesh(aUpperGeo, navyBlazerMat);
  aRightUpper.position.set(-0.02, -0.14, 0.04);
  aRightUpper.rotation.x = -0.24;
  aRightUpper.castShadow = true;
  associateRightShoulder.add(aRightUpper);

  const associateRightElbow = new THREE.Group();
  associateRightElbow.position.set(-0.03, -0.26, 0.10);
  associateRightShoulder.add(associateRightElbow);

  const aRightForearm = new THREE.Mesh(aForearmGeo, navyBlazerMat);
  aRightForearm.rotation.x = Math.PI / 2 - 0.12;
  aRightForearm.position.set(-0.02, 0.02, 0.13);
  associateRightElbow.add(aRightForearm);

  const aRightHand = new THREE.Mesh(aHandGeo, handSkinAssociateMat);
  aRightHand.scale.set(0.95, 0.65, 1.32);
  aRightHand.position.set(-0.02, 0.03, 0.25);
  associateRightElbow.add(aRightHand);

  // -------------------------------------------------------------------------
  // 7. Pre-Allocated Translucent Exhibit Telemetry Arcs & Data Packets
  // -------------------------------------------------------------------------
  const arcCurve1 = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(1.38, 1.24, 2.86),
    new THREE.Vector3(0.76, 1.82, 2.74),
    new THREE.Vector3(0.04, 1.66, 2.66),
  );
  const arcCurve2 = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.04, 1.66, 2.66),
    new THREE.Vector3(-0.46, 1.56, 2.72),
    new THREE.Vector3(-0.98, 0.90, 2.88),
  );

  const arcMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#c88d22',
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  for (const curve of [arcCurve1, arcCurve2]) {
    const tubeGeo = registry.track(new THREE.TubeGeometry(curve, 20, 0.009, 6, false));
    root.add(new THREE.Mesh(tubeGeo, arcMat));
  }

  // Pre-sampled curve tables (zero allocations inside update!)
  const ARC_SAMPLES = 48;
  const arcPts1: THREE.Vector3[] = [];
  const arcPts2: THREE.Vector3[] = [];
  for (let i = 0; i <= ARC_SAMPLES; i += 1) {
    const u = i / ARC_SAMPLES;
    arcPts1.push(arcCurve1.getPoint(u));
    arcPts2.push(arcCurve2.getPoint(u));
  }

  const packetMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#e6ae36',
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  const packetGeo = registry.track(new THREE.SphereGeometry(0.028, 8, 8));
  const packets: Array<{ mesh: THREE.Mesh; pts: THREE.Vector3[]; offset: number }> = [];
  for (let i = 0; i < 6; i += 1) {
    const mesh = new THREE.Mesh(packetGeo, packetMat);
    root.add(mesh);
    packets.push({
      mesh,
      pts: i < 3 ? arcPts1 : arcPts2,
      offset: (i % 3) / 3,
    });
  }

  // -------------------------------------------------------------------------
  // Stateful Smooth Rig Interpolation & Lighting/Alert Sync
  // -------------------------------------------------------------------------
  let eveningFactor = 0;
  let alertFactor = 0;
  let ringAngle = 0;
  let packetPhase = 0;

  // Smoothed continuous values so phase transitions feel silk-smooth (zero snap!)
  let curPartnerTorsoPitch = 0.10;
  let curPartnerTorsoYaw = 0;
  let curPartnerHeadYaw = 0;
  let curPartnerHeadPitch = 0.12;
  let curPartnerGavelSwing = 0.12;
  let curAssocTorsoYaw = 0;
  let curAssocTorsoLean = 0.04;
  let curAssocHeadYaw = 0.12;
  let curAssocHeadPitch = 0.04;
  let curAssocArmRaise = 0.26;
  let curAssocArmSweep = 0;
  let curAssocForearmBend = 0.40;
  let curAssocFolioTilt = 0.16;
  let curScalesTilt = 0;
  let curAuditBeamOpacity = 0.16;
  let curSealBloom = 0.12;
  let curRingScale = 1.0;

  const goldDayColor = new THREE.Color('#c2881e');
  const goldEveColor = new THREE.Color('#ffd875');
  const alertColor = new THREE.Color('#dc2626');
  const tmpColor = new THREE.Color();

  const applyEveningFactor = (ef: number): void => {
    eveningFactor = ef;
    lampShadeMat.emissiveIntensity = 0.38 + 0.56 * ef;
    lampGlowPoolMat.opacity = 0.16 + 0.22 * ef;
  };

  const applyConflictAlert = (af: number): void => {
    alertFactor = af;
  };

  const update = (
    dt: number,
    elapsedSec: number,
    phase: ChambersPhaseId,
    phaseElapsedSec: number,
  ): void => {
    const clampedDt = Math.min(Math.max(dt, 0), 0.05);
    const smoothK = 1 - Math.exp(-7.5 * clampedDt);
    const fastK = 1 - Math.exp(-16.0 * clampedDt);

    const pose = evaluateChambersChoreography(phase, phaseElapsedSec, elapsedSec);

    curPartnerTorsoPitch += (pose.partnerTorsoPitch - curPartnerTorsoPitch) * smoothK;
    curPartnerTorsoYaw += (pose.partnerTorsoYaw - curPartnerTorsoYaw) * smoothK;
    curPartnerHeadYaw += (pose.partnerHeadYaw - curPartnerHeadYaw) * smoothK;
    curPartnerHeadPitch += (pose.partnerHeadPitch - curPartnerHeadPitch) * smoothK;
    curPartnerGavelSwing += (pose.partnerGavelSwing - curPartnerGavelSwing) * fastK;

    curAssocTorsoYaw += (pose.associateTorsoYaw - curAssocTorsoYaw) * smoothK;
    curAssocTorsoLean += (pose.associateTorsoLean - curAssocTorsoLean) * smoothK;
    curAssocHeadYaw += (pose.associateHeadYaw - curAssocHeadYaw) * smoothK;
    curAssocHeadPitch += (pose.associateHeadPitch - curAssocHeadPitch) * smoothK;
    curAssocArmRaise += (pose.associateRightArmRaise - curAssocArmRaise) * smoothK;
    curAssocArmSweep += (pose.associateRightArmSweep - curAssocArmSweep) * smoothK;
    curAssocForearmBend += (pose.associateRightForearmBend - curAssocForearmBend) * smoothK;
    curAssocFolioTilt += (pose.associateLeftFolioTilt - curAssocFolioTilt) * smoothK;

    curScalesTilt += (pose.scalesTiltRad - curScalesTilt) * smoothK;
    curAuditBeamOpacity += (pose.auditBeamOpacity - curAuditBeamOpacity) * smoothK;
    curSealBloom += (pose.sealBloom - curSealBloom) * smoothK;
    curRingScale += (pose.ringExpandScale - curRingScale) * smoothK;

    // 1. Senior Managing Partner transforms
    partnerTorsoPivot.rotation.x = curPartnerTorsoPitch;
    partnerTorsoPivot.rotation.y = curPartnerTorsoYaw;
    partnerTorsoPivot.position.y = 0.56 + pose.partnerBreath * 0.008;

    partnerHeadRig.headPivot.rotation.y = curPartnerHeadYaw;
    partnerHeadRig.headPivot.rotation.x = curPartnerHeadPitch;
    stepHeadBlink(partnerHeadRig, elapsedSec, pose.partnerBrowLift);

    partnerLeftShoulder.rotation.x = -0.18 - pose.partnerLeftArmPitch * 0.25;
    partnerLeftElbow.rotation.x = -0.14 - pose.partnerLeftForearmBend * 0.20;

    // Gavel arm raises smoothly and strikes cleanly onto Sounding Block
    partnerRightShoulder.rotation.x = -0.10 - curPartnerGavelSwing * 0.28;
    partnerRightElbow.rotation.x = 0.04 - curPartnerGavelSwing * 0.88;
    gavelGroup.rotation.x = -0.04 - curPartnerGavelSwing * 0.22;

    // Gavel strike shockwave halo on sounding block
    const impact = Math.max(pose.partnerGavelImpact, pose.sealRingPulse * 0.45);
    gavelImpactRingMat.opacity = impact * (0.48 + 0.22 * eveningFactor);
    const impactScale = 0.9 + (1.0 - Math.min(1, pose.partnerGavelImpact)) * 1.45 + pose.sealRingPulse * 0.35;
    gavelImpactRing.scale.setScalar(impactScale);

    // 2. Senior Associate transforms
    associateTorsoPivot.rotation.y = curAssocTorsoYaw;
    associateTorsoPivot.rotation.x = curAssocTorsoLean;
    associateTorsoPivot.position.y = 0.94 + pose.associateBreath * 0.009;

    associateHeadRig.headPivot.rotation.y = curAssocHeadYaw;
    associateHeadRig.headPivot.rotation.x = curAssocHeadPitch;
    stepHeadBlink(associateHeadRig, elapsedSec, pose.associateBrowLift);

    // Left arm cradling Leather Case Folio
    associateLeftShoulder.rotation.x = -0.14 - curAssocFolioTilt * 0.28;
    caseFolioGroup.rotation.x = 0.48 + curAssocFolioTilt * 0.24;

    // Right arm gesturing gracefully toward Clause Verification Rings & Scales
    associateRightShoulder.rotation.x = -0.24 - curAssocArmRaise * 0.96;
    associateRightShoulder.rotation.z = -0.14 - curAssocArmRaise * 0.34 - curAssocArmSweep * 0.16;
    associateRightShoulder.rotation.y = -0.18 + curAssocArmSweep * 0.30;
    associateRightElbow.rotation.x = -0.16 - curAssocForearmBend * 0.42;

    // 3. Brass Scales of Justice + Gravity-Leveled Hanging Pans
    scalesBeamPivot.rotation.z = curScalesTilt;
    leftPanPivot.rotation.z = -curScalesTilt;
    rightPanPivot.rotation.z = -curScalesTilt;

    // 4. Floating Translucent Clause Verification Rings, Audit Beam & Holographic Case Seal
    ringAngle += clampedDt * pose.ringSpinSpeed;
    outerRingMesh.rotation.z = ringAngle;
    innerRingGroup.rotation.z = -ringAngle * 1.42;
    holoGroup.scale.setScalar(curRingScale);
    holoGroup.position.y = 0.84 + Math.sin(elapsedSec * 1.9) * 0.025;

    tmpColor
      .copy(goldDayColor)
      .lerp(goldEveColor, eveningFactor)
      .lerp(alertColor, alertFactor * 0.65);
    ringMatOuter.color.copy(tmpColor);
    ringMatOuter.opacity = Math.min(0.47, 0.30 + curAuditBeamOpacity * 0.28 + eveningFactor * 0.06);
    ringMatInner.color.copy(tmpColor);
    ringMatInner.opacity = Math.min(0.46, 0.26 + curAuditBeamOpacity * 0.30 + eveningFactor * 0.06);

    // Sweeping horizontal clause-audit calibration ring over the scales & desk
    scanRingMat.color.copy(tmpColor);
    scanRingMat.opacity = Math.min(0.46, Math.max(0, (curAuditBeamOpacity - 0.12) * 0.92));
    scanRingMesh.position.y = -0.46 + (0.5 + 0.5 * Math.sin(elapsedSec * 2.4)) * 0.44;
    const scanRadScale = 0.72 + 0.38 * (0.5 - 0.5 * Math.sin(elapsedSec * 2.4));
    scanRingMesh.scale.setScalar(scanRadScale);

    auditBeamMesh.rotation.y = elapsedSec * 0.85;
    auditBeamMat.color.copy(tmpColor);
    auditBeamMat.opacity = Math.min(0.46, curAuditBeamOpacity * (0.76 + 0.16 * eveningFactor));

    sealMesh.scale.setScalar(0.58 + curSealBloom * 0.56);
    sealMesh.position.y = 0.18 + curSealBloom * 0.18 + Math.sin(elapsedSec * 2.2) * 0.018;
    sealMesh.rotation.z = Math.sin(elapsedSec * 0.65) * 0.08;
    sealMat.opacity = Math.min(0.47, 0.08 + curSealBloom * (0.38 + 0.06 * eveningFactor));

    // Folio & Lectern warm emissive brightness
    folioPagesMat.emissiveIntensity = (0.28 + 0.34 * pose.folioGlow) * (1 + 0.35 * eveningFactor);
    lecternScreenMat.emissiveIntensity = (0.32 + 0.38 * pose.lecternGlow) * (1 + 0.35 * eveningFactor);
    lecternHolo.rotation.z = -elapsedSec * 0.9;
    lecternHolo.position.y = 1.32 + Math.sin(elapsedSec * 2.4) * 0.024;
    lecternHoloMat.color.copy(tmpColor);
    lecternHoloMat.opacity = Math.min(0.44, 0.22 + pose.lecternGlow * 0.22);

    // 5. Exhibit Telemetry Light Packets (zero runtime allocations!)
    packetPhase = (packetPhase + clampedDt * pose.packetSpeed * 0.42) % 1;
    arcMat.color.copy(tmpColor);
    arcMat.opacity = Math.min(0.42, 0.18 + curAuditBeamOpacity * 0.36);
    packetMat.color.copy(tmpColor);
    for (let i = 0; i < packets.length; i += 1) {
      const pk = packets[i];
      const u = (packetPhase + pk.offset) % 1;
      const fIdx = u * ARC_SAMPLES;
      const i0 = Math.floor(fIdx);
      const i1 = Math.min(ARC_SAMPLES, i0 + 1);
      const frac = fIdx - i0;
      pk.mesh.position.lerpVectors(pk.pts[i0], pk.pts[i1], frac);
    }
  };

  return {
    root,
    applyEveningFactor,
    applyConflictAlert,
    update,
  };
}
