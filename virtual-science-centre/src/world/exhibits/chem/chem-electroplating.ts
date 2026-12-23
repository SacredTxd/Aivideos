// The electroplating bench, on the east wall of the teaching laboratory. A d.c. supply with a knob for the
// current and a switch stands on the left, with an ammeter beside it; a copper strip and a steel key hang
// from two hooks on a bar over a beaker of copper(II) sulfate solution; a second beaker, of sugar solution,
// waits beside it; a balance stands on the right; and a screen on the wall shows the ammeter, the stop-clock,
// the balance and the table of results. Everything is about three times life size.
//
// Draw calls of its own: one for the solid parts that move (the strip, the key, the clips and leads, the knob,
// the switch and the needle), one for the two beakers and one for the screen. The arrows are made when the
// experiment starts and freed when it stops.
import * as THREE from 'three';
import { boxCollider, merge, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT, HALL_COLOURS } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export type LeadId = 'red' | 'black';
export type ElectrodeId = 'strip' | 'key';

export interface PlatingRow {
  label: string;
  current: string;
  time: string;
  key: string;
  strip: string;
}

export interface PlatingView {
  /** ammeter in A, stop-clock in whole minutes, balance in g or null when empty */
  ammeter: number;
  minutes: number;
  balance: number | null;
  rows: PlatingRow[];
  cathode: string;
  anode: string;
  arrows: boolean;
  message: string;
}

/** Which way the arrows point: along which lead the electrons leave the supply, and which way each ion drifts (+1 is towards +x). */
export interface ArrowSpec {
  /** electrons flow along this lead from the supply to its clip, and along the other from its clip to the supply */
  outward: LeadId;
  cations: 1 | -1;
  anions: 1 | -1;
}

export interface PlatingRig {
  grips: { clips: Record<LeadId, THREE.Object3D>; knob: THREE.Object3D; lever: THREE.Object3D; electrodes: Record<ElectrodeId, THREE.Object3D>; beaker: THREE.Object3D; card: THREE.Object3D };
  /** the upright plane the apparatus stands in, in world space */
  plane(): { point: THREE.Vector3; normal: THREE.Vector3 };
  toLocal(p: THREE.Vector3): THREE.Vector3;
  /** the knob's centre, its axis (towards the visitor) and its zero direction (up), in world space */
  knobAxis(): { centre: THREE.Vector3; axis: THREE.Vector3; zero: THREE.Vector3 };
  spots: {
    park: Record<LeadId, { x: number; y: number }>;
    /** where a clip grips the hook an electrode hangs from */
    hook: Record<ElectrodeId, { x: number; y: number }>;
    /** where the top of a hanging electrode is, and of one lying on the balance */
    hang: Record<ElectrodeId, { x: number; y: number }>;
    pan: Record<ElectrodeId, { x: number; y: number }>;
    panCentre: { x: number; y: number };
    cell: number;
    spare: number;
    /** how far an electrode is lifted to let the beakers pass */
    lift: number;
    lever: { x: number; y: number };
  };
  /** a clip at (x, y); depth 0 is the plane of the hooks, 1 the pegs on the back board */
  setClip(lead: LeadId, x: number, y: number, depth: number): void;
  /** an electrode with its top at (x, y), leaning over by `angle` (a quarter turn lays it on the balance) */
  setElectrode(e: ElectrodeId, x: number, y: number, angle: number): void;
  /** how copper-coloured the key is (0 to 1) and how much of its width the strip has left (0 to 1) */
  setCopper(onKey: number, stripLeft: number): void;
  /** the knob's pointer, in degrees clockwise from straight up */
  setKnob(angle: number): void;
  setLever(on: boolean): void;
  /** the ammeter's needle, for a current in A */
  setNeedle(current: number): void;
  /** the beakers: 0 with the copper(II) sulfate under the electrodes, 1 with the sugar solution there */
  setBeakers(p: number): void;
  effects(on: boolean): void;
  setArrows(spec: ArrowSpec | null, t: number): void;
  draw(view: PlatingView): void;
}

