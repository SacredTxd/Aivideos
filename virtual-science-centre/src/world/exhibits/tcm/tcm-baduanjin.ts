// The tilting board, out in the court: a jointed wooden figure, half life size, stands on a board that is hinged at one
// end and lifted by a red handle at the other, in front of a scale of degrees. A brass plumb line hangs from a pin
// at the figure's centre of gravity, past a green strip on the board's edge that marks its base. When the figure
// goes over it lands on a thick mat.
// Built around its own origin: the visitor stands on the +z side, the hinge in the middle, the mat to the right.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { STANCE } from '../../../stations/data/tcm/tcm-baduanjin';
import { BODY, FONT } from '../../campus/base/signs';
import { Pieces, grip } from '../../fair/pieces';
import type { ExhibitKit } from '../../hall';
import { ZH } from '../../tcm/signs';
import { blend, block, carve, rod, type Solid, type V } from './tcm-tuina';
import { fitText } from '../../../core/lettering';

/** the wooden figure's size compared with a person's */
const K = STANCE.scale;
const TABLE = 0.46;
/** the hinge, in the exhibit's own frame, and the board: its top is this far above the hinge's axle */
export const HINGE = { x: 0.03, y: 0.585 } as const;
const LIFT = 0.022;
const BOARD = { from: -0.67, to: 0.03, thick: 0.045, back: -0.38, front: -0.02 } as const;
/** where the figure stands, measured along the board from the hinge, and how far back */
export const STAND_X = -0.35;
export const FIGURE_Z = -0.125;
/** the plane of the plumb line, in front of the board and of an arm when the figure is side on */
const LINE_Z = 0.045;
const MAT = { from: 0.09, to: 1.04, top: 0.585 } as const;
/** the handle: how far from the hinge */
const HANDLE_R = 0.78;
const SCALE_R = 0.715;

const MAPLE = 0xf0c68c;
const JOINT = 0xa9723f;
const LACQUER = 0x6e2a1d;
const RED = 0xb5282a;
const BRASS = 0xd8ab4e;

/** How the figure stands. Everything is eased between these by the simulation. */
export interface Figure {
  /** 0 feet together, 1 the horse stance */
  apart: number;
  /** 0 heels down, 1 up on its toes */
  heels: number;
  /** 0 facing the visitor, 1 side on, facing the mat */
  turned: number;
}

export interface BaduanjinRig {
  root: THREE.Object3D;
  grips: { handle: THREE.Object3D; feet: THREE.Object3D; body: THREE.Object3D };
  /** tilt of the board and of the figure on it in radians, how the figure stands, and how far it has gone over about the edge of its base */
  set(tilt: number, figure: Figure, over: number): void;
  /** how far over it goes before it lies on the mat, in radians, from a board tilted this much */
  landing(tilt: number, figure: Figure): number;
  /** the strip that marks the base: how near the line of action is to its edge */
  setStrip(state: 'safe' | 'near' | 'out'): void;
  /** a pin on the scale at each angle where it has toppled, in degrees, or null */
  setPins(angles: (number | null)[]): void;
  /** the centre of gravity, in the exhibit's own frame */
  centre: THREE.Vector3;
  /** a point beside the centre of gravity, for its name */
  tag: THREE.Object3D;
  /** a wider look that takes in the mat */
  fallView: { position: [number, number, number]; target: [number, number, number]; fov: number };
  busy: boolean;
}

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const halfOf = (f: Figure): number => mix(mix(STANCE.together.half, STANCE.horse.half, f.apart), mix(STANCE.flat.half, STANCE.toes.half, f.heels), f.turned);
const heightOf = (f: Figure): number => mix(STANCE.together.height, STANCE.horse.height, f.apart) + (STANCE.toes.height - STANCE.flat.height) * f.heels;

/* ------------------------------------------------------------------ the wooden figure, in metres at life size */

