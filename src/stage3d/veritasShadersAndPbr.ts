import * as THREE from 'three';

export interface DisposableResource {
  dispose(): void;
}

export class StageDisposableRegistry {
  private readonly items = new Set<DisposableResource>();

  public track<T extends DisposableResource>(res: T): T {
    this.items.add(res);
    return res;
  }

  public trackMany(list: readonly DisposableResource[]): void {
    for (const item of list) {
      this.items.add(item);
    }
  }

  public disposeAll(): void {
    for (const item of this.items) {
      item.dispose();
    }
    this.items.clear();
  }
}

export interface PbrMaterialMaps {
  readonly map: THREE.DataTexture;
  readonly normalMap: THREE.DataTexture;
  readonly roughnessMap: THREE.DataTexture;
  readonly aoMap?: THREE.DataTexture;
  readonly metalnessMap?: THREE.DataTexture;
}

export interface ChambersTextureBundle {
  readonly carrara: PbrMaterialMaps;
  readonly travertineFloor: PbrMaterialMaps;
  readonly flutedBronze: PbrMaterialMaps;
  readonly champagneGold: PbrMaterialMaps;
  readonly walnutWood: PbrMaterialMaps;
  readonly signboardMap: THREE.Texture;
  readonly signboardEmissive: THREE.Texture;
}

// ---------------------------------------------------------------------------
// Rule 2: World-Space Box/Planar UV Normalization (Zero radial streaks/stripes)
// ---------------------------------------------------------------------------
export function normalizeWorldBoxUVs(
  geometry: THREE.BufferGeometry,
  uvScale = 0.48,
): THREE.BufferGeometry {
  geometry.computeVertexNormals();
  const pos = geometry.getAttribute('position');
  const norm = geometry.getAttribute('normal');
  if (!pos || !norm) return geometry;

  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.abs(norm.getX(i));
    const ay = Math.abs(norm.getY(i));
    const az = Math.abs(norm.getZ(i));

    let u = 0;
    let v = 0;
    if (ay >= ax && ay >= az) {
      u = x * uvScale;
      v = z * uvScale;
    } else if (ax >= ay && ax >= az) {
      u = z * uvScale;
      v = y * uvScale;
    } else {
      u = x * uvScale;
      v = y * uvScale;
    }
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('uv2', new THREE.BufferAttribute(uvs.slice(), 2));
  return geometry;
}

