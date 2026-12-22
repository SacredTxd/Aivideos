// Pure aluminium and aluminium alloy, on the galley counter: two ball models of a metal's layers of atoms,
// each with a push bar and a spring gauge, and a bend test where one handle pushes down the free ends of two
// strips, one of each metal. Tags and readings are drawn by the station while it runs.
// Built around its own origin against the cabin wall: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { ALLOY as A } from '../../../stations/data/plane/plane-alloy';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { grip, Parts } from './plane-wing-fuel';

export interface AlloyRig {
  /** the exhibit itself: tags are placed in its space */
  root: THREE.Object3D;
  /** what the hand takes hold of: the two push bars' knobs and the bend test's handle */
  knobs: { pure: THREE.Object3D; alloy: THREE.Object3D };
  handle: THREE.Object3D;
  /** the line a knob moves along, in world space: where it rests and the way it is pushed */
  knobLine(which: 'pure' | 'alloy', origin: THREE.Vector3, direction: THREE.Vector3): void;
  /** the line the bend handle moves along, in world space: where it rests and the way it is pulled (down) */
  handleLine(origin: THREE.Vector3, direction: THREE.Vector3): void;
  /** A ball model: how far its bar is pushed in and how far its upper layers have slid, in metres. */
  setLattice(which: 'pure' | 'alloy', pushed: number, slid: number): void;
  /** The bend test: how far the handle is down, and for each strip how far its free end is down and how much of that is for good, in metres. */
  setStrips(handle: number, pure: { down: number; set: number }, alloy: { down: number; set: number }): void;
  /** places for tags, in the exhibit's space */
  tags: { pure: THREE.Vector3; alloy: THREE.Vector3; handle: THREE.Vector3; tipPure: THREE.Vector3; tipAlloy: THREE.Vector3 };
  setHighlight(on: boolean): void;
}

const TOP = 0.96; // counter top
const D = A.lattice.atom;
const ROW = D * Math.sqrt(0.75); // height of one layer on the next
const BASE = 1.17; // centre of the lowest row of balls
const BALL_Z = 0.12;
const COLS = 6;
const LATTICE = { pure: -1.26, alloy: -0.2 }; // centre of the first ball of the lowest row
const KNOB_BACK = 0.24; // the knob rests this far behind the pad
const CLAMP_X = 0.8;
const STRIP_Y = 1.58;
const STRIP_THICK = 0.01; // drawn thicker than the real 2 mm so that it can be seen from the aisle
const STRIP = { pure: 0.2, alloy: 0.1 }; // z of each strip
const ALUMINIUM = 0xc9d2da;
const SMALL = 0xc77a3a;
const BIG = 0x3d6f7d;

/** The other elements' atoms in the alloy model: [row, column, size against an aluminium atom]. Sizes are drawn larger than life. */
const OTHERS: [number, number, number][] = [
  [0, 4, 0.76],
  [1, 2, 1.26],
  [2, 1, 0.76],
  [3, 3, 1.26],
];

/** Where the balls of a model sit: `others` push their neighbours out of line. */
function balls(x0: number, alloy: boolean): { x: number; y: number; r: number; row: number; colour: number }[] {
  const out: { x: number; y: number; r: number; row: number; colour: number }[] = [];
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < COLS; col++) {
      const other = alloy ? OTHERS.find((o) => o[0] === row && o[1] === col) : undefined;
      out.push({ x: x0 + col * D + (row % 2 ? D / 2 : 0), y: BASE + row * ROW, r: (D / 2) * (other ? other[2] : 1), row, colour: other ? (other[2] > 1 ? BIG : SMALL) : ALUMINIUM });
    }
  if (alloy) {
    // a larger atom pushes its neighbours away and a smaller one lets them fall in: the layers are no longer straight
    const odd = out.filter((b) => b.colour !== ALUMINIUM).map((b) => ({ ...b }));
    for (const b of out) {
      if (b.colour !== ALUMINIUM) continue;
      for (const o of odd) {
        const dx = b.x - o.x;
        const dy = b.y - o.y;
        const d = Math.hypot(dx, dy);
        if (d > D * 2.2) continue;
        const shove = ((o.r - D / 2) * 1.1 * D) / d;
        b.x += (dx / d) * shove;
        b.y += (dy / d) * shove * 0.8;
      }
    }
  }
  return out;
}

