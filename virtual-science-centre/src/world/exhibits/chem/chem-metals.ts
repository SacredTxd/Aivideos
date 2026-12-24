// The metals bench: four boiling tubes of dilute hydrochloric acid in a rack, four strips of metal in a block, a
// delivery tube to a collecting tube full of water in a trough, and a lighted splint. In the second half the same
// four tubes hold copper(II) sulfate and zinc sulfate solutions. It stands on an island bench of the laboratory, at a
// little over twice life size. While nobody works at it the set stands ready as two meshes; the parts the student
// handles are made when the experiment starts and freed when it stops.
import * as THREE from 'three';
import { place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import type { Metal } from '../../../stations/data/chem/chem-metals';
import { FRESH, NAMES, REFILL, SOLUTIONS } from '../../../stations/sims/chem/chem-metals.model';
import { BOILING, glassTube, splint, strip, tubeOf, words } from '../../chem/bits';
import { BENCH, BenchScreen, Card, Fill, Flame, Hose, Specks, Vapour, type Shape, Ware, glassPipe, glassy, ink, joined, moved, poured } from '../../chem/glassware';
import type { ExhibitKit } from '../../hall';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const METAL_LIST: readonly Metal[] = ['magnesium', 'zinc', 'iron', 'copper'];
const LOOK: Record<Metal, number> = { magnesium: 0xe3e7ea, zinc: 0x93a3b3, iron: 0x545b63, copper: 0xb9673a };
const SYMBOL: Record<Metal, string> = { magnesium: 'Mg', zinc: 'Zn', iron: 'Fe', copper: 'Cu' };

/** Where things stand, in the exhibit's own space. */
export const SET = {
  tubes: [0, 1, 2, 3].map((i) => V(-0.6 + i * 0.2, BENCH + 0.03, 0)),
  /** how high the liquid stands in a tube, from its bottom */
  level: 0.215,
  strip: { w: 0.04, h: 0.15, d: 0.008 },
  strips: [0, 1, 2, 3].map((i) => V(-1.02 + i * 0.075, BENCH + 0.028, 0.02)),
  /** the clean strips of the second half, zinc, iron, iron and copper, each behind its symbol */
  fresh: [V(-0.945, BENCH + 0.028, 0.02), V(-0.87, BENCH + 0.028, 0.03), V(-0.862, BENCH + 0.028, -0.004), V(-0.795, BENCH + 0.028, 0.02)],
  /** the bung of the delivery tube: resting in its stand, and its height above a tube's bottom when it is in the mouth */
  bung: { home: V(0.18, BENCH + 0.17, 0), up: BOILING.height },
  /** the trough: its middle, half its width, height, and the depth of the water */
  trough: { x: 0.6, w: 0.21, d: 0.15, h: 0.13, water: 0.1 },
  /** the collecting tube, upside down: its open end */
  collect: { home: V(0.62, BENCH + 0.052, 0), height: 0.34 },
  /** the flame of the lighted splint, and the way it leans (radians) */
  splint: V(0.98, BENCH + 0.33, 0),
  lean: 2.75,
  /** where each card hangs: on the rack in front of its tube, and on the order board */
  card: { w: 0.185, h: 0.07, y: BENCH + 0.315, z: 0.072 },
  slots: [0, 1, 2, 3].map((i) => V(-0.905 + i * 0.27, BENCH + 0.59, -0.47)),
  /** the panels on the screen: left, top, right and bottom, in metres */
  order: { x0: -1.05, y0: BENCH + 0.85, x1: 0.05, y1: BENCH + 0.475 },
  result: { x0: 0.12, y0: BENCH + 0.85, x1: 1.05, y1: BENCH + 0.415 },
} as const;

export const COLLECT = tubeOf(0.034, SET.collect.height);
/** height of the gas in the collecting tube for a volume in cm³ */
export const gasHeight = (cm: number): number => (cm / 25) * (SET.collect.height - 0.06);

export interface MetalsView {
  half: 'acid' | 'salts';
  slots: readonly (Metal | null)[];
  ranked: boolean;
  /** cm³ in 10 s, by metal, once measured */
  measured: Partial<Record<Metal, number>>;
  /** the metal the gas is coming from now, and for how long */
  from: Metal | null;
  seconds: number;
  gas: number;
  popped: boolean;
  /** by tube: the metal and whether its result can be read */
  dips: readonly { metal: Metal; seen: boolean; reacts: boolean }[];
}

export interface MetalsSet {
  tubes: THREE.Group[];
  liquids: Fill[];
  strips: THREE.Group[];
  /** the clean strips of the second half, each with the copper that forms on it */
  fresh: { object: THREE.Group; coat: THREE.Mesh }[];
  cards: THREE.Mesh[];
  salts: THREE.Mesh[];
  /** the card on the rack that names the acid */
  acid: THREE.Mesh;
  bung: THREE.Group;
  hose: Hose;
  collect: THREE.Group;
  /** the water in the collecting tube, below its gas */
  water: THREE.Mesh;
  bubbles: Specks;
  flame: Flame;
  flash: Vapour;
  screen: BenchScreen;
  draw(v: MetalsView): void;
}

export interface MetalsRig {
  root: THREE.Object3D;
  begin(): MetalsSet;
  end(): void;
}

export const ACID = 0x8fbccd;
export const BLUE = 0x1f72d2;
export const PALE_GREEN = 0xb5dcb9;
const WATER = 0x6fb3cf;

/** The bung with its bent glass tube: its origin is the level of the tube's rim, and the hose is pushed on at `out`. */
export const BUNG_OUT = V(0.062, 0.118, 0);
const bungShape = (): Shape => ({
  solid: [tint(place(new THREE.CylinderGeometry(0.047, 0.036, 0.05, 16), 0, -0.004, 0), 0x8c4a35)],
  clear: [glassPipe([[0, -0.05, 0], [0, 0.085, 0], [0.02, 0.118, 0], [0.07, 0.118, 0]], 0.009)],
});
/** The glass bend at the trough's end of the hose: under the water and up into the collecting tube. */
const BEND: [number, number, number][] = [[0.36, 0.2, 0.03], [0.44, 0.15, 0.03], [0.47, 0.05, 0.02], [0.52, 0.022, 0.004], [0.6, 0.024, 0], [0.62, 0.07, 0]];
export const HOSE_END = V(BEND[0][0], BENCH + BEND[0][1], BEND[0][2]);

export function build(kit: ExhibitKit): Exhibit<MetalsRig> {
  const object = new THREE.Group();
  const ware = new Ware();
  const S = SET;

  /* ---- what never moves goes into the laboratory's batches ---- */
  // the rack: a foot, a top rail in two halves that the tubes stand between, and its ends
  const mid = (S.tubes[0].x + S.tubes[3].x) / 2;
  const long = S.tubes[3].x - S.tubes[0].x + 0.18;
  kit.timber.add(place(new THREE.BoxGeometry(long, 0.026, 0.15), mid, BENCH + 0.013, 0), 0xa9794a);
  for (const z of [-0.057, 0.057]) kit.timber.add(place(new THREE.BoxGeometry(long, 0.03, 0.022), mid, BENCH + 0.315, z), 0xb98a54);
  for (const s of [-1, 1]) kit.timber.add(place(new THREE.BoxGeometry(0.02, 0.33, 0.136), mid + (s * long) / 2, BENCH + 0.165, 0), 0xa9794a);
  // the block the strips stand in, with a symbol in front of each
  kit.timber.add(place(new THREE.BoxGeometry(0.32, 0.05, 0.09), S.strips[0].x + 0.1125, BENCH + 0.025, 0.02), 0x8a5f36);
  METAL_LIST.forEach((m, i) => kit.plates.add(0.062, 0.04, [S.strips[i].x, BENCH + 0.026, 0.0665], words([SYMBOL[m]]), { px: 700 }));
  // the stand the bung waits in
  kit.timber.add(place(new THREE.CylinderGeometry(0.052, 0.058, 0.115, 16), S.bung.home.x, BENCH + 0.0575, 0), 0x9a6d3f);
  // the shelf in the trough, with a gap for the delivery tube, and the block the splint stands in
  for (const x of [-0.033, 0.033]) kit.paint.add(place(new THREE.BoxGeometry(0.022, 0.048, 0.075), S.collect.home.x + x, BENCH + 0.03, 0), 0xb9643f);
  kit.timber.add(place(new THREE.BoxGeometry(0.11, 0.05, 0.09), S.splint.x - 0.115, BENCH + 0.025, 0), 0x9a6d3f);

  /* ---- the set as it stands ready: two meshes ---- */
  const T = S.trough;
  const trough = (): Shape => {
    const wall = (w: number, h: number, d: number, x: number, y: number, z: number) => glassy(place(new THREE.BoxGeometry(w, h, d), x, y, z), 0x9cc0d0, 0.2);
    return {
      clear: [
        wall(T.w * 2, 0.006, T.d * 2, T.x, BENCH + 0.003, 0),
        ...[-1, 1].map((s) => wall(0.006, T.h, T.d * 2, T.x + s * T.w, BENCH + T.h / 2, 0)),
        ...[-1, 1].map((s) => wall(T.w * 2, T.h, 0.006, T.x, BENCH + T.h / 2, s * T.d)),
        glassy(place(new THREE.BoxGeometry(T.w * 2 - 0.012, T.water, T.d * 2 - 0.012), T.x, BENCH + 0.006 + T.water / 2, 0), WATER, 0.38),
        glassPipe(BEND.map(([x, y, z]) => [x, BENCH + y, z]), 0.009),
      ],
    };
  };
  const collectShape = (): Shape => moved(glassTube(COLLECT), 0, S.collect.height, 0, Math.PI);
  const waterIn = (): Shape => ({ clear: [glassy(place(new THREE.CylinderGeometry(COLLECT.r * 0.92, COLLECT.r * 0.92, 1, 16, 1).translate(0, 0.5, 0), 0, 0, 0, 0, 0, 0, [1, S.collect.height - 0.04, 1]), WATER, 0.45)] });
  const stick = (): Shape => moved(splint(0xff8a2a), 0, 0, 0, S.lean);
  const idle = ware.idle([
    ...S.tubes.map((p) => moved(joined(glassTube(BOILING), poured(BOILING, S.level, ACID, 0.3)), p.x, p.y, p.z)),
    ...METAL_LIST.map((m, i) => moved(strip(S.strip.w, S.strip.h, S.strip.d, LOOK[m]), S.strips[i].x, S.strips[i].y, S.strips[i].z)),
    trough(),
    moved(joined(collectShape(), waterIn()), S.collect.home.x, S.collect.home.y, S.collect.home.z),
    moved(bungShape(), S.bung.home.x, S.bung.home.y - 0.02, S.bung.home.z),
    moved(stick(), S.splint.x, S.splint.y, S.splint.z),
  ]);
  object.add(idle);

  /* ---- an experiment ---- */
  let live: { group: THREE.Group; set: MetalsSet; free: () => void } | null = null;

  const begin = (): MetalsSet => {
    end();
    const group = new THREE.Group();
    const part = (w: Shape, to: THREE.Object3D = group): THREE.Group => {
      const g = ware.part(w);
      to.add(g);
      return g;
    };
    part(trough());
    const lit = part(stick());
    lit.position.copy(S.splint);
    const tubes = S.tubes.map((p) => {
      const t = part(glassTube(BOILING));
      t.position.copy(p);
      return t;
    });
    const liquids = tubes.map((t) => {
      const f = new Fill(BOILING, ACID, 0.45);
      t.add(f.mesh);
      return f;
    });
    const strips = METAL_LIST.map((m, i) => {
      const s = part(strip(S.strip.w, S.strip.h, S.strip.d, LOOK[m]));
      s.position.copy(S.strips[i]);
      return s;
    });
    const coatMat = new THREE.MeshStandardMaterial({ color: 0x7a2c12, roughness: 1 });
    const coatGeo = new THREE.DodecahedronGeometry(0.0135, 0);
    const crust = new THREE.BufferGeometry();
    {
      // copper that has settled on the part of a strip that is under the solution: a rough crust of small lumps
      const pos: number[] = [];
      const p = coatGeo.attributes.position;
      let k = 7;
      const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 190; i++) {
        const [x, y, z, s] = [(rnd() - 0.5) * (S.strip.w + 0.004), 0.004 + rnd() * (S.strip.h - 0.008), (rnd() < 0.5 ? -1 : 1) * (S.strip.d / 2 - 0.002), 0.22 + rnd() * 0.3];
        for (let j = 0; j < p.count; j++) pos.push(p.getX(j) * s + x, p.getY(j) * s + y, p.getZ(j) * s * 0.7 + z);
      }
      crust.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      crust.computeVertexNormals();
      coatGeo.dispose();
    }
    const fresh = FRESH.map((m, i) => {
      const o = part(strip(S.strip.w, S.strip.h, S.strip.d, LOOK[m]));
      o.position.copy(S.fresh[i]);
      const coat = new THREE.Mesh(crust, coatMat);
      coat.visible = false;
      o.add(coat);
      return { object: o, coat };
    });
    const cards = METAL_LIST.map((m) => new Card([NAMES[m]], S.card.w, S.card.h, { back: '#fffdf3' }));
    const salts = REFILL.map((s) => new Card(SOLUTIONS[s].name.split(' '), 0.185, 0.085, { back: s === 'copper' ? '#dbeafb' : '#f2f5f7', ink: '#14213a' }));
    const acid = new Card(['Dilute hydrochloric acid   1.0 mol/dm³'], 0.62, 0.052, { back: '#f2f5f7', ink: '#14213a' });
    acid.mesh.position.set(mid, BENCH + 0.026, 0.0765);
    for (const c of [...cards, ...salts, acid]) group.add(c.mesh);
    salts.forEach((c, i) => c.mesh.position.set(S.tubes[i].x, S.card.y, S.card.z));

    const bung = part(bungShape());
    const hose = new Hose(0.0105, 0xb5432f, 26);
    const collect = part(collectShape());
    const water = new THREE.Mesh(new THREE.CylinderGeometry(COLLECT.r * 0.92, COLLECT.r * 0.92, 1, 16, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x2f86b5, transparent: true, opacity: 0.5, roughness: 0.12, depthWrite: false }));
    water.renderOrder = 2;
    collect.add(water);
    const bubbles = new Specks(120, 0xffffff, 0.85);
    const flame = new Flame();
    flame.object.position.copy(S.splint);
    const flash = new Vapour(8, 0.17, 0x2f6bff);
    const screen = new BenchScreen();
    group.add(hose.mesh, bubbles.mesh, flame.object, flash.points, screen.object);

    let shown = '';
    const draw = (v: MetalsView): void => {
      const key = JSON.stringify({ ...v, seconds: Math.floor(v.seconds), gas: v.gas.toFixed(0) });
      if (key === shown) return;
      shown = key;
      const g = screen.g;
      ink.clear(screen);
      const area = (P: { x0: number; y0: number; x1: number; y1: number }) => {
        const [x, y] = [screen.col(P.x0), screen.row(P.y0)];
        return { x, y, w: screen.col(P.x1) - x, h: screen.row(P.y1) - y };
      };
      /* the order board: four places for the cards */
      const o = area(S.order);
      ink.panel(screen, o.x, o.y, o.w, o.h, 'Order of reactivity', v.ranked ? '#1d7a4c' : undefined);
      const cardW = S.card.w * screen.px + 14;
      const cardH = S.card.h * screen.px + 14;
      S.slots.forEach((p, i) => {
        const [cx, cy] = [screen.col(p.x), screen.row(p.y)];
        g.setLineDash(v.ranked ? [] : [9, 7]);
        g.strokeStyle = v.ranked ? '#1d7a4c' : '#5b49b5';
        g.lineWidth = 3;
        g.strokeRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH);
        g.setLineDash([]);
        g.fillStyle = '#8796a3';
        g.font = `800 30px ${ink.head}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(i + 1), cx, cy + 2);
        if (i < 3) {
          g.fillStyle = '#14213a';
          g.font = `800 26px ${ink.head}`;
          g.fillText('>', (cx + screen.col(S.slots[i + 1].x)) / 2, cy + 2);
        }
      });
      g.fillStyle = '#14213a';
      g.font = `700 23px ${ink.text}`;
      const ty = screen.row(S.slots[0].y) - cardH / 2 - 20;
      g.textAlign = 'left';
      g.fillText('most reactive', o.x + 18, ty);
      g.textAlign = 'right';
      g.fillText('least reactive', o.x + o.w - 18, ty);

      const r = area(S.result);
      if (v.half === 'acid') {
        /* the gas from each metal in 10 s */
        ink.panel(screen, r.x, r.y, r.w, r.h, 'Hydrogen given off in 10 s');
        METAL_LIST.forEach((m, i) => {
          const y = r.y + 72 + i * 45;
          const now = v.from === m && v.seconds < 10;
          const value = now ? v.gas : v.measured[m];
          ink.lines(screen, NAMES[m], r.x + 16, y, 150, 25, { bold: true });
          g.fillStyle = '#e3eaee';
          g.fillRect(r.x + 166, y - 15, 194, 30);
          if (value !== undefined) {
            g.fillStyle = now ? '#8db9e8' : '#2f6fc0';
            g.fillRect(r.x + 166, y - 15, (194 * Math.min(25, value)) / 25, 30);
          }
          ink.lines(screen, value === undefined ? 'not collected' : now ? `${(v.seconds ? (value * Math.floor(v.seconds)) / v.seconds : 0).toFixed(0)} cm³ at ${Math.floor(v.seconds)} s` : `${value.toFixed(0)} cm³`, r.x + 372, y, 150, 22, { bold: value !== undefined && !now, colour: value === undefined ? '#6b7a88' : undefined });
        });
      } else {
        /* which metal displaces which */
        ink.panel(screen, r.x, r.y, r.w, r.h, 'Does the metal displace the other?');
        const rows: [Metal, Metal][] = [['zinc', 'copper'], ['iron', 'copper'], ['iron', 'zinc'], ['copper', 'zinc']];
        rows.forEach(([m, salt], i) => {
          const y = r.y + 70 + i * 45;
          const d = v.dips.find((x, k) => x.metal === m && REFILL[k] === salt);
          ink.lines(screen, `${NAMES[m]} in ${SOLUTIONS[salt === 'copper' ? 'copper' : 'zinc'].name}`, r.x + 16, y, 340, 23, { bold: true });
          if (d?.seen) ink.lines(screen, d.reacts ? 'yes' : 'no reaction', r.x + 372, y, 150, 23, { bold: true, colour: d.reacts ? '#1d7a4c' : '#b3261e' });
          else ink.lines(screen, d ? 'watch' : '?', r.x + 372, y, 150, 23, { colour: '#6b7a88' });
        });
      }
      screen.refresh();
    };

    const set: MetalsSet = { acid: acid.mesh, tubes, liquids, strips, fresh, cards: cards.map((c) => c.mesh), salts: salts.map((c) => c.mesh), bung, hose, collect, water, bubbles, flame, flash, screen, draw };
    idle.visible = false;
    object.add(group);
    live = {
      group,
      set,
      free() {
        for (const x of [...liquids, ...cards, ...salts, acid, hose, bubbles, flame, flash, screen]) x.dispose();
        crust.dispose();
        coatMat.dispose();
        water.geometry.dispose();
        water.material.dispose();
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
