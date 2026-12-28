// The roller coaster: a steel track on a lattice of supports, a platform with a ramp, and one car.
//
// It is a ride, not a station: the student walks up the ramp, gets on, and watches their own character be
// hauled up the lift hill and run the track. Nothing is asked of them on the way round. The car's place and
// speed come from rides.model.ts; this file draws the track, carries the student and aims the camera.
//
// The collision mesh never moves, so the car carries the student itself: while the ride runs the game holds
// the student still and this file moves them with the car. The game places the student's character from the
// seat before this file's update runs, so the car that is drawn is kept one step behind the seat: character,
// car and camera then all show the same instant.
import * as THREE from 'three';
import { boxCollider, collisionOnly, cylinderCollider, place } from '../../core/geo';
import type { CameraShot, Host, Interactable, ViewInfo } from '../../core/types';
import { Batch } from '../campus/base/kit';
import type { Batches, HallCtx } from '../hall';
import { ramp } from '../rocket/shapes';
import { FENCE_END, FENCE_Z, PLATFORM } from './layout';
import { COASTER, CoasterRun, TRACK, trackAt, type TrackPoint } from './rides.model';

export const FAIR = { purple: 0x8c2a98, deep: 0x5a1c66, yellow: 0xf2b824, cream: 0xf1eee4, red: 0xd9412f, teal: 0x1f8f95, dark: 0x30333a, steel: 0x8d949c } as const;

const UP = new THREE.Vector3(0, 1, 0);
/** half the distance between the two rails */
const GAUGE = 0.5;
/** the car's floor above the rails */
const FLOOR = 0.2;

interface Frame {
  p: THREE.Vector3;
  /** forwards, up and left, with the lean of the track in them */
  f: THREE.Vector3;
  u: THREE.Vector3;
  l: THREE.Vector3;
}
const newFrame = (): Frame => ({ p: new THREE.Vector3(), f: new THREE.Vector3(), u: new THREE.Vector3(), l: new THREE.Vector3() });
const _u = new THREE.Vector3();

/** The track's own axes at one of its points. */
function frameOf(t: TrackPoint, out: Frame): Frame {
  out.p.set(t.x, t.y, t.z);
  out.f.set(t.tx, t.ty, t.tz);
  out.u.copy(UP).addScaledVector(out.f, -out.f.y).normalize();
  out.l.crossVectors(out.u, out.f);
  const c = Math.cos(t.bank);
  const s = Math.sin(t.bank);
  _u.copy(out.u).multiplyScalar(c).addScaledVector(out.l, s);
  out.l.multiplyScalar(c).addScaledVector(out.u, -s);
  out.u.copy(_u);
  return out;
}