// ---------------------------------------------------------------------------
// Deterministic Seeded Periodic Noise & Sobel Normal Builder (Rule 2 capped)
// ---------------------------------------------------------------------------
function hash2D(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function vnoisePeriodic(u: number, v: number, period: number, seed: number): number {
  const fx = u * period;
  const fy = v * period;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fade(fx - x0);
  const ty = fade(fy - y0);
  const a = hash2D(x0, y0, period, seed);
  const b = hash2D(x0 + 1, y0, period, seed);
  const c = hash2D(x0, y0 + 1, period, seed);
  const d = hash2D(x0 + 1, y0 + 1, period, seed);
  return a + (b - a) * tx + (c - a + (a - b - c + d) * tx) * ty;
}

function fbmPeriodic(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let i = 0; i < octaves; i += 1) {
    sum += amp * vnoisePeriodic(u, v, freq, seed + i * 89);
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return norm > 0 ? sum / norm : 0;
}

function clampByte(v: number): number {
  const n = Math.round(v * 255);
  return n < 0 ? 0 : n > 255 ? 255 : n;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function buildSobelNormal(
  height: Float32Array,
  size: number,
  strength: number, // Rule 2: strictly <= 0.65
): Uint8Array<ArrayBuffer> {
  const cappedStrength = Math.min(0.55, Math.max(0.05, strength));
  const out = new Uint8Array(new ArrayBuffer(size * size * 4));
  const mask = size - 1;
  const s = (x: number, y: number): number => height[((y & mask) * size) + (x & mask)];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const tl = s(x - 1, y - 1);
      const t = s(x, y - 1);
      const tr = s(x + 1, y - 1);
      const l = s(x - 1, y);
      const r = s(x + 1, y);
      const bl = s(x - 1, y + 1);
      const b = s(x, y + 1);
      const br = s(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * cappedStrength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * cappedStrength;
      const invLen = 1 / Math.hypot(-dx, -dy, 1);
      const idx = (y * size + x) * 4;
      out[idx] = clampByte(-dx * invLen * 0.5 + 0.5);
      out[idx + 1] = clampByte(-dy * invLen * 0.5 + 0.5);
      out[idx + 2] = clampByte(invLen * 0.5 + 0.5);
      out[idx + 3] = 255;
    }
  }
  return out;
}

function makeDataTex(
  rgba: Uint8Array<ArrayBuffer>,
  size: number,
  colorSpace: THREE.ColorSpace,
  rx: number,
  ry: number,
  registry: StageDisposableRegistry,
): THREE.DataTexture {
  const tex = new THREE.DataTexture(rgba, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return registry.track(tex);
}

export function createChambersTextureBundle(
  registry: StageDisposableRegistry,
  isSwiftShader = false,
): ChambersTextureBundle {
  const size = isSwiftShader ? 128 : 256;

  // 1. Honed Carrara Calacatta Marble (4 maps: map, normal, roughness, ao)
  const cAlb = new Uint8Array(new ArrayBuffer(size * size * 4));
  const cRgh = new Uint8Array(new ArrayBuffer(size * size * 4));
  const cAo = new Uint8Array(new ArrayBuffer(size * size * 4));
  const cHgt = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const warp = fbmPeriodic(u, v, 4, 3, 101);
      const veinWave = Math.abs(Math.sin((u * 1.4 + v * 1.1 + warp * 0.85) * Math.PI * 2));
      const vein = Math.pow(1 - veinWave, 7.5);
      const goldVein = Math.pow(1 - Math.abs(Math.sin((u * 2.2 - v * 1.6 + warp * 1.1) * Math.PI)), 14);
      const idx = (y * size + x) * 4;

      const r = clamp01(0.965 - vein * 0.16 + goldVein * 0.02);
      const g = clamp01(0.952 - vein * 0.165 - goldVein * 0.03);
      const b = clamp01(0.925 - vein * 0.15 - goldVein * 0.09);
      cAlb[idx] = clampByte(r);
      cAlb[idx + 1] = clampByte(g);
      cAlb[idx + 2] = clampByte(b);
      cAlb[idx + 3] = 255;

      const rb = clampByte(clamp01(0.24 + vein * 0.12));
      cRgh[idx] = rb;
      cRgh[idx + 1] = rb;
      cRgh[idx + 2] = rb;
      cRgh[idx + 3] = 255;

      const ab = clampByte(clamp01(0.98 - vein * 0.08));
      cAo[idx] = ab;
      cAo[idx + 1] = ab;
      cAo[idx + 2] = ab;
      cAo[idx + 3] = 255;

      cHgt[y * size + x] = 0.55 - vein * 0.14;
    }
  }
  const carrara: PbrMaterialMaps = {
    map: makeDataTex(cAlb, size, THREE.SRGBColorSpace, 1, 1, registry),
    normalMap: makeDataTex(buildSobelNormal(cHgt, size, 0.42), size, THREE.NoColorSpace, 1, 1, registry),
    roughnessMap: makeDataTex(cRgh, size, THREE.NoColorSpace, 1, 1, registry),
    aoMap: makeDataTex(cAo, size, THREE.NoColorSpace, 1, 1, registry),
  };

  // 2. Gallery Travertine Floor with Brass Ashlar Joints (4 maps)
  const tAlb = new Uint8Array(new ArrayBuffer(size * size * 4));
  const tRgh = new Uint8Array(new ArrayBuffer(size * size * 4));
  const tAo = new Uint8Array(new ArrayBuffer(size * size * 4));
  const tHgt = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const strata = fbmPeriodic(u, v, 6, 3, 211);
      const tileU = (u * 2) % 1;
      const tileV = (v * 2) % 1;
      const isJoint = tileU < 0.014 || tileV < 0.014;
      const idx = (y * size + x) * 4;
      if (isJoint) {
        tAlb[idx] = clampByte(0.68);
        tAlb[idx + 1] = clampByte(0.53);
        tAlb[idx + 2] = clampByte(0.28);
      } else {
        tAlb[idx] = clampByte(lerp(0.88, 0.95, strata));
        tAlb[idx + 1] = clampByte(lerp(0.85, 0.92, strata));
        tAlb[idx + 2] = clampByte(lerp(0.79, 0.87, strata));
      }
      tAlb[idx + 3] = 255;
      const rb = clampByte(isJoint ? 0.28 : lerp(0.32, 0.44, 1 - strata));
      tRgh[idx] = rb;
      tRgh[idx + 1] = rb;
      tRgh[idx + 2] = rb;
      tRgh[idx + 3] = 255;
      const ab = clampByte(isJoint ? 0.84 : 0.98);
      tAo[idx] = ab;
      tAo[idx + 1] = ab;
      tAo[idx + 2] = ab;
      tAo[idx + 3] = 255;
      tHgt[y * size + x] = isJoint ? 0.36 : 0.55 + (strata - 0.5) * 0.12;
    }
  }
  const travertineFloor: PbrMaterialMaps = {
    map: makeDataTex(tAlb, size, THREE.SRGBColorSpace, 3, 3, registry),
    normalMap: makeDataTex(buildSobelNormal(tHgt, size, 0.45), size, THREE.NoColorSpace, 3, 3, registry),
    roughnessMap: makeDataTex(tRgh, size, THREE.NoColorSpace, 3, 3, registry),
    aoMap: makeDataTex(tAo, size, THREE.NoColorSpace, 3, 3, registry),
  };

  // 3. Satin Fluted Architectural Bronze (#9A7238) (4 maps)
  const bAlb = new Uint8Array(new ArrayBuffer(size * size * 4));
  const bRgh = new Uint8Array(new ArrayBuffer(size * size * 4));
  const bMet = new Uint8Array(new ArrayBuffer(size * size * 4));
  const bHgt = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const brush = fbmPeriodic(u * 8, v * 0.5, 8, 3, 307);
      const flute = 0.5 + 0.5 * Math.cos(u * 18 * Math.PI * 2);
      const shade = 0.88 + brush * 0.16 + (flute - 0.5) * 0.1;
      const idx = (y * size + x) * 4;
      bAlb[idx] = clampByte(0.62 * shade);
      bAlb[idx + 1] = clampByte(0.46 * shade);
      bAlb[idx + 2] = clampByte(0.24 * shade);
      bAlb[idx + 3] = 255;
      const rb = clampByte(clamp01(0.27 + (1 - flute) * 0.08 + (brush - 0.5) * 0.08));
      bRgh[idx] = rb;
      bRgh[idx + 1] = rb;
      bRgh[idx + 2] = rb;
      bRgh[idx + 3] = 255;
      const mb = clampByte(0.9);
      bMet[idx] = mb;
      bMet[idx + 1] = mb;
      bMet[idx + 2] = mb;
      bMet[idx + 3] = 255;
      bHgt[y * size + x] = 0.48 + flute * 0.28 + (brush - 0.5) * 0.08;
    }
  }
  const flutedBronze: PbrMaterialMaps = {
    map: makeDataTex(bAlb, size, THREE.SRGBColorSpace, 1, 1, registry),
    normalMap: makeDataTex(buildSobelNormal(bHgt, size, 0.48), size, THREE.NoColorSpace, 1, 1, registry),
    roughnessMap: makeDataTex(bRgh, size, THREE.NoColorSpace, 1, 1, registry),
    metalnessMap: makeDataTex(bMet, size, THREE.NoColorSpace, 1, 1, registry),
  };

  // 4. Burnished Champagne Gold (#C89B3C) (4 maps)
  const gAlb = new Uint8Array(new ArrayBuffer(size * size * 4));
  const gRgh = new Uint8Array(new ArrayBuffer(size * size * 4));
  const gMet = new Uint8Array(new ArrayBuffer(size * size * 4));
  const gHgt = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const grain = fbmPeriodic(u * 10, v, 8, 3, 409);
      const shade = 0.9 + grain * 0.14;
      const idx = (y * size + x) * 4;
      gAlb[idx] = clampByte(0.84 * shade);
      gAlb[idx + 1] = clampByte(0.66 * shade);
      gAlb[idx + 2] = clampByte(0.31 * shade);
      gAlb[idx + 3] = 255;
      const rb = clampByte(clamp01(0.2 + (grain - 0.5) * 0.08));
      gRgh[idx] = rb;
      gRgh[idx + 1] = rb;
      gRgh[idx + 2] = rb;
      gRgh[idx + 3] = 255;
      const mb = clampByte(0.95);
      gMet[idx] = mb;
      gMet[idx + 1] = mb;
      gMet[idx + 2] = mb;
      gMet[idx + 3] = 255;
      gHgt[y * size + x] = 0.5 + (grain - 0.5) * 0.14;
    }
  }
  const champagneGold: PbrMaterialMaps = {
    map: makeDataTex(gAlb, size, THREE.SRGBColorSpace, 1, 1, registry),
    normalMap: makeDataTex(buildSobelNormal(gHgt, size, 0.35), size, THREE.NoColorSpace, 1, 1, registry),
    roughnessMap: makeDataTex(gRgh, size, THREE.NoColorSpace, 1, 1, registry),
    metalnessMap: makeDataTex(gMet, size, THREE.NoColorSpace, 1, 1, registry),
  };

  // 5. Heritage Walnut Library Wainscoting (3 maps)
  const wAlb = new Uint8Array(new ArrayBuffer(size * size * 4));
  const wRgh = new Uint8Array(new ArrayBuffer(size * size * 4));
  const wHgt = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const fiber = fbmPeriodic(u * 2, v * 0.5, 6, 3, 521);
      const ring = 0.5 + 0.5 * Math.sin((u * 8 + fiber * 2.2) * Math.PI * 2);
      const gFactor = clamp01(ring * 0.72 + fiber * 0.28);
      const idx = (y * size + x) * 4;
      wAlb[idx] = clampByte(lerp(0.18, 0.34, gFactor));
      wAlb[idx + 1] = clampByte(lerp(0.11, 0.22, gFactor));
      wAlb[idx + 2] = clampByte(lerp(0.08, 0.15, gFactor));
      wAlb[idx + 3] = 255;
      const rb = clampByte(lerp(0.38, 0.52, 1 - gFactor));
      wRgh[idx] = rb;
      wRgh[idx + 1] = rb;
      wRgh[idx + 2] = rb;
      wRgh[idx + 3] = 255;
      wHgt[y * size + x] = 0.5 + (gFactor - 0.5) * 0.18;
    }
  }
  const walnutWood: PbrMaterialMaps = {
    map: makeDataTex(wAlb, size, THREE.SRGBColorSpace, 1, 1, registry),
    normalMap: makeDataTex(buildSobelNormal(wHgt, size, 0.4), size, THREE.NoColorSpace, 1, 1, registry),
    roughnessMap: makeDataTex(wRgh, size, THREE.NoColorSpace, 1, 1, registry),
  };

  // 6. Architectural Chambers Frieze Signboard (2 maps: map + emissiveMap)
  const { signboardMap, signboardEmissive } = createSignboardTextures(registry);

  return {
    carrara,
    travertineFloor,
    flutedBronze,
    champagneGold,
    walnutWood,
    signboardMap,
    signboardEmissive,
  };
}

