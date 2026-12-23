import * as THREE from 'three';
import type { WorldId } from '../lib/types';
import {
  createCottonPaperTexture,
  createSlateChalkTexture,
  createWalnutTextures,
} from './textures';

export interface WorldModelHandle {
  group: THREE.Group;
  /** Orbiting/rotating sub-parts updated inside the carousel or turntable loop */
  update: (elapsedSec: number, isActive?: boolean) => void;
  dispose: () => void;
}

function makeGearShape(teeth: number, innerR: number, outerR: number, holeR: number): THREE.Shape {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.52;
    const a4 = a0 + step * 0.68;

    const p0x = Math.cos(a0) * innerR;
    const p0y = Math.sin(a0) * innerR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
  }
  shape.closePath();

  if (holeR > 0) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  return shape;
}

function makeRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + width - r, y);
  s.quadraticCurveTo(x + width, y, x + width, y + r);
  s.lineTo(x + width, y + height - r);
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  s.lineTo(x + r, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function makeMaterials() {
  const walnutTex = createWalnutTextures(512);
  const slateTex = createSlateChalkTexture(512);
  const paperTex = createCottonPaperTexture(256);

  const brass = new THREE.MeshStandardMaterial({
    color: 0xd9ad55,
    metalness: 0.9,
    roughness: 0.24,
  });
  const darkBrass = new THREE.MeshStandardMaterial({
    color: 0x8f6c2e,
    metalness: 0.88,
    roughness: 0.36,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x3b4042,
    metalness: 0.86,
    roughness: 0.32,
  });
  const walnut = new THREE.MeshStandardMaterial({
    map: walnutTex.map,
    roughnessMap: walnutTex.roughnessMap,
    metalness: 0.06,
    roughness: 0.72,
  });
  const slate = new THREE.MeshStandardMaterial({
    map: slateTex.map,
    roughnessMap: slateTex.roughnessMap,
    metalness: 0.08,
    roughness: 0.82,
  });
  const chalk = new THREE.MeshStandardMaterial({
    color: 0xf4f1e8,
    metalness: 0.0,
    roughness: 0.96,
  });
  const paper = new THREE.MeshStandardMaterial({
    map: paperTex.map,
    roughnessMap: paperTex.roughnessMap,
    metalness: 0.0,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const vermilion = new THREE.MeshStandardMaterial({
    color: 0x9a2818,
    metalness: 0.14,
    roughness: 0.38,
  });
  const ochre = new THREE.MeshStandardMaterial({
    color: 0xb95a22,
    metalness: 0.15,
    roughness: 0.44,
  });
  const pine = new THREE.MeshStandardMaterial({
    color: 0x165e49,
    metalness: 0.16,
    roughness: 0.36,
  });

  const dispose = () => {
    [brass, darkBrass, steel, walnut, slate, chalk, paper, vermilion, ochre, pine].forEach((m) =>
      m.dispose()
    );
    walnutTex.dispose();
    slateTex.dispose();
    paperTex.dispose();
  };

  return { brass, darkBrass, steel, walnut, slate, chalk, paper, vermilion, ochre, pine, dispose };
}

function disposeGroupGeometries(group: THREE.Group): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      obj.geometry.dispose();
    }
  });
}

function buildChalkStampLathe(
  brass: THREE.Material,
  walnut: THREE.Material,
  darkBrass: THREE.Material,
  dieMaterial?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Turned walnut baluster handle
  const handlePts = [
    new THREE.Vector2(0.0, 0.36),
    new THREE.Vector2(0.24, 0.36),
    new THREE.Vector2(0.27, 0.46),
    new THREE.Vector2(0.18, 0.72),
    new THREE.Vector2(0.15, 0.95),
    new THREE.Vector2(0.26, 1.24),
    new THREE.Vector2(0.32, 1.46),
    new THREE.Vector2(0.28, 1.66),
    new THREE.Vector2(0.17, 1.8),
    new THREE.Vector2(0.0, 1.84),
  ];
  const handleGeo = new THREE.LatheGeometry(handlePts, 96);
  const handle = new THREE.Mesh(handleGeo, walnut);
  handle.castShadow = true;
  handle.receiveShadow = true;
  g.add(handle);

  // Turned brass stepped collar & beveled stamping die
  const basePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(0.72, 0.06),
    new THREE.Vector2(0.69, 0.14),
    new THREE.Vector2(0.56, 0.22),
    new THREE.Vector2(0.36, 0.32),
    new THREE.Vector2(0.29, 0.37),
    new THREE.Vector2(0.24, 0.4),
    new THREE.Vector2(0.0, 0.4),
  ];
  const baseGeo = new THREE.LatheGeometry(basePts, 96);
  const base = new THREE.Mesh(baseGeo, dieMaterial ?? brass);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Decorative brass waist rings
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.028, 20, 64), darkBrass);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 0.42;
  g.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.695, 0.022, 18, 80), brass);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = 0.095;
  g.add(ring2);

  // Top brass cap finial
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 32, 24), brass);
  finial.position.y = 1.85;
  finial.castShadow = true;
  g.add(finial);

  return g;
}