/** A bar that follows the track: `ring` is its cross-section, as corners (to the left, up) going anticlockwise seen from ahead. */
function sweep(frames: Frame[], ring: [number, number][]): THREE.BufferGeometry {
  const n = frames.length;
  const m = ring.length;
  const pos = new Float32Array(n * m * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const fr = frames[i];
    for (let j = 0; j < m; j++) {
      v.copy(fr.p).addScaledVector(fr.l, ring[j][0]).addScaledVector(fr.u, ring[j][1]);
      pos.set([v.x, v.y, v.z], (i * m + j) * 3);
    }
  }
  const index: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < m; j++) {
      const a = i * m + j;
      const b = i * m + ((j + 1) % m);
      const c = (i + 1) * m + ((j + 1) % m);
      const d = (i + 1) * m + j;
      index.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const Y = new THREE.Vector3(0, 1, 0);
const along = new THREE.Vector3();
const turn = new THREE.Quaternion();
/**
 * A bar of the lattice from one point to another: four sides and no ends (the ends are always buried in
 * another bar), which is a third fewer triangles than a box. There are several hundred of them.
 */
export function strut(b: Batches, a: [number, number, number], c: [number, number, number], thick: number, colour: number): void {
  along.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const len = along.length();
  if (len < 0.02) return;
  const g = new THREE.CylinderGeometry(thick * 0.7071, thick * 0.7071, len, 4, 1, true);
  g.rotateY(Math.PI / 4);
  g.applyQuaternion(turn.setFromUnitVectors(Y, along.normalize()));
  g.translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
  b.paint.add(g, colour);
}

const round = (cx: number, cy: number, r: number, sides: number): [number, number][] =>
  Array.from({ length: sides }, (_, i): [number, number] => [cx + r * Math.cos((i / sides) * Math.PI * 2 + 0.3), cy + r * Math.sin((i / sides) * Math.PI * 2 + 0.3)]);

/** The rails, the spine under them, the ties between, and the lattice that carries it all. One draw call with the rest of the shell. */
/** …and returns where the legs of the supports stand. */
function buildTrack(b: Batches): [number, number][] {
  const L = TRACK.length;
  const n = Math.round(L / 1.25);
  const frames: Frame[] = [];
  for (let i = 0; i <= n; i++) frames.push(frameOf(trackAt((i / n) * L), newFrame()));
  // the last frame is the first again, so the loop closes
  frames[n] = frames[0];
  for (const side of [-1, 1]) b.paint.add(sweep(frames, round(side * GAUGE, 0, 0.07, 4)), FAIR.purple, 'box');
  // the spine: a three-sided box girder, flat on top
  b.paint.add(sweep(frames, [[0.15, -0.3], [-0.15, -0.3], [0, -0.58]]), FAIR.deep, 'box');
  // ties: from the spine up to each rail
  const a = new THREE.Vector3();
  const c = new THREE.Vector3();
  const fr = newFrame();
  const ties = Math.round(L / 1.8);
  for (let i = 0; i < ties; i++) {
    frameOf(trackAt((i / ties) * L), fr);
    for (const side of [-1, 1]) {
      a.copy(fr.p).addScaledVector(fr.u, -0.34).addScaledVector(fr.l, side * 0.1);
      c.copy(fr.p).addScaledVector(fr.u, -0.03).addScaledVector(fr.l, side * GAUGE);
      strut(b, a.toArray(), c.toArray(), 0.07, FAIR.deep);
    }
  }
  // the chain up the middle of the lift hill
  const chain: Frame[] = [];
  for (let s = TRACK.lift - 2; s <= TRACK.release + 1; s += 1) chain.push(frameOf(trackAt(s), newFrame()));
  b.paint.add(sweep(chain, [[0.05, -0.3], [0.05, -0.2], [-0.05, -0.2], [-0.05, -0.3]]), FAIR.dark, 'box');

  /* ---- the lattice: a bent of two legs every few metres, braced across and tied to the next ---- */
  const BAY = 5;
  const LEVEL = 4;
  const SPREAD = 1.05;
  const pts = TRACK.points;
  interface Bent {
    x: number;
    z: number;
    /** unit vector across the track, on the map */
    sx: number;
    sz: number;
    top: number;
  }
  const bents: (Bent | null)[] = [];
  const count = Math.round(L / BAY);
  for (let i = 0; i < count; i++) {
    const t = trackAt((i / count) * L);
    const top = t.y - 0.56;
    if (top < 1.2) {
      bents.push(null);
      continue;
    }
    // no legs where another stretch of track runs underneath
    let clear = true;
    for (let k = 0; k < pts.length; k += 2) {
      const q = pts[k];
      if (q.y < t.y - 2.5 && Math.hypot(q.x - t.x, q.z - t.z) < SPREAD + 1.4) {
        clear = false;
        break;
      }
    }
    if (!clear) {
      bents.push(null);
      continue;
    }
    const flat = Math.hypot(t.tx, t.tz);
    bents.push({ x: t.x, z: t.z, sx: t.tz / flat, sz: -t.tx / flat, top });
  }
  const legs: [number, number][] = [];
  const leg = (bt: Bent, side: number): [number, number] => [bt.x + bt.sx * side * SPREAD, bt.z + bt.sz * side * SPREAD];
  bents.forEach((bt, i) => {
    if (!bt) return;
    const [lx, lz] = leg(bt, -1);
    const [rx, rz] = leg(bt, 1);
    legs.push([lx, lz], [rx, rz]);
    for (const [x, z] of [[lx, lz], [rx, rz]]) {
      strut(b, [x, 0, z], [x, bt.top, z], 0.17, FAIR.cream);
      // a footing: only its top and sides are ever seen
      b.paint.add(place(new THREE.CylinderGeometry(0.2, 0.36, 0.1, 4, 1), x, 0.05, z, 0, Math.PI / 4, 0), FAIR.dark);
    }
    // the head that carries the spine
    strut(b, [lx, bt.top - 0.09, lz], [rx, bt.top - 0.09, rz], 0.18, FAIR.cream);
    const levels = Math.floor((bt.top - 0.8) / LEVEL);
    for (let k = 1; k <= levels; k++) strut(b, [lx, k * LEVEL, lz], [rx, k * LEVEL, rz], 0.1, FAIR.cream);
    for (let k = 0; k <= levels; k++) {
      const y0 = k * LEVEL + 0.1;
      const y1 = Math.min(bt.top - 0.2, (k + 1) * LEVEL - 0.1);
      if (y1 - y0 < 1.4) continue;
      if ((k + i) % 2) strut(b, [lx, y0, lz], [rx, y1, rz], 0.08, FAIR.cream);
      else strut(b, [rx, y0, rz], [lx, y1, lz], 0.08, FAIR.cream);
    }
    // ties to the next bent: a rail at every level on both sides, and a brace in every other bay
    const next = bents[(i + 1) % count];
    if (!next) return;
    for (const side of [-1, 1]) {
      const [x0, z0] = leg(bt, side);
      const [x1, z1] = leg(next, side);
      const shared = Math.floor((Math.min(bt.top, next.top) - 0.8) / LEVEL);
      for (let k = 1; k <= shared; k++) strut(b, [x0, k * LEVEL, z0], [x1, k * LEVEL, z1], 0.08, FAIR.cream);
      strut(b, [x0, bt.top - 0.3, z0], [x1, next.top - 0.3, z1], 0.09, FAIR.cream);
      if (side === 1 && shared >= 1 && i % 2 === 0) for (let k = 0; k < shared; k++) strut(b, [x0, k * LEVEL + 0.1, z0], [x1, (k + 1) * LEVEL - 0.1, z1], 0.07, FAIR.cream);
    }
  });
  return legs;
}

/** The low stretches of the track are solid; where it is high enough to walk under, only the legs of its supports are. */
function trackColliders(colliders: THREE.BufferGeometry[], legs: readonly [number, number][]): void {
  const STEP = 2;
  const n = Math.round(TRACK.length / STEP);
  for (let i = 0; i < n; i++) {
    const [a, c] = [trackAt((i / n) * TRACK.length), trackAt((((i + 1) % n) / n) * TRACK.length)];
    if (Math.min(a.y, c.y) - 0.56 > 2) continue;
    const top = Math.max(a.y, c.y) + 0.05;
    colliders.push(boxCollider((a.x + c.x) / 2, top / 2, (a.z + c.z) / 2, Math.hypot(c.x - a.x, c.z - a.z) + 0.2, top, GAUGE * 2 + 0.3, Math.atan2(-(c.z - a.z), c.x - a.x)));
  }
  for (const [x, z] of legs) colliders.push(cylinderCollider(x, z, 0.16, 3));
}

/** A fence of posts and two rails along a straight line, with a wall to match: knee-high on the ground, where the student can jump over it, and full height round a deck. */
export function fence(b: Batches, colliders: THREE.BufferGeometry[], a: [number, number], c: [number, number], y = 0, colour: number = FAIR.cream): void {
  const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  if (len < 0.05) return;
  const n = Math.max(1, Math.round(len / 2));
  const high = y > 0 ? 1.1 : 0.6;
  const wall = y > 0 ? 1.8 : high;
  for (let i = 0; i <= n; i++) {
    const x = a[0] + ((c[0] - a[0]) * i) / n;
    const z = a[1] + ((c[1] - a[1]) * i) / n;
    strut(b, [x, y, z], [x, y + high, z], 0.09, colour);
  }
  for (const hgt of [high - 0.05, high / 2]) strut(b, [a[0], y + hgt, a[1]], [c[0], y + hgt, c[1]], 0.06, colour);
  colliders.push(boxCollider((a[0] + c[0]) / 2, y + wall / 2, (a[1] + c[1]) / 2, len + 0.1, wall, 0.16, Math.atan2(-(c[1] - a[1]), c[0] - a[0])));
}

/** The platform beside the track, its ramp and landing, and the fence that keeps the lawn off the track. */
function buildPlatform(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const P = PLATFORM;
  const w = P.maxX - P.minX;
  const d = P.maxZ - P.minZ;
  const cx = (P.minX + P.maxX) / 2;
  const cz = (P.minZ + P.maxZ) / 2;
  b.stone.box(w, P.height - 0.07, d, cx, (P.height - 0.07) / 2, cz, 0xcfc9bc);
  b.timber.box(w, 0.07, d, cx, P.height - 0.035, cz, 0xb98a5a, 0, 'turn');
  // a yellow line along the edge by the track
  b.paint.box(w, 0.012, 0.14, cx, P.height + 0.006, P.minZ + 0.22, FAIR.yellow);
  colliders.push(boxCollider(cx, P.height / 2, cz, w, P.height, d));
  // the ramp down to the east, and its landing
  const rampLow = P.maxX + P.rampLength;
  const g = ramp(rampLow, cz, P.maxX, cz, d, P.height);
  colliders.push(collisionOnly(g));
  b.stone.add(g, 0xcfc9bc);
  // rails: the deck's lawn side and west end, both sides of the ramp
  fence(b, colliders, [P.minX, P.maxZ], [P.maxX, P.maxZ], P.height, FAIR.purple);
  fence(b, colliders, [P.minX, P.minZ], [P.minX, P.maxZ], P.height, FAIR.purple);
  for (const z of [P.minZ, P.maxZ]) {
    b.paint.beam([P.maxX, P.height + 1.02, z], [rampLow, 1.02, z], 0.06, FAIR.purple);
    b.paint.beam([P.maxX, P.height + 0.55, z], [rampLow, 0.55, z], 0.06, FAIR.purple);
    for (let i = 0; i <= 3; i++) {
      const x = P.maxX + (P.rampLength * i) / 3;
      const y = P.height * (1 - i / 3);
      b.paint.box(0.09, 1.1, 0.09, x, y + 0.55, z, FAIR.purple);
    }
    colliders.push(boxCollider((P.maxX + rampLow) / 2, 1.3, z, P.rampLength, 2.6, 0.16));
  }
  // the track side of the deck: low gates that stay shut
  b.paint.beam([P.minX, P.height + 0.9, P.minZ], [P.maxX, P.height + 0.9, P.minZ], 0.05, FAIR.yellow);
  for (let x = P.minX; x <= P.maxX + 1e-6; x += 2) b.paint.box(0.07, 0.95, 0.07, x, P.height + 0.475, P.minZ, FAIR.yellow);
  colliders.push(boxCollider(cx, P.height + 0.9, P.minZ, w, 1.8, 0.16));
  // a striped canopy over the deck
  const roof = P.height + 2.9;
  for (const x of [P.minX + 0.3, cx, P.maxX - 0.3]) for (const z of [P.minZ + 0.12, P.maxZ - 0.12]) b.paint.box(0.1, 2.9, 0.1, x, P.height + 1.45, z, FAIR.cream);
  const strips = 14;
  for (let i = 0; i < strips; i++) b.paint.box(w / strips, 0.06, d + 0.7, P.minX + (i + 0.5) * (w / strips), roof + 0.03, cz, i % 2 ? FAIR.cream : FAIR.purple);
  for (const z of [P.minZ - 0.35, P.maxZ + 0.35]) for (let i = 0; i < strips; i++) b.paint.box(w / strips, 0.3, 0.03, P.minX + (i + 0.5) * (w / strips), roof - 0.12, z, i % 2 ? FAIR.purple : FAIR.cream);

  // a fence between the lawn and the low stretch of the track, from the landing to where the track climbs. Past its end, and west of the
  // platform, the lawn runs on under the ride (whose car only ever moves with the student in it)
  fence(b, colliders, [P.landingMaxX, FENCE_Z], [FENCE_END, FENCE_Z]);
  fence(b, colliders, [P.landingMaxX, P.minZ], [P.landingMaxX, FENCE_Z]);
  fence(b, colliders, [rampLow, P.minZ], [P.landingMaxX, P.minZ]);
  // the landing is paved
  b.pavers.box(P.landingMaxX - rampLow, 0.03, d, (rampLow + P.landingMaxX) / 2, 0.015, cz, 0xffffff);
}

/** The car: two seats one behind the other; the student has the front one. */
function buildCar(h: HallCtx): { car: THREE.Group; body: THREE.Mesh; bar: THREE.Mesh; seat: THREE.Object3D } {
  const cb = new Batch('fair-car', h.mats.paint, { uvScale: 2.6 });
  cb.box(1.04, 0.14, 2.5, 0, FLOOR - 0.07, 0, FAIR.dark);
  for (const s of [-1, 1]) {
    cb.box(0.07, 0.46, 2.3, s * 0.52, FLOOR + 0.23, -0.05, FAIR.yellow);
    cb.box(0.075, 0.1, 2.3, s * 0.52, FLOOR + 0.5, -0.05, FAIR.purple);
  }
  cb.box(1.04, 0.5, 0.08, 0, FLOOR + 0.25, -1.24, FAIR.yellow);
  // the nose: a sloping bonnet with a number plate
  cb.add(place(new THREE.BoxGeometry(1.04, 0.07, 0.62), 0, FLOOR + 0.42, 1.0, 0.62, 0, 0), FAIR.purple);
  cb.box(1.04, 0.24, 0.08, 0, FLOOR + 0.12, 1.25, FAIR.purple);
  cb.box(0.9, 0.3, 0.06, 0, FLOOR + 0.5, 0.74, FAIR.dark);
  // seats: the cushion's top is 0.40 m above the floor
  // (the backs are kept low, so the rider is seen from behind)
  for (const z of [0.1, -0.82]) {
    cb.box(0.88, 0.14, 0.44, 0, FLOOR + 0.33, z, FAIR.red);
    cb.box(0.88, 0.52, 0.1, 0, FLOOR + 0.6, z - 0.27, FAIR.red);
  }
  // wheels on the rails
  for (const s of [-1, 1]) for (const z of [-0.85, 0.85]) cb.add(place(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12), s * GAUGE, 0.13, z, 0, 0, Math.PI / 2), FAIR.steel);
  const body = cb.build()!;
  // the lap bar: hinged in front of the rider; it swings up to let them in
  const bb = new Batch('fair-car-bar', h.mats.paint, { uvScale: 2.6 });
  for (const s of [-1, 1]) bb.beam([s * 0.36, 0, 0], [s * 0.36, 0.02, -0.5], 0.05, FAIR.steel);
  bb.add(place(new THREE.CylinderGeometry(0.045, 0.045, 0.78, 10), 0, 0.02, -0.5, 0, 0, Math.PI / 2), FAIR.yellow);
  const bar = bb.build()!;
  bar.position.set(0, FLOOR + 0.64, 0.86);
  const car = new THREE.Group();
  car.name = 'fair-coaster-car';
  car.add(body, bar);
  // where the student sits: the floor under the front seat
  const seat = new THREE.Object3D();
  seat.position.set(0, FLOOR, 0.1);
  return { car, body, bar, seat };
}

