// The gantry: a steel tower beside the rocket with a lift the student rides, a top platform level with the
// crew capsule, and the access arm across to the capsule's hatch.
//
// The collision mesh never moves, so the lift carries the student itself: while the car travels the game
// holds the student still and this file moves them with the car. At each end they stand on fixed floor.
import * as THREE from 'three';
import { boxCollider } from '../../core/geo';
import { clamp } from '../../core/math';
import type { Host, Interactable, ViewInfo } from '../../core/types';
import { Batch } from '../campus/base/kit';
import { HALL_COLOURS } from '../campus/base/signs';
import type { Batches, HallCtx } from '../hall';
import { GANTRY, ROCKET } from './layout';

const STEEL = 0x8d949c;
const STEEL_DARK = 0x5a616b;
const PLATE = 0x7b838e;
const PANEL = 0xe4e7ea;
const ACCENT = new THREE.Color(HALL_COLOURS.rocket.main).getHex();
const G = GANTRY;
const L = G.lift;
/** the shaft: the lift's bay in the west half of the tower */
const SHAFT = { minX: L.x - L.half - 0.1, maxX: L.x + L.half, minZ: L.z - L.half - 0.1, maxZ: L.z + L.half + 0.1 };
const FLOOR = 4;
const RAIL = 1.15;
/** where the car's floor is at each end of its travel */
const LOW = 0.05;
const HIGH = G.level;

export interface Gantry {
  /** the moving parts: the lift car and its gate */
  object: THREE.Group;
  interactables: Interactable[];
  attach(host: Host): void;
  /** `rocketHome` is false while the rocket is away from its table: the lift then stays down */
  update(dt: number, view: ViewInfo, rocketHome: boolean): void;
  dispose(): void;
}

/** Posts and two rails along a line that runs north-south or east-west, with a wall to match. */
export function railing(b: Batches, colliders: THREE.BufferGeometry[], a: [number, number], c: [number, number], y: number, colour = STEEL): void {
  const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const n = Math.max(1, Math.round(len / 1.6));
  for (let i = 0; i <= n; i++) b.steel.box(0.07, RAIL, 0.07, a[0] + ((c[0] - a[0]) * i) / n, y + RAIL / 2, a[1] + ((c[1] - a[1]) * i) / n, colour);
  for (const hgt of [RAIL, RAIL * 0.55]) b.steel.beam([a[0], y + hgt, a[1]], [c[0], y + hgt, c[1]], 0.06, colour);
  b.steel.beam([a[0], y + 0.08, a[1]], [c[0], y + 0.08, c[1]], 0.1, STEEL_DARK);
  colliders.push(boxCollider((a[0] + c[0]) / 2, y + 0.7, (a[1] + c[1]) / 2, Math.abs(c[0] - a[0]) + 0.12, 1.4, Math.abs(c[1] - a[1]) + 0.12));
}

