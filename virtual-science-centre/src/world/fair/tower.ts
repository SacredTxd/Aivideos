// The drop tower: a 50 m lattice mast with a ring of eight seats that is hoisted to 45 m, held, and let go.
//
// It is a ride, not a station: the student sits down and watches their own character go up and fall. The
// gondola's height and speed come from rides.model.ts (free fall for 2.0 s, then brakes); this file draws the
// tower, carries the student and aims the camera. As on the roller coaster, the gondola that is drawn is kept
// one step behind the seat, so the character, the gondola and the camera all show the same instant.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import type { CameraShot, Host, Interactable, ViewInfo } from '../../core/types';
import { Batch } from '../campus/base/kit';
import type { Batches, HallCtx } from '../hall';
import { FAIR, fence, strut } from './coaster';
import { TOWER_AT } from './layout';
import { TowerRun } from './rides.model';

const T = TOWER_AT;
/** the footrests' height above the ground while the gondola is down */
const REST = 0.35;
const SEATS = 8;
const BAR_UP = -1.35;

/** The mast, its cap, the plinth, the fence and its gate. */
function buildMast(shell: Batches, inn: Batches, colliders: THREE.BufferGeometry[]): void {
  const b = shell.paint;
  const H = T.height;
  const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sz] of corners) b.box(0.24, H, 0.24, T.x + sx * T.half, H / 2, T.z + sz * T.half, FAIR.cream);
  const BAY = 2.5;
  const n = Math.round(H / BAY);
  for (let k = 1; k <= n; k++) {
    const y = k * BAY;
    for (let i = 0; i < 4; i++) {
      const p = corners[i];
      const q = corners[(i + 1) % 4];
      const a: [number, number, number] = [T.x + p[0] * T.half, y, T.z + p[1] * T.half];
      const c: [number, number, number] = [T.x + q[0] * T.half, y, T.z + q[1] * T.half];
      strut(shell, a, c, 0.1, FAIR.cream);
      // one brace in every panel, leaning the other way in the next
      const lo = y - BAY + 0.08;
      if ((k + i) % 2) strut(shell, [a[0], lo, a[2]], [c[0], y - 0.08, c[2]], 0.07, FAIR.cream);
      else strut(shell, [c[0], lo, c[2]], [a[0], y - 0.08, a[2]], 0.07, FAIR.cream);
    }
  }
  // the guide rails the gondola runs on, the machinery at the top and a beacon
  for (const s of [-1, 1]) b.box(0.1, H - 1, 0.1, T.x + s * 0.5, (H - 1) / 2 + 0.5, T.z + T.half + 0.14, FAIR.purple);
  for (const s of [-1, 1]) b.box(0.1, H - 1, 0.1, T.x + s * 0.5, (H - 1) / 2 + 0.5, T.z - T.half - 0.14, FAIR.purple);
  b.box(3.2, 1.1, 3.2, T.x, H + 0.55, T.z, FAIR.purple);
  b.box(3.5, 0.16, 3.5, T.x, H + 1.18, T.z, FAIR.yellow);
  b.cyl(0.06, 0.08, 3, T.x, H + 1.26, T.z, FAIR.cream, 8);
  b.add(place(new THREE.IcosahedronGeometry(0.32, 1), T.x, H + 4.4, T.z), FAIR.red);
  // height bands on the south face: one every 5 m, a wider one at 25 m (where the brakes come on) and at 45 m
  for (let y = 5; y <= 45; y += 5) {
    const wide = y === 25 || y === 45;
    b.box(T.half * 2 + 0.3, wide ? 0.5 : 0.16, 0.05, T.x, REST + y, T.z + T.half + 0.02, wide ? FAIR.yellow : FAIR.purple);
  }

  // the plinth, and the fence with its gate on the south side
  inn.stone.cyl(3.4, 3.5, 0.14, T.x, 0, T.z, 0xcfc9bc, 20);
  inn.paint.cyl(3.05, 3.05, 0.02, T.x, 0.14, T.z, FAIR.yellow, 20);
  colliders.push(boxCollider(T.x, H / 2, T.z, T.half * 2 + 0.4, H, T.half * 2 + 0.4));
  // nobody walks in among the seats
  colliders.push(cylinderCollider(T.x, T.z, T.seatRadius + 0.75, 3));
  const r = T.fence;
  for (let i = 0; i < 8; i++) {
    const a0 = ((i + 0.5) / 8) * Math.PI * 2;
    const a1 = ((i + 1.5) / 8) * Math.PI * 2;
    // the panel that faces south is the gate: it is left open
    if (i === 7) continue;
    fence(inn, colliders, [T.x + Math.sin(a0) * r, T.z + Math.cos(a0) * r], [T.x + Math.sin(a1) * r, T.z + Math.cos(a1) * r], 0, FAIR.cream);
  }
  // gate posts with a ball on each
  for (const s of [-1, 1]) {
    const a = (s * 0.5 * Math.PI * 2) / 8;
    const x = T.x + Math.sin(a) * r;
    const z = T.z + Math.cos(a) * r;
    inn.paint.box(0.16, 2.3, 0.16, x, 1.15, z, FAIR.purple);
    inn.paint.add(place(new THREE.SphereGeometry(0.16, 10, 8), x, 2.42, z), FAIR.yellow);
  }
}

