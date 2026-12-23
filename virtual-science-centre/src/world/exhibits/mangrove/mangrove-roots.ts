// The osmosis bench: a work bench at the edge of the boardwalk, with the prop roots behind it. On it are a
// tile with three fresh potato strips and a pair of tongs, three beakers (distilled water, a dilute sugar
// solution with the same water potential as the cell sap, seawater), a dish in front of each beaker, and a
// balance with a ruler along its pan. Above each beaker is an arrow to turn, and above those a screen with a
// model picture of the potato cells in each liquid and a table of results.
// Built around its own origin: the visitor stands on the +z side; the mud and the roots are behind, at -z.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BEAKERS, LIQUID, type Beaker, type Flow } from '../../../stations/sims/mangrove/mangrove-roots.model';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts, makeScreen, partMaterial } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { Loose, type Piece } from '../../mangrove/loose';

/** Where things are on the bench, in the exhibit's own space (metres). */
export const BENCH = {
  /** the height of the bench top */
  top: 0.92,
  /** a fresh strip: 100 mm long, drawn 11 mm thick */
  strip: 0.1,
  /** the tile the strips are cut on */
  tile: { x: -0.68, z: -0.34 },
  /** the beakers, by their middles */
  beakers: { water: -0.38, equal: -0.11, sea: 0.16 } as Record<Beaker, number>,
  beakerZ: -0.52,
  dishZ: -0.37,
  /** the balance: the left end of a strip on its pan lies at the ruler's zero */
  balance: { x: 0.54, z: -0.42, zero: 0.47, pan: 0.99 },
  /** the plane the tongs move in while a strip is carried */
  carryZ: -0.4,
  /** the arrows above the beakers */
  dialY: 1.175,
  panelZ: -0.78,
} as const;

const LIQUID_TINT: Record<Beaker, number> = { water: 0xcfe6f2, equal: 0xe9e2b8, sea: 0x9fd0c4 };
const NAME_TINT: Record<Beaker, string> = { water: '#2f6f9a', equal: '#8a6d1c', sea: '#1f7a68' };

/** what the screen shows for one beaker */
export interface CellView {
  /** false until a strip is in the beaker */
  present: boolean;
  /** how far the cells have changed: +1 fully turgid, 0 as cut, -1 fully plasmolysed */
  change: number;
  /** the net movement of water molecules, drawn once the student has it right; null draws no arrows */
  flow: Flow | null;
  /** the line under the picture */
  caption: string;
}
export interface ScreenView {
  cells: Record<Beaker, CellView>;
  /** the table: a row for each strip that has been measured */
  rows: Record<Beaker, { length: string; mass: string; change: string } | null>;
  start: { length: string; mass: string };
  /** what the balance and the ruler read now */
  pan: string;
}

export interface RootsRig {
  /** the exhibit itself: every position below is in its space */
  root: THREE.Object3D;
  /** what to take hold of: an unseen box that follows each strip, and one over each arrow */
  grips: THREE.Object3D[];
  dials: Record<Beaker, THREE.Object3D>;
  /** strip i by its middle: its lean (turn about z), its length as a ratio of a fresh strip, and how far its ends droop */
  setStrip(i: number, x: number, y: number, z: number, lean: number, ratio: number, sag: number): void;
  /** the tongs, by their tips; `parked` lays them on the bench beside the tile */
  setTongs(parked: boolean, x?: number, y?: number, z?: number): void;
  /** a beaker's arrow: 0 points right, a quarter turn anticlockwise points up */
  setDial(b: Beaker, angle: number): void;
  draw(view: ScreenView): void;
}

/** The screen's picture when nobody is at the bench. */
export const IDLE_VIEW: ScreenView = {
  cells: {
    water: { present: false, change: 0, flow: null, caption: '' },
    equal: { present: false, change: 0, flow: null, caption: '' },
    sea: { present: false, change: 0, flow: null, caption: '' },
  },
  rows: { water: null, equal: null, sea: null },
  start: { length: '100 mm', mass: '10.0 g' },
  pan: '',
};