const BONES = ['pelvis', 'waist', 'chest', 'neck', 'head', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toesL', 'toesR', 'upperL', 'upperR', 'foreL', 'foreR', 'handL', 'handR', 'pin'] as const;
type Bone = (typeof BONES)[number];
const THIGH = 0.425;
const SHIN = 0.42;
const UPPER = 0.28;
const FORE = 0.25;
/** heights above the hip joints */
const UP = { waist: 0.13, chest: 0.3, shoulder: 0.49, neck: 0.555, head: 0.7 } as const;
const HIP = 0.92;

/**
 * A turned piece of wood along +y, from joint to joint, with the grain along it. It is an open tube: each end lies
 * on the ball of its joint, so there is nothing to see of it. (The figure is drawn twice, as it casts a shadow,
 * so everything in it has as few sides as its size on the screen allows.)
 */
function turned(profile: [number, number][], length: number, colour: number, sides = 9): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(profile.map(([r, t]) => new THREE.Vector2(r, t * length)), sides).toNonIndexed();
  const uv = g.attributes.uv;
  const p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getY(i) * 1.6, uv.getX(i) * 0.35);
  return tint(g, colour);
}
const ball = (r: number, colour: number = JOINT, x = 0, y = 0, z = 0, sides = 8, rows = 5): THREE.BufferGeometry => tint(place(new THREE.SphereGeometry(r, sides, rows), x, y, z).toNonIndexed(), colour);

/** A carved piece, in centimetres. The surface nets leave out the first layer of cells, so one more is put round the wood. */
const cut = (solids: Solid[], lo: V, hi: V, cell: number, wood: number): THREE.BufferGeometry => carve(blend(solids), [lo[0] - cell, lo[1] - cell, lo[2] - cell], hi, cell, wood);

