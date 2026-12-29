// The big wheel of the carnival: two rims on a hub 13 m up, with ten open cabins that hang from the rims and stay upright.
// It is a ride, not a station: the student gets on at the bottom, goes round twice and sees the museum from 24 m. A chip on
// the screen shows the height and how hard the seat pushes, which is less at the top than at the bottom
// (bigwheel.model.ts). As on the other rides, what is drawn is one step behind the seat, so that the student's character,
// the cabin and the camera all show the same instant.
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import { TAU } from '../../core/math';
import type { CameraShot, Host, Interactable, ViewInfo } from '../../core/types';
import { Batch } from '../campus/base/kit';
import type { Batches, HallCtx } from '../hall';
import { FAIR, fence } from './coaster';
import { WheelRun } from './bigwheel.model';
import { BIG_WHEEL } from './layout';

const W = BIG_WHEEL;
/** the rims are this far north and south of the middle */
const HALF = 1.02;
/** a cabin's floor hangs this far below the rims */
const DROP = 2.05;
const BULBS = [0xffd34d, 0xff6b5a, 0x4dc3ff, 0x7be08a, 0xffffff];
/** how fast it turns with nobody on it, rad/s */
const IDLE = 0.06;

type P3 = [number, number, number];
function bar(b: Batch, a: P3, c: P3, thick: number, colour: number): void {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const len = d.length();
  const g = new THREE.CylinderGeometry(thick * 0.7071, thick * 0.7071, len, 4, 1, true).rotateY(Math.PI / 4);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  b.add(g.translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), colour);
}

/** The legs, the hub's axle, the boarding deck and the fence round it all. */
function buildStill(shell: Batches, inn: Batches, colliders: THREE.BufferGeometry[]): void {
  const b = shell.paint as Batch;
  for (const s of [-1, 1]) {
    const z = W.z + s * (HALF + 0.55);
    for (const x of [-1, 1]) {
      bar(b, [W.x + x * 5.6, 0, z + s * 0.9], [W.x + x * 0.25, W.hub, z], 0.42, FAIR.purple);
      inn.stone.box(1.1, 0.3, 1.1, W.x + x * 5.6, 0.15, z + s * 0.9, 0xcfc9bc);
      colliders.push(boxCollider(W.x + x * 5.3, 1.5, z + s * 0.86, 0.9, 3, 0.9));
    }
    bar(b, [W.x - 2.75, W.hub * 0.49, z + s * 0.46], [W.x + 2.75, W.hub * 0.49, z + s * 0.46], 0.2, FAIR.cream);
    b.add(place(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 20), W.x, W.hub, z, Math.PI / 2), FAIR.yellow);
  }
  b.add(place(new THREE.CylinderGeometry(0.22, 0.22, 2 * (HALF + 0.6), 12), W.x, W.hub, W.z, Math.PI / 2), FAIR.dark);
  // the fence, open towards the square where the student gets on
  const [x0, x1, z0, z1] = [W.x - 7.6, W.x + 7.6, W.z - 3.4, W.z + 3.1];
  fence(inn, colliders, [x0, z1], [W.x - 1.3, z1]);
  fence(inn, colliders, [W.x + 1.3, z1], [x1, z1]);
  fence(inn, colliders, [x0, z0], [x1, z0]);
  fence(inn, colliders, [x0, z0], [x0, z1]);
  fence(inn, colliders, [x1, z0], [x1, z1]);
  // nobody walks in under the cabins
  colliders.push(boxCollider(W.x, 1.5, W.z, 11, 3, 2.6));
  for (const s of [-1, 1]) {
    inn.paint.box(0.16, 2.3, 0.16, W.x + s * 1.3, 1.15, z1, FAIR.purple);
    inn.paint.add(place(new THREE.SphereGeometry(0.16, 10, 8), W.x + s * 1.3, 2.42, z1), FAIR.yellow);
  }
  inn.paint.box(2.4, 0.03, 1.3, W.x, 0.015, W.z + 2.2, FAIR.yellow);
}

