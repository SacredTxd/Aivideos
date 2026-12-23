// Three things on the Deep sea dock's pier and platform that are not stations:
//   the small submarine: it hangs at the water's edge with its hatch open, and takes the student to the deep dive
//     (the page src/pages/deep-dive.ts)
//   the sounding winch: a sonar and a cable worked from the pier, for the game Find the seabed
//   the ballast tank: a model submarine in a glass tank, for the game Hold the depth
// What never moves goes into the pier's batches. What moves is a few small meshes, not drawn from far away.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../core/geo';
import { TAU } from '../../core/math';
import type { Host, Interactable, ViewInfo } from '../../core/types';
import { SEABED, type Outcome } from '../../minigames/games/find-the-seabed.model';
import { HOLD } from '../../minigames/games/hold-the-depth.model';
import { BODY, FONT } from '../campus/base/signs';
import { hallChallengePost } from '../campus/playground/challenge';
import type { Batches, HallCtx } from '../hall';
import { CHALLENGES, DECK, MINI_SUB, SEA, SOUNDING, TANK } from './layout';

const NAVY = 0x16324f;
const BOARD = 0x1d3a5c;
const DARK = 0x222a35;
const STEEL = 0x8b929b;
const PALE = 0xc9ced6;
const YELLOW = 0xe8b21c;
const ORANGE = 0xe8862a;
const WHITE = 0xf1f3f2;
/** beyond this many metres from the student the moving parts are not drawn: of the submarine (seen from the quay), of the winch
    and of the tank; and the submarine's clear dome */
const FAR = [50, 18, 26];
const DOME_FAR = 26;

type V3 = [number, number, number];
type Box = THREE.BufferGeometry;
const v = (p: V3) => new THREE.Vector3(...p);
const tube = (points: V3[], r: number, colour: number, steps = 24, sides = 8): Box => tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v)), steps, r, sides), colour);
/** a round bar from one point to another */
const rod = (a: V3, b: V3, r: number, colour: number, sides = 8): Box => {
  const d = v(b).sub(v(a));
  const g = new THREE.CylinderGeometry(r, r, d.length(), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return tint(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), colour);
};
/** a shape turned about the x axis from a list of [x, radius] */
const turned = (profile: [number, number][], colour: number, sides = 24): Box => {
  const g = new THREE.LatheGeometry(profile.map(([x, r]) => new THREE.Vector2(r, x)), sides);
  return tint(g.rotateZ(-Math.PI / 2), colour);
};
const words = (lines: string[], colour = '#ffffff', weight = 800) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = colour;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `${weight} ${(h / lines.length) * 0.72}px ${FONT}`;
  lines.forEach((t, i) => c.fillText(t, w / 2, ((i + 0.55) / lines.length) * h));
};
/** a name board: a title and one line under it */
const nameBoard = (title: string, line: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = '#0e2b52';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `800 ${h * 0.42}px ${FONT}`;
  c.fillText(title, w / 2, h * 0.34);
  c.font = `600 ${h * 0.21}px ${BODY}`;
  c.fillStyle = '#bcd9f5';
  c.fillText(line, w / 2, h * 0.75);
};

/** Build something at an anchor: every piece put in the batches is moved there. */
function at<T>(b: Batches, colliders: THREE.BufferGeometry[], a: { x: number; y: number; z: number; yaw: number }, build: (local: THREE.BufferGeometry[]) => T): T {
  const m = new THREE.Matrix4().makeRotationY(a.yaw).setPosition(a.x, a.y, a.z);
  const all = [b.steel, b.paint, b.timber, b.plates];
  const local: THREE.BufferGeometry[] = [];
  for (const x of all) x.xf = m;
  const out = build(local);
  for (const x of all) x.xf = null;
  for (const g of local) colliders.push(g.applyMatrix4(m));
  return out;
}

/* ------------------------------------------------ the small submarine ------------------------------------------------ */