const TOP = 1.05;
const DARK = 0x2b3140;
const ZA = -0.72;
const ZB = -1.18;
/** the hooks on the bar, the beaker under them and the spare place beside it */
const SX = -0.36;
const KX = -0.04;
const CELL = -0.2;
const SPARE = 0.42;
const HOOK_Y = 1.8;
const HANG_Y = 1.76;
const BAL = { x: 1.15, y: TOP + 0.12 };
const KNOB = { x: -1.3, y: 1.22, z: -0.6 };
const LEVER = { x: -1.03, y: 1.22, z: -0.6 };
const NEEDLE = { x: -0.68, y: 1.115, z: -0.83 };
const ORIGIN: Record<LeadId, THREE.Vector3> = { black: new THREE.Vector3(-1.32, 1.53, -0.8), red: new THREE.Vector3(-0.59, 1.38, -0.9) };
const PARK: Record<LeadId, { x: number; y: number }> = { red: { x: -0.62, y: 1.62 }, black: { x: -0.92, y: 1.74 } };
const STEEL = 0x9aa3ad;
const COPPER = 0xc8733a;
const STRIP_LEN = 0.62;

const UP = new THREE.Quaternion();
const X1 = new THREE.Vector3(1, 0, 0);
const Y1 = new THREE.Vector3(0, 1, 0);
const Z1 = new THREE.Vector3(0, 0, 1);
const FACE = new THREE.Quaternion().setFromAxisAngle(X1, Math.PI / 2);
const SIDE = new THREE.Quaternion().setFromAxisAngle(Z1, Math.PI / 2);
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _d = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _c = new THREE.Color();

function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, line: number, max: number): void {
  let row = '';
  let n = 0;
  for (const word of text.split(' ')) {
    const next = row ? `${row} ${word}` : word;
    if (row && c.measureText(next).width > width) {
      c.fillText(row, x, y + n * line);
      n++;
      row = word;
      if (n >= max) return;
    } else row = next;
  }
  if (row) c.fillText(row, x, y + n * line);
}

