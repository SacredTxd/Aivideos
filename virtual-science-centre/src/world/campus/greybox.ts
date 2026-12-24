// Grey-box campus: plain blocks in the right places. It is the fallback the tests run on and the reference
// for the layout. It is the campus alone: the halls and the stations after the seesaw are only in the finished
// museum (src/world/museum.ts), which returns the same World shape.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import type { Ctx, Quality, SeesawRig, World } from '../../core/types';
import { buildCollision } from '../collision';
import { LAYOUT } from './layout';

const mat = (colour: number, roughness = 0.9) => new THREE.MeshStandardMaterial({ color: colour, roughness });

/** A plain working seesaw: pivot, beam and two crates. */
export function greySeesaw(): SeesawRig {
  const root = new THREE.Group();
  const pivotHeight = 0.55;
  const beamHalfLength = 2.5;
  const pivot = new THREE.Mesh(place(new THREE.CylinderGeometry(0.06, 0.34, pivotHeight, 4, 1), 0, pivotHeight / 2, 0, 0, Math.PI / 4, 0), mat(0x55606e, 0.6));
  pivot.castShadow = true;
  const beam = new THREE.Group();
  beam.position.y = pivotHeight;
  const plank = new THREE.Mesh(new THREE.BoxGeometry(beamHalfLength * 2, 0.07, 0.42), mat(0xb98a4e, 0.7));
  plank.position.y = 0.035;
  plank.castShadow = plank.receiveShadow = true;
  const marks = new THREE.Group();
  for (let d = -2.2; d <= 2.201; d += 0.2) {
    if (Math.abs(d) < 0.3) continue;
    const whole = Math.abs(Math.round(d) - d) < 0.01;
    const m = new THREE.Mesh(new THREE.BoxGeometry(whole ? 0.03 : 0.015, 0.004, whole ? 0.42 : 0.2), mat(0x2a2f38));
    m.position.set(d, 0.073, 0);
    marks.add(m);
  }
  const heavy = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.4), mat(0x8b4a2f, 0.75));
  const light = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.4), mat(0x3f7f8c, 0.75));
  heavy.castShadow = light.castShadow = true;
  heavy.position.y = 0.07 + 0.31;
  light.position.y = 0.07 + 0.22;
  beam.add(plank, marks, heavy, light);
  root.add(pivot, beam);
  const glow = new THREE.Color(0x000000);
  const rig: SeesawRig = {
    root,
    pivotHeight,
    beamHalfLength,
    maxTilt: Math.asin((pivotHeight - 0.02) / beamHalfLength),
    setTilt(angle) {
      beam.rotation.z = -angle;
    },
    setCrate(which, distance) {
      if (which === 'heavy') heavy.position.x = -distance;
      else light.position.x = distance;
    },
    crates: { heavy, light },
    setHighlight(which) {
      for (const [k, m] of [['heavy', heavy], ['light', light]] as const) {
        const e = (m.material as THREE.MeshStandardMaterial).emissive;
        e.copy(k === which ? glow.set(0x664400) : glow.set(0x000000));
      }
    },
  };
  rig.setCrate('heavy', 2);
  rig.setCrate('light', 2);
  return rig;
}

