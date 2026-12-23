// The washing machine of the laundry, with its front taken off: a round window that shows the towel enlarged, a bottle
// of detergent that tips on a stand, a measuring cup, the drum in its tub, a wheel for the speed of the spin, a jar for
// the water that comes out, and a board for the results. The drum has its real radius of 0.25 m. The cup is a giant one.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import { TAU, clamp, lerp, rng, smooth } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import { ANCHORS } from '../../hotel/layout';
import type { ExhibitKit } from '../../hall';
import { ARROW, ForceArrow } from '../../../stations/arrows';
import { CREASES, CUP, ENOUGH, FASTEST, GOAL, LEFT, RADIUS, SOAKED, SPEEDS, type Speed } from '../../../stations/sims/hotel/hotel-washing-machine.model';
import { frameShot, type Frame } from './kit/frames';
import { Resting, seenAtTheBack } from './kit/resting';

const PLINTH = { x0: -1.5, x1: 1.5, top: 0.4, back: -1.17, front: -0.5 };
/** the middle of the drum, the plane of its open face, and the radius of the tub round it */
export const DRUM = { x: 0, y: 0.79, z: -0.74, r: RADIUS, tub: 0.325, deep: 0.2 };
const CASE = { x0: -0.36, x1: 0.36, y0: 0.4, y1: 1.25, front: -0.7 };
/** the round window with the towel enlarged */
const WINDOW = { x: -1.15, y: 0.9, z: -1.02, r: 0.31 };
/** the bottle turns about this point; `high` is from there to its mouth */
export const BOTTLE = { x: -0.7, y: 1.0, z: -0.78, high: 0.19, most: 2.0 };
/** where the cup stands, its size, and the drawer that it is tipped into */
export const CUP_AT = { x: -0.52, y: 0.62, z: -0.78, r: 0.05, high: 0.15 };
export const DRAWER = { x: -0.22, y: 1.19, z: -0.62 };
/** the wheel for the speed: its middle, and how far it turns each side of the top, in radians */
export const WHEEL = { x: 0.66, y: 1.04, z: -0.84, r: 0.086, sweep: 2.1 };
/** the jar: 8 dm³ of water stand 0.4 m high in it */
const JAR = { x: 0.66, y: 0.42, z: -0.8, r: 0.08, high: 0.36 };
const PER_DM3 = 0.001 / (Math.PI * JAR.r ** 2);
const BOARD = { x: 1.18, y: 0.87, z: -1.0, w: 0.62, h: 0.76 };
const GAPS = 24;
const DROPS = 70;
const FOAM = 46;

export const VIEWS: Record<'dose' | 'spin' | 'drum', Frame> = {
  dose: { x: [-1.5, 0.4], y: [0.4, 1.3], z: -0.8 },
  spin: { x: [-0.42, 1.52], y: [0.4, 1.3], z: -0.8 },
  drum: { x: [-0.38, 0.9], y: [0.38, 1.3], z: -0.8 },
};

export interface WasherRig {
  root: THREE.Group;
  begin(): void;
  end(): void;
  /** the bottle's lean to the right, in radians */
  setBottle(lean: number): void;
  /** the stream from the bottle to the detergent in the cup */
  setStream(on: boolean): void;
  /** the cup: where its foot is (null = at home), how far it is tipped, and the millilitres in it */
  setCup(at: { x: number; y: number } | null, tip: number, ml: number): void;
  /** the picture in the round window: a dose in ml, and how far the wash has gone (0 to 1) */
  setWindow(ml: number, wash: number): void;
  /** the drum turned anticlockwise by so many radians */
  setDrum(angle: number): void;
  /** the towels in a heap, tumbling (a clock in turns), or pressed to the wall of the drum */
  heap(): void;
  tumble(clock: number): void;
  pressed(angle: number): void;
  /** foam in the drum, 0 to 1 */
  setFoam(amount: number): void;
  /** drops leave the drum along the tangent: its angle, the speed it is seen to turn at (rad/s), and drops a second */
  spray(dt: number, angle: number, seen: number, rate: number): void;
  /** the push of the wall on a towel, towards the middle; a length in metres */
  setPush(angle: number, length: number): void;
  /** the wheel at a speed */
  setWheel(rpm: number): void;
  setJar(dm3: number): void;
  setBoard(done: ReadonlySet<Speed>): void;
  grips: { bottle: THREE.Object3D; cup: THREE.Object3D; wheel: THREE.Object3D };
}

/** angle of the wheel's pointer at a speed, clockwise from the top */
export const wheelAngle = (rpm: number): number => ((2 * rpm) / FASTEST - 1) * WHEEL.sweep;

/* ------------------------------------------------------------------ the towel, enlarged */

/** molecules that it takes to surround one drop of grease, and the drops */
const ROUND = 8;
const GREASE = [0.24, 0.5, 0.76];
/** where molecules start from, and where those left over gather */
const loose = (() => {
  const r = rng(5);
  return Array.from({ length: 60 }, () => ({ x: 0.1 + 0.8 * r(), y: 0.1 + 0.42 * r(), a: r() * TAU }));
})();
const BALLS = [[0.36, 0.17], [0.64, 0.19], [0.86, 0.36], [0.13, 0.36]];