/** Hero standalone 3D sculpture: Turned brass & walnut stamp + white chalk stick */
export function buildHeroChalkStamp(): WorldModelHandle {
  const mats = makeMaterials();
  const root = new THREE.Group();

  const stamp = buildChalkStampLathe(mats.brass, mats.walnut, mats.darkBrass);
  stamp.scale.setScalar(0.96);
  stamp.position.y = -0.82;
  root.add(stamp);

  // Resting chalk bevel cylinder beside handle
  const chalkGroup = new THREE.Group();
  const chalkCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.08, 32), mats.chalk);
  chalkCyl.castShadow = true;
  chalkGroup.add(chalkCyl);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.32, 32), mats.brass);
  collar.position.y = -0.24;
  collar.castShadow = true;
  chalkGroup.add(collar);

  chalkGroup.position.set(0.98, -0.46, 0.34);
  chalkGroup.rotation.set(0.28, 0.2, 0.92);
  root.add(chalkGroup);

  // Thin engraved orbital brass ring framing the silhouette
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.014, 16, 128), mats.brass);
  halo.rotation.set(Math.PI * 0.43, 0.24, 0.12);
  halo.position.y = -0.05;
  root.add(halo);

  // Beveled slate disc plinth hovering softly below
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.1, 0.08, 72), mats.slate);
  plinth.position.y = -0.92;
  plinth.receiveShadow = true;
  root.add(plinth);

  return {
    group: root,
    update(t) {
      halo.rotation.z = 0.12 + t * 0.18;
      chalkGroup.position.y = -0.46 + Math.sin(t * 1.15) * 0.055;
      chalkGroup.rotation.z = 0.92 + Math.sin(t * 0.85) * 0.04;
    },
    dispose() {
      disposeGroupGeometries(root);
      mats.dispose();
    },
  };
}

function buildAllTasksWorld(mats: ReturnType<typeof makeMaterials>): WorldModelHandle {
  const root = new THREE.Group();

  // Framed beveled slate board
  const frameShape = makeRoundedRectShape(2.15, 1.48, 0.12);
  const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 4,
  });
  frameGeo.center();
  const frame = new THREE.Mesh(frameGeo, mats.walnut);
  frame.castShadow = true;
  frame.receiveShadow = true;
  root.add(frame);

  const slatePlane = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.24, 0.22), mats.slate);
  slatePlane.position.z = 0.0;
  root.add(slatePlane);

  // Corner brass rivets
  const corners = [
    [-0.98, 0.64],
    [0.98, 0.64],
    [-0.98, -0.64],
    [0.98, -0.64],
  ];
  for (const [cx, cy] of corners) {
    const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 24), mats.brass);
    rivet.rotation.x = Math.PI / 2;
    rivet.position.set(cx, cy, 0.115);
    root.add(rivet);
  }

  // Chalk ledge bars simulating ledger task rows
  const barWidths = [1.22, 0.92, 1.08];
  barWidths.forEach((w, idx) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.045), idx === 0 ? mats.brass : mats.chalk);
    bar.position.set(-0.68 + w / 2, 0.31 - idx * 0.29, 0.145);
    root.add(bar);
  });

  // Resting chalk stick + brass ferrule orbiting softly
  const stylus = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.92, 24), mats.chalk);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.3, 24), mats.brass);
  sleeve.position.y = -0.18;
  stylus.add(stick, sleeve);
  stylus.position.set(0.86, 0.56, 0.42);
  stylus.rotation.set(0.32, 0.25, -0.78);
  root.add(stylus);

  // Orbiting brass compass ring + slate chip discs
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.015, 16, 120), mats.brass);
  orbitRing.rotation.set(1.18, 0.22, 0);
  root.add(orbitRing);

  const chipGroup = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const chip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.04, 24),
      i === 1 ? mats.brass : mats.chalk
    );
    chip.position.set(Math.cos(ang) * 1.52, Math.sin(ang) * 0.16, Math.sin(ang) * 1.52);
    chip.rotation.x = 0.6;
    chipGroup.add(chip);
  }
  root.add(chipGroup);

  root.rotation.set(-0.14, 0.26, 0.04);

  return {
    group: root,
    update(t) {
      orbitRing.rotation.z = t * 0.24;
      chipGroup.rotation.y = t * 0.4;
      stylus.position.y = 0.56 + Math.sin(t * 1.2) * 0.06;
    },
    dispose() {
      disposeGroupGeometries(root);
    },
  };
}

