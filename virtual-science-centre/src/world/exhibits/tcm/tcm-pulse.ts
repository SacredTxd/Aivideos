// The pulse table. A large model of a right arm lies palm up with its wrist on a pulse pillow. A window in the skin
// of the forearm shows the radial artery, where each beat runs through as a bulge. The student handles a model of a
// physician's hand with three fingers held out. To the left a small wooden runner stands at the foot of a flight of
// stairs; to the right are a stopwatch and a brass dial. The screen behind draws what the fingertips feel, and the
// painted board above it says what Chinese medicine reads from a pulse.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import { TAU, clamp } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { PULSE } from '../../../stations/data/tcm/tcm-pulse';
import { beatShape, type Body } from '../../../stations/sims/tcm/tcm-pulse.model';
import { BODY, FONT } from '../../campus/base/signs';
import { grip } from '../../fair/pieces';
import type { ExhibitKit } from '../../hall';
import { WINDOW, armTop, buildArm, buildHand } from '../../tcm/limb';
import { ZH } from '../../tcm/signs';

type V3 = [number, number, number];

/** the top of the table */
const T = 0.84;
/** the model is twice life size */
const S = 2;
/** where the middle of the wrist crease is */
const WRIST = { x: 0.08, y: T + 0.112, z: -0.4 } as const;
const STAIRS = { x: -0.95, z: -0.5, step: 0.052, rise: 0.036, n: 6, w: 0.2 } as const;
const CLOCK = { x: 0.665, y: T + 0.165, z: -0.52, r: 0.115, tilt: -0.3 } as const;
const DIAL = { x: 0.885, y: T + 0.085, z: -0.4, r: 0.075, tilt: 0.62 } as const;
const SCREEN = { x: 0, y: T + 0.24, z: -0.69, w: 1.06, h: 0.36, tilt: -0.24 } as const;
/** the small window over the dial */
const SMALL = { w: 0.2, h: 0.075 } as const;
const BOARD = { y: 1.72, w: 1.94, h: 0.62, z: -0.79 } as const;
const PX = { w: 1060, h: 460, main: 360, small: 100 } as const;

const LACQUER = 0x6e2a1f;
const DARK = 0x47251a;
const TIMBER = 0x7a4327;
const BRASS = 0xd8ab4e;
const RED = 0xb3322e;
const INK = '#14213a';

/** what the screen shows */
export interface PulseView {
  mode: 'feel' | 'why';
  /** the last few seconds of what the fingertips feel, oldest first, 0 to about 1.5 */
  trace: number[];
  heading: string;
  rates: Record<Body, number | null>;
  /** the number on the dial, or null while there is nothing to set */
  dial: number | null;
  /** the reason that was pressed last, and whether it is right */
  picked: { index: number; right: boolean } | null;
}

export interface PulseRig {
  root: THREE.Object3D;
  grips: { hand: THREE.Object3D; clock: THREE.Object3D; dial: THREE.Object3D; runner: THREE.Object3D; reasons: THREE.Object3D[] };
  /** before the fingers lie down: `reach` shows the resting hand and the wrist to an upright phone, `short` lifts both clear of the panel on a phone held sideways */
  views: Record<'reach' | 'short' | 'feel' | 'set' | 'climb' | 'why', { position: V3; target: V3; fov: number }>;
  /** the place on the wrist under a point seen from above, in cm on a life-size wrist */
  toWrist(x: number, z: number): { along: number; across: number };
  /** a place on the wrist, on the skin; beside the wrist it is at the height of the table */
  onWrist(along: number, across: number, out: THREE.Vector3): THREE.Vector3;
  /** where the hand lies while nobody uses it */
  rest: { at: THREE.Vector3; turn: number };
  /** The hand: the pad of its middle finger, how far it is turned about the upright, and how far it leans. */
  setHand(at: THREE.Vector3, turn: number, lean: number): void;
  /** A beat in the artery: how far along its line the bulge is (0 at the cut end, 1 at the wrist) and how big. */
  setBeat(head: number, size: number): void;
  /** the stopwatch: the hand as a part of its 30 s round, and the button pressed down by 0 to 1 */
  setClock(part: number, pressed: number): void;
  setDial(angle: number): void;
  dialAxis: { centre: THREE.Vector3; axis: THREE.Vector3; zero: THREE.Vector3 };
  /** the runner: how far up (0 to 1), and a hop */
  setRunner(up: number, hop: number): void;
  /** how far up the stairs a point is, from 0 to 1, by its place along them */
  upStairs(x: number): number;
  runnerAt(up: number, out: THREE.Vector3): THREE.Vector3;
  draw(view: PulseView): void;
  /** move the blood cells in the artery along by a distance (as a part of its line) */
  flow(by: number): void;
  tags: Record<'clock' | 'dial' | 'screen' | 'window', THREE.Object3D>;
  setLive(on: boolean): void;
}

