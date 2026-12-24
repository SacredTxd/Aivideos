// The dialysis machine beside the kidney window. From the left along the bench: a model arm on a rest with two ports,
// the red line (blood to the machine) and the blue line (blood back to the arm) waiting on their pegs, a roller
// pump with a hand wheel, a lever that sets which way the dialysis fluid flows, a clear tank with the coiled
// tubing in it, a holder for one bottle of dialysis fluid and a rack of three bottles.
// The board behind is one painted picture: the wall of the tubing magnified in five lanes (one for each kind of
// particle), and what the blood holds on its way in and on its way back. Everything that moves is one mesh.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { DIALYSIS } from '../../../stations/data/body/body-dialysis';
import { BLOOD, BOTTLES, FLUIDS, KINDS, LINES, SOLUTES, net, passes, percentRemoved, type Bottle, type Flow, type Kind, type Line, type Solute } from '../../../stations/sims/body/body-dialysis.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { Movers, grip, makeScreen } from './body-enzymes';
import { fitText } from '../../../core/lettering';

export const BENCH_TOP = 0.99;
const TOP = BENCH_TOP;
/** the planes the lines, the lever and the bottles are carried in */
export const LINE_Z = -0.42;
export const LEVER_Z = -0.26;
export const BOTTLE_Z = -0.4;
const BOARD = { w: 2.96, h: 1.42, y: 1.72, z: -0.605 } as const;
const PORT: Record<Line, { x: number; y: number }> = { red: { x: -1.0, y: TOP + 0.195 }, blue: { x: -1.2, y: TOP + 0.195 } };
const PEG: Record<Line, { x: number; y: number }> = { red: { x: -0.82, y: TOP + 0.05 }, blue: { x: -0.7, y: TOP + 0.05 } };
/** where each line leaves the machine */
const MACHINE: Record<Line, THREE.Vector3> = { red: new THREE.Vector3(-0.57, TOP + 0.22, -0.44), blue: new THREE.Vector3(-0.57, TOP + 0.07, -0.44) };
const WHEEL = { x: -0.42, y: TOP + 0.2, z: -0.36, r: 0.12 } as const;
/** the lever's foot, and how far it leans each way, in radians: it must stay clear of the pump wheel */
const PIVOT = { x: -0.06, y: TOP + 0.04, lean: 0.45 } as const;
const COIL = { x0: 0.12, x1: 0.68, y: TOP + 0.21, z: -0.45 } as const;
const HOLDER = { x: 0.92, y: TOP + 0.05 } as const;
const RACK: Record<Bottle, number> = { A: 1.09, B: 1.24, C: 1.39 };
const LINE_COLOURS: Record<Line, number> = { red: 0xc43c3c, blue: 0x3d6fd9 };
export const BOTTLE_COLOURS: Record<Bottle, number> = { A: 0x3d8fd9, B: 0x2f9e62, C: 0xd98a2b };
const BOTTLE_LIQUID: Record<Bottle, number> = { A: 0xd8ecf8, B: 0xcdeed6, C: 0xf3e2b3 };
const INK = '#14213a';
const css = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;
/** numbers as the board shows them: at most one decimal place */
export const shown = (v: number): string => `${Math.round(v * 10) / 10}`;

export const KIND_NAMES: Record<Kind, string> = { urea: 'urea', glucose: 'glucose', salts: 'mineral salts', protein: 'protein', cell: 'red blood cell' };
export const FLUID_SAYS: Record<Bottle, string> = {
  A: 'pure water',
  B: 'glucose and mineral salts as in healthy blood, no urea',
  C: 'as B, but with as much urea as the blood',
};
/** one dot in a lane stands for this many units */
const DOT: Record<Solute, number> = { urea: 5, glucose: 1, salts: 2 };