function buildPendingWorld(mats: ReturnType<typeof makeMaterials>): WorldModelHandle {
  const root = new THREE.Group();

  // Turned brass hourglass / drafting plumb silhouette
  const pts = [
    new THREE.Vector2(0.0, -0.96),
    new THREE.Vector2(0.66, -0.96),
    new THREE.Vector2(0.68, -0.84),
    new THREE.Vector2(0.56, -0.76),
    new THREE.Vector2(0.5, -0.44),
    new THREE.Vector2(0.14, -0.05),
    new THREE.Vector2(0.14, 0.05),
    new THREE.Vector2(0.5, 0.44),
    new THREE.Vector2(0.56, 0.76),
    new THREE.Vector2(0.68, 0.84),
    new THREE.Vector2(0.66, 0.96),
    new THREE.Vector2(0.0, 0.96),
  ];
  const hourglass = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), mats.brass);
  hourglass.castShadow = true;
  root.add(hourglass);

  // Brass stabilizing pillars
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 6;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.78, 20), mats.walnut);
    pillar.position.set(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62);
    pillar.castShadow = true;
    root.add(pillar);
  }

  // Stacked notched walnut tally blocks floating around waist
  const blocksGroup = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const shape = makeRoundedRectShape(0.46, 0.24, 0.04);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelSize: 0.018,
      bevelThickness: 0.018,
      bevelSegments: 2,
    });
    geo.center();
    const block = new THREE.Mesh(geo, i === 0 ? mats.ochre : mats.chalk);
    block.position.set(Math.cos(ang) * 1.18, (i - 1) * 0.28, Math.sin(ang) * 0.98);
    block.rotation.y = -ang + Math.PI / 2;
    blocksGroup.add(block);
  }
  root.add(blocksGroup);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.016, 16, 108), mats.darkBrass);
  ring.rotation.x = Math.PI / 2 - 0.35;
  root.add(ring);

  return {
    group: root,
    update(t) {
      hourglass.rotation.y = t * 0.22;
      blocksGroup.rotation.y = -t * 0.34;
      ring.rotation.z = t * 0.16;
    },
    dispose() {
      disposeGroupGeometries(root);
    },
  };
}

function buildInProgressWorld(mats: ReturnType<typeof makeMaterials>): WorldModelHandle {
  const root = new THREE.Group();

  // Primary involute brass spur gear
  const gear1Geo = new THREE.ExtrudeGeometry(makeGearShape(16, 0.72, 0.92, 0.26), {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  gear1Geo.center();
  const gear1 = new THREE.Mesh(gear1Geo, mats.steel);
  gear1.position.set(-0.22, 0.08, 0.1);
  gear1.castShadow = true;
  root.add(gear1);

  // Secondary meshing dark-brass gear
  const gear2Geo = new THREE.ExtrudeGeometry(makeGearShape(10, 0.38, 0.54, 0.15), {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  gear2Geo.center();
  const gear2 = new THREE.Mesh(gear2Geo, mats.walnut);
  gear2.position.set(0.92, -0.34, 0.32);
  gear2.castShadow = true;
  root.add(gear2);

  // Hex axle pins
  const axle1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 6), mats.brass);
  axle1.rotation.x = Math.PI / 2;
  axle1.position.set(-0.22, 0.08, 0.1);
  root.add(axle1);

  const axle2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 6), mats.brass);
  axle2.rotation.x = Math.PI / 2;
  axle2.position.set(0.92, -0.34, 0.32);
  root.add(axle2);

  // Curved vellum drafting sheet behind gears
  const sheetGeo = new THREE.PlaneGeometry(1.75, 1.32, 24, 16);
  const pos = sheetGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const normX = Math.max(0, Math.abs(x) / 0.875);
    pos.setZ(i, -Math.pow(normX, 2.2) * 0.24);
  }
  sheetGeo.computeVertexNormals();
  const sheet = new THREE.Mesh(sheetGeo, mats.paper);
  sheet.position.set(0.1, 0.16, -0.58);
  sheet.rotation.set(-0.08, -0.22, 0.06);
  root.add(sheet);

  // Orbiting drafting nut
  const nutGeo = new THREE.ExtrudeGeometry(makeGearShape(6, 0.16, 0.19, 0.08), {
    depth: 0.09,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 2,
  });
  nutGeo.center();
  const nut = new THREE.Mesh(nutGeo, mats.steel);
  nut.position.set(-0.98, 0.82, 0.42);
  root.add(nut);

  return {
    group: root,
    update(t) {
      gear1.rotation.z = t * 0.42;
      gear2.rotation.z = -t * 0.67;
      nut.rotation.x = t * 0.6;
      nut.rotation.y = t * 0.4;
      nut.position.y = 0.82 + Math.sin(t * 1.4) * 0.07;
    },
    dispose() {
      disposeGroupGeometries(root);
    },
  };
}