const piece = (g: THREE.BufferGeometry, colour: number): THREE.BufferGeometry => {
  const f = g.index ? g.toNonIndexed() : g;
  f.deleteAttribute('uv');
  return tint(f, colour);
};

/** The runner: a jointed wooden doll in mid-stride, facing +x, with its foot at the origin. */
function runner(): THREE.BufferGeometry[] {
  const wood = 0xd9a86a;
  const joint = 0xb98048;
  const limb = (a: V3, b: V3, r0: number, r1: number) => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const g = new THREE.CylinderGeometry(r1, r0, d.length(), 7);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    return piece(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), wood);
  };
  const ball = (p: V3, r: number, c = joint) => piece(new THREE.SphereGeometry(r, 8, 6).translate(...p), c);
  const [hip, chest]: V3[] = [[0, 0.098, 0], [0.014, 0.152, 0]];
  return [
    piece(place(roundedBox(0.03, 0.05, 0.044, 0.012, 2), 0.011, 0.142, 0, 0, 0, -0.24), wood),
    piece(place(roundedBox(0.026, 0.024, 0.036, 0.01, 2), 0, 0.104, 0), wood),
    limb(hip, chest, 0.009, 0.009),
    ball([0.027, 0.195, 0], 0.0175, wood),
    limb([0.018, 0.165, 0], [0.024, 0.182, 0], 0.006, 0.006),
    // the leg on the step, and the one that swings forward
    limb([0.0, 0.1, 0.012], [0.012, 0.054, 0.012], 0.0095, 0.0075),
    limb([0.012, 0.054, 0.012], [0, 0.008, 0.012], 0.0075, 0.0055),
    piece(new THREE.BoxGeometry(0.026, 0.009, 0.013).translate(0.006, 0.0045, 0.012), wood),
    limb([0.0, 0.1, -0.012], [0.044, 0.086, -0.012], 0.0095, 0.0075),
    limb([0.044, 0.086, -0.012], [0.036, 0.043, -0.012], 0.0075, 0.0055),
    piece(place(new THREE.BoxGeometry(0.026, 0.009, 0.013), 0.044, 0.041, -0.012, 0, 0, 0.12), wood),
    ball([0.012, 0.054, 0.012], 0.0088),
    ball([0.044, 0.086, -0.012], 0.0088),
    // the arms, bent at the elbow
    limb([0.016, 0.158, 0.026], [-0.016, 0.13, 0.031], 0.0068, 0.006),
    limb([-0.016, 0.13, 0.031], [0.008, 0.11, 0.032], 0.006, 0.005),
    limb([0.016, 0.158, -0.026], [0.036, 0.126, -0.03], 0.0068, 0.006),
    limb([0.036, 0.126, -0.03], [0.062, 0.144, -0.028], 0.006, 0.005),
    ball([-0.016, 0.13, 0.031], 0.0068),
    ball([0.036, 0.126, -0.03], 0.0068),
    ball([0.062, 0.144, -0.028], 0.0068, wood),
  ];
}

