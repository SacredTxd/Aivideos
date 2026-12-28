// The dental clinic in the garden, between the mouth and the right hand: a tiled floor with a low back screen, the
// dentist's chair with its lamp and tray, and a stand for each of the six jobs with a big model on it. The jobs
// themselves are done in the close-up (closeup.ts), which the mini-game opens.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place, roundedBox } from '../../../core/geo';
import { filmOf } from '../../../minigames/games/dental-clinic.model';
import { JOBS } from '../../../minigames/games/dental-clinic.text';
import { lampPost, type Batches } from '../../hall';
import { CLINIC, CLINIC_CHAIR, CLINIC_JOBS, CLINIC_ROWS, CLINIC_SCREEN, DENTAL_CORNER, east, north } from '../layout';
import { castFirst, limb, Mesher, rgb } from '../mesher';
import { paintFace } from '../signs';
import { Molar } from './cavity';
import { DeepMolar } from './deep';
import { filmTexture } from './film';
import { frontModel } from './front';
import { crownShell, molarModel } from './molar';
import { CrownMolar, SHOULDER } from './stump';

const TEAL = 0x1d8f97;
const DEEP = 0x14595f;
const WHITE = 0xf3f5f4;
const STEEL = 0xaab2b8;
const INK = 0x23385e;
/** height of a stand's top over the clinic's floor */
const TOP = 0.92;

type Knots = [number, number, number, number][];

/** a geometry with its own colours, moved by m */
function own(to: Mesher, geo: THREE.BufferGeometry, m: THREE.Matrix4): void {
  const g = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(m);
  const { position: p, normal: n, color: c } = g.attributes;
  for (let i = 0; i < p.count; i++) to.point([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], [c.getX(i), c.getY(i), c.getZ(i)]);
  g.dispose();
  geo.dispose();
}

/** The floor and the back screen: part of the ground, and drawn from as far off as the garden is. */
export function buildFloor(out: Batches, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[]): void {
  const { b0, b1, v0, v1, top } = CLINIC;
  const [w, d] = [b1 - b0, v1 - v0];
  const [x, z] = [east((b0 + b1) / 2), north((v0 + v1) / 2)];
  out.paint.box(w, top, d, x, top / 2 - 0.004, z, 0x8fa5a6);
  // tiles, half a metre and less, pale with a few in the clinic's colour
  const [nx, nz] = [10, 9];
  const [tw, td] = [w / nx, d / nz];
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      const rim = i === 0 || k === 0 || i === nx - 1 || k === nz - 1;
      const shade = 1 - 0.05 * ((i * 7 + k * 3) % 3);
      const c = new THREE.Color(rim ? 0x6fb3b3 : (i + k) % 2 ? 0xe9efec : 0xd3e4e1).multiplyScalar(shade);
      out.paint.add(new THREE.PlaneGeometry(tw - 0.018, td - 0.018).rotateX(-Math.PI / 2).translate(x - w / 2 + (i + 0.5) * tw, top, z - d / 2 + (k + 0.5) * td), c);
    }
  colliders.push(boxCollider(x, top / 2, z, w, top, d));

  // the screen: two low panels in a steel frame with a way through between them, and the clinic's name over it, clear of everybody's head
  const s = CLINIC_SCREEN;
  const sz = north(s.v);
  const wide = (s.b1 - s.b0) / 3;
  for (const i of [0, 2]) {
    const px = east(s.b0 + (i + 0.5) * wide);
    out.paint.box(wide - 0.08, s.high - 0.14, 0.05, px, top + 0.1 + (s.high - 0.14) / 2, sz, 0xbfe0de);
    colliders.push(boxCollider(px, s.high / 2, sz, wide + 0.06, s.high, 0.12));
    out.paint.box(wide - 0.08, 0.06, 0.07, px, top + s.high, sz, WHITE);
  }
  for (let i = 0; i < 4; i++) {
    const px = east(s.b0 + i * wide);
    const tall = i === 1 || i === 2 ? s.sign - 0.4 : s.high + 0.04;
    out.steel.cyl(0.035, 0.035, tall, px, 0, sz, STEEL, 10);
  }
  const [sw, sh] = [2.9, 0.74];
  const sx = east((s.b0 + s.b1) / 2);
  out.paint.box(sw + 0.1, sh + 0.1, 0.07, sx, s.sign, sz, WHITE);
  out.plates.add(sw, sh, [sx, s.sign, sz + 0.04], paintFace('Dental clinic', 'Six jobs to practise, three stations behind', '#14595f'), { px: 235 });
  out.plates.add(sw, sh, [sx, s.sign, sz - 0.04], paintFace('Dental clinic', undefined, '#14595f'), { ry: Math.PI, px: 160 });
  colliders.push(boxCollider(sx, s.sign, sz, sw + 0.1, sh + 0.1, 0.1));

  // the paving behind it, level with the lawn, and a lamp for the evening
  const p = DENTAL_CORNER;
  const [nb, nv] = [4, 12];
  for (let i = 0; i < nb; i++)
    for (let k = 0; k < nv; k++) {
      const [tb, tv] = [(p.b1 - p.b0) / nb, (p.v1 - p.v0) / nv];
      const c = new THREE.Color((i + k) % 2 ? 0xdfe7e4 : 0xc6dcd8).multiplyScalar(1 - 0.05 * ((i * 5 + k * 3) % 3));
      out.paint.add(new THREE.PlaneGeometry(tb - 0.02, tv - 0.02).rotateX(-Math.PI / 2).translate(east(p.b0 + (i + 0.5) * tb), 0.028, north(p.v0 + (k + 0.5) * tv)), c);
    }
  lampPost(out, colliders, posts, east(p.lamp.b), north(p.lamp.v), Math.PI / 2);
}