export function buildWorld(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9cc4e8);
  scene.fog = new THREE.Fog(0xb9d3ea, 60, 220);
  const colliders: THREE.BufferGeometry[] = [];
  const L = LAYOUT;
  const B = L.bounds;

  const add = (geo: THREE.BufferGeometry, m: THREE.Material, shadow = true) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const slab = (r: { minX: number; maxX: number; minZ: number; maxZ: number }, colour: number, y = 0.01) =>
    add(place(new THREE.BoxGeometry(r.maxX - r.minX, 0.02, r.maxZ - r.minZ), (r.minX + r.maxX) / 2, y, (r.minZ + r.maxZ) / 2), mat(colour), false);

  // ground: the campus, and on to the plain main building and the place in front of it where the student starts
  const G = { minX: B.minX - 27, maxX: 97, minZ: B.minZ - 20, maxZ: 82 };
  const [gw, gd, gx, gz] = [G.maxX - G.minX, G.maxZ - G.minZ, (G.minX + G.maxX) / 2, (G.minZ + G.maxZ) / 2];
  add(place(new THREE.BoxGeometry(gw, 1, gd), gx, -0.5, gz), mat(0x6f9a55), false);
  colliders.push(boxCollider(gx, -0.5, gz, gw, 1, gd));
  slab(L.plaza, 0xcfc8ba);
  slab(L.promenade, 0xc2b9a8, 0.012);
  for (const r of [L.mainPath, L.southWalk, L.courtWalk, L.courtPass]) slab(r, 0xc2b9a8, 0.012);
  slab({ minX: L.garden.maxX, maxX: L.playground.minX, minZ: L.linkZ - 1.2, maxZ: L.linkZ + 1.2 }, 0xc2b9a8, 0.013);
  slab(L.garden, 0x8f7d5c, 0.008);
  slab(L.playground, 0xb5654a, 0.008);

  // entrance building
  const bd = L.building;
  add(place(new THREE.BoxGeometry(bd.width, bd.height, bd.depth), bd.x, bd.height / 2, bd.front - bd.depth / 2), mat(0xdedad2));
  colliders.push(boxCollider(bd.x, bd.height / 2, bd.front - bd.depth / 2, bd.width, bd.height, bd.depth));
  add(place(new THREE.BoxGeometry(8, 0.3, 4), bd.x, 3.6, bd.front + 2), mat(0x8a6a44));
  add(place(new THREE.BoxGeometry(4, 3, 0.1), bd.x, 1.5, bd.front + 0.06), mat(0x2f4f6a, 0.3));

  // boundary: a low hedge to see and a tall wall to stop the player
  const wall = (x: number, z: number, w: number, d: number) => {
    add(place(new THREE.BoxGeometry(w, 1.3, d), x, 0.65, z), mat(0x3f6b3a));
    colliders.push(boxCollider(x, 2, z, w, 4, d));
  };
  wall(G.minX + 0.5, gz, 1, gd);
  wall(G.maxX - 0.5, gz, 1, gd);
  wall(gx, G.minZ + 0.5, gw, 1);
  wall(gx, G.maxZ - 0.5, gw, 1);

  // totem
  add(place(new THREE.BoxGeometry(1.4, 2.4, 0.3), L.totem.x, 1.2, L.totem.z), mat(0x2b3a55, 0.5));
  colliders.push(boxCollider(L.totem.x, 1.2, L.totem.z, 1.4, 2.4, 0.3));

  // leaderboard screen and the mini-game's challenge post, as plain boxes
  const lb = L.leaderboard;
  add(place(new THREE.BoxGeometry(1.8, 1.14, 0.13), lb.x, 1.52, lb.z, 0, lb.yaw, 0), mat(0x23303c, 0.5));
  add(place(new THREE.BoxGeometry(2.0, 0.95, 0.4), lb.x, 0.475, lb.z, 0, lb.yaw, 0), mat(0x8f8b85));
  colliders.push(boxCollider(lb.x, 1.1, lb.z, 2.0, 2.2, 0.52, lb.yaw));
  add(place(new THREE.BoxGeometry(0.12, 1.3, 0.12), L.challenge.x, 0.65, L.challenge.z), mat(0x3c6770, 0.5));
  add(place(new THREE.BoxGeometry(0.7, 0.7, 0.12), L.challenge.x, 1.65, L.challenge.z, 0, -1.2, 0), mat(0xe2a51f, 0.5));
  colliders.push(cylinderCollider(L.challenge.x, L.challenge.z, 0.2, 2.1));

  // a coloured post where the path to each hall leaves the campus (the plain campus has no halls beyond them)
  for (const g of L.halls.filter((x) => x.from === 'campus')) {
    const side = Math.abs(Math.sin(g.yaw)) > 0.5;
    for (const s of [-3.2, 3.2]) add(place(new THREE.BoxGeometry(0.5, 3.2, 0.5), g.x + (side ? 0 : s), 1.6, g.z + (side ? s : 0)), mat(g.id === 'plane' ? 0x1f8aa8 : g.id === 'rocket' ? 0xc4553b : 0x23507a, 0.6));
  }

  // herb beds
  for (const h of L.herbs) {
    add(place(new THREE.BoxGeometry(2.6, 0.45, 1.4), h.x, 0.225, h.z), mat(0x7a5a3a));
    add(place(new THREE.BoxGeometry(2.3, 0.5, 1.1), h.x, 0.6, h.z), mat(0x4f8f45));
    colliders.push(boxCollider(h.x, 0.4, h.z, 2.6, 0.8, 1.4));
  }

  // playground: seesaw, swing frame, bench
  const seesaw = greySeesaw();
  seesaw.root.position.set(L.seesaw.x, 0, L.seesaw.z);
  scene.add(seesaw.root);
  colliders.push(boxCollider(L.seesaw.x, 0.5, L.seesaw.z, 5.2, 1, 0.6));
  for (const sx of [-1.4, 1.4]) {
    add(place(new THREE.BoxGeometry(0.12, 2.4, 0.12), L.swing.x + sx, 1.2, L.swing.z), mat(0x55606e, 0.5));
    colliders.push(cylinderCollider(L.swing.x + sx, L.swing.z, 0.12, 2.4));
  }
  add(place(new THREE.BoxGeometry(3, 0.12, 0.12), L.swing.x, 2.4, L.swing.z), mat(0x55606e, 0.5));
  add(place(new THREE.BoxGeometry(1.8, 0.45, 0.5), L.hotBench.x, 0.225, L.hotBench.z), mat(0x4a4f57, 0.5));
  colliders.push(boxCollider(L.hotBench.x, 0.3, L.hotBench.z, 1.8, 0.6, 0.5));

  // a few trees
  for (const [x, z] of [[-9, 4.5], [9, 4.5], [-31, 12], [31, 12], [-6, 28], [6, 28], [-20, -8], [20, -8], [-31, 28], [31, 28]] as const) {
    add(place(new THREE.CylinderGeometry(0.18, 0.26, 2.6, 8), x, 1.3, z), mat(0x6b4f3a));
    add(place(new THREE.IcosahedronGeometry(1.9, 1), x, 3.9, z), mat(0x3f7a3c));
    colliders.push(cylinderCollider(x, z, 0.3, 3));
  }

  // light
  const sun = new THREE.DirectionalLight(0xfff1dc, 3.2);
  sun.position.set(30, 44, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 140 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x6f7f5a, 1.4));

  const dynamic = new THREE.Group();
  scene.add(dynamic);
  const collision = buildCollision(colliders);
  scene.add(collision);

  const v = (x: number, z: number, y = 0) => new THREE.Vector3(x, y, z);
  return {
    scene,
    collision,
    spawn: { ...L.spawn },
    exposure: 1,
    bloom: { strength: 0.35, threshold: 1.15 },
    zones: [],
    current: null,
    rigs: { 'campus-seesaw': seesaw },
    shots: { 'campus-seesaw': { position: new THREE.Vector3(...L.seesawShot.position), target: new THREE.Vector3(...L.seesawShot.target), fov: L.seesawShot.fov } },
    npcs: L.npcs.map((n) => ({ id: n.id, name: n.name, role: n.role, position: v(n.x, n.z), yaw: n.yaw })),
    finds: [...L.herbs, ...L.kitchen].map((h) => ({ id: h.id, name: h.name, position: v(h.x, h.z) })),
    visits: L.halls.filter((g) => g.from === 'campus').map((g) => ({ id: g.id, name: g.name, position: v(g.x * 0.95, g.z > 20 ? g.z - 2 : g.z) })),
    interactables: [],
    dynamic,
    layer: () => dynamic,
    minigames: [{ id: L.challenge.id, position: v(L.challenge.x, L.challenge.z) }],
    leaderboard: v(L.leaderboard.x, L.leaderboard.z),
    gauge: () => null,
    attach() {},
    update() {},
    setQuality(q: Quality) {
      sun.castShadow = q.shadows;
      sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      ctx.renderer.shadowMap.needsUpdate = true;
    },
    dispose() {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
      });
    },
  };
}