export function build(kit: ExhibitKit): Exhibit<PulseRig> {
  const object = new THREE.Group();

  /* ================================================================ what never moves */
  kit.timber.add(place(roundedBox(2.04, 0.05, 0.76, 0.016, 1), 0, T - 0.025, -0.42), TIMBER, 'turn');
  kit.timber.box(1.9, 0.1, 0.03, 0, T - 0.1, -0.09, LACQUER, 0, 'turn');
  for (const s of [-1, 1]) {
    kit.timber.box(0.03, 0.1, 0.6, s * 0.95, T - 0.1, -0.42, LACQUER);
    for (const z of [-0.1, -0.74]) kit.timber.box(0.07, T - 0.05, 0.07, s * 0.94, (T - 0.05) / 2, z, LACQUER);
    // gilded corners under the top
    kit.timber.add(place(roundedBox(0.16, 0.05, 0.012, 0.004, 1), s * 0.82, T - 0.13, -0.074), BRASS);
  }
  kit.timber.box(1.84, 0.04, 0.05, 0, 0.16, -0.74, DARK, 0, 'turn');
  kit.colliders.push(boxCollider(0, 1, -0.45, 2.06, 2, 0.8));

  // the painted board on its two posts
  for (const s of [-1, 1]) kit.timber.box(0.05, 2.09, 0.05, s * (BOARD.w / 2 + 0.025), 1.045, BOARD.z - 0.01, LACQUER);
  kit.timber.box(BOARD.w + 0.16, 0.045, 0.09, 0, 2.09, BOARD.z - 0.01, DARK, 0, 'turn');
  kit.timber.box(BOARD.w, 0.035, 0.05, 0, BOARD.y - BOARD.h / 2 - 0.0175, BOARD.z - 0.01, LACQUER, 0, 'turn');
  kit.paint.box(BOARD.w, BOARD.h, 0.02, 0, BOARD.y, BOARD.z - 0.012, 0xefe4cb);
  kit.plates.add(BOARD.w, BOARD.h, [0, BOARD.y, BOARD.z], drawBoard, { px: 400 });

  // the pulse pillow, tied at both ends, and the cradle under the forearm
  kit.paint.add(place(roundedBox(0.28, 0.082, 0.27, 0.036, 3), WRIST.x + 0.02, T + 0.039, WRIST.z), RED);
  for (const s of [-1, 1]) kit.paint.add(place(new THREE.TorusGeometry(0.055, 0.006, 5, 18), WRIST.x + 0.02 + s * 0.115, T + 0.04, WRIST.z, 0, Math.PI / 2, 0, [1, 0.78, 1]), BRASS);
  kit.timber.add(place(roundedBox(0.1, 0.05, 0.2, 0.012, 1), WRIST.x - 0.4, T + 0.024, WRIST.z), DARK);

  /* ---- the arm: one skin with its own colours, in the painted batch ---- */
  const arm = buildArm(true);
  const skin = arm.geometry.toNonIndexed();
  arm.geometry.dispose();
  const own = skin.attributes.color as THREE.BufferAttribute;
  place(skin, WRIST.x, WRIST.y, WRIST.z, 0, 0, 0, S);
  let n = 0;
  kit.paint.add(skin, 0xffffff, 'box', (_p, c) => c.fromBufferAttribute(own, n++));
  skin.dispose();
  // the cut end of the forearm is closed with a turned wooden cap
  const cap = WRIST.x - 0.25 * S;
  kit.timber.add(place(new THREE.CylinderGeometry(1, 1, 0.05, 26), cap - 0.012, WRIST.y + 0.008, WRIST.z, 0, 0, Math.PI / 2, [0.076, 1, 0.104]), DARK);
  kit.steel.add(place(new THREE.TorusGeometry(1, 0.05, 6, 28), cap + 0.014, WRIST.y + 0.008, WRIST.z, 0, Math.PI / 2, 0, [0.103, 0.075, 0.1]), BRASS);

  /* ---- the stairs ---- */
  const A = STAIRS;
  for (let i = 0; i < A.n; i++) kit.timber.box(A.step + (i === A.n - 1 ? 0.05 : 0), A.rise * (i + 1), A.w, A.x + 0.07 + A.step * (i + 0.5) + (i === A.n - 1 ? 0.025 : 0), T + (A.rise * (i + 1)) / 2, A.z, i % 2 ? 0xc49a68 : 0xb58a58, 0, 'turn');
  for (const s of [-1, 1]) kit.timber.add(place(roundedBox(0.012, 0.012, A.w + 0.02, 0.004, 1), A.x + 0.07 + A.step * A.n + 0.044, T + A.rise * A.n + (s > 0 ? 0.075 : 0.04), A.z), LACQUER);
  for (const s of [-1, 1]) kit.timber.box(0.012, 0.09, 0.012, A.x + 0.07 + A.step * A.n + 0.044, T + A.rise * A.n + 0.04, A.z + s * (A.w / 2 - 0.006), LACQUER);

  /* ---- the stopwatch on its stand ---- */
  const C = CLOCK;
  const watch = new THREE.Matrix4().makeRotationX(C.tilt).setPosition(C.x, C.y, C.z);
  const onWatch = (g: THREE.BufferGeometry, x: number, y: number, z: number): THREE.BufferGeometry => g.translate(x, y, z).applyMatrix4(watch);
  kit.steel.add(onWatch(new THREE.CylinderGeometry(C.r, C.r, 0.045, 36).rotateX(Math.PI / 2), 0, 0, -0.024), BRASS);
  kit.steel.add(onWatch(new THREE.TorusGeometry(C.r - 0.006, 0.009, 7, 36), 0, 0, 0), BRASS);
  kit.steel.add(onWatch(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 10), 0, C.r + 0.01, -0.022), BRASS);
  kit.timber.add(place(roundedBox(0.2, 0.05, 0.13, 0.014, 1), C.x, T + 0.025, C.z - 0.01), DARK);
  kit.plates.add(2 * C.r - 0.018, 2 * C.r - 0.018, [C.x + 0, C.y + Math.sin(-C.tilt) * 0.002, C.z + 0.002], drawFace, { rx: C.tilt, px: 1200 });

  /* ---- the dial's desk, with a window for its number ---- */
  const desk = new THREE.Matrix4().makeRotationX(-DIAL.tilt).setPosition(DIAL.x, DIAL.y, DIAL.z);
  kit.timber.add(roundedBox(0.25, 0.27, 0.05, 0.012, 1).translate(0, 0.03, -0.03).applyMatrix4(desk), DARK);
  kit.timber.box(0.2, 0.06, 0.12, DIAL.x, T + 0.03, DIAL.z - 0.1, DARK);
  kit.steel.add(new THREE.TorusGeometry(DIAL.r + 0.01, 0.005, 6, 32).translate(0, 0, -0.003).applyMatrix4(desk), BRASS);
  kit.steel.add(roundedBox(SMALL.w + 0.014, SMALL.h + 0.014, 0.01, 0.004, 1).translate(0, 0.122, -0.006).applyMatrix4(desk), BRASS);

  /* ---- the screen's case ---- */
  const face = new THREE.Matrix4().makeRotationX(SCREEN.tilt).setPosition(SCREEN.x, SCREEN.y, SCREEN.z);
  kit.paint.add(roundedBox(SCREEN.w + 0.05, SCREEN.h + 0.05, 0.03, 0.012, 1).translate(0, 0, -0.019).applyMatrix4(face), 0x20262c);
  for (const s of [-1, 1]) kit.steel.box(0.05, 0.07, 0.1, SCREEN.x + s * 0.32, T + 0.035, SCREEN.z + 0.015, 0x59626e);

  /* ================================================================ what moves: one batch, one draw call */
  const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.02 });
  type Mover = 'hand' | 'needle' | 'button' | 'dial' | 'runner';
  const handSkin = buildHand().toNonIndexed().scale(S, S, S);
  const shapes: Record<Mover, THREE.BufferGeometry[]> = {
    hand: [handSkin],
    needle: [
      piece(new THREE.BoxGeometry(0.007, C.r - 0.022, 0.003).translate(0, (C.r - 0.022) / 2 - 0.014, 0.006), 0xc8322a),
      piece(new THREE.CylinderGeometry(0.01, 0.01, 0.006, 14).rotateX(Math.PI / 2).translate(0, 0, 0.007), 0x2b3037),
    ],
    button: [piece(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 16), 0xc8322a), piece(new THREE.CylinderGeometry(0.0075, 0.0075, 0.03, 8).translate(0, -0.02, 0), 0xc9d0d6)],
    dial: [
      piece(new THREE.CylinderGeometry(DIAL.r - 0.006, DIAL.r, 0.03, 40).rotateX(Math.PI / 2).translate(0, 0, 0.014), 0xe0b04c),
      ...Array.from({ length: 24 }, (_, i) => piece(new THREE.BoxGeometry(0.005, 0.01, 0.026).translate(0, DIAL.r - 0.001, 0.013).rotateZ((i / 24) * TAU), 0xb98a3a)),
      piece(new THREE.CylinderGeometry(0.024, 0.028, 0.02, 20).rotateX(Math.PI / 2).translate(0, 0, 0.038), 0xc99536),
      piece(new THREE.SphereGeometry(0.011, 12, 8).translate(0, DIAL.r - 0.024, 0.032), 0x8a2a20),
    ],
    runner: runner(),
  };
  const ids = Object.keys(shapes) as Mover[];
  const geos = ids.map((k) => (shapes[k].length > 1 ? merge(shapes[k]) : shapes[k][0]));
  const movers = new THREE.BatchedMesh(ids.length, geos.reduce((sum, g) => sum + g.attributes.position.count, 0), 0, matte);
  const slot = {} as Record<Mover, number>;
  ids.forEach((k, i) => (slot[k] = movers.addInstance(movers.addGeometry(geos[i]))));
  for (const g of geos) g.dispose();
  for (const k of ids) for (const g of shapes[k]) g.dispose();
  movers.frustumCulled = false;
  movers.perObjectFrustumCulled = false;
  movers.sortObjects = false;
  movers.receiveShadow = true;
  object.add(movers);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);

  /* ---- the artery: a tube that bulges where the beat is ---- */
  const beat = { head: { value: -1 }, size: { value: 0 } };
  const line = new THREE.CatmullRomCurve3(arm.artery.points.map((p) => new THREE.Vector3(WRIST.x + p.x * S, WRIST.y + p.y * S, WRIST.z + p.z * S)));
  const vessel = new THREE.MeshStandardMaterial({ color: 0xd8413a, roughness: 0.35, transparent: true, opacity: 0.72, emissive: 0x5a0a08, emissiveIntensity: 0.5 });
  vessel.onBeforeCompile = (s) => {
    s.uniforms.beatHead = beat.head;
    s.uniforms.beatSize = beat.size;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float beatHead;\nuniform float beatSize;\nvarying float vBeat;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat beatOff = (uv.x - beatHead) / 0.13;\nvBeat = beatSize * exp(-beatOff * beatOff);\ntransformed += objectNormal * vBeat * 0.0052;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBeat;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.9, 0.22, 0.12) * vBeat * 0.6;');
  };
  vessel.customProgramCacheKey = () => 'tcm-pulse-artery';
  const RADIUS = 0.0046;
  const tube = new THREE.Mesh(new THREE.TubeGeometry(line, 48, RADIUS, 9), vessel);
  object.add(tube);

  /* ---- the screen and the dial's window: two plates on one picture ---- */
  const canvas = document.createElement('canvas');
  canvas.width = PX.w;
  canvas.height = PX.h;
  const paint = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const quad = (w: number, h: number, x0: number, y0: number, x1: number, y1: number, at: THREE.Matrix4, dy: number, dz: number): THREE.BufferGeometry => {
    const g = new THREE.PlaneGeometry(w, h).translate(0, dy, dz).applyMatrix4(at);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + (x1 - x0) * uv.getX(i)) / PX.w, 1 - (y1 + (y0 - y1) * uv.getY(i)) / PX.h);
    return g;
  };
  const smallW = Math.round((PX.small * SMALL.w) / SMALL.h);
  const plates = [quad(SCREEN.w, SCREEN.h, 0, 0, PX.w, PX.main, face, 0, 0.0005), quad(SMALL.w, SMALL.h, 0, PX.main, smallW, PX.h, desk, 0.122, 0.001)];
  const glass = new THREE.Mesh(merge(plates), new THREE.MeshBasicMaterial({ map, toneMapped: false, color: 0xe6e6e6 }));
  for (const g of plates) g.dispose();
  object.add(glass);

  const draw = (view: PulseView): void => {
    const c = paint;
    const [w, h] = [PX.w, PX.main];
    c.fillStyle = '#0f2a35';
    c.fillRect(0, 0, w, h);
    c.textBaseline = 'middle';
    if (view.mode === 'why') {
      c.textAlign = 'left';
      c.fillStyle = '#ffd98a';
      c.font = `800 40px ${FONT}`;
      c.fillText(`From ${view.rates.rest} to ${view.rates.stairs} beats a minute. Why?`, 28, 42);
      PULSE.reasons.forEach((r, i) => {
        const y = 82 + i * 90;
        const hit = view.picked?.index === i;
        c.fillStyle = hit ? (view.picked!.right ? '#2f8f5b' : '#a8432f') : '#1d4657';
        c.beginPath();
        c.roundRect(20, y, w - 40, 80, 14);
        c.fill();
        c.fillStyle = '#ffd98a';
        c.font = `800 38px ${FONT}`;
        c.fillText('ABC'[i], 40, y + 42);
        c.fillStyle = '#ffffff';
        c.font = `600 33px ${BODY}`;
        c.fillText(r, 84, y + 42, w - 120);
      });
    } else {
      // left: what the fingertips feel; right: the two rates (the station's title hangs over the top 70 pixels)
      const split = 640;
      c.textAlign = 'left';
      c.fillStyle = '#bfe3ee';
      c.font = `700 32px ${BODY}`;
      c.fillText(view.heading, 26, 90, split - 40);
      c.strokeStyle = 'rgba(190, 227, 238, 0.16)';
      c.lineWidth = 2;
      for (let x = 26; x <= split - 14; x += 75) line2(c, x, 118, x, h - 24);
      for (let y = 118; y <= h - 24; y += 72.6) line2(c, 26, y, split - 14, y);
      c.strokeStyle = '#ff8b6b';
      c.lineWidth = 6;
      c.lineJoin = 'round';
      c.beginPath();
      const N = view.trace.length;
      view.trace.forEach((t, i) => {
        const x = 26 + ((split - 40) * i) / Math.max(1, N - 1);
        const y = h - 44 - clamp(t, 0, 1.5) * 134;
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      });
      c.stroke();
      (['rest', 'stairs'] as Body[]).forEach((b, i) => {
        const y = 72 + i * 143;
        const rate = view.rates[b];
        c.fillStyle = '#1d4657';
        c.beginPath();
        c.roundRect(split + 6, y, w - split - 22, 135, 14);
        c.fill();
        c.fillStyle = '#ffd98a';
        c.font = `700 30px ${BODY}`;
        c.fillText(b === 'rest' ? 'At rest' : 'After the stairs', split + 26, y + 26);
        c.fillStyle = '#ffffff';
        if (rate === null) {
          c.font = `600 30px ${BODY}`;
          c.fillText('Not counted yet', split + 26, y + 80);
          return;
        }
        const s = PULSE.window[b];
        const k = 60 / s;
        c.font = `800 52px ${FONT}`;
        c.fillText(`${rate}`, split + 26, y + 70);
        const wide = c.measureText(`${rate}`).width;
        c.font = `600 28px ${BODY}`;
        c.fillText('beats per minute', split + 40 + wide, y + 74);
        c.fillStyle = '#bfe3ee';
        c.font = `600 27px ${BODY}`;
        c.fillText(`${rate / k} in ${s} s, × ${k}`, split + 26, y + 112);
      });
    }
    c.fillStyle = '#0f2a35';
    c.fillRect(0, PX.main, smallW, PX.small);
    c.textAlign = 'center';
    c.fillStyle = view.dial === null ? '#4f7886' : '#ffd98a';
    c.font = `800 74px ${FONT}`;
    c.fillText(view.dial === null ? '– –' : String(view.dial), smallW / 2, PX.main + 45);
    c.fillStyle = '#bfe3ee';
    c.font = `600 24px ${BODY}`;
    c.fillText('beats per minute', smallW / 2, PX.main + 86);
    map.needsUpdate = true;
  };

  /* ---- grips and tags ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const nodeHand = new THREE.Object3D();
  const nodeRunner = new THREE.Object3D();
  object.add(nodeHand, nodeRunner);
  const hold = (parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const g = grip(unseen, w, h, d, x, y, z);
    parent.add(g);
    return g;
  };
  const tag = (x: number, y: number, z: number): THREE.Object3D => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const reasons = PULSE.reasons.map((_, i) => {
    const g = grip(unseen, SCREEN.w - 0.06, 0.078, 0.01);
    g.position.set(0, SCREEN.h / 2 - (82 + i * 90 + 40) / 1000, 0.004).applyMatrix4(face);
    object.add(g);
    return g;
  });

  /* ---- red blood cells in the window, only while the station is open ---- */
  let cells: THREE.InstancedMesh | null = null;
  const CELLS = 30;
  const from = (0.25 - 0.004 + WINDOW.from) / (0.25 - 0.004);
  const span = 1 - from;
  let drift = 0;
  const placeCells = () => {
    if (!cells) return;
    for (let i = 0; i < CELLS; i++) {
      const u = from + (((i / CELLS) * span + drift) % span);
      line.getPointAt(clamp(u, 0, 1), v);
      const a = i * 2.4;
      v.y += Math.cos(a) * RADIUS * 0.45;
      v.z += Math.sin(a) * RADIUS * 0.45;
      cells.setMatrixAt(i, m.compose(v, q.setFromEuler(e.set(a, a * 1.7, 0)), one));
    }
    cells.instanceMatrix.needsUpdate = true;
  };

  let live = false;
  const rig: PulseRig = {
    root: object,
    grips: {
      hand: hold(nodeHand, 0.2, 0.16, 0.36, 0.01, 0.07, 0.17),
      clock: hold(object, 0.26, 0.3, 0.06, C.x, C.y + 0.01, C.z),
      dial: hold(object, 0.2, 0.17, 0.12, DIAL.x, DIAL.y, DIAL.z + 0.02),
      runner: hold(nodeRunner, 0.12, 0.23, 0.12, 0.01, 0.1, 0),
      reasons,
    },
    views: {
      reach: { position: [-0.06, 1.99, 0.52], target: [-0.06, 1.05, -0.49], fov: 47 },
      short: { position: [0.1, 1.99, 0.52], target: [0.1, 0.91, -0.49], fov: 47 },
      feel: { position: [0.1, 1.99, 0.52], target: [0.1, 1.05, -0.49], fov: 47 },
      set: { position: [0.44, 1.8, 0.56], target: [0.44, 1.06, -0.5], fov: 42 },
      climb: { position: [-0.28, 1.75, 0.62], target: [-0.26, 1.05, -0.5], fov: 42 },
      why: { position: [0, 1.5, 0.36], target: [0, 1.14, -0.68], fov: 34 },
    },
    toWrist: (x, z) => ({ along: (-(x - WRIST.x) / S) * 100, across: ((z - WRIST.z) / S) * 100 }),
    onWrist(along, across, out) {
      const [x, z] = [-along / 100, across / 100];
      const top = armTop(x, z);
      return out.set(WRIST.x + x * S, top === null ? T + 0.004 : WRIST.y + top * S, WRIST.z + z * S);
    },
    rest: { at: new THREE.Vector3(-0.3, T + 0.002, -0.19), turn: -Math.PI / 2 },
    setHand(at, turn, lean) {
      m.compose(at, q.setFromEuler(e.set(lean, turn, 0, 'YXZ')), one);
      movers.setMatrixAt(slot.hand, m);
      nodeHand.position.copy(at);
      nodeHand.quaternion.copy(q);
      e.order = 'XYZ';
    },
    setBeat(head, size) {
      beat.head.value = head;
      beat.size.value = size;
    },
    setClock(part, pressed) {
      movers.setMatrixAt(slot.needle, m.makeRotationZ(-part * TAU).premultiply(watch));
      movers.setMatrixAt(slot.button, m.makeTranslation(0, C.r + 0.035 - pressed * 0.012, -0.022).premultiply(watch));
    },
    setDial(angle) {
      movers.setMatrixAt(slot.dial, m.makeRotationZ(angle).premultiply(desk));
    },
    dialAxis: {
      centre: new THREE.Vector3(DIAL.x, DIAL.y, DIAL.z).add(new THREE.Vector3(0, 0, 0.03).applyEuler(new THREE.Euler(-DIAL.tilt, 0, 0))),
      axis: new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(-DIAL.tilt, 0, 0)),
      zero: new THREE.Vector3(1, 0, 0),
    },
    runnerAt(up, out) {
      const s = clamp(up, 0, 1) * A.n;
      const i = Math.floor(s + 1e-6);
      const part = s - i;
      // between two steps the runner rises first and then moves on
      const y = Math.min(i + (part > 0 ? Math.min(1, part * 1.8) : 0), A.n) * A.rise;
      return out.set(A.x + 0.045 + s * A.step, T + y, A.z);
    },
    upStairs: (x) => clamp((x - A.x - 0.045) / (A.step * A.n), 0, 1),
    setRunner(up, hop) {
      rig.runnerAt(up, v);
      v.y += hop;
      movers.setMatrixAt(slot.runner, m.makeTranslation(v.x, v.y, v.z));
      nodeRunner.position.copy(v);
    },
    draw,
    flow(by) {
      drift = (drift + by) % span;
      placeCells();
    },
    tags: {
      clock: tag(C.x, C.y + C.r + 0.09, C.z),
      dial: tag(DIAL.x, DIAL.y + 0.17, DIAL.z - 0.1),
      screen: tag(SCREEN.x, SCREEN.y + SCREEN.h / 2 + 0.03, SCREEN.z),
      window: tag(WRIST.x + ((WINDOW.from + WINDOW.to) / 2) * S, WRIST.y + 0.1, WRIST.z + 0.04),
    },
    setLive(on) {
      live = on;
      if (on && !cells) {
        cells = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0021, 7, 5).scale(1, 0.45, 1), new THREE.MeshStandardMaterial({ color: 0x7a1010, roughness: 0.5 }), CELLS);
        cells.frustumCulled = false;
        object.add(cells);
        placeCells();
      } else if (!on && cells) {
        cells.removeFromParent();
        cells.geometry.dispose();
        (cells.material as THREE.Material).dispose();
        cells.dispose();
        cells = null;
      }
      if (!on) atRest();
    },
  };

  /** everything as it stands before anybody touches it */
  const atRest = () => {
    rig.setHand(rig.rest.at, rig.rest.turn, 0);
    rig.setClock(0, 0);
    rig.setDial(0);
    rig.setRunner(0, 0);
    draw({ mode: 'feel', trace: Array.from({ length: 160 }, (_, i) => beatShape(((i / 160) * 4 * PULSE.rest) / 60 % 1)), heading: 'What fingertips feel', rates: { rest: null, stairs: null }, dial: null, picked: null });
  };
  atRest();

  return {
    object,
    rig,
    shot: { position: [0.02, 1.92, 1.0], target: [0.02, 1.02, -0.45], fov: 42 },
    update(_dt, t) {
      // the artery beats for those who only walk past, too
      if (live) return;
      const p = ((t * PULSE.rest) / 60) % 1;
      rig.setBeat(p * 3.2, p < 0.4 ? 1 : 0);
    },
    dispose() {
      rig.setLive(false);
      movers.dispose();
      matte.dispose();
      tube.geometry.dispose();
      vessel.dispose();
      glass.geometry.dispose();
      glass.material.dispose();
      map.dispose();
      unseen.dispose();
    },
  };
}