export function buildGantry(h: HallCtx, b: Batches, colliders: THREE.BufferGeometry[]): Gantry {
  const cx = (G.minX + G.maxX) / 2;
  const cz = (G.minZ + G.maxZ) / 2;
  const levels = Math.floor(G.top / FLOOR);

  /* ---- the tower: columns, a frame at every floor, bracing ---- */
  const corners: [number, number][] = [
    [G.minX, G.minZ],
    [G.maxX, G.minZ],
    [G.maxX, G.maxZ],
    [G.minX, G.maxZ],
  ];
  for (const [x, z] of corners) {
    b.steel.box(0.5, G.top, 0.5, x, G.top / 2, z, STEEL);
    colliders.push(boxCollider(x, G.top / 2, z, 0.6, G.top, 0.6));
  }
  // the two posts that close the lift's bay
  for (const z of [G.minZ, G.maxZ]) {
    b.steel.box(0.3, G.top, 0.3, SHAFT.maxX, G.top / 2, z, STEEL);
    colliders.push(boxCollider(SHAFT.maxX, G.top / 2, z, 0.4, G.top, 0.4));
  }
  const frame = (y: number, thick = 0.26) => {
    for (let i = 0; i < 4; i++) {
      const p = corners[i];
      const q = corners[(i + 1) % 4];
      b.steel.beam([p[0], y, p[1]], [q[0], y, q[1]], thick, STEEL);
    }
  };
  for (let k = 1; k <= levels; k++) frame(k * FLOOR);
  frame(G.top, 0.3);
  const brace = (p: [number, number], q: [number, number], y0: number, y1: number, cross: boolean) => {
    b.steel.beam([p[0], y0, p[1]], [q[0], y1, q[1]], 0.14, STEEL_DARK);
    if (cross) b.steel.beam([q[0], y0, q[1]], [p[0], y1, p[1]], 0.14, STEEL_DARK);
  };
  for (let k = 0; k < levels; k++) {
    const y0 = k * FLOOR + 0.15;
    const y1 = (k + 1) * FLOOR - 0.15;
    const top = k * FLOOR === G.level;
    // west face: crossed all the way up
    brace([G.minX, G.minZ], [G.minX, G.maxZ], y0, y1, true);
    // north face: the lift's bay is braced; the landing's bay is open at the ground, where the student walks in
    brace([G.minX, G.minZ], [SHAFT.maxX, G.minZ], y0, y1, false);
    if (k > 0) brace([SHAFT.maxX, G.minZ], [G.maxX, G.minZ], y0, y1, k % 2 === 0);
    // south face: open at the top, where the platform runs on to the south
    if (!top) {
      brace([G.minX, G.maxZ], [SHAFT.maxX, G.maxZ], y0, y1, false);
      brace([SHAFT.maxX, G.maxZ], [G.maxX, G.maxZ], y0, y1, k % 2 === 1);
    }
    // east face: open at the top for the access arm
    if (!top) brace([G.maxX, G.minZ], [G.maxX, G.maxZ], y0, y1, k % 2 === 0);
  }
  // guide rails for the lift, and a mast with a beacon
  for (const z of [SHAFT.minZ + 0.25, SHAFT.maxZ - 0.25]) b.steel.box(0.12, G.top, 0.12, SHAFT.minX + 0.12, G.top / 2, z, STEEL_DARK);
  b.steel.box(0.16, 5.5, 0.16, cx, G.top + 2.75, cz, STEEL);
  b.paint.box(0.34, 0.34, 0.34, cx, G.top + 5.6, cz, ACCENT);
  // a roof over the lift's machinery
  b.paint.box(G.maxX - G.minX + 0.4, 0.14, G.maxZ - G.minZ + 0.4, cx, G.top + 0.2, cz, PANEL);

  /* ---- at the ground the tower is closed on every side but the landing's north bay ---- */
  colliders.push(boxCollider(cx, 2, G.maxZ, G.maxX - G.minX, 4, 0.3));
  colliders.push(boxCollider(G.maxX, 2, cz, 0.3, 4, G.maxZ - G.minZ));
  colliders.push(boxCollider(G.minX, 2, cz, 0.3, 4, G.maxZ - G.minZ));
  colliders.push(boxCollider((G.minX + SHAFT.maxX) / 2, 2, G.minZ, SHAFT.maxX - G.minX, 4, 0.3));

  /* ---- the shaft's walls: only its east side is ever open ---- */
  colliders.push(boxCollider(SHAFT.minX - 0.1, G.top / 2, L.z, 0.2, G.top, SHAFT.maxZ - SHAFT.minZ + 0.4));
  colliders.push(boxCollider(L.x, G.top / 2, SHAFT.minZ - 0.1, SHAFT.maxX - SHAFT.minX, G.top, 0.2));
  colliders.push(boxCollider(L.x, G.top / 2, SHAFT.maxZ + 0.1, SHAFT.maxX - SHAFT.minX, G.top, 0.2));
  // expanded-metal infill on the shaft at the ground and at the top, where people stand beside it
  for (const y of [0, G.level]) {
    b.paint.box(0.05, 2.4, SHAFT.maxZ - SHAFT.minZ, SHAFT.minX - 0.05, y + 1.25, L.z, STEEL_DARK);
    for (const z of [SHAFT.minZ - 0.05, SHAFT.maxZ + 0.05]) b.paint.box(SHAFT.maxX - SHAFT.minX, 2.4, 0.05, L.x, y + 1.25, z, STEEL_DARK);
  }

  /* ---- the top platform: round the lift's bay and on to the south wing ---- */
  const y = G.level;
  const slab = (x0: number, x1: number, z0: number, z1: number, colour = PLATE) => b.paint.box(x1 - x0, 0.22, z1 - z0, (x0 + x1) / 2, y - 0.11, (z0 + z1) / 2, colour);
  slab(G.minX, G.maxX, G.minZ, SHAFT.minZ);
  slab(SHAFT.maxX, G.maxX, SHAFT.minZ, SHAFT.maxZ);
  slab(G.minX, G.maxX, SHAFT.maxZ, G.wingMaxZ);
  slab(G.minX, SHAFT.minX, SHAFT.minZ, SHAFT.maxZ);
  colliders.push(boxCollider(cx, y - 0.15, (G.minZ + G.wingMaxZ) / 2, G.maxX - G.minX, 0.3, G.wingMaxZ - G.minZ));
  // beams and struts that carry the wing
  for (const x of [G.minX, G.maxX]) {
    b.steel.beam([x, y - 0.3, G.maxZ], [x, y - 0.3, G.wingMaxZ], 0.26, STEEL);
    b.steel.beam([x, y - FLOOR - 1.5, G.maxZ], [x, y - 0.4, G.wingMaxZ - 0.3], 0.2, STEEL_DARK);
  }
  b.steel.beam([G.minX, y - 0.3, G.wingMaxZ], [G.maxX, y - 0.3, G.wingMaxZ], 0.26, STEEL);
  // rails on the open edges; weather screens round the south-east corner, where an exhibit stands
  const A = G.arm;
  const az0 = ROCKET.z - A.halfWidth;
  const az1 = ROCKET.z + A.halfWidth;
  railing(b, colliders, [G.minX, G.minZ], [G.maxX, G.minZ], y);
  railing(b, colliders, [G.minX, G.minZ], [G.minX, G.wingMaxZ], y);
  railing(b, colliders, [G.maxX, G.minZ], [G.maxX, az0], y);
  railing(b, colliders, [G.maxX, az1], [G.maxX, G.maxZ], y);
  const screenH = 2.7;
  b.paint.box(0.1, screenH, G.wingMaxZ - G.maxZ, G.maxX, y + screenH / 2, (G.maxZ + G.wingMaxZ) / 2, PANEL);
  b.paint.box(G.maxX - G.minX, screenH, 0.1, cx, y + screenH / 2, G.wingMaxZ, PANEL);
  b.paint.box(0.14, 0.3, G.wingMaxZ - G.maxZ, G.maxX, y + screenH - 0.5, (G.maxZ + G.wingMaxZ) / 2, ACCENT);
  b.paint.box(G.maxX - G.minX, 0.3, 0.14, cx, y + screenH - 0.5, G.wingMaxZ, ACCENT);
  colliders.push(boxCollider(G.maxX, y + screenH / 2, (G.maxZ + G.wingMaxZ) / 2, 0.25, screenH, G.wingMaxZ - G.maxZ));
  colliders.push(boxCollider(cx, y + screenH / 2, G.wingMaxZ, G.maxX - G.minX, screenH, 0.25));

  /* ---- the access arm ---- */
  b.paint.box(A.maxX - A.minX, 0.2, A.halfWidth * 2, (A.minX + A.maxX) / 2, y - 0.1, ROCKET.z, PLATE);
  colliders.push(boxCollider((A.minX + A.maxX) / 2, y - 0.15, ROCKET.z, A.maxX - A.minX + 0.3, 0.3, A.halfWidth * 2));
  for (const z of [az0, az1]) {
    // a solid side panel with a band in the hall's colour, a truss under it and a stay from the tower
    b.paint.box(A.maxX - A.minX, 1.05, 0.08, (A.minX + A.maxX) / 2, y + 0.55, z, PANEL);
    b.paint.box(A.maxX - A.minX, 0.2, 0.1, (A.minX + A.maxX) / 2, y + 0.85, z, ACCENT);
    b.steel.beam([A.minX, y - 1.1, z], [A.maxX, y - 0.3, z], 0.16, STEEL);
    b.steel.beam([A.minX, y - 0.3, z], [A.maxX, y - 0.3, z], 0.18, STEEL);
    b.steel.beam([A.minX, G.top, z], [A.maxX - 0.25, y + 1.15, z], 0.08, STEEL_DARK);
    colliders.push(boxCollider((A.minX + A.maxX) / 2, y + 0.7, z, A.maxX - A.minX, 1.4, 0.16));
  }
  // hoops over the arm
  for (let x = A.minX + 1.2; x < A.maxX; x += 2.2) {
    for (const z of [az0, az1]) b.steel.box(0.08, 2.5, 0.08, x, y + 1.25, z, STEEL);
    b.steel.box(0.08, 0.08, A.halfWidth * 2, x, y + 2.5, ROCKET.z, STEEL);
  }

  /* ---- the lift car and its gate: the only parts that move ---- */
  const object = new THREE.Group();
  object.name = 'rocket-lift';
  const car = new THREE.Group();
  const cb = new Batch('rocket-lift-car', h.mats.paint, { uvScale: 2.6 });
  const w = L.half * 2 - 0.1;
  cb.box(w, 0.05, w, 0, -0.025, 0, PLATE);
  cb.box(w, 0.1, w, 0, 2.55, 0, PANEL);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cb.box(0.1, 2.5, 0.1, sx * (w / 2 - 0.05), 1.25, sz * (w / 2 - 0.05), STEEL);
  // solid lower panels on three sides, bars above them
  cb.box(0.05, 1.05, w - 0.2, -w / 2 + 0.03, 0.55, 0, ACCENT);
  for (const sz of [-1, 1]) {
    cb.box(w - 0.2, 1.05, 0.05, 0, 0.55, sz * (w / 2 - 0.03), ACCENT);
    cb.box(w - 0.2, 0.05, 0.05, 0, 1.75, sz * (w / 2 - 0.03), STEEL);
  }
  cb.box(0.05, 0.05, w - 0.2, -w / 2 + 0.03, 1.75, 0, STEEL);
  // the lift's control post
  cb.box(0.14, 1.1, 0.14, -w / 2 + 0.3, 0.55, -w / 2 + 0.3, STEEL_DARK);
  cb.box(0.2, 0.24, 0.16, -w / 2 + 0.3, 1.2, -w / 2 + 0.3, 0xe2a51f);
  const cage = cb.build()!;
  const gb = new Batch('rocket-lift-gate', h.mats.paint, { uvScale: 2.6 });
  for (const gy of [0.3, 0.75, 1.2]) gb.box(0.05, 0.07, w - 0.2, 0, gy, 0, 0xe2a51f);
  for (const gz of [-0.9, 0, 0.9]) gb.box(0.05, 1.0, 0.05, 0, 0.75, gz, 0xe2a51f);
  const gate = gb.build()!;
  gate.position.x = w / 2 - 0.03;
  car.add(cage, gate);
  car.position.set(L.x, LOW, L.z);
  object.add(car);

  let host: Host | null = null;
  let y0 = LOW;
  let speed = 0;
  /** where the car is going: the bottom or the top */
  let goal: 'low' | 'high' = 'low';
  let riding = false;
  /** 0 = gate open, 1 = closed */
  let shut = 0;
  let hum: { set(level: number, freq?: number): void; stop(): void } | null = null;
  let home = true;
  let told = false;

  const atGoal = () => Math.abs(y0 - (goal === 'low' ? LOW : HIGH)) < 1e-3;
  const inCar = (p: THREE.Vector3) => Math.abs(p.x - L.x) < L.half - 0.35 && Math.abs(p.z - L.z) < L.half - 0.35 && Math.abs(p.y - y0) < 0.6;
  const ride = (to: 'low' | 'high') => {
    if (!host || riding || !atGoal() || !inCar(host.player.position)) return;
    if (to === 'high' && !home) {
      host.note('Lift held', 'The lift stays down until the rocket is back on its table.');
      return;
    }
    riding = true;
    goal = to;
    host.hold(true);
    host.player.kinematic = true;
    host.sound('click');
  };

  const interactables: Interactable[] = [
    { id: 'rocket-lift-up', kind: 'use', position: new THREE.Vector3(L.x, 0, L.z), radius: 1.5, prompt: 'Ride the lift up', enabled: () => !riding && goal === 'low' && atGoal() && !!host && inCar(host.player.position), onInteract: () => ride('high') },
    { id: 'rocket-lift-down', kind: 'use', position: new THREE.Vector3(L.x, HIGH, L.z), radius: 1.5, prompt: 'Ride the lift down', enabled: () => !riding && goal === 'high' && atGoal() && !!host && inCar(host.player.position), onInteract: () => ride('low') },
  ];

  return {
    object,
    interactables,
    attach(next) {
      host = next;
    },
    update(dt, view, rocketHome) {
      home = rocketHome;
      const p = view.player;
      const near = Math.abs(p.x - cx) < 30 && Math.abs(p.z - cz) < 30;
      // with nobody aboard, the car goes to whichever end the student is at
      if (!riding && host?.exploring()) {
        const want = p.y > G.level / 2 ? 'high' : 'low';
        if (want !== goal && near && !inCar(p)) goal = want;
      }
      const target = goal === 'low' ? LOW : HIGH;
      const moving = Math.abs(y0 - target) > 1e-3;
      // the gate shuts before the car moves and opens when it has stopped
      shut = clamp(shut + (moving ? dt : -dt) * 2.2, 0, 1);
      if (moving && shut >= 1) {
        const left = Math.abs(target - y0);
        // speed up gently, and slow down so as to stop on the mark
        const cap = Math.min(L.speed, Math.sqrt(2 * 1.6 * left) + 0.15);
        speed = Math.min(cap, speed + 1.6 * dt);
        const step = Math.min(left, speed * dt);
        y0 += Math.sign(target - y0) * step;
        if (Math.abs(target - y0) <= 1e-3) {
          y0 = target;
          speed = 0;
          host?.sound('thud');
        }
      }
      car.position.y = y0;
      gate.position.y = 1.55 * (1 - shut);
      if (host) {
        if (riding) {
          host.player.position.y = y0;
          if (!moving && shut <= 0) {
            riding = false;
            if (goal === 'high') host.player.position.y = HIGH;
            host.player.kinematic = false;
            host.hold(false);
            if (goal === 'high' && !told) {
              told = true;
              host.note('Top of the gantry', 'Walk across the access arm to the crew capsule.');
            }
          }
        } else {
          // the gates at the landings: nobody steps into the shaft while the car is away or moving
          const here = Math.abs(p.y - y0) < 0.6 && !moving;
          if (!here && p.x < SHAFT.maxX + 0.32 && p.z > SHAFT.minZ && p.z < SHAFT.maxZ && (p.y < 3 || Math.abs(p.y - HIGH) < 3)) host.player.position.x = SHAFT.maxX + 0.32;
          // and nobody walks off the end of the arm while the rocket is away
          if (!home && p.y > HIGH - 2 && p.x > G.arm.maxX - 0.6) host.player.position.x = G.arm.maxX - 0.6;
        }
        if (moving && shut >= 1 && near) {
          hum ??= host.voice('triangle', 64);
          hum.set(0.1 + 0.12 * (speed / L.speed), 58 + 22 * (speed / L.speed));
        } else if (hum) {
          hum.stop();
          hum = null;
        }
      }
    },
    dispose() {
      hum?.stop();
      hum = null;
      cage.geometry.dispose();
      gate.geometry.dispose();
    },
  };
}