function createSignboardTextures(registry: StageDisposableRegistry): {
  signboardMap: THREE.Texture;
  signboardEmissive: THREE.Texture;
} {
  if (typeof document === 'undefined') {
    const fallback = new Uint8Array(new ArrayBuffer(16 * 16 * 4));
    return {
      signboardMap: makeDataTex(fallback, 16, THREE.SRGBColorSpace, 1, 1, registry),
      signboardEmissive: makeDataTex(fallback, 16, THREE.SRGBColorSpace, 1, 1, registry),
    };
  }

  const buildCanvas = (emissiveOnly: boolean): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 192;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    ctx.fillStyle = emissiveOnly ? '#070b12' : '#162b47';
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.strokeStyle = emissiveOnly ? '#8a6624' : '#d4a853';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, c.width - 28, c.height - 28);

    ctx.fillStyle = emissiveOnly ? '#ffd984' : '#f7ecd5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 44px Georgia, serif';
    ctx.fillText('VERITAS CHAMBERS  //  M&A WATERFALL', c.width / 2, 78);

    ctx.fillStyle = emissiveOnly ? '#c89b3c' : '#d9b56d';
    ctx.font = '600 22px ui-monospace, monospace';
    ctx.fillText('HCMC DEUTSCHES HAUS  ·  SINGAPORE MBFC  ·  DECREE 13 PDPD', c.width / 2, 134);
    return c;
  };

  const mapTex = new THREE.CanvasTexture(buildCanvas(false));
  mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.needsUpdate = true;

  const emiTex = new THREE.CanvasTexture(buildCanvas(true));
  emiTex.colorSpace = THREE.SRGBColorSpace;
  emiTex.needsUpdate = true;

  registry.track(mapTex);
  registry.track(emiTex);
  return { signboardMap: mapTex, signboardEmissive: emiTex };
}