/** The parts of the figure, each in the space of its own joint. */
export function parts(): Record<Bone, THREE.BufferGeometry[]> {
  const thigh = () => [turned([[0.052, 0.03], [0.074, 0.14], [0.077, 0.35], [0.062, 0.7], [0.041, 0.93]], THIGH, MAPLE), ball(0.05, JOINT, 0, THIGH)];
  const shin = () => [turned([[0.043, 0.06], [0.056, 0.2], [0.059, 0.36], [0.046, 0.7], [0.029, 0.95]], SHIN, MAPLE), ball(0.036, JOINT, 0, SHIN, 0, 8, 4)];
  const upper = () => [ball(0.052), turned([[0.038, 0.13], [0.05, 0.3], [0.045, 0.65], [0.034, 0.93]], UPPER, MAPLE), ball(0.039, JOINT, 0, UPPER)];
  const fore = () => [turned([[0.034, 0.08], [0.044, 0.28], [0.036, 0.65], [0.025, 0.95]], FORE, MAPLE), ball(0.028, JOINT, 0, FORE, 0, 7, 4)];
  // the hand points along +y, its palm towards +z and its thumb to the side `s`
  const hand = (s: number) => [cut([block([0, 6.2, 0], [3.7, 5.2, 1.5], 1.4, 0.6), rod([-1.8 * s, 9, 0], [-1.5 * s, 16.4, 0.9], 1.5, 1.1, 1), rod([1.4 * s, 9, 0], [1.2 * s, 16.8, 0.9], 1.6, 1.15, 1), rod([2.6 * s, 3.2, 0.4], [5.4 * s, 9, 1.6], 1.5, 1.05, 1)], [-7.6, -0.6, -3.6], [7.6, 19.6, 4.4], 2.2, MAPLE)];
  // the back of the foot and the toes are two pieces, so that it can go up on its toes; z is ahead, y = 0 the sole
  const foot = () => [cut([block([0, 2.9, -3.6], [4.3, 2.9, 9.2], 2.4, 0.6), rod([0, 6.8, -7.6], [0, 4.0, 3.4], 3.9, 2.9, 2.2)], [-6.4, -1.6, -15], [6.4, 13, 8.2], 3, MAPLE)];
  const toes = () => [cut([block([0, 2.0, 9], [4.5, 2.0, 4.2], 1.7, 0.6)], [-6.4, -1.8, 3], [6.4, 6, 15], 2.6, 0xe2b276)];
  const quarter = (i: number) => tint(place(new THREE.CircleGeometry(0.052, 4, (i * Math.PI) / 2, Math.PI / 2), 0, 0, 0.008).toNonIndexed(), i % 2 ? 0x16130f : 0xf7efdc);
  return {
    pelvis: [
      cut([block([0, 2.5, 0], [14.2, 9, 9], 7.5, 1), rod([-9, -1, 0], [9, -1, 0], 8.4, 8.4, 3)], [-19, -13, -13], [19, 15, 13], 4.7, MAPLE),
      // a red sash, tied at the side
      tint(place(new THREE.TorusGeometry(0.132, 0.022, 5, 14), 0, 0.105, 0, Math.PI / 2, 0, 0, [1.06, 0.8, 1.5]).toNonIndexed(), RED),
      tint(place(roundedBox(0.045, 0.2, 0.014, 0.006, 1), 0.105, 0.0, 0.103, 0.1, 0, 0.12).toNonIndexed(), RED),
      tint(place(roundedBox(0.045, 0.15, 0.014, 0.006, 1), 0.062, 0.015, 0.112, 0.1, 0, -0.14).toNonIndexed(), 0x9c1f22),
      ball(0.026, RED, 0.082, 0.1, 0.108, 6, 4),
    ],
    // only the belt of this ball shows, between the hips and the chest
    waist: [tint(new THREE.SphereGeometry(0.108, 10, 3, 0, Math.PI * 2, Math.PI * 0.22, Math.PI * 0.56).toNonIndexed(), JOINT)],
    chest: [cut([block([0, 1.5, 0], [14.6, 14, 9.6], 8.5, 1), rod([-13, 14, -0.5], [13, 14, -0.5], 7, 7, 5), rod([-6, 8, 4], [6, 8, 4], 7.5, 7.5, 5)], [-23, -15.5, -13], [23, 24, 15], 4.9, MAPLE)],
    neck: [turned([[0.05, -0.25], [0.046, 0.5], [0.05, 1.1]], 0.07, JOINT)],
    head: [cut([rod([0, -5.6, 1.6], [0, 3.4, -0.4], 5.2, 7.9, 1), rod([0, 3, -2.8], [0, 3, 2.2], 7.5, 7.2, 3)], [-10.5, -13.5, -13], [10.5, 14, 12.5], 3.2, MAPLE)],
    thighL: thigh(),
    thighR: thigh(),
    shinL: shin(),
    shinR: shin(),
    footL: foot(),
    footR: foot(),
    toesL: toes(),
    toesR: toes(),
    upperL: upper(),
    upperR: upper(),
    foreL: fore(),
    foreR: fore(),
    handL: hand(-1),
    handR: hand(1),
    // the centre of gravity: a quartered disc on a brass pin that points at the visitor
    pin: [...[0, 1, 2, 3].map(quarter), tint(place(new THREE.TorusGeometry(0.054, 0.007, 4, 16), 0, 0, 0).toNonIndexed(), BRASS), tint(place(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 5, 1, true), 0, 0, -0.13, Math.PI / 2).toNonIndexed(), BRASS)],
  };
}

const Y = new THREE.Vector3(0, 1, 0);

/** The jointed figure: one mesh whose pieces each follow their own joint. */
class Puppet {
  readonly mesh: THREE.SkinnedMesh;
  private readonly bones = {} as Record<Bone, THREE.Bone>;
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly c = new THREE.Vector3();
  private readonly d = new THREE.Vector3();