function rimsGeometry(h: HallCtx): THREE.Mesh {
  const b = new Batch('fair-big-wheel', h.mats.paint, { uvScale: 2.6 });
  const n = W.cabins * 3;
  const at = (i: number, r: number, z: number): P3 => [Math.sin((i / n) * TAU) * r, -Math.cos((i / n) * TAU) * r, z];
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      bar(b, at(i, W.radius, s * HALF), at(i + 1, W.radius, s * HALF), 0.2, FAIR.cream);
      bar(b, at(i, W.radius - 1.5, s * HALF), at(i + 1, W.radius - 1.5, s * HALF), 0.13, FAIR.teal);
      bar(b, at(i, W.radius, s * HALF), at(i + (i % 2 ? 1 : -1), W.radius - 1.5, s * HALF), 0.1, FAIR.cream);
      b.add(new THREE.OctahedronGeometry(0.15).translate(...at(i + 0.5, W.radius + 0.12, s * (HALF + 0.12))), BULBS[i % BULBS.length]);
    }
    for (let i = 0; i < W.cabins; i++) {
      bar(b, [0, 0, s * (HALF - 0.1)], at(i * 3, W.radius, s * HALF), 0.11, i % 2 ? FAIR.yellow : FAIR.red);
      for (let k = 1; k < 5; k++) b.add(new THREE.OctahedronGeometry(0.1).translate(...at(i * 3, (W.radius - 1.6) * (k / 5) + 1, s * (HALF + 0.12))), BULBS[(i + k) % BULBS.length]);
    }
  }
  // the bars the cabins hang from
  for (let i = 0; i < W.cabins; i++) bar(b, at(i * 3, W.radius, -HALF), at(i * 3, W.radius, HALF), 0.12, FAIR.dark);
  return b.build()!;
}

/** One cabin about the bar it hangs from: a tub with a bench that faces south, and a roof on two hoops. */
function cabinGeometry(h: HallCtx): THREE.Mesh {
  const b = new Batch('fair-cabin', h.mats.paint, { uvScale: 2.6 });
  const y = -DROP;
  b.box(1.5, 0.08, 1.24, 0, y - 0.04, 0, FAIR.dark);
  for (const s of [-1, 1]) b.box(0.05, 0.62, 1.24, s * 0.74, y + 0.31, 0, 0xffffff);
  b.box(1.5, 0.9, 0.05, 0, y + 0.45, -0.6, 0xffffff);
  b.box(1.5, 0.46, 0.05, 0, y + 0.23, 0.6, 0xffffff);
  b.box(1.4, 0.1, 0.44, 0, y + 0.35, -0.3, FAIR.dark);
  b.box(1.56, 0.06, 0.07, 0, y + 0.92, -0.6, FAIR.yellow);
  b.box(1.56, 0.06, 0.07, 0, y + 0.49, 0.6, FAIR.yellow);
  for (const x of [-1, 1]) for (const z of [-1, 1]) bar(b, [x * 0.72, y + (z < 0 ? 0.9 : 0.46), z * 0.58], [x * 0.5, -0.12, z * 0.2], 0.06, FAIR.cream);
  b.add(place(new THREE.ConeGeometry(1.12, 0.42, 8, 1), 0, 0.12, 0, 0, Math.PI / 8), 0xffffff);
  b.box(0.2, 0.2, 0.5, 0, -0.06, 0, FAIR.dark);
  return b.build()!;
}

export interface BigWheel {
  object: THREE.Group;
  interactables: Interactable[];
  readonly aboard: boolean;
  gauge(): { label: string; value: string } | null;
  attach(host: Host): void;
  update(dt: number, view: ViewInfo): void;
  dispose(): void;
}