/** The dentist's chair, laid back, with the lamp over the head and the tray over the lap. Origin on the floor under the seat; the feet towards +z. */
function chair(to: Mesher, m: THREE.Matrix4): void {
  const add = (g: THREE.BufferGeometry, colour: number): void => void to.add(g.applyMatrix4(m), colour);
  const pad = (w: number, h: number, d: number, y: number, z: number, tip: number, colour = TEAL): void => add(place(roundedBox(w, h, d, Math.min(0.06, h / 2.1), 3), 0, y, z, tip, 0, 0), colour);
  const rod = (knots: Knots, colour: number, along = 6, round = 8): void => add(limb(knots, along, round), colour);
  // foot, column, and the shell under the cushions
  add(place(new THREE.CylinderGeometry(0.33, 0.37, 0.06, 28), 0, 0.03, -0.05), 0x4a5560);
  add(place(new THREE.CylinderGeometry(0.13, 0.17, 0.34, 20), 0, 0.22, -0.05), WHITE);
  pad(0.52, 0.1, 0.66, 0.41, 0.0, 0, WHITE);
  // cushions: seat, back, head and legs
  pad(0.58, 0.15, 0.62, 0.52, 0.02, 0.05);
  pad(0.56, 0.14, 0.84, 0.76, -0.62, 0.62);
  pad(0.34, 0.12, 0.27, 1.08, -1.07, 0.5, DEEP);
  pad(0.52, 0.12, 0.72, 0.45, 0.62, 0.22);
  pad(0.5, 0.05, 0.2, 0.37, 0.92, 0.22, DEEP);
  // the back's shell, seen from behind
  pad(0.46, 0.06, 0.78, 0.67, -0.65, 0.62, WHITE);
  for (const s of [-1, 1]) rod([[s * 0.33, 0.47, -0.2, 0.03], [s * 0.36, 0.7, -0.16, 0.035], [s * 0.35, 0.74, 0.08, 0.045], [s * 0.35, 0.72, 0.24, 0.04]], s < 0 ? 0xdfe6e6 : 0xdfe6e6);
  // the pole at the head end, with the lamp on one arm and the tray on the other
  rod([[-0.52, 0, -0.62, 0.05], [-0.52, 1.0, -0.62, 0.042], [-0.52, 1.92, -0.62, 0.036]], STEEL, 2, 10);
  rod([[-0.52, 1.9, -0.62, 0.032], [-0.3, 2.06, -0.5, 0.03], [0.0, 2.06, -0.32, 0.028], [0.0, 1.96, -0.28, 0.026]], WHITE, 10);
  add(place(roundedBox(0.4, 0.1, 0.24, 0.045, 3), 0, 1.92, -0.29, -0.62, 0, 0), WHITE);
  for (const s of [-1, 1]) rod([[s * 0.2, 1.9, -0.29, 0.014], [s * 0.25, 1.82, -0.24, 0.014], [s * 0.21, 1.76, -0.2, 0.014]], 0x4a5560, 4, 6);
  rod([[-0.52, 1.0, -0.62, 0.034], [-0.6, 1.02, -0.2, 0.03], [-0.5, 1.0, 0.22, 0.028], [-0.24, 0.95, 0.3, 0.026]], WHITE, 10);
  add(place(roundedBox(0.5, 0.04, 0.34, 0.018, 2), 0.0, 0.95, 0.3), STEEL);
  const tools: [number, number][] = [[0x3aa564, 0.01], [STEEL, 0.012], [0x2f7fd8, 0.02], [WHITE, 0.018], [0xe8a020, 0.014]];
  tools.forEach(([c, r], i) => rod([[-0.17 + i * 0.085, 0.985, 0.18, r * 0.5], [-0.17 + i * 0.085, 0.985, 0.3, r], [-0.17 + i * 0.085, 0.985, 0.42, r]], c, 2, 6));
}

