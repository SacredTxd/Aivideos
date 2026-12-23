// The fridge of the pantry: a small fridge cut open at the side, with the pipes of its circuit cut open too. The door is on the
// left and the hot coils on the right, turned to face the visitor. A crank on the pump drives the refrigerant round.
// Three thermometers stand in front of the fridge, behind it, and on the wall for the kitchen as a whole.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import { TAU, rng } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import { ANCHORS } from '../../hotel/layout';
import type { ExhibitKit } from '../../hall';
import { ForceArrow } from '../../../stations/arrows';
import { COLD_SIDE, Circuit, DEGREES, HOT_SIDE, MOTOR, route, warmth, type Part, type V3 } from '../../../stations/sims/hotel/hotel-fridge.model';
import { frameShot, type Frame } from './kit/frames';
import { Resting, seenAtTheBack } from './kit/resting';

const BENCH = { x0: -1.42, x1: 1.34, top: 0.5, back: -1.17, front: -0.46 };
/** the fridge from the side: its front is on the left */
const BODY_BOX = { x0: -0.5, x1: 0.14, y0: 0.53, y1: 1.57, back: -1.1, front: -0.62, wall: 0.05, shelf: 1.17 };
/** the plane of the tubes */
const Z = -0.86;
/** the pump: its middle, the ring that the refrigerant follows, and the arm of the crank */
export const PUMP = { x: 0.62, y: 0.73, z: -0.72, ring: 0.15, arm: 0.115 };
/** the door: its hinge is at the back, so that it swings out to the left */
export const DOOR = { x: BODY_BOX.x0, z: BODY_BOX.back + 0.02, wide: 0.47 };
/** the thermometers: where the tube stands, the bottom and the top of its scale, and the temperatures there */
const METERS = [
  { x: -0.72, y: 0.64, h: 0.36, z: -0.66, from: 10, to: 50, step: 10, name: 'IN FRONT' },
  { x: 1.13, y: 1.08, h: 0.36, z: -0.86, from: 10, to: 50, step: 10, name: 'BEHIND' },
  { x: -1.24, y: 1.0, h: 0.42, z: -1.12, from: 26, to: 33, step: 1, name: 'KITCHEN' },
];
const TUBE = 0.027;
const BEAD = 0.019;
const BEADS = 88;
const PUFFS = 26;

export const VIEWS: Record<'all' | 'circuit' | 'door', Frame> = {
  all: { x: [-1.4, 1.3], y: [0.44, 1.6], z: Z },
  circuit: { x: [-0.55, 1.28], y: [0.44, 1.6], z: Z },
  door: { x: [-1.4, 1.26], y: [0.44, 1.6], z: Z },
};

/** the way round, part by part */
const cold: V3[] = [];
[1.47, 1.4, 1.33, 1.26].forEach((y, i) => cold.push(...((i % 2 ? [[-0.4, y, Z], [0.0, y, Z]] : [[0.0, y, Z], [-0.4, y, Z]]) as V3[])));
cold[0] = [0.06, 1.47, Z];
cold[7] = [0.06, 1.26, Z];
const hot: V3[] = [];
[1.47, 1.375, 1.28, 1.185, 1.09].forEach((y, i) => hot.push(...((i % 2 ? [[0.4, y, Z], [0.84, y, Z]] : [[0.84, y, Z], [0.4, y, Z]]) as V3[])));
hot[0] = [0.9, 1.47, Z];
const arc: V3[] = Array.from({ length: 25 }, (_, i) => {
  const a = Math.PI * (1 - i / 24);
  return [PUMP.x + Math.cos(a) * PUMP.ring, PUMP.y + Math.sin(a) * PUMP.ring, Z];
});
const WAYS: Record<Part, V3[]> = {
  cold: route(cold, 0.035),
  suction: route([cold[7], [0.23, 1.26, Z], [0.23, PUMP.y, Z], arc[0]], 0.05),
  pump: arc,
  line: route([arc[24], [0.97, PUMP.y, Z], [0.97, 1.47, Z], hot[0]], 0.05),
  hot: route([...hot.slice(0, 9), [0.36, 1.09, Z]], 0.047),
  tube: route([[0.36, 1.09, Z], [0.31, 1.09, Z], [0.31, 1.47, Z], cold[0]], 0.04),
};
export const CIRCUIT = new Circuit(WAYS);

