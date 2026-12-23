// Life on the mud: a heron that stands in the pool and now and then takes a step, a kingfisher on a dead
// branch, fiddler crabs that sidle and wave a claw, mudskippers that hop, and a little mist over the water.
// Small and cheap: the crabs and the mudskippers are instanced, the two birds are one mesh each.
import * as THREE from 'three';
import { place } from '../../core/geo';
import { rng, smooth, TAU } from '../../core/math';
import { glowTex } from '../../core/textures';
import type { Quality } from '../../core/types';
import { partMaterial, partsMesh } from '../campus/garden/handling';
import type { Batches, HallCtx } from '../hall';
import { built, mudAt, toDeck } from './forest';
import { AREA, POOL, SEA } from './layout';

type Piece = [THREE.BufferGeometry, THREE.ColorRepresentation];
const ball = (r: number, x: number, y: number, z: number, s: [number, number, number], detail = 8): THREE.BufferGeometry => place(new THREE.SphereGeometry(r, detail, Math.max(4, detail - 2)), x, y, z, 0, 0, 0, s);
const rod = (a: [number, number, number], b: [number, number, number], r0: number, r1: number, sides = 5): THREE.BufferGeometry => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, sides, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
};

/** A heron about 0.9 m tall, standing at the origin and facing +z. */
function heronPieces(): Piece[] {
  const GREY = 0x9aa5ae;
  const DARK = 0x4d5961;
  const PALE = 0xe9ecec;
  const LEG = 0xb59a48;
  return [
    [ball(0.15, 0, 0.56, -0.02, [0.8, 0.72, 1.5]), GREY],
    [ball(0.1, 0, 0.56, -0.2, [0.5, 0.36, 1.5]), DARK],
    [rod([0, 0.6, 0.14], [0, 0.78, 0.2], 0.04, 0.03), PALE],
    [rod([0, 0.78, 0.2], [0, 0.9, 0.13], 0.03, 0.026), PALE],
    [ball(0.045, 0, 0.915, 0.15, [0.9, 0.9, 1.3]), PALE],
    [ball(0.02, 0, 0.94, 0.1, [1.1, 0.5, 2.6]), DARK],
    [place(new THREE.ConeGeometry(0.016, 0.17, 5), 0, 0.905, 0.29, Math.PI / 2, 0, 0), 0xd9a531],
    [rod([-0.04, 0, 0], [-0.04, 0.47, -0.02], 0.009, 0.011, 4), LEG],
    [rod([0.04, 0, 0.05], [0.04, 0.47, -0.02], 0.009, 0.011, 4), LEG],
  ];
}

/** A kingfisher about 0.2 m long, perched at the origin and facing +z. */
function kingfisherPieces(): Piece[] {
  const BLUE = 0x2a9fc0;
  const WHITE = 0xf1f1ec;
  return [
    [ball(0.045, 0, 0.07, 0, [0.9, 1.15, 1.25]), BLUE],
    [ball(0.04, 0, 0.06, 0.02, [0.8, 1.0, 0.95]), WHITE],
    [ball(0.034, 0, 0.14, 0.02, [1, 0.95, 1.15]), BLUE],
    [ball(0.03, 0, 0.115, 0.03, [1.05, 0.5, 1.0]), WHITE],
    [place(new THREE.ConeGeometry(0.012, 0.075, 5), 0, 0.135, 0.09, Math.PI / 2, 0, 0), 0x23262a],
    [place(new THREE.BoxGeometry(0.03, 0.006, 0.07), 0, 0.04, -0.07, 0.5, 0, 0), 0x1f7fa0],
  ];
}

/** A fiddler crab's body, about 5 cm across, facing +z. Its big claw is a separate piece so it can wave. */
function crabPieces(): Piece[] {
  const SHELL = 0x4c5566;
  const LEG = 0x8c6a4a;
  const out: Piece[] = [[ball(0.026, 0, 0.022, 0, [1.25, 0.6, 0.9], 6), SHELL]];
  for (const s of [-1, 1]) {
    for (const k of [-1, 0, 1]) out.push([rod([s * 0.024, 0.02, k * 0.012 - 0.006], [s * 0.055, 0, k * 0.022 - 0.008], 0.004, 0.003, 3), LEG]);
    out.push([rod([s * 0.012, 0.03, 0.018], [s * 0.014, 0.05, 0.02], 0.003, 0.004, 3), 0xd8d2c2]);
  }
  return out;
}

/** A mudskipper about 11 cm long, lying at the origin and facing +z. */
function skipperPieces(): Piece[] {
  const SKIN = 0x857861;
  return [
    [ball(0.016, 0, 0.016, 0.03, [1.1, 0.95, 1.4], 6), SKIN],
    [place(new THREE.CylinderGeometry(0.004, 0.015, 0.085, 6), 0, 0.012, -0.03, Math.PI / 2, 0, 0), SKIN],
    [ball(0.005, -0.008, 0.031, 0.04, [1, 1, 1], 5), 0xc9c3a8],
    [ball(0.005, 0.008, 0.031, 0.04, [1, 1, 1], 5), 0xc9c3a8],
    [place(new THREE.BoxGeometry(0.002, 0.02, 0.03), 0, 0.03, 0, 0, 0, 0), 0x5d6f86],
    [place(new THREE.BoxGeometry(0.03, 0.003, 0.014), 0, 0.006, 0.022, 0, 0, 0), 0x9b8e72],
  ];
}

