// The paper chromatography bench: a board that holds the paper while it is drawn on and measured, a pencil and a pen
// in a pot, four little bottles with a fine glass tube in each, a tall beaker of solvent with a glass rod across it,
// and a ruler. It stands on an island bench of the laboratory. The paper is drawn a little over four times life
// size, the rest to match. While nobody works at it, the set stands ready as two meshes; the parts the student
// handles are made when the experiment starts and freed when it stops.
import * as THREE from 'three';
import { place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { PAPER as P } from '../../../stations/data/chem/chem-paper-chromatography';
import { BODY } from '../../campus/base/signs';
import { BOTTLE, Sheet, bottle, capillary, jar, jarInside, paintRuler, pen, pencil } from '../../chem/chroma';
import { BENCH, BenchScreen, Fill, type Shape, Ware, glassy, ink, joined, moved, poured, rod } from '../../chem/glassware';
import type { ExhibitKit } from '../../hall';

type Lane = 'G' | 'B' | 'Y' | 'R';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** metres of the scene for each real centimetre of the paper */
export const K = 0.045;
export const LANE_X: Record<Lane, number> = { G: -2.7, B: -0.9, Y: 0.9, R: 2.7 };
export const DYE = { blue: '#3f93ea', yellow: '#ffd62e', red: '#f0506a' } as const;
const INK: Record<Lane, number> = { G: 0x2f8a3c, B: 0x2f7fd6, Y: 0xf2c417, R: 0xdf3f58 };

const JAR = { r: 0.205, h: 0.78 } as const;
const LEVEL = 0.125;
const HOME = V(-0.2, BENCH + 0.07, -0.085);

/** Where things stand, in the exhibit's own space. */
export const SET = {
  /** the paper's origin is the middle of its bottom edge */
  paper: { home: HOME, over: V(0.62, BENCH + JAR.h + 0.03, 0.02), surface: BENCH + LEVEL, x: 0.62, z: 0.02 },
  line: HOME.y + P.line * K,
  jar: { at: V(0.62, BENCH, 0), h: JAR.h },
  bottles: { G: V(-1.0, BENCH, 0.03), B: V(-0.865, BENCH, 0.03), Y: V(-0.73, BENCH, 0.03), R: V(-0.595, BENCH, 0.03) } as Record<Lane, THREE.Vector3>,
  tubeLean: 0.16,
  pot: V(0.2, BENCH, 0.06),
  pencil: { home: V(0.185, BENCH + 0.016, 0.06), lean: 0.1, write: -0.62 },
  pen: { home: V(0.215, BENCH + 0.016, 0.06), lean: -0.16, write: -0.62 },
  ruler: { home: V(1.04, BENCH + 0.085, -0.02), at: V(HOME.x + (LANE_X.G - 0.42) * K, HOME.y + P.line * K, HOME.z + 0.012), zero: 0.7, w: 1.7, h: 12.8 },
  /** the panel on the screen: left, top, right and bottom, in metres */
  panel: { x0: -1.05, y0: BENCH + 0.905, x1: -0.5, y1: BENCH + 0.42 },
} as const;

export interface PaperView {
  line: number | null;
  /** a line that is being drawn: its height and its two ends, in cm */
  stroke: { y: number; from: number; to: number } | null;
  spots: Record<Lane, boolean>;
  wet: number;
  front: number;
  dry: number;
  marked: boolean;
  washed: boolean;
}
export interface PanelView {
  phase: 'lanes' | 'dip' | 'run' | 'table';
  dip: number;
  front: number;
  washed: boolean;
  /** what stands under the distance of the solvent front */
  say: string;
  measured: { front?: number; blue?: number; yellow?: number };
}

export interface PaperSet {
  paper: THREE.Group;
  sheet: Sheet;
  pencil: THREE.Group;
  pen: THREE.Group;
  tubes: Record<Lane, THREE.Group>;
  ruler: THREE.Group;
  /** the red line that slides along the ruler */
  cursor: THREE.Group;
  knob: THREE.Group;
  /** the two wires the paper hangs by: one metre long until they are scaled */
  wires: THREE.Group;
  liquid: Fill;
  screen: BenchScreen;
  paint(v: PaperView): void;
  draw(v: PanelView): void;
}
export interface PaperRig {
  root: THREE.Object3D;
  begin(): PaperSet;
  end(): void;
}

const LANES: readonly Lane[] = ['G', 'B', 'Y', 'R'];
const inside = jarInside(JAR.r, JAR.h);
const SOLVENT = 0x8fc3d6;

/** Paint the paper as it is now. */
function paintPaper(s: Sheet, v: PaperView): void {
  const g = s.g;
  const [w, h] = [g.canvas.width, g.canvas.height];
  g.fillStyle = '#fdfbf3';
  g.fillRect(0, 0, w, h);
  if (v.wet > 0 && v.dry < 1) {
    g.save();
    g.globalAlpha = 1 - v.dry;
    g.fillStyle = '#d3dfe2';
    g.fillRect(0, s.Y(v.wet), w, h);
    g.fillStyle = '#8fa9b3';
    g.fillRect(0, s.Y(v.wet) - 2, w, 5);
    g.restore();
  }
  // the marks at the edges that show where 2 cm is
  for (const x of [-1, 1]) s.line(x * 4, P.line, x * 3.7, P.line, '#a6adb3', 3);
  if (v.line !== null) {
    s.line(-3.8, v.line, 3.8, v.line, '#5d6268', 3);
    for (const l of LANES) {
      s.text(l, LANE_X[l], v.line - 0.75, 0.72, '#5d6268');
      s.line(LANE_X[l], v.line - 0.16, LANE_X[l], v.line + 0.16, '#5d6268', 2.5);
    }
  }
  if (v.stroke) s.line(v.stroke.from, v.stroke.y, v.stroke.to, v.stroke.y, '#5d6268', 3);
  if (v.line !== null)
    for (const l of LANES) {
      if (!v.spots[l] || (v.washed && l !== null)) continue;
      const dyes = P.holds[l] as readonly (keyof typeof DYE)[];
      for (const d of dyes) {
        const up = P.rf[d] * v.front;
        s.spot(LANE_X[l], v.line + up, 0.34 + 0.012 * up, DYE[d], 0.96 - 0.012 * up, 1 + 0.022 * up);
      }
    }
  if (v.washed && v.line !== null) for (const l of LANES) s.spot(LANE_X[l], v.line, 0.42, '#dfe5e2', 0.8);
  if (v.marked && v.line !== null) s.line(-3.8, v.line + P.stop, 3.8, v.line + P.stop, '#5d6268', 3);
  g.strokeStyle = '#c9c2ad';
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, w - 3, h - 3);
  s.refresh();
}