// ---------------------------------------------------------------------------
// Procedural Studio PMREM Bakers (Daylight AtelierSoftbox + Evening Salon)
// ---------------------------------------------------------------------------
export interface ChambersPmremPair {
  readonly daylightTarget: THREE.WebGLRenderTarget;
  readonly eveningTarget: THREE.WebGLRenderTarget;
  dispose(): void;
}

function bakeStudioEnv(
  pmrem: THREE.PMREMGenerator,
  zenithHex: string,
  horizonHex: string,
  groundHex: string,
  panels: ReadonlyArray<{
    pos: readonly [number, number, number];
    size: readonly [number, number];
    hex: string;
    intensity: number;
  }>,
): THREE.WebGLRenderTarget {
  const envScene = new THREE.Scene();
  const domeGeo = new THREE.SphereGeometry(42, 16, 12);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(zenithHex) },
      uHorizon: { value: new THREE.Color(horizonHex) },
      uGround: { value: new THREE.Color(groundHex) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      varying vec3 vDir;
      void main() {
        float h = vDir.y;
        vec3 col = h >= 0.0
          ? mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.55))
          : mix(uHorizon * 0.78, uGround, pow(clamp(-h, 0.0, 1.0), 0.48));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const mats: THREE.Material[] = [domeMat];
  for (const p of panels) {
    const m = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.hex).multiplyScalar(p.intensity),
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(planeGeo, m);
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
    mesh.scale.set(p.size[0], p.size[1], 1);
    mesh.lookAt(0, 1.5, 0);
    envScene.add(mesh);
    mats.push(m);
  }

  const target = pmrem.fromScene(envScene, 0.03);
  domeGeo.dispose();
  planeGeo.dispose();
  for (const m of mats) m.dispose();
  return target;
}