/** The submarine round the middle of its hull, its bow towards +x. It matches the one drawn in the deep dive. */
function hullParts(): Box[] {
  const p: Box[] = [];
  // the hull in four turned pieces, with the white band between two of them
  p.push(turned([[-1.32, 0.03], [-1.3, 0.1], [-1.12, 0.22], [-0.95, 0.33], [-0.78, 0.42]], ORANGE));
  p.push(turned([[-0.78, 0.425], [-0.56, 0.515]], WHITE));
  p.push(turned([[-0.56, 0.51], [-0.3, 0.575], [0, 0.61], [0.3, 0.62], [0.52, 0.6]], ORANGE));
  p.push(turned([[0.5, 0.57], [0.5, 0.645], [0.62, 0.645], [0.62, 0.55]], DARK));
  // plate seams and the rivets beside the dome's ring
  for (const [x, r] of [[-0.3, 0.577], [0.14, 0.617]] as const) p.push(tint(place(new THREE.TorusGeometry(r, 0.007, 4, 24), x, 0, 0, 0, Math.PI / 2), 0xa9591a));
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    p.push(tint(new THREE.OctahedronGeometry(0.02).translate(0.44, Math.cos(a) * 0.612, Math.sin(a) * 0.612), PALE));
  }
  // inside the dome: a dark back, a seat, a console and its little lights. Nobody is aboard
  p.push(tint(place(new THREE.CylinderGeometry(0.54, 0.54, 0.02, 24), 0.5, 0, 0, 0, 0, Math.PI / 2), 0x26303b));
  p.push(tint(new THREE.BoxGeometry(0.09, 0.5, 0.36).translate(0.56, -0.02, 0), 0x3c4f66), tint(new THREE.BoxGeometry(0.3, 0.09, 0.36).translate(0.68, -0.25, 0), 0x3c4f66));
  p.push(tint(new THREE.BoxGeometry(0.46, 0.03, 0.62).translate(0.72, -0.34, 0), 0x26303b), tint(new THREE.BoxGeometry(0.06, 0.16, 0.12).translate(0.92, -0.28, 0), 0x26303b));
  p.push(tint(place(new THREE.BoxGeometry(0.14, 0.12, 0.5), 0.94, -0.2, 0, 0, 0, 0.5), DARK));
  for (let i = 0; i < 4; i++) p.push(tint(new THREE.OctahedronGeometry(0.018).translate(0.89, -0.12, -0.15 + i * 0.1), [0x58d68d, 0xffc21a, 0x35c8ec, 0xff7a59][i]));
  // the hatch: a short tower, dark inside, with its lid thrown back
  p.push(tint(new THREE.CylinderGeometry(0.29, 0.32, 0.36, 24, 1, true).translate(0.08, 0.68, 0), ORANGE));
  p.push(tint(place(new THREE.TorusGeometry(0.285, 0.03, 6, 22), 0.08, 0.86, 0, Math.PI / 2), PALE));
  p.push(tint(place(new THREE.CylinderGeometry(0.27, 0.27, 0.01, 24), 0.08, 0.8, 0), 0x0c1116));
  p.push(tint(place(new THREE.CylinderGeometry(0.31, 0.31, 0.05, 24), -0.38, 1.13, 0, 0, 0, 1.75), ORANGE), tint(place(new THREE.TorusGeometry(0.12, 0.016, 5, 14), -0.33, 1.13, 0, 0, Math.PI / 2, 0), PALE));
  p.push(rod([-0.22, 0.84, -0.06], [-0.36, 0.86, -0.06], 0.02, DARK), rod([-0.22, 0.84, 0.06], [-0.36, 0.86, 0.06], 0.02, DARK));
  for (const s of [-1, 1]) {
    // the rails on top, the blue ballast tanks at the sides, the skids below
    p.push(tube([[-0.86, 0.5, s * 0.24], [-0.7, 0.82, s * 0.36], [-0.2, 0.95, s * 0.42], [0.3, 0.92, s * 0.4], [0.44, 0.6, s * 0.32]], 0.022, PALE, 16, 5));
    for (const x of [-0.45, 0.06]) p.push(rod([x, 0.42, s * 0.36], [x, 0.92, s * 0.41], 0.016, STEEL, 6));
    p.push(tint(place(new THREE.CapsuleGeometry(0.15, 0.86, 4, 12), -0.12, -0.42, s * 0.56, 0, 0, Math.PI / 2), 0x2f6fa8));
    p.push(tube([[-1.0, -0.86, s * 0.4], [-0.86, -0.95, s * 0.4], [0.6, -0.95, s * 0.4], [0.8, -0.84, s * 0.4]], 0.04, STEEL, 12, 6));
    for (const x of [-0.6, 0.4]) p.push(rod([x, -0.44, s * 0.3], [x - 0.05, -0.93, s * 0.4], 0.028, DARK, 6));
  }
  // fins, the propeller and the ring round it
  for (let i = 0; i < 4; i++) p.push(tint(place(new THREE.BoxGeometry(0.42, 0.4, 0.035).translate(0, 0.36, 0), -1.16, 0, 0, (i * Math.PI) / 2), i % 2 ? 0xd97a22 : ORANGE));
  p.push(rod([-1.7, 0, 0], [-1.28, 0, 0], 0.045, DARK), tint(place(new THREE.TorusGeometry(0.4, 0.04, 6, 22), -1.62, 0, 0, 0, Math.PI / 2), PALE));
  for (let i = 0; i < 3; i++) p.push(tint(place(place(new THREE.BoxGeometry(0.02, 0.35, 0.13), 0, 0.19, 0, 0, 0.6), -1.62, 0, 0, (i * TAU) / 3), 0xb8892f));
  // the lamp on its bracket under the dome
  p.push(rod([0.55, -0.55, 0], [0.92, -0.62, 0], 0.03, DARK), tint(place(new THREE.CylinderGeometry(0.13, 0.08, 0.24, 18), 1.0, -0.62, 0, 0, 0, -Math.PI / 2), WHITE));
  p.push(tint(place(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 18), 1.12, -0.62, 0, 0, 0, Math.PI / 2), 0xfff1c4));
  // the slings and the hook it hangs from, up to the davit's head
  const hook: V3 = [0.02, 2.0, 0];
  for (const s of [-1, 1]) for (const x of [-0.62, 0.32]) p.push(rod([x, 0.88, s * 0.38], hook, 0.012, 0x30363d, 5));
  p.push(tint(new THREE.OctahedronGeometry(0.09).translate(0.02, 2.03, 0), YELLOW), rod(hook, [0.02, MINI_SUB.head, 0], 0.014, 0x30363d, 5));
  return p;
}