export function build(kit: ExhibitKit): Exhibit<PlatingRig> {
  const object = new THREE.Group();
  const purple = HALL_COLOURS.chem.main;

  // ---- the bench, the back board and the things that never move ----
  kit.paint.box(3, 1, 0.78, 0, 0.5, -0.8, 0xe6e9ec);
  kit.stone.box(3.08, 0.05, 0.86, 0, TOP - 0.025, -0.8, DARK);
  kit.paint.box(3, 1.25, 0.05, 0, TOP + 0.625, -1.21, 0xdedbee);
  kit.colliders.push(boxCollider(0, 1.15, -0.8, 3.1, 2.3, 0.9));

  // the d.c. supply: its case, the two terminals, and the wire from the positive terminal to the ammeter
  kit.paint.box(0.56, 0.42, 0.4, -1.17, TOP + 0.21, -0.82, 0x39424e);
  kit.paint.cyl(0.03, 0.03, 0.06, -1.32, TOP + 0.42, -0.8, 0x15181d, 10);
  kit.paint.cyl(0.03, 0.03, 0.06, -1.02, TOP + 0.42, -0.8, 0xc8372d, 10);
  kit.paint.beam([-1.02, 1.52, -0.8], [-0.86, 1.5, -0.86], 0.022, 0xc8372d);
  kit.paint.beam([-0.86, 1.5, -0.86], [-0.77, 1.37, -0.9], 0.022, 0xc8372d);
  // the ammeter and its terminals
  kit.paint.box(0.34, 0.3, 0.12, -0.68, TOP + 0.15, -0.9, 0xf1efe8);
  kit.paint.cyl(0.02, 0.02, 0.04, -0.77, TOP + 0.3, -0.9, 0xc8372d, 8);
  kit.paint.cyl(0.02, 0.02, 0.04, -0.59, TOP + 0.3, -0.9, 0xc8372d, 8);
  // the stand: a rod, an arm, the bar and its two hooks
  kit.steel.cyl(0.016, 0.016, 0.86, CELL, TOP, -1.02, 0xaab2bd, 8);
  kit.steel.beam([CELL, 1.86, -1.02], [CELL, 1.86, ZA], 0.03, 0x59616d);
  kit.steel.box(0.62, 0.03, 0.03, CELL, 1.86, ZA, 0x59616d);
  for (const x of [SX, KX]) kit.steel.box(0.028, 0.1, 0.028, x, 1.805, ZA, 0xc8ced6);
  // pegs for the clips, the balance, the easel of the arrows card and the screen's case
  for (const l of ['red', 'black'] as LeadId[]) kit.steel.box(0.025, 0.025, 0.22, PARK[l].x, PARK[l].y + 0.06, -1.08, 0x59616d);
  kit.paint.box(0.46, 0.09, 0.36, BAL.x, TOP + 0.045, -0.78, 0xe9edf1);
  kit.steel.cyl(0.19, 0.19, 0.02, BAL.x, TOP + 0.1, -0.75, 0xc9d1d9, 18);
  kit.paint.box(0.25, 0.33, 0.025, 0.8, TOP + 0.165, -1.02, 0xf2ead6);
  kit.paint.box(1.31, 0.75, 0.05, 0.835, 1.88, -1.185, 0x1b2030);

  const lines = (c: CanvasRenderingContext2D, w: number, h: number, rows: string[], o: { bg?: string; fg?: string; heavy?: boolean } = {}): void => {
    c.fillStyle = o.bg ?? '#ffffff';
    c.fillRect(0, 0, w, h);
    c.fillStyle = o.fg ?? '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    rows.forEach((t, i) => {
      let size = Math.floor((h / rows.length) * 0.7);
      const font = (): string => `${o.heavy ? 700 : 600} ${size}px ${o.heavy ? FONT : BODY}`;
      c.font = font();
      while (size > 8 && c.measureText(t).width > w * 0.92) {
        size--;
        c.font = font();
      }
      c.fillText(t, w / 2, (h * (i + 0.5)) / rows.length + 1);
    });
  };
  const plate = (w: number, h: number, x: number, y: number, z: number, rows: string[], o: { bg?: string; fg?: string; heavy?: boolean } = {}): void =>
    kit.plates.add(w, h, [x, y, z], (c, cw, ch) => lines(c, cw, ch, rows, o), { px: 520 });

  plate(0.84, 0.17, -1.05, 2.16, ZB, ['Electroplating: for appearance,', 'and to protect from corrosion'], { bg: purple, fg: '#ffffff', heavy: true });
  plate(0.26, 0.075, SX - 0.06, 1.95, ZB, ['copper strip'], { heavy: true });
  plate(0.24, 0.075, KX + 0.06, 1.95, ZB, ['steel key'], { heavy: true });
  plate(0.5, 0.1, SPARE + 0.02, 1.455, ZB, ['blue: copper(II) sulfate solution', 'colourless: sugar solution']);
  plate(0.34, 0.11, BAL.x, 1.44, ZB, ['balance', 'reads to 0.01 g']);
  plate(0.23, 0.2, 0.8, TOP + 0.22, -1.005, ['TAP', 'to show', 'what moves'], { bg: '#fff3c4', heavy: true });
  // on the front of the supply: the terminals' signs, the dial round the knob, the switch plate and the name
  const front = -0.617;
  plate(0.08, 0.07, -1.32, 1.425, front, ['−'], { bg: '#15181d', fg: '#ffffff', heavy: true });
  plate(0.08, 0.07, -1.02, 1.425, front, ['+'], { bg: '#c8372d', fg: '#ffffff', heavy: true });
  plate(0.2, 0.055, -1.17, 1.425, front, ['d.c. supply'], { bg: '#39424e', fg: '#ffffff', heavy: true });
  kit.plates.add(
    0.27,
    0.25,
    [KNOB.x, KNOB.y + 0.005, front],
    (c, w, h) => {
      c.fillStyle = '#eef1f5';
      c.fillRect(0, 0, w, h);
      const px = w / 0.27;
      const cx = w / 2;
      const cy = h / 2 + 0.005 * px;
      c.fillStyle = '#14213a';
      c.strokeStyle = '#14213a';
      c.lineWidth = 3;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${Math.floor(0.036 * px)}px ${BODY}`;
      [['0', -60], ['0.5', 0], ['1.0', 60]].forEach(([t, deg]) => {
        const a = (Number(deg) * Math.PI) / 180;
        c.beginPath();
        c.moveTo(cx + Math.sin(a) * 0.066 * px, cy - Math.cos(a) * 0.066 * px);
        c.lineTo(cx + Math.sin(a) * 0.082 * px, cy - Math.cos(a) * 0.082 * px);
        c.stroke();
        c.fillText(String(t), cx + Math.sin(a) * 0.106 * px, cy - Math.cos(a) * 0.1 * px);
      });
      c.font = `600 ${Math.floor(0.03 * px)}px ${BODY}`;
      c.fillText('current / A', cx, h - 0.02 * px);
    },
    { px: 520 },
  );
  kit.plates.add(
    0.17,
    0.25,
    [LEVER.x, LEVER.y + 0.005, front],
    (c, w, h) => {
      c.fillStyle = '#eef1f5';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${Math.floor(h * 0.13)}px ${BODY}`;
      c.fillText('ON', w / 2, h * 0.09);
      c.fillText('OFF', w / 2, h * 0.92);
    },
    { px: 520 },
  );
  // the ammeter's face: 0 to 1.0 A, read against the needle
  kit.plates.add(
    0.31,
    0.25,
    [NEEDLE.x, 1.205, NEEDLE.z - 0.004],
    (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, w, h);
      const px = w / 0.31;
      const cx = w / 2;
      const cy = h - (NEEDLE.y - 1.08) * px;
      c.fillStyle = '#14213a';
      c.strokeStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${Math.floor(0.036 * px)}px ${BODY}`;
      for (let i = 0; i <= 10; i++) {
        const a = ((-50 + i * 10) * Math.PI) / 180;
        const long = i % 5 === 0;
        c.lineWidth = long ? 3 : 1.5;
        c.beginPath();
        c.moveTo(cx + Math.sin(a) * 0.105 * px, cy - Math.cos(a) * 0.105 * px);
        c.lineTo(cx + Math.sin(a) * (long ? 0.128 : 0.118) * px, cy - Math.cos(a) * (long ? 0.128 : 0.118) * px);
        c.stroke();
        if (long) c.fillText((i / 10).toFixed(1), cx + Math.sin(a) * 0.156 * px, cy - Math.cos(a) * 0.152 * px);
      }
      c.font = `700 ${Math.floor(0.05 * px)}px ${FONT}`;
      c.fillText('A', cx + 0.085 * px, cy - 0.025 * px);
    },
    { px: 520 },
  );

  // ---- the two beakers: glass and what is in them, in one mesh ----
  const tint = (g: THREE.BufferGeometry, r: number, gr: number, b: number, a: number): THREE.BufferGeometry => {
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) col.set([r, gr, b, a], i * 4);
    g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    return g;
  };
  const RAD = 0.21;
  const beaker = (r: number, g: number, b: number, a: number): THREE.BufferGeometry[] => [
    tint(place(new THREE.CylinderGeometry(RAD, RAD, 0.36, 20, 1, true), 0, 0.18, 0), 0.94, 0.97, 1, 0.16),
    tint(place(new THREE.CylinderGeometry(RAD, RAD, 0.012, 20), 0, 0.006, 0), 0.94, 0.97, 1, 0.2),
    tint(place(new THREE.CylinderGeometry(RAD - 0.008, RAD - 0.008, 0.3, 20), 0, 0.162, 0), r, g, b, a),
  ];
  const copperParts = beaker(0.05, 0.3, 0.9, 0.3);
  const sugarParts = beaker(0.93, 0.96, 1, 0.1);
  const copperVerts = copperParts.reduce((n, g) => n + g.attributes.position.count, 0);
  const glassGeo = merge([...copperParts, ...sugarParts]);
  for (const g of [...copperParts, ...sugarParts]) g.dispose();
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.15, metalness: 0, side: THREE.DoubleSide });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.frustumCulled = false;
  glass.renderOrder = 3;
  object.add(glass);
  const glassPos = glassGeo.attributes.position as THREE.BufferAttribute;
  const glassBase = Float32Array.from(glassPos.array as Float32Array);
  const setBeakers = (p: number): void => {
    const f = Math.max(0, Math.min(1, p));
    const arc = Math.sin(Math.PI * f);
    const arr = glassPos.array as Float32Array;
    // the copper(II) sulfate passes behind, the sugar solution in front
    const at = [
      [CELL + (SPARE - CELL) * f, ZA - 0.14 * arc],
      [SPARE + (CELL - SPARE) * f, ZA + 0.3 * arc],
    ];
    for (let i = 0; i < glassBase.length; i += 3) {
      const [x, z] = at[i < copperVerts * 3 ? 0 : 1];
      arr[i] = glassBase[i] + x;
      arr[i + 1] = glassBase[i + 1] + TOP;
      arr[i + 2] = glassBase[i + 2] + z;
    }
    glassPos.needsUpdate = true;
  };

  // ---- the solid parts that move: one instanced cylinder ----
  const solidGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const solidMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.25 });
  const solids = new THREE.InstancedMesh(solidGeo, solidMat, 30);
  solids.frustumCulled = false;
  object.add(solids);
  let next = 0;
  const part = (colour: number): number => {
    solids.setColorAt(next, _c.set(colour));
    return next++;
  };
  const put = (i: number, x: number, y: number, z: number, dx: number, h: number, dz: number, q: THREE.Quaternion = UP): void => {
    _m.compose(_p.set(x, y, z), q, _s.set(dx, h, dz));
    solids.setMatrixAt(i, _m);
    solids.instanceMatrix.needsUpdate = true;
  };
  /** a rod of diameter d from a to b */
  const rod = (i: number, a: THREE.Vector3, b: THREE.Vector3, d: number): void => {
    _d.subVectors(b, a);
    const len = _d.length();
    _q.setFromUnitVectors(Y1, _d.normalize());
    put(i, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, d, len, d, _q);
  };
  const strip = part(COPPER);
  const keyWire = part(STEEL);
  const keyParts = [part(STEEL), part(STEEL), part(STEEL), part(STEEL)];
  const clipPart: Record<LeadId, number> = { red: part(0xc8372d), black: part(0x15181d) };
  const RODS = 6;
  const leadParts: Record<LeadId, number[]> = { red: Array.from({ length: RODS }, () => part(0xc8372d)), black: Array.from({ length: RODS }, () => part(0x15181d)) };
  const knob = part(0x15181d);
  const knobMark = part(0xffffff);
  const lever = part(0xc9d1d9);
  const needle = part(0xc8372d);
  solids.count = next;

  // grips: unseen boxes over the things to take hold of
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grip = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.Mesh => {
    const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    g.position.set(x, y, z);
    object.add(g);
    return g;
  };
  const clipGrips: Record<LeadId, THREE.Mesh> = { red: grip(0.12, 0.16, 0.1, 0, 0, 0), black: grip(0.12, 0.16, 0.1, 0, 0, 0) };
  const electrodeGrips: Record<ElectrodeId, THREE.Mesh> = { strip: grip(0.15, STRIP_LEN, 0.08, 0, 0, 0), key: grip(0.17, 0.32, 0.08, 0, 0, 0) };
  const knobGrip = grip(0.16, 0.16, 0.08, KNOB.x, KNOB.y, KNOB.z + 0.03);
  const leverGrip = grip(0.13, 0.2, 0.12, LEVER.x, LEVER.y, LEVER.z + 0.05);
  const beakerGrip = grip(RAD * 2 + 0.04, 0.38, 0.3, SPARE, TOP + 0.19, ZA);
  const cardGrip = grip(0.25, 0.22, 0.05, 0.8, TOP + 0.22, -1);

  // the clips and their leads: each lead leaves its terminal upwards, hangs slack, and comes up to its clip from below,
  // so that a lead on its way to the far hook passes well under the clip on the near one
  const clipAt: Record<LeadId, THREE.Vector3> = { red: new THREE.Vector3(), black: new THREE.Vector3() };
  const bend: Record<LeadId, [THREE.Vector3, THREE.Vector3]> = { red: [new THREE.Vector3(), new THREE.Vector3()], black: [new THREE.Vector3(), new THREE.Vector3()] };
  /** a point of a lead: u = 0 at the supply, 1 at the clip */
  const along = (lead: LeadId, u: number, out: THREE.Vector3): THREE.Vector3 => {
    const o = ORIGIN[lead];
    const [k1, k2] = bend[lead];
    const e = clipAt[lead];
    const w = 1 - u;
    const a = w * w * w;
    const b = 3 * w * w * u;
    const c2 = 3 * w * u * u;
    const d = u * u * u;
    return out.set(a * o.x + b * k1.x + c2 * k2.x + d * e.x, a * o.y + b * k1.y + c2 * k2.y + d * e.y, a * o.z + b * k1.z + c2 * k2.z + d * e.z);
  };
  const setClip = (lead: LeadId, x: number, y: number, depth: number): void => {
    const z = ZA + 0.04 + (-0.98 - ZA - 0.04) * Math.max(0, Math.min(1, depth));
    clipAt[lead].set(x, y - 0.03, z + 0.03);
    const o = ORIGIN[lead];
    bend[lead][0].set(o.x + (x - o.x) * 0.1, o.y + 0.4, o.z + 0.04);
    bend[lead][1].set(x - (x - o.x) * 0.36, y - 0.65, z + 0.08);
    put(clipPart[lead], x, y, z, 0.055, 0.11, 0.055);
    clipGrips[lead].position.set(x, y, z);
    for (let i = 0; i < RODS; i++) rod(leadParts[lead][i], along(lead, i / RODS, _a), along(lead, (i + 1) / RODS, _b), 0.02);
  };

  // the strip and the key: each is drawn from its top, hanging down or laid over
  let stripLeft = 1;
  const pose: Record<ElectrodeId, { x: number; y: number; a: number }> = { strip: { x: SX, y: HANG_Y, a: 0 }, key: { x: KX, y: HANG_Y, a: 0 } };
  const layElectrode = (e: ElectrodeId): void => {
    const { x, y, a } = pose[e];
    const sin = Math.sin(a);
    const cos = Math.cos(a);
    /** a point `down` along the electrode from its top, and `out` to its side */
    const px = (down: number, out = 0): number => x + down * sin + out * cos;
    const py = (down: number, out = 0): number => y - down * cos + out * sin;
    _q2.setFromAxisAngle(Z1, a);
    const g = electrodeGrips[e];
    g.rotation.z = a;
    if (e === 'strip') {
      put(strip, px(STRIP_LEN / 2), py(STRIP_LEN / 2), ZA, 0.1 * (0.45 + 0.55 * stripLeft), STRIP_LEN, 0.02, _q2);
      g.position.set(px(STRIP_LEN / 2), py(STRIP_LEN / 2), ZA);
      return;
    }
    put(keyWire, px(0.2), py(0.2), ZA, 0.012, 0.4, 0.012, _q2);
    // the bow of the key faces the visitor; the shaft hangs below it, with two teeth
    put(keyParts[0], px(0.45), py(0.45), ZA, 0.11, 0.022, 0.11, _q.copy(_q2).multiply(FACE));
    put(keyParts[1], px(0.58), py(0.58), ZA, 0.032, 0.17, 0.032, _q2);
    put(keyParts[2], px(0.6, 0.03), py(0.6, 0.03), ZA, 0.022, 0.05, 0.022, _q.copy(_q2).multiply(SIDE));
    put(keyParts[3], px(0.645, 0.03), py(0.645, 0.03), ZA, 0.022, 0.05, 0.022, _q.copy(_q2).multiply(SIDE));
    g.position.set(px(0.52), py(0.52), ZA);
  };
  const setElectrode = (e: ElectrodeId, x: number, y: number, angle: number): void => {
    pose[e] = { x, y, a: angle };
    layElectrode(e);
  };
  const setCopper = (onKey: number, left: number): void => {
    _c.set(STEEL).lerp(new THREE.Color(COPPER), Math.max(0, Math.min(1, onKey)));
    for (const i of keyParts) solids.setColorAt(i, _c);
    solids.instanceColor!.needsUpdate = true;
    stripLeft = Math.max(0, Math.min(1, left));
    layElectrode('strip');
  };

  const setKnob = (deg: number): void => {
    const a = (deg * Math.PI) / 180;
    put(knob, KNOB.x, KNOB.y, KNOB.z + 0.025, 0.11, 0.05, 0.11, FACE);
    _d.set(Math.sin(a), Math.cos(a), 0);
    _q.setFromUnitVectors(Y1, _d);
    put(knobMark, KNOB.x + _d.x * 0.03, KNOB.y + _d.y * 0.03, KNOB.z + 0.052, 0.016, 0.05, 0.008, _q);
  };
  const setLever = (on: boolean): void => {
    _d.set(0, on ? 0.62 : -0.62, 0.78).normalize();
    _q.setFromUnitVectors(Y1, _d);
    put(lever, LEVER.x, LEVER.y + _d.y * 0.04, LEVER.z + _d.z * 0.04, 0.034, 0.08, 0.034, _q);
  };
  const setNeedle = (current: number): void => {
    const a = ((-50 + 100 * Math.max(0, Math.min(1.05, current))) * Math.PI) / 180;
    _d.set(Math.sin(a), Math.cos(a), 0);
    _q.setFromUnitVectors(Y1, _d);
    put(needle, NEEDLE.x + _d.x * 0.06, NEEDLE.y + _d.y * 0.06, NEEDLE.z + 0.006, 0.012, 0.12, 0.006, _q);
  };

  // ---- the screen ----
  const canvas = document.createElement('canvas');
  canvas.width = 894;
  canvas.height = 507;
  const c = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.27, 0.72), screenMat);
  screen.position.set(0.835, 1.88, -1.155);
  object.add(screen);

  // The station's title lies over the top left of the screen while the experiment runs, so that corner is
  // left dark: the three meters are at the top right, the table and the half-equations below.
  const draw = (view: PlatingView): void => {
    const W = canvas.width;
    const H = canvas.height;
    c.fillStyle = '#0b1020';
    c.fillRect(0, 0, W, H);
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    const meters: [string, string][] = [['AMMETER', `${view.ammeter.toFixed(2)} A`], ['STOP-CLOCK', `${view.minutes} min`], ['BALANCE', view.balance === null ? '– – –' : `${view.balance.toFixed(2)} g`]];
    meters.forEach(([name, value], i) => {
      const x = 336 + i * 186;
      c.fillStyle = '#9fb0d0';
      c.font = `600 18px ${BODY}`;
      c.fillText(name, x, 20);
      c.fillStyle = '#ffffff';
      c.font = `700 37px ${FONT}`;
      c.fillText(value, x, 54);
    });
    c.fillStyle = '#b9c6e2';
    c.font = `600 21px ${BODY}`;
    c.fillText('The clock is speeded up: 1 s here is 1 min.', 336, 92);
    c.fillText('Model: about 0.010 g of copper a minute at 0.50 A.', 336, 118);
    // the table of results
    const cols = [16, 110, 214, 318, 600];
    c.fillStyle = purple;
    c.fillRect(8, 136, W - 16, 28);
    c.fillStyle = '#ffffff';
    c.font = `700 20px ${BODY}`;
    ['after', 'current', 'time', 'mass of key / g', 'mass of copper strip / g'].forEach((t, i) => c.fillText(t, cols[i], 151));
    c.font = `600 22px ${BODY}`;
    view.rows.forEach((row, i) => {
      const y = 182 + i * 28;
      [row.label, row.current, row.time, row.key, row.strip].forEach((t, k) => c.fillText(t, cols[k], y));
    });
    // the half-equations, and beside them what the arrows are
    const halves: [string, string][] = [
      [`Cathode (−)${view.cathode}: Cu²⁺(aq) + 2e⁻ → Cu(s)`, 'reduction: copper(II) ions gain electrons'],
      [`Copper anode (+)${view.anode}: Cu(s) → Cu²⁺(aq) + 2e⁻`, 'oxidation: copper atoms lose electrons'],
    ];
    halves.forEach(([equation, words], i) => {
      c.fillStyle = '#ffd9a0';
      c.font = `700 22px ${BODY}`;
      c.fillText(equation, 16, 276 + i * 52);
      c.fillStyle = '#d9c7a4';
      c.font = `600 20px ${BODY}`;
      c.fillText(words, 34, 300 + i * 52);
    });
    if (view.arrows) {
      const key: [string, string][] = [['#ffd23f', 'electrons, in the wires'], ['#ff8a3c', 'Cu²⁺ ions'], ['#ffffff', 'SO₄²⁻ ions']];
      c.font = `600 20px ${BODY}`;
      key.forEach(([colour, name], i) => {
        c.fillStyle = colour;
        c.fillText(`➜ ${name}`, 650, 276 + i * 26);
      });
    }
    c.fillStyle = '#141b33';
    c.fillRect(0, 386, W, H - 386);
    c.fillStyle = '#ffe9a8';
    c.font = `600 23px ${BODY}`;
    wrap(c, view.message, 16, 406, W - 32, 28, 4);
    screenMap.needsUpdate = true;
  };

  // ---- the arrows: made for the experiment, freed after it ----
  let arrows: THREE.InstancedMesh | null = null;
  const ARROWS = 9;
  const effects = (on: boolean): void => {
    if (on && !arrows) {
      const shaft = place(new THREE.CylinderGeometry(0.16, 0.16, 0.6, 8), 0, -0.2, 0);
      const head = place(new THREE.ConeGeometry(0.42, 0.4, 10), 0, 0.3, 0);
      const geo = merge([shaft, head]);
      shaft.dispose();
      head.dispose();
      arrows = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), ARROWS);
      arrows.frustumCulled = false;
      arrows.renderOrder = 5;
      arrows.castShadow = false;
      const colours = [0xffd23f, 0xffd23f, 0xffd23f, 0xffd23f, 0xff8a3c, 0xff8a3c, 0xff8a3c, 0xffffff, 0xffffff];
      _m.makeScale(0, 0, 0);
      colours.forEach((col, i) => {
        arrows!.setColorAt(i, _c.set(col));
        arrows!.setMatrixAt(i, _m);
      });
      object.add(arrows);
    } else if (!on && arrows) {
      arrows.removeFromParent();
      arrows.geometry.dispose();
      (arrows.material as THREE.Material).dispose();
      arrows.dispose();
      arrows = null;
    }
  };
  const arrow = (i: number, at: THREE.Vector3, dir: THREE.Vector3, size: number): void => {
    if (!arrows) return;
    _q.setFromUnitVectors(Y1, dir);
    _m.compose(at, _q, _s.set(size, size, size));
    arrows.setMatrixAt(i, _m);
    arrows.instanceMatrix.needsUpdate = true;
  };
  const setArrows = (spec: ArrowSpec | null, t: number): void => {
    if (!arrows) return;
    if (!spec) {
      _m.makeScale(0, 0, 0);
      for (let i = 0; i < ARROWS; i++) arrows.setMatrixAt(i, _m);
      arrows.instanceMatrix.needsUpdate = true;
      return;
    }
    // electrons: out along one lead from the supply to its clip, and back along the other from its clip to the supply
    (['red', 'black'] as LeadId[]).forEach((lead, k) => {
      const outward = lead === spec.outward;
      for (let i = 0; i < 2; i++) {
        const phase = (t * 0.35 + i * 0.5) % 1;
        const u = outward ? 0.12 + phase * 0.76 : 0.88 - phase * 0.76;
        along(lead, u, _a);
        along(lead, u + (outward ? 0.02 : -0.02), _b);
        _d.subVectors(_b, _a).normalize();
        _a.z += 0.03;
        arrow(k * 2 + i, _a, _d, 0.1);
      }
    });
    // ions in the solution, between the two electrodes
    const lo = SX + 0.07;
    const hi = KX - 0.07;
    for (let i = 0; i < 5; i++) {
      const cation = i < 3;
      const dir = cation ? spec.cations : spec.anions;
      const phase = (t * 0.3 + i * 0.37) % 1;
      const x = dir > 0 ? lo + (hi - lo) * phase : hi - (hi - lo) * phase;
      const y = TOP + (cation ? [0.075, 0.165, 0.255][i] : [0.12, 0.21][i - 3]);
      arrow(4 + i, _a.set(x, y, ZA + 0.1), _d.set(dir, 0, 0), 0.085);
    }
  };

  // ---- as the visitor finds it ----
  const hookSpot: Record<ElectrodeId, { x: number; y: number }> = { strip: { x: SX, y: HOOK_Y }, key: { x: KX, y: HOOK_Y } };
  const hangSpot: Record<ElectrodeId, { x: number; y: number }> = { strip: { x: SX, y: HANG_Y }, key: { x: KX, y: HANG_Y } };
  // lying on the pan, an electrode's top is to the left and it reaches to the right
  const panSpot: Record<ElectrodeId, { x: number; y: number }> = { strip: { x: BAL.x - STRIP_LEN / 2, y: BAL.y + 0.012 }, key: { x: BAL.x - 0.52, y: BAL.y + 0.02 } };
  setBeakers(0);
  setClip('red', PARK.red.x, PARK.red.y, 1);
  setClip('black', PARK.black.x, PARK.black.y, 1);
  setElectrode('strip', SX, HANG_Y, 0);
  setElectrode('key', KX, HANG_Y, 0);
  setKnob(-60);
  setLever(false);
  setNeedle(0);
  solids.instanceColor!.needsUpdate = true;
  draw({ ammeter: 0, minutes: 0, balance: null, rows: [], cathode: '', anode: '', arrows: false, message: 'Electroplating bench: the screen shows the ammeter, the stop-clock, the balance and the table of results.' });

  const rig: PlatingRig = {
    grips: { clips: clipGrips, knob: knobGrip, lever: leverGrip, electrodes: electrodeGrips, beaker: beakerGrip, card: cardGrip },
    plane: () => {
      object.updateWorldMatrix(true, false);
      return { point: new THREE.Vector3(0, TOP, ZA).applyMatrix4(object.matrixWorld), normal: new THREE.Vector3(0, 0, 1).transformDirection(object.matrixWorld) };
    },
    toLocal: (p) => object.worldToLocal(p),
    knobAxis: () => {
      object.updateWorldMatrix(true, false);
      return { centre: new THREE.Vector3(KNOB.x, KNOB.y, KNOB.z).applyMatrix4(object.matrixWorld), axis: new THREE.Vector3(0, 0, 1).transformDirection(object.matrixWorld), zero: new THREE.Vector3(0, 1, 0).transformDirection(object.matrixWorld) };
    },
    spots: { park: PARK, hook: hookSpot, hang: hangSpot, pan: panSpot, panCentre: BAL, cell: CELL, spare: SPARE, lift: 0.34, lever: LEVER },
    setClip,
    setElectrode,
    setCopper,
    setKnob,
    setLever,
    setNeedle,
    setBeakers,
    effects,
    setArrows,
    draw,
  };

  return {
    object,
    rig,
    shot: { position: [0, 1.86, 3.1], target: [0, 1.62, -0.8], fov: 30.5 },
    dispose() {
      effects(false);
      glassGeo.dispose();
      glassMat.dispose();
      solidGeo.dispose();
      solidMat.dispose();
      solids.dispose();
      unseen.dispose();
      for (const g of [...Object.values(clipGrips), ...Object.values(electrodeGrips), knobGrip, leverGrip, beakerGrip, cardGrip]) g.geometry.dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
