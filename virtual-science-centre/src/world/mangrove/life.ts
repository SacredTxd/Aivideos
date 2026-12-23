// Life in the mangrove. Each animal has its own round (behaviour.ts) and its own place:
//   giant mudskippers  in burrows beside the decks: one comes up, looks about, skips out, raises its fin at a
//                      rival, and goes down at once if the student walks up or a bird flies over
//   fiddler crabs      wave a claw, sidle, and go into their holes when the tide or the student comes
//   tree crabs         on the trunks, climbing as the water rises
//   and one each of    heron, collared kingfisher, water monitor, archerfish, pit viper, horseshoe crab, and
//                      an otter family that swims up the creek now and then
// In the spotting game (`stage`) the single animals come to the mud bank in front of the hide.
//
// How it is drawn: every animal is in one skinned mesh (creatures.ts), the rings on the water are one instanced
// mesh and the mist another: three draw calls in all. Mounds, burrows and perches go into the hall's own batches.
import * as THREE from 'three';
import { place } from '../../core/geo';
import { clamp, damp, lerp, rng, smooth, TAU } from '../../core/math';
import { glowTex } from '../../core/textures';
import type { Quality } from '../../core/types';
import { partMaterial, partsMesh } from '../campus/garden/handling';
import type { Batches, HallCtx } from '../hall';
import { archerAt, BANK_LEGS, climbTo, HOME_LEGS, legAt, ROUND, skipperAt, smoothWay, SEEN, type Leg, type SkipperPose, type Way } from './behaviour';
import { archer, climber, fiddler, fly, Herd, heron, horseshoe, kingfisher, monitor, otter, skipper, viper, type Animal, type V } from './creatures';
import { BANK_TREES, built, groundAt, mudAt, toDeck, type Forest, type Trunk } from './forest';
import { AREA, HIDE, POOL, SEA } from './layout';

/** the animals the spotting game asks for */
export type Beast = 'skipper' | 'fiddler' | 'climber' | 'monitor' | 'otter' | 'kingfisher' | 'heron' | 'archer' | 'viper' | 'horseshoe';
export interface Target {
  id: string;
  kind: Beast;
  /** the middle of its body, in the world */
  at: THREE.Vector3;
  /** half its length, in metres */
  size: number;
  /** false while it is down its burrow, under the water or away */
  out: boolean;
}

export interface Life {
  object: THREE.Group;
  /** `at` is where the student stands, `level` the height of the water */
  update(dt: number, t: number, at: THREE.Vector3 | undefined, level: number): void;
  setQuality(q: Quality): void;
  /** the single animals come to the bank in front of the hide, and everyone's clock starts at a place set by the seed; null sends them home */
  stage(seed: number | null): void;
  /** true while they are on the bank */
  staged(): boolean;
  /** the animals on the bank (the same objects every time, kept up to date) */
  targets: Target[];
  /** let one of this kind show itself soon */
  cue(kind: Beast): void;
  dispose(): void;
}

type P2 = [x: number, z: number];

/* ---- where they live ---- */
/** Burrows: place, the way out of it (the angle about y from +z) and where the round starts. The first three are on the bank. */
const BURROWS: { at: P2; yaw: number; clock: number }[] = [
  { at: [-107.3, -60.9], yaw: 0.75, clock: 7 },
  { at: [-108.5, -58.9], yaw: 2.2, clock: 12 },
  { at: [-108.9, -62.0], yaw: 1.3, clock: 0 },
  // two rivals by the pool, seen from the first walk and the mudskipper bay
  { at: [-84.35, -46.2], yaw: 0.35, clock: 6 },
  { at: [-83.9, -48.05], yaw: 2.6, clock: 8 },
  { at: [-91.3, -40.0], yaw: 2.2, clock: 14 },
  { at: [-103.2, -78.1], yaw: 2.4, clock: 3 },
  { at: [-94.5, -49.6], yaw: -2.4, clock: 17 },
];
const OUTING = 0.78;
const BANK_FIDDLERS: P2[] = [[-107.0, -59.4], [-109.5, -60.4], [-109.6, -57.4], [-107.7, -62.6], [-107.9, -57.9]];
/** a mud lobster's mounds: place and height */
const MOUNDS: [number, number, number][] = [[-81.3, -39.5, 0.8], [-80.3, -40.2, 0.5], [-84.0, -57.0, 0.9], [-96.9, -66.4, 0.7], [-94.1, -78.6, 0.85]];
const MUD = 0x4a3726;