function buildSubmersible(b: Batches, colliders: THREE.BufferGeometry[], object: THREE.Group) {
  const { x, y, z } = MINI_SUB;
  const top = y + MINI_SUB.head;
  /* ---- the davit: a yellow pole on the pier that curves out over the water ---- */
  const foot: V3 = [x - 1.35, DECK, -1.62];
  b.steel.box(0.42, 0.06, 0.42, foot[0], DECK + 0.03, foot[2], DARK);
  const arm = new THREE.CatmullRomCurve3([v(foot), new THREE.Vector3(foot[0], 2.6, foot[2]), new THREE.Vector3(foot[0] + 0.1, top - 0.5, foot[2] - 0.2), new THREE.Vector3(x - 0.7, top + 0.1, (foot[2] + z) / 2), new THREE.Vector3(x + 0.02, top + 0.06, z)]);
  b.paint.add(new THREE.TubeGeometry(arm, 36, 0.075, 10), YELLOW);
  b.paint.beam([foot[0], 2.35, foot[2]], [x - 0.86, top - 0.02, (foot[2] + z) / 2 + 0.24], 0.055, YELLOW);
  b.steel.add(place(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 16), x + 0.02, top, z, Math.PI / 2), DARK);
  b.steel.box(0.2, 0.26, 0.2, foot[0], DECK + 1.1, foot[2] + 0.12, STEEL);
  colliders.push(boxCollider(foot[0], DECK + 1.2, foot[2], 0.4, 2.4, 0.5));
  /* ---- the boarding steps, up to a plate that crosses the rail to the hatch ---- */
  const hatch = x + 0.08;
  for (let i = 0; i < 3; i++) {
    const h = 0.36 * (i + 1);
    b.timber.box(0.8, 0.05, 0.34, hatch, DECK + h, -1.1 - i * 0.3, 0xa07848);
    for (const s of [-1, 1]) b.steel.box(0.05, h, 0.3, hatch + s * 0.38, DECK + h / 2, -1.1 - i * 0.3, YELLOW);
  }
  b.steel.box(0.7, 0.04, 1.52, hatch, DECK + 1.12, z + 1.16, STEEL);
  for (const s of [-1, 1]) {
    const rail = new THREE.CatmullRomCurve3([new THREE.Vector3(hatch + s * 0.4, DECK, -0.92), new THREE.Vector3(hatch + s * 0.4, DECK + 1.15, -0.95), new THREE.Vector3(hatch + s * 0.4, DECK + 2.05, -1.8), new THREE.Vector3(hatch + s * 0.4, DECK + 2.05, -2.7)]);
    b.steel.add(new THREE.TubeGeometry(rail, 20, 0.025, 6), YELLOW);
    b.steel.box(0.04, 0.95, 0.04, hatch + s * 0.4, DECK + 1.58, -2.68, YELLOW);
  }
  colliders.push(boxCollider(hatch, DECK + 1.2, -1.5, 0.9, 2.4, 1.15));
  /* ---- the sign ---- */
  const sign = { x: x + 1.55, z: -1.5, yaw: 0.45 };
  at(b, colliders, { x: sign.x, y: DECK, z: sign.z, yaw: sign.yaw }, (local) => {
    for (const s of [-1, 1]) b.steel.box(0.05, 1.9, 0.05, s * 0.44, 0.95, -0.04, DARK);
    b.paint.box(1.06, 0.76, 0.04, 0, 1.5, 0, YELLOW);
    b.plates.add(0.98, 0.68, [0, 1.5, 0.022], (c, w, h) => {
      c.fillStyle = '#0e2b52';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffcf4a';
      c.font = `800 ${h * 0.22}px ${FONT}`;
      c.fillText('Deep dive', w / 2, h * 0.2);
      c.fillStyle = '#ffffff';
      c.font = `700 ${h * 0.104}px ${BODY}`;
      c.fillText('Small submarine, one seat', w / 2, h * 0.44);
      c.fillText('Built for 2000 m', w / 2, h * 0.6);
      c.fillStyle = '#bcd9f5';
      c.fillText('The hatch is open', w / 2, h * 0.83);
    });
    local.push(boxCollider(0, 0.9, 0, 1.0, 1.8, 0.1));
  });

  /* ---- the submarine: one mesh and its clear dome, hanging from the head of the davit ---- */
  const parts = hullParts();
  const geo = merge(parts);
  parts.forEach((g) => g.dispose());
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12 });
  const hull = new THREE.Mesh(geo.translate(0, -MINI_SUB.head, 0), mat);
  hull.receiveShadow = true;
  const domeGeo = place(new THREE.SphereGeometry(0.57, 24, 12, 0, TAU, 0, Math.PI * 0.56), 0.6, -MINI_SUB.head, 0, 0, 0, -Math.PI / 2);
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xcfeaf6, transparent: true, opacity: 0.26, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.6, depthWrite: false });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.renderOrder = 3;
  const swing = new THREE.Group();
  swing.position.set(x, top, z);
  swing.add(hull, dome);
  object.add(swing);
  return {
    update(t: number, still: boolean, near: boolean) {
      dome.visible = near;
      swing.rotation.x = still ? 0 : Math.sin(t * 0.9) * 0.012;
      swing.rotation.z = still ? 0 : Math.sin(t * 0.63 + 1) * 0.008;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      domeGeo.dispose();
      domeMat.dispose();
    },
  };
}

/* ------------------------------------------------- the sounding winch ------------------------------------------------- */

/** What the winch's screen shows. */
export interface SoundingView {
  phase: 'sailing' | 'ready' | 'listening' | 'setting' | 'dropping' | 'shown' | 'over';
  /** which place the boat is at, counting from 1, and how far it has sailed there from the one before, 0 to 1 */
  place: number;
  sailed: number;
  /** what the echo clock shows, in seconds, or null before the ping; and the ping's age, for the rings it draws */
  watch: number | null;
  echo: number;
  /** cable set on the winch, and how far down the weight is, in metres */
  cable: number;
  weight: number;
  /** the soundings done so far: the chart of the seabed grows from them */
  results: readonly Outcome[];
  /** the sounding on show, once its weight is falling */
  last: Outcome | null;
}

export interface SoundingRig {
  root: THREE.Object3D;
  /** the brass key that sends the ping, and the red button that lets the weight go: tap them */
  ping: THREE.Object3D;
  drop: THREE.Object3D;
  /** 0 at rest, 1 pressed right in */
  setPing(v: number): void;
  setDrop(v: number): void;
  /** the winch wheel: the part to take hold of, its middle, its axis (towards the visitor) and its zero, in world space */
  wheel: THREE.Object3D;
  wheelAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** radians, anticlockwise seen from the front */
  setWheel(angle: number): void;
  /** switch the screen on (null puts the printed card back) */
  draw(view: SoundingView | null): void;
}

const FACE = -0.2;
const SCREEN = { x: 0, y: 1.78, w: 1.44, h: 0.96 };
const ROW = 1.02;
const PING = { x: -0.5, r: 0.1 };
const DROP = { x: 0.5, r: 0.1 };
const WHEEL_R = 0.16;
/** the chart runs to this depth, in metres */
const CHART = 3000;

/** A wheel to turn, about its own middle, facing +z. */
function wheelGeo(r: number, colour: number): THREE.BufferGeometry {
  const parts: Box[] = [tint(new THREE.TorusGeometry(r, 0.021, 10, 32), colour), tint(place(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 14), 0, 0, 0, Math.PI / 2), DARK)];
  for (let i = 0; i < 3; i++) parts.push(tint(place(new THREE.BoxGeometry(0.026, r * 2, 0.018), 0, 0, 0, 0, 0, (i * Math.PI) / 3), colour));
  // a knob on the rim shows how far it has turned
  parts.push(tint(place(new THREE.SphereGeometry(0.036, 12, 10), 0, r, 0.03), 0xf2c21c));
  const g = merge(parts);
  parts.forEach((x) => x.dispose());
  return g;
}