export interface Life {
  object: THREE.Group;
  /** `at` is where the student stands: the small animals are not drawn from out on the concourse */
  update(dt: number, t: number, at?: THREE.Vector3): void;
  setQuality(q: Quality): void;
}

export function buildLife(h: HallCtx, near: Batches): Life {
  const object = new THREE.Group();
  object.name = 'mangrove-life';
  const R = rng(5519);
  const still = h.ctx.reducedMotion;
  const material = partMaterial(0.7);
  material.side = THREE.FrontSide;

  /* ---- the heron, at the edge of the pool on the mud bank ---- */
  const heron = partsMesh(heronPieces(), material, false);
  heron.name = 'mangrove-heron';
  const walk: [number, number][] = Array.from({ length: 7 }, (_, i) => {
    const a = 0.6 + i * 0.3;
    return [POOL.x + Math.cos(a) * (POOL.r - 0.9), POOL.z + Math.sin(a) * (POOL.r - 0.9)];
  });
  let at = 3;
  let dir = 1;
  let nextStep = 5;
  let stepT = 1;
  const from = new THREE.Vector2(...walk[at]);
  const to = new THREE.Vector2(...walk[at]);
  object.add(heron);

  /* ---- the kingfisher, on a dead branch west of the food web bay ---- */
  const SNAG = { x: -96.4, z: -49.6 };
  const sy = mudAt(SNAG.x, SNAG.z);
  near.timber.beam([SNAG.x, sy - 0.3, SNAG.z], [SNAG.x + 0.25, sy + 2.3, SNAG.z + 0.2], 0.12, 0x8a8172);
  near.timber.beam([SNAG.x + 0.18, sy + 1.7, SNAG.z + 0.15], [SNAG.x + 1.15, sy + 2.05, SNAG.z + 0.55], 0.06, 0x8a8172);
  near.timber.beam([SNAG.x + 0.1, sy + 1.1, SNAG.z + 0.1], [SNAG.x - 0.6, sy + 1.5, SNAG.z - 0.3], 0.05, 0x8a8172);
  const bird = partsMesh(kingfisherPieces(), material, false);
  bird.name = 'mangrove-kingfisher';
  bird.position.set(SNAG.x + 1.0, sy + 2.03, SNAG.z + 0.5);
  bird.rotation.y = 1.9;
  object.add(bird);

  /* ---- crabs and mudskippers, on the mud beside the boardwalk ---- */
  const spot = (lo: number, hi: number): [number, number] | null => {
    for (let i = 0; i < 400; i++) {
      const x = AREA.minX + 6 + R() * (AREA.maxX - AREA.minX - 8);
      const z = AREA.minZ + 8 + R() * (AREA.maxZ - AREA.minZ - 10);
      const d = toDeck(x, z);
      if (d > lo && d < hi && !built(x, z, 0.5) && mudAt(x, z) > SEA + 0.1) return [x, z];
    }
    return null;
  };
  interface Crab {
    x: number;
    z: number;
    yaw: number;
    phase: number;
    speed: number;
    reach: number;
  }
  const crabs: Crab[] = [];
  for (let i = 0; i < 18; i++) {
    const s = spot(0.7, 3.2);
    if (s) crabs.push({ x: s[0], z: s[1], yaw: R() * TAU, phase: R() * 20, speed: 0.25 + R() * 0.3, reach: 0.12 + R() * 0.2 });
  }
  const crabMesh = new THREE.InstancedMesh(partsMesh(crabPieces(), material, false).geometry, material, Math.max(1, crabs.length));
  crabMesh.name = 'mangrove-crabs';
  const clawGeo = partsMesh([[ball(0.016, 0, 0, 0.012, [0.8, 0.7, 1.5], 6), 0xe5863a], [place(new THREE.ConeGeometry(0.007, 0.03, 4), 0, 0.002, 0.04, Math.PI / 2, 0, 0), 0xf3e3c4]], material, false).geometry;
  const clawMesh = new THREE.InstancedMesh(clawGeo, material, Math.max(1, crabs.length));
  clawMesh.name = 'mangrove-crab-claws';
  interface Skipper {
    x: number;
    z: number;
    turn: number;
    phase: number;
    period: number;
  }
  const skippers: Skipper[] = [];
  for (let i = 0; i < 10; i++) {
    const s = spot(0.6, 2.6);
    if (s) skippers.push({ x: s[0], z: s[1], turn: R() * TAU, phase: R() * 10, period: 3.5 + R() * 4 });
  }
  const skipperMesh = new THREE.InstancedMesh(partsMesh(skipperPieces(), material, false).geometry, material, Math.max(1, skippers.length));
  skipperMesh.name = 'mangrove-mudskippers';
  for (const m of [crabMesh, clawMesh, skipperMesh]) {
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = true;
    object.add(m);
  }
  crabMesh.count = clawMesh.count = crabs.length;
  skipperMesh.count = skippers.length;

  /* ---- mist: a few soft sheets low over the water ---- */
  const mistMap = glowTex(128, [[0, 'rgba(255,255,255,0.9)'], [0.5, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
  const sheets: THREE.BufferGeometry[] = [];
  for (const [x, z, w, d] of [[-80, -45, 15, 11], [-93, -58, 17, 10], [-70, -76, 22, 14], [-103, -47, 14, 9], [-90, -86, 20, 12], [-107, -72, 12, 16]]) {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    sheets.push(g.translate(x, SEA + 0.32 + sheets.length * 0.05, z));
  }
  const mist = new THREE.Mesh(partsMesh(sheets.map((g): Piece => [g, 0xffffff]), material, false).geometry, new THREE.MeshBasicMaterial({ map: mistMap, color: 0xe6efe6, transparent: true, opacity: 0.11, depthWrite: false }));
  mist.name = 'mangrove-mist';
  mist.renderOrder = 2;
  object.add(mist);

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const pose = (t: number, dt: number) => {
    // the heron: waits, then takes one slow step along the pool's edge
    nextStep -= dt;
    if (nextStep <= 0 && stepT >= 1) {
      if (at + dir < 0 || at + dir >= walk.length) dir = -dir;
      at += dir;
      from.copy(to);
      to.set(...walk[at]);
      stepT = 0;
      nextStep = 6 + R() * 7;
    }
    stepT = Math.min(1, stepT + dt / 1.4);
    const k = smooth(0, 1, stepT);
    const hx = from.x + (to.x - from.x) * k;
    const hz = from.y + (to.y - from.y) * k;
    heron.position.set(hx, mudAt(hx, hz) + Math.sin(k * Math.PI) * 0.03, hz);
    if (to.distanceToSquared(from) > 1e-6) heron.rotation.y = Math.atan2(to.x - from.x, to.y - from.y);
    // between steps it sometimes leans down towards the water
    heron.rotation.x = stepT >= 1 ? 0.5 * smooth(0.82, 1, Math.sin(t * 0.37 + 1)) : 0;
    bird.rotation.x = Math.sin(t * 1.3) > 0.96 ? -0.25 : 0;

    crabs.forEach((c, i) => {
      // sideways out and back, with a rest at each end
      const s = Math.sin(t * c.speed + c.phase);
      const off = c.reach * Math.sign(s) * smooth(0.15, 0.75, Math.abs(s));
      const x = c.x + Math.cos(c.yaw) * off;
      const z = c.z - Math.sin(c.yaw) * off;
      const y = mudAt(x, z);
      q.setFromEuler(e.set(0, c.yaw, 0));
      crabMesh.setMatrixAt(i, m4.compose(v.set(x, y, z), q, one));
      // the big claw: held in front, and waved up and down while the crab rests
      const wave = Math.abs(s) > 0.8 ? Math.max(0, Math.sin(t * 5 + c.phase)) : 0;
      q.setFromEuler(e.set(-wave * 0.9, c.yaw, 0));
      clawMesh.setMatrixAt(i, m4.compose(v.set(x + Math.cos(c.yaw) * 0.024 + Math.sin(c.yaw) * 0.02, y + 0.022 + wave * 0.028, z - Math.sin(c.yaw) * 0.024 + Math.cos(c.yaw) * 0.02), q, one));
    });
    crabMesh.instanceMatrix.needsUpdate = clawMesh.instanceMatrix.needsUpdate = true;

    skippers.forEach((s, i) => {
      // five resting places on a small ring; every few seconds a hop to the next
      const u = t / s.period + s.phase;
      const n = Math.floor(u);
      const f = smooth(0, 0.09, u - n);
      const a = s.turn + ((n + f) / 5) * TAU;
      const x = s.x + Math.cos(a) * 0.22;
      const z = s.z + Math.sin(a) * 0.22;
      q.setFromEuler(e.set(-Math.sin(f * Math.PI) * 0.5, -a, 0));
      skipperMesh.setMatrixAt(i, m4.compose(v.set(x, mudAt(x, z) + Math.sin(f * Math.PI) * 0.06, z), q, one));
    });
    skipperMesh.instanceMatrix.needsUpdate = true;
    mist.position.x = Math.sin(t * 0.05) * 2.2;
    mist.position.z = Math.cos(t * 0.037) * 1.6;
  };
  pose(0, 0);

  return {
    object,
    update(dt, t, at) {
      // crabs and mudskippers are a few centimetres long: nobody sees them from beyond the gateway
      const close = !at || at.x < -54;
      crabMesh.visible = clawMesh.visible = skipperMesh.visible = close;
      if (still) return;
      pose(t, dt);
    },
    setQuality(quality) {
      mist.visible = quality.name !== 'low';
    },
  };
}