export interface FridgeRig {
  root: THREE.Group;
  begin(): void;
  end(): void;
  /** the crank, in turns clockwise from its rest */
  setCrank(turns: number): void;
  /** the beads, each a place on the way round further on by `flow` trips; `packet` is where the marked one is, or null */
  setFlow(flow: number, packet: number | null): void;
  /** 0 shut to 1 wide open */
  setDoor(open: number): void;
  /** the three thermometers in °C: in front, behind, the kitchen */
  setMeters(front: number, behind: number, room: number): void;
  /** the arrows of energy, as shares of their full lengths: into the cold coils, into the pump, out of the hot coils */
  setArrows(taken: number, work: number, given: number): void;
  /** streams of air: cold ones out at the front, hot ones up from the coils (0 to 1), moved on by dt */
  blow(dt: number, front: number, back: number): void;
  grips: { crank: THREE.Object3D; door: THREE.Object3D };
}

/** colour of the refrigerant by its temperature: blue when cold, red when hot */
const HOT = new THREE.Color(0xff3a22);
const COLD = new THREE.Color(0x3f9dff);
const heat = (c: THREE.Color, part: Part, u: number) => c.copy(COLD).lerp(HOT, Math.min(1, Math.max(0, (warmth(part, u) - DEGREES.cold) / (DEGREES.hot - DEGREES.cold))));