/** A model picture of four potato cells, in a box w by h pixels with its corner at (x, y). */
function cells(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, view: CellView): void {
  const cw = w / 2;
  const ch = h / 2;
  const turgid = Math.max(0, view.change);
  const shrunk = Math.max(0, -view.change);
  for (let i = 0; i < 4; i++) {
    const cx = x + (i % 2) * cw;
    const cy = y + Math.floor(i / 2) * ch;
    // the cell wall
    c.lineWidth = 6;
    c.strokeStyle = '#3d6b2c';
    c.fillStyle = '#eef6f8';
    c.beginPath();
    c.roundRect(cx + 5, cy + 5, cw - 10, ch - 10, 7);
    c.fill();
    c.stroke();
    // the cytoplasm inside the cell membrane: pressed against the wall, or shrunk away from it
    const gap = 9 + shrunk * cw * 0.17;
    const gapY = 9 + shrunk * ch * 0.14;
    c.fillStyle = '#b5dc93';
    c.strokeStyle = '#4d8f37';
    c.lineWidth = 2.5;
    c.beginPath();
    c.roundRect(cx + gap, cy + gapY, cw - gap * 2, ch - gapY * 2, 8 + shrunk * 26);
    c.fill();
    c.stroke();
    // the vacuole: swollen in a turgid cell, small in a plasmolysed one
    const rim = 13 - turgid * 7 + shrunk * 3;
    c.fillStyle = '#cfdcf6';
    c.beginPath();
    c.roundRect(cx + gap + rim, cy + gapY + rim, cw - (gap + rim) * 2, ch - (gapY + rim) * 2, 8 + shrunk * 20);
    c.fill();
    // the nucleus
    c.fillStyle = '#3f7a37';
    c.beginPath();
    c.arc(cx + gap + rim * 0.5 + 4, cy + gapY + rim * 0.5 + 4, 5, 0, Math.PI * 2);
    c.fill();
  }
  if (!view.flow) return;
  // the net movement of water molecules
  c.strokeStyle = c.fillStyle = '#1565c0';
  c.lineWidth = 6;
  const arrow = (ax: number, ay: number, bx: number, by: number) => {
    const a = Math.atan2(by - ay, bx - ax);
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx - Math.cos(a) * 8, by - Math.sin(a) * 8);
    c.stroke();
    c.beginPath();
    c.moveTo(bx, by);
    c.lineTo(bx - Math.cos(a - 0.5) * 17, by - Math.sin(a - 0.5) * 17);
    c.lineTo(bx - Math.cos(a + 0.5) * 17, by - Math.sin(a + 0.5) * 17);
    c.fill();
  };
  const mx = x + w / 2;
  const my = y + h / 2;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const ox = mx + sx * (w / 2 + 4);
    const oy = my + sy * ch * 0.5;
    const ix = mx + sx * cw * 0.5;
    if (view.flow === 'in') arrow(ox, oy, ix, oy);
    else if (view.flow === 'out') arrow(ix, oy, ox, oy);
    else {
      // as many water molecules go in as come out
      arrow(ox, oy - 9, ox - sx * 34, oy - 9);
      arrow(ox - sx * 34, oy + 9, ox, oy + 9);
    }
  }
}