function line2(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): void {
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
}

/** The face of the stopwatch: once round is 30 s. */
function drawFace(c: CanvasRenderingContext2D, w: number, h: number): void {
  const r = w / 2;
  c.translate(r, h / 2);
  c.fillStyle = '#fbf7ea';
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.strokeStyle = INK;
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let s = 0; s < 30; s++) {
    const a = (s / 30) * TAU;
    const big = s % 5 === 0;
    c.lineWidth = r * (big ? 0.045 : 0.02);
    line2(c, Math.sin(a) * r * 0.94, -Math.cos(a) * r * 0.94, Math.sin(a) * r * (big ? 0.8 : 0.86), -Math.cos(a) * r * (big ? 0.8 : 0.86));
    if (big) {
      c.font = `800 ${r * 0.27}px ${FONT}`;
      c.fillText(String(s === 0 ? 30 : s), Math.sin(a) * r * 0.62, -Math.cos(a) * r * 0.62);
    }
  }
  c.font = `700 ${r * 0.15}px ${BODY}`;
  c.fillText('seconds', 0, r * 0.3);
}

/** The painted board: the three places on the left, and the four things a physician reads on the right. */
function drawBoard(c: CanvasRenderingContext2D, w: number, h: number): void {
  const u = h / 100;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f3e9d2');
  g.addColorStop(1, '#e4d3ae');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#a8763a';
  c.lineWidth = u * 0.8;
  c.strokeRect(u * 3, u * 3, w - u * 6, h - u * 6);
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  c.fillStyle = '#4a1f14';
  c.font = `700 ${u * 19}px ${ZH}`;
  c.fillText('切脉', u * 9, u * 18);
  c.fillStyle = '#7d2f22';
  c.font = `800 ${u * 11}px ${FONT}`;
  c.fillText('Feeling the pulse', u * 52, u * 18);

  /* ---- the wrist from above with three places on the artery ---- */
  const ox = u * 9;
  const oy = u * 34;
  c.save();
  c.translate(ox, oy);
  c.fillStyle = '#dba781';
  c.strokeStyle = '#9a5a40';
  c.lineWidth = u * 0.9;
  c.beginPath();
  c.moveTo(0, u * 6);
  c.bezierCurveTo(u * 40, u * 12, u * 62, u * 13, u * 82, u * 12);
  c.bezierCurveTo(u * 98, u * 6, u * 112, u * 6, u * 132, u * 8);
  c.lineTo(u * 132, u * 48);
  c.bezierCurveTo(u * 120, u * 52, u * 110, u * 60, u * 98, u * 54);
  c.bezierCurveTo(u * 90, u * 47, u * 84, u * 46, u * 78, u * 46);
  c.bezierCurveTo(u * 58, u * 46, u * 36, u * 50, 0, u * 55);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = '#c23a2b';
  c.lineWidth = u * 2.2;
  c.beginPath();
  c.moveTo(0, u * 40);
  c.bezierCurveTo(u * 34, u * 39, u * 58, u * 37, u * 82, u * 36);
  c.stroke();
  c.strokeStyle = '#9a5a40';
  c.lineWidth = u * 0.9;
  line2(c, u * 81, u * 14, u * 80, u * 45);
  const spots: [string, string, number][] = [['尺', 'chi', 38], ['关', 'guan', 55], ['寸', 'cun', 72]];
  c.textAlign = 'center';
  for (const [zh, py, x] of spots) {
    c.fillStyle = '#1f6f82';
    c.beginPath();
    c.arc(u * x, u * 37, u * 5.6, 0, TAU);
    c.fill();
    c.fillStyle = '#ffffff';
    c.font = `700 ${u * 7.6}px ${ZH}`;
    c.fillText(zh, u * x, u * 37.2);
    c.fillStyle = '#4a3524';
    c.font = `700 ${u * 7}px ${BODY}`;
    c.fillText(py, u * x, u * 25);
  }
  c.fillStyle = '#4a3524';
  c.font = `600 ${u * 6.2}px ${BODY}`;
  c.textAlign = 'left';
  c.fillText('elbow', u * 3, u * 25);
  c.fillText('hand', u * 106, u * 25);
  c.restore();

  /* ---- what tradition reads ---- */
  const x0 = u * 154;
  c.fillStyle = '#7d2f22';
  c.font = `800 ${u * 8.4}px ${FONT}`;
  c.textAlign = 'left';
  c.fillText('Tradition reads four things', x0, u * 17);
  const rows: [string, [string, string][]][] = [
    ['Speed', [['迟', 'slow'], ['数', 'rapid']]],
    ['Depth', [['浮', 'floating'], ['沉', 'sinking']]],
    ['Strength', [['虚', 'weak'], ['实', 'strong']]],
    ['Rhythm', [['', 'even or uneven']]],
  ];
  rows.forEach(([name, pair], i) => {
    const y = u * (32 + i * 15);
    c.fillStyle = i % 2 ? 'rgba(168, 118, 58, 0.1)' : 'rgba(168, 118, 58, 0.22)';
    c.fillRect(x0 - u * 2, y - u * 7, w - x0 - u * 5, u * 14);
    c.fillStyle = '#4a1f14';
    c.font = `800 ${u * 8}px ${FONT}`;
    c.fillText(name, x0 + u * 1, y);
    pair.forEach(([zh, en], j) => {
      const x = x0 + u * (45 + j * 53);
      c.fillStyle = '#7d2f22';
      c.font = `700 ${u * 9}px ${ZH}`;
      if (zh) c.fillText(zh, x, y);
      c.fillStyle = '#4a3524';
      c.font = `600 ${u * 7.4}px ${BODY}`;
      c.fillText(en, x + (zh ? u * 12 : 0), y);
    });
  });
  c.fillStyle = '#4a3524';
  c.font = `600 ${u * 6}px ${BODY}`;
  c.fillText('These are traditional names, not measurements.', x0, u * 90.5);
}