export function build(k: ExhibitKit): Exhibit<FridgeRig> {
  const root = new THREE.Group();
  const own: { dispose(): void }[] = [];
  still(k);

  /* ---- the crank and the door ---- */
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.12 });
  own.push(mat);
  const part = (g: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(g, mat);
    root.add(m);
    own.push(g);
    return m;
  };
  const arm = PUMP.arm;
  const crank = part(
    merge([
      tint(place(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 24).rotateX(Math.PI / 2), 0, 0, 0).toNonIndexed(), 0x4a4f5c),
      tint(place(roundedBox(0.03, arm + 0.03, 0.02, 0.008, 2), 0, arm / 2, 0.012).toNonIndexed(), 0x9aa3b2),
      tint(place(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 12).rotateX(Math.PI / 2), 0, arm, 0.045).toNonIndexed(), 0x9aa3b2),
      tint(place(new THREE.SphereGeometry(0.034, 16, 12), 0, arm, 0.085).toNonIndexed(), 0xf2b21c),
    ]),
  );
  crank.position.set(PUMP.x, PUMP.y, PUMP.z);
  const B = BODY_BOX;
  const [dw, dh] = [DOOR.wide, B.y1 - B.y0];
  // the door as it is when shut: it reaches from the hinge towards the visitor, with its inner side to the right
  const door = part(
    merge([
      tint(place(roundedBox(0.05, dh, dw, 0.014, 2), -0.027, dh / 2, dw / 2).toNonIndexed(), 0xd9574a),
      tint(place(roundedBox(0.012, dh - 0.07, dw - 0.06, 0.004, 1), 0.003, dh / 2, dw / 2).toNonIndexed(), 0xf6f8fa),
      ...[0.1, 0.42, 0.72].flatMap((y) => [
        tint(place(roundedBox(0.09, 0.015, dw - 0.1, 0.004, 1), 0.052, y, dw / 2).toNonIndexed(), 0xcfe2ee),
        tint(place(roundedBox(0.008, 0.07, dw - 0.1, 0.003, 1), 0.093, y + 0.035, dw / 2).toNonIndexed(), 0xcfe2ee),
      ]),
      // two bottles and a row of eggs
      tint(place(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 14), 0.048, 0.19, 0.13).toNonIndexed(), 0x3f9a62),
      tint(place(new THREE.CylinderGeometry(0.012, 0.03, 0.05, 14), 0.048, 0.295, 0.13).toNonIndexed(), 0x3f9a62),
      tint(place(new THREE.CylinderGeometry(0.03, 0.03, 0.17, 14), 0.048, 0.195, 0.24).toNonIndexed(), 0xf0a637),
      tint(place(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 10), 0.048, 0.29, 0.24).toNonIndexed(), 0xffffff),
      ...Array.from({ length: 5 }, (_, i) => tint(place(new THREE.SphereGeometry(0.021, 10, 8).scale(1, 1.25, 1), 0.05, 0.453, 0.11 + i * 0.058).toNonIndexed(), 0xe8c3a0)),
      // the handle
      tint(place(roundedBox(0.025, 0.24, 0.03, 0.008, 2), -0.07, dh * 0.52, dw - 0.05).toNonIndexed(), 0xe9edf2),
      ...[-0.09, 0.09].map((y) => tint(place(new THREE.BoxGeometry(0.035, 0.022, 0.02), -0.06, dh * 0.52 + y, dw - 0.05).toNonIndexed(), 0xaab3c0)),
    ]),
  );
  door.position.set(DOOR.x, B.y0, DOOR.z);
  const resting = new Resting(root, [crank, door], mat);

  /* ---- the refrigerant ---- */
  const beadGeo = new THREE.SphereGeometry(BEAD, 7, 4);
  const beadMat = new THREE.MeshStandardMaterial({ roughness: 0.35 });
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, BEADS);
  beads.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BEADS * 3), 3);
  beads.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.28, 1.05, Z), 1);
  root.add(beads);
  own.push(beadGeo, beadMat, beads);

  /* ---- only while the station runs ---- */
  const busy = new THREE.Group();
  root.add(busy);
  const flat = new THREE.MeshBasicMaterial({ color: 0xffe21a, toneMapped: false });
  const packetGeo = new THREE.SphereGeometry(BEAD * 1.75, 18, 12);
  const packetMesh = new THREE.Mesh(packetGeo, flat);
  const haloGeo = new THREE.RingGeometry(BEAD * 2, BEAD * 2.6, 28);
  const haloMat = new THREE.MeshBasicMaterial({ color: 0x3b2433, toneMapped: false });
  packetMesh.add(new THREE.Mesh(haloGeo, haloMat));
  busy.add(packetMesh);
  // the columns of the thermometers
  const columnGeo = place(new THREE.BoxGeometry(1, 1, 1), 0, 0.5, 0);
  const columnMat = new THREE.MeshBasicMaterial({ color: 0xd42a1e });
  const columns = new THREE.InstancedMesh(columnGeo, columnMat, METERS.length);
  columns.frustumCulled = false;
  busy.add(columns);
  // moving air: small arrowheads, blue and falling at the front, red and rising at the back
  const puffGeo = new THREE.ConeGeometry(0.026, 0.075, 6);
  const puffMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false });
  const puffs = new THREE.InstancedMesh(puffGeo, puffMat, PUFFS * 2);
  puffs.frustumCulled = false;
  puffs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 6), 3);
  busy.add(puffs);
  own.push(flat, packetGeo, haloGeo, haloMat, columnGeo, columnMat, columns, puffGeo, puffMat, puffs);
  const blue = new THREE.Color(0x3b9dff);
  const red = new THREE.Color(0xff5a3c);
  for (let i = 0; i < PUFFS * 2; i++) puffs.setColorAt(i, i < PUFFS ? blue : red);
  const random = rng(11);
  const seeds = Array.from({ length: PUFFS * 2 }, () => ({ t: random(), a: random(), b: random() }));
  let arrows: ForceArrow[] = [];

  /* ---- boxes to take hold of ---- */
  const none = new THREE.MeshBasicMaterial({ visible: false });
  own.push(none);
  const grip = (w: number, h: number, d: number, to: THREE.Object3D, x: number, y: number, z: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(g, none);
    m.position.set(x, y, z);
    to.add(m);
    own.push(g);
    return m;
  };
  const crankGrip = grip(0.09, 0.09, 0.09, crank, 0, arm, 0.08);
  const doorGrip = grip(0.09, 0.4, 0.1, door, -0.06, dh * 0.52, dw - 0.05);

  const m4 = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const colour = new THREE.Color();
  const setFlow: FridgeRig['setFlow'] = (flow, packet) => {
    for (let i = 0; i < BEADS; i++) {
      const at = (((flow + i / BEADS) % 1) + 1) % 1;
      const w = CIRCUIT.where(at);
      // the bead that the packet covers is left out, and in the narrow tube the beads are small
      const gap = packet === null ? 1 : Math.abs(((at - packet + 1.5) % 1) - 0.5);
      const size = gap < 0.55 / BEADS ? 0 : w.part === 'tube' ? 0.55 : 1;
      m4.compose(v.set(...CIRCUIT.point(at)), q.identity(), s.setScalar(size));
      beads.setMatrixAt(i, m4);
      beads.setColorAt(i, heat(colour, w.part, w.u));
    }
    beads.instanceMatrix.needsUpdate = true;
    beads.instanceColor!.needsUpdate = true;
    packetMesh.visible = packet !== null;
    if (packet !== null) {
      packetMesh.position.set(...CIRCUIT.point(packet));
      packetMesh.position.z += 0.02;
    }
  };
  const setCrank = (turns: number) => {
    crank.rotation.z = -turns * TAU;
  };
  const setDoor = (open: number) => {
    door.rotation.y = (-open * Math.PI) / 2;
  };
  const setMeters = (...t: number[]) => {
    METERS.forEach((m, i) => {
      const high = Math.min(1, Math.max(0.01, (t[i] - m.from) / (m.to - m.from))) * m.h;
      columns.setMatrixAt(i, m4.compose(v.set(m.x, m.y, m.z + 0.012), q.identity(), s.set(0.013, high, 0.004)));
    });
    columns.instanceMatrix.needsUpdate = true;
  };
  const down = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI));
  const left = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 2.3));
  const blow: FridgeRig['blow'] = (dt, front, back) => {
    for (let i = 0; i < PUFFS * 2; i++) {
      const e = seeds[i];
      const cool = i < PUFFS;
      const strength = cool ? front : back;
      e.t = (e.t + dt * (cool ? 0.55 : 0.5) * (0.75 + 0.5 * e.b)) % 1;
      const size = strength * Math.sin(Math.PI * e.t) ** 0.6;
      if (cool) {
        // out over the edge of the shelf, then down to the floor in front
        const x = B.x0 - 0.03 - 0.42 * (0.3 + 0.7 * e.a) * Math.min(1, e.t * 1.7);
        const y = B.y0 + 0.08 + 0.75 * (0.35 + 0.65 * e.b) * (1 - e.t ** 1.6);
        m4.compose(v.set(x, y, -0.95 + 0.25 * e.a), e.t < 0.3 ? left : down, s.setScalar(size));
      } else m4.compose(v.set(0.4 + 0.5 * e.a, 1.06 + 0.72 * e.t, Z + 0.07), q.identity(), s.setScalar(size));
      puffs.setMatrixAt(i, m4);
    }
    puffs.instanceMatrix.needsUpdate = true;
  };
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const idle = () => {
    setCrank(0.08);
    setDoor(0);
    setFlow(0, null);
    busy.visible = false;
    for (const a of arrows) a.dispose();
    arrows = [];
    resting.rest();
  };
  idle();
  const eye = new THREE.Vector3();
  const A = ANCHORS['hotel-fridge'];

  return {
    object: root,
    rig: {
      root,
      begin() {
        resting.wake();
        busy.visible = true;
        arrows = [new ForceArrow(0x1f74e8, 0.02), new ForceArrow(0xf2b21c, 0.02), new ForceArrow(0xe0301c, 0.02)];
        for (const a of arrows) busy.add(a.object);
        blow(0, 0, 0);
      },
      end: idle,
      setCrank,
      setFlow,
      setDoor,
      setMeters,
      setArrows(taken, work, given) {
        if (!arrows.length) return;
        // lengths go with the joules of one second: 0.4 m for 350 J
        const long = (joules: number) => (0.4 * joules) / HOT_SIDE;
        arrows[0].set(from.set(-0.2, 1.0, Z + 0.1), to.set(0, 1, 0), taken * long(COLD_SIDE));
        arrows[1].set(from.set(PUMP.x - 0.2 - long(MOTOR), PUMP.y - 0.1, PUMP.z), to.set(1, 0, 0), work * long(MOTOR));
        arrows[2].set(from.set(0.62, 1.15, Z + 0.1), to.set(0, 1, 0), given * long(HOT_SIDE));
      },
      blow,
      grips: { crank: crankGrip, door: doorGrip },
    },
    shot: frameShot(VIEWS.all, 16 / 9),
    update(_dt, _t, view) {
      root.visible = busy.visible || seenAtTheBack(eye.copy(view.camera.position), A.x, A.z);
    },
    dispose() {
      resting.wake();
      for (const a of arrows) a.dispose();
      for (const o of own) o.dispose();
    },
  };
}