/** A detergent molecule: a round head that is attracted to water, and a tail that is attracted to grease. `a` is the way from the tail to the head. */
function molecule(c: CanvasRenderingContext2D, x: number, y: number, a: number, s: number): void {
  const [dx, dy] = [Math.cos(a), Math.sin(a)];
  c.strokeStyle = '#7a3b12';
  c.lineWidth = s * 0.013;
  c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i <= 5; i++) {
    const d = -s * 0.016 * i - s * 0.012;
    const side = i === 0 ? 0 : (i % 2 ? 1 : -1) * s * 0.008;
    c[i ? 'lineTo' : 'moveTo'](x + dx * d - dy * side, y + dy * d + dx * side);
  }
  c.stroke();
  c.fillStyle = '#e83a86';
  c.strokeStyle = '#5c1236';
  c.lineWidth = s * 0.005;
  c.beginPath();
  c.arc(x, y, s * 0.026, 0, TAU);
  c.fill();
  c.stroke();
}

function paintTowel(c: CanvasRenderingContext2D, s: number, ml: number, wash: number): void {
  const g = c.createLinearGradient(0, 0, 0, s);
  g.addColorStop(0, '#d9f0fa');
  g.addColorStop(1, '#9ccfe8');
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
  const n = Math.round((ml / ENOUGH) * ROUND * GREASE.length);
  const reach = smooth(0.05, 0.45, wash);
  const lift = smooth(0.55, 0.95, wash);
  const R = 0.09;
  GREASE.forEach((gx, j) => {
    const mine = clamp(n - j * ROUND, 0, ROUND);
    const up = mine === ROUND ? lift : 0;
    const x = gx * s;
    const y = (0.76 - 0.33 * up - (j === 1 ? 0.16 * up : 0)) * s;
    c.fillStyle = '#c98a1f';
    c.strokeStyle = '#7d5210';
    c.lineWidth = s * 0.006;
    c.beginPath();
    c.arc(x, y, R * s, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(255, 235, 170, 0.55)';
    c.beginPath();
    c.arc(x - 0.028 * s, y - 0.032 * s, 0.022 * s, 0, TAU);
    c.fill();
    for (let i = 0; i < mine; i++) {
      // first over the part of the drop that the water touches, then all round it
      const a = lerp(Math.PI + ((i + 0.5) / ROUND) * Math.PI, Math.PI + ((i + 0.5) / ROUND) * TAU, up);
      const from = loose[(j * ROUND + i) % loose.length];
      const d = (R + 0.034) * s;
      molecule(c, lerp(from.x * s, x + Math.cos(a) * d, reach), lerp(from.y * s, y + Math.sin(a) * d, reach), lerp(from.a, a, reach), s);
    }
  });
  // molecules for which there is no grease left join up, tails inwards
  for (let i = ROUND * GREASE.length; i < n; i++) {
    const m = i - ROUND * GREASE.length;
    const [bx, by] = BALLS[Math.floor(m / ROUND) % BALLS.length];
    const a = ((m % ROUND) / ROUND) * TAU;
    const from = loose[i % loose.length];
    molecule(c, lerp(from.x, bx + Math.cos(a) * 0.098, reach) * s, lerp(from.y, by + Math.sin(a) * 0.098, reach) * s, lerp(from.a, a, reach), s);
  }
  // the fibre of the towel
  c.fillStyle = '#efe2c6';
  c.fillRect(0, 0.775 * s, s, s);
  c.strokeStyle = '#c9b48a';
  c.lineWidth = s * 0.008;
  for (let i = -2; i < 14; i++) {
    c.beginPath();
    c.moveTo(i * 0.09 * s, s);
    c.quadraticCurveTo((i * 0.09 + 0.09) * s, 0.92 * s, (i * 0.09 + 0.12) * s, 0.775 * s);
    c.stroke();
  }
  c.strokeStyle = '#8f7a4e';
  c.beginPath();
  c.moveTo(0, 0.775 * s);
  c.lineTo(s, 0.775 * s);
  c.stroke();
  c.fillStyle = '#4a3a1a';
  c.font = `700 ${0.05 * s}px ${BODY}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('fibre of the towel', s / 2, 0.86 * s);
}

/* ------------------------------------------------------------------ the results */

function paintBoard(c: CanvasRenderingContext2D, w: number, h: number, done: ReadonlySet<Speed>): void {
  const u = w / 620;
  c.fillStyle = '#412858';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#d2a245';
  c.lineWidth = 8 * u;
  c.strokeRect(10 * u, 10 * u, w - 20 * u, h - 20 * u);
  c.fillStyle = '#fff3d8';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `800 ${44 * u}px ${FONT}`;
  c.fillText('Water left in the towels', w / 2, 62 * u);
  c.font = `600 ${29 * u}px ${BODY}`;
  c.fillText(`before the spin: ${SOAKED} kg`, w / 2, 110 * u);
  const [x0, x1] = [190 * u, 446 * u];
  // a bar of the full length stands for 5 kg
  const X = (kg: number) => x0 + ((x1 - x0) * kg) / 5;
  const top = 200 * u;
  const step = 118 * u;
  c.textAlign = 'left';
  c.fillText('rev/min', 36 * u, 158 * u);
  c.fillText('creases', 474 * u, 158 * u);
  SPEEDS.forEach((s, i) => {
    const y = top + i * step + 24 * u;
    c.textAlign = 'left';
    c.fillStyle = '#fff3d8';
    c.font = `800 ${50 * u}px ${FONT}`;
    c.fillText(String(s), 36 * u, y);
    c.fillStyle = 'rgba(255, 243, 216, 0.16)';
    c.fillRect(x0, y - 32 * u, x1 - x0, 64 * u);
    if (!done.has(s)) return;
    c.fillStyle = LEFT[s] < GOAL ? '#58d68d' : '#5fb8f0';
    c.fillRect(x0, y - 32 * u, X(LEFT[s]) - x0, 64 * u);
    c.fillStyle = '#17121f';
    c.font = `800 ${36 * u}px ${FONT}`;
    c.fillText(`${LEFT[s]} kg`, x0 + 10 * u, y);
    c.strokeStyle = '#ffb26b';
    c.lineWidth = 6 * u;
    const marks = CREASES[s].marks;
    for (let j = 0; j < marks; j++) {
      const x = (486 + j * 30) * u;
      c.beginPath();
      c.moveTo(x, y - 30 * u);
      c.lineTo(x + 14 * u, y - 10 * u);
      c.lineTo(x, y + 10 * u);
      c.lineTo(x + 14 * u, y + 30 * u);
      c.stroke();
    }
    if (!marks) {
      c.fillStyle = '#fff3d8';
      c.font = `700 ${30 * u}px ${BODY}`;
      c.fillText('none', 482 * u, y);
    }
  });
  // the goal
  const gx = X(GOAL);
  c.strokeStyle = '#ffd34d';
  c.lineWidth = 5 * u;
  c.setLineDash([14 * u, 9 * u]);
  c.beginPath();
  c.moveTo(gx, 180 * u);
  c.lineTo(gx, 660 * u);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#ffd34d';
  c.textAlign = 'center';
  c.font = `800 ${34 * u}px ${FONT}`;
  c.fillText(`goal: under ${GOAL} kg`, gx, 692 * u);
}

/* ------------------------------------------------------------------ the exhibit */

export function build(k: ExhibitKit): Exhibit<WasherRig> {
  const root = new THREE.Group();
  const own: { dispose(): void }[] = [];
  still(k);

  /* ---- what moves ---- */
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide });
  own.push(mat);
  const part = (g: THREE.BufferGeometry, to: THREE.Object3D = root) => {
    const m = new THREE.Mesh(g, mat);
    to.add(m);
    own.push(g);
    return m;
  };
  const cyl = (rt: number, rb: number, h: number, x: number, y: number, z: number, hue: number, sides = 20) => tint(place(new THREE.CylinderGeometry(rt, rb, h, sides), x, y, z).toNonIndexed(), hue);
  // the drum: its wall is cut through, so that the holes in it can be seen
  const wall: THREE.BufferGeometry[] = [];
  for (let i = 0; i < GAPS; i++) {
    const a = ((i + 0.5) / GAPS) * TAU;
    const long = (TAU / GAPS) * DRUM.r * 0.74;
    wall.push(tint(place(new THREE.BoxGeometry(0.012, long, DRUM.deep), Math.cos(a) * (DRUM.r + 0.006), Math.sin(a) * (DRUM.r + 0.006), -DRUM.deep / 2, 0, 0, a).toNonIndexed(), i % 2 ? 0xb9c2cf : 0xa7b1c0));
  }
  wall.push(tint(place(new THREE.CircleGeometry(DRUM.r + 0.01, 48), 0, 0, -DRUM.deep).toNonIndexed(), 0x79859a));
  for (let ring = 1; ring < 5; ring++) for (let i = 0; i < ring * 6; i++) wall.push(tint(place(new THREE.CircleGeometry(0.0085, 8), Math.cos((i / (ring * 6)) * TAU) * ring * 0.05, Math.sin((i / (ring * 6)) * TAU) * ring * 0.05, -DRUM.deep + 0.003).toNonIndexed(), 0x3d4657));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.26;
    wall.push(tint(place(new THREE.CylinderGeometry(0.03, 0.03, DRUM.deep - 0.02, 3).rotateX(Math.PI / 2), Math.cos(a) * (DRUM.r - 0.014), Math.sin(a) * (DRUM.r - 0.014), -DRUM.deep / 2, 0, 0, a + Math.PI / 2).toNonIndexed(), 0x5d8fc4));
  }
  const drum = part(merge(wall));
  drum.position.set(DRUM.x, DRUM.y, DRUM.z);
  // the towels
  const HUES = [0xf6f1e6, 0x7d4f9e, 0xf6f1e6, 0x2f9c95, 0xf6f1e6, 0xe2a63a, 0x7d4f9e];
  const towels = HUES.map((hue) =>
    part(
      merge([
        tint(roundedBox(0.062, 0.15, 0.13, 0.028, 3).toNonIndexed(), hue),
        tint(place(roundedBox(0.066, 0.02, 0.134, 0.008, 1), 0, 0.035, 0).toNonIndexed(), hue === 0xf6f1e6 ? 0xd2a245 : 0xffffff),
      ]),
    ),
  );
  // the bottle: its foot is below the pivot, its mouth above
  const bottle = part(
    merge([
      tint(place(roundedBox(0.12, 0.25, 0.09, 0.028, 3), 0, -0.035, 0).toNonIndexed(), 0x1f8f86),
      tint(place(roundedBox(0.128, 0.1, 0.098, 0.028, 3), 0, -0.05, 0).toNonIndexed(), 0xfff3d8),
      cyl(0.024, 0.04, 0.05, 0, 0.112, 0, 0x1f8f86),
      cyl(0.022, 0.022, 0.05, 0, 0.165, 0, 0xf2b21c),
      tint(place(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 14).rotateX(Math.PI / 2), 0, 0, 0.03).toNonIndexed(), 0x3a4152),
    ]),
  );
  bottle.position.set(BOTTLE.x, BOTTLE.y, BOTTLE.z);
  // the cup: the near half of its wall is left out
  const cup = part(
    merge([
      tint(place(new THREE.CylinderGeometry(CUP_AT.r, CUP_AT.r, CUP_AT.high, 20, 1, true, Math.PI / 2, Math.PI), 0, CUP_AT.high / 2, 0).toNonIndexed(), 0xf7fbff),
      cyl(CUP_AT.r, CUP_AT.r, 0.008, 0, 0.004, 0, 0xd9e6ee),
      ...[1, 2, 3, 4].map((i) => tint(place(new THREE.TorusGeometry(CUP_AT.r + 0.001, 0.0022, 5, 18, Math.PI).rotateX(-Math.PI / 2), 0, cupHeight(i * 25), 0).toNonIndexed(), 0x412858)),
      tint(place(new THREE.TorusGeometry(CUP_AT.r, 0.004, 6, 28).rotateX(Math.PI / 2), 0, CUP_AT.high, 0).toNonIndexed(), 0xd2a245),
      tint(place(new THREE.TorusGeometry(0.03, 0.007, 7, 14, Math.PI), -CUP_AT.r, CUP_AT.high * 0.55, 0, 0, 0, Math.PI / 2).toNonIndexed(), 0xd2a245),
    ]),
  );
  // the wheel
  const wheel = part(
    merge([
      tint(new THREE.TorusGeometry(WHEEL.r, 0.013, 9, 40).toNonIndexed(), 0xd2a245),
      ...[0, 1, 2].map((i) => tint(place(roundedBox(0.018, WHEEL.r, 0.014, 0.005, 1), Math.sin((i / 3) * TAU) * (WHEEL.r / 2), Math.cos((i / 3) * TAU) * (WHEEL.r / 2), 0, 0, 0, (-i / 3) * TAU).toNonIndexed(), 0xd2a245)),
      tint(place(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 18).rotateX(Math.PI / 2), 0, 0, 0.002).toNonIndexed(), 0x3a4152),
      tint(place(new THREE.SphereGeometry(0.022, 14, 10), 0, WHEEL.r, 0.02).toNonIndexed(), 0xe23a2e),
      tint(place(new THREE.ConeGeometry(0.014, 0.034, 10), 0, WHEEL.r + 0.03, 0).toNonIndexed(), 0xe23a2e),
    ]),
  );
  wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z + 0.04);
  const resting = new Resting(root, [drum, ...towels, bottle, cup, wheel], mat);

  /* ---- only while the station runs ---- */
  const busy = new THREE.Group();
  root.add(busy);
  const screen = (w: number, h: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
    own.push(map, m);
    return { c: canvas.getContext('2d')!, map, mat: m };
  };
  const picture = screen(512, 512);
  const pictureGeo = place(new THREE.CircleGeometry(WINDOW.r, 48), WINDOW.x, WINDOW.y, WINDOW.z + 0.006);
  busy.add(new THREE.Mesh(pictureGeo, picture.mat));
  const board = screen(620, Math.round((620 * BOARD.h) / BOARD.w));
  const boardGeo = place(new THREE.PlaneGeometry(BOARD.w, BOARD.h), BOARD.x, BOARD.y, BOARD.z + 0.006);
  busy.add(new THREE.Mesh(boardGeo, board.mat));
  const soapMat = new THREE.MeshStandardMaterial({ color: 0x19b5a5, roughness: 0.25 });
  const rod = new THREE.CylinderGeometry(1, 1, 1, 18).translate(0, 0.5, 0);
  const soap = new THREE.Mesh(rod, soapMat);
  cup.add(soap);
  soap.position.y = 0.008;
  const stream = new THREE.Mesh(rod, soapMat);
  busy.add(stream);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x4aa8e0, roughness: 0.15 });
  const water = new THREE.Mesh(rod, waterMat);
  water.position.set(JAR.x, JAR.y, JAR.z);
  busy.add(water);
  const dropGeo = new THREE.SphereGeometry(0.0085, 7, 5);
  const dropMat = new THREE.MeshStandardMaterial({ color: 0x7fd0ff, roughness: 0.15, emissive: 0x1b5f8f });
  const drops = new THREE.InstancedMesh(dropGeo, dropMat, DROPS);
  drops.frustumCulled = false;
  busy.add(drops);
  const foamGeo = new THREE.SphereGeometry(0.026, 9, 6);
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const foam = new THREE.InstancedMesh(foamGeo, foamMat, FOAM);
  foam.frustumCulled = false;
  busy.add(foam);
  own.push(pictureGeo, boardGeo, soapMat, rod, waterMat, dropGeo, dropMat, drops, foamGeo, foamMat, foam);
  let push: ForceArrow | null = null;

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
  const bottleGrip = grip(0.13, 0.33, 0.1, bottle, 0, 0.0, 0);
  const cupGrip = grip(0.13, 0.17, 0.11, cup, 0, CUP_AT.high / 2, 0);
  const wheelGrip = grip(WHEEL.r * 2.4, WHEEL.r * 2.4, 0.05, wheel, 0, 0, 0.01);

  const m4 = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const Z = new THREE.Vector3(0, 0, 1);
  const layTowel = (i: number, a: number, r: number, turn: number) => {
    const t = towels[i];
    t.position.set(DRUM.x + Math.cos(a) * r, DRUM.y + Math.sin(a) * r, DRUM.z - DRUM.deep / 2 - 0.02 + 0.03 * ((i % 3) - 1));
    t.rotation.set(0, 0, turn);
  };
  const pressed: WasherRig['pressed'] = (angle) => towels.forEach((_, i) => layTowel(i, angle + (i / towels.length) * TAU, DRUM.r - 0.034, angle + (i / towels.length) * TAU));
  const tumble: WasherRig['tumble'] = (clock) =>
    towels.forEach((_, i) => {
      // carried up by the drum, then falling back in an arc
      const t = (((clock + i / towels.length) % 1) + 1) % 1;
      const up = 0.62;
      const [a0, a1] = [-2.0, 0.75];
      if (t < up) {
        const a = lerp(a0, a1, t / up);
        return layTowel(i, a, DRUM.r - 0.05, a);
      }
      const f = (t - up) / (1 - up);
      const [x0, y0] = [Math.cos(a1) * 0.2, Math.sin(a1) * 0.2];
      const [x1, y1] = [Math.cos(a0) * 0.2, Math.sin(a0) * 0.2];
      const x = lerp(x0, x1, f);
      const y = lerp(y0, y1, f) + 0.34 * f * (1 - f);
      layTowel(i, Math.atan2(y, x), Math.hypot(x, y), a1 + f * (a0 + TAU - a1));
    });
  /** a heap at the bottom of the drum */
  const heap = () => towels.forEach((_, i) => layTowel(i, -Math.PI / 2 + (i - 3) * 0.3, DRUM.r - 0.05 - (i % 2) * 0.055, -Math.PI / 2 + (i - 3) * 0.3));

  const bubble = (() => {
    const r = rng(8);
    return Array.from({ length: FOAM }, () => ({ x: (r() * 2 - 1) * 0.2, y: r(), z: r(), s: 0.6 + r() * 0.8 }));
  })();
  const setFoam: WasherRig['setFoam'] = (amount) => {
    foam.visible = amount > 0.01;
    if (!foam.visible) return;
    bubble.forEach((b, i) => {
      const floor = -Math.sqrt(Math.max(0, (DRUM.r - 0.03) ** 2 - b.x ** 2));
      m4.compose(v.set(DRUM.x + b.x, DRUM.y + floor + b.y * 0.26 * amount, DRUM.z - 0.03 - b.z * 0.09), q.identity(), s.setScalar(b.s * Math.min(1, amount * 1.6)));
      foam.setMatrixAt(i, m4);
    });
    foam.instanceMatrix.needsUpdate = true;
  };

  // each drop: where it is, how it moves, and how long it has been on the wall of the tub (below 0: it is not there)
  const pool = Array.from({ length: DROPS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, z: 0, wall: -1, a: 0, on: false }));
  let due = 0;
  const random = rng(21);
  const spray: WasherRig['spray'] = (dt, angle, seen, rate) => {
    due = Math.min(6, due + rate * dt);
    for (const p of pool) {
      if (!p.on) {
        if (due < 1) continue;
        due--;
        // out of a hole, with the speed of the wall: along the tangent
        const a = angle + (Math.floor(random() * GAPS) / GAPS) * TAU;
        const r = DRUM.r + 0.014;
        Object.assign(p, { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: -Math.sin(a) * seen * r, vy: Math.cos(a) * seen * r, z: -0.03 - random() * 0.05, wall: -1, on: true });
        continue;
      }
      if (p.wall < 0) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const r = Math.hypot(p.x, p.y);
        if (r >= DRUM.tub - 0.008) {
          p.wall = 0;
          p.a = Math.atan2(p.y, p.x);
        }
      } else {
        // down the wall of the tub to the drain
        p.wall += dt;
        const down = Math.atan2(Math.sin(p.a + Math.PI / 2), Math.cos(p.a + Math.PI / 2));
        const to = down - Math.sign(down) * Math.min(Math.abs(down), dt * (1.2 + p.wall * 5));
        p.a = to - Math.PI / 2;
        p.x = Math.cos(p.a) * (DRUM.tub - 0.008);
        p.y = Math.sin(p.a) * (DRUM.tub - 0.008);
        if (Math.abs(to) < 0.02) p.on = false;
      }
    }
    pool.forEach((p, i) => {
      if (!p.on) m4.makeScale(0, 0, 0);
      else {
        const flying = p.wall < 0;
        q.setFromAxisAngle(Z, flying ? Math.atan2(p.vy, p.vx) : p.a + Math.PI / 2);
        m4.compose(v.set(DRUM.x + p.x, DRUM.y + p.y, DRUM.z + 0.012 + p.z), q, s.set(flying ? 2.4 : 1.3, 0.9, 0.9));
      }
      drops.setMatrixAt(i, m4);
    });
    q.identity();
    drops.instanceMatrix.needsUpdate = true;
  };

  let shown = '';
  const setWindow: WasherRig['setWindow'] = (ml, wash) => {
    const key = `${Math.round(ml)} ${wash.toFixed(2)}`;
    if (key === shown) return;
    shown = key;
    paintTowel(picture.c, 512, ml, wash);
    picture.map.needsUpdate = true;
  };
  let rows = -1;
  const setBoard: WasherRig['setBoard'] = (done) => {
    if (rows === done.size) return;
    rows = done.size;
    paintBoard(board.c, 620, board.c.canvas.height, done);
    board.map.needsUpdate = true;
  };
  let surface = CUP_AT.y;
  const setCup: WasherRig['setCup'] = (at, tip, ml) => {
    cup.position.set(at?.x ?? CUP_AT.x, at?.y ?? CUP_AT.y, at ? CUP_AT.z + 0.1 : CUP_AT.z);
    cup.rotation.z = -tip;
    const high = cupHeight(ml) - 0.008;
    soap.visible = ml > 0.5;
    soap.scale.set(CUP_AT.r * 0.95, Math.max(0.001, high * (1 - 0.5 * Math.min(1, tip))), CUP_AT.r * 0.95);
    surface = cup.position.y + 0.008 + high;
  };
  const setBottle = (lean: number) => {
    bottle.rotation.z = -lean;
  };
  const setStream = (on: boolean) => {
    stream.visible = on;
    if (!on) return;
    const a = bottle.rotation.z;
    const [x, y] = [BOTTLE.x - Math.sin(a) * BOTTLE.high, BOTTLE.y + Math.cos(a) * BOTTLE.high];
    stream.position.set(x, surface, BOTTLE.z);
    stream.scale.set(0.006, Math.max(0.001, y - surface), 0.006);
  };
  const setWheel = (rpm: number) => {
    wheel.rotation.z = -wheelAngle(rpm);
  };
  const setDrum = (angle: number) => {
    drum.rotation.z = angle;
  };
  const setJar = (dm3: number) => {
    water.visible = dm3 > 0.02;
    water.scale.set(JAR.r * 0.94, Math.max(0.001, dm3 * PER_DM3), JAR.r * 0.94);
  };
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();

  const idle = () => {
    setBottle(0);
    setCup(null, 0, 0);
    setWheel(0);
    setDrum(0);
    heap();
    busy.visible = false;
    push?.dispose();
    push = null;
    resting.rest();
  };
  idle();
  const eye = new THREE.Vector3();
  const A = ANCHORS['hotel-washing-machine'];

  return {
    object: root,
    rig: {
      root,
      begin() {
        resting.wake();
        busy.visible = true;
        push = new ForceArrow(ARROW.push, 0.012);
        busy.add(push.object);
        for (const p of pool) p.on = false;
        shown = '';
        rows = -1;
        setWindow(0, 0);
        setBoard(new Set());
        setStream(false);
        setFoam(0);
        setJar(0);
        spray(0, 0, 0, 0);
      },
      end: idle,
      setBottle,
      setStream,
      setCup,
      setWindow,
      setDrum,
      heap,
      tumble,
      pressed,
      setFoam,
      spray,
      setPush(angle, length) {
        const r = DRUM.r - 0.01;
        push?.set(from.set(DRUM.x + Math.cos(angle) * r, DRUM.y + Math.sin(angle) * r, DRUM.z + 0.03), to.set(-Math.cos(angle), -Math.sin(angle), 0), length);
      },
      setWheel,
      setJar,
      setBoard,
      grips: { bottle: bottleGrip, cup: cupGrip, wheel: wheelGrip },
    },
    shot: frameShot(VIEWS.dose, 16 / 9),
    update(_dt, _t, view) {
      root.visible = busy.visible || seenAtTheBack(eye.copy(view.camera.position), A.x, A.z);
    },
    dispose() {
      resting.wake();
      push?.dispose();
      for (const o of own) o.dispose();
    },
  };
}

/** height of the detergent in the cup, from the cup's foot */
function cupHeight(ml: number): number {
  return 0.008 + (ml / CUP) * (CUP_AT.high - 0.03);
}

/* ------------------------------------------------------------------ what stands still */

function still(k: ExhibitKit): void {
  const DARK = 0x5a3322;
  const WHITE = 0xf3f6f8;
  const BRASS = 0xd2a245;
  const P = PLINTH;
  const deep = P.front - P.back;
  k.timber.box(P.x1 - P.x0, 0.04, deep, 0, P.top - 0.02, P.back + deep / 2, DARK);
  k.stone.box(P.x1 - P.x0 - 0.06, P.top - 0.04, deep - 0.05, 0, (P.top - 0.04) / 2, P.back + deep / 2 - 0.01, 0xefe3cc);

  // the machine: a case with a round opening, and the tub behind it
  const C = CASE;
  const D = DRUM;
  const face = new THREE.Shape();
  face.moveTo(C.x0, C.y0);
  face.lineTo(C.x1, C.y0);
  face.lineTo(C.x1, C.y1);
  face.lineTo(C.x0, C.y1);
  face.closePath();
  const hole = new THREE.Path();
  hole.absarc(D.x, D.y, D.tub + 0.012, 0, TAU, true);
  face.holes.push(hole);
  k.paint.add(place(new THREE.ExtrudeGeometry(face, { depth: 0.02, bevelEnabled: false, curveSegments: 32 }), 0, 0, C.front - 0.02), WHITE);
  const side = C.front - 0.02 - (P.back + 0.02);
  const sz = P.back + 0.02 + side / 2;
  for (const x of [C.x0 + 0.01, C.x1 - 0.01]) k.paint.box(0.02, C.y1 - C.y0, side, x, (C.y0 + C.y1) / 2, sz, 0xe4e9ee);
  k.paint.box(C.x1 - C.x0, 0.02, side, 0, C.y1 - 0.01, sz, 0xe4e9ee);
  k.steel.add(place(new THREE.TorusGeometry(D.tub + 0.01, 0.014, 8, 56), D.x, D.y, C.front), 0x8f9aab);
  k.paint.add(place(new THREE.CircleGeometry(D.tub + 0.02, 48), D.x, D.y, D.z - D.deep - 0.03), 0x2b3344);
  // the wall of the tub, seen from inside
  k.paint.add(place(inside(new THREE.CylinderGeometry(D.tub, D.tub, D.deep + 0.06, 48, 1, true).rotateX(Math.PI / 2)), D.x, D.y, D.z - D.deep / 2), 0x3a455a);
  // the drawer for detergent, pulled out
  const R = DRAWER;
  k.paint.box(0.21, 0.07, 0.02, R.x, R.y, C.front + 0.001, 0x59637a);
  k.paint.box(0.19, 0.012, 0.11, R.x, R.y - 0.022, C.front + 0.045, 0xdfe6ec);
  for (const x of [-0.09, 0.09]) k.paint.box(0.012, 0.045, 0.11, R.x + x, R.y - 0.005, C.front + 0.045, 0xdfe6ec);
  k.paint.box(0.2, 0.06, 0.012, R.x, R.y - 0.002, C.front + 0.1, 0x2f9c95);
  k.steel.add(place(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 24).rotateX(Math.PI / 2), 0.05, R.y, C.front + 0.008), 0x59637a);
  k.paint.box(0.13, 0.045, 0.006, 0.22, R.y, C.front + 0.002, 0x202634);

  // the hose from the tub to the jar, and the jar with its scale
  const J = JAR;
  const hose = new THREE.CatmullRomCurve3([new THREE.Vector3(0.34, 0.47, -0.82), new THREE.Vector3(0.44, 0.47, -0.82), new THREE.Vector3(0.49, 0.6, -0.82), new THREE.Vector3(0.52, 0.82, -0.81), new THREE.Vector3(0.6, 0.86, -0.8), new THREE.Vector3(0.62, 0.8, -0.8)]);
  k.paint.add(new THREE.TubeGeometry(hose, 26, 0.016, 8), 0x59637a);
  k.steel.add(place(new THREE.CylinderGeometry(J.r + 0.012, J.r + 0.012, 0.02, 32), J.x, J.y - 0.01, J.z), BRASS);
  k.steel.add(place(new THREE.TorusGeometry(J.r, 0.005, 7, 36).rotateX(Math.PI / 2), J.x, J.y + J.high, J.z), BRASS);
  k.paint.add(place(inside(new THREE.CylinderGeometry(J.r, J.r, J.high, 28, 1, true, Math.PI / 2, Math.PI)), J.x, J.y + J.high / 2, J.z), 0xdfeaf0);
  k.plates.add(0.1, J.high + 0.02, [J.x + J.r + 0.06, J.y + J.high / 2, J.z - 0.02], (c, w, h) => {
    const f = h / (J.high + 0.02);
    c.fillStyle = '#fff8e8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = '#2a2030';
    c.textBaseline = 'middle';
    for (let n = 0; n <= 7; n++) {
      const y = h - (0.01 + n * PER_DM3) * f;
      c.lineWidth = 0.0025 * f;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(0.022 * f, y);
      c.stroke();
      if (n % 2) continue;
      c.font = `800 ${0.032 * f}px ${FONT}`;
      c.fillText(String(n), 0.028 * f, clamp(y, 0.018 * f, h - 0.018 * f));
    }
    c.font = `700 ${0.021 * f}px ${BODY}`;
    c.fillText('dm³', 0.054 * f, h - (0.01 + 6 * PER_DM3) * f);
  }, { px: 700 });

  // the wheel's dial
  const W = WHEEL;
  k.steel.beam([W.x, J.y + J.high + 0.02, W.z - 0.04], [W.x, W.y, W.z - 0.04], 0.03, 0x3a4152);
  k.steel.beam([W.x - 0.14, P.top, W.z - 0.06], [W.x - 0.14, W.y, W.z - 0.06], 0.024, 0x3a4152);
  k.timber.box(0.42, 0.4, 0.02, W.x, W.y + 0.005, W.z - 0.02, DARK);
  k.steel.add(place(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 12).rotateX(Math.PI / 2), W.x, W.y, W.z + 0.015), 0x3a4152);
  k.plates.add(0.4, 0.38, [W.x, W.y + 0.005, W.z - 0.009], (c, w, h) => {
    const f = w / 0.4;
    const [cx, cy] = [w / 2, h / 2 + 0.005 * f];
    c.fillStyle = '#412858';
    c.fillRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = '#fff3d8';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 0.004 * f;
    c.beginPath();
    c.arc(cx, cy, 0.112 * f, -Math.PI / 2 - W.sweep, -Math.PI / 2 + W.sweep);
    c.stroke();
    for (const rpm of [0, ...SPEEDS]) {
      const a = wheelAngle(rpm);
      const at = (r: number): [number, number] => [cx + Math.sin(a) * r * f, cy - Math.cos(a) * r * f];
      c.beginPath();
      c.moveTo(...at(0.105));
      c.lineTo(...at(0.121));
      c.stroke();
      c.font = `800 ${0.031 * f}px ${FONT}`;
      // the figures stand beside their marks, clear of the wheel
      c.textAlign = a < -0.4 ? 'right' : a > 0.4 ? 'left' : 'center';
      const [x, y] = at(c.textAlign === 'center' ? 0.144 : 0.128);
      c.fillText(String(rpm), x, y);
    }
    c.textAlign = 'center';
    c.font = `700 ${0.024 * f}px ${BODY}`;
    c.fillText('rev/min', cx, cy + 0.15 * f);
  }, { px: 800 });

  // the stand of the bottle, and the shelf of the cup with its scale
  const B = BOTTLE;
  k.steel.beam([B.x, P.top, B.z - 0.09], [B.x, B.y + 0.03, B.z - 0.09], 0.028, 0x3a4152);
  k.steel.add(place(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 12).rotateX(Math.PI / 2), B.x, B.y, B.z - 0.06), 0xaab3c4);
  k.steel.box(0.2, 0.016, 0.2, B.x, P.top + 0.008, B.z - 0.07, 0x3a4152);
  const U = CUP_AT;
  k.timber.box(0.2, 0.03, 0.18, U.x, U.y - 0.015, U.z, DARK);
  k.steel.beam([U.x, P.top, U.z - 0.03], [U.x, U.y - 0.03, U.z - 0.03], 0.03, 0x3a4152);
  k.timber.box(0.24, 0.2, 0.012, U.x + 0.02, U.y + 0.1, U.z - 0.094, DARK);
  k.plates.add(0.075, 0.19, [U.x + 0.1, U.y + 0.1, U.z - 0.087], (c, w, h) => {
    const f = h / 0.19;
    c.fillStyle = '#fff8e8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#412858';
    c.textBaseline = 'middle';
    for (let i = 1; i <= 4; i++) {
      const y = h - (0.005 + cupHeight(i * 25)) * f;
      c.fillRect(0, y - 0.0012 * f, 0.012 * f, 0.0024 * f);
      c.font = `800 ${0.024 * f}px ${FONT}`;
      c.fillText(String(i * 25), 0.016 * f, y);
    }
    c.font = `700 ${0.02 * f}px ${BODY}`;
    c.fillText('ml', 0.016 * f, h - 0.018 * f);
  }, { px: 700 });

  // the round window: a frame like a big magnifying glass, and what it shows when nobody is at work
  const N = WINDOW;
  k.steel.add(place(new THREE.TorusGeometry(N.r + 0.012, 0.022, 10, 56), N.x, N.y, N.z + 0.004), BRASS);
  k.timber.box(0.1, N.y - N.r - P.top, 0.06, N.x, (P.top + N.y - N.r) / 2, N.z - 0.01, DARK);
  k.steel.box(0.34, 0.02, 0.2, N.x, P.top + 0.01, N.z, DARK);
  k.paint.add(place(new THREE.CylinderGeometry(N.r + 0.016, N.r + 0.016, 0.02, 48).rotateX(Math.PI / 2), N.x, N.y, N.z - 0.014), DARK);
  k.plates.add(N.r * 2, N.r * 2, [N.x, N.y, N.z], (c, w, h) => {
    c.save();
    c.beginPath();
    c.arc(w / 2, h / 2, w / 2, 0, TAU);
    c.clip();
    paintTowel(c, w, ENOUGH, 0.5);
    c.restore();
  }, { px: 620 });

  // the board of results, empty until a load has been spun
  const O = BOARD;
  k.timber.box(O.w + 0.03, O.h + 0.03, 0.02, O.x, O.y, O.z - 0.012, DARK);
  for (const x of [-0.24, 0.24]) k.timber.box(0.04, O.y - O.h / 2 - P.top, 0.03, O.x + x, (P.top + O.y - O.h / 2) / 2, O.z - 0.012, DARK);
  k.plates.add(O.w, O.h, [O.x, O.y, O.z], (c, w, h) => paintBoard(c, w, h, new Set()), { px: 620 });
  k.colliders.push(boxCollider(0, 0.65, P.back + deep / 2, P.x1 - P.x0, 1.3, deep));
}

/** The same surface, seen from its other side. */
function inside(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const n = g.toNonIndexed();
  for (const name of ['position', 'normal', 'uv']) {
    const a = n.attributes[name] as THREE.BufferAttribute;
    const size = a.itemSize;
    for (let i = 0; i < a.count; i += 3)
      for (let j = 0; j < size; j++) {
        const [one, two] = [a.array[(i + 1) * size + j], a.array[(i + 2) * size + j]];
        a.array[(i + 1) * size + j] = two;
        a.array[(i + 2) * size + j] = one;
      }
    if (name === 'normal') for (let i = 0; i < a.array.length; i++) a.array[i] *= -1;
  }
  return n;
}
