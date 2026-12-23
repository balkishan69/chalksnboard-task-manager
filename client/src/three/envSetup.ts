import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Configures renderer tone mapping, shadow maps, and pixel ratio. */
export function createConfiguredRenderer(
  canvas: HTMLCanvasElement,
  options: { alpha?: boolean; isMobile?: boolean; preserveDrawingBuffer?: boolean } = {}
): THREE.WebGLRenderer {
  const { alpha = true, isMobile = false, preserveDrawingBuffer = false } = options;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha,
    powerPreference: isMobile ? 'default' : 'high-performance',
    preserveDrawingBuffer,
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const maxDpr = isMobile ? 1.4 : 2.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));

  return renderer;
}

export function attachRoomEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): () => void {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  envScene.dispose();
  pmrem.dispose();

  return () => {
    if (scene.environment === envRT.texture) {
      scene.environment = null;
    }
    envRT.dispose();
  };
}

/** Desktop-only optional HDR studio lighting upgrade. */
export async function upgradeToStudioHDRIfPresent(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  url: string
): Promise<(() => void) | null> {
  if (typeof window === 'undefined' || window.innerWidth < 768) {
    return null;
  }
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok) return null;
    const { HDRLoader } = await import('three/examples/jsm/loaders/HDRLoader.js');
    const loader = new HDRLoader();
    const hdrTexture = await loader.loadAsync(url);
    hdrTexture.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromEquirectangular(hdrTexture);
    scene.environment = envRT.texture;
    hdrTexture.dispose();
    pmrem.dispose();
    return () => {
      if (scene.environment === envRT.texture) {
        scene.environment = null;
      }
      envRT.dispose();
    };
  } catch {
    return null;
  }
}

export function addStudioLighting(scene: THREE.Scene): void {
  const hemi = new THREE.HemisphereLight(0xfff9ee, 0x26221c, 0.85);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff3de, 2.35);
  key.position.set(4.5, 6.2, 5.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0005;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xe8c47a, 1.05);
  rim.position.set(-4.8, 3.2, -3.6);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0xd9e1dc, 0.55);
  fill.position.set(-3.2, -1.5, 3.8);
  scene.add(fill);
}