export interface PanelView {
  bottle: Bottle | null;
  flow: Flow;
  /** how far the blood is through its pass, 0 to 1 */
  progress: number;
  /** blood is moving through the tubing just now */
  flowing: boolean;
  /** what goes back to the arm, once a pass is finished */
  back: Record<Solute, number> | null;
  verdict: string;
  tone: 'good' | 'bad' | 'plain';
  looked: Record<Kind, boolean>;
  selected: Kind | null;
}

export interface DialysisRig {
  root: THREE.Object3D;
  grips: Record<Line | Bottle | 'wheel' | 'lever', THREE.Object3D> & { lanes: THREE.Object3D[] };
  /** the middle of the pump wheel, its axis (towards the visitor) and the direction of angle zero, in world space */
  axis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** places in the exhibit's own space */
  pegAt(line: Line, out: THREE.Vector3): THREE.Vector3;
  portAt(line: Line, out: THREE.Vector3): THREE.Vector3;
  bottleHome(bottle: Bottle, out: THREE.Vector3): THREE.Vector3;
  holderAt(out: THREE.Vector3): THREE.Vector3;
  leverAt(k: number, out: THREE.Vector3): THREE.Vector3;
  wheelAt(out: THREE.Vector3): THREE.Vector3;
  /** the port a connector let go at this point would go on, or null; and is a bottle let go here over the holder? */
  portNear(x: number, y: number): Line | null;
  holderNear(x: number, y: number): boolean;
  /** how far over the lever is for a hand at this x: -1 (left, opposite ways) to 1 (right, the same way) */
  leverFor(x: number): number;
  setConnector(line: Line, p: THREE.Vector3): void;
  setWheel(angle: number): void;
  setLever(k: number): void;
  setBottle(bottle: Bottle, p: THREE.Vector3): void;
  /** the arrow over the tank that shows which way the fluid flows; hidden when no bottle is in the holder */
  setFluidArrow(flow: Flow, show: boolean): void;
  draw(view: PanelView, time: number): void;
  /** everything back where it stands before anyone touches it */
  reset(): void;
  toWorld(local: THREE.Vector3, out: THREE.Vector3): THREE.Vector3;
  setLive(on: boolean): void;
}

class Helix extends THREE.Curve<THREE.Vector3> {
  override getPoint(t: number, out = new THREE.Vector3()): THREE.Vector3 {
    const a = t * Math.PI * 2 * 7;
    return out.set(COIL.x0 + t * (COIL.x1 - COIL.x0), COIL.y + Math.sin(a) * 0.1, COIL.z + Math.cos(a) * 0.08);
  }
}

/** A flat arrow that points along +x, with its middle at the origin. */
function arrow(length: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const l = length / 2;
  s.moveTo(-l, -0.014);
  s.lineTo(l - 0.07, -0.014);
  s.lineTo(l - 0.07, -0.04);
  s.lineTo(l, 0);
  s.lineTo(l - 0.07, 0.04);
  s.lineTo(l - 0.07, 0.014);
  s.lineTo(-l, 0.014);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: false });
}