export function build(kit: ExhibitKit): Exhibit<AlloyRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.3, TOP - 0.04, 0.62, 0, (TOP - 0.04) / 2, 0, 0x1f5f77);
  kit.timber.box(3.36, 0.05, 0.7, 0, TOP - 0.015, 0, 0xc9a877);
  kit.paint.box(3.3, 1.08, 0.04, 0, TOP + 0.55, -0.06, 0xf3f1ea);
  kit.colliders.push(boxCollider(0, 1.0, 0.02, 3.4, 2.0, 0.74));
  const sets = { pure: balls(LATTICE.pure, false), alloy: balls(LATTICE.alloy, true) };
  const sphere = (b: { x: number; y: number; r: number; colour: number }) => tint(place(new THREE.SphereGeometry(b.r, 12, 8), b.x, b.y, BALL_Z), b.colour);
  for (const which of ['pure', 'alloy'] as const) {
    const x0 = LATTICE[which];
    const mid = x0 + ((COLS - 1) * D + D / 2) / 2;
    // the tray the lower layers sit in: a plinth, a floor, a back and a wall at the far end of the lower layers
    kit.paint.box(0.66, BASE - D / 2 - TOP - 0.02, 0.3, mid, TOP + (BASE - D / 2 - TOP - 0.02) / 2, 0.06, 0x59626d);
    kit.steel.box(0.66, 0.02, 0.3, mid, BASE - D / 2 - 0.01, 0.06, 0x9aa6b2);
    kit.paint.box(0.66, 4 * ROW + 0.06, 0.02, mid, BASE - D / 2 + (4 * ROW + 0.06) / 2, BALL_Z - D / 2 - 0.02, 0x2a2f38);
    for (const end of [x0 - D / 2 - 0.012, x0 + (COLS - 1) * D + D + 0.012]) kit.steel.box(0.02, 1.5 * ROW, 0.14, end, BASE - D / 2 + 0.75 * ROW, BALL_Z, 0x9aa6b2);
    // the lower two layers stay put
    for (const b of sets[which]) if (b.row < 2) kit.steel.add(place(new THREE.SphereGeometry(b.r, 12, 8), b.x, b.y, BALL_Z), b.colour, 'keep');
    // the guide the push bar runs through
    kit.steel.box(0.03, 0.09, 0.09, x0 - D / 2 - 0.075, BASE + 2.5 * ROW, BALL_Z, 0x8d98a4);
    kit.steel.cyl(0.012, 0.012, BASE + 2.5 * ROW - 0.045 - TOP, x0 - D / 2 - 0.075, TOP, BALL_Z, 0x8d98a4, 8);
  }
  // the bend test: a clamp on a post, and a scale behind the strips' free ends
  kit.paint.box(0.18, 0.16, 0.26, CLAMP_X - 0.09, STRIP_Y, 0.14, 0x2a2f38);
  kit.paint.box(A.strip.length + 0.04, 0.44, 0.02, CLAMP_X + A.strip.length / 2 + 0.02, STRIP_Y - 0.14, -0.02, 0x2a2f38);
  kit.steel.box(0.08, STRIP_Y - 0.08 - TOP, 0.12, CLAMP_X - 0.09, TOP + (STRIP_Y - 0.08 - TOP) / 2, 0.12, 0x8d98a4);

  /* ---- printed plates ---- */
  const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string, weight = 700, font = BODY) => {
    c.fillStyle = colour;
    c.font = `${weight} ${size}px ${font}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(s, x, y);
  };
  const header = (x: number, w: number, title: string, sub: string) =>
    kit.plates.add(
      w,
      0.2,
      [x, 1.87, -0.037],
      (c, cw, ch) => {
        c.fillStyle = '#0f4c63';
        c.fillRect(0, 0, cw, ch);
        text(c, title, cw / 2, ch * 0.34, ch * 0.34, '#ffffff', 800, FONT);
        text(c, sub, cw / 2, ch * 0.74, ch * 0.2, '#bfe6f0', 600);
      },
      { px: 420 },
    );
  header(LATTICE.pure + 0.24, 0.98, 'Pure aluminium', 'atoms of one size, in regular layers');
  header(LATTICE.alloy + 0.24, 0.98, 'Aluminium alloy', 'atoms of other sizes disrupt the layers');
  header(CLAMP_X + 0.22, 0.86, 'Bend test', 'two strips, each 400 mm × 20 mm × 2 mm');
  // the key to the balls, under the alloy model's heading
  kit.plates.add(
    0.98,
    0.09,
    [LATTICE.alloy + 0.24, 1.715, -0.037],
    (c, w, h) => {
      c.fillStyle = '#f3f1ea';
      c.fillRect(0, 0, w, h);
      const dot = (x: number, r: number, colour: string) => {
        c.fillStyle = colour;
        c.beginPath();
        c.arc(x, h / 2, r, 0, Math.PI * 2);
        c.fill();
      };
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.font = `600 ${h * 0.38}px ${BODY}`;
      dot(w * 0.04, h * 0.3, '#aab4bd');
      c.fillStyle = '#14213a';
      c.fillText('aluminium', w * 0.075, h / 2);
      dot(w * 0.31, h * 0.36, '#3d6f7d');
      dot(w * 0.37, h * 0.22, '#c77a3a');
      c.fillStyle = '#14213a';
      c.fillText('other elements (sizes not to scale)', w * 0.405, h / 2);
    },
    { px: 520 },
  );
  // the scale behind the strips' free ends, in millimetres
  kit.plates.add(
    0.12,
    0.24,
    [CLAMP_X + A.strip.length + 0.11, STRIP_Y - 0.1, -0.037],
    (c, w, h) => {
      c.fillStyle = '#f4f1e8';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#14213a';
      c.fillStyle = '#14213a';
      c.lineWidth = Math.max(1.5, h * 0.008);
      c.font = `700 ${h * 0.085}px ${BODY}`;
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      for (let mm = 0; mm <= 200; mm += 25) {
        const y = ((0.02 + mm / 1000) / 0.24) * h;
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w * (mm % 50 ? 0.2 : 0.34), y);
        c.stroke();
        if (mm % 50 === 0) c.fillText(String(mm), w * 0.94, y);
      }
    },
    { px: 620 },
  );
  kit.plates.add(
    1.7,
    0.3,
    [0, 0.56, 0.312],
    (c, w, h) => {
      c.fillStyle = '#0f4c63';
      c.fillRect(0, 0, w, h);
      text(c, 'Pure metal or alloy?', w / 2, h * 0.36, h * 0.4, '#ffffff', 800, FONT);
      text(c, 'Ball models and test strips: typical values', w / 2, h * 0.76, h * 0.19, '#bfe6f0', 600);
    },
    { px: 300 },
  );

  /* ---- everything that moves: one mesh ---- */
  const padX = (which: 'pure' | 'alloy') => LATTICE[which] - D / 2 - 0.012;
  const barY = BASE + 2.5 * ROW;
  const bar = (which: 'pure' | 'alloy') => ({
    // the pad on the upper layers with the thin rod of the gauge behind it
    pad: [tint(place(new THREE.BoxGeometry(0.02, 2 * ROW + 0.03, 0.11), padX(which), barY, BALL_Z), 0x2a2f38), tint(place(new THREE.CylinderGeometry(0.008, 0.008, KNOB_BACK, 8), padX(which) - KNOB_BACK / 2, barY, BALL_Z, 0, 0, Math.PI / 2), 0xe8edf1)],
    // the knob with the sleeve that slides over the rod: the further it rides up the rod, the harder the push
    knob: [tint(place(new THREE.SphereGeometry(0.045, 14, 10), padX(which) - KNOB_BACK - 0.02, barY, BALL_Z), 0xd3452f), tint(place(new THREE.CylinderGeometry(0.019, 0.019, 0.1, 10), padX(which) - KNOB_BACK + 0.05, barY, BALL_Z, 0, 0, Math.PI / 2), 0xe2a51f)],
  });
  const strip = (z: number, colour: number) => tint(place(new THREE.BoxGeometry(A.strip.length + 0.06, STRIP_THICK, 0.05, 16, 1, 1), CLAMP_X + A.strip.length / 2 - 0.03, STRIP_Y, z), colour);
  const tipX = CLAMP_X + A.strip.length - 0.02;
  const HANDLE_DROP = 0.26;
  const pure = bar('pure');
  const alloy = bar('alloy');
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25, emissive: 0x000000 });
  const parts = new Parts(
    {
      ballsPure: sets.pure.filter((b) => b.row >= 2).map(sphere),
      ballsAlloy: sets.alloy.filter((b) => b.row >= 2).map(sphere),
      padPure: pure.pad,
      knobPure: pure.knob,
      padAlloy: alloy.pad,
      knobAlloy: alloy.knob,
      stripPure: [strip(STRIP.pure, 0xf1f4f6)],
      stripAlloy: [strip(STRIP.alloy, 0x7fb4d6)],
      loader: [
        // a bar across both free ends, a rod down from it and the handle
        tint(place(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 10), tipX, STRIP_Y + 0.016, 0.15, Math.PI / 2), 0x2a2f38),
        tint(place(new THREE.CylinderGeometry(0.007, 0.007, HANDLE_DROP, 8), tipX, STRIP_Y + 0.016 - HANDLE_DROP / 2, 0.27), 0x8d98a4),
        tint(place(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 12), tipX, STRIP_Y + 0.016 - HANDLE_DROP, 0.27, 0, 0, Math.PI / 2), 0xd3452f),
      ],
    },
    mat,
  );
  object.add(parts.mesh);

  // what the hand takes hold of
  const knobs = {
    pure: grip(0.13, 0.13, 0.12, padX('pure') - KNOB_BACK - 0.02, barY, BALL_Z),
    alloy: grip(0.13, 0.13, 0.12, padX('alloy') - KNOB_BACK - 0.02, barY, BALL_Z),
  };
  const handle = grip(0.2, 0.09, 0.1, tipX, STRIP_Y + 0.016 - HANDLE_DROP, 0.27);
  const home = { pure: knobs.pure.position.clone(), alloy: knobs.alloy.position.clone(), handle: handle.position.clone() };
  const lines = { pure: new THREE.Object3D(), alloy: new THREE.Object3D(), handle: new THREE.Object3D() };
  lines.pure.position.copy(home.pure);
  lines.alloy.position.copy(home.alloy);
  lines.handle.position.copy(home.handle);
  object.add(knobs.pure, knobs.alloy, handle, lines.pure, lines.alloy, lines.handle);

  const m = new THREE.Matrix4();
  const names = { pure: ['ballsPure', 'padPure', 'knobPure'], alloy: ['ballsAlloy', 'padAlloy', 'knobAlloy'] } as const;
  const tags = {
    pure: new THREE.Vector3(home.pure.x, barY + 0.09, BALL_Z),
    alloy: new THREE.Vector3(home.alloy.x, barY + 0.09, BALL_Z),
    handle: new THREE.Vector3(tipX + 0.3, STRIP_Y - HANDLE_DROP - 0.1, 0.27),
    tipPure: new THREE.Vector3(CLAMP_X + 0.1, STRIP_Y, STRIP.pure),
    tipAlloy: new THREE.Vector3(CLAMP_X + 0.2, STRIP_Y, STRIP.alloy),
  };
  /** a strip's shape: flexed like a beam clamped at one end, and folded at the clamp where it has bent for good */
  const bendStrip = (name: string, down: number, set: number) => {
    const flex = down - set;
    parts.deform(name, (v) => {
      const s = Math.min(1, Math.max(0, (v.x - CLAMP_X) / A.strip.length));
      v.y -= (flex * (3 * s * s - s * s * s)) / 2 + set * s;
    });
  };
  const rig: AlloyRig = {
    root: object,
    knobs,
    handle,
    knobLine(which, origin, direction) {
      lines[which].updateWorldMatrix(true, false);
      m.copy(lines[which].matrixWorld);
      origin.setFromMatrixPosition(m);
      direction.setFromMatrixColumn(m, 0).normalize();
    },
    handleLine(origin, direction) {
      lines.handle.updateWorldMatrix(true, false);
      m.copy(lines.handle.matrixWorld);
      origin.setFromMatrixPosition(m);
      direction.setFromMatrixColumn(m, 1).normalize().negate();
    },
    setLattice(which, pushed, slid) {
      const [ballsName, pad, knob] = names[which];
      // sliding layers ride up over the atoms below and drop into the next hollows
      const into = ((slid % D) + D) % D;
      const off = Math.min(into, D - into);
      const lift = which === 'pure' ? Math.sqrt(D * D - (D / 2 - off) ** 2) - ROW : 0;
      parts.pose(ballsName, m.makeTranslation(slid, lift, 0));
      parts.pose(pad, m.makeTranslation(slid, lift * 0.5, 0));
      parts.pose(knob, m.makeTranslation(pushed, lift * 0.5, 0));
      knobs[which].position.set(home[which].x + pushed, home[which].y, home[which].z);
      tags[which].x = home[which].x + pushed;
    },
    setStrips(down, p, a) {
      bendStrip('stripPure', p.down, p.set);
      bendStrip('stripAlloy', a.down, a.set);
      parts.pose('loader', m.makeTranslation(0, -down, 0));
      handle.position.y = home.handle.y - down;
      tags.handle.y = STRIP_Y - HANDLE_DROP - 0.1 - down;
    },
    tags,
    setHighlight(on) {
      mat.emissive.setHex(on ? 0x14100a : 0x000000);
    },
  };
  rig.setLattice('pure', 0, 0);
  rig.setLattice('alloy', 0, 0);
  rig.setStrips(0, { down: 0, set: 0 }, { down: 0, set: 0 });

  return {
    object,
    rig,
    // the dock covers the foot of the screen, so the shot aims above the middle of the exhibit
    shot: { position: [0, 1.62, 2.75], target: [0, 1.47, 0.1], fov: 46 },
    dispose() {
      parts.dispose();
      for (const g of [knobs.pure, knobs.alloy, handle]) g.geometry.dispose();
    },
  };
}