  constructor(material: THREE.Material) {
    const list: THREE.BufferGeometry[] = [];
    const all = parts();
    BONES.forEach((name, i) => {
      for (const g0 of all[name]) {
        const g = g0.index ? g0.toNonIndexed() : g0;
        const n = g.attributes.position.count;
        const which = new Uint16Array(n * 4);
        const weight = new Float32Array(n * 4);
        for (let k = 0; k < n; k++) {
          which[k * 4] = i;
          weight[k * 4] = 1;
        }
        g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(which, 4));
        g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4));
        list.push(g);
      }
      this.bones[name] = new THREE.Bone();
    });
    this.mesh = new THREE.SkinnedMesh(merge(list), material);
    for (const name of BONES) this.mesh.add(this.bones[name]);
    this.mesh.bind(new THREE.Skeleton(BONES.map((n) => this.bones[n]), BONES.map(() => new THREE.Matrix4())), new THREE.Matrix4());
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    // (it moves away from the shape it was built in, so its own size cannot say when it is out of the picture)
    this.mesh.frustumCulled = false;
  }

  private at(name: Bone, p: THREE.Vector3): THREE.Bone {
    this.bones[name].position.copy(p);
    return this.bones[name];
  }
  /** Lay a piece from one joint towards another. */
  private lay(name: Bone, from: THREE.Vector3, to: THREE.Vector3): void {
    this.at(name, from).quaternion.setFromUnitVectors(Y, this.d.copy(to).sub(from).normalize());
  }

  /** Stand it: x is to the figure's left, z the way it faces. Returns points of its outline as [x, y, z, radius]. */
  pose(f: Figure): [number, number, number, number][] {
    const { a, b, c, bones } = this;
    const out: [number, number, number, number][] = [];
    const s = f.apart;
    const hip = HIP - (STANCE.together.height - STANCE.horse.height) * s + (STANCE.toes.height - STANCE.flat.height) * f.heels;
    this.at('pelvis', a.set(0, hip, 0));
    this.at('waist', a.set(0, hip + UP.waist, 0));
    this.at('chest', a.set(0, hip + UP.chest, 0));
    this.at('neck', a.set(0, hip + UP.neck, 0));
    this.at('head', a.set(0, hip + UP.head, 0.012));
    out.push([0, hip + UP.head + 0.01, 0.01, 0.09], [0, hip + UP.chest + 0.05, 0.03, 0.12], [0, hip, 0, 0.13]);
    // the foot tips about the ball of the foot, and the ball of the foot comes under the body
    const tip = f.heels * 0.58;
    const back = -0.09 * f.heels;
    for (const side of [1, -1]) {
      const L = side === 1;
      const footX = side * mix(0.05, 0.4, s);
      const out0 = side * mix(0.02, 0.3, s);
      const toes = this.at(L ? 'toesL' : 'toesR', a.set(footX, 0, back));
      toes.rotation.set(0, out0, 0);
      const foot = bones[L ? 'footL' : 'footR'];
      // turn about the point where the toes bend, 5 cm ahead of the middle of the foot
      foot.rotation.set(tip, out0, 0, 'YXZ');
      b.set(0, 0.012, 0.05).applyEuler(foot.rotation);
      foot.position.set(footX + Math.sin(out0) * 0.05, 0.012, back + Math.cos(out0) * 0.05).sub(b);
      const ankle = new THREE.Vector3(0, 0.09, -0.075).applyEuler(foot.rotation).add(foot.position);
      const joint = new THREE.Vector3(side * 0.09, hip, 0);
      // the knee bends out over the foot and ahead
      const line = c.copy(ankle).sub(joint);
      const d = Math.min(THIGH + SHIN - 1e-4, line.length());
      const along = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d);
      const off = Math.sqrt(Math.max(0, THIGH * THIGH - along * along));
      line.normalize();
      const bend = new THREE.Vector3(side * mix(0, 0.75, s), 0, 0.8);
      bend.addScaledVector(line, -bend.dot(line)).normalize();
      const knee = joint.clone().addScaledVector(line, along).addScaledVector(bend, off);
      this.lay(L ? 'thighL' : 'thighR', joint, knee);
      this.lay(L ? 'shinL' : 'shinR', knee, ankle);
      out.push([knee.x, knee.y, knee.z, 0.055], [footX, 0.05, back, 0.05]);
      // arms: by its sides, or rounded in front as if holding a large ball
      const shoulder = new THREE.Vector3(side * 0.205, hip + UP.shoulder, 0);
      const elbow = new THREE.Vector3(side * mix(0.16, 0.72, s), mix(-0.98, -0.5, s), mix(-0.02, 0.48, s)).normalize().multiplyScalar(UPPER).add(shoulder);
      const wrist = new THREE.Vector3(side * mix(0.02, -0.55, s), mix(-0.98, 0.08, s), mix(0.18, 0.83, s)).normalize().multiplyScalar(FORE).add(elbow);
      this.lay(L ? 'upperL' : 'upperR', shoulder, elbow);
      this.lay(L ? 'foreL' : 'foreR', elbow, wrist);
      const hand = this.at(L ? 'handL' : 'handR', wrist);
      const ahead = new THREE.Vector3(side * mix(0, -0.9, s), mix(-1, 0.1, s), mix(0.1, 0.42, s)).normalize();
      // the palm faces the body
      const palm = new THREE.Vector3(side * mix(-1, -0.42, s), 0, mix(0, -0.9, s));
      palm.addScaledVector(ahead, -palm.dot(ahead)).normalize();
      hand.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(ahead, palm), ahead, palm));
      out.push([shoulder.x, shoulder.y, 0, 0.06], [elbow.x, elbow.y, elbow.z, 0.045], [wrist.x, wrist.y, wrist.z, 0.045]);
    }
    // the pin always points at the visitor, however the figure is turned
    const turn = (-f.turned * Math.PI) / 2;
    const reach = (LINE_Z - FIGURE_Z) / K;
    const pin = this.at('pin', a.set(Math.sin(turn) * reach, heightOf(f), Math.cos(turn) * reach));
    pin.rotation.set(0, turn, 0);
    return out;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.skeleton.dispose();
  }
}