const BAR_UP = 1.15;

/** what the Scream meter (src/minigames/games/scream-meter.ts) is handed to run the ride by: found under COASTER_RIG */
export const COASTER_RIG = 'fair-coaster';
export interface CoasterRig {
  /** put the student in the car, which waits. `quiet`: the ride makes no sound of its own, because a microphone listens */
  board(quiet: boolean): void;
  /** the lap bar comes down and the car sets off */
  go(): void;
  /** the ride as it is now; null while the car waits */
  readonly run: CoasterRun | null;
  /** true once the car is back and the student stands on the platform again */
  readonly over: boolean;
  /** over the rider's head */
  readonly voice: THREE.Vector3;
  /** put everything back: the student on the platform and the car beside it */
  end(): void;
}

export interface Coaster {
  rig: CoasterRig;
  /** true while a game runs the ride */
  readonly playing: boolean;
  /** the car: the only part that moves */
  object: THREE.Group;
  interactables: Interactable[];
  /** true while the student is aboard */
  readonly aboard: boolean;
  /** the figure to keep on screen while the student rides */
  gauge(): { label: string; value: string } | null;
  /** the figures of the ride just finished, once, for the board; null when there is nothing new */
  finished(): CoasterRun | null;
  attach(host: Host): void;
  update(dt: number, view: ViewInfo): void;
  dispose(): void;
}