export function build(kit: ExhibitKit): Exhibit<PaperRig> {
  const object = new THREE.Group();
  const ware = new Ware();
  const S = SET;
  const B = S.paper.home;

  /* ---- what never moves goes into the laboratory's batches ---- */
  // the board, its ledge and its feet
  kit.timber.box(0.44, 0.74, 0.018, B.x, BENCH + 0.4, B.z - 0.014, 0xa9794a);
  kit.timber.box(0.46, 0.018, 0.05, B.x, B.y - 0.012, B.z + 0.012, 0x8a5f36);
  for (const s of [-1, 1]) kit.timber.box(0.03, 0.05, 0.24, B.x + s * 0.17, BENCH + 0.025, B.z - 0.01, 0x8a5f36);
  for (const s of [-1, 1]) kit.steel.box(0.05, 0.022, 0.014, B.x + s * 0.11, B.y + P.h * K + 0.008, B.z + 0.006, 0x4a515a);
  // the pot of pencils and the block the ruler stands in
  kit.paint.add(place(new THREE.CylinderGeometry(0.042, 0.036, 0.11, 18, 1, true), S.pot.x, BENCH + 0.055, S.pot.z), 0x5b49b5);
  kit.paint.add(place(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 18), S.pot.x, BENCH + 0.004, S.pot.z), 0x33287a);
  kit.timber.box(0.12, 0.05, 0.08, S.ruler.home.x - 0.038, BENCH + 0.025, S.ruler.home.z - 0.02, 0x8a5f36);
  for (const l of LANES) {
    const p = S.bottles[l];
    kit.paint.add(place(bottle(INK[l]), p.x, p.y, p.z), INK[l]);
    kit.plates.add(
      0.05,
      0.036,
      [p.x, p.y + 0.034, p.z + BOTTLE.r + 0.002],
      (c, w, h) => {
        c.fillStyle = '#fffdf3';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#14213a';
        c.font = `800 ${Math.round(h * 0.86)}px ${BODY}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(l, w / 2, h * 0.56);
      },
      { px: 900 },
    );
  }

  /* ---- the set as it stands ready: two meshes ---- */
  const inBottle = (l: Lane): Shape => moved(moved(capillary(INK[l]), 0, 0, 0, -S.tubeLean), S.bottles[l].x - 0.012, S.bottles[l].y + BOTTLE.well, S.bottles[l].z);
  const across = (): Shape => ({ clear: [glassy(rod([-0.27, 0, 0], [0.27, 0, 0], 0.009, 10), 0xa9c6d4, 0.4)] });
  const rodY = BENCH + JAR.h + 0.009;
  const hung = S.paper.surface - 0.9 * K;
  const spotAt = (l: Lane, up: number, colour: string): THREE.BufferGeometry => tint(place(new THREE.CircleGeometry(0.4 * K, 14), S.paper.x + LANE_X[l] * K, hung + (P.line + up) * K, S.paper.z + 0.0025), colour);
  const still = 7;
  const ticks: THREE.BufferGeometry[] = [tint(place(new THREE.BoxGeometry(S.ruler.w * K, S.ruler.h * K, 0.004), -(S.ruler.w * K) / 2, (S.ruler.h / 2 - S.ruler.zero) * K, 0), 0xfbeec2)];
  for (let c = 0; c <= 11; c++) ticks.push(tint(place(new THREE.BoxGeometry(0.62 * K, 0.0025, 0.001), -0.31 * K, c * K, 0.0026), 0x14213a));
  const idle = ware.idle([
    moved(joined(jar(JAR.r, JAR.h), poured(inside, LEVEL, SOLVENT, 0.4)), S.jar.at.x, S.jar.at.y, S.jar.at.z),
    moved(across(), S.jar.at.x, rodY, S.paper.z - 0.012),
    ...LANES.map(inBottle),
    moved(moved(pencil(), 0, 0, 0, S.pencil.lean), S.pencil.home.x, S.pencil.home.y, S.pencil.home.z),
    moved(moved(pen(), 0, 0, 0, S.pen.lean), S.pen.home.x, S.pen.home.y, S.pen.home.z),
    moved({ solid: ticks }, S.ruler.home.x, S.ruler.home.y, S.ruler.home.z),
    {
      solid: [
        tint(place(new THREE.BoxGeometry(P.w * K, P.h * K, 0.002), S.paper.x, hung + (P.h * K) / 2, S.paper.z), 0xfdfbf3),
        tint(place(new THREE.BoxGeometry(P.w * K * 0.94, 0.003, 0.003), S.paper.x, hung + P.line * K, S.paper.z), 0x6d7278),
        spotAt('G', P.rf.blue * still, DYE.blue),
        spotAt('G', P.rf.yellow * still, DYE.yellow),
        spotAt('B', P.rf.blue * still, DYE.blue),
        spotAt('Y', P.rf.yellow * still, DYE.yellow),
        spotAt('R', P.rf.red * still, DYE.red),
        ...[-0.1, 0.1].map((x) => tint(rod([S.paper.x + x, hung + P.h * K - 0.006, S.paper.z], [S.paper.x + x, rodY, S.paper.z], 0.003, 5), 0x4a515a)),
      ],
    },
  ]);
  object.add(idle);

  /* ---- an experiment ---- */
  let live: { group: THREE.Group; set: PaperSet; free: () => void } | null = null;

  const begin = (): PaperSet => {
    end();
    const group = new THREE.Group();
    const part = (w: Shape, to: THREE.Object3D = group): THREE.Group => {
      const g = ware.part(w);
      to.add(g);
      return g;
    };
    const glass = part(joined(jar(JAR.r, JAR.h), moved(across(), 0, JAR.h + 0.009, S.paper.z - 0.012)));
    glass.position.copy(S.jar.at);
    const liquid = new Fill(inside, SOLVENT, 0.42);
    liquid.set(inside.floor, LEVEL);
    glass.add(liquid.mesh);

    const paper = new THREE.Group();
    const sheet = new Sheet(P.w, P.h, K);
    paper.add(sheet.mesh);
    group.add(paper);
    const wires = part({ solid: [-0.1, 0.1].map((x) => tint(rod([x, 0, 0], [x, 1, 0], 0.003, 5), 0x4a515a)) });
    wires.visible = false;
    const lead = part(pencil());
    const biro = part(pen());
    const tubes = Object.fromEntries(LANES.map((l) => [l, part(capillary(INK[l]))])) as Record<Lane, THREE.Group>;

    const ruler = new THREE.Group();
    const scale = new Sheet(S.ruler.w, S.ruler.h, K);
    paintRuler(scale, S.ruler.zero, 11);
    scale.mesh.position.set(-(S.ruler.w * K) / 2, -S.ruler.zero * K, 0);
    ruler.add(scale.mesh);
    group.add(ruler);
    const cursor = part({
      solid: [
        tint(place(new THREE.BoxGeometry(P.w * K + 0.06, 0.0035, 0.002), -0.03 + (P.w * K) / 2, 0, 0), 0xd3222f),
        tint(place(new THREE.BoxGeometry(0.05, 0.006, 0.004), -0.05, 0, 0), 0xd3222f),
      ],
    });
    const knob = part({ solid: [tint(place(new THREE.CylinderGeometry(0.021, 0.021, 0.014, 18), -0.075, 0, 0, Math.PI / 2), 0xd3222f)] }, cursor);
    cursor.visible = false;
    const screen = new BenchScreen();
    group.add(screen.object);

    let drawn = '';
    const paint = (v: PaperView): void => {
      const s = v.stroke;
      const key = [v.line, s ? `${s.y.toFixed(2)} ${s.from.toFixed(1)} ${s.to.toFixed(1)}` : '', LANES.map((l) => +v.spots[l]).join(''), v.wet.toFixed(2), v.dry.toFixed(2), v.marked, v.washed].join('|');
      if (key === drawn) return;
      drawn = key;
      paintPaper(sheet, v);
    };

    let shown = '';
    const draw = (v: PanelView): void => {
      const m = v.measured;
      const key = [v.phase, v.phase === 'dip' ? `${v.dip.toFixed(2)} ${v.washed}` : '', v.phase === 'run' ? `${v.front.toFixed(1)} ${v.say}` : '', m.front, m.blue, m.yellow].join('|');
      if (key === shown) return;
      shown = key;
      const g = screen.g;
      ink.clear(screen);
      const Q = S.panel;
      const [x0, y0] = [screen.col(Q.x0), screen.row(Q.y0)];
      const [w, h] = [screen.col(Q.x1) - x0, screen.row(Q.y1) - y0];
      if (v.phase === 'lanes') {
        ink.panel(screen, x0, y0, w, h, 'Four samples');
        (['green ink', 'blue dye', 'yellow dye', 'red dye'] as const).forEach((name, i) => {
          const y = y0 + 80 + i * 49;
          g.fillStyle = `#${INK[LANES[i]].toString(16).padStart(6, '0')}`;
          g.beginPath();
          g.arc(x0 + 36, y - 2, 17, 0, Math.PI * 2);
          g.fill();
          ink.lines(screen, LANES[i], x0 + 68, y, 40, 28, { bold: true });
          ink.lines(screen, name, x0 + 104, y, w - 110, 26);
        });
      } else if (v.phase === 'dip') {
        ink.panel(screen, x0, y0, w, h, 'At the edge', v.washed ? '#b3261e' : undefined);
        // a close-up of the bottom of the paper and the surface of the solvent
        const cm = 38;
        const surface = y0 + 150;
        const edge = surface + v.dip * cm;
        const px = x0 + 24;
        const pw = 118;
        g.save();
        g.beginPath();
        g.rect(x0 + 6, y0 + 48, w - 12, h - 56);
        g.clip();
        g.fillStyle = '#b9dbe7';
        g.fillRect(x0, surface, w, h);
        g.fillStyle = '#fffdf6';
        g.strokeStyle = '#8d8671';
        g.lineWidth = 2.5;
        g.fillRect(px, y0, pw, edge - y0);
        g.strokeRect(px, y0, pw, edge - y0);
        g.fillStyle = 'rgba(120, 180, 205, 0.4)';
        g.fillRect(px, surface, pw, Math.max(0, edge - surface));
        g.fillStyle = '#5d6268';
        g.fillRect(px + 6, edge - P.line * cm - 1.5, pw - 12, 3);
        if (!v.washed)
          [DYE.blue, DYE.yellow, DYE.red].forEach((c, i) => {
            g.fillStyle = c;
            g.beginPath();
            g.arc(px + 26 + i * 33, edge - P.line * cm, 9, 0, Math.PI * 2);
            g.fill();
          });
        g.fillStyle = '#2b6f8a';
        g.fillRect(x0, surface - 1.5, w, 3);
        g.restore();
        const tx = px + pw + 14;
        const tw = x0 + w - tx - 8;
        ink.lines(screen, 'start line', tx, Math.min(y0 + h - 66, Math.max(y0 + 66, edge - P.line * cm)), tw, 24, { bold: true, colour: '#5d6268' });
        ink.lines(screen, 'solvent', tx, y0 + h - 26, tw, 24, { bold: true, colour: '#1f5d76' });
      } else if (v.phase === 'run') {
        ink.panel(screen, x0, y0, w, h, 'Solvent front');
        const y = ink.lines(screen, `${v.front.toFixed(1)} cm`, x0 + 20, y0 + 88, w - 30, 46, { bold: true });
        ink.lines(screen, v.say, x0 + 20, y, w - 34, 25);
      } else {
        ink.panel(screen, x0, y0, w, h, 'From the start line');
        const rows: [string, number | undefined, string][] = [
          ['front', m.front, '#5d6268'],
          ['blue', m.blue, '#1d62b4'],
          ['yellow', m.yellow, '#8a6400'],
        ];
        rows.forEach(([name, d, colour], i) => {
          const y = y0 + 76 + i * 36;
          ink.lines(screen, name, x0 + 18, y, 110, 26, { bold: true, colour });
          ink.lines(screen, d === undefined ? '?' : `${d.toFixed(1)} cm`, x0 + 136, y, 150, 26, { bold: true });
        });
        const f = m.front;
        if (f) {
          if (m.blue) ink.lines(screen, `Rf = ${m.blue.toFixed(1)} ÷ ${f.toFixed(1)} = ${(m.blue / f).toFixed(2)}`, x0 + 18, y0 + 196, w - 24, 24, { bold: true, colour: '#1d62b4' });
          if (m.yellow) ink.lines(screen, `Rf = ${m.yellow.toFixed(1)} ÷ ${f.toFixed(1)} = ${(m.yellow / f).toFixed(2)}`, x0 + 18, y0 + 232, w - 24, 24, { bold: true, colour: '#8a6400' });
        }
      }
      screen.refresh();
    };

    const set: PaperSet = { paper, sheet, pencil: lead, pen: biro, tubes, ruler, cursor, knob, wires, liquid, screen, paint, draw };
    idle.visible = false;
    object.add(group);
    live = {
      group,
      set,
      free() {
        for (const x of [liquid, sheet, scale, screen]) x.dispose();
      },
    };
    return set;
  };

  const end = () => {
    if (!live) return;
    live.free();
    live.group.removeFromParent();
    live = null;
    ware.free();
    idle.visible = true;
  };

  return {
    object,
    rig: { root: object, begin, end },
    shot: { position: [0, 1.68, 3.0], target: [0, 1.385, 0], fov: 34 },
    dispose() {
      end();
      ware.dispose(idle);
    },
  };
}