export function createChambersPmremPair(renderer: THREE.WebGLRenderer): ChambersPmremPair {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  // AtelierSoftboxPMREM — Warm Heritage Carrara Daylight Museum Gallery
  const daylightTarget = bakeStudioEnv(pmrem, '#e4ddcf', '#f7f3ea', '#9c8c74', [
    { pos: [0, 22, 4], size: [26, 12], hex: '#fff8ec', intensity: 3.4 },
    { pos: [18, 11, 12], size: [14, 14], hex: '#ffe3ba', intensity: 2.8 },
    { pos: [-18, 10, -10], size: [12, 12], hex: '#cfe0f7', intensity: 1.9 },
  ]);

  // Evening Counsel Salon PMREM — Deep Navy-Mahogany & Warm Chandelier Gold
  const eveningTarget = bakeStudioEnv(pmrem, '#080e1a', '#152238', '#090807', [
    { pos: [0, 20, 3], size: [18, 8], hex: '#ffcb80', intensity: 3.8 },
    { pos: [16, 9, 10], size: [12, 10], hex: '#ffb85c', intensity: 3.1 },
    { pos: [-18, 8, -10], size: [14, 8], hex: '#4f86d6', intensity: 2.1 },
  ]);

  pmrem.dispose();
  return {
    daylightTarget,
    eveningTarget,
    dispose(): void {
      daylightTarget.dispose();
      eveningTarget.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// Custom GLSL Shader 1: LiquidGoldWaterfallGLSL (Rule 10 Analytic Derivatives)
// ---------------------------------------------------------------------------
export function createLiquidGoldWaterfallMaterial(
  registry: StageDisposableRegistry,
  initialFlow = 0.85,
): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uFlowRate: { value: initialFlow },
      uAlertFactor: { value: 0 },
      uEveningFactor: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.55, 0.72, 0.42).normalize() },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowRate;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 displaced = position;
        float speed = 2.6 + uFlowRate * 2.4;
        float ripple = sin(uv.x * 16.0 - uTime * speed) * 0.012 * uFlowRate;
        displaced += normal * ripple;

        vec4 wp = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlowRate;
      uniform float uAlertFactor;
      uniform float uEveningFactor;
      uniform vec3 uSunDir;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      // Rule 10: Single lightweight 2-octave fbm2 pass + analytic sin/cos wave derivatives
      float fbm2(vec2 p) {
        return 0.66 * vnoise(p) + 0.34 * vnoise(p * 2.07 + vec2(1.7, 3.1));
      }

      void main() {
        float t = uTime * (2.2 + uFlowRate * 2.6);
        // Analytic wave derivatives dh/du, dh/dv (zero finite-difference multi-sampling!)
        float phase1 = vUv.x * 18.0 - t;
        float phase2 = vUv.y * 12.0 + vUv.x * 9.0 - t * 0.85;
        float dhDu = 18.0 * cos(phase1) * 0.025 + 9.0 * cos(phase2) * 0.018;
        float dhDv = 12.0 * cos(phase2) * 0.018;

        vec3 baseN = normalize(gl_FrontFacing ? vWorldNormal : -vWorldNormal);
        vec3 N = normalize(baseN + vec3(-dhDu, 0.15, -dhDv) * (0.25 + 0.55 * uFlowRate));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(V + L);

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        float specTight = pow(max(dot(N, H), 0.0), 68.0);
        float specBroad = pow(max(dot(N, H), 0.0), 14.0);
        float shimmer = fbm2(vec2(vUv.x * 7.5 - t * 0.45, vUv.y * 5.5));

        // Molten bullion gold (#C89B3C -> #FFE08A) shifting toward crimson-amber on toxic/conflict alert
        vec3 goldDeep = mix(vec3(0.62, 0.42, 0.11), vec3(0.68, 0.12, 0.12), uAlertFactor * 0.78);
        vec3 goldBright = mix(vec3(0.97, 0.79, 0.34), vec3(0.98, 0.38, 0.24), uAlertFactor * 0.72);
        vec3 crestFoam = mix(vec3(1.0, 0.95, 0.78), vec3(1.0, 0.74, 0.66), uAlertFactor);

        float flowBand = 0.5 + 0.5 * sin(phase1);
        vec3 col = mix(goldDeep, goldBright, clamp(0.35 + shimmer * 0.55 + flowBand * 0.25, 0.0, 1.0));
        col += crestFoam * (specTight * 1.35 + specBroad * 0.42 + fresnel * 0.48);
        col *= (0.95 + 0.32 * uEveningFactor) * (0.62 + 0.48 * uFlowRate);

        float alpha = clamp(0.84 + 0.14 * uFlowRate, 0.72, 0.98);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  mat.userData.tvtCustomShader = 'LiquidGoldWaterfallGLSL';
  return registry.track(mat);
}

// ---------------------------------------------------------------------------
// Custom GLSL Shader 2: CarraraMarbleVesselGLSL (Fluted Veined Alabaster + Cutaway)
// ---------------------------------------------------------------------------
export function createCarraraMarbleVesselMaterial(
  registry: StageDisposableRegistry,
  cutPlaneZ = 0.0,
): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSelected: { value: 0 },
      uCutEnabled: { value: 0 },
      uCutZ: { value: cutPlaneZ },
      uEveningFactor: { value: 0 },
      uAlertTint: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.55, 0.72, 0.42).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSelected;
      uniform float uCutEnabled;
      uniform float uCutZ;
      uniform float uEveningFactor;
      uniform float uAlertTint;
      uniform vec3 uSunDir;

      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(
            mix(hash31(i), hash31(i + vec3(1,0,0)), u.x),
            mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), u.x),
            u.y
          ),
          mix(
            mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), u.x),
            mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), u.x),
            u.y
          ),
          u.z
        );
      }

      void main() {
        // Cross-section cutaway slice exposing internal bronze standpipe & liquid meniscus
        float cutDist = uCutZ - vLocalPos.z;
        if (uCutEnabled > 0.5 && cutDist < 0.0) {
          discard;
        }

        vec3 N = normalize(gl_FrontFacing ? vWorldNormal : -vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        float rimCut = uCutEnabled > 0.5 ? (1.0 - smoothstep(0.0, 0.055, cutDist)) : 0.0;

        if (!gl_FrontFacing && uCutEnabled > 0.5) {
          // Solid architectural bronze-slate section poche cap
          vec3 poche = mix(vec3(0.22, 0.19, 0.16), vec3(0.84, 0.64, 0.28), rimCut * 0.92);
          gl_FragColor = vec4(poche, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          return;
        }

        // Seamless 3D world-space Calacatta Carrara marble veining (Rule 2: capped subtle relief)
        vec3 wp = vWorldPos * 1.35;
        float warp = sin(wp.x * 2.8 + wp.z * 2.4) * 0.46 + cos(wp.y * 3.9 - wp.x * 1.8) * 0.34;
        float diag = wp.x * 1.15 + wp.y * 1.45 + wp.z * 0.75 + warp * 1.45;
        float greyVein = pow(1.0 - abs(sin(diag * 2.6)), 6.0);
        float bronzeVein = pow(1.0 - abs(sin(diag * 4.3 + 1.1)), 14.0);

        vec3 ivoryBase = mix(vec3(0.965, 0.950, 0.922), vec3(0.76, 0.74, 0.72), uEveningFactor * 0.22);
        vec3 marbleAlbedo = ivoryBase - vec3(0.15, 0.145, 0.135) * greyVein;
        marbleAlbedo = mix(marbleAlbedo, vec3(0.74, 0.56, 0.28), bronzeVein * 0.55);

        float diff = max(dot(N, L), 0.0);
        float wrapSubsurface = max(0.0, (dot(N, L) + 0.45) / 1.45);
        vec3 H = normalize(V + L);
        float spec = pow(max(dot(N, H), 0.0), 42.0) * (0.28 - greyVein * 0.1);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

        vec3 ambientCol = mix(vec3(0.58, 0.56, 0.52), vec3(0.18, 0.22, 0.32), uEveningFactor);
        vec3 sunCol = mix(vec3(1.0, 0.96, 0.89), vec3(1.0, 0.78, 0.48), uEveningFactor);

        vec3 lit = marbleAlbedo * (ambientCol + sunCol * (diff * 0.62 + wrapSubsurface * 0.28)) + sunCol * spec;
        // Warm alabaster rim + active selection halo
        vec3 rimTint = mix(vec3(0.84, 0.65, 0.30), vec3(0.82, 0.18, 0.18), uAlertTint);
        lit += rimTint * fresnel * (0.16 + 0.42 * uSelected);
        lit = mix(lit, vec3(0.88, 0.68, 0.30), rimCut * 0.88);

        gl_FragColor = vec4(lit, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  mat.userData.tvtCustomShader = 'CarraraMarbleVesselGLSL';
  return registry.track(mat);
}

// ---------------------------------------------------------------------------
// Custom GLSL Shader 3: BronzeCrownAnisotropicGLSL (Brushed Architectural Bronze)
// ---------------------------------------------------------------------------
export function createBronzeCrownAnisotropicMaterial(
  registry: StageDisposableRegistry,
): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSealCrimson: { value: 0 },
      uEveningFactor: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.55, 0.72, 0.42).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldTangent;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec3 N = normalize(mat3(modelMatrix) * normal);
        vWorldNormal = N;
        vec3 refAxis = abs(N.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
        vWorldTangent = normalize(cross(refAxis, N));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSealCrimson;
      uniform float uEveningFactor;
      uniform vec3 uSunDir;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldTangent;
      varying vec2 vUv;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 T = normalize(vWorldTangent);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(V + L);

        // Kajiya-Kay anisotropic brushed satin sheen
        float TdotH = dot(T, H);
        float sinTH = sqrt(max(0.0, 1.0 - TdotH * TdotH));
        float anisoSpec = pow(sinTH, 28.0) * max(dot(N, L), 0.08);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);

        // Engraved radial valuation calibration ticks
        float angle = atan(vWorldPos.z + 0.35, vWorldPos.x + 2.55);
        float ticks = smoothstep(0.92, 0.99, abs(sin(angle * 24.0)));
        float brushGrain = 0.92 + 0.08 * sin(vUv.x * 180.0 + vUv.y * 24.0);

        vec3 bronzeBase = mix(vec3(0.62, 0.45, 0.22), vec3(0.74, 0.15, 0.15), uSealCrimson * 0.65) * brushGrain;
        vec3 specTint = mix(vec3(1.0, 0.86, 0.54), vec3(1.0, 0.42, 0.36), uSealCrimson * 0.7);

        float diff = 0.35 + 0.65 * max(dot(N, L), 0.0);
        vec3 col = bronzeBase * diff + specTint * (anisoSpec * 0.95 + fresnel * 0.35);
        col += specTint * ticks * (0.14 + 0.22 * uEveningFactor);

        if (uSealCrimson > 0.05) {
          float pulse = 0.6 + 0.4 * sin(uTime * 4.5);
          col += vec3(0.85, 0.14, 0.14) * uSealCrimson * pulse * 0.28;
        }

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  mat.userData.tvtCustomShader = 'BronzeCrownAnisotropicGLSL';
  return registry.track(mat);
}

// ---------------------------------------------------------------------------
// Custom GLSL Shader 4: SectionCutawayGLSL (Podium Fascia Cutaway w/ Brass Rim)
// ---------------------------------------------------------------------------
export function createMonumentCutawayMaterial(
  registry: StageDisposableRegistry,
): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uCutEnabled: { value: 0 },
      uCutZ: { value: 0.38 },
      uEveningFactor: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.55, 0.72, 0.42).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uCutEnabled;
      uniform float uCutZ;
      uniform float uEveningFactor;
      uniform vec3 uSunDir;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;

      void main() {
        float dist = uCutZ - vWorldPos.z;
        if (uCutEnabled > 0.5 && dist < 0.0) {
          discard;
        }

        vec3 N = normalize(gl_FrontFacing ? vWorldNormal : -vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        float rim = uCutEnabled > 0.5 ? (1.0 - smoothstep(0.0, 0.09, dist)) : 0.0;

        if (!gl_FrontFacing && uCutEnabled > 0.5) {
          float hatch = 0.93 + 0.07 * sin((vWorldPos.x + vWorldPos.y) * 26.0);
          vec3 poche = vec3(0.14, 0.16, 0.21) * hatch;
          vec3 outCol = mix(poche, vec3(0.88, 0.68, 0.32), rim * 0.92);
          gl_FragColor = vec4(outCol, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          return;
        }

        // Sculpted Calacatta Carrara marble veining + subtle vertical pilaster fluting
        float flute = 0.965 + 0.035 * cos(vWorldPos.x * 28.0);
        float warp = sin(vWorldPos.x * 3.1 + vWorldPos.z * 2.7) * 0.45 + cos(vWorldPos.y * 4.3 - vWorldPos.x * 1.9) * 0.35;
        float diag = vWorldPos.x * 1.45 + vWorldPos.y * 1.85 + vWorldPos.z * 0.9 + warp;
        float greyVein = pow(1.0 - abs(sin(diag * 2.8)), 7.0);
        float goldVein = pow(1.0 - abs(sin(diag * 4.6 + 0.9)), 14.0);

        vec3 stoneDay = (vec3(0.955, 0.940, 0.912) - vec3(0.14, 0.135, 0.125) * greyVein) * flute;
        stoneDay = mix(stoneDay, vec3(0.76, 0.58, 0.30), goldVein * 0.55);

        vec3 stoneEve = (vec3(0.30, 0.29, 0.31) - vec3(0.08, 0.08, 0.09) * greyVein) * flute;
        stoneEve = mix(stoneEve, vec3(0.84, 0.64, 0.32), goldVein * 0.65);

        vec3 stone = mix(stoneDay, stoneEve, uEveningFactor);

        float diff = max(dot(N, L), 0.0);
        vec3 H = normalize(V + L);
        float spec = pow(max(dot(N, H), 0.0), 38.0) * 0.24;
        vec3 amb = mix(vec3(0.58, 0.56, 0.52), vec3(0.24, 0.26, 0.34), uEveningFactor);
        vec3 col = stone * (amb + diff * 0.68) + vec3(1.0, 0.92, 0.76) * spec;
        col = mix(col, vec3(0.88, 0.68, 0.32), rim);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  mat.userData.tvtCustomShader = 'SectionCutawayGLSL';
  return registry.track(mat);
}