/** The models on the stands, each about 40 cm high, standing at the origin and facing +z. */
const MODEL: Record<(typeof CLINIC_JOBS)[number]['job'], (to: Mesher, b: Batches, m: THREE.Matrix4) => void> = {
  // the lit screen on which X-ray pictures are read
  check(_to, b, m) {
    const at = m.clone().multiply(new THREE.Matrix4().makeRotationX(-0.16));
    for (const x of [b.paint, b.plates]) x.xf = at;
    b.paint.box(0.84, 0.56, 0.07, 0, 0.32, 0, 0x2f3b46);
    b.paint.box(0.78, 0.5, 0.012, 0, 0.32, 0.036, 0xf8fbff);
    const film = filmTexture(filmOf(11, false));
    b.plates.add(0.72, 0.447, [0, 0.32, 0.046], (c, w, h) => c.drawImage(film.image as HTMLCanvasElement, 0, 0, w, h), { px: 520 });
    film.dispose();
    for (const x of [b.paint, b.plates]) x.xf = m;
  },
  // six front teeth: the right half still in its tartar, the scaler at work
  scale(to, _b, m) {
    const g = m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 0.17, 0.02), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0)), new THREE.Vector3().setScalar(0.105)));
    const { teeth, gum, tartar } = frontModel();
    for (const t of teeth) own(to, t, g);
    own(to, gum, g);
    for (const t of tartar) {
      // the crust is a grey texture close up; here it has its colour
      const [c, k] = [t.attributes.color, rgb(0xb08a4a)];
      for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * k[0], c.getY(i) * k[1], c.getZ(i) * k[2]);
      own(to, t, g);
    }
    tool(to, m, [0.03, 0.235, 0.115], 0.105, WHITE, TEAL);
  },
  // a molar with a hole, and the drill over it
  fill(to, _b, m) {
    const t = new Molar('fill', 4);
    for (let n = 0; n < 60 && t.drilled < 0.9; n++) t.drill(...(t.next('drill', t.at.x, t.at.z) ?? [0, 0]), 0.1);
    molar(to, m, t);
    tool(to, m, [t.at.x * 0.17, 0.31, t.at.z * 0.17], 0.15, STEEL, INK);
  },
  // a molar with its grooves sealed
  seal(to, _b, m) {
    const t = new Molar('seal', 2);
    t.dirt.fill(0);
    for (let n = 0; n < 200 && t.sealed < 0.99; n++) t.flow(...(t.next('seal', 0, 0) ?? [0, 0]), 0.2);
    molar(to, m, t);
    tool(to, m, [0.06, 0.3, 0.03], 0.13, 0xf0688f, 0x2e2e34);
  },
  // a molar opened wide, its decay still at the bottom, and the slow bur over it
  deep(to, _b, m) {
    const t = new DeepMolar(3);
    for (let n = 0; n < 90 && t.opened < 0.97; n++) t.open(...(t.next('open', t.at.x, t.at.z) ?? [0, 0]), 0.1);
    t.finishOpening();
    molar(to, m, t);
    tool(to, m, [t.at.x * 0.17, 0.3, t.at.z * 0.17], 0.15, STEEL, 0x2f7fd8);
  },
  // a stump, and the new crown coming down on it
  crown(to, _b, m) {
    const t = new CrownMolar(6);
    t.finishShaping();
    molar(to, m, t);
    const over = m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 0.2, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0, 0)), new THREE.Vector3().setScalar(0.17)));
    own(to, crownShell(17, 3), over.multiply(new THREE.Matrix4().makeTranslation(0, SHOULDER + 0.85, 0)));
  },
};
/** a tooth on its two roots, tipped towards whoever looks at it */
function molar(to: Mesher, m: THREE.Matrix4, t: Molar): void {
  const g = m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 0.2, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0, 0)), new THREE.Vector3().setScalar(0.17)));
  own(to, molarModel(t), g);
  for (const s of [-1, 1]) to.add(limb([[s * 0.42, -0.35, 0, 0.62], [s * 0.6, -1.0, 0, 0.44], [s * 0.66, -1.5, -0.1, 0.2]], 5, 10).applyMatrix4(g), 0xe3cfa2);
}
/** a tool with its tip at p, its handle up to the right */
function tool(to: Mesher, m: THREE.Matrix4, p: [number, number, number], k: number, colour: number, band: number): void {
  const g = m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, -0.35, 0)), new THREE.Vector3().setScalar(k)));
  const rod = (knots: Knots, c: number): void => void to.add(limb(knots, Math.max(1, (knots.length - 1) * 2), 7).applyMatrix4(g), c);
  rod([[0, 0, 0, 0.03], [0.08, 0.35, 0, 0.06], [0.42, 0.72, 0, 0.09], [1.05, 0.95, 0, 0.14]], STEEL);
  rod([[1.0, 0.94, 0, 0.18], [1.3, 1.05, 0, 0.18]], band);
  rod([[1.28, 1.04, 0, 0.2], [3.1, 1.7, 0, 0.23]], colour);
}