export function build(kit: ExhibitKit): Exhibit<RootsRig> {
  const object = new THREE.Group();
  const B = BENCH;
  const T = B.top;

  /* ---- what never moves ---- */
  // the bench
  kit.timber.box(1.86, 0.06, 0.72, 0, T - 0.03, -0.46, 0x8a7352);
  for (const x of [-0.86, 0.86]) for (const z of [-0.76, -0.16]) kit.timber.box(0.09, T - 0.06, 0.09, x, (T - 0.06) / 2, z, 0x6b583f);
  kit.timber.box(1.72, 0.2, 0.04, 0, T - 0.17, -0.12, 0x6b583f);
  kit.timber.box(1.72, 0.05, 0.5, 0, 0.3, -0.46, 0x6b583f);
  kit.colliders.push(boxCollider(0, 0.75, -0.48, 1.9, 1.5, 0.76));
  // the board behind, with the arrows and the screen
  kit.paint.box(1.72, 0.78, 0.04, 0, T + 0.39, B.panelZ - 0.03, 0x30463a);
  for (const x of [-0.89, 0.89]) kit.timber.box(0.08, 1.78, 0.08, x, 0.89, B.panelZ - 0.03, 0x7b674b);
  kit.timber.box(1.9, 0.08, 0.12, 0, 1.75, B.panelZ - 0.03, 0x6b583f);
  // the boardwalk's rail carried on to either side, so nobody steps off into the mud
  for (const k of [-1, 1]) {
    kit.timber.box(0.1, 1.1, 0.1, k * 1.82, 0.55, -0.82, 0x7b674b);
    kit.timber.box(0.98, 0.06, 0.14, k * 1.38, 1.12, -0.82, 0x8a7352);
    for (const y of [0.74, 0.36]) kit.timber.box(0.94, 0.07, 0.05, k * 1.38, y, -0.82, 0x7b674b);
  }
  kit.colliders.push(boxCollider(0, 0.75, -0.82, 3.86, 1.5, 0.16));
  // the tile and the dishes
  kit.paint.box(0.2, 0.012, 0.2, B.tile.x, T + 0.006, B.tile.z, 0xf1efe6);
  for (const b of BEAKERS) kit.paint.cyl(0.07, 0.055, 0.012, B.beakers[b], T, B.dishZ, 0xf1efe6, 16);
  // the balance, with the ruler along the front of its pan
  kit.paint.box(0.32, 0.05, 0.26, B.balance.x, T + 0.025, B.balance.z, 0xe7e9ea);
  kit.steel.box(0.26, 0.012, 0.11, B.balance.x, T + 0.059, B.balance.z - 0.02, 0xc9d0d4);
  kit.steel.cyl(0.02, 0.02, 0.012, B.balance.x, T + 0.047, B.balance.z - 0.02, 0x8f989e, 10);
  kit.plates.add(
    0.16,
    0.036,
    [B.balance.zero + 0.07, T + 0.066, B.balance.z + 0.062],
    (c, w, h) => {
      c.fillStyle = '#f4e9a8';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#1f2a1c';
      c.textAlign = 'center';
      c.textBaseline = 'bottom';
      c.font = `700 ${Math.round(h * 0.46)}px ${BODY}`;
      // 0 to 140 mm along 0.14 m of the plate, from 0.01 m in
      for (let mm = 0; mm <= 140; mm += 5) {
        const x = (w * (0.01 + mm / 1000)) / 0.16;
        c.fillRect(x - 1, 0, 2, h * (mm % 10 ? 0.22 : 0.4));
        if (mm % 20 === 0) c.fillText(String(mm), x, h);
      }
    },
    { rx: -1.05, px: 1500 },
  );
  // the names on the beakers and on the bench front
  kit.plates.add(1.7, 0.16, [0, T - 0.17, -0.098], (c, w, h) => {
    c.fillStyle = '#f4efdf';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = `800 ${Math.round(h * 0.5)}px ${FONT}`;
    c.fillText('OSMOSIS: POTATO STRIPS IN THREE LIQUIDS', w * 0.015, h * 0.5);
    c.textAlign = 'right';
    c.font = `600 ${Math.round(h * 0.34)}px ${BODY}`;
    c.fillStyle = '#ffd66b';
    c.fillText('40 minutes pass in 6 seconds', w * 0.985, h * 0.52);
  });
  // an arrow plate above each beaker: which way did the water molecules move, overall?
  for (const b of BEAKERS)
    kit.plates.add(
      0.26,
      0.19,
      [B.beakers[b], B.dialY + 0.015, B.panelZ - 0.008],
      (c, w, h) => {
        c.fillStyle = '#f4efdf';
        c.beginPath();
        c.roundRect(0, 0, w, h, h * 0.06);
        c.fill();
        c.fillStyle = NAME_TINT[b];
        c.fillRect(0, 0, w, h * 0.21);
        c.fillStyle = '#ffffff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = `800 ${Math.round(h * 0.15)}px ${FONT}`;
        c.fillText(LIQUID[b], w / 2, h * 0.11, w * 0.94);
        const my = h * (0.11 / 0.19);
        // a cell on the left, the liquid on the right
        c.strokeStyle = '#3d6b2c';
        c.lineWidth = h * 0.022;
        c.fillStyle = '#b5dc93';
        c.beginPath();
        c.roundRect(w * 0.05, my - h * 0.11, w * 0.2, h * 0.22, h * 0.03);
        c.fill();
        c.stroke();
        c.fillStyle = '#9cc4e8';
        c.beginPath();
        c.moveTo(w * 0.85, my - h * 0.14);
        c.quadraticCurveTo(w * 0.97, my + h * 0.06, w * 0.85, my + h * 0.11);
        c.quadraticCurveTo(w * 0.73, my + h * 0.06, w * 0.85, my - h * 0.14);
        c.fill();
        c.fillStyle = '#1f2a1c';
        c.font = `700 ${Math.round(h * 0.115)}px ${BODY}`;
        c.fillText('cell', w * 0.15, h * 0.91);
        c.fillText('liquid', w * 0.85, h * 0.91);
        c.fillText('no net movement', w / 2, h * 0.29, w * 0.7);
        // the hub the arrow turns on
        c.fillStyle = '#d9d3bf';
        c.beginPath();
        c.arc(w / 2, my, h * 0.19, 0, Math.PI * 2);
        c.fill();
      },
      { px: 900 },
    );

  /* ---- glass and liquids: one clear mesh ---- */
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  const glassParts: Piece[] = [];
  for (const b of BEAKERS) {
    glassParts.push([place(new THREE.CylinderGeometry(0.06, 0.06, 0.15, 20, 1, true), B.beakers[b], T + 0.075, B.beakerZ), 0xf2fbff]);
    glassParts.push([place(new THREE.CylinderGeometry(0.056, 0.056, 0.11, 20), B.beakers[b], T + 0.057, B.beakerZ), LIQUID_TINT[b]]);
  }
  const glass = new Loose([glassParts], glassMat).mesh;
  glass.renderOrder = 2;
  object.add(glass);

  /* ---- what moves: the strips, the tongs and the arrows, as one mesh ---- */
  const partMat = partMaterial(0.55);
  const half = (): Piece => [new THREE.BoxGeometry(B.strip / 2, 0.011, 0.011).translate(B.strip / 4, 0, 0), 0xe9d79a];
  const parts: Piece[][] = [];
  for (let i = 0; i < 3; i++) parts.push([half()], [half()]);
  // the tongs: two steel arms that meet above the tips
  parts.push([
    [place(new THREE.BoxGeometry(0.007, 0.17, 0.012), -0.011, 0.085, 0, 0, 0, -0.1), 0xaab3b9],
    [place(new THREE.BoxGeometry(0.007, 0.17, 0.012), 0.011, 0.085, 0, 0, 0, 0.1), 0xaab3b9],
    [place(new THREE.BoxGeometry(0.03, 0.02, 0.014), 0, 0.172, 0), 0x7d868c],
  ]);
  for (let i = 0; i < 3; i++)
    parts.push([
      [place(new THREE.BoxGeometry(0.05, 0.016, 0.008), 0.012, 0, 0), 0x1565c0],
      [place(new THREE.ConeGeometry(0.02, 0.034, 3), 0.052, 0, 0, 0, 0, -Math.PI / 2), 0x1565c0],
      [place(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10), 0, 0, 0, Math.PI / 2, 0, 0), 0x30363d],
    ]);
  const loose = new Loose(parts, partMat);
  object.add(loose.mesh);
  const TONGS = 6;
  const DIAL = 7;

  const ghosts = new Ghosts();
  const grips = [0, 1, 2].map(() => ghosts.make(0.15, 0.1, 0.09, object));
  const dials = {} as Record<Beaker, THREE.Object3D>;
  for (const b of BEAKERS) dials[b] = ghosts.make(0.2, 0.15, 0.04, object, B.beakers[b], B.dialY, B.panelZ + 0.01);

  /* ---- the screen ---- */
  const screen = makeScreen(1200, 350, 1.2, 0.35);
  screen.mesh.position.set(0.11, 1.47, B.panelZ - 0.006);
  object.add(screen.mesh);
  const draw = (view: ScreenView) => {
    const { c, w, h } = screen;
    c.fillStyle = '#10201a';
    c.fillRect(0, 0, w, h);
    c.textBaseline = 'middle';
    BEAKERS.forEach((b, i) => {
      // each picture sits above its beaker: the screen is 1.2 m wide and starts 0.49 m left of the middle
      const mid = ((B.beakers[b] - 0.11 + 0.6) / 1.2) * w;
      const x = mid - 126;
      c.fillStyle = NAME_TINT[b];
      c.fillRect(x, 8, 252, 46);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.font = `800 27px ${FONT}`;
      c.fillText(`In ${i === 0 ? 'distilled water' : i === 1 ? 'sugar solution' : 'seawater'}`, mid, 32, 244);
      const v = view.cells[b];
      if (!v.present) {
        c.fillStyle = '#1c332a';
        c.fillRect(x, 58, 252, 284);
        c.fillStyle = '#8fb3a3';
        c.font = `600 27px ${BODY}`;
        c.fillText('No strip yet', mid, 200);
        return;
      }
      c.fillStyle = '#dcebf0';
      c.fillRect(x, 58, 252, 284);
      cells(c, x + 40, 62, 172, 226, v);
      c.fillStyle = '#10201a';
      c.font = `700 28px ${BODY}`;
      c.fillText(v.caption, mid, 317, 246);
    });
    // the table of results
    const x0 = 818;
    c.fillStyle = '#f4efdf';
    c.fillRect(x0, 8, w - x0 - 8, h - 16);
    c.fillStyle = '#1f2a1c';
    c.textAlign = 'left';
    c.font = `800 26px ${FONT}`;
    c.fillText('RESULTS (model values)', x0 + 12, 31, 350);
    const col = [x0 + 12, x0 + 132, x0 + 232, x0 + 312];
    // what the columns are: the last one is the change in mass, not in length
    c.fillStyle = '#5b6577';
    c.font = `700 18px ${BODY}`;
    c.fillText('length', col[1], 62, 96);
    c.fillText('mass', col[2], 62, 76);
    c.fillText('of mass', col[3], 70, 62);
    c.fillText('change', col[3], 52, 62);
    c.font = `700 25px ${BODY}`;
    const line = (y: number, name: string, colour: string, l: string, m: string, ch: string) => {
      c.fillStyle = colour;
      c.fillText(name, col[0], y, 116);
      c.fillStyle = '#1f2a1c';
      c.fillText(l, col[1], y, 96);
      c.fillText(m, col[2], y, 76);
      c.fillText(ch, col[3], y, 56);
    };
    line(98, 'Start', '#5b6577', view.start.length, view.start.mass, '');
    BEAKERS.forEach((b, i) => {
      const r = view.rows[b];
      line(136 + i * 38, ['Distilled', 'Sugar', 'Seawater'][i], NAME_TINT[b], r ? r.length : '…', r ? r.mass : '…', r ? r.change : '');
    });
    c.fillStyle = '#10201a';
    c.fillRect(x0 + 10, 240, w - x0 - 28, 94);
    c.fillStyle = '#7fe0a0';
    c.font = `700 22px ${BODY}`;
    c.fillText('BALANCE AND RULER', x0 + 22, 262);
    c.font = `800 38px ${FONT}`;
    c.fillText(view.pan || 'nothing on it', x0 + 22, 302, 336);
    screen.changed();
  };
  draw(IDLE_VIEW);

  const setStrip = (i: number, x: number, y: number, z: number, lean: number, ratio: number, sag: number) => {
    const thick = 1 + (ratio - 1) * 0.6;
    loose.put(i * 2, x, y, z, 0, 0, lean - sag, ratio, thick, thick);
    loose.put(i * 2 + 1, x, y, z, 0, 0, lean + Math.PI + sag, ratio, thick, thick);
    grips[i].position.set(x, y + 0.02, z);
  };
  const setTongs = (parked: boolean, x = 0, y = 0, z = 0) => {
    if (parked) loose.put(TONGS, B.tile.x + 0.09, T + 0.008, B.tile.z + 0.16, 0, 0, Math.PI / 2);
    else loose.put(TONGS, x, y, z);
  };
  for (let i = 0; i < 3; i++) setStrip(i, B.tile.x, T + 0.018, B.tile.z - 0.05 + i * 0.05, 0, 1, 0);
  setTongs(true);
  BEAKERS.forEach((b, i) => loose.put(DIAL + i, B.beakers[b], B.dialY, B.panelZ + 0.004, 0, 0, -Math.PI / 2));

  return {
    object,
    rig: {
      root: object,
      grips,
      dials,
      setStrip,
      setTongs,
      setDial: (b, angle) => loose.put(DIAL + BEAKERS.indexOf(b), B.beakers[b], B.dialY, B.panelZ + 0.004, 0, 0, angle),
      draw,
    },
    shot: { position: [0.02, 1.3, 1.5], target: [0.02, 1.295, B.panelZ], fov: 40 },
    dispose() {
      ghosts.dispose();
      loose.dispose();
      glass.geometry.dispose();
      glassMat.dispose();
      partMat.dispose();
      screen.dispose();
    },
  };
}
