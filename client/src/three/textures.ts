import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generates local seeded procedural canvas textures for wood, slate, and paper. */
export function createWalnutTextures(size = 512): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  const rand = mulberry32(1042);

  ctx.fillStyle = '#3B2618';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#B8B8B8';
  rctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const wave = Math.sin(y * 0.08) * 14 + Math.sin(y * 0.023) * 20;
    const tone = Math.max(0, Math.min(255, Math.round(52 + wave * 0.45 + (rand() - 0.5) * 10)));
    const r = Math.min(255, Math.round(tone * 1.32));
    const g = Math.min(255, Math.round(tone * 0.85));
    const b = Math.min(255, Math.round(tone * 0.55));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, size, 1);

    const rv = Math.max(120, Math.min(230, Math.round(168 - wave * 0.6 + (rand() - 0.5) * 18)));
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(0, y, size, 1);
  }

  for (let i = 0; i < 65; i++) {
    const y0 = rand() * size;
    ctx.strokeStyle = `rgba(24, 13, 8, ${0.15 + rand() * 0.25})`;
    ctx.lineWidth = 0.8 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(
      size * 0.3,
      y0 + (rand() - 0.5) * 24,
      size * 0.65,
      y0 + (rand() - 0.5) * 24,
      size,
      y0
    );
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  return {
    map,
    roughnessMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createSlateChalkTexture(size = 512): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rctx = r.getContext('2d')!;

  const rand = mulberry32(4297);

  ctx.fillStyle = '#1B2D26';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#DEDEDE';
  rctx.fillRect(0, 0, size, size);

  // Subtle chalk smudge streaks
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 12 + rand() * 90;
    const h = 4 + rand() * 24;
    const alpha = 0.012 + rand() * 0.025;
    ctx.fillStyle = `rgba(242, 240, 232, ${alpha})`;
    ctx.fillRect(x, y, w, h);

    const rv = Math.round(190 + rand() * 60);
    rctx.fillStyle = `rgba(${rv},${rv},${rv},0.12)`;
    rctx.fillRect(x, y, w, h);
  }

  // Fine architectural drafting grid etched in chalk
  ctx.strokeStyle = 'rgba(224, 182, 94, 0.14)';
  ctx.lineWidth = 1;
  const step = 64;
  for (let k = step; k < size; k += step) {
    ctx.beginPath();
    ctx.moveTo(k, 0);
    ctx.lineTo(k, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, k);
    ctx.lineTo(size, k);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(r);

  return {
    map,
    roughnessMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createCottonPaperTexture(size = 256): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(991);

  ctx.fillStyle = '#F5F2EA';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 228 + Math.round(rand() * 24);
    ctx.fillStyle = `rgba(${v},${v - 4},${v - 10},0.35)`;
    ctx.fillRect(x, y, 2, 1 + rand() * 2);
  }

  // Delicate ledger rules
  ctx.strokeStyle = 'rgba(29, 34, 32, 0.14)';
  ctx.lineWidth = 1;
  for (let y = 28; y < size; y += 22) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(size - 16, y);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(c);
  return {
    map,
    roughnessMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
    },
  };
}