/** The chair and the six stands. Returns the one mesh of everything that is not in the batches. */
export function buildCorner(yard: Batches, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[], material: THREE.Material): THREE.Mesh {
  const to = new Mesher();
  const m = new THREE.Matrix4();
  const turn = (x: number, y: number, z: number, yaw: number): THREE.Matrix4 => m.clone().makeRotationY(yaw).setPosition(x, y, z);

  const c = CLINIC_CHAIR;
  const seat = turn(c.x, c.y, c.z, c.yaw);
  chair(to, seat);
  // the chair throws a shadow; the small things on the stands do not
  const big = to.vertices;
  const lamp = new THREE.Vector3(0, 1.872, -0.255).applyMatrix4(seat);
  yard.lamp.add(place(new THREE.BoxGeometry(0.3, 0.015, 0.15), 0, 0, 0, -0.62, 0, 0).applyMatrix4(m.makeRotationY(c.yaw).setPosition(lamp)), 0xf6f3ea);
  posts.push(new THREE.Vector3(0, 2.3, 0.4).applyMatrix4(seat));
  colliders.push(boxCollider(0, 0.45, -0.05, 0.72, 0.9, 1.95).applyMatrix4(seat), boxCollider(0, 0.6, -0.9, 0.5, 1.2, 0.55).applyMatrix4(seat), cylinderCollider(-0.52, -0.62, 0.06, 2).applyMatrix4(seat));

  for (const s of CLINIC_JOBS) {
    const at = turn(s.x, s.y, s.z, s.yaw);
    for (const b of [yard.paint, yard.steel, yard.plates]) b.xf = at;
    yard.paint.box(0.64, 0.07, 0.44, 0, 0.035, 0, INK);
    yard.paint.box(0.54, TOP - 0.1, 0.34, 0, 0.05 + (TOP - 0.1) / 2, 0, WHITE);
    yard.paint.box(0.55, 0.1, 0.35, 0, TOP - 0.16, 0, TEAL);
    yard.paint.box(0.76, 0.05, 0.52, 0, TOP - 0.025, 0, DEEP);
    // the name, high enough to be read over the model
    // (each row a little higher than the one in front of it)
    const up = 1.78 + 0.36 * CLINIC_ROWS.findIndex((v) => Math.abs(north(v) - s.z) < 0.01);
    for (const x of [-0.34, 0.34]) yard.steel.cyl(0.018, 0.018, up - TOP + 0.04, x, TOP - 0.04, -0.22, STEEL, 8);
    yard.paint.box(1.12, 0.32, 0.045, 0, up, -0.22, WHITE);
    yard.plates.add(1.06, 0.26, [0, up, -0.194], paintFace(JOBS[s.job].name, undefined, '#14595f'), { px: 330 });
    yard.plates.add(1.06, 0.26, [0, up, -0.246], paintFace(JOBS[s.job].name, undefined, '#14595f'), { ry: Math.PI, px: 240 });
    const top = at.clone().multiply(m.clone().makeTranslation(0, TOP, 0));
    MODEL[s.job](to, yard, top);
    for (const b of [yard.paint, yard.steel, yard.plates]) b.xf = null;
    colliders.push(boxCollider(0, 0.7, 0, 0.72, 1.4, 0.5).applyMatrix4(at), boxCollider(0, up, -0.22, 1.12, 0.32, 0.08).applyMatrix4(at));
  }
  const mesh = to.build('body-clinic', material, 1.2);
  castFirst(mesh, big);
  return mesh;
}