/** The sea, the boat and the chart of the seabed, painted for the screen or for the printed card. */
function paintSounding(c: CanvasRenderingContext2D, w: number, h: number, s: SoundingView | null): void {
  const u = w / 900;
  const top = 176 * u;
  const bottom = h - 26 * u;
  const left = 118 * u;
  const right = w - 24 * u;
  const yOf = (m: number) => top + (Math.min(m, CHART) / CHART) * (bottom - top);
  const xOf = (place: number) => left + ((place - 0.5) / SEABED.rounds) * (right - left);
  c.textBaseline = 'middle';
  c.fillStyle = '#0b1622';
  c.fillRect(0, 0, w, h);
  // the sky, then the sea, darker with depth
  c.fillStyle = '#a9d3ea';
  c.fillRect(left, top - 44 * u, right - left, 44 * u);
  const sea = c.createLinearGradient(0, top, 0, bottom);
  sea.addColorStop(0, '#2f9ccb');
  sea.addColorStop(0.3, '#135583');
  sea.addColorStop(1, '#061a30');
  c.fillStyle = sea;
  c.fillRect(left, top, right - left, bottom - top);
  // the scale
  c.font = `700 ${22 * u}px ${BODY}`;
  c.textAlign = 'right';
  for (let m = 0; m <= CHART; m += 1000) {
    c.fillStyle = '#9fc3dc';
    c.fillText(`${m} m`, left - 10 * u, yOf(m));
    c.fillStyle = 'rgba(170,210,235,.2)';
    if (m) c.fillRect(left, yOf(m) - u, right - left, 2 * u);
  }
  // the seabed as far as it is known: each sounding adds a point
  const known = [...(s?.results ?? [])].map((r, i) => ({ x: xOf(i + 1), y: yOf(r.depth), depth: r.depth }));
  if (s?.last && s.phase === 'dropping') known.push({ x: xOf(s.place), y: yOf(s.last.depth), depth: s.last.depth });
  if (known.length) {
    const half = (right - left) / SEABED.rounds / 2;
    const end = known[known.length - 1];
    c.beginPath();
    c.moveTo(left, bottom);
    c.lineTo(left, known[0].y);
    for (const p of known) c.lineTo(p.x, p.y);
    c.lineTo(end.x + half, end.y);
    c.lineTo(end.x + half, bottom);
    c.closePath();
    const bed = c.createLinearGradient(0, top, 0, bottom);
    bed.addColorStop(0, '#c9ac77');
    bed.addColorStop(1, '#6d5a3c');
    c.fillStyle = bed;
    c.fill();
    c.strokeStyle = '#f0dcb0';
    c.lineWidth = 3 * u;
    c.beginPath();
    c.moveTo(left, known[0].y);
    for (const p of known) c.lineTo(p.x, p.y);
    c.lineTo(end.x + half, end.y);
    c.stroke();
    c.textAlign = 'center';
    c.font = `800 ${24 * u}px ${BODY}`;
    c.fillStyle = '#ffffff';
    known.forEach((p) => c.fillText(`${p.depth} m`, p.x, Math.min(p.y + 24 * u, bottom - 14 * u)));
  }
  // the places still to sound
  c.textAlign = 'center';
  for (let i = known.length + 1; i <= SEABED.rounds; i++) {
    c.fillStyle = 'rgba(200,226,244,.5)';
    c.font = `800 ${44 * u}px ${FONT}`;
    c.fillText('?', xOf(i), yOf(CHART * 0.62));
  }
  // the boat, its ping and its weight
  const k = s ? s.sailed * s.sailed * (3 - 2 * s.sailed) : 1;
  const at = s ? s.place : 1;
  const bx = at > 1 ? xOf(at - 1) + (xOf(at) - xOf(at - 1)) * k : left - 40 * u + (xOf(1) - left + 40 * u) * k;
  if (s && s.phase === 'listening' && s.watch !== null) {
    // the rings go down out of sight, and come back up just before the echo is heard
    const ring = (from: number, strength: number) => {
      c.strokeStyle = `rgba(255,226,120,${strength})`;
      c.lineWidth = 5 * u;
      for (const d of [0, 22, 44]) {
        if (from - d < 8) continue;
        c.beginPath();
        c.arc(bx, top, (from - d) * u, Math.PI * 0.3, Math.PI * 0.7);
        c.stroke();
      }
    };
    const down = s.watch / 0.35;
    const up = (s.echo - s.watch) / 0.3;
    if (down < 1) ring(down * 230, 1 - down);
    if (up < 1) ring(up * 230, 1 - up);
  }
  if (s && (s.phase === 'dropping' || s.phase === 'shown' || s.phase === 'over') && s.last) {
    const y = yOf(s.weight);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 3 * u;
    c.beginPath();
    c.moveTo(bx, top);
    c.lineTo(bx, y - 14 * u);
    // too much cable lies slack on the bottom
    if (s.phase !== 'dropping' && s.last.cable > s.last.depth) c.bezierCurveTo(bx + 34 * u, y - 4 * u, bx + 40 * u, y - 26 * u, bx + 20 * u, y - 8 * u);
    c.stroke();
    c.fillStyle = '#ffc61a';
    c.fillRect(bx - 11 * u, y - 24 * u, 22 * u, 24 * u);
  }
  c.save();
  c.beginPath();
  c.rect(left, 0, right - left, h);
  c.clip();
  c.fillStyle = '#e8862a';
  c.beginPath();
  c.moveTo(bx - 44 * u, top - 12 * u);
  c.lineTo(bx + 50 * u, top - 12 * u);
  c.lineTo(bx + 34 * u, top + 8 * u);
  c.lineTo(bx - 36 * u, top + 8 * u);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffffff';
  c.fillRect(bx - 16 * u, top - 32 * u, 32 * u, 20 * u);
  c.restore();
  // the figures: the echo time and the cable
  const figure = (x: number, width: number, name: string, value: string, colour: string) => {
    c.fillStyle = '#14293d';
    c.beginPath();
    c.roundRect(x, 14 * u, width, 104 * u, 12 * u);
    c.fill();
    c.textAlign = 'left';
    c.fillStyle = '#9fc3dc';
    c.font = `800 ${24 * u}px ${BODY}`;
    c.fillText(name, x + 18 * u, 38 * u);
    c.fillStyle = colour;
    c.font = `800 ${56 * u}px ${FONT}`;
    c.fillText(value, x + 18 * u, 84 * u);
  };
  const half = (w - 60 * u) / 2;
  figure(20 * u, half, 'ECHO TIME, there and back', s?.watch == null ? '0.0 s' : `${s.watch.toFixed(1)} s`, s && s.phase === 'listening' ? '#ffe278' : '#ffffff');
  figure(40 * u + half, half, 'CABLE SET', `${s?.cable ?? 0} m`, '#ffcf4a');
}