/** The gondola: a ring round the mast with eight seats that face outwards. Built round the mast's centre, footrests at y = 0. */
function buildGondola(h: HallCtx): { gondola: THREE.Group; body: THREE.Mesh; bar: THREE.Mesh; seat: THREE.Object3D } {
  const gb = new Batch('fair-gondola', h.mats.paint, { uvScale: 2.6 });
  const R = T.seatRadius;
  // the carriage: a collar round the mast and a ring under the seats
  const collar = T.half + 0.32;
  for (const [x, z, w, d] of [[0, collar, collar * 2 + 0.2, 0.2], [0, -collar, collar * 2 + 0.2, 0.2], [collar, 0, 0.2, collar * 2 - 0.2], [-collar, 0, 0.2, collar * 2 - 0.2]] as const) gb.box(w, 1.0, d, x, 0.75, z, FAIR.purple);
  const m = new THREE.Matrix4();
  for (let i = 0; i < SEATS; i++) {
    const a = (i / SEATS) * Math.PI * 2;
    m.makeRotationY(a);
    gb.xf = m;
    // an arm out from the collar, the seat on its end
    gb.box(0.16, 0.16, R - collar + 0.2, 0, 0.45, (R + collar) / 2 - 0.2, FAIR.dark);
    gb.box(0.6, 0.12, 0.46, 0, 0.34, R, FAIR.red);
    gb.box(0.6, 0.86, 0.1, 0, 0.8, R - 0.27, FAIR.red);
    gb.box(0.36, 0.22, 0.11, 0, 1.33, R - 0.27, FAIR.red);
    gb.box(0.62, 0.04, 0.3, 0, -0.02, R + 0.36, FAIR.dark);
    gb.box(0.06, 0.34, 0.06, 0, 0.15, R + 0.22, FAIR.dark);
    // the ring that joins the seats
    gb.box(2 * (R - 0.3) * Math.tan(Math.PI / SEATS) + 0.1, 0.12, 0.14, 0, 0.45, R - 0.3, FAIR.yellow);
    // the shoulder bars of the other seats stay down
    if (i > 0) {
      for (const s of [-1, 1]) {
        gb.beam([s * 0.2, 1.22, R - 0.22], [s * 0.2, 1.24, R + 0.14], 0.05, FAIR.steel);
        gb.beam([s * 0.2, 1.24, R + 0.14], [s * 0.2, 0.68, R + 0.18], 0.05, FAIR.steel);
      }
      gb.box(0.46, 0.07, 0.07, 0, 0.68, R + 0.18, FAIR.yellow);
    }
  }
  gb.xf = null;
  const body = gb.build()!;
  // the student's shoulder bar: hinged at the top of the backrest; it swings up to let them in
  const bb = new Batch('fair-gondola-bar', h.mats.paint, { uvScale: 2.6 });
  for (const s of [-1, 1]) {
    bb.beam([s * 0.2, 0, 0], [s * 0.2, 0.02, 0.36], 0.05, FAIR.steel);
    bb.beam([s * 0.2, 0.02, 0.36], [s * 0.2, -0.54, 0.4], 0.05, FAIR.steel);
  }
  bb.box(0.46, 0.07, 0.07, 0, -0.54, 0.4, FAIR.yellow);
  const bar = bb.build()!;
  bar.position.set(0, 1.22, R - 0.22);
  const gondola = new THREE.Group();
  gondola.name = 'fair-drop-gondola';
  gondola.add(body, bar);
  // where the student sits: the footrest under the seat that faces south (the cushion's top is 0.40 m above it)
  const seat = new THREE.Object3D();
  seat.position.set(0, 0, R);
  return { gondola, body, bar, seat };
}

export interface DropTower {
  /** the gondola: the only part that moves */
  object: THREE.Group;
  interactables: Interactable[];
  readonly aboard: boolean;
  /** how high the student is on the ride, in metres; 0 when they are not aboard */
  height(): number;
  gauge(): { label: string; value: string } | null;
  /** the ride just finished, once, for the board; null when there is nothing new */
  finished(): TowerRun | null;
  attach(host: Host): void;
  update(dt: number, view: ViewInfo): void;
  dispose(): void;
}