export function buildBigWheel(h: HallCtx, shell: Batches, inn: Batches, colliders: THREE.BufferGeometry[]): BigWheel {
  buildStill(shell, inn, colliders);
  const object = new THREE.Group();
  object.name = 'fair-big-wheel';
  object.position.set(W.x, W.hub, W.z);
  const rims = rimsGeometry(h);
  const one = cabinGeometry(h);
  const cabins = new THREE.InstancedMesh(one.geometry, one.material, W.cabins);
  cabins.name = 'fair-cabins';
  cabins.castShadow = true;
  const tints = [FAIR.red, FAIR.teal, FAIR.yellow, FAIR.purple, 0x3f7fd0];
  for (let i = 0; i < W.cabins; i++) cabins.setColorAt(i, new THREE.Color(tints[i % tints.length]).lerp(new THREE.Color(0xffffff), 0.25));
  cabins.boundingSphere = new THREE.Sphere(new THREE.Vector3(), W.radius + 3);
  object.add(rims, cabins);

  /** how far the wheel has turned: cabin i is at turn + i/n of a round from the bottom */
  let turn = 0;
  let speed = IDLE;
  /** the cabin the student sits in */
  let mine = 0;
  const seat = new THREE.Object3D();
  object.add(seat);
  const m = new THREE.Matrix4();
  const put = (): void => {
    rims.rotation.z = turn;
    for (let i = 0; i < W.cabins; i++) {
      const a = turn + (i / W.cabins) * TAU;
      cabins.setMatrixAt(i, m.makeTranslation(Math.sin(a) * W.radius, -Math.cos(a) * W.radius, 0));
    }
    cabins.instanceMatrix.needsUpdate = true;
  };
  put();

  let host: Host | null = null;
  let run: WheelRun | null = null;
  let state: 'idle' | 'coming' | 'boarding' | 'running' = 'idle';
  let clock = 0;
  let from = 0;
  let to = 0;
  let aboard = false;
  let passed = 0;
  const offAt = new THREE.Vector3(0, -99, 0);
  const at = new THREE.Vector3();
  const shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 62 };
  const reduced = (): boolean => h.ctx.reducedMotion;
  const place3 = (): void => {
    const a = turn + (mine / W.cabins) * TAU;
    seat.position.set(Math.sin(a) * W.radius, -Math.cos(a) * W.radius - DROP, -0.24);
  };
  const aim = (): void => {
    seat.getWorldPosition(at);
    if (reduced()) {
      // from the square: the camera stands still and turns to follow
      shot.position.set(W.x + 6, 2.2, W.z + 24);
      shot.target.set(at.x, at.y + 1, at.z);
      shot.fov = 48;
      return;
    }
    // in the cabin, over the student's shoulder and between the two rims, so that nothing of the wheel passes before it
    shot.position.set(at.x + 0.34, at.y + 1.52, at.z - 0.56);
    shot.target.set(at.x - 0.1, at.y + 0.75, at.z + 4);
    shot.fov = 72;
  };
  const putDown = (): void => {
    if (!host || !aboard) return;
    aboard = false;
    offAt.set(0, -99, 0);
    host.player.seat = null;
    host.player.kinematic = false;
    host.setShot(null);
    host.hold(false);
    host.player.teleport(W.stand.x, W.stand.z, W.stand.yaw, 0);
  };
  const board = (): void => {
    if (!host || state !== 'idle' || !host.exploring()) return;
    // the next cabin to come down stops at the bottom
    const n = W.cabins;
    const step = TAU / n;
    const steps = Math.ceil((turn + 0.12) / step);
    from = turn;
    to = steps * step;
    mine = (((-steps % n) + n) % n);
    state = 'coming';
    clock = 0;
    host.hold(true);
    host.sound('click');
  };

  const interactables: Interactable[] = [
    { id: 'fair-big-wheel', kind: 'use', position: new THREE.Vector3(W.stand.x, 0, W.stand.z), radius: 2.4, prompt: 'Ride the big wheel', enabled: () => state === 'idle' && !!host && host.exploring(), onInteract: board },
    { id: 'fair-big-wheel-off', kind: 'use', position: offAt, radius: 4, prompt: 'Get off the ride', enabled: () => aboard, onInteract: putDown },
  ];

  return {
    object,
    interactables,
    get aboard() {
      return aboard;
    },
    gauge() {
      if (!aboard || !run) return null;
      return { label: 'Big wheel', value: `${Math.round(run.height)} m up · seat pushes ${Math.round(run.push)} N` };
    },
    attach(next) {
      host = next;
    },
    update(dt, view) {
      // what is drawn now is the pose the seat was given on the last step
      put();
      if (state === 'idle') {
        speed += (IDLE - speed) * (1 - Math.exp(-dt));
        if (!reduced() && Math.hypot(view.player.x - W.x, view.player.z - W.z) < 90) turn += speed * dt;
      } else if (state === 'coming') {
        clock += dt;
        const k = Math.min(1, clock / 1.4);
        turn = from + (to - from) * (1 - (1 - k) * (1 - k));
        if (k >= 1 && host) {
          state = 'boarding';
          clock = 0;
          aboard = true;
          place3();
          host.player.kinematic = true;
          host.player.seat = seat;
          aim();
          host.setShot(shot);
        }
      } else if (state === 'boarding') {
        clock += dt;
        if (clock > 1.3) {
          state = 'running';
          run = new WheelRun();
          passed = 0;
          host?.sound('bell');
        }
      } else if (run) {
        run.step(dt);
        turn = to + run.angle;
        const tops = Math.floor((run.angle + Math.PI) / TAU);
        if (tops > passed) {
          passed = tops;
          if (aboard) host?.sound('ping');
        }
        if (run.done) {
          state = 'idle';
          speed = 0;
          turn = to;
          run = null;
          if (aboard && host) {
            putDown();
            host.did('fair-big-wheel');
            host.note('Big wheel', 'Your weight was 500 N all the way. At the top the seat pushed with only 462 N, and at the bottom with 538 N. The difference keeps you moving in a circle.');
          }
        }
      }
      if (aboard && host) {
        place3();
        seat.getWorldPosition(host.player.position);
        host.player.facing = 0;
        offAt.copy(host.player.position);
        aim();
      }
    },
    dispose() {
      rims.geometry.dispose();
      one.geometry.dispose();
      cabins.dispose();
    },
  };
}