function buildSounding(b: Batches, colliders: THREE.BufferGeometry[], object: THREE.Group): { rig: SoundingRig; dispose(): void } {
  const root = new THREE.Group();
  root.position.set(SOUNDING.x, SOUNDING.y, SOUNDING.z);
  root.rotation.y = SOUNDING.yaw;
  object.add(root);
  at(b, colliders, SOUNDING, (local) => {
    // the cabinet and its board
    b.paint.box(1.6, 0.72, 0.5, 0, 0.36, -0.3, NAVY);
    b.steel.box(1.66, 0.04, 0.56, 0, 0.74, -0.3, DARK);
    b.paint.box(1.6, 1.6, 0.08, 0, 1.52, FACE - 0.04, BOARD);
    b.steel.box(1.66, 0.05, 0.14, 0, 2.34, FACE - 0.04, DARK);
    b.paint.box(SCREEN.w + 0.07, SCREEN.h + 0.07, 0.04, SCREEN.x, SCREEN.y, FACE + 0.015, DARK);
    b.paint.box(1.3, 0.02, 0.05, 0, 2.31, FACE + 0.03, 0xf2efe6);
    for (const [x, r] of [[PING.x, PING.r], [DROP.x, DROP.r]] as const) b.steel.add(place(new THREE.CylinderGeometry(r + 0.022, r + 0.032, 0.03, 24), x, ROW, FACE + 0.015, Math.PI / 2), STEEL);
    b.steel.add(place(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 12), 0, ROW, FACE + 0.06, Math.PI / 2), STEEL);
    b.plates.add(0.3, 0.075, [PING.x, ROW + PING.r + 0.075, FACE + 0.002], words(['PING']));
    b.plates.add(0.3, 0.075, [DROP.x, ROW + DROP.r + 0.075, FACE + 0.002], words(['DROP']));
    b.plates.add(0.46, 0.05, [0, ROW - WHEEL_R - 0.078, FACE + 0.002], words(['clockwise for more cable'], '#bcd9f5', 700));
    b.plates.add(1.4, 0.26, [0, 0.4, -0.048], nameBoard('Sounding winch', 'Time the echo, then lower the weight to the seabed'));
    // the card that is on show while the screen is off
    b.plates.add(SCREEN.w, SCREEN.h, [SCREEN.x, SCREEN.y, FACE + 0.036], (c, w, h) => paintSounding(c, w, h, null), { px: 560 });
    // the winch itself, behind the board's edge: a drum of cable, and a small jib over the water
    b.paint.box(0.5, 0.7, 0.56, 1.12, 0.35, -0.42, NAVY);
    for (const z of [-0.62, -0.24]) b.paint.box(0.42, 0.46, 0.04, 1.12, 0.92, z, YELLOW);
    b.steel.add(place(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 20), 1.12, 1.0, -0.43, Math.PI / 2), 0x3a4048);
    for (const z of [-0.58, -0.28]) b.steel.add(place(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 22), 1.12, 1.0, z, Math.PI / 2), 0x59616b);
    b.steel.cyl(0.045, 0.055, 1.75, 1.12, 0.7, -0.74, YELLOW, 10);
    b.steel.beam([1.12, 2.4, -0.6], [1.12, 2.5, -1.75], 0.065, YELLOW);
    b.steel.beam([1.12, 1.75, -0.76], [1.12, 2.45, -1.35], 0.04, YELLOW);
    b.steel.add(place(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 16), 1.12, 2.58, -1.75, 0, 0, Math.PI / 2), DARK);
    b.steel.beam([1.12, 1.14, -0.43], [1.12, 2.5, -0.7], 0.012, 0x30363d);
    b.steel.beam([1.12, 2.5, -0.7], [1.12, 2.65, -1.75], 0.012, 0x30363d);
    b.steel.beam([1.12, 2.58, -1.83], [1.12, SEA - DECK + 0.5, -1.83], 0.012, 0x30363d);
    b.paint.cyl(0.07, 0.1, 0.32, 1.12, SEA - DECK + 0.2, -1.83, 0xf2c21c, 14);
    local.push(boxCollider(0.22, 1.2, -0.36, 2.3, 2.4, 0.62));
  });
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.4 });
  const cap = (r: number, colour: number, light: number) => merge([tint(place(new THREE.CylinderGeometry(r - 0.012, r, 0.07, 28), 0, 0, 0.035, Math.PI / 2), colour), tint(place(new THREE.CylinderGeometry(r - 0.045, r - 0.04, 0.02, 20), 0, 0, 0.076, Math.PI / 2), light)]);
  const ping = new THREE.Mesh(cap(PING.r, 0xd9a93a, 0xf1cf6a), mat);
  const drop = new THREE.Mesh(cap(DROP.r, 0xc0392b, 0xe2604f), mat);
  ping.position.set(PING.x, ROW, FACE + 0.03);
  drop.position.set(DROP.x, ROW, FACE + 0.03);
  const wheel = new THREE.Mesh(wheelGeo(WHEEL_R, 0x2f7fe0), mat);
  wheel.position.set(0, ROW, FACE + 0.12);
  // while nobody plays, the three are drawn as one mesh
  const rest = new THREE.Mesh(merge([ping, drop, wheel].map((m) => m.geometry.clone().translate(m.position.x, m.position.y, m.position.z))), mat);
  root.add(ping, drop, wheel, rest);
  const setLive = (on: boolean) => {
    ping.visible = drop.visible = wheel.visible = on;
    rest.visible = !on;
  };
  setLive(false);
  // the live screen stands in front of the printed card while the game runs
  let live: { canvas: HTMLCanvasElement; c: CanvasRenderingContext2D; map: THREE.CanvasTexture; mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; last: string } | null = null;
  const off = () => {
    if (!live) return;
    setLive(false);
    live.mesh.removeFromParent();
    live.mesh.geometry.dispose();
    live.mesh.material.dispose();
    live.map.dispose();
    live = null;
  };
  const rig: SoundingRig = {
    root,
    ping,
    drop,
    wheel,
    setPing: (k) => void (ping.position.z = FACE + 0.03 - 0.03 * k),
    setDrop: (k) => void (drop.position.z = FACE + 0.03 - 0.03 * k),
    wheelAxis(centre, axis, zero) {
      root.updateWorldMatrix(true, true);
      wheel.getWorldPosition(centre);
      axis.set(0, 0, 1).transformDirection(root.matrixWorld);
      zero.set(0, 1, 0).transformDirection(root.matrixWorld);
    },
    setWheel: (a) => void (wheel.rotation.z = a),
    draw(view) {
      if (!view) return off();
      if (!live) {
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 720;
        const map = new THREE.CanvasTexture(canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 8;
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
        mesh.position.set(SCREEN.x, SCREEN.y, FACE + 0.046);
        root.add(mesh);
        live = { canvas, c: canvas.getContext('2d')!, map, mesh, last: '' };
        setLive(true);
      }
      // painted again only when something on it has changed
      const key = `${view.phase}|${view.place}|${view.sailed.toFixed(3)}|${view.watch?.toFixed(view.phase === 'listening' ? 3 : 1)}|${view.cable}|${view.weight.toFixed(0)}|${view.results.length}`;
      if (key === live.last) return;
      live.last = key;
      paintSounding(live.c, live.canvas.width, live.canvas.height, view);
      live.map.needsUpdate = true;
    },
  };
  return {
    rig,
    dispose() {
      off();
      for (const m of [ping, drop, wheel, rest]) m.geometry.dispose();
      mat.dispose();
    },
  };
}