export function buildTower(h: HallCtx, shell: Batches, inn: Batches, colliders: THREE.BufferGeometry[]): DropTower {
  buildMast(shell, inn, colliders);
  const { gondola, body, bar, seat } = buildGondola(h);
  // the pose the seat has now; the gondola that is drawn catches up with it on the next step
  const pose = new THREE.Object3D();
  pose.position.set(T.x, REST, T.z);
  pose.add(seat);
  gondola.position.copy(pose.position);
  bar.rotation.x = BAR_UP;

  let host: Host | null = null;
  let run: TowerRun | null = null;
  let state: 'idle' | 'boarding' | 'running' | 'arriving' = 'idle';
  let aboard = false;
  let clock = 0;
  let barDown = 0;
  let done: TowerRun | null = null;
  let hum: { set(level: number, freq?: number): void; stop(): void } | null = null;
  let last = '';
  const shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 60 };
  const offAt = new THREE.Vector3(0, -99, 0);
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = () => still || h.ctx.reducedMotion;
  const at = new THREE.Vector3();

  /** Aim the camera at the rider. */
  const aim = () => {
    seat.getWorldPosition(at);
    if (reduced()) {
      // from the ground by the way in, 31 m back across the lawn: the camera only tilts to follow
      shot.position.set(T.x - 30, 1.7, T.z + 8);
      shot.target.set(at.x, at.y + 0.9, at.z);
      shot.fov = 40;
      return;
    }
    const phase = run?.phase ?? 'hoist';
    if (phase === 'hold') {
      // at the top: from above and just behind the rider's head, in the gap between their seat and the mast,
      // looking down over their shoulders at the fair and out over the whole museum
      shot.position.set(at.x + 0.9, at.y + 3.4, at.z - 0.55);
      shot.target.set(at.x - 0.2, at.y - 6.1, at.z + 7.45);
      shot.fov = 76;
    } else if (phase === 'fall' || phase === 'brakes') {
      // on the way down: from in front, falling with them
      shot.position.set(at.x + 1.1, at.y + 1.7, at.z + 4.4);
      shot.target.set(at.x, at.y + 0.55, at.z);
      shot.fov = 64;
    } else {
      shot.position.set(at.x + 1.9, at.y + 1.3, at.z + 6.6);
      shot.target.set(at.x, at.y + 0.95, at.z);
      shot.fov = 60;
    }
  };

  const stand = T.stand;
  const putDown = () => {
    if (!host || !aboard) return;
    aboard = false;
    offAt.set(0, -99, 0);
    host.player.seat = null;
    host.player.armsUp = false;
    host.player.kinematic = false;
    host.setShot(null);
    host.hold(false);
    host.player.teleport(stand.x, stand.z, stand.yaw, 0);
  };

  const board = () => {
    if (!host || state !== 'idle' || !host.exploring()) return;
    state = 'boarding';
    clock = 0;
    aboard = true;
    done = null;
    host.hold(true);
    host.player.kinematic = true;
    host.player.seat = seat;
    host.player.armsUp = false;
    aim();
    host.setShot(shot);
    host.sound('click');
  };

  const interactables: Interactable[] = [
    { id: 'fair-drop-tower', kind: 'use', position: new THREE.Vector3(stand.x, 0, stand.z), radius: 2.6, prompt: 'Ride the drop tower', enabled: () => state === 'idle' && !!host && host.exploring(), onInteract: board },
    // the one thing a rider can do: stop their own ride. They are put back on the ground at once.
    { id: 'fair-drop-tower-off', kind: 'use', position: offAt, radius: 4, prompt: 'Get off the ride', enabled: () => aboard && state !== 'arriving', onInteract: () => putDown() },
  ];

  return {
    object: gondola,
    interactables,
    get aboard() {
      return aboard;
    },
    height() {
      return aboard && run ? run.height : 0;
    },
    gauge() {
      if (!aboard) return null;
      return { label: 'Drop tower', value: `${Math.round(run?.height ?? 0)} m up · ${Math.round(Math.abs(run?.v ?? 0))} m/s` };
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
      gondola.position.copy(pose.position);
      if (!host) return;
      const near = Math.hypot(view.player.x - T.x, view.player.z - T.z) < 80;
      if (state === 'boarding') {
        clock += dt;
        barDown = Math.min(1, clock / 0.9);
        if (clock > 1.5) {
          state = 'running';
          run = new TowerRun();
          last = 'hoist';
          host.sound('click');
        }
      } else if (state === 'running' && run) {
        run.step(dt);
        pose.position.y = REST + run.height;
        if (aboard) host.player.armsUp = run.phase === 'fall' || run.phase === 'brakes';
        if (run.phase !== last) {
          last = run.phase;
          if (near) {
            if (run.phase === 'hold') host.sound('click');
            else if (run.phase === 'fall') host.sound('whoosh');
            else if (run.phase === 'brakes') host.sound('hiss');
            else if (run.phase === 'home') host.sound('thud');
          }
        }
        if (near && (run.phase === 'hoist' || run.phase === 'lower')) {
          hum ??= host.voice('triangle', 70);
          hum.set(0.12, 62 + Math.abs(run.v) * 9);
        } else if (hum) {
          hum.stop();
          hum = null;
        }
        if (run.done) {
          state = 'arriving';
          clock = 0;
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
            host.did('fair-drop-tower');
          }
          run = null;
          pose.position.y = REST;
        }
      }
      bar.rotation.x = BAR_UP * (1 - barDown);
      if (aboard) {
        seat.getWorldPosition(host.player.position);
        host.player.facing = 0;
        offAt.copy(host.player.position);
        aim();
      }
    },
    dispose() {
      hum?.stop();
      hum = null;
      body.geometry.dispose();
      bar.geometry.dispose();
    },
  };
}