/* ------------------------------------------------------------------ what stands still */

/** The far half of a pipe, seen from inside: the pipe is cut open along its length, and what flows in it can be seen. The way lies in one upright plane. */
function channel(way: V3[], radius: number): THREE.BufferGeometry {
  const ROUND = 7;
  const at: THREE.Vector3[] = [];
  const inward: THREE.Vector3[] = [];
  way.forEach((p, i) => {
    const [a, b] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
    for (let j = 0; j <= ROUND; j++) {
      const f = (j / ROUND) * Math.PI;
      const n = new THREE.Vector3(-Math.cos(f) * nx, -Math.cos(f) * ny, Math.sin(f));
      inward.push(n);
      at.push(new THREE.Vector3(...p).addScaledVector(n, -radius));
    }
  });
  const pos: number[] = [];
  const nor: number[] = [];
  const put = (i: number) => {
    pos.push(...at[i].toArray());
    nor.push(...inward[i].toArray());
  };
  for (let i = 0; i + 1 < way.length; i++)
    for (let j = 0; j < ROUND; j++) {
      const o = i * (ROUND + 1) + j;
      for (const v of [o, o + 1, o + ROUND + 1, o + 1, o + ROUND + 2, o + ROUND + 1]) put(v);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

function still(k: ExhibitKit): void {
  const WOOD = 0x8a5532;
  const DARK = 0x5a3322;
  const RED = 0xd9574a;
  const WHITE = 0xf3f6f8;
  const { x0, x1, top, back, front } = BENCH;
  const mid = (x0 + x1) / 2;
  const deep = front - back;
  // the bench
  k.timber.box(x1 - x0, 0.05, deep, mid, top - 0.025, back + deep / 2, WOOD);
  k.timber.box(x1 - x0 - 0.08, top - 0.12, deep - 0.08, mid, 0.07 + (top - 0.12) / 2, back + deep / 2 - 0.02, 0xefe3cc);
  k.timber.box(x1 - x0 - 0.1, 0.07, deep - 0.12, mid, 0.035, back + deep / 2 - 0.03, DARK);
  // the fridge: back wall (away from the visitor), top, bottom, and the wall that the tubes pass through
  const B = BODY_BOX;
  const w = B.x1 - B.x0;
  const cx = (B.x0 + B.x1) / 2;
  const cz = (B.back + B.front) / 2;
  const d = B.front - B.back;
  const T = B.wall;
  k.paint.box(w, B.y1 - B.y0, T, cx, (B.y0 + B.y1) / 2, B.back + T / 2, WHITE);
  for (const y of [B.y0 + T / 2, B.y1 - T / 2]) k.paint.box(w, T, d, cx, y, cz, RED);
  k.paint.box(T, B.y1 - B.y0 - 2 * T, d, B.x1 - T / 2, (B.y0 + B.y1) / 2, cz, RED);
  // the foam inside the walls, seen where they are cut
  for (const y of [B.y0 + T / 2, B.y1 - T / 2]) k.paint.box(w - 0.02, T - 0.02, 0.004, cx, y, B.front + 0.001, 0xf6df9a);
  k.paint.box(T - 0.02, B.y1 - B.y0 - 0.02, 0.004, B.x1 - T / 2, (B.y0 + B.y1) / 2, B.front + 0.002, 0xf6df9a);
  for (const x of [B.x0 + 0.06, B.x1 - 0.06]) for (const z of [B.back + 0.06, B.front - 0.06]) k.steel.add(place(new THREE.CylinderGeometry(0.02, 0.024, 0.032, 12), x, top + 0.015, z), 0x33343c);
  // the floor of the freezer, a shelf and the food
  const inner = w - T;
  const ix = B.x0 + inner / 2;
  k.paint.box(inner, 0.018, d - T - 0.02, ix, B.shelf, cz + T / 2 - 0.01, 0xd5e6f0);
  k.glass.box(inner - 0.02, 0.012, d - T - 0.04, ix, 0.87, cz + T / 2, 0xcfe6f2);
  k.glass.box(inner - 0.02, 0.012, d - T - 0.04, ix, 0.72, cz + T / 2, 0xcfe6f2);
  const Y = 0.876;
  k.paint.add(place(roundedBox(0.09, 0.17, 0.09, 0.006, 1), -0.35, Y + 0.085, -0.84), 0xfafafa);
  k.paint.box(0.092, 0.06, 0.092, -0.35, Y + 0.08, -0.84, 0x3f8fd2);
  k.paint.add(place(new THREE.CylinderGeometry(0.085, 0.055, 0.075, 22), -0.05, Y + 0.04, -0.84), 0xf2e6cf);
  k.paint.add(place(new THREE.SphereGeometry(0.076, 18, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.45, 1), -0.05, Y + 0.074, -0.84), 0xf0a13a);
  for (const [x, z] of [[-0.23, -0.82], [-0.165, -0.86]]) k.paint.add(place(new THREE.SphereGeometry(0.034, 14, 10), x, Y + 0.033, z), 0xd8392b);
  // the drawer for vegetables
  for (const [x, hue] of [[-0.36, 0x56a044], [-0.25, 0xe88b2c], [-0.14, 0x7a3f8c], [-0.03, 0x56a044]] as const) k.paint.add(place(new THREE.SphereGeometry(0.05, 14, 10).scale(1, 0.85, 1), x, 0.63, -0.86), hue);
  k.paint.box(inner - 0.04, 0.035, 0.01, ix, 0.6, B.front - 0.04, 0xb9d4e4);
  // a tray of ice in the freezer
  k.paint.box(0.26, 0.022, 0.12, ix, B.shelf + 0.02, -0.72, 0x9ed0ee);

  // the board behind the hot side
  const board = { x0: 0.16, x1: 1.04, y0: 0.53, y1: 1.57 };
  const bx = (board.x0 + board.x1) / 2;
  const by = (board.y0 + board.y1) / 2;
  const [bw, bh] = [board.x1 - board.x0, board.y1 - board.y0];
  k.timber.box(bw, bh, 0.03, bx, by, -1.12, DARK);
  k.plates.add(bw - 0.02, bh - 0.02, [bx, by, -1.103], (c, pw, ph) => {
    const f = pw / (bw - 0.02);
    const X = (x: number) => pw / 2 + (x - bx) * f;
    const Yy = (y: number) => ph / 2 - (y - by) * f;
    c.fillStyle = '#f6eeda';
    c.fillRect(0, 0, pw, ph);
    c.fillStyle = '#412858';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${0.05 * f}px ${FONT}`;
    c.fillText('HOT COILS', X(0.6), Yy(1.005));
    c.font = `600 ${0.03 * f}px ${BODY}`;
    c.fillText('from the back of the fridge,', X(0.6), Yy(0.962));
    c.fillText('turned to face you', X(0.6), Yy(0.928));
  }, { px: 620 });

  // the pipes, cut open along their length, with a narrow one where the liquid goes back in
  for (const part of Object.keys(WAYS) as Part[]) {
    if (part === 'pump') continue;
    const pts = WAYS[part].map((p) => new THREE.Vector3(...p));
    const thin = part === 'tube';
    k.paint.add(channel(WAYS[part], thin ? 0.014 : TUBE), thin ? 0x8a5a2a : 0x303a50);
    for (const p of [pts[0], pts[pts.length - 1]]) if (part !== 'cold') k.steel.add(place(new THREE.SphereGeometry(thin ? 0.02 : TUBE + 0.004, 10, 7), p.x, p.y, p.z - 0.02), 0xc58a4a);
  }
  // the pump: a round house with a glass ring that the refrigerant is pushed along
  const P = PUMP;
  k.steel.add(place(new THREE.CylinderGeometry(P.ring + 0.045, P.ring + 0.045, 0.1, 40).rotateX(Math.PI / 2), P.x, P.y, Z - 0.075), 0x3a4152);
  k.steel.add(place(new THREE.CylinderGeometry(P.ring - 0.032, P.ring - 0.032, 0.09, 36).rotateX(Math.PI / 2), P.x, P.y, Z + 0.01), 0x59637a);
  k.steel.add(place(new THREE.TorusGeometry(P.ring + 0.042, 0.01, 8, 40), P.x, P.y, Z - 0.02), 0xaab3c4);
  k.steel.box(0.3, 0.05, 0.2, P.x, top + 0.024, Z - 0.03, 0x3a4152);
  k.steel.add(place(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 14).rotateX(Math.PI / 2), P.x, P.y, P.z - 0.045), 0xaab3c4);

  // the thermometers
  for (const m of METERS) {
    const pw = 0.17;
    const ph = m.h + 0.16;
    const y = m.y + m.h / 2 + 0.015;
    k.timber.box(pw + 0.02, ph + 0.02, 0.016, m.x, y, m.z - 0.01, DARK);
    k.plates.add(pw, ph, [m.x, y, m.z], (c, a, b) => {
      const f = b / ph;
      const at = (yy: number) => b / 2 - (yy - y) * f;
      c.fillStyle = '#fff8e8';
      c.fillRect(0, 0, a, b);
      c.fillStyle = c.strokeStyle = '#2a2030';
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      c.font = `800 ${0.026 * f}px ${FONT}`;
      c.fillText(m.name, a / 2, at(m.y + m.h + 0.062));
      c.font = `700 ${0.024 * f}px ${BODY}`;
      c.fillText('°C', a / 2 + 0.045 * f, at(m.y + m.h + 0.032));
      c.fillStyle = '#dfe6ea';
      c.fillRect(a / 2 - 0.0095 * f, at(m.y + m.h + 0.012), 0.019 * f, (m.h + 0.03) * f);
      c.fillStyle = '#d42a1e';
      c.beginPath();
      c.arc(a / 2, at(m.y - 0.022), 0.02 * f, 0, TAU);
      c.fill();
      c.fillStyle = '#2a2030';
      c.textAlign = 'left';
      for (let t = m.from; t <= m.to; t += m.step) {
        const yy = at(m.y + ((t - m.from) / (m.to - m.from)) * m.h);
        c.lineWidth = 0.003 * f;
        c.beginPath();
        c.moveTo(a / 2 + 0.013 * f, yy);
        c.lineTo(a / 2 + 0.028 * f, yy);
        c.stroke();
        c.font = `700 ${0.03 * f}px ${FONT}`;
        c.fillText(String(t), a / 2 + 0.034 * f, yy);
      }
      // at rest the kitchen is at 28 °C all round: drawn here, and covered by the moving column while the station runs
      const y28 = at(m.y + ((28 - m.from) / (m.to - m.from)) * m.h);
      c.fillStyle = '#d42a1e';
      if (m.step === 1 || m.from === 10) c.fillRect(a / 2 - 0.0062 * f, at(m.y - 0.02), 0.0124 * f, 0.02 * f);
      c.fillStyle = '#e9a49e';
      c.fillRect(a / 2 - 0.0062 * f, y28, 0.0124 * f, at(m.y) - y28);
    }, { px: 760 });
  }
  // the stands of the two that are not on the wall
  k.timber.box(0.12, 0.09, 0.09, METERS[0].x, top + 0.045, METERS[0].z - 0.03, WOOD);
  k.steel.beam([METERS[1].x, top, METERS[1].z - 0.03], [METERS[1].x, METERS[1].y + 0.1, METERS[1].z - 0.03], 0.024, 0x3a4152);
  k.steel.box(0.16, 0.02, 0.14, METERS[1].x, top + 0.01, METERS[1].z - 0.03, 0x3a4152);
  k.colliders.push(boxCollider(mid, 0.8, back + deep / 2, x1 - x0, 1.6, deep));
}