/* -------------------------------------------------- the ballast tank -------------------------------------------------- */

export interface TankRig {
  root: THREE.Object3D;
  /** the valve wheel that lets water in: the part to take hold of, its middle, axis (towards the visitor) and zero in world space */
  wheel: THREE.Object3D;
  wheelAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  setWheel(angle: number): void;
  /** the pump's handle, and the line it slides along: its top and the direction down, in world space */
  pump: THREE.Object3D;
  pumpLine(origin: THREE.Vector3, down: THREE.Vector3): void;
  /** 0 with the handle right up, 1 pushed right down */
  setPump(k: number): void;
  /** the model: depth of the middle of its hull in metres, and how full its ballast tanks are, 0 to 1 */
  setModel(depth: number, fill: number): void;
  /** where the middle of the hull is, in the space of `root` */
  modelAt(depth: number, out: THREE.Vector3): THREE.Vector3;
  /** the green lines: depth of the middle of the gap, or null to take them out; lit while the model is between them */
  setLines(middle: number | null, inside: boolean): void;
  /** true while the game drives it: its parts then move one by one */
  setLive(on: boolean): void;
}

/** the glass tank, in metres: its width, its depth from front to back, its floor and the water's surface above the deck */
const GLASS = { w: 1.04, d: 0.4, floor: 0.72, top: 0.72 + HOLD.water + 0.08, z: -0.18 };
const SURFACE = GLASS.floor + HOLD.water;
const VALVE = { x: -0.8, y: 1.42, r: 0.17 };
const PUMP = { x: 0.8, top: 1.78, travel: 0.32 };
const WING = -0.12;
/** the windows of the model's two ballast tanks */
const CELL = { x: 0.125, w: 0.13, h: 0.09 };
/** how far the pump's handle moves, in metres */
export const PUMP_TRAVEL = PUMP.travel;