/** A ring that spreads on the water and fades. */
class Rings {
  readonly mesh: THREE.InstancedMesh;
  private readonly list: { x: number; z: number; size: number; age: number; life: number }[] = [];
  private next = 0;
  private readonly m = new THREE.Matrix4();
  private readonly box = new THREE.Box3();
  private readonly p = new THREE.Vector3();
  constructor(private readonly map: THREE.Texture) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map, color: 0x9fb4b0, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending }), 16);
    this.mesh.name = 'mangrove-rings';
    this.mesh.renderOrder = 2;
    for (let i = 0; i < 16; i++) this.list.push({ x: 0, z: 0, size: 0, age: 1, life: 1 });
    this.update(0, 0);
  }
  add(x: number, z: number, size: number, life = 1.6): void {
    this.list[this.next] = { x, z, size, age: 0, life };
    this.next = (this.next + 1) % this.list.length;
  }
  update(dt: number, level: number): void {
    let any = false;
    this.list.forEach((r, i) => {
      r.age = Math.min(r.life, r.age + dt);
      const f = r.age / r.life;
      // no opacity of its own: it grows quickly, and is gone when it is thin and wide
      const s = f >= 1 ? 0 : r.size * (0.15 + 0.85 * Math.sqrt(f));
      any ||= s > 0;
      this.mesh.setMatrixAt(i, this.m.makeScale(s, 1, s).setPosition(r.x, level + 0.004 + i * 0.0004, r.z));
      this.mesh.setColorAt(i, new THREE.Color().setScalar(Math.max(0, 1 - f)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.mesh.visible = any;
    // as large as the space its rings lie in
    this.box.makeEmpty();
    for (const r of this.list) if (r.age < r.life) this.box.expandByPoint(this.p.set(r.x, level, r.z));
    this.mesh.boundingSphere = this.box.getBoundingSphere(this.mesh.boundingSphere ?? new THREE.Sphere());
    this.mesh.boundingSphere.radius += 1;
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.map.dispose();
    this.mesh.dispose();
  }
}

export function buildLife(h: HallCtx, near: Batches, forest: Forest): Life {
  const object = new THREE.Group();
  object.name = 'mangrove-life';
  const R = rng(5519);
  const still = h.ctx.reducedMotion;

  /* ------------------------------ what stands still: perches, burrows, mounds ------------------------------ */
  const DEAD = 0x8a8172;
  const v0 = new THREE.Vector3();
  const pole = (a: V, b: V, r0: number, r1: number, colour = DEAD): void => {
    const d = v0.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const g = new THREE.CylinderGeometry(r1, r0, d.length(), 7, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    near.timber.add(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), colour, 'turn');
  };
  const snag = (x: number, z: number, high: number, arms: V[]): THREE.Vector3[] => {
    const y = groundAt(x, z);
    pole([x, y - 0.3, z], [x + 0.12, y + high, z + 0.1], 0.07, 0.04);
    return arms.map(([dx, up, dz]) => {
      const k = clamp((up - 0.25) / high, 0.1, 1);
      pole([x + 0.12 * k, y + high * k, z + 0.1 * k], [x + dx, y + up, z + dz], 0.03, 0.017);
      // the bird's feet go round the twig, so its short legs start a little inside it
      return new THREE.Vector3(x + lerp(0.12 * k, dx, 0.9), y + lerp(high * k, up, 0.9) + 0.005, z + lerp(0.1 * k, dz, 0.9));
    });
  };
  /** a low dead branch from a trunk to a point; gives the point a little before its end */
  const branch = (tr: Trunk, y: number, to: V, thick = 0.05): THREE.Vector3 => {
    const a = axis(tr, y);
    pole([a.x, a.y, a.z], to, thick * 0.7, thick * 0.4, 0x7f7466);
    return new THREE.Vector3(lerp(a.x, to[0], 0.86), lerp(a.y, to[1], 0.86) + thick / 2, lerp(a.z, to[2], 0.86));
  };
  /** the middle of a trunk at a height in the world */
  const axis = (tr: Trunk, y: number): THREE.Vector3 => {
    if (y < tr.base.y) return new THREE.Vector3(tr.base.x, y, tr.base.z);
    const v = tr.base.clone().lerp(tr.mid, clamp((y - tr.base.y) / (tr.mid.y - tr.base.y), 0, 1));
    v.y = y;
    return v;
  };
  const leafAt = (p: THREE.Vector3, yaw: number): void => {
    near.paint.add(place(new THREE.SphereGeometry(0.05, 7, 5), p.x, p.y - 0.006, p.z, 0.1, yaw, 0, [0.62, 0.1, 1.5]), 0x4f7a35);
    near.paint.add(place(new THREE.SphereGeometry(0.045, 7, 5), p.x + 0.05, p.y + 0.015, p.z + 0.03, 0.25, yaw + 1.3, 0.2, [0.6, 0.1, 1.5]), 0x456e30);
  };
  // the kingfisher's perches: a dead tree by the creek, a stake in the pool; two dead trees on the bank
  const homeTree = snag(-96.4, -49.6, 2.3, [[1.15, 2.05, 0.55], [-0.6, 1.5, -0.3]]);
  const stakeZ = POOL.z - 0.6;
  pole([-81.6, groundAt(-81.6, stakeZ) - 0.3, stakeZ], [-81.6, 0.32, stakeZ], 0.045, 0.036);
  const bankA = snag(-108.0, -54.9, 1.7, [[0.75, 1.45, -0.35], [-0.5, 1.2, 0.2]]);
  const bankB = snag(-107.3, -65.3, 1.9, [[0.7, 1.6, 0.5], [-0.4, 1.35, -0.4]]);
  const perches: Record<'home' | 'bank', { at: THREE.Vector3; yaw: number }[]> = {
    home: [
      { at: homeTree[0], yaw: 1.9 },
      { at: new THREE.Vector3(-81.6, 0.32, stakeZ), yaw: -1.2 },
      { at: new THREE.Vector3(-82.7, SEA - 0.1, POOL.z + 0.2), yaw: 0 },
    ],
    bank: [
      { at: bankA[0], yaw: 1.5 },
      { at: bankB[0], yaw: 0.9 },
      { at: new THREE.Vector3(-105.9, SEA - 0.1, -57.4), yaw: 0 },
      { at: new THREE.Vector3(-113.5, 5.5, -58), yaw: 0 },
    ],
  };
  // the leaves over the water where a fly settles, and the archerfish below them
  const homeTwig = new THREE.Vector3(-97.45, 0.12, -50.3);
  pole([-96.36, 0.0, -49.56], [homeTwig.x, homeTwig.y, homeTwig.z], 0.022, 0.012);
  leafAt(homeTwig, 0.7);
  const small = forest.trunks[BANK_TREES.small];
  const bankTwig = new THREE.Vector3(-106.45, 0.05, -57.9);
  branch(small, 0.2, [bankTwig.x, bankTwig.y, bankTwig.z], 0.035);
  leafAt(bankTwig, 1.1);
  const archers = {
    home: { at: [-98.35, -51.05] as P2, fly: homeTwig },
    bank: { at: [-105.95, -59.0] as P2, fly: bankTwig },
  };
  // the viper's branches
  const vipers = {
    home: { at: branch(forest.trunks[14], 0.95, [-103.35, 1.12, -68.35]), yaw: 1.2 },
    bank: { at: branch(forest.trunks[BANK_TREES.north], 0.5, [-108.95, 0.62, -63.5]), yaw: 1.0 },
  };

  /** a place on the mud close to a deck */
  const spot = (lo: number, hi: number, low: number): P2 => {
    for (let i = 0; i < 900; i++) {
      const x = AREA.minX + 9 + R() * (AREA.maxX - AREA.minX - 11);
      const z = AREA.minZ + 8 + R() * (AREA.maxZ - AREA.minZ - 10);
      const d = toDeck(x, z);
      if (d > lo && d < hi && !built(x, z, 0.5) && mudAt(x, z) > low && forest.stems.every(([sx, sz]) => Math.hypot(sx - x, sz - z) > 0.7)) return [x, z];
    }
    return [BANK_FIDDLERS[0][0] + R(), BANK_FIDDLERS[0][1] + R()];
  };

  // each burrow: a round pool of water in the mud with a trodden rim
  for (const { at } of BURROWS) {
    const [x, z] = at;
    const y = groundAt(x, z);
    const e = 0.2;
    const rx = Math.atan2(groundAt(x, z + e) - groundAt(x, z - e), 2 * e);
    const rz = Math.atan2(groundAt(x + e, z) - groundAt(x - e, z), 2 * e);
    near.paint.add(place(new THREE.TorusGeometry(0.19, 0.042, 5, 16), x, y - 0.004, z, -Math.PI / 2 - rx, -rz, 0, [1, 1, 0.75]), MUD);
    near.paint.add(place(new THREE.CircleGeometry(0.18, 16), x, y + 0.016, z, -Math.PI / 2 - rx, -rz, 0), 0x11150f);
    for (let i = 0; i < 6; i++) {
      const a = R() * TAU;
      const d = 0.2 + R() * 0.12;
      near.paint.add(place(new THREE.SphereGeometry(0.03 + R() * 0.02, 5, 4), x + Math.sin(a) * d, groundAt(x + Math.sin(a) * d, z + Math.cos(a) * d) + 0.004, z + Math.cos(a) * d, 0, 0, 0, [1, 0.6, 1]), MUD);
    }
  }
  // what the tide leaves on the bank: fallen leaves, twigs, shells and stones, for the small animals to hide among
  const LEAF = [0xa08a35, 0x7d5a2b, 0x5e6b30, 0x8f4f2a];
  for (let i = 0; i < 120; i++) {
    const onBank = i < 70;
    const x = onBank ? -110.4 + R() * 4 : 0;
    const z = onBank ? -64.5 + R() * 9.5 : 0;
    const [lx, lz] = onBank ? [x, z] : spot(0.3, 2.4, SEA + 0.03);
    const y = groundAt(lx, lz);
    if (y < SEA + 0.03) continue;
    const kind = i % 6;
    if (kind < 4) near.paint.add(place(new THREE.SphereGeometry(0.05, 6, 3), lx, y + 0.006, lz, (R() - 0.5) * 0.3, R() * TAU, (R() - 0.5) * 0.3, [0.5, 0.08, 1 + R() * 0.4]), LEAF[(i * 7) % 4]);
    else if (kind === 4) pole([lx, y + 0.008, lz], [lx + (R() - 0.5) * 0.5, y + 0.014 + R() * 0.03, lz + (R() - 0.5) * 0.5], 0.011, 0.006, 0x5d5142);
    else near.paint.add(place(new THREE.SphereGeometry(0.02 + R() * 0.02, 6, 4), lx, y + 0.004, lz, 0, R() * TAU, 0, [1, 0.6, 1.3]), i % 12 === 5 ? 0xcfc6b2 : 0x4d4a44);
  }
  // mud lobsters stay under the ground: what is seen of them is the mud they bring up
  for (const [x, z, high] of MOUNDS) {
    const y = groundAt(x, z);
    const g = new THREE.CylinderGeometry(high * 0.13, high * 0.72, high, 11, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const u = p.getY(i) / high + 0.5;
      const k = 0.8 + 0.28 * Math.sin(a * 3 + u * 9) * Math.sin(u * 14 + a) + 0.12 * Math.sin(a * 7 + u * 23);
      const bow = 1 - 0.55 * u * (1 - u);
      p.setXYZ(i, p.getX(i) * k * bow, p.getY(i) + 0.03 * Math.sin(a * 5), p.getZ(i) * k * bow);
    }
    g.computeVertexNormals();
    near.stone.add(place(g, x, y + high / 2 - 0.06, z), 0x6b523a, 'keep');
  }

  /* ------------------------------ the animals ------------------------------ */
  const material = partMaterial(0.55);
  const herd = new Herd(
    [
      { model: skipper(), count: BURROWS.length },
      { model: monitor(), count: 1 },
      { model: otter(), count: 3 },
      { model: kingfisher(), count: 1 },
      { model: heron(), count: 1 },
      { model: archer(), count: 1 },
      { model: fly(), count: 1 },
      { model: viper(), count: 1 },
      { model: horseshoe(), count: 1 },
      { model: climber(), count: 6 },
      { model: fiddler(), count: 13 },
      { model: climber(), count: 3, extra: true },
      { model: fiddler(), count: 9, extra: true },
      { model: skipper(), count: 4, extra: true },
    ],
    material,
  );
  object.add(herd.mesh);
  const rings = new Rings(glowTex(128, [[0, 'rgba(255,255,255,0)'], [0.8, 'rgba(255,255,255,0)'], [0.9, 'rgba(255,255,255,0.8)'], [0.95, 'rgba(255,255,255,0.3)'], [1, 'rgba(255,255,255,0)']]));
  object.add(rings.mesh);

  const V3 = THREE.Vector3;
  const q1 = new THREE.Quaternion();
  const m1 = new THREE.Matrix4();
  const v1 = new V3();
  const v2 = new V3();
  const v3 = new V3();
  const Z = new V3(0, 0, 1);
  const turn = (a: Animal, joint: string, x: number, y = 0, z = 0): void => void a.j[joint].rotation.set(x, y, z);
  const shift = (a: Animal, joint: string, x: number, y: number, z: number): void => {
    const r = a.rest[joint];
    a.j[joint].position.set(r[0] + x, r[1] + y, r[2] + z);
  };
  /** how far away the student is, on the flat, and whether they are moving about */
  let who: THREE.Vector3 | undefined;
  let stir = 0;
  const lastAt = new V3();
  const far = (x: number, z: number): number => (who ? Math.hypot(who.x - x, who.z - z) : 0);

  let T: number | null = null;
  let seedShift = 0;
  const targets: Target[] = [];
  const target = (id: string, kind: Beast, size: number): Target => {
    const t: Target = { id, kind, at: new V3(), size, out: false };
    targets.push(t);
    return t;
  };

  /* ---- mudskippers ---- */
  const allSkippers = herd.of('skipper');
  interface Skipper {
    a: Animal;
    x: number;
    z: number;
    yaw: number;
    clock: number;
    /** running home: seconds since it started, and how far out it was */
    flee: number;
    fleeFrom: number;
    t?: Target;
  }
  const skippers: Skipper[] = BURROWS.map((b, i) => ({ a: allSkippers[i], x: b.at[0], z: b.at[1], yaw: b.yaw, clock: b.clock, flee: -1, fleeFrom: 0, t: i < 3 ? target(`skipper-${i}`, 'skipper', 0.13) : undefined }));
  const hush: SkipperPose = { up: 1, along: 1, air: 0, turned: 0, look: 0.3, blink: 0, fin: 0, arms: 0 };
  const birdAt = new V3(0, 99, 0);
  let birdFlies = false;
  const layFish = (a: Animal, p: SkipperPose, x: number, z: number, yaw: number, scale: number): void => {
    const d = p.along * OUTING * scale;
    // at the rim it sits half out, held up on its fins
    const lip = p.up * 0.12;
    const px = x + Math.sin(yaw) * (d + lip);
    const pz = z + Math.cos(yaw) * (d + lip);
    const heading = yaw + p.turned * Math.PI;
    const y = groundAt(px, pz);
    const e = 0.1;
    const slope = Math.atan2(groundAt(px + Math.sin(heading) * e, pz + Math.cos(heading) * e) - groundAt(px - Math.sin(heading) * e, pz - Math.cos(heading) * e), 2 * e);
    const deep = 1 - p.up;
    // down: it goes in head first when it has turned round, and comes up head first when it has not
    const dive = p.turned > 0.5 ? 0.9 * smooth(0, 0.5, deep) : -0.95 * smooth(0, 0.7, deep);
    a.root.scale.setScalar(scale);
    a.root.position.set(px, y + p.air * 0.06 - deep * 0.24, pz);
    a.root.rotation.set(-slope + dive - p.air * 0.28 - 0.1 * (1 - p.air), heading, 0, 'YXZ');
    turn(a, 'head', 0, p.look * 0.55);
    turn(a, 'tail', 0, Math.sin(p.along * 14) * 0.2 + p.look * 0.15);
    turn(a, 'tip', 0, -p.look * 0.25);
    shift(a, 'eyeL', 0, -0.0135 * p.blink, 0);
    shift(a, 'eyeR', 0, -0.0135 * p.blink, 0);
    turn(a, 'armL', 0, -p.arms * 0.8, p.arms * 0.1);
    turn(a, 'armR', 0, p.arms * 0.8, -p.arms * 0.1);
    a.j.dorsal.scale.set(1, 0.12 + 0.95 * p.fin, 1);
    a.j.sail.scale.set(1, 0.3 + 0.7 * p.fin, 1);
    herd.pose(a);
  };
  const runSkipper = (s: Skipper, dt: number): void => {
    let p = still && T === null ? hush : skipperAt(s.clock);
    if (!(still && T === null)) {
      const tx = s.x + Math.sin(s.yaw) * p.along * OUTING;
      const tz = s.z + Math.cos(s.yaw) * p.along * OUTING;
      const afraid = T === null && ((stir > 0.4 && far(tx, tz) < 2.5) || (birdFlies && Math.hypot(birdAt.x - tx, birdAt.z - tz) < 2.2));
      if (s.flee < 0 && afraid && p.up > 0.3) {
        s.flee = 0;
        s.fleeFrom = p.along;
      }
      if (s.flee >= 0) {
        s.flee += dt;
        const run = 0.25 + s.fleeFrom * 0.55;
        const f = clamp(s.flee / run, 0, 1);
        const hops = f * 3;
        p = { up: 1 - smooth(run, run + 0.35, s.flee), along: s.fleeFrom * (1 - f), air: f < 1 && s.fleeFrom > 0 ? Math.abs(Math.sin(hops * Math.PI)) : 0, turned: smooth(0, 0.15, s.flee), look: 0, blink: 0, fin: 0, arms: Math.cos(hops * TAU) };
        if (s.flee > run + 0.4) {
          s.flee = -1;
          s.clock = 0;
        }
      } else if (afraid) s.clock = Math.min(s.clock, ROUND.wait - 1.5);
      else s.clock += dt;
    }
    if (p.up < 0.02) herd.hide(s.a);
    else layFish(s.a, p, s.x, s.z, s.yaw, 1);
    if (s.t) {
      s.t.out = p.up > 0.6;
      s.a.j.body.getWorldPosition(s.t.at);
    }
  };
  // smaller ones that skip about in the open, without a burrow
  const young = allSkippers.slice(BURROWS.length).map((a) => ({ a, at: spot(0.6, 2.4, SEA + 0.2), turn: R() * TAU, phase: R() * 10, period: 3.5 + R() * 4 }));
  const runYoung = (s: (typeof young)[number], t: number): void => {
    const u = t / s.period + s.phase;
    const n = Math.floor(u);
    const f = smooth(0, 0.09, u - n);
    const a = s.turn + ((n + f) / 5) * TAU;
    const air = Math.sin(f * Math.PI);
    layFish(s.a, { up: 1, along: 0, air, turned: 0, look: Math.sin(u * 3) * 0.6, blink: (u - n) * s.period > 2 && (u - n) * s.period < 2.35 ? 1 : 0, fin: 0, arms: air > 0.02 ? Math.cos(f * TAU) : 0 }, s.at[0] + Math.cos(a) * 0.3, s.at[1] + Math.sin(a) * 0.3, -a, 0.55);
  };

  /* ---- fiddler crabs ---- */
  const crabs = herd.of('fiddler').map((a, i) => {
    const bank = i < BANK_FIDDLERS.length;
    const at = bank ? BANK_FIDDLERS[i] : spot(0.6, 2.6, SEA + 0.08);
    return { a, x: at[0], z: at[1], yaw: bank ? 1.2 + R() * 0.8 : R() * TAU, phase: R() * 20, speed: 0.25 + R() * 0.25, reach: 0.1 + R() * 0.16, up: 1, t: bank ? target(`fiddler-${i}`, 'fiddler', 0.045) : undefined };
  });
  // each beside its hole
  for (const c of crabs) near.steel.add(place(new THREE.CircleGeometry(0.022, 9), c.x - Math.sin(c.yaw) * 0.07, groundAt(c.x - Math.sin(c.yaw) * 0.07, c.z - Math.cos(c.yaw) * 0.07) + 0.006, c.z - Math.cos(c.yaw) * 0.07, -Math.PI / 2, 0, 0), 0x0c0b0a);
  const runCrab = (c: (typeof crabs)[number], t: number, dt: number, level: number): void => {
    const s = Math.sin(t * c.speed + c.phase);
    const off = c.reach * Math.sign(s) * smooth(0.15, 0.75, Math.abs(s));
    const x = c.x + Math.cos(c.yaw) * off;
    const z = c.z - Math.sin(c.yaw) * off;
    const y = groundAt(x, z);
    const wet = groundAt(c.x, c.z) < level + 0.012;
    const down = wet || (T === null && stir > 0.4 && far(x, z) < 1.4);
    c.up += (Number(!down) - c.up) * (dt > 0 ? damp(down ? 9 : 1.2, dt) : 1);
    if (c.t) {
      c.t.out = c.up > 0.6;
      c.t.at.set(x, y + 0.015, z);
    }
    if (c.up < 0.04) return herd.hide(c.a);
    const moving = Math.abs(s) < 0.75 && Math.abs(s) > 0.15;
    const wave = moving ? 0 : Math.pow(Math.max(0, Math.sin(t * 2.6 + c.phase)), 1.5);
    c.a.root.scale.setScalar(1);
    c.a.root.position.set(x, y - (1 - c.up) * 0.05, z);
    c.a.root.rotation.set(0, c.yaw, 0);
    turn(c.a, 'claw', -0.35 * wave, -0.25 * wave, -1.15 * wave);
    const step = moving ? Math.sin(t * 26 + c.phase) * 0.16 : 0;
    turn(c.a, 'legsA', 0, step, 0);
    turn(c.a, 'legsB', 0, -step, 0);
    herd.pose(c.a);
  };

  /* ---- tree-climbing crabs ---- */
  const HOMES: [trunk: number, angle: number][] = [[BANK_TREES.north, 1.2], [BANK_TREES.south, 1.8], [BANK_TREES.small, 1.0], [7, -0.6], [13, 1.4], [12, -2.6], [9, 2.6], [17, 0.6], [6, 2.9]];
  const climbers = herd.of('climber').map((a, i) => ({ a, tr: forest.trunks[HOMES[i][0]], angle: HOMES[i][1], phase: i * 2.3, high: 0, t: i < 3 ? target(`climber-${i}`, 'climber', 0.075) : undefined }));
  const runClimber = (c: (typeof climbers)[number], t: number, dt: number, level: number): void => {
    const { tr } = c;
    const want = climbTo(level - tr.foot, Math.sin(t * 0.13 + c.phase), Math.max(0.5, tr.mid.y - tr.foot - 0.3));
    const before = c.high;
    if (!c.high || dt === 0) c.high = want;
    else c.high += clamp(want - c.high, -0.09 * dt, 0.09 * dt);
    const going = dt > 0 ? (c.high - before) / dt : 0;
    const y = tr.foot + c.high;
    const r0 = tr.r / 1.2;
    const knee = 0.35;
    const r = r0 * (y >= tr.base.y ? 1.15 : tr.kind === 'bakau' ? lerp(0.72, 1.2, c.high / (tr.base.y - tr.foot)) : c.high < knee ? lerp(tr.kind === 'tumu' ? 2.6 : 2.1, 1.45, c.high / knee) : lerp(1.45, 1.2, (c.high - knee) / Math.max(0.1, tr.base.y - tr.foot - knee)));
    const mid = axis(tr, y);
    // out from the bark, and up along it
    const out = v1.set(Math.sin(c.angle), 0, Math.cos(c.angle));
    const up = v2.set(0, 1, 0);
    if (y > tr.base.y) up.copy(tr.mid).sub(tr.base).normalize();
    out.addScaledVector(up, -out.dot(up)).normalize();
    const side = v3.crossVectors(out, up);
    c.a.root.quaternion.setFromRotationMatrix(m1.makeBasis(side, out, up));
    c.a.root.scale.setScalar(1);
    c.a.root.position.copy(mid).addScaledVector(out, r - 0.004);
    const step = Math.abs(going) > 0.01 ? Math.sin(t * 17) * 0.2 : 0;
    turn(c.a, 'legsA', 0, step);
    turn(c.a, 'legsB', 0, -step);
    turn(c.a, 'clawL', 0, 0.15 * Math.sin(t * 0.9 + c.phase));
    turn(c.a, 'clawR', 0, -0.15 * Math.sin(t * 1.1 + c.phase));
    herd.pose(c.a);
    if (c.t) {
      c.t.out = true;
      c.t.at.copy(c.a.root.position);
    }
  };

  /* ---- the heron: a slow walk round part of the pool, or its stand by the bank ---- */
  const bird = herd.of('heron')[0];
  const heronWays: Record<'home' | 'bank', P2[]> = {
    home: Array.from({ length: 7 }, (_, i): P2 => [POOL.x + Math.cos(0.6 + i * 0.3) * (POOL.r - 0.9), POOL.z + Math.sin(0.6 + i * 0.3) * (POOL.r - 0.9)]),
    bank: [[-108.05, -65.95], [-108.6, -66.05], [-109.15, -66.0]],
  };
  const heronT = target('heron', 'heron', 0.5);
  const runHeron = (t: number): void => {
    const way = heronWays[T === null ? 'home' : 'bank'];
    const PACE = 9;
    const n = Math.floor(t / PACE);
    const u = t - n * PACE;
    const seat = (k: number): number => {
      const m = ((k % (2 * way.length - 2)) + 2 * way.length - 2) % (2 * way.length - 2);
      return m < way.length ? m : 2 * way.length - 2 - m;
    };
    const a = way[seat(n)];
    const b = way[seat(n + 1)];
    const k = smooth(0, 1.8, u);
    const x = lerp(a[0], b[0], k);
    const z = lerp(a[1], b[1], k);
    const step = Math.sin(k * Math.PI);
    const reach = smooth(4.6, 5.8, u) * (1 - smooth(7.4, 8.2, u));
    const stab = u > 6.4 && u < 6.9 ? Math.sin(((u - 6.4) / 0.5) * Math.PI) : 0;
    bird.root.scale.setScalar(1);
    bird.root.position.set(x, groundAt(x, z), z);
    bird.root.rotation.set(0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0);
    turn(bird, 'body', 0.12 * step + 0.3 * reach);
    turn(bird, 'legL', -0.5 * step - 0.3 * reach);
    turn(bird, 'legR', 0.35 * step - 0.3 * reach);
    turn(bird, 'neck1', 0.35 * reach + 0.5 * stab);
    turn(bird, 'neck2', 0.75 * reach + 0.5 * stab);
    turn(bird, 'head', -0.35 * reach - 0.4 * stab, (1 - reach) * 0.5 * Math.sin(t * 0.4));
    herd.pose(bird);
    heronT.at.set(x, bird.root.position.y + 0.55, z);
    heronT.out = true;
  };

  /* ---- the kingfisher ---- */
  const king = herd.of('kingfisher')[0];
  const kingT = target('kingfisher', 'kingfisher', 0.12);
  let kingClock = 3;
  let lastLeg: Leg | null = null;
  const runKing = (dt: number, level: number, t: number): void => {
    kingClock += dt;
    const set = perches[T === null ? 'home' : 'bank'];
    const { leg, f, into } = legAt(T === null ? HOME_LEGS : BANK_LEGS, kingClock);
    const a = set[leg.from].at;
    const b = set[leg.to].at;
    if (leg !== lastLeg) {
      if (leg.kind === 'gone' && leg.from === 2) rings.add(a.x, a.z, 1.3);
      if (leg.kind === 'rise') rings.add(a.x, a.z, 0.9);
      lastLeg = leg;
    }
    birdFlies = leg.kind === 'fly' || leg.kind === 'dive';
    kingT.out = leg.kind === 'sit' || (leg.kind === 'fly' && f > 0.4);
    if (leg.kind === 'gone') {
      birdAt.y = 99;
      kingT.out = false;
      return herd.hide(king);
    }
    king.root.scale.setScalar(1);
    const wings = leg.kind === 'sit' ? 0 : 1;
    if (leg.kind === 'sit') {
      king.root.position.copy(a);
      king.root.rotation.set(0, set[leg.from].yaw, 0);
      // it bobs its head and looks down at the water
      turn(king, 'head', 0.25 + 0.3 * smooth(leg.secs - 1.4, leg.secs - 0.3, into), 0.7 * Math.sin(t * 0.9) * smooth(0, 0.4, Math.abs(Math.sin(t * 0.45))));
      turn(king, 'body', Math.sin(t * 1.7) > 0.93 ? 0.12 : 0);
    } else {
      const k = leg.kind === 'dive' ? f * f : smooth(0, 1, f);
      const p = v1.copy(a).lerp(b, k);
      if (leg.kind === 'fly') p.y += Math.sin(f * Math.PI) * 1.1;
      if (leg.from === 2 || leg.to === 2) p.y = Math.max(p.y, level - 0.1);
      king.root.position.copy(p);
      king.root.rotation.set(leg.kind === 'dive' ? 1.9 : leg.kind === 'rise' ? 0.45 : 0.85, Math.atan2(b.x - a.x, b.z - a.z), 0, 'YXZ');
      turn(king, 'head', leg.kind === 'dive' ? 0 : -0.6);
      turn(king, 'body', 0);
    }
    birdAt.copy(king.root.position);
    const flap = leg.kind === 'dive' ? 0.9 : Math.sin(t * 38) * 0.95;
    for (const [j, s] of [['wingL', 1], ['wingR', -1]] as const) {
      king.j[j].scale.setScalar(wings);
      // the wings beat about the body's own length; a dive folds them back
      turn(king, j, -0.9, leg.kind === 'dive' ? s * 1.0 : 0, s * flap);
    }
    herd.pose(king);
    kingT.at.copy(king.root.position).y += 0.08;
  };

  /* ---- the water monitor ---- */
  const lizard = herd.of('monitor')[0];
  const keepOff = forest.stems.map(([x, z]): [number, number, number] => [x, z, 0.75]);
  const lizardWays: Record<'home' | 'bank', Way> = {
    home: smoothWay([[-92.2, -61.8], [-88.8, -62.2], [-86.0, -61.0], [-83.2, -59.6], [-82.4, -57.2], [-85.2, -56.0], [-87.9, -56.6], [-90.4, -59.4]], true, [...keepOff, ...MOUNDS.map(([x, z, s]): [number, number, number] => [x, z, 0.3 + s])]),
    bank: smoothWay([[-111.7, -57.2], [-110.4, -57.6], [-110.0, -59.4], [-110.2, -61.4], [-111.6, -62.6], [-112.6, -60.4]], true, keepOff.map(([x, z]): [number, number, number] => [x, z, 0.7])),
  };
  const lizardT = target('monitor', 'monitor', 0.55);
  const runLizard = (t: number, dt: number, level: number): void => {
    // ten seconds of walking, then four of standing with its head up
    const TURN = 14;
    const n = Math.floor(t / TURN);
    const u = t - n * TURN;
    const go = u < 10 ? u - 0.3 * Math.sin((u / 10) * TAU) : 10;
    const s = (n * 10 + go) * 0.33;
    const pause = smooth(10, 10.6, u) * (1 - smooth(13.4, 14, u));
    const p = lizardWays[T === null ? 'home' : 'bank'].place(s);
    const ahead = lizardWays[T === null ? 'home' : 'bank'].place(s + 0.45);
    const behind = lizardWays[T === null ? 'home' : 'bank'].place(s - 0.6);
    const g = groundAt(p.x, p.z);
    const swim = smooth(0.06, 0.16, level - g);
    const e = 0.35;
    const sx = Math.sin(p.yaw);
    const cz = Math.cos(p.yaw);
    const slope = Math.atan2(groundAt(p.x + sx * e, p.z + cz * e) - groundAt(p.x - sx * e, p.z - cz * e), 2 * e) * (1 - swim);
    const yaw = Math.atan2(ahead.x - behind.x, ahead.z - behind.z);
    const bend = (a: number, b: number): number => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    lizard.root.scale.setScalar(1);
    lizard.root.position.set(p.x, lerp(g, level - 0.155, swim), p.z);
    lizard.root.rotation.set(-slope, yaw, 0, 'YXZ');
    const ph = (s / 0.46) * TAU;
    const w = Math.sin(ph) * (1 - pause);
    const wave = (k: number): number => Math.sin(ph * 0.8 - k * 1.1) * (1 - pause) * (0.12 + 0.2 * swim);
    turn(lizard, 'chest', 0, 0.12 * w + bend(ahead.yaw, yaw) * 0.4);
    turn(lizard, 'neck', -0.3 * pause - 0.12 * swim, 0.15 * Math.sin(t * 0.7));
    turn(lizard, 'head', 0.2 * pause, 0.25 * Math.sin(t * 0.7 + 0.6));
    turn(lizard, 'hips', 0, -0.12 * w);
    turn(lizard, 'tail1', 0, wave(0) + bend(behind.yaw, yaw) * 0.4);
    turn(lizard, 'tail2', 0, wave(1) * 1.2);
    turn(lizard, 'tail3', 0, wave(2) * 1.5);
    lizard.j.tongue.scale.set(1, 1, (pause > 0.5 && Math.sin(t * 9) > 0) || Math.sin(t * 1.1) > 0.95 ? 1 : 0.001);
    for (const [name, side, off] of [['foreL', 1, 0], ['hindR', -1, 0], ['foreR', -1, Math.PI], ['hindL', 1, Math.PI]] as const) {
      const c = Math.cos(ph + off) * (1 - pause) * (1 - swim);
      const lift = Math.max(0, -Math.sin(ph + off)) * (1 - pause) * (1 - swim);
      turn(lizard, name, 0, side * (-0.42 * c + 0.9 * swim), side * 0.28 * lift);
      turn(lizard, `${name}2`, 0, 0, side * (-0.2 * lift + 0.5 * swim));
    }
    herd.pose(lizard);
    if (swim > 0.6 && dt > 0 && Math.floor(t * 1.3) !== Math.floor((t - dt) * 1.3)) rings.add(p.x + sx * 0.3, p.z + cz * 0.3, 0.8, 1.8);
    lizardT.at.set(p.x, lizard.root.position.y + 0.12, p.z);
    lizardT.out = true;
  };

  /* ---- the otter family ---- */
  const pack = herd.of('otter');
  const otterWays: Record<'home' | 'bank', Way> = {
    home: smoothWay([[-113, -43], [-107, -45.5], [-101, -47.7], [-94.6, -53.4], [-90, -62], [-82, -72], [-70, -84], [-58.5, -87.4]], false),
    bank: smoothWay([[-109.5, -48.2], [-106.2, -52.6], [-105.35, -57.2], [-105.25, -62], [-105.5, -66.5], [-107.2, -71.5]], false),
  };
  const otterT = pack.map((_, i) => target(`otter-${i}`, 'otter', 0.45));
  let otterClock = 20;
  const OTTER_SPEED = 0.9;
  const otterRound = (): number => otterWays[T === null ? 'home' : 'bank'].length / OTTER_SPEED + (T === null ? 40 : 6);
  const runOtters = (dt: number, level: number): void => {
    otterClock += dt;
    const way = otterWays[T === null ? 'home' : 'bank'];
    const all = otterRound();
    const trip = Math.floor(otterClock / all);
    const u = otterClock - trip * all;
    pack.forEach((a, i) => {
      const s = u * OTTER_SPEED - i * 1.25;
      const back = trip % 2 === 1;
      if (s <= 0.2 || s >= way.length - 0.2) {
        otterT[i].out = false;
        return herd.hide(a);
      }
      const p = way.place(back ? way.length - s : s);
      const yaw = p.yaw + (back ? Math.PI : 0);
      // in the channel by the bank they keep closer together
      const side = [0, 0.32, -0.28][i] * (T === null ? 1 : 0.55);
      const x = p.x + Math.cos(yaw) * side;
      const z = p.z - Math.sin(yaw) * side;
      // every few metres it rolls under and comes up again
      const c = ((s + i * 1.7) % 5.2) / 5.2;
      const under = c > 0.62 ? Math.sin(((c - 0.62) / 0.38) * Math.PI) : 0;
      const tilt = c > 0.62 ? Math.cos(((c - 0.62) / 0.38) * Math.PI) * 0.55 : 0;
      a.root.scale.setScalar(1);
      a.root.position.set(x, Math.max(level - 0.035 - 0.26 * under, groundAt(x, z) + 0.06), z);
      a.root.rotation.set(tilt, yaw, 0, 'YXZ');
      const w = Math.sin(s * 5 + i);
      turn(a, 'head', -0.22 - tilt * 0.3, 0.18 * Math.sin(s * 1.3 + i));
      turn(a, 'hips', tilt * 0.35, 0.1 * w);
      turn(a, 'tail1', 0.1 + 0.12 * w, 0.18 * Math.sin(s * 5 + i - 1));
      turn(a, 'tail2', 0.18 * w, 0.25 * Math.sin(s * 5 + i - 2));
      herd.pose(a);
      const was = ((s - dt * OTTER_SPEED + i * 1.7) % 5.2) / 5.2;
      if (dt > 0 && (was > c || (was < 0.62 && c >= 0.62) || Math.floor(s * 1.6) !== Math.floor((s - dt * OTTER_SPEED) * 1.6))) rings.add(x, z, 0.8, 1.5);
      otterT[i].at.copy(a.root.position);
      otterT[i].out = under < 0.35;
    });
  };

  /* ---- the archerfish and the fly ---- */
  const fish = herd.of('archer')[0];
  const bug = herd.of('fly')[0];
  const fishT = target('archer', 'archer', 0.11);
  let jetWas = 0;
  const runArcher = (t: number, level: number): void => {
    const set = archers[T === null ? 'home' : 'bank'];
    const p = archerAt(t);
    const [x, z] = set.at;
    const F = set.fly;
    const toFly = Math.atan2(F.x - x, F.z - z);
    // it drifts in a small round, and turns to face the fly as it takes aim
    const wander = 1 - p.aim;
    const a = t * 0.35;
    const px = x + Math.cos(a) * 0.28 * wander;
    const pz = z + Math.sin(a) * 0.28 * wander;
    const free = Math.atan2(-Math.sin(a), Math.cos(a));
    const d = Math.atan2(Math.sin(toFly - free), Math.cos(toFly - free));
    fish.root.scale.setScalar(1);
    fish.root.position.set(px, level + 0.012 - 0.012 * wander * (1 + Math.sin(t * 0.8)), pz);
    fish.root.rotation.set(-0.5 * p.aim, free + d * p.aim, 0, 'YXZ');
    turn(fish, 'tail', 0, 0.35 * Math.sin(t * (4 + 3 * wander)));
    fish.root.updateMatrixWorld(true);
    // the jet: from the mouth to the fly
    fish.j.jet.scale.setScalar(p.jet > 0 ? 1 : 0.0001);
    if (p.jet > 0) {
      const mouth = fish.j.jet.getWorldPosition(v1);
      const way = v2.copy(F).setY(F.y + 0.01).sub(mouth);
      const len = way.length();
      way.normalize().applyQuaternion(q1.setFromEuler(fish.root.rotation).invert());
      fish.j.jet.quaternion.setFromUnitVectors(Z, way);
      // drawn 1 m long from the mouth
      fish.j.jet.scale.set(1.6, 1.6, len * Math.min(1, p.jet * 2.4));
    }
    herd.pose(fish);
    if (p.fly === 'none') herd.hide(bug);
    else {
      bug.root.scale.setScalar(2.2);
      const k = p.fall;
      bug.root.position.set(lerp(F.x, px, k * 0.45), p.fall ? lerp(F.y, level, k * k) : F.y + 0.004, lerp(F.z, pz, k * 0.45));
      bug.root.rotation.set(k * 5, 0.8 + Math.sin(t * 0.7) * 0.3, k * 3);
      herd.pose(bug);
    }
    if (p.jet > 0 && jetWas === 0) rings.add(px, pz, 0.5);
    if (p.fly === 'none' && jetWas === 2) rings.add(lerp(F.x, px, 0.45), lerp(F.z, pz, 0.45), 0.5);
    jetWas = p.jet > 0 ? 1 : p.fly === 'falls' ? 2 : 0;
    fishT.at.set(px, level, pz);
    fishT.out = true;
  };

  /* ---- the viper lies still; the horseshoe crab creeps along the water's edge ---- */
  const snake = herd.of('viper')[0];
  const snakeT = target('viper', 'viper', 0.11);
  const runSnake = (t: number): void => {
    const set = vipers[T === null ? 'home' : 'bank'];
    snake.root.scale.setScalar(1);
    snake.root.position.copy(set.at).y -= 0.012;
    snake.root.rotation.set(0, set.yaw, 0);
    turn(snake, 'head', 0, 0.12 * Math.sin(t * 0.21));
    herd.pose(snake);
    snakeT.at.copy(set.at).y += 0.04;
    snakeT.out = true;
  };
  const shield = herd.of('horseshoe')[0];
  const shieldT = target('horseshoe', 'horseshoe', 0.13);
  const shieldWays: Record<'home' | 'bank', Way> = {
    home: smoothWay([[-88.35, -58.7], [-88.75, -57.6], [-89.0, -57.0], [-89.25, -56.3]], false),
    bank: smoothWay([[-106.75, -62.2], [-106.7, -61.2], [-106.72, -60.2], [-106.8, -59.2]], false),
  };
  const runShield = (t: number): void => {
    const way = shieldWays[T === null ? 'home' : 'bank'];
    const s = way.length * (0.5 - 0.5 * Math.cos(t * 0.045));
    const back = Math.sin(t * 0.045) < 0;
    const p = way.place(s);
    const yaw = p.yaw + (back ? Math.PI : 0);
    const e = 0.08;
    const pitch = Math.atan2(groundAt(p.x + Math.sin(yaw) * e, p.z + Math.cos(yaw) * e) - groundAt(p.x - Math.sin(yaw) * e, p.z - Math.cos(yaw) * e), 2 * e);
    const roll = Math.atan2(groundAt(p.x + Math.cos(yaw) * e, p.z - Math.sin(yaw) * e) - groundAt(p.x - Math.cos(yaw) * e, p.z + Math.sin(yaw) * e), 2 * e);
    shield.root.scale.setScalar(1);
    shield.root.position.set(p.x, groundAt(p.x, p.z) + 0.004, p.z);
    shield.root.rotation.set(-pitch, yaw, roll, 'YXZ');
    turn(shield, 'rear', 0.05 * Math.sin(t * 1.4));
    turn(shield, 'spine', -0.15 + 0.12 * Math.sin(t * 0.6), 0.2 * Math.sin(t * 0.35));
    herd.pose(shield);
    shieldT.at.copy(shield.root.position).y += 0.03;
    shieldT.out = true;
  };

  /* ------------------------------ mist: a few soft sheets low over the water ------------------------------ */
  const mistMap = glowTex(128, [[0, 'rgba(255,255,255,0.9)'], [0.5, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
  const sheets: THREE.BufferGeometry[] = [];
  for (const [x, z, w, d] of [[-80, -45, 15, 11], [-93, -58, 17, 10], [-70, -76, 22, 14], [-103, -47, 14, 9], [-90, -86, 20, 12], [-107, -72, 12, 16]]) {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    sheets.push(g.translate(x, SEA + 0.42 + sheets.length * 0.05, z));
  }
  const mist = new THREE.Mesh(partsMesh(sheets.map((g): [THREE.BufferGeometry, number] => [g, 0xffffff]), material, false).geometry, new THREE.MeshBasicMaterial({ map: mistMap, color: 0xe6efe6, transparent: true, opacity: 0.1, depthWrite: false }));
  mist.name = 'mangrove-mist';
  mist.renderOrder = 3;
  object.add(mist);

  /* ------------------------------ every frame ------------------------------ */
  let low = false;
  let level0 = SEA + 0.012;
  /** how far off each kind can still be made out, in metres: beyond that it is only a few pixels and is not drawn */
  const REACH: Record<string, number> = { fiddler: 17, climber: 18, fly: 14, archer: 22, viper: 24, horseshoe: 24, skipper: 26, kingfisher: 36, monitor: 60, otter: 60, heron: 60 };
  const CLOSE = 24;
  const run = (dt: number, t: number, level: number): void => {
    const u = T === null ? t : T + seedShift;
    const here = (x: number, z: number): boolean => T !== null || !who || far(x, z) < CLOSE;
    runKing(dt, level, u);
    for (const s of skippers) if (here(s.x, s.z)) runSkipper(s, dt);
    if (!low) for (const s of young) if (here(s.at[0], s.at[1])) runYoung(s, u);
    for (const c of crabs) if (here(c.x, c.z)) runCrab(c, u, dt, level);
    for (const c of climbers) if (here(c.tr.base.x, c.tr.base.z)) runClimber(c, u, dt, level);
    runHeron(u);
    runLizard(u, dt, level);
    runOtters(dt, level);
    runArcher(u, level);
    runSnake(u);
    runShield(u);
    rings.update(dt, level);
    mist.position.x = Math.sin(t * 0.05) * 2.2;
    mist.position.z = Math.cos(t * 0.037) * 1.6;
  };
  run(0, 0, level0);

  return {
    object,
    targets,
    update(dt, t, at, level) {
      // nobody sees them from beyond the gateway
      const close = !at || at.x < -54;
      herd.mesh.visible = close;
      // from the gateway the mist among the far trees cannot be made out
      mist.visible = !low && (!at || at.x < -66);
      if (!close) return;
      if (at) {
        const v = dt > 0 ? Math.hypot(at.x - lastAt.x, at.z - lastAt.z) / dt : 0;
        stir += (Math.min(v, 5) - stir) * damp(v > stir ? 10 : 0.6, dt);
        lastAt.copy(at);
      }
      who = at;
      level0 = level;
      if (T !== null) {
        T += dt;
        run(dt, t, level);
      } else if (!still) run(dt, t, level);
      herd.pick(T !== null || !at ? HIDE : at, REACH);
    },
    stage(seed) {
      if (seed === null) {
        T = null;
        kingClock = 3;
        otterClock = 20;
        skippers.forEach((s, i) => (s.clock = BURROWS[i].clock));
      } else {
        const r = rng(seed * 7919 + 13);
        T = 0;
        seedShift = r() * 60;
        kingClock = r() * 20;
        otterClock = r() * otterRound() * 2;
        skippers.forEach((s) => {
          s.flee = -1;
          s.clock = r() * 22;
        });
      }
      lastLeg = null;
      run(0, 0, level0);
    },
    staged: () => T !== null,
    cue(kind) {
      if (kind === 'skipper') {
        const bank = skippers.slice(0, 3);
        const left = (s: Skipper): number => {
          const u = ((s.clock % SEEN.to) + SEEN.to) % SEEN.to;
          return u > SEEN.from - 1.5 ? SEEN.to - u : 0;
        };
        // one that will be out long enough will do; if there is none, one comes up in a moment
        if (bank.some((s) => left(s) > 8)) return;
        const next = bank.filter((s) => skipperAt(s.clock).up < 0.05)[0] ?? bank[0];
        next.clock = ROUND.wait - 1.6;
      } else if (kind === 'kingfisher') {
        const { leg, into } = legAt(BANK_LEGS, kingClock);
        if (leg.kind === 'gone' && leg.from === 3) kingClock += Math.max(0, leg.secs - into - 1.2);
      } else if (kind === 'otter') {
        if (otterT.some((o) => o.out)) return;
        const all = otterRound();
        otterClock = (Math.floor(otterClock / all) + 1) * all + 0.4;
      }
    },
    setQuality(quality) {
      low = quality.name === 'low';
      mist.visible = !low;
      herd.setLow(low);
    },
    dispose() {
      herd.dispose();
      rings.dispose();
      mist.geometry.dispose();
      (mist.material as THREE.Material).dispose();
      mistMap.dispose();
      material.dispose();
    },
  };
}