/**
 * Ground cameras for anyone who has asked for less motion: each stands still and only turns to follow the car.
 * `until` is the distance along the rails up to which the camera is used.
 */
const GROUND_CAMERAS: { until: number; at: [number, number, number] }[] = [
  { until: TRACK.lift + 4, at: [-1, 3.4, -123.5] },
  { until: TRACK.release + 30, at: [24, 2.4, -146.5] },
  { until: TRACK.release + 112, at: [34, 2.4, -147] },
  { until: TRACK.brake - 44, at: [16, 2.4, -147.5] },
  { until: Infinity, at: [14, 3.2, -123.4] },
];

export function buildCoaster(h: HallCtx, shell: Batches, inn: Batches, colliders: THREE.BufferGeometry[]): Coaster {
  const legs = buildTrack(shell);
  buildPlatform(inn, colliders);
  trackColliders(colliders, legs);
  const { car, body, bar, seat } = buildCar(h);
  // the pose the seat has now; the car that is drawn catches up with it on the next step
  const pose = new THREE.Object3D();
  pose.add(seat);

  const fr = newFrame();
  const fa = newFrame();
  const basis = new THREE.Matrix4();
  const flat = new THREE.Vector3();
  const setPose = (s: number) => {
    frameOf(trackAt(s), fr);
    pose.position.copy(fr.p);
    pose.quaternion.setFromRotationMatrix(basis.makeBasis(fr.l, fr.u, fr.f));
  };
  setPose(0);
  car.position.copy(pose.position);
  car.quaternion.copy(pose.quaternion);
  bar.rotation.x = BAR_UP;

  let host: Host | null = null;
  let run: CoasterRun | null = null;
  let state: 'idle' | 'waiting' | 'boarding' | 'running' | 'arriving' = 'idle';
  /** set while the Scream meter runs the ride */
  let game: { quiet: boolean; over: boolean } | null = null;
  let aboard = false;
  let clock = 0;
  /** 0 = lap bar up, 1 = down */
  let barDown = 0;
  let arms = 0;
  let done: CoasterRun | null = null;
  let rumble: { set(level: number, freq?: number): void; stop(): void } | null = null;
  let tick = 0;
  let whooshed = false;
  const shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 62 };
  const offAt = new THREE.Vector3(0, -99, 0);
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = () => still || h.ctx.reducedMotion;

  /** Aim the camera for the car at distance s along the rails. */
  const aim = (s: number) => {
    const here = trackAt(s);
    if (reduced()) {
      const cam = GROUND_CAMERAS.find((c) => s < c.until) ?? GROUND_CAMERAS[GROUND_CAMERAS.length - 1];
      shot.position.set(...cam.at);
      shot.target.set(here.x, here.y + 0.9, here.z);
      shot.fov = 42;
      return;
    }
    shot.fov = 62;
    if (s >= TRACK.lift && s < TRACK.release - 1.5) {
      // up the lift hill: from ahead and to one side, looking back at the rider with the fair spread out below
      frameOf(trackAt(s + 5.2), fa);
      flat.set(fa.l.x, 0, fa.l.z).normalize();
      shot.position.copy(fa.p).addScaledVector(UP, 2.3).addScaledVector(flat, 2.6);
      shot.target.set(here.x, here.y + 1.05, here.z);
    } else {
      // everywhere else the camera rides the track a little way behind the car, above the rails
      // and a little to one side, so the rider is not hidden behind the back of the car
      frameOf(trackAt(s - 5.6), fa);
      flat.set(fa.l.x, 0, fa.l.z).normalize();
      shot.position.copy(fa.p).addScaledVector(UP, 2.6).addScaledVector(flat, 1.25);
      const ahead = trackAt(s + 2.4);
      shot.target.set(ahead.x, ahead.y + 0.95, ahead.z);
    }
  };

  const stand = PLATFORM.stand;
  const putDown = () => {
    if (!host || !aboard) return;
    aboard = false;
    offAt.set(0, -99, 0);
    host.player.seat = null;
    host.player.armsUp = false;
    host.player.kinematic = false;
    host.setShot(null);
    host.hold(false);
    host.player.teleport(stand.x, stand.z, stand.yaw, PLATFORM.height);
  };

  const sitDown = (host: Host) => {
    clock = 0;
    aboard = true;
    done = null;
    host.player.kinematic = true;
    host.player.seat = seat;
    host.player.armsUp = false;
    aim(0);
    host.setShot(shot);
  };
  const board = () => {
    if (!host || state !== 'idle' || !host.exploring()) return;
    state = 'boarding';
    host.hold(true);
    sitDown(host);
    host.sound('click');
  };
  /** the car back at the platform, empty and silent, wherever it was */
  const reset = () => {
    state = 'idle';
    run = null;
    clock = 0;
    barDown = 0;
    rumble?.stop();
    rumble = null;
    setPose(0);
  };
  const voice = new THREE.Vector3();
  const rig: CoasterRig = {
    board(quiet) {
      if (!host || game) return;
      reset();
      game = { quiet, over: false };
      state = 'waiting';
      sitDown(host);
    },
    go() {
      if (state !== 'waiting') return;
      state = 'boarding';
      clock = 0;
      host?.sound('click');
    },
    get run() {
      return run;
    },
    get over() {
      return !!game?.over;
    },
    voice,
    end() {
      if (!game) return;
      game = null;
      putDown();
      reset();
    },
  };

  const interactables: Interactable[] = [
    {
      id: 'fair-coaster',
      kind: 'use',
      position: new THREE.Vector3(stand.x, PLATFORM.height, stand.z),
      radius: 2.6,
      prompt: 'Ride the roller coaster',
      enabled: () => state === 'idle' && !!host && host.exploring(),
      onInteract: board,
    },
    // the one thing a rider can do: stop their own ride. They are put back on the platform at once.
    { id: 'fair-coaster-off', kind: 'use', position: offAt, radius: 4, prompt: 'Get off the ride', enabled: () => aboard && state !== 'arriving', onInteract: () => putDown() },
  ];

  return {
    object: car,
    interactables,
    rig,
    get playing() {
      return !!game;
    },
    get aboard() {
      return aboard;
    },
    gauge() {
      // (a game shows them on its own tiles)
      if (game) return null;
      if (!aboard || !run) return aboard ? { label: 'Roller coaster', value: `${COASTER.railLow.toFixed(0)} m up · 0 m/s` } : null;
      return { label: 'Roller coaster', value: `${Math.round(run.height)} m up · ${Math.round(run.v)} m/s` };
    },
    finished() {
      const out = done;
      done = null;
      return out;
    },
    attach(next) {
      host = next;
    },
    update(dt, view) {
      // what is drawn now is the pose the seat was given on the last step
      car.position.copy(pose.position);
      car.quaternion.copy(pose.quaternion);
      if (!host) return;
      const near = Math.abs(view.player.x - 25) < 70 && view.player.z < -100;
      if (state === 'boarding') {
        clock += dt;
        barDown = Math.min(1, clock / 0.9);
        if (clock > 1.5) {
          state = 'running';
          run = new CoasterRun();
          whooshed = false;
          host.sound('click');
        }
      } else if (state === 'running' && run) {
        run.step(dt);
        setPose(run.s);
        const t = trackAt(run.s);
        // arms up on the drops
        const dropping = run.phase === 'run' && t.ty < -0.18;
        arms = dropping ? 1.1 : Math.max(0, arms - dt);
        if (aboard) host.player.armsUp = arms > 0;
        if (run.phase === 'lift') {
          tick -= dt;
          if (tick <= 0 && near && !game?.quiet) {
            tick = 0.3;
            host.sound('tick');
          }
        }
        if (run.phase === 'run' && !whooshed && t.ty < -0.5 && near) {
          whooshed = true;
          if (!game?.quiet) host.sound('whoosh');
        }
        if (near && run.phase !== 'station' && !game?.quiet) {
          rumble ??= host.voice('noise', 300);
          rumble.set(Math.min(0.34, 0.03 + run.v / 70), 220 + run.v * 28);
        }
        if (run.done) {
          state = 'arriving';
          clock = 0;
          rumble?.stop();
          rumble = null;
          if (near) host.sound('thud');
        }
      } else if (state === 'arriving') {
        clock += dt;
        barDown = Math.max(0, 1 - clock / 0.7);
        if (clock > 0.9) {
          state = 'idle';
          if (aboard && run) {
            // only a ride that was ridden to the end counts
            done = run;
            putDown();
            host.did('fair-coaster');
          }
          if (game) game.over = true;
          run = null;
          setPose(0);
        }
      }
      bar.rotation.x = BAR_UP * (1 - barDown);
      if (aboard) {
        const s = run ? run.s : 0;
        host.player.position.set(pose.position.x, pose.position.y + FLOOR, pose.position.z);
        host.player.facing = Math.atan2(fr.f.x, fr.f.z);
        offAt.copy(host.player.position);
        voice.copy(pose.position).addScaledVector(fr.u, 1.75);
        aim(s);
      }
    },
    dispose() {
      rumble?.stop();
      rumble = null;
      body.geometry.dispose();
      bar.geometry.dispose();
    },
  };
}