/* ------------------------------------------------------------------ the exhibit */

export function build(kit: ExhibitKit): Exhibit<BaduanjinRig> {
  const object = new THREE.Group();
  const { paint, plates, mats } = kit;

  // everything that stands still is in the court's painted batch, which casts its shadow and costs no draw call of its own
  /* ---- the stone table ---- */
  const GRANITE = 0xa7a49c;
  const FOOT = 0x8d8a83;
  const tz = -0.22;
  paint.add(place(roundedBox(2.16, 0.075, 0.62, 0.016, 2), 0.02, TABLE - 0.0375, tz), GRANITE);
  paint.add(place(roundedBox(2.0, 0.05, 0.5, 0.012, 1), 0.02, TABLE - 0.095, tz), FOOT);
  for (const x of [-0.78, 0.82]) {
    paint.add(place(roundedBox(0.3, TABLE - 0.17, 0.4, 0.03, 2), x, (TABLE - 0.17) / 2 + 0.05, tz), GRANITE);
    paint.add(place(roundedBox(0.38, 0.06, 0.48, 0.014, 1), x, 0.03, tz), FOOT);
  }
  kit.colliders.push(boxCollider(0.02, 0.6, tz, 2.16, 1.2, 0.62));

  /* ---- the name on the front of the table ---- */
  plates.add(1.16, 0.25, [0.02, 0.215, tz + 0.175], (c, w, h) => {
    c.fillStyle = '#c89a3c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#241713';
    c.fillRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
    c.fillStyle = '#f1c860';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = `700 ${h * 0.46}px ${ZH}`;
    c.fillText('八段锦', w * 0.04, h * 0.5);
    c.font = `800 ${h * 0.3}px ${FONT}`;
    c.fillText('Baduanjin', w * 0.4, h * 0.34);
    c.font = `700 ${h * 0.17}px ${BODY}`;
    fitText(c, 'Which stance is hardest to topple?', w * 0.4, h * 0.7, w * 0.57);
  }, { px: 420 });
  paint.box(1.2, 0.29, 0.02, 0.02, 0.215, tz + 0.16, LACQUER);

  /* ---- the mat ---- */
  const matX = (MAT.from + MAT.to) / 2;
  paint.add(place(roundedBox(MAT.to - MAT.from, MAT.top - TABLE, 0.56, 0.035, 3), matX, (MAT.top + TABLE) / 2, tz), 0x2f5487);
  for (const x of [matX - 0.158, matX + 0.158]) paint.box(0.006, 0.004, 0.52, x, MAT.top + 0.0005, tz, 0x21406b);
  paint.add(place(roundedBox(MAT.to - MAT.from + 0.006, 0.02, 0.566, 0.01, 1), matX, (MAT.top + TABLE) / 2, tz), 0xe8dcc0);

  /* ---- the scale of degrees behind the handle ---- */
  const S = { x0: -0.93, x1: -0.47, y0: 0.5, y1: 1.15, z: -0.44 };
  const sx = (S.x0 + S.x1) / 2;
  const sy = (S.y0 + S.y1) / 2;
  paint.box(S.x1 - S.x0 + 0.05, S.y1 - S.y0 + 0.05, 0.028, sx, sy, S.z - 0.018, LACQUER);
  for (const x of [S.x0 + 0.02, S.x1 - 0.02]) paint.box(0.045, 0.2, 0.045, x, TABLE + 0.04, S.z - 0.02, LACQUER);
  plates.add(S.x1 - S.x0, S.y1 - S.y0, [sx, sy, S.z], (c, w, h) => {
    const px = w / (S.x1 - S.x0);
    const X = (r: number, a: number) => (HINGE.x - r * Math.cos(a) - S.x0) * px;
    const Yy = (r: number, a: number) => (S.y1 - HINGE.y - r * Math.sin(a)) * px;
    c.fillStyle = '#f7f0de';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1d2733';
    c.fillStyle = '#1d2733';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let d = 0; d <= STANCE.most; d++) {
      const a = (d * Math.PI) / 180;
      const long = d % 10 === 0 ? 0.052 : d % 5 === 0 ? 0.036 : 0.018;
      c.lineWidth = px * (d % 10 === 0 ? 0.005 : 0.0026);
      c.beginPath();
      c.moveTo(X(SCALE_R + 0.012, a), Yy(SCALE_R + 0.012, a));
      c.lineTo(X(SCALE_R + 0.012 + long, a), Yy(SCALE_R + 0.012 + long, a));
      c.stroke();
      if (d % 10 === 0) {
        c.font = `800 ${px * 0.052}px ${FONT}`;
        c.fillText(`${d}°`, X(SCALE_R + 0.108, a), Yy(SCALE_R + 0.108, a));
      }
    }
    c.lineWidth = px * 0.004;
    c.beginPath();
    c.arc(X(0, 0), Yy(0, 0), (SCALE_R + 0.012) * px, Math.PI - 0.02, Math.PI + (STANCE.most * Math.PI) / 180 + 0.02);
    c.stroke();
    c.textAlign = 'left';
    c.font = `800 ${px * 0.056}px ${FONT}`;
    c.fillText('Tilt', px * 0.035, px * 0.055);
  }, { px: 700 });
  // the hinge's brackets
  for (const z of [BOARD.back + 0.03, BOARD.front - 0.03]) {
    paint.box(0.06, HINGE.y - TABLE, 0.022, HINGE.x, (HINGE.y + TABLE) / 2, z, 0x4b5259);
    paint.add(place(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 12), HINGE.x, HINGE.y, z, Math.PI / 2), BRASS);
  }
  // the rest the board lies on when it is level
  paint.box(0.05, HINGE.y - TABLE - BOARD.thick + LIFT, 0.3, HINGE.x + BOARD.from + 0.06, TABLE + (HINGE.y - TABLE - BOARD.thick + LIFT) / 2, -0.2, LACQUER);

  /* ---- what moves: the board with its handle ---- */
  const wood = (g: THREE.BufferGeometry, colour: number) => {
    const n = g.index ? g.toNonIndexed() : g;
    const p = n.attributes.position;
    const uv = n.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.1, (p.getZ(i) + p.getY(i)) / 1.1);
    return tint(n, colour);
  };
  const middle = (BOARD.back + BOARD.front) / 2;
  const board = new THREE.Mesh(
    merge([
      wood(place(roundedBox(BOARD.to - BOARD.from, BOARD.thick, BOARD.front - BOARD.back, 0.008, 1), (BOARD.from + BOARD.to) / 2, LIFT - BOARD.thick / 2, middle), 0xc89058),
      // the lifting bar across the end, the arm out to the handle, the handle, and the pointer on the scale
      wood(place(new THREE.CylinderGeometry(0.011, 0.011, 0.44, 7), BOARD.from - 0.014, 0, middle, Math.PI / 2), BRASS),
      wood(place(new THREE.CylinderGeometry(0.011, 0.011, HANDLE_R + BOARD.from + 0.02, 7), -(HANDLE_R - BOARD.from) / 2, 0, BOARD.front + 0.035, 0, 0, Math.PI / 2), BRASS),
      wood(place(new THREE.SphereGeometry(0.036, 12, 8), -HANDLE_R, 0, BOARD.front + 0.035), RED),
      wood(place(new THREE.CylinderGeometry(0.017, 0.017, 0.01, 12), -HANDLE_R + 0.036, 0, BOARD.front + 0.035, 0, 0, Math.PI / 2), BRASS),
      wood(place(new THREE.ConeGeometry(0.011, 0.05, 4), -SCALE_R + 0.022, 0, S.z + 0.018, 0, 0, Math.PI / 2), RED),
      wood(place(new THREE.BoxGeometry(0.012, 0.012, 0.075), BOARD.from - 0.014, 0, BOARD.back - 0.03), BRASS),
    ]),
    mats.timber,
  );
  board.castShadow = board.receiveShadow = true;
  board.position.set(HINGE.x, HINGE.y, 0);

  /* ---- the figure, on a pivot that can be put at the edge of its base ---- */
  const puppet = new Puppet(mats.timber);
  puppet.mesh.scale.setScalar(K);
  const figure = new THREE.Group();
  figure.add(puppet.mesh);

  /* ---- the plumb bob; and the small things: the string, the strip that marks the base with its two ends, the pins on the scale ---- */
  const brass = new THREE.MeshStandardMaterial({ color: BRASS, roughness: 0.32, metalness: 0.75 });
  const bob = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.075], [0.004, -0.066], [0.0165, -0.034], [0.0175, -0.02], [0.012, -0.01], [0.0055, -0.006], [0.0055, 0.004], [0, 0.005]].map(([r, y]) => new THREE.Vector2(r, y)), 14), brass);
  const plain = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  const bits = new Pieces(new THREE.BoxGeometry(1, 1, 1), plain, 8, [0, 1, -0.2], 1.4);
  const [STRING, STRIP, LEFT, RIGHT, PINS] = [0, 1, 2, 3, 4];
  bits.colour(STRING, 0x2a1a12);
  bits.colour(LEFT, 0x14301f);
  bits.colour(RIGHT, 0x14301f);
  [0xf2b824, 0x2f9e62, 0x3d8fd9, 0xd9412f].forEach((colour, i) => bits.colour(PINS + i, colour));
  object.add(board, figure, bob, bits.mesh);

  /* ---- grips ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const handle = grip(unseen, 0.13, 0.13, 0.1, -HANDLE_R + 0.01, 0, BOARD.front + 0.035);
  board.add(handle);
  const feet = grip(unseen, 1, 0.12, 0.1, 0, 0.05, 0);
  const body = grip(unseen, 0.26, 0.4, 0.16, 0, 0.66, 0);
  figure.add(feet, body);
  const tag = new THREE.Object3D();
  object.add(tag);
  const centre = new THREE.Vector3();
  const v = new THREE.Vector3();
  let outline: [number, number, number, number][] = [];
  let shown = '';

  /** the edge of the base on the lower side, in the exhibit's own frame */
  const edgeAt = (tilt: number, half: number) => {
    const x = STAND_X + half * K;
    return { x: HINGE.x + x * Math.cos(tilt) + LIFT * Math.sin(tilt), y: HINGE.y - x * Math.sin(tilt) + LIFT * Math.cos(tilt) };
  };
  const posed = (f: Figure) => {
    const key = `${f.apart.toFixed(4)} ${f.heels.toFixed(4)} ${f.turned.toFixed(4)}`;
    if (key === shown) return;
    shown = key;
    outline = puppet.pose(f);
  };

  const rig: BaduanjinRig = {
    root: object,
    grips: { handle, feet, body },
    centre,
    tag,
    busy: false,
    fallView: { position: [0.02, 1.32, 2.95], target: [0.02, 1.02, -0.2], fov: 37 },
    set(tilt, f, over) {
      posed(f);
      board.rotation.z = -tilt;
      const half = halfOf(f);
      const e = edgeAt(tilt, half);
      // the group's origin is the edge it goes over; the figure stands half a base to the left of it
      figure.position.set(e.x, e.y, FIGURE_Z);
      figure.rotation.z = -(tilt + over);
      puppet.mesh.position.set(-half * K, 0, 0);
      puppet.mesh.rotation.y = (f.turned * Math.PI) / 2;
      feet.position.x = body.position.x = -half * K;
      feet.scale.x = f.turned > 0.5 ? 0.24 : half * 2 * K + 0.08;
      body.position.y = (heightOf(f) + 0.34) * K;
      // the centre of gravity, and the plumb line from it
      const a = tilt + over;
      const h = heightOf(f) * K;
      centre.set(e.x - half * K * Math.cos(a) + h * Math.sin(a), e.y + half * K * Math.sin(a) + h * Math.cos(a), LINE_Z);
      const bottom = Math.max(over > 0.02 ? MAT.top + 0.08 : TABLE + 0.085, Math.min(centre.y - 0.03, e.y + half * K * Math.sin(tilt) - 0.115 - Math.tan(tilt) * h * 0.4));
      const long = Math.max(0.001, centre.y - bottom);
      bits.set(STRING, centre.x, centre.y - long / 2, LINE_Z, 0.005, long, 0.005);
      bob.position.set(centre.x, bottom, LINE_Z);
      // the strip on the front edge of the board
      const put = (i: number, along: number, w: number, tall: number, lift = 0) => {
        const y = LIFT - BOARD.thick / 2 + lift;
        bits.set(i, HINGE.x + along * Math.cos(tilt) + y * Math.sin(tilt), HINGE.y - along * Math.sin(tilt) + y * Math.cos(tilt), BOARD.front + 0.002, w, tall, 0.006, 0, 0, -tilt);
      };
      put(STRIP, STAND_X, half * 2 * K, BOARD.thick * 0.72);
      for (const s of [-1, 1]) put(s < 0 ? LEFT : RIGHT, STAND_X + s * half * K, 0.007, BOARD.thick + 0.016);
      tag.position.set(centre.x + 0.3, centre.y - 0.02, LINE_Z);
    },
    landing(tilt, f) {
      posed(f);
      const half = halfOf(f);
      const e = edgeAt(tilt, half);
      const side = f.turned > 0.5;
      for (let over = 0.3; over < 2.1; over += 0.01) {
        const a = tilt + over;
        for (const [x0, y, z, r] of outline) {
          const x = (side ? z : x0) - half;
          const X = e.x + (x * Math.cos(a) + y * Math.sin(a)) * K;
          if (X > MAT.from && e.y + (y * Math.cos(a) - x * Math.sin(a) - r) * K < MAT.top - 0.025) return over;
        }
      }
      return 2.1;
    },
    setStrip(state) {
      bits.colour(STRIP, state === 'safe' ? 0x35b26a : state === 'near' ? 0xf2a51f : 0xd9412f);
    },
    setPins(angles) {
      for (let i = 0; i < 4; i++) {
        const d = angles[i];
        if (d === null || d === undefined) bits.hide(PINS + i);
        else {
          const a = (d * Math.PI) / 180;
          v.set(HINGE.x - (SCALE_R + 0.045) * Math.cos(a), HINGE.y + (SCALE_R + 0.045) * Math.sin(a), S.z + 0.004);
          bits.set(PINS + i, v.x, v.y, v.z, 0.075, 0.0075, 0.007, 0, 0, -a);
        }
      }
    },
  };
  rig.set(0, { apart: 0, heels: 0, turned: 0 }, 0);
  rig.setStrip('safe');
  rig.setPins([null, null, null, null]);

  return {
    object,
    rig,
    shot: { position: [-0.24, 1.36, 2.78], target: [-0.24, 1.06, -0.2], fov: 40 },
    dispose() {
      board.geometry.dispose();
      puppet.dispose();
      bob.geometry.dispose();
      brass.dispose();
      plain.dispose();
      bits.dispose();
      unseen.dispose();
      for (const g of [handle, feet, body]) g.geometry.dispose();
    },
  };
}
