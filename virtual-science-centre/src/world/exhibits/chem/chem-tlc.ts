// The thin-layer chromatography bench: a board with two rails that holds the plate, four little brown bottles with a
// fine glass tube in each, a pencil in a pot, a closed jar with a little solvent, a UV lamp whose housing clips on
// the rails, and three name cards. It stands at the other end of the same island bench as the paper. The plate is
// drawn about seven times life size, the rest to match. While nobody works at it, the set stands ready as two
// meshes; the parts the student handles are made when the experiment starts and freed when it stops.
import * as THREE from 'three';
import { place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { TLC as F } from '../../../stations/data/chem/chem-tlc';
import { BODY } from '../../campus/base/signs';
import { BOTTLE, Sheet, bottle, capillary, jar, jarInside, pencil } from '../../chem/chroma';
import { BENCH, BenchScreen, Card, Fill, type Shape, Ware, glassy, ink, joined, lathe, moved, poured } from '../../chem/glassware';
import type { ExhibitKit } from '../../hall';

type Lane = 'T' | 'P' | 'A' | 'C';
type Medicine = 'paracetamol' | 'aspirin' | 'caffeine';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** metres of the scene for each real centimetre of the plate */
export const K = 0.075;
const JAR = { r: 0.25, h: 0.68 } as const;
const HOME = V(-0.165, BENCH + 0.06, -0.085);
const LEVEL = 0.012 + F.depth * K;
/** the lamp's light falls this far under the lamp, in metres */
const FALL = 0.235;

/** Where things stand, in the exhibit's own space. */
export const SET = {
  /** the plate's origin is the middle of its bottom edge */
  plate: { home: HOME, over: V(0.65, BENCH + JAR.h + 0.04, 0), jar: V(0.65, BENCH + 0.012, 0) },
  line: HOME.y + F.line * K,
  jar: { at: V(0.65, BENCH, 0), h: JAR.h },
  lid: { on: V(0.65, BENCH + JAR.h + 0.002, 0), off: V(0.972, BENCH + 0.275, 0.02), lean: -1.42 },
  bottles: { T: V(-1.03, BENCH, 0.03), P: V(-0.905, BENCH, 0.03), A: V(-0.78, BENCH, 0.03), C: V(-0.655, BENCH, 0.03) } as Record<Lane, THREE.Vector3>,
  tubeLean: 0.16,
  pot: V(0.29, BENCH, 0.06),
  pencil: { home: V(0.278, BENCH + 0.016, 0.06), lean: 0.05, write: -0.62 },
  lamp: { home: V(0.17, BENCH + 0.315, 0.0), z: HOME.z + 0.06, fall: FALL },
  cards: { paracetamol: V(-0.97, BENCH + 0.34, 0.02), aspirin: V(-0.775, BENCH + 0.34, 0.02), caffeine: V(-0.58, BENCH + 0.34, 0.02) } as Record<Medicine, THREE.Vector3>,
  /** a card that has its place stands here, level with its spot */
  pinned: { x: -0.53, z: 0.06 },
  /** the panel on the screen: left, top, right and bottom, in metres */
  panel: { x0: -1.07, y0: BENCH + 0.905, x1: -0.52, y1: BENCH + 0.4 },
} as const;

export interface PlateView {
  /** how fresh the drop on each lane is, 1 to 0: a colourless drop shows only while it is wet */
  damp: Record<Lane, number>;
  /** the solvent front above the start line, in cm */
  front: number;
  wet: boolean;
  dry: number;
  uneven: boolean;
  stroke: { from: number; to: number } | null;
  marked: boolean;
  lamp: { x: number; y: number } | null;
  spots: { x: number; d: number; circled: boolean }[];
}
export interface PanelView {
  phase: 'lanes' | 'jar' | 'lamp' | 'table';
  title: string;
  big: string;
  say: string;
  warn: boolean;
  named: { upper?: Medicine; lower?: Medicine };
}

export interface TlcSet {
  plate: THREE.Group;
  pencil: THREE.Group;
  tubes: Record<Lane, THREE.Group>;
  lid: THREE.Group;
  lamp: THREE.Group;
  cards: Record<Medicine, Card>;
  liquid: Fill;
  screen: BenchScreen;
  paint(v: PlateView): void;
  draw(v: PanelView): void;
}
export interface TlcRig {
  root: THREE.Object3D;
  begin(): TlcSet;
  end(): void;
}

const LANES: readonly Lane[] = ['T', 'P', 'A', 'C'];
const MEDICINES: readonly Medicine[] = ['paracetamol', 'aspirin', 'caffeine'];
const inside = jarInside(JAR.r, JAR.h);
const SOLVENT = 0x8fc3d6;
const AMBER = 0x8a4a1e;
const LEAD = '#5d6268';

/** The lid of the jar: a glass disc with a knob. Its origin is the middle of its underside. */
const lid = (): Shape => ({
  clear: [glassy(lathe([[0, 0], [JAR.r + 0.012, 0], [JAR.r + 0.012, 0.014], [0, 0.014]], 30), 0xa9c6d4, 0.42)],
  solid: [tint(lathe([[0.012, 0.012], [0.012, 0.03], [0.03, 0.042], [0.03, 0.056], [0, 0.064]], 16), 0x3f4a55)],
});
/** The UV lamp: its housing lies along x and clips on the rails, its tube looks back and down at the plate. */
const lamp = (): Shape => ({
  solid: [
    tint(place(new THREE.BoxGeometry(0.545, 0.062, 0.07), 0, 0, 0), 0x2b3038),
    tint(place(new THREE.BoxGeometry(0.4, 0.012, 0.05), 0, -0.036, -0.004), 0x9a7cf0),
    tint(place(new THREE.BoxGeometry(0.2, 0.022, 0.05), 0, 0.052, 0), 0x4a515a),
    ...[-0.262, 0.262].map((x) => tint(place(new THREE.BoxGeometry(0.028, 0.07, 0.082), x, 0, -0.004), 0x6a42c4)),
    tint(place(new THREE.BoxGeometry(0.11, 0.03, 0.002), 0.12, 0.004, 0.0362), 0xf2c230),
  ],
});

function paintPlate(s: Sheet, v: PlateView): void {
  const g = s.g;
  const [w, h] = [g.canvas.width, g.canvas.height];
  const top = F.line + v.front;
  const on = v.lamp;
  g.fillStyle = on ? '#8f8bab' : '#f6f4ec';
  g.fillRect(0, 0, w, h);
  if (!on && v.wet && v.dry < 1) {
    g.save();
    g.globalAlpha = 1 - v.dry;
    g.fillStyle = '#d5dcdd';
    g.strokeStyle = '#8fa3ab';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-8, h + 8);
    // a front that rose in an open jar is uneven
    for (let i = 0; i <= 24; i++) {
      const x = (i / 24 - 0.5) * F.w;
      const bend = v.uneven ? 0.55 * Math.sin(x * 1.5 + 0.6) + 0.25 * Math.sin(x * 3.7) - 0.45 : 0;
      g.lineTo(s.X(x) + (i === 0 ? -8 : i === 24 ? 8 : 0), s.Y(top + bend));
    }
    g.lineTo(w + 8, h + 8);
    g.fill();
    g.stroke();
    g.restore();
  }
  if (on) {
    g.save();
    g.translate(s.X(on.x), s.Y(on.y));
    g.scale(F.pool.x * s.px, F.pool.y * s.px);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, 1.12);
    f.addColorStop(0, '#8dff86');
    f.addColorStop(0.72, '#6df07a');
    f.addColorStop(1, 'rgba(110, 200, 130, 0)');
    g.fillStyle = f;
    g.beginPath();
    g.arc(0, 0, 1.12, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  // the start line and its letters
  s.line(-2.75, F.line, 2.75, F.line, LEAD, 3);
  for (const l of LANES) {
    s.line(F.lanes[l], F.line - 0.09, F.lanes[l], F.line + 0.09, LEAD, 2.5);
    s.text(l, F.lanes[l], F.line - 0.52, 0.52, LEAD);
    if (v.damp[l] > 0) s.spot(F.lanes[l], F.line, 0.27, '#c3cfd3', 0.9 * v.damp[l]);
  }
  for (const p of v.spots) {
    const y = F.line + p.d;
    const r = 0.25 + 0.02 * p.d;
    const far = on ? Math.hypot((p.x - on.x) / F.pool.x, (y - on.y) / F.pool.y) : 2;
    if (far < 1) s.spot(p.x, y, r, '#1f3d3a', Math.min(1, (1 - far) * 6) * 0.92, 1.06);
    if (p.circled) {
      g.strokeStyle = LEAD;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(s.X(p.x), s.Y(y), (r + 0.07) * s.px, (r + 0.09) * s.px, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }
  if (v.stroke) s.line(v.stroke.from, top, v.stroke.to, top, LEAD, 3);
  if (v.marked) s.line(-2.75, F.line + F.stop, 2.75, F.line + F.stop, LEAD, 3);
  g.strokeStyle = '#a9b0b6';
  g.lineWidth = 5;
  g.strokeRect(2, 2, w - 4, h - 4);
  s.refresh();
}

export function build(kit: ExhibitKit): Exhibit<TlcRig> {
  const object = new THREE.Group();
  const ware = new Ware();
  const S = SET;
  const B = S.plate.home;

  /* ---- what never moves goes into the laboratory's batches ---- */
  kit.timber.box(0.5, 0.68, 0.018, B.x, BENCH + 0.37, B.z - 0.016, 0xa9794a);
  kit.timber.box(0.58, 0.018, 0.05, B.x, B.y - 0.012, B.z + 0.012, 0x8a5f36);
  for (const s of [-1, 1]) {
    kit.timber.box(0.03, 0.042, 0.24, B.x + s * 0.2, BENCH + 0.021, B.z - 0.01, 0x8a5f36);
    // the rails the lamp clips on
    kit.steel.box(0.014, 0.7, 0.014, B.x + s * 0.262, BENCH + 0.4, B.z + 0.012, 0x8f98a1);
  }
  kit.paint.add(place(new THREE.CylinderGeometry(0.042, 0.036, 0.11, 18, 1, true), S.pot.x, BENCH + 0.055, S.pot.z), 0x5b49b5);
  kit.paint.add(place(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 18), S.pot.x, BENCH + 0.004, S.pot.z), 0x33287a);
  kit.timber.box(0.1, 0.03, 0.12, S.lamp.home.x, BENCH + 0.015, S.lamp.home.z, 0x8a5f36);
  for (const l of LANES) {
    const p = S.bottles[l];
    kit.paint.add(place(bottle(AMBER), p.x, p.y, p.z), AMBER);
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

  /* ---- the set as it stands ready: two meshes. The lamp hangs over a plate that has been run. ---- */
  const inBottle = (l: Lane): Shape => moved(moved(capillary(0xcfe0e8), 0, 0, 0, -S.tubeLean), S.bottles[l].x - 0.012, S.bottles[l].y + BOTTLE.well, S.bottles[l].z);
  const mid = F.line + 1.65;
  const glow: THREE.BufferGeometry[] = [tint(place(new THREE.BoxGeometry(F.w * K, F.h * K, 0.004), B.x, B.y + (F.h * K) / 2, B.z), 0xe9e7df)];
  glow.push(tint(place(new THREE.CircleGeometry(1, 30).scale(F.w * K * 0.49, F.pool.y * K, 1), B.x, B.y + mid * K, B.z + 0.0032), 0x6fe87a));
  for (const l of LANES)
    for (const m of F.holds[l]) glow.push(tint(place(new THREE.CircleGeometry(0.27 * K, 16), B.x + F.lanes[l] * K, B.y + (F.line + F.rf[m] * F.stop) * K, B.z + 0.0044), 0x1f3d3a));
  glow.push(tint(place(new THREE.BoxGeometry(5.5 * K, 0.003, 0.001), B.x, B.y + F.line * K, B.z + 0.0046), 0x5d6268));
  const idle = ware.idle([
    moved(joined(jar(JAR.r, JAR.h), poured(inside, LEVEL, SOLVENT, 0.4)), S.jar.at.x, S.jar.at.y, S.jar.at.z),
    moved(lid(), S.lid.on.x, S.lid.on.y, S.lid.on.z),
    ...LANES.map(inBottle),
    moved(moved(pencil(), 0, 0, 0, S.pencil.lean), S.pencil.home.x, S.pencil.home.y, S.pencil.home.z),
    moved(lamp(), B.x, B.y + mid * K + FALL, S.lamp.z),
    { solid: glow },
  ]);
  object.add(idle);

  /* ---- an experiment ---- */
  let live: { group: THREE.Group; set: TlcSet; free: () => void } | null = null;

  const begin = (): TlcSet => {
    end();
    const group = new THREE.Group();
    const part = (w: Shape, to: THREE.Object3D = group): THREE.Group => {
      const g = ware.part(w);
      to.add(g);
      return g;
    };
    const glass = part(jar(JAR.r, JAR.h));
    glass.position.copy(S.jar.at);
    const liquid = new Fill(inside, SOLVENT, 0.42);
    liquid.set(inside.floor, LEVEL);
    glass.add(liquid.mesh);

    const plate = part({ solid: [tint(place(new THREE.BoxGeometry(F.w * K, F.h * K, 0.004), 0, (F.h * K) / 2, -0.0032), 0xb4bcc4)] });
    const sheet = new Sheet(F.w, F.h, K, 70);
    plate.add(sheet.mesh);
    const lead = part(pencil());
    const tubes = Object.fromEntries(LANES.map((l) => [l, part(capillary(0xcfe0e8))])) as Record<Lane, THREE.Group>;
    const cover = part(lid());
    const uv = part(lamp());
    const cards = Object.fromEntries(MEDICINES.map((m) => [m, new Card([m], 0.186, 0.054)])) as Record<Medicine, Card>;
    for (const m of MEDICINES) {
      cards[m].mesh.visible = false;
      group.add(cards[m].mesh);
    }
    const screen = new BenchScreen();
    group.add(screen.object);

    let drawn = '';
    const paint = (v: PlateView): void => {
      const n = (x: number) => x.toFixed(2);
      const key = [LANES.map((l) => n(v.damp[l])), n(v.front), v.wet, n(v.dry), v.uneven, v.stroke ? `${n(v.stroke.from)} ${n(v.stroke.to)}` : '', v.marked, v.lamp ? `${n(v.lamp.x)} ${n(v.lamp.y)}` : '', v.spots.map((s) => +s.circled).join('')].join('|');
      if (key === drawn) return;
      drawn = key;
      paintPlate(sheet, v);
    };

    let shown = '';
    const draw = (v: PanelView): void => {
      const key = [v.phase, v.title, v.big, v.say, v.warn, v.named.upper, v.named.lower].join('|');
      if (key === shown) return;
      shown = key;
      ink.clear(screen);
      const Q = S.panel;
      const [x0, y0] = [screen.col(Q.x0), screen.row(Q.y0)];
      const [w, h] = [screen.col(Q.x1) - x0, screen.row(Q.y1) - y0];
      ink.panel(screen, x0, y0, w, h, v.title, v.warn ? '#b3261e' : undefined);
      if (v.phase === 'lanes') {
        (['tablet, dissolved', 'paracetamol', 'aspirin', 'caffeine'] as const).forEach((name, i) => {
          const y = y0 + 80 + i * 50;
          ink.lines(screen, LANES[i], x0 + 24, y, 40, 30, { bold: true });
          ink.lines(screen, name, x0 + 66, y, w - 70, 27);
        });
      } else if (v.phase === 'table') {
        ink.lines(screen, 'front', x0 + 14, y0 + 70, 140, 23, { bold: true, colour: '#5d6268' });
        ink.lines(screen, `${F.stop.toFixed(1)} cm`, x0 + 158, y0 + 70, 90, 23, { bold: true });
        ink.lines(screen, 'Rf', x0 + 246, y0 + 70, 50, 23, { bold: true, colour: '#5d6268' });
        const rows: [string, number, string][] = (['aspirin', 'paracetamol', 'caffeine'] as const).map((m) => [m, F.rf[m], '#14213a']);
        rows.push([`tablet, upper`, F.rf.paracetamol, '#5b2fb0'], [`tablet, lower`, F.rf.caffeine, '#5b2fb0']);
        rows.forEach(([name, r, colour], i) => {
          const y = y0 + 104 + i * 32 + (i > 2 ? 8 : 0);
          ink.lines(screen, name, x0 + 14, y, 150, 21, { bold: true, colour });
          ink.lines(screen, `${(r * F.stop).toFixed(1)} cm`, x0 + 158, y, 90, 23, { bold: true, colour });
          const known = i < 3 || (i === 3 ? v.named.upper : v.named.lower);
          ink.lines(screen, known ? r.toFixed(2) : '?', x0 + 246, y, 60, 23, { bold: true, colour });
        });
      } else {
        let y = y0 + 84;
        if (v.big) y = ink.lines(screen, v.big, x0 + 20, y, w - 30, 44, { bold: true });
        ink.lines(screen, v.say, x0 + 20, y, w - 34, 25);
      }
      screen.refresh();
    };

    const set: TlcSet = { plate, pencil: lead, tubes, lid: cover, lamp: uv, cards, liquid, screen, paint, draw };
    idle.visible = false;
    object.add(group);
    live = {
      group,
      set,
      free() {
        for (const x of [liquid, sheet, screen, ...Object.values(cards)]) x.dispose();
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