function buildTank(b: Batches, colliders: THREE.BufferGeometry[], object: THREE.Group): { rig: TankRig; update(t: number, still: boolean): void; dispose(): void } {
  const root = new THREE.Group();
  root.position.set(TANK.x, TANK.y, TANK.z);
  root.rotation.y = TANK.yaw;
  object.add(root);
  const { w, d, floor, top, z } = GLASS;
  at(b, colliders, TANK, (local) => {
    b.paint.box(2.12, floor - 0.06, 0.56, 0, (floor - 0.06) / 2, z, NAVY);
    b.steel.box(2.18, 0.06, 0.6, 0, floor - 0.03, z, DARK);
    // the frame of the glass, and a pale board behind it with the depths on it
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.steel.box(0.035, top - floor, 0.035, (sx * w) / 2, (top + floor) / 2, z + (sz * d) / 2, STEEL);
    for (const sz of [-1, 1]) b.steel.box(w + 0.04, 0.035, 0.035, 0, top, z + (sz * d) / 2, STEEL);
    for (const sx of [-1, 1]) b.steel.box(0.035, 0.035, d, (sx * w) / 2, top, z, STEEL);
    b.paint.box(w - 0.1, 0.02, 0.05, 0, top - 0.03, z + d / 2 - 0.05, 0xf2efe6);
    b.paint.box(w, HOLD.water + 0.08, 0.02, 0, (top + floor) / 2, z - d / 2 - 0.01, WHITE);
    b.plates.add(w - 0.02, HOLD.water, [0, floor + HOLD.water / 2, z - d / 2 + 0.002], (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, '#d9f1fb');
      g.addColorStop(1, '#8cc4e2');
      c.fillStyle = g;
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#17405f';
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.font = `800 ${0.052 * (cw / (w - 0.02))}px ${BODY}`;
      for (let i = 0; i <= 15; i++) {
        const y = Math.min(ch - 2, Math.max(2, (i / 15) * ch));
        const long = i % 5 === 0;
        c.fillRect(0, y - 1.5, cw * (long ? 0.08 : 0.04), 3);
        if (long && i && i < 15) c.fillText(`${(i / 10).toFixed(1)} m`, cw * 0.1, y);
      }
    });
    // a board each side for the hands: the valve on the left, the pump on the right
    for (const sx of [-1, 1]) {
      b.paint.box(0.5, 1.36, 0.08, sx * 0.8, floor + 0.68, WING - 0.04, BOARD);
      b.steel.box(0.52, 0.04, 0.12, sx * 0.8, floor + 1.38, WING - 0.04, DARK);
      // the hoses to the model go in over the top of the glass
      b.steel.beam([sx * 0.8, floor + 1.4, WING - 0.05], [sx * 0.8, top + 0.05, z], 0.022, DARK);
      b.steel.beam([sx * 0.8, top + 0.05, z], [sx * 0.42, top + 0.05, z], 0.022, DARK);
    }
    b.steel.add(place(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 12), VALVE.x, VALVE.y, WING + 0.05, Math.PI / 2), STEEL);
    b.plates.add(0.42, 0.12, [VALVE.x, VALVE.y + VALVE.r + 0.13, WING + 0.002], words(['VALVE', 'turn: water in'], '#ffffff', 700));
    b.steel.cyl(0.06, 0.06, 0.42, PUMP.x, PUMP.top - PUMP.travel - 0.48, WING + 0.07, STEEL, 16);
    b.steel.cyl(0.072, 0.072, 0.04, PUMP.x, PUMP.top - PUMP.travel - 0.08, WING + 0.07, DARK, 16);
    b.steel.box(0.16, 0.05, 0.14, PUMP.x, PUMP.top - PUMP.travel - 0.5, WING + 0.06, DARK);
    b.plates.add(0.42, 0.12, [PUMP.x, floor + 0.09, WING + 0.002], words(['PUMP', 'push: water out'], '#ffffff', 700));
    b.plates.add(1.5, 0.26, [0, 0.36, z + 0.282], nameBoard('Ballast tank', 'Hold the model submarine between the green lines'));
    local.push(boxCollider(0, 1.3, z, 2.2, 2.6, 0.62));
  });

  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25 });
  /* ---- the glass and the water in it: one see-through mesh ---- */
  const alpha = (g: THREE.BufferGeometry, colour: number, a: number): THREE.BufferGeometry => {
    const c = new THREE.Color(colour);
    const n = g.attributes.position.count;
    const list = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) list.set([c.r, c.g, c.b, a], i * 4);
    g.setAttribute('color', new THREE.BufferAttribute(list, 4));
    return g;
  };
  const glassGeo = merge([
    alpha(place(new THREE.BoxGeometry(w - 0.02, HOLD.water, d - 0.02), 0, floor + HOLD.water / 2, z), 0x2f93c8, 0.13),
    alpha(place(new THREE.PlaneGeometry(w - 0.03, d - 0.03), 0, SURFACE + 0.002, z, -Math.PI / 2), 0xe6f8ff, 0.5),
    alpha(place(new THREE.PlaneGeometry(w, 0.08), 0, SURFACE + 0.04, z + d / 2, 0), 0xe6f8ff, 0.14),
  ]);
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.12, metalness: 0, envMapIntensity: 0.3, depthWrite: false });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 3;
  root.add(glass);

  /* ---- the model: 0.50 m long and 0.17 m high, with two windows to its ballast tanks ---- */
  const r = HOLD.hull;
  const front = r * 0.94;
  const modelGeo = merge([
    tint(place(new THREE.CapsuleGeometry(r, 0.327, 10, 24), 0, 0, 0, 0, 0, Math.PI / 2), ORANGE),
    tint(place(new THREE.CylinderGeometry(r + 0.002, r + 0.002, 0.03, 24, 1, true), 0, 0, 0, 0, 0, Math.PI / 2), WHITE),
    tint(place(new THREE.CylinderGeometry(0.036, 0.044, 0.05, 16), 0.02, r + 0.012, 0), ORANGE),
    tint(place(new THREE.CylinderGeometry(0.03, 0.036, 0.01, 16), 0.02, r + 0.041, 0), PALE),
    ...[-1, 1].map((s) => tint(place(new THREE.BoxGeometry(CELL.w + 0.018, CELL.h + 0.018, 0.02), s * CELL.x, 0, front - 0.012), DARK)),
    ...[-1, 1].map((s) => tint(place(new THREE.BoxGeometry(CELL.w, CELL.h, 0.02), s * CELL.x, 0, front - 0.009), 0xe9f1f5)),
    ...[0, 1, 2, 3].map((i) => tint(place(new THREE.BoxGeometry(0.06, 0.07, 0.008).translate(0, 0.06, 0), -0.235, 0, 0, (i * Math.PI) / 2), 0xd97a22)),
    tint(place(new THREE.SphereGeometry(0.05, 16, 8, 0, TAU, 0, Math.PI / 2), 0.222, 0, 0, 0, 0, -Math.PI / 2), 0x9fd4ee),
  ]);
  const model = new THREE.Mesh(modelGeo, solid);
  const fillMat = new THREE.MeshStandardMaterial({ color: 0x2f8fe0, roughness: 0.35, emissive: 0x0b3a6a, emissiveIntensity: 0.5 });
  const fillGeo = merge([-1, 1].map((s) => place(new THREE.BoxGeometry(CELL.w - 0.006, 1, 0.02), s * CELL.x, 0.5, 0)));
  const fill = new THREE.Mesh(fillGeo, fillMat);
  fill.position.set(0, -CELL.h / 2, front - 0.005);
  fill.visible = false;
  model.add(fill);
  root.add(model);

  /* ---- the wheel and the pump's handle; while nobody plays, the two are drawn as one mesh ---- */
  const wGeo = wheelGeo(VALVE.r, 0xc0392b);
  const pGeo = merge([
    tint(place(new THREE.CylinderGeometry(0.014, 0.014, PUMP.travel + 0.06, 10), 0, -(PUMP.travel + 0.06) / 2, 0), PALE),
    tint(place(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 14), 0, 0, 0, 0, 0, Math.PI / 2), 0x2f7fe0),
  ]);
  const wheel = new THREE.Mesh(wGeo, solid);
  wheel.position.set(VALVE.x, VALVE.y, WING + 0.1);
  const pump = new THREE.Mesh(pGeo, solid);
  pump.position.set(PUMP.x, PUMP.top, WING + 0.07);
  const restGeo = merge([wGeo.clone().translate(VALVE.x, VALVE.y, WING + 0.1), pGeo.clone().translate(PUMP.x, PUMP.top, WING + 0.07)]);
  const rest = new THREE.Mesh(restGeo, solid);
  root.add(wheel, pump, rest);

  /* ---- the two green lines: hoops round the inside of the tank, and a tint on the board between them ---- */
  const lineMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const bars: Box[] = [];
  for (const s of [-1, 1]) {
    bars.push(tint(new THREE.BoxGeometry(w - 0.05, 0.014, 0.014).translate(0, s * HOLD.half, d / 2 - 0.03), 0xffffff));
    bars.push(tint(new THREE.BoxGeometry(w - 0.05, 0.014, 0.014).translate(0, s * HOLD.half, -d / 2 + 0.03), 0xffffff));
    for (const e of [-1, 1]) bars.push(tint(new THREE.BoxGeometry(0.014, 0.014, d - 0.06).translate(e * (w / 2 - 0.032), s * HOLD.half, 0), 0xffffff));
  }
  const lineGeo = merge(bars);
  const lines = new THREE.Mesh(lineGeo, lineMat);
  lines.visible = false;
  root.add(lines);

  let live = false;
  const setLive = (on: boolean) => {
    live = on;
    wheel.visible = pump.visible = on;
    rest.visible = !on;
    if (!on) {
      lines.visible = fill.visible = false;
      model.rotation.set(0, 0, 0);
    }
  };
  setLive(false);
  const modelAt = (depth: number, out: THREE.Vector3) => out.set(0, SURFACE - depth, z + 0.01);
  modelAt(0.62, model.position);
  const rig: TankRig = {
    root,
    wheel,
    wheelAxis(centre, axis, zero) {
      root.updateWorldMatrix(true, true);
      wheel.getWorldPosition(centre);
      axis.set(0, 0, 1).transformDirection(root.matrixWorld);
      zero.set(0, 1, 0).transformDirection(root.matrixWorld);
    },
    setWheel: (a) => void (wheel.rotation.z = a),
    pump,
    pumpLine(origin, down) {
      root.updateWorldMatrix(true, false);
      origin.set(PUMP.x, PUMP.top, WING + 0.07).applyMatrix4(root.matrixWorld);
      down.set(0, -1, 0).transformDirection(root.matrixWorld);
    },
    setPump: (k) => void (pump.position.y = PUMP.top - PUMP.travel * k),
    setModel(depth, f) {
      modelAt(depth, model.position);
      fill.visible = live && f > 0.004;
      fill.scale.y = Math.max(0.001, f * (CELL.h - 0.006));
    },
    modelAt,
    setLines(middle, inside) {
      lines.visible = middle !== null;
      if (middle === null) return;
      lines.position.set(0, SURFACE - middle, z);
      lineMat.color.setHex(inside ? 0x21d07a : 0x0f8f55);
    },
    setLive,
  };
  return {
    rig,
    update(t, still) {
      // while nobody plays, the model hangs in the water and drifts a little
      if (!live) modelAt(0.62 + (still ? 0 : Math.sin(t * 0.7) * 0.03), model.position);
    },
    dispose() {
      for (const g of [glassGeo, modelGeo, fillGeo, wGeo, pGeo, restGeo, lineGeo]) g.dispose();
      for (const m of [solid, glassMat, fillMat, lineMat]) m.dispose();
    },
  };
}