export function build(kit: ExhibitKit): Exhibit<DialysisRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.0, 0.95, 0.62, 0, 0.475, -0.54, 0x3f6f8f);
  kit.steel.box(3.06, 0.04, 0.68, 0, 0.97, -0.54, 0x2a2f38);
  kit.paint.box(3.0, 1.46, 0.06, 0, BOARD.y, -0.64, 0xf4efe6);
  kit.colliders.push(boxCollider(0, 1.25, -0.54, 3.06, 2.5, 0.7));
  // the model arm on its rest: a plain training model, with a port for each line
  kit.paint.box(0.66, 0.06, 0.2, -1.12, TOP + 0.03, LINE_Z, 0x2f7f86);
  kit.paint.add(new THREE.CapsuleGeometry(0.055, 0.4, 4, 10).rotateZ(Math.PI / 2).translate(-1.08, TOP + 0.115, LINE_Z), 0xd9cdbd, 'keep');
  kit.paint.add(new THREE.SphereGeometry(0.06, 10, 6).scale(1.35, 0.55, 0.95).translate(-1.38, TOP + 0.1, LINE_Z), 0xd9cdbd, 'keep');
  for (const l of LINES) {
    kit.steel.cyl(0.032, 0.032, 0.03, PORT[l].x, PORT[l].y - 0.015, LINE_Z, LINE_COLOURS[l], 12);
    kit.steel.cyl(0.018, 0.018, 0.05, PEG[l].x, TOP + 0.025, LINE_Z, 0x59626e, 8);
  }
  // the roller pump, and the tube from it into the tank
  kit.paint.box(0.3, 0.38, 0.2, WHEEL.x, TOP + 0.19, -0.5, 0xe9edf0);
  kit.steel.cyl(0.03, 0.03, 0.06, WHEEL.x, WHEEL.y, -0.385, 0x59626e, 10);
  kit.paint.beam([-0.27, TOP + 0.21, -0.5], [COIL.x0, COIL.y, COIL.z + 0.08], 0.028, 0xb5382d);
  // the lever's foot
  kit.steel.box(0.12, 0.04, 0.08, PIVOT.x, TOP + 0.02, LEVER_Z, 0x59626e);
  // the tank: a back and a floor the colour of the fluid, an open frame, and the long, narrow, coiled tubing
  kit.paint.box(0.72, 0.44, 0.02, 0.4, TOP + 0.22, -0.59, 0xbfe3f2);
  kit.paint.box(0.72, 0.02, 0.3, 0.4, TOP + 0.01, -0.44, 0xa9d3e6);
  for (const x of [0.04, 0.76]) kit.steel.box(0.016, 0.44, 0.016, x, TOP + 0.22, -0.3, 0x59626e);
  kit.steel.box(0.736, 0.016, 0.016, 0.4, TOP + 0.44, -0.3, 0x59626e);
  kit.paint.add(new THREE.TubeGeometry(new Helix(), 98, 0.014, 5, false), 0xb5382d, 'keep');
  // the blood goes through the tubing from the pump's end to the far end, and back to the arm along the bench
  kit.paint.add(arrow(0.34).translate(0.4, TOP + 0.055, -0.33), 0xc43c3c, 'keep');
  kit.paint.beam([COIL.x1, COIL.y, COIL.z + 0.08], [COIL.x1, TOP + 0.07, -0.56], 0.026, 0x3d6fd9);
  kit.paint.beam([COIL.x1, TOP + 0.07, -0.56], [-0.57, TOP + 0.07, -0.56], 0.026, 0x3d6fd9);
  // the holder for one bottle, piped to the tank, and the rack
  kit.steel.cyl(0.075, 0.085, 0.05, HOLDER.x, TOP + 0.025, BOTTLE_Z, 0x59626e, 14);
  kit.steel.beam([HOLDER.x - 0.06, TOP + 0.03, BOTTLE_Z], [0.76, TOP + 0.03, -0.45], 0.026, 0x59626e);
  kit.steel.box(0.46, 0.03, 0.18, RACK.B, TOP + 0.015, BOTTLE_Z, 0x59626e);

  /* ---- the board's picture ---- */
  const screen = makeScreen(BOARD.w, BOARD.h, 1024);
  screen.mesh.position.set(0, BOARD.y, BOARD.z);
  object.add(screen.mesh);
  const g = screen.g;
  const W = screen.w;
  const H = screen.h;
  /** picture x and y for a point of the board, in metres in the exhibit's own space */
  const px = (x: number): number => ((x + BOARD.w / 2) / BOARD.w) * W;
  const py = (y: number): number => ((BOARD.y + BOARD.h / 2 - y) / BOARD.h) * H;
  const LANE = { x0: 14, w: 104, top: 36, blood: 62, wall: 166, fluid: 180, end: 284, bottom: 322 } as const;
  const laneX = (i: number): number => LANE.x0 + i * LANE.w;
  const particle = (kind: Kind, x: number, y: number) => {
    g.beginPath();
    if (kind === 'urea') {
      g.arc(x, y, 5.5, 0, Math.PI * 2);
      g.fillStyle = '#e08a1e';
    } else if (kind === 'glucose') {
      for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos((k * Math.PI) / 3 + Math.PI / 6) * 7.5, y + Math.sin((k * Math.PI) / 3 + Math.PI / 6) * 7.5);
      g.fillStyle = '#2f9e62';
    } else if (kind === 'salts') {
      g.rect(x - 4.5, y - 4.5, 9, 9);
      g.fillStyle = '#3d6fd9';
    } else if (kind === 'protein') {
      g.ellipse(x, y, 20, 14, 0.3, 0, Math.PI * 2);
      g.ellipse(x + 9, y - 8, 10, 8, 0, 0, Math.PI * 2);
      g.fillStyle = '#8e6bd1';
    } else {
      g.ellipse(x, y, 22, 17, 0, 0, Math.PI * 2);
      g.fillStyle = '#c43c3c';
    }
    g.fill();
    if (kind === 'cell') {
      g.beginPath();
      g.ellipse(x, y, 10, 7, 0, 0, Math.PI * 2);
      g.fillStyle = '#a52f2f';
      g.fill();
    }
  };
  /** the dots of one side of a lane, jiggling a little */
  const dots = (kind: Kind, n: number, i: number, top: number, t: number, skip: number) => {
    for (let j = skip; j < n; j++) {
      const row = Math.floor(j / 3);
      const x = laneX(i) + 22 + (j % 3) * 30 + (row % 2) * 6 + Math.sin(t * 1.7 + j * 2.1 + i) * 3.5;
      const y = top + 20 + row * 28 + Math.cos(t * 1.3 + j * 1.3 + i * 2) * 3;
      particle(kind, x, y);
    }
  };
  const draw = (view: PanelView, t: number) => {
    g.fillStyle = '#f4efe6';
    g.fillRect(0, 0, W, H);
    g.textBaseline = 'middle';
    /* left: the wall of the tubing, magnified, one lane for each kind of particle */
    g.textAlign = 'left';
    g.fillStyle = INK;
    g.font = `800 19px ${FONT}`;
    fitText(g, 'THE WALL OF THE TUBING, MAGNIFIED', 16, 19, 400);
    g.textAlign = 'right';
    g.font = `700 14px ${BODY}`;
    g.fillText('tap a lane', 532, 20);
    for (let i = 0; i < KINDS.length; i++) {
      const x = laneX(i);
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.roundRect(x + 1, LANE.top, LANE.w - 2, LANE.bottom - LANE.top, 8);
      g.fill();
      g.fillStyle = '#f6d3d0';
      g.fillRect(x + 3, LANE.blood, LANE.w - 6, LANE.wall - LANE.blood);
      g.fillStyle = view.bottle ? '#d3eaf6' : '#e4e4e4';
      g.fillRect(x + 3, LANE.fluid, LANE.w - 6, LANE.end - LANE.fluid);
      // the membrane, with a pore that small particles fit through
      g.fillStyle = '#7a6a58';
      g.fillRect(x + 3, LANE.wall, LANE.w / 2 - 17, LANE.fluid - LANE.wall);
      g.fillRect(x + LANE.w / 2 + 14, LANE.wall, LANE.w / 2 - 17, LANE.fluid - LANE.wall);
    }
    g.textAlign = 'center';
    g.font = `800 30px ${FONT}`;
    g.fillStyle = 'rgba(181, 56, 45, 0.2)';
    g.fillText('BLOOD', LANE.x0 + LANE.w * 2.5, LANE.blood + 76);
    g.fillStyle = view.bottle ? 'rgba(11, 111, 140, 0.22)' : 'rgba(60, 60, 60, 0.2)';
    g.fillText(view.bottle ? 'DIALYSIS FLUID' : 'NO FLUID YET', LANE.x0 + LANE.w * 2.5, LANE.fluid + 66);
    for (let i = 0; i < KINDS.length; i++) {
      const kind = KINDS[i];
      const x = laneX(i);
      const cx = x + LANE.w / 2;
      const small = kind === 'urea' || kind === 'glucose' || kind === 'salts';
      const move = view.bottle ? net(kind, view.bottle) : null;
      const going = view.flowing && move !== null;
      const ph = (t * 0.8 + i * 0.37) % 1;
      g.fillStyle = INK;
      g.textAlign = 'center';
      g.font = `800 16px ${FONT}`;
      fitText(g, KIND_NAMES[kind], cx, LANE.top + 13, LANE.w - 8);
      if (small) {
        dots(kind, Math.round(BLOOD[kind] / DOT[kind]), i, LANE.blood, t, 0);
        if (view.bottle) dots(kind, Math.round(FLUIDS[view.bottle][kind] / DOT[kind]), i, LANE.fluid + 26, t + 5, 0);
        if (going && move === 'out') particle(kind, cx, 138 + ph * 70);
        if (going && move === 'in') particle(kind, cx, 208 - ph * 70);
        if (going && move === 'none') {
          // equal concentrations: as many go one way as the other
          particle(kind, cx - 7, 138 + ph * 70);
          particle(kind, cx + 7, 208 - ph * 70);
        }
      } else {
        // too large for the pore: it knocks against the membrane and stays in the blood
        const knock = going ? Math.abs(Math.sin(t * 2.4 + i)) * 26 : 0;
        particle(kind, cx - 2, 122 + knock);
        particle(kind, cx + (kind === 'cell' ? -20 : 14), 88 + Math.sin(t * 1.1 + i) * 3);
      }
      if (move) {
        g.fillStyle = INK;
        g.font = `800 13.5px ${BODY}`;
        fitText(g, move === 'out' ? '↓ out of the blood' : move === 'in' ? '↑ into the blood' : move === 'none' ? 'no net movement' : 'cannot pass', cx, LANE.end - 10, LANE.w - 8);
      }
      const seen = view.looked[kind];
      g.fillStyle = !seen ? '#8a8f99' : passes(kind) ? '#2f7d4f' : '#b5382d';
      g.beginPath();
      g.roundRect(x + 7, LANE.end + 7, LANE.w - 14, 24, 7);
      g.fill();
      g.fillStyle = '#ffffff';
      g.font = `800 14px ${FONT}`;
      fitText(g, !seen ? 'tap to look' : passes(kind) ? 'passes through' : 'too large', cx, LANE.end + 20, LANE.w - 18);
      if (view.selected === kind) {
        g.lineWidth = 3;
        g.strokeStyle = '#0b6f8c';
        g.beginPath();
        g.roundRect(x + 2.5, LANE.top + 1.5, LANE.w - 5, LANE.bottom - LANE.top - 3, 8);
        g.stroke();
      }
    }

    /* right: what the blood holds on its way in and on its way back */
    const L = 548;
    const R = 1010;
    g.textAlign = 'left';
    g.fillStyle = INK;
    g.font = `800 19px ${FONT}`;
    fitText(g, 'WHAT THE BLOOD HOLDS (units)', L, 19, 300);
    g.font = `700 14px ${BODY}`;
    g.textAlign = 'center';
    g.fillText('from the arm', 722, 44);
    g.fillText('back to the arm', 834, 44);
    const names: Record<Solute, string> = { urea: 'Urea', glucose: 'Glucose', salts: 'Mineral salts' };
    SOLUTES.forEach((s, k) => {
      const y = 70 + k * 28;
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.roundRect(L, y - 12.5, R - L, 25, 6);
      g.fill();
      g.fillStyle = INK;
      g.textAlign = 'left';
      g.font = `800 17px ${FONT}`;
      g.fillText(names[s], L + 8, y + 1);
      g.textAlign = 'center';
      g.font = `800 19px ${FONT}`;
      g.fillText(shown(BLOOD[s]), 722, y + 1);
      g.fillText(view.back ? shown(view.back[s]) : '–', 834, y + 1);
      g.font = `700 14px ${BODY}`;
      g.textAlign = 'right';
      let remark = s === 'salts' ? `healthy: ${DIALYSIS.healthy.salts}` : '';
      if (view.back && s !== 'salts') {
        const gone = Math.round(percentRemoved(BLOOD[s], view.back[s]));
        remark = gone === 0 ? (s === 'urea' ? 'none removed' : 'none lost') : `${gone} % ${s === 'urea' ? 'removed' : 'lost'}`;
      }
      g.fillStyle = view.back && s === 'glucose' && view.back.glucose < BLOOD.glucose ? '#b5382d' : INK;
      fitText(g, remark, R - 8, y + 1, 118);
    });
    // the pass of the blood through the tubing
    g.fillStyle = '#d9d3c7';
    g.fillRect(L, 143, R - L, 6);
    g.fillStyle = '#b5382d';
    g.fillRect(L, 143, (R - L) * view.progress, 6);
    g.textAlign = 'left';
    g.font = `800 17px ${FONT}`;
    g.fillStyle = view.tone === 'good' ? '#2f7d4f' : view.tone === 'bad' ? '#b5382d' : INK;
    fitText(g, view.verdict, L, 166, R - L);
    // the three bottles
    BOTTLES.forEach((b, k) => {
      const y = 192 + k * 23;
      const on = view.bottle === b;
      g.fillStyle = css(BOTTLE_COLOURS[b]);
      g.beginPath();
      g.roundRect(L, y - 10.5, 28, 21, 6);
      g.fill();
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.font = `800 16px ${FONT}`;
      g.fillText(b, L + 14, y + 1);
      g.fillStyle = INK;
      g.textAlign = 'left';
      g.font = `${on ? 800 : 600} 15px ${BODY}`;
      fitText(g, `${FLUID_SAYS[b]}${on ? '  ◀ in the holder' : ''}`, L + 36, y + 1, R - L - 38);
    });
    g.font = `800 15px ${FONT}`;
    g.fillStyle = '#0b6f8c';
    fitText(g, view.flow === 'same' ? 'FLUID FLOWS THE SAME WAY AS THE BLOOD  → →' : 'FLUID FLOWS THE OPPOSITE WAY TO THE BLOOD  ← →', L, 264, R - L);
    g.font = `600 13.5px ${BODY}`;
    g.fillStyle = '#4a5261';
    fitText(g, `Fluid kept at ${DIALYSIS.temperature} °C: the blood is not cooled. Always fresh: urea does not build up in it.`, L, 286, R - L);
    fitText(g, 'A model: its units and percentages are model values.', L, 304, R - L);
    // a letter over each bottle on the rack (set a little wide, as the bottles stand in front of the board)
    g.textAlign = 'center';
    g.font = `800 24px ${FONT}`;
    for (const b of BOTTLES) {
      g.fillStyle = css(BOTTLE_COLOURS[b]);
      g.fillText(b, Math.min(px(RACK[b] * 1.06), W - 16), py(1.43));
    }
    screen.refresh();
  };

  /* ---- everything that moves: one mesh ---- */
  const movers = new Movers();
  const linePart = {} as Record<Line, number>;
  const plugPart = {} as Record<Line, number>;
  for (const l of LINES) {
    linePart[l] = movers.add([[new THREE.CylinderGeometry(0.012, 0.012, 1, 8).translate(0, 0.5, 0), LINE_COLOURS[l]]]);
    plugPart[l] = movers.add([
      [new THREE.CylinderGeometry(0.028, 0.028, 0.06, 12).translate(0, 0.03, 0), 0xe9edf0],
      [new THREE.CylinderGeometry(0.034, 0.034, 0.025, 12).translate(0, 0.07, 0), LINE_COLOURS[l]],
    ]);
  }
  const wheelPart = movers.add([
    [new THREE.CylinderGeometry(WHEEL.r, WHEEL.r, 0.03, 20).rotateX(Math.PI / 2), 0x3f4854],
    [new THREE.BoxGeometry(WHEEL.r * 1.8, 0.022, 0.012).translate(0, 0, 0.02), 0xe9edf0],
    [new THREE.BoxGeometry(0.022, WHEEL.r * 1.8, 0.012).translate(0, 0, 0.02), 0xe9edf0],
    [new THREE.CylinderGeometry(0.024, 0.024, 0.08, 12).rotateX(Math.PI / 2).translate(WHEEL.r * 0.72, 0, 0.055), 0xd9483b],
  ]);
  const leverPart = movers.add([
    [new THREE.BoxGeometry(0.022, 0.2, 0.022).translate(0, 0.1, 0), 0x2a2f38],
    [new THREE.SphereGeometry(0.034, 10, 8).translate(0, 0.21, 0), 0xe3b93f],
  ]);
  const bottlePart = {} as Record<Bottle, number>;
  for (const b of BOTTLES) {
    bottlePart[b] = movers.add([
      [new THREE.CylinderGeometry(0.055, 0.055, 0.19, 12).translate(0, 0.095, 0), BOTTLE_LIQUID[b]],
      [new THREE.CylinderGeometry(0.0575, 0.0575, 0.06, 12).translate(0, 0.1, 0), BOTTLE_COLOURS[b]],
      [new THREE.CylinderGeometry(0.024, 0.055, 0.04, 12).translate(0, 0.21, 0), BOTTLE_LIQUID[b]],
      [new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12).translate(0, 0.25, 0), BOTTLE_COLOURS[b]],
    ]);
  }
  const arrowPart = movers.add([[arrow(0.34), 0x2f7fb8]]);
  const moving = movers.build();
  object.add(moving);

  /* ---- grips: unseen boxes for the hand to find ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const lanes = KINDS.map((_, i) => {
    const o = grip(unseen, 0.28, 0.8, 0.02);
    o.position.set(-BOARD.w / 2 + ((laneX(i) + LANE.w / 2) / W) * BOARD.w, BOARD.y + BOARD.h / 2 - (((LANE.top + LANE.bottom) / 2) / H) * BOARD.h, BOARD.z);
    return o;
  });
  const grips = {
    red: grip(unseen, 0.1, 0.16, 0.1),
    blue: grip(unseen, 0.1, 0.16, 0.1),
    wheel: grip(unseen, 0.26, 0.26, 0.08),
    lever: grip(unseen, 0.11, 0.24, 0.08),
    A: grip(unseen, 0.13, 0.3, 0.13),
    B: grip(unseen, 0.13, 0.3, 0.13),
    C: grip(unseen, 0.13, 0.3, 0.13),
    lanes,
  };
  for (const o of [grips.red, grips.blue, grips.wheel, grips.lever, grips.A, grips.B, grips.C, ...lanes]) object.add(o);
  grips.wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z);
  // an unseen marker on the wheel's axle: its own z is the axis and its x is angle zero
  const axle = new THREE.Object3D();
  axle.position.set(WHEEL.x, WHEEL.y, WHEEL.z);
  object.add(axle);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const dir = new THREE.Vector3();
  const one = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3();
  const rig: DialysisRig = {
    root: object,
    grips,
    axis(centre, axis, zero) {
      axle.updateWorldMatrix(true, false);
      centre.setFromMatrixPosition(axle.matrixWorld);
      axis.setFromMatrixColumn(axle.matrixWorld, 2).normalize();
      zero.setFromMatrixColumn(axle.matrixWorld, 0).normalize();
    },
    pegAt: (line, out) => out.set(PEG[line].x, PEG[line].y, LINE_Z),
    portAt: (line, out) => out.set(PORT[line].x, PORT[line].y, LINE_Z),
    bottleHome: (bottle, out) => out.set(RACK[bottle], TOP + 0.03, BOTTLE_Z),
    holderAt: (out) => out.set(HOLDER.x, HOLDER.y, BOTTLE_Z),
    leverAt: (k, out) => out.set(PIVOT.x + Math.sin(k * PIVOT.lean) * 0.21, PIVOT.y + Math.cos(k * PIVOT.lean) * 0.21, LEVER_Z),
    wheelAt: (out) => out.set(WHEEL.x, WHEEL.y, WHEEL.z),
    portNear(x, y) {
      for (const l of LINES) if (Math.hypot(x - PORT[l].x, y - PORT[l].y) < 0.1) return l;
      return null;
    },
    holderNear: (x, y) => Math.abs(x - HOLDER.x) < 0.11 && y < HOLDER.y + 0.3,
    leverFor: (x) => THREE.MathUtils.clamp((x - PIVOT.x) / 0.1, -1, 1),
    setConnector(line, p) {
      movers.place(plugPart[line], p.x, p.y, p.z);
      // the line stretches from the machine to the top of its connector
      dir.set(p.x, p.y + 0.08, p.z).sub(MACHINE[line]);
      const length = Math.max(dir.length(), 0.01);
      q.setFromUnitVectors(UP, dir.divideScalar(length));
      movers.matrix(linePart[line], m.compose(MACHINE[line], q, one.set(1, length, 1)));
      grips[line].position.set(p.x, p.y + 0.06, p.z);
    },
    setWheel: (angle) => movers.place(wheelPart, WHEEL.x, WHEEL.y, WHEEL.z, angle),
    setLever(k) {
      // leaning right sends the fluid the same way as the blood, left the opposite way
      movers.place(leverPart, PIVOT.x, PIVOT.y, LEVER_Z, -k * PIVOT.lean);
      rig.leverAt(k, at);
      grips.lever.position.set(at.x, at.y - 0.06, LEVER_Z);
    },
    setBottle(bottle, p) {
      movers.place(bottlePart[bottle], p.x, p.y, p.z);
      grips[bottle].position.set(p.x, p.y + 0.14, p.z);
    },
    setFluidArrow: (flow, show) => movers.place(arrowPart, 0.4, TOP + 0.385, -0.33, flow === 'same' ? 0 : Math.PI, show ? 1 : 0),
    draw,
    reset: () => rest(),
    toWorld(local, out) {
      object.updateWorldMatrix(true, false);
      return out.copy(local).applyMatrix4(object.matrixWorld);
    },
    setLive: (on) => movers.setGlow(on),
  };

  function rest(): void {
    for (const l of LINES) rig.setConnector(l, rig.pegAt(l, at));
    for (const b of BOTTLES) rig.setBottle(b, rig.bottleHome(b, at));
    rig.setWheel(0);
    rig.setLever(1);
    rig.setFluidArrow('same', false);
    draw({ bottle: null, flow: 'same', progress: 0, flowing: false, back: null, verdict: '', tone: 'plain', looked: { urea: false, glucose: false, salts: false, protein: false, cell: false }, selected: null }, 0);
  }
  rest();

  return {
    object,
    rig,
    // the game slides the picture up so that the target sits in the middle of the space above the panel
    shot: { position: [0, 1.9, 3.0], target: [0, 1.9, -0.5], fov: 58 },
    dispose() {
      movers.dispose();
      screen.dispose();
      unseen.dispose();
      for (const o of [grips.red, grips.blue, grips.wheel, grips.lever, grips.A, grips.B, grips.C, ...lanes]) (o as THREE.Mesh).geometry.dispose();
    },
  };
}