function buildCompletedWorld(mats: ReturnType<typeof makeMaterials>): WorldModelHandle {
  const root = new THREE.Group();

  // Floating brass & walnut seal hovering above a checked slate tablet
  const seal = buildChalkStampLathe(mats.brass, mats.walnut, mats.darkBrass);
  seal.scale.setScalar(0.72);
  seal.position.y = -0.34;
  root.add(seal);

  // Checked pine & brass tablet below
  const tablet = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.1, 0.14, 64), mats.pine);
  tablet.position.y = -0.78;
  tablet.receiveShadow = true;
  root.add(tablet);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.07, 0.032, 18, 84), mats.brass);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.73;
  root.add(rim);

  // 6 chamfered geometric locking brackets orbiting the tablet
  const brackets = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const bGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(0.28, 0.11, 0.02), {
      depth: 0.08,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 2,
    });
    bGeo.center();
    const mesh = new THREE.Mesh(bGeo, i % 2 === 0 ? mats.brass : mats.chalk);
    mesh.position.set(Math.cos(a) * 1.32, -0.52 + Math.sin(a * 2) * 0.1, Math.sin(a) * 1.32);
    mesh.rotation.y = -a;
    brackets.add(mesh);
  }
  root.add(brackets);

  return {
    group: root,
    update(t) {
      seal.position.y = -0.34 + Math.sin(t * 1.25) * 0.07;
      seal.rotation.y = t * 0.28;
      brackets.rotation.y = -t * 0.22;
    },
    dispose() {
      disposeGroupGeometries(root);
    },
  };
}

function buildOverdueWorld(mats: ReturnType<typeof makeMaterials>): WorldModelHandle {
  const root = new THREE.Group();

  // Dual counter-rotating brass gimbal rings
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.055, 24, 96), mats.brass);
  outerRing.castShadow = true;
  root.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.04, 20, 84), mats.darkBrass);
  root.add(innerRing);

  // Central lacquered vermilion metronome / sundial needle
  const needlePts = [
    new THREE.Vector2(0.0, -0.78),
    new THREE.Vector2(0.08, -0.45),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.07, 0.56),
    new THREE.Vector2(0.0, 0.86),
  ];
  const needle = new THREE.Mesh(new THREE.LatheGeometry(needlePts, 48), mats.vermilion);
  needle.rotation.z = -0.42;
  needle.castShadow = true;
  root.add(needle);

  const pivotSphere = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 24), mats.brass);
  root.add(pivotSphere);

  // Angled chalk tally markers around ring
  const markers = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI * 2) / 4 + Math.PI / 4;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 24), mats.chalk);
    disc.position.set(Math.cos(a) * 1.48, Math.sin(a) * 0.45, Math.sin(a) * 0.9);
    disc.rotation.set(0.4, a, 0.25);
    markers.add(disc);
  }
  root.add(markers);

  return {
    group: root,
    update(t) {
      outerRing.rotation.y = t * 0.34;
      innerRing.rotation.x = Math.sin(t * 0.9) * 0.62;
      innerRing.rotation.y = -t * 0.46;
      needle.rotation.z = -0.42 + Math.sin(t * 2.1) * 0.22;
      markers.rotation.y = -t * 0.26;
    },
    dispose() {
      disposeGroupGeometries(root);
    },
  };
}

export function buildWorldModel(worldId: WorldId): WorldModelHandle {
  const mats = makeMaterials();
  let inner: WorldModelHandle;

  switch (worldId) {
    case 'all':
      inner = buildAllTasksWorld(mats);
      break;
    case 'pending':
      inner = buildPendingWorld(mats);
      break;
    case 'in-progress':
      inner = buildInProgressWorld(mats);
      break;
    case 'completed':
      inner = buildCompletedWorld(mats);
      break;
    case 'overdue':
      inner = buildOverdueWorld(mats);
      break;
  }

  return {
    group: inner.group,
    update: inner.update,
    dispose() {
      inner.dispose();
      mats.dispose();
    },
  };
}