/* -------------------------------------------------------- all three -------------------------------------------------------- */

export interface DockExtras {
  /** the parts that move: hidden with the rest of the dock's detail */
  object: THREE.Group;
  /** by mini-game id */
  rigs: Record<string, unknown>;
  interactables: Interactable[];
  minigames: { id: string; position: THREE.Vector3 }[];
  attach(host: Host): void;
  update(t: number, view: ViewInfo): void;
  dispose(): void;
}

export function buildMiniSub(h: HallCtx, b: Batches, colliders: THREE.BufferGeometry[]): DockExtras {
  const object = new THREE.Group();
  object.name = 'ocean-mini-sub';
  const groups = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  object.add(...groups);
  const sub = buildSubmersible(b, colliders, groups[0]);
  const sounding = buildSounding(b, colliders, groups[1]);
  const tank = buildTank(b, colliders, groups[2]);
  const spots = [MINI_SUB, SOUNDING, TANK];
  // the challenge posts stand on the pier's deck
  b.paint.xf = new THREE.Matrix4().makeTranslation(0, DECK, 0);
  const posts: THREE.BufferGeometry[] = [];
  for (const c of CHALLENGES) hallChallengePost(b.paint, posts, c);
  b.paint.xf = null;
  for (const g of posts) colliders.push(g.translate(0, DECK, 0));

  let host: Host | null = null;
  return {
    object,
    rigs: { [CHALLENGES[0].id]: sounding.rig, [CHALLENGES[1].id]: tank.rig },
    interactables: [
      {
        id: 'ocean-mini-sub',
        kind: 'use',
        position: new THREE.Vector3(MINI_SUB.x + 0.08, DECK, -0.75),
        radius: 1.7,
        prompt: 'Take the small submarine down',
        onInteract() {
          if (!host) return;
          // the student is found on the pier again when the dive is over, looking the way Dr Kavitha will come
          host.player.teleport(MINI_SUB.x + 0.08, 0.35, Math.PI / 2, DECK);
          host.sound('open');
          host.open('deep-dive');
        },
      },
    ],
    minigames: CHALLENGES.map((c) => ({ id: c.id, position: new THREE.Vector3(c.x, DECK, c.z) })),
    attach(next) {
      host = next;
    },
    update(t, view) {
      const still = h.ctx.reducedMotion;
      groups.forEach((g, i) => {
        const dx = spots[i].x - view.player.x;
        const dz = spots[i].z - view.player.z;
        g.visible = dx * dx + dz * dz < FAR[i] ** 2;
      });
      if (groups[0].visible) sub.update(t, still, Math.hypot(MINI_SUB.x - view.player.x, MINI_SUB.z - view.player.z) < DOME_FAR);
      if (groups[2].visible) tank.update(t, still);
    },
    dispose() {
      sub.dispose();
      sounding.dispose();
      tank.dispose();
    },
  };
}
