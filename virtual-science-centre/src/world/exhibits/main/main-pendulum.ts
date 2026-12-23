// The giant pendulum under the dome. The string hangs from the crown; a clamp on two tall posts holds it lower down,
// and the ball swings from the clamp, so winding the clamp up or down changes the length that swings while the ball
// stays at the height of the student's hands. On the left post are two more balls and the scale for the length, on the
// right one the winch. The results board and the stop-clock hang from the posts above head height, so that people can
// still walk past. Built around its own origin: the ball swings in the x-y plane and the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import { TAU } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { LENGTHS, MASSES, period, SWINGS, type Finding, type Run } from '../../../stations/sims/main/main-pendulum.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface PendulumRig {
  /** the exhibit's own frame */
  root: THREE.Object3D;
  /** an unseen box round the ball on the string: where a press takes hold */
  grip: THREE.Object3D;
  /** the space the ball sweeps through: a press anywhere in it catches the ball */
  zone: THREE.Object3D;
  /** the three balls, in the order of MASSES */
  balls: THREE.Object3D[];
  /** an unseen box round the balls on the rack */
  rack: THREE.Object3D;
  /** the winch's handle, and the middle of its turning circle in the exhibit's frame (it turns about +z) */
  crank: THREE.Object3D;
  crankAt: THREE.Vector3;
  /** the stop-clock */
  clock: THREE.Object3D;
  /** height of the middle of the ball when it hangs still, in metres */
  bobY: number;
  /** true while a simulation drives it; otherwise it swings by itself */
  busy: boolean;
  setLength(metres: number): void;
  /** degrees from the vertical, positive to the visitor's right */
  setAngle(degrees: number): void;
  /** which ball is on the string; the others lie in their cups */
  hang(index: number): void;
  /** hold a ball from the rack at a place in the exhibit's frame, or put it back in its cup */
  carry(index: number, at: THREE.Vector3 | null): void;
  setCrank(angle: number): void;
  /** the hand of the stop-clock and the window under it */
  setClock(seconds: number, swings: number, running: boolean): void;
  setResults(runs: readonly Run[], found: ReadonlySet<Finding>): void;
  tags: { clock: THREE.Object3D; crank: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const BOB_Y = 1.4;
const R = 0.2;
const TOP = 5.78;
const POST = 1.3;
const DARK = 0x262a30;
const STEEL = 0xaab1b7;
const BRASS = 0xc79a45;
const NAVY = 0x24346e;
/** orange, teal and violet: also told apart by the number on each cup */
export const BALLS = [0xe2742f, 0x168a8f, 0x6b46a8];
const CUPS = [-1.8, -2.34, -2.88].map((x) => new THREE.Vector3(x, 1.4, 0));
const CRANK = new THREE.Vector3(POST, 1.9, 0.24);
/** from the middle of the winch to its handle */
const ARM = 0.36;
const CLOCK = { x: 2.6, y: 4.12, z: 0.06, r: 0.95 };
const WINDOW = { w: 1.9, h: 0.62, y: CLOCK.y - CLOCK.r - 0.42 };
const BOARD = { x: -2.98, y: 3.9, w: 2.9, h: 2.6 };
/** pixels on the painted canvas for a metre of board */
const PX = 300;

export function build(kit: ExhibitKit): Exhibit<PendulumRig> {
  const object = new THREE.Group();

  /* ---- what never moves: two posts, a beam, the rack, the winch's case, the frames of the board and the clock ---- */
  for (const s of [-1, 1]) {
    kit.steel.box(0.09, TOP, 0.09, s * POST, TOP / 2, 0, DARK);
    kit.steel.box(0.42, 0.05, 0.42, s * POST, 0.045, 0, DARK);
    kit.steel.cyl(0.07, 0.1, 0.12, s * POST, 0.06, 0, STEEL, 12);
    kit.colliders.push(cylinderCollider(s * POST, 0, 0.14, TOP));
  }
  kit.steel.box(POST * 2 + 0.3, 0.1, 0.1, 0, TOP, 0, DARK);
  kit.steel.cyl(0.05, 0.05, 0.06, 0, TOP - 0.1, 0, BRASS, 12);
  // the string from the crown of the dome down to the beam
  kit.steel.cyl(0.012, 0.012, 13.2 - TOP, 0, TOP, 0, 0xe9e4d6, 6);
  // the ball hangs here: walk round, not through
  kit.colliders.push(boxCollider(0, 0.9, 0, 1.0, 1.8, 0.5));

  // the scale for the length of the string, on the left post
  const low = BOB_Y + LENGTHS[0] - 0.22;
  const high = BOB_Y + LENGTHS[2] + 0.2;
  kit.paint.box(0.3, high - low + 0.03, 0.02, -POST, (low + high) / 2, 0.055, 0xf4f1e8);
  kit.plates.add(
    0.28,
    high - low,
    [-POST, (low + high) / 2, 0.068],
    (c, w, h) => {
      const y = (length: number) => ((high - BOB_Y - length) / (high - low)) * h;
      c.fillStyle = '#f7f4ec';
      c.fillRect(0, 0, w, h);
      c.textBaseline = 'middle';
      c.textAlign = 'right';
      for (let q = 4; q <= 16; q++) {
        const length = q / 4;
        const marked = (LENGTHS as readonly number[]).includes(length);
        if (marked) {
          c.fillStyle = '#ffd9bf';
          c.fillRect(0, y(length) - w * 0.2, w, w * 0.4);
        }
        c.fillStyle = '#14213a';
        c.fillRect(0, y(length) - (marked ? 2.5 : 1), w * (marked ? 0.3 : q % 4 ? 0.14 : 0.22), marked ? 5 : 2);
        if (marked) {
          c.font = `800 ${w * 0.27}px ${BODY}`;
          c.fillText(length.toFixed(2).replace(/0$/, ''), w * 0.97, y(length));
        }
      }
    },
    { px: 300 },
  );

  // the rack on the left post, with a cup and a number for each ball
  kit.timber.box(1.74, 0.06, 0.4, -2.31, 1.16, 0, 0xb98a58);
  kit.steel.box(0.06, 0.3, 0.06, -POST - 0.06, 1.0, 0, DARK);
  kit.steel.beam([-POST, 0.62, 0], [-2.6, 1.13, 0], 0.05, DARK);
  MASSES.forEach((m, i) => {
    kit.steel.add(place(new THREE.TorusGeometry(0.13, 0.02, 6, 20), CUPS[i].x, 1.225, 0, Math.PI / 2), BRASS);
    kit.plates.add(
      0.5,
      0.23,
      [CUPS[i].x, 1.04, 0.206],
      (c, w, h) => {
        c.fillStyle = `#${BALLS[i].toString(16).padStart(6, '0')}`;
        c.beginPath();
        c.roundRect(0, 0, w, h, h * 0.25);
        c.fill();
        c.fillStyle = '#ffffff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = `800 ${h * 0.72}px ${BODY}`;
        c.fillText(`${m} kg`, w / 2, h * 0.54);
      },
      { px: 260 },
    );
    kit.paint.box(0.51, 0.24, 0.02, CUPS[i].x, 1.04, 0.192, BALLS[i]);
  });
  kit.colliders.push(boxCollider(-2.31, 0.75, 0, 1.74, 1.5, 0.4));

  // the winch: a case on the right post, and its cable up to the beam and across
  kit.paint.add(place(roundedBox(0.42, 0.56, 0.28, 0.05, 2), POST, CRANK.y, 0.03), NAVY);
  kit.steel.box(0.012, TOP - CRANK.y - 0.2, 0.012, POST + 0.07, (TOP + CRANK.y + 0.2) / 2, 0.06, STEEL);
  kit.steel.add(place(new THREE.TorusGeometry(0.06, 0.02, 6, 16), POST, TOP + 0.09, 0), BRASS);

  // the stop-clock: its case, its dial (60 s to a turn) and the frame of the window that counts the swings
  kit.steel.box(CLOCK.x - POST, 0.07, 0.07, (CLOCK.x + POST) / 2, CLOCK.y + 0.35, -0.06, DARK);
  kit.steel.box(CLOCK.x - POST, 0.07, 0.07, (CLOCK.x + POST) / 2, CLOCK.y - 0.35, -0.06, DARK);
  kit.steel.add(place(new THREE.CylinderGeometry(CLOCK.r, CLOCK.r, 0.12, 40), CLOCK.x, CLOCK.y, CLOCK.z - 0.06, Math.PI / 2), 0xe2b13c);
  kit.steel.add(place(new THREE.TorusGeometry(CLOCK.r, 0.045, 8, 44), CLOCK.x, CLOCK.y, CLOCK.z), 0xe2b13c);
  const dial = CLOCK.r * 2 - 0.06;
  kit.plates.add(
    dial,
    dial,
    [CLOCK.x, CLOCK.y, CLOCK.z + 0.006],
    (c, w) => {
      const r = w / 2;
      c.fillStyle = '#fbf8f0';
      c.beginPath();
      c.arc(r, r, r - 1, 0, TAU);
      c.fill();
      c.fillStyle = c.strokeStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let s = 0; s < 60; s++) {
        const a = (s / 60) * TAU;
        const five = s % 5 === 0;
        c.lineWidth = five ? r * 0.026 : r * 0.011;
        c.beginPath();
        c.moveTo(r + Math.sin(a) * r * 0.95, r - Math.cos(a) * r * 0.95);
        c.lineTo(r + Math.sin(a) * r * (five ? 0.84 : 0.89), r - Math.cos(a) * r * (five ? 0.84 : 0.89));
        c.stroke();
        if (five) {
          c.font = `800 ${r * 0.17}px ${BODY}`;
          c.fillText(String(s || 60), r + Math.sin(a) * r * 0.7, r - Math.cos(a) * r * 0.7 + r * 0.01);
        }
      }
      c.font = `700 ${r * 0.12}px ${BODY}`;
      c.fillText('seconds', r, r * 1.36);
    },
    { px: 300 },
  );
  kit.paint.box(WINDOW.w + 0.08, WINDOW.h + 0.08, 0.08, CLOCK.x, WINDOW.y, 0, DARK);

  // the results board
  kit.steel.box(-POST - BOARD.x, 0.07, 0.07, (BOARD.x - POST) / 2, BOARD.y + 0.8, -0.06, DARK);
  kit.steel.box(-POST - BOARD.x, 0.07, 0.07, (BOARD.x - POST) / 2, BOARD.y - 0.8, -0.06, DARK);
  kit.paint.box(BOARD.w + 0.1, BOARD.h + 0.1, 0.06, BOARD.x, BOARD.y, -0.01, 0x18234f);
  // the backs, seen by whoever comes in from the other side
  kit.plates.add(
    BOARD.w,
    0.62,
    [BOARD.x, BOARD.y, -0.045],
    (c, w, h) => {
      c.fillStyle = '#18234f';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#f0c75e';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.34}px ${FONT}`;
      c.fillText('The pendulum', w / 2, h * 0.52);
    },
    { ry: Math.PI, px: 200 },
  );

  /* ---- what moves ---- */
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.25 });
  const flat = (g: THREE.BufferGeometry, colour: number): THREE.BufferGeometry => {
    const p = g.index ? g.toNonIndexed() : g;
    p.deleteAttribute('uv');
    return tint(p, colour);
  };
  /** a ball with its hook, about its middle */
  const ball = (i: number): THREE.BufferGeometry =>
    merge([
      flat(new THREE.SphereGeometry(R, 28, 18), BALLS[i]),
      flat(place(new THREE.TorusGeometry(R * 1.002, 0.007, 5, 32), 0, 0, 0, Math.PI / 2), 0xf4f1e8),
      flat(place(new THREE.CylinderGeometry(0.022, 0.03, 0.05, 10), 0, R + 0.015, 0), STEEL),
    ]);
  const string = (): THREE.BufferGeometry => flat(place(new THREE.CylinderGeometry(0.011, 0.011, 1, 6), 0, -0.5, 0), 0xf2ede0);
  /** the clamp on its bar, about the point the string swings from, with a pointer to the scale */
  const carriageOf = (): THREE.BufferGeometry =>
    merge([
      flat(place(new THREE.BoxGeometry(POST * 2, 0.07, 0.07), 0, 0.07, -0.02), STEEL),
      flat(place(roundedBox(0.2, 0.14, 0.18, 0.03, 2), 0, 0.075, 0), BALLS[0]),
      flat(place(new THREE.ConeGeometry(0.035, 0.06, 12), 0, -0.01, 0, Math.PI), DARK),
      ...[-1, 1].map((s) => flat(place(roundedBox(0.17, 0.2, 0.17, 0.025, 2), s * POST, 0.12, -0.02), NAVY)),
      flat(place(new THREE.BoxGeometry(0.34, 0.02, 0.02), -POST, 0, 0.085), 0xd6332a),
      flat(place(new THREE.BoxGeometry(0.02, 0.1, 0.02), -POST - 0.16, 0.045, 0.085), 0xd6332a),
      flat(place(new THREE.BoxGeometry(0.02, 0.1, 0.02), -POST + 0.16, 0.045, 0.085), 0xd6332a),
    ]);
  const crankOf = (): THREE.BufferGeometry =>
    merge([
      flat(place(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 16), 0, 0, 0, Math.PI / 2), BRASS),
      flat(place(roundedBox(0.075, ARM + 0.08, 0.04, 0.015, 2), 0, ARM / 2, 0.02), STEEL),
      flat(place(new THREE.CylinderGeometry(0.055, 0.055, 0.17, 14), 0, ARM, 0.12, Math.PI / 2), 0xd6332a),
    ]);
  const handOf = (): THREE.BufferGeometry =>
    merge([
      flat(place(new THREE.BoxGeometry(0.022, CLOCK.r * 0.86, 0.01), 0, CLOCK.r * 0.32, 0), 0xd6332a),
      flat(place(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16), 0, 0, 0, Math.PI / 2), 0xd6332a),
    ]);
  const knobOf = (): THREE.BufferGeometry =>
    merge([
      flat(place(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 12), 0, CLOCK.r + 0.08, 0), STEEL),
      flat(place(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 18), 0, CLOCK.r + 0.17, 0), 0xd6332a),
    ]);

  // the painted board and the window under the clock share one texture and one mesh
  const canvas = document.createElement('canvas');
  const bw = Math.round(BOARD.w * PX);
  const bh = Math.round(BOARD.h * PX);
  const ww = Math.round(WINDOW.w * PX);
  const wh = Math.round(WINDOW.h * PX);
  canvas.width = bw;
  canvas.height = bh + wh + 4;
  const c = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const paper = new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 });
  const patch = (w: number, h: number, x: number, y: number, z: number, u: number, v0: number, v1: number): THREE.BufferGeometry => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, 1 - (uv.getY(i) > 0.5 ? v0 : v1));
    return place(g, x, y, z);
  };
  const screens = new THREE.Mesh(merge([patch(BOARD.w, BOARD.h, BOARD.x, BOARD.y, 0.024, 1, 0, bh / canvas.height), patch(WINDOW.w, WINDOW.h, CLOCK.x, WINDOW.y, 0.044, ww / bw, (bh + 4) / canvas.height, 1)]), paper);

  // left alone: one mesh that swings and one that stands still
  const idle = new THREE.Group();
  const idleSwing = new THREE.Group();
  idleSwing.position.set(0, BOB_Y + LENGTHS[2], 0);
  const idleBob = new THREE.Mesh(merge([string().scale(1, LENGTHS[2] - R, 1), ball(0).translate(0, -LENGTHS[2], 0)]), material);
  idleSwing.add(idleBob);
  const idleStill = new THREE.Mesh(
    merge([
      carriageOf().translate(0, BOB_Y + LENGTHS[2], 0),
      crankOf().translate(CRANK.x, CRANK.y, CRANK.z),
      ball(1).translate(CUPS[1].x, CUPS[1].y, 0),
      ball(2).translate(CUPS[2].x, CUPS[2].y, 0),
      handOf().translate(CLOCK.x, CLOCK.y, CLOCK.z + 0.03),
      knobOf().translate(CLOCK.x, CLOCK.y, CLOCK.z - 0.05),
    ]),
    material,
  );
  idle.add(idleSwing, idleStill);

  // in use: each part on its own
  const live = new THREE.Group();
  live.visible = false;
  const carriage = new THREE.Group();
  const pivot = new THREE.Group();
  const line = new THREE.Mesh(string(), material);
  const above = new THREE.Mesh(string(), material);
  const balls = MASSES.map((_, i) => new THREE.Mesh(ball(i), material));
  const crank = new THREE.Group();
  crank.position.copy(CRANK);
  crank.add(new THREE.Mesh(crankOf(), material));
  const hand = new THREE.Mesh(handOf(), material);
  hand.position.set(CLOCK.x, CLOCK.y, CLOCK.z + 0.03);
  const knob = new THREE.Mesh(knobOf(), material);
  knob.position.set(CLOCK.x, CLOCK.y, CLOCK.z - 0.05);
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.45), unseen);
  const zone = new THREE.Mesh(place(new THREE.BoxGeometry(2.1, 0.8, 0.3), 0, BOB_Y + 0.05, 0), unseen);
  const rack = new THREE.Mesh(place(new THREE.BoxGeometry(CUPS[0].x - CUPS[2].x + R * 2, R * 2 + 0.3, 0.4), CUPS[1].x, CUPS[1].y - 0.12, 0), unseen);
  const face = new THREE.Mesh(place(new THREE.BoxGeometry(CLOCK.r * 2, CLOCK.r * 2 + 0.3, 0.2), 0, 0.12, 0), unseen);
  face.position.set(CLOCK.x, CLOCK.y, CLOCK.z);
  const crankBox = new THREE.Mesh(new THREE.BoxGeometry(ARM * 2 + 0.16, ARM * 2 + 0.16, 0.2), unseen);
  crankBox.position.set(0, 0, 0.05);
  crank.add(crankBox);
  carriage.add(new THREE.Mesh(carriageOf(), material), pivot);
  pivot.add(line, grip);
  live.add(carriage, above, crank, hand, knob, face, zone, rack, ...balls);
  object.add(idle, live, screens);

  const clockTag = new THREE.Object3D();
  clockTag.position.set(CLOCK.x, CLOCK.y + CLOCK.r + 0.25, 0);
  const crankTag = new THREE.Object3D();
  crankTag.position.set(CRANK.x + 0.98, CRANK.y - 0.42, CRANK.z);
  object.add(clockTag, crankTag);

  let length: number = LENGTHS[2];
  let hung = 0;
  const put = (): void => {
    carriage.position.y = BOB_Y + length;
    line.scale.y = length - R;
    above.position.y = TOP - 0.05;
    above.scale.y = Math.max(0.001, TOP - 0.05 - (BOB_Y + length + 0.14));
    grip.position.set(0, -length, 0);
  };
  const hang = (index: number): void => {
    hung = index;
    balls.forEach((b, i) => {
      if (i === index) {
        pivot.add(b);
        b.position.set(0, -length, 0);
      } else {
        live.add(b);
        b.position.copy(CUPS[i]);
      }
    });
  };
  const deg = Math.PI / 180;

  /* ---- the painting of the board and the window ---- */
  const paintWindow = (seconds: number, swings: number, running: boolean): void => {
    c.save();
    c.translate(0, bh + 4);
    c.fillStyle = '#0d1424';
    c.fillRect(0, 0, bw, wh);
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillStyle = '#8fa3c8';
    c.font = `700 ${wh * 0.27}px ${BODY}`;
    c.fillText('swings', ww * 0.06, wh * 0.21);
    c.fillText('seconds', ww * 0.46, wh * 0.21);
    c.fillStyle = running ? '#ffd166' : '#f6f1e4';
    c.font = `800 ${wh * 0.52}px ${BODY}`;
    c.fillText(String(swings), ww * 0.06, wh * 0.67);
    c.fillText(seconds.toFixed(1), ww * 0.46, wh * 0.67);
    c.restore();
  };
  const paintBoard = (runs: readonly Run[], found: ReadonlySet<Finding>): void => {
    c.fillStyle = '#f3ecdb';
    c.fillRect(0, 0, bw, bh);
    c.fillStyle = '#24346e';
    c.fillRect(0, 0, bw, bh * 0.135);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${bh * 0.088}px ${FONT}`;
    c.fillText(`Time for ${SWINGS} swings`, bw / 2, bh * 0.072);
    const cols = [0.135, 0.37, 0.555, 0.715, 0.89];
    c.fillStyle = '#4c5566';
    c.font = `700 ${bh * 0.053}px ${BODY}`;
    ['ball / kg', 'string / m', 'pull', 'ten / s', 'one / s'].forEach((t, i) => c.fillText(t, bw * cols[i], bh * 0.185));
    c.fillStyle = '#c9c3b4';
    c.fillRect(bw * 0.03, bh * 0.226, bw * 0.94, 2);
    const ROWS = 4;
    const rh = bh * 0.104;
    const shown = runs.slice(-ROWS);
    for (let i = 0; i < ROWS; i++) {
      const y = bh * 0.286 + i * rh;
      const r = shown[i];
      if (i % 2 === 0) {
        c.fillStyle = 'rgba(36,52,110,0.08)';
        c.fillRect(bw * 0.02, y - rh / 2, bw * 0.96, rh);
      }
      if (!r) continue;
      c.fillStyle = `#${BALLS[(MASSES as readonly number[]).indexOf(r.mass)].toString(16).padStart(6, '0')}`;
      c.beginPath();
      c.arc(bw * 0.04, y, rh * 0.2, 0, TAU);
      c.fill();
      c.fillStyle = '#14213a';
      c.font = `700 ${bh * 0.07}px ${BODY}`;
      const cells = [String(r.mass), r.length.toFixed(2), `${r.pull}°`, r.ten.toFixed(1), r.one.toFixed(2)];
      cells.forEach((t, k) => c.fillText(t, bw * (k ? cols[k] : 0.145), y));
    }
    // what has been shown so far
    const says: [Finding, string, string][] = [
      ['mass', 'Heavier ball', 'same time'],
      ['length', 'Longer string', 'longer time'],
      ['pull', 'Wider swing', 'same time'],
    ];
    says.forEach(([id, ask, answer], i) => {
      const y = bh * (0.748 + i * 0.087);
      c.textAlign = 'left';
      c.fillStyle = '#4c5566';
      c.font = `700 ${bh * 0.066}px ${BODY}`;
      c.fillText(ask, bw * 0.04, y);
      c.textAlign = 'right';
      c.fillStyle = found.has(id) ? '#0c6b44' : '#7d7b76';
      c.font = `800 ${bh * 0.066}px ${BODY}`;
      c.fillText(found.has(id) ? answer : 'not tested', bw * 0.96, y);
    });
  };
  paintBoard([], new Set());
  paintWindow(0, 0, false);

  let last = '';
  const rig: PendulumRig = {
    root: object,
    grip,
    zone,
    balls,
    rack,
    crank,
    crankAt: CRANK.clone(),
    clock: face,
    bobY: BOB_Y,
    busy: false,
    setLength(metres) {
      length = metres;
      put();
      balls[hung].position.set(0, -length, 0);
    },
    setAngle(degrees) {
      pivot.rotation.z = degrees * deg;
    },
    hang,
    carry(index, at) {
      if (index !== hung) balls[index].position.copy(at ?? CUPS[index]);
    },
    setCrank(angle) {
      crank.rotation.z = angle;
    },
    setClock(seconds, swings, running) {
      hand.rotation.z = -(seconds / 60) * TAU;
      const key = `${seconds.toFixed(1)}|${swings}|${running}`;
      if (key === last) return;
      last = key;
      paintWindow(seconds, swings, running);
      map.needsUpdate = true;
    },
    setResults(runs, found) {
      paintBoard(runs, found);
      map.needsUpdate = true;
    },
    tags: { clock: clockTag, crank: crankTag },
    setHighlight(on) {
      material.emissive.setHex(on ? 0x140d00 : 0x000000);
    },
  };
  put();
  hang(0);

  const slow = TAU / period(LENGTHS[2]);
  return {
    object,
    rig,
    shot: { position: [-0.1, 3.1, 9.7], target: [-0.2, 3.62, 0], fov: 56 },
    update(_dt, t) {
      idle.visible = !rig.busy;
      live.visible = rig.busy;
      // left alone, it goes on swinging, at the pace a 4 m string gives it
      if (!rig.busy) idleSwing.rotation.z = kit.ctx.reducedMotion ? 0 : 7 * deg * Math.cos(t * slow);
    },
    dispose() {
      for (const m of [material, paper, unseen]) m.dispose();
      map.dispose();
      object.traverse((o) => {
        if (o instanceof THREE.Mesh) (o.geometry as THREE.BufferGeometry).dispose();
      });
    },
  };
}
