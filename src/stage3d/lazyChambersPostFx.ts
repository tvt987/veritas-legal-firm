import type * as THREE from 'three';

export type GpuHardwareClass = 'software' | 'integrated' | 'discrete';

export interface LazyChambersPostFxHandle {
  render(): void;
  setSize(width: number, height: number, pixelRatio: number): void;
  setEveningMode(isEvening: boolean): void;
  dispose(): void;
}

/**
 * Post-processing bloom is strictly bypassed on SwiftShader (balanced-swiftshader)
 * and integrated GPUs so software/integrated frame pacing stays lag-free.
 */
export function shouldEnableLazyBloom(gpuClass: GpuHardwareClass): boolean {
  return gpuClass === 'discrete';
}

/**
 * Dynamically imports Three.js post-processing passes ONLY on discrete high-GPU hardware.
 * Zero static imports -> 0 KB eager T=0 bundle impact and 0 ms SwiftShader overhead.
 */
export async function loadLazyChambersPostFx(
  gpuClass: GpuHardwareClass,
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  pixelRatio: number,
): Promise<LazyChambersPostFxHandle | null> {
  if (!shouldEnableLazyBloom(gpuClass)) {
    return null;
  }

  try {
    const [
      { EffectComposer },
      { RenderPass },
      { UnrealBloomPass },
      { OutputPass },
      { Vector2 },
    ] = await Promise.all([
      import('three/examples/jsm/postprocessing/EffectComposer.js'),
      import('three/examples/jsm/postprocessing/RenderPass.js'),
      import('three/examples/jsm/postprocessing/UnrealBloomPass.js'),
      import('three/examples/jsm/postprocessing/OutputPass.js'),
      import('three'),
    ]);

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);

    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new Vector2(width, height), 0.14, 0.32, 0.92);
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    return {
      render(): void {
        composer.render();
      },
      setSize(w: number, h: number, dpr: number): void {
        composer.setPixelRatio(dpr);
        composer.setSize(w, h);
        bloomPass.setSize(w, h);
      },
      setEveningMode(isEvening: boolean): void {
        bloomPass.strength = isEvening ? 0.22 : 0.12;
        bloomPass.threshold = isEvening ? 0.88 : 0.94;
      },
      dispose(): void {
        bloomPass.dispose();
        composer.dispose();
      },
    };
  } catch {
    return null;
  }
}
