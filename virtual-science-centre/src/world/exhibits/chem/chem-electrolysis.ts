// The electrolysis cell in the plant yard: a bench under a shelter of its own, with a two-tube cell of glass (a
// voltameter), a d.c. supply with a switch and two leads, a bottle of dilute and one of concentrated sodium chloride
// solution, and a block with two splints and two damp litmus papers. At night a lamp under the roof lights it. While
// nobody works here the set stands ready as two meshes; the parts the student handles are made when the experiment
// starts and freed when it stops.
import * as THREE from 'three';
import { boxCollider, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { HALF_EQUATIONS } from '../../../stations/data/chem/chem-electrolysis';
import type { Gas, LeadId, Side, Solution, Tester } from '../../../stations/sims/chem/chem-electrolysis.model';
import { HALL_COLOURS } from '../../campus/base/signs';
import { Lead, bottle, crocodile, words } from '../../chem/bits';
import { BENCH, BenchScreen, Fill, Flame, type Profile, type Shape, Specks, Stream, Vapour, type Vessel, Ware, glassPipe, glassy, ink, joined, lathe, moved, rod } from '../../chem/glassware';
import type { ExhibitKit } from '../../hall';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** half the distance between the tubes, and the heights of the cell's parts above the bench */
const LIMB = 0.2;
const H = { terminal: 0.095, bung: 0.15, foot: 0.17, bridge: 0.225, electrode: 0.31, full: 0.305, zero: 0.655, tap: 0.69, jet: 0.76, bulb: 0.585, mouth: 0.75 } as const;

/** Where things stand, in the exhibit's own space. */
export const SET = {
  limb: LIMB,
  h: H,
  r: 0.034,
  sides: { left: V(-LIMB, BENCH, 0), right: V(LIMB, BENCH, 0) } as Record<Side, THREE.Vector3>,
  /** the supply: its middle, its terminals, the pin of its switch */
  supply: { x: -0.82, w: 0.36, h: 0.2, d: 0.2 },
  post: { red: V(-0.92, BENCH + 0.225, -0.02), black: V(-0.72, BENCH + 0.225, -0.02) } as Record<LeadId, THREE.Vector3>,
  lever: V(-0.82, BENCH + 0.082, 0.105),
  /** how far the lever is tipped about its pin: up is on, down is off */
  throw: { on: 0.75, off: 2.4 },
  /** the clips: hanging on the edge of their block, and the way their wires leave them */
  clips: { red: V(-0.535, BENCH + 0.105, 0.05), black: V(-0.42, BENCH + 0.105, 0.05) } as Record<LeadId, THREE.Vector3>,
  bottles: { dilute: V(0.46, BENCH, 0.02), concentrated: V(0.61, BENCH, 0.02) } as Record<Solution, THREE.Vector3>,
  bottle: { r: 0.052, h: 0.15 },
  /** where a bottle is held to pour, how far it is tipped, and where the solution goes in */
  pour: V(0.19, BENCH + 0.855, 0.02),
  tip: 2.0,
  into: V(0, BENCH + H.mouth - 0.03, 0),
  /** the working ends of the testers in their block, and how far one leans at a jet, clear of the tube below it */
  testers: { lit: V(0.79, BENCH + 0.28, 0.03), glow: V(0.87, BENCH + 0.28, 0.03), blue: V(0.95, BENCH + 0.28, 0.03), red: V(1.03, BENCH + 0.28, 0.03) } as Record<Tester, THREE.Vector3>,
  lean: 0.3,
  /** where a tester is held, above the jet of a tube */
  jet: { left: V(-LIMB, BENCH + H.jet + 0.03, 0.03), right: V(LIMB, BENCH + H.jet + 0.03, 0.03) } as Record<Side, THREE.Vector3>,
  panels: { left: { x0: -1.05, x1: -0.33 }, right: { x0: 0.33, x1: 1.05 }, y0: BENCH + 0.83, y1: BENCH + 0.32 },
} as const;

/** the height of the solution in a tube, above the bench, when it holds this many cm³ of gas */
export const surface = (cm: number): number => H.zero - ((H.zero - H.full) * cm) / 50;

/** The bulb in the middle that the solution is poured into. Its origin is where it joins the riser. */
const BULB: Vessel = {
  floor: 0.004,
  rim: H.mouth - H.bulb - 0.01,
  radius: (y) => (y < 0.05 ? 0.014 + 0.058 * Math.sin((Math.PI / 2) * Math.min(1, y / 0.05)) : 0.072),
};
export const RESERVOIR = { low: 0.05, high: 0.125 } as const;

export interface CellView {
  solution: Solution | null;
  /** by side: which electrode it is, the gas, its volume, and whether it has been named */
  sides: Record<Side, { end: 'cathode' | 'anode' | null; gas: Gas; volume: number; named: boolean }>;
  alkaline: boolean;
}

export interface CellSet {
  water: Record<Side, THREE.Mesh>;
  gas: Record<Side, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>>;
  low: THREE.Mesh;
  bulb: Fill;
  taps: Record<Side, THREE.Group>;
  lever: THREE.Group;
  clips: Record<LeadId, THREE.Group>;
  leads: Record<LeadId, Lead>;
  bottles: Record<Solution, THREE.Group>;
  stream: Stream;
  testers: Record<Tester, THREE.Group>;
  /** the end of each tester that changes: the ember of a splint, or the paper */
  ends: Record<Tester, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>>;
  flames: { lit: Flame; glow: Flame };
  flash: Vapour;
  bubbles: Specks;
  cations: Specks;
  anions: Specks;
  screen: BenchScreen;
  draw(v: CellView): void;
}

export interface CellRig {
  root: THREE.Object3D;
  begin(): CellSet;
  end(): void;
}

const RED = 0xc8372d;
const BLACK = 0x22262d;
export const BRINE = 0x5aa9c8;
export const CHLORINE = 0xc5d95a;

/** One of the taps at the top of a tube: shut it lies across, open it stands along the tube. */
const tap = (): Shape => ({ solid: [tint(place(new THREE.BoxGeometry(0.07, 0.016, 0.012), 0, 0, 0.034), 0x2e6fd0), tint(rod([0, 0, 0.012], [0, 0, 0.034], 0.012, 10), 0x255bb0)] });
/** A tester's handle. Its origin is its working end; the stick runs up from it, to be turned over. */
const stick = (paper: boolean): Shape =>
  paper
    ? { solid: [tint(rod([0, 0.085, 0], [0, 0.29, 0], 0.0055, 8), 0xa9b4bf), tint(place(new THREE.BoxGeometry(0.02, 0.02, 0.012), 0, 0.09, 0), 0x6d7681)] }
    : { solid: [tint(rod([0, 0.026, 0], [0, 0.3, 0], 0.0065, 6), 0xd9b77a), tint(rod([0, 0.004, 0], [0, 0.03, 0], 0.0068, 6), 0x2c2119)] };
const PAPERS: Record<Tester, number> = { lit: 0xff8a2a, glow: 0xff5a1e, blue: 0x3b62c9, red: 0xd2454c };
export const paperOf = (t: Tester): number => PAPERS[t];
const endShape = (t: Tester): THREE.BufferGeometry => (t === 'lit' || t === 'glow' ? new THREE.SphereGeometry(0.0095, 10, 8) : place(new THREE.BoxGeometry(0.036, 0.085, 0.003), 0, 0.0425, 0));

export function build(kit: ExhibitKit): Exhibit<CellRig> {
  const object = new THREE.Group();
  const ware = new Ware();
  const S = SET;
  const purple = new THREE.Color(HALL_COLOURS.chem.main).getHex();

  /* ---- the shelter: a slab, four posts, a flat roof with a lamp under it, a back wall, and the name on the edge of the roof ---- */
  const DARK = 0x4a515a;
  kit.stone.box(4.1, 0.06, 2.9, 0, 0.03, 0.15, 0xcfd2d4);
  for (const x of [-1.8, 1.8]) for (const z of [-0.95, 1.2]) kit.steel.box(0.09, 2.85, 0.09, x, 1.45, z, DARK);
  kit.steel.box(4.0, 0.1, 2.6, 0, 2.92, 0.12, 0xaeb6bd);
  kit.steel.box(4.04, 0.22, 0.06, 0, 2.9, 1.42, purple);
  kit.paint.box(3.52, 2.1, 0.05, 0, 1.5, -0.95, 0xdfe5e8);
  for (let x = -1.6; x <= 1.61; x += 0.4) kit.paint.box(0.03, 2.1, 0.03, x, 1.5, -0.915, 0xc3ccd2);
  kit.lamp.box(1.6, 0.03, 0.16, 0, 2.855, 0.25, 0xf2efe6);
  kit.steel.box(1.7, 0.03, 0.22, 0, 2.875, 0.25, 0x30363d);
  kit.plates.add(1.5, 0.2, [0, 2.9, 1.455], words(['The cell house'], { back: `#${purple.toString(16).padStart(6, '0')}`, ink: '#ffffff' }));
  // the bench
  kit.paint.box(2.5, 0.87, 0.84, 0, 0.435, -0.18, 0xe6e9ec);
  kit.stone.box(2.6, 0.05, 0.96, 0, BENCH - 0.025, -0.18, 0x2b323c);
  kit.colliders.push(boxCollider(0, 1, -0.2, 2.6, 2, 1.0), boxCollider(0, 1.3, -0.95, 3.7, 2.6, 0.14));
  for (const x of [-1.8, 1.8]) for (const z of [-0.95, 1.2]) kit.colliders.push(boxCollider(x, 1.4, z, 0.16, 2.8, 0.16));

  /* ---- what never moves on the bench ---- */
  // the supply, its two terminals and the plate of its switch
  const P = S.supply;
  kit.paint.box(P.w, P.h, P.d, P.x, BENCH + P.h / 2, 0, 0x39424e);
  for (const [l, c] of [['red', RED], ['black', 0x0d0f13]] as [LeadId, number][]) kit.paint.cyl(0.016, 0.019, 0.032, S.post[l].x, BENCH + P.h, S.post[l].z, c, 12);
  kit.plates.add(0.33, 0.034, [P.x, BENCH + P.h - 0.021, P.d / 2 + 0.002], words(['+   d.c. supply   −'], { back: null, ink: '#ffffff' }), { px: 700 });
  kit.plates.add(0.1, 0.156, [S.lever.x, S.lever.y - 0.002, P.d / 2 + 0.002], (c, w, h) => {
    c.fillStyle = '#eef1f5';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.17}px sans-serif`;
    c.fillText('on', w * 0.5, h * 0.11);
    c.fillText('off', w * 0.5, h * 0.9);
  }, { px: 800 });
  // the block the clips wait on, the frame of the cell, and the block of the testers
  kit.timber.box(0.24, 0.02, 0.09, -0.478, BENCH + 0.01, 0.05, 0x9a6d3f);
  kit.timber.box(0.64, 0.024, 0.2, 0, BENCH + 0.012, -0.02, 0x9a6d3f);
  for (const s of [-1, 1]) kit.steel.cyl(0.0085, 0.0085, 0.62, s * 0.29, BENCH + 0.02, -0.05, 0x8d959e, 8);
  for (const y of [H.bridge + 0.06, 0.6]) kit.steel.beam([-0.29, BENCH + y, -0.05], [0.29, BENCH + y, -0.05], 0.014, 0x8d959e);
  kit.timber.box(0.34, 0.045, 0.1, 0.91, BENCH + 0.0225, 0.03, 0x9a6d3f);

  /* ---- the set as it stands ready: two meshes ---- */
  const cell = (): Shape => {
    const clear: THREE.BufferGeometry[] = [
      glassPipe([[-LIMB, BENCH + H.bridge, 0], [0, BENCH + H.bridge, 0], [LIMB, BENCH + H.bridge, 0]], 0.017),
      place(glassy(lathe([[0.014, H.bridge], [0.014, H.bulb], [0.05, H.bulb + 0.018], [0.075, H.bulb + 0.05], [0.075, H.mouth - 0.01], [0.081, H.mouth]], 22)), 0, BENCH, 0),
    ];
    const solid: THREE.BufferGeometry[] = [];
    const marks = (x: number) => {
      for (let cm = 0; cm <= 50; cm += 10) solid.push(tint(place(new THREE.BoxGeometry(0.022, 0.0028, 0.002), x + 0.012, BENCH + surface(cm), S.r + 0.0005), 0x14213a));
      for (let cm = 5; cm < 50; cm += 10) solid.push(tint(place(new THREE.BoxGeometry(0.012, 0.0022, 0.002), x + 0.016, BENCH + surface(cm), S.r + 0.0005), 0x14213a));
    };
    for (const s of [-1, 1]) {
      const x = s * LIMB;
      const wall: Profile = [[S.r, H.foot - 0.01], [S.r, H.zero], [0.012, H.tap - 0.012], [0.0085, H.tap + 0.02], [0.0065, H.jet]];
      clear.push(place(glassy(lathe(wall, 20)), x, BENCH, 0));
      solid.push(
        tint(rod([x, BENCH + H.terminal, 0], [x, BENCH + H.foot, 0], 0.006, 8), 0xc9a24a),
        tint(rod([x, BENCH + H.foot - 0.005, 0], [x, BENCH + H.electrode, 0], 0.0105, 10), 0x23262b),
        tint(place(new THREE.CylinderGeometry(0.037, 0.031, 0.036, 16), x, BENCH + H.bung + 0.005, 0), 0x8c4a35),
      );
      marks(x);
    }
    return { solid, clear };
  };
  const drawn = (s: Solution): Shape => bottle(S.bottle.r, S.bottle.h, BRINE, s === 'dilute' ? 0x2e6fd0 : 0xd9822b, s === 'dilute' ? 0.35 : 0.6);
  // the names of the solutions stand on the bench in front of the bottles
  kit.plates.add(0.14, 0.05, [S.bottles.dilute.x, BENCH + 0.028, 0.1], words(['dilute', 'NaCl(aq)']), { px: 900 });
  kit.plates.add(0.14, 0.05, [S.bottles.concentrated.x + 0.005, BENCH + 0.028, 0.1], words(['concentrated', 'NaCl(aq)']), { px: 900 });
  const tester = (t: Tester): Shape => moved(stick(t === 'blue' || t === 'red'), 0, 0, 0, Math.PI);
  const lever = (): Shape => ({ solid: [tint(place(new THREE.BoxGeometry(0.026, 0.056, 0.018), 0, 0.03, 0), 0xf2c230), tint(rod([-0.02, 0, 0], [0.02, 0, 0], 0.011, 10), 0x8d959e)] });
  const idleLead = (l: LeadId): Shape => {
    const a = S.post[l];
    const b = S.clips[l];
    const path = new THREE.CatmullRomCurve3([a, V(a.x + 0.05, a.y + 0.06, 0.03), V(b.x - 0.06, b.y - 0.02, 0.09), V(b.x, b.y - 0.085, b.z)]);
    return { solid: [tint(new THREE.TubeGeometry(path, 20, 0.0075, 6), l === 'red' ? RED : BLACK)] };
  };
  const idle = ware.idle([
    cell(),
    moved(tap(), -LIMB, BENCH + H.tap, 0),
    moved(tap(), LIMB, BENCH + H.tap, 0),
    { solid: lever().solid!.map((g) => place(g, S.lever.x, S.lever.y, S.lever.z, S.throw.off)) },
    ...(['red', 'black'] as LeadId[]).flatMap((l) => [idleLead(l), moved(crocodile(l === 'red' ? RED : BLACK), S.clips[l].x, S.clips[l].y, S.clips[l].z)]),
    ...(['dilute', 'concentrated'] as Solution[]).map((s) => moved(drawn(s), S.bottles[s].x, S.bottles[s].y, S.bottles[s].z)),
    ...(['lit', 'glow', 'blue', 'red'] as Tester[]).map((t) => {
      const p = S.testers[t];
      return moved(joined(tester(t), { solid: [tint(place(endShape(t), 0, 0, 0, 0, 0, Math.PI), t === 'lit' || t === 'glow' ? 0x2c2119 : PAPERS[t])] }), p.x, p.y, p.z);
    }),
  ]);
  object.add(idle);

  /* ---- an experiment ---- */
  let live: { group: THREE.Group; set: CellSet; free: () => void } | null = null;

  const begin = (): CellSet => {
    end();
    const group = new THREE.Group();
    const part = (w: Shape): THREE.Group => {
      const g = ware.part(w);
      group.add(g);
      return g;
    };
    const both = <K extends string, T>(keys: readonly K[], make: (k: K) => T): Record<K, T> => Object.fromEntries(keys.map((k) => [k, make(k)])) as Record<K, T>;
    const SIDES: readonly Side[] = ['left', 'right'];
    const LEADS: readonly LeadId[] = ['red', 'black'];
    const TESTERS: readonly Tester[] = ['lit', 'glow', 'blue', 'red'];
    part(cell());
    const taps = both(SIDES, (s) => {
      const t = part(tap());
      t.position.set(S.sides[s].x, BENCH + H.tap, 0);
      return t;
    });
    const lev = part(lever());
    lev.position.copy(S.lever);
    lev.rotation.x = S.throw.off;

    /* the solution: a column in each tube, the pipe between them, and the bulb; and the gas above it */
    const column = new THREE.CylinderGeometry(S.r * 0.93, S.r * 0.93, 1, 18, 1).translate(0, 0.5, 0);
    const brine = new THREE.MeshStandardMaterial({ color: BRINE, transparent: true, opacity: 0.62, roughness: 0.12, depthWrite: false });
    const water = both(SIDES, (s) => {
      const m = new THREE.Mesh(column, brine);
      m.position.set(S.sides[s].x, BENCH + H.foot, 0);
      m.renderOrder = 2;
      group.add(m);
      return m;
    });
    const gas = both(SIDES, (s) => {
      const m = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(column, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0, roughness: 0.6, depthWrite: false }));
      m.position.set(S.sides[s].x, BENCH, 0);
      m.renderOrder = 2;
      group.add(m);
      return m;
    });
    const low = new THREE.Mesh(rod([-LIMB + 0.03, H.bridge, 0], [LIMB - 0.03, H.bridge, 0], 0.0145, 10), brine);
    low.position.y = BENCH;
    low.renderOrder = 2;
    const riser = new THREE.Mesh(rod([0, H.bridge, 0], [0, H.bulb + 0.006, 0], 0.012, 10), brine);
    riser.renderOrder = 2;
    low.add(riser);
    group.add(low);
    const bulb = new Fill(BULB, BRINE, 0.62);
    bulb.mesh.position.set(0, BENCH + H.bulb, 0);
    group.add(bulb.mesh);

    const clips = both(LEADS, (l) => part(crocodile(l === 'red' ? RED : BLACK)));
    const leads = both(LEADS, (l) => new Lead(l === 'red' ? RED : BLACK, S.post[l], V(0.05, 0.1, 0.06)));
    for (const l of LEADS) {
      clips[l].position.copy(S.clips[l]);
      group.add(leads[l].wire.mesh);
    }
    const bottles = both(['dilute', 'concentrated'] as const, (s) => {
      const b = part(drawn(s));
      b.position.copy(S.bottles[s]);
      return b;
    });
    const stream = new Stream(BRINE, 0.7);
    group.add(stream.mesh);

    const testers = both(TESTERS, (t) => {
      const g = part(tester(t));
      g.position.copy(S.testers[t]);
      return g;
    });
    const ends = both(TESTERS, (t) => {
      const splint = t === 'lit' || t === 'glow';
      const m = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(endShape(t), new THREE.MeshStandardMaterial({ color: PAPERS[t], roughness: 0.8, emissive: splint ? PAPERS[t] : 0x000000, emissiveIntensity: splint ? 1.6 : 0 }));
      m.rotation.z = Math.PI;
      testers[t].add(m);
      return m;
    });
    const flames = { lit: new Flame(), glow: new Flame() };
    testers.lit.add(flames.lit.object);
    testers.glow.add(flames.glow.object);
    const flash = new Vapour(8, 0.15, 0x2f6bff);
    const bubbles = new Specks(70, 0xffffff, 0.85);
    const cations = new Specks(12, 0xe2531f, 1, { detail: 1 });
    const anions = new Specks(12, 0x5b2fc0, 1, { detail: 1 });
    const screen = new BenchScreen();
    group.add(flash.points, bubbles.mesh, cations.mesh, anions.mesh, screen.object);

    let shown = '';
    const draw = (v: CellView): void => {
      const round = (s: Side) => Math.round(v.sides[s].volume);
      const key = JSON.stringify([v, round('left'), round('right')], (k, x: unknown) => (k === 'volume' ? undefined : x));
      if (key === shown) return;
      shown = key;
      const g = screen.g;
      ink.clear(screen);
      for (const side of SIDES) {
        const q = v.sides[side];
        const x = screen.col(S.panels[side].x0);
        const w = screen.col(S.panels[side].x1) - x;
        const y = screen.row(S.panels.y0);
        const h = screen.row(S.panels.y1) - y;
        const name = q.end === 'cathode' ? 'Cathode (−)' : q.end === 'anode' ? 'Anode (+)' : `The ${side}-hand electrode`;
        ink.panel(screen, x, y, w, h, name, q.end === 'anode' ? '#b3261e' : q.end === 'cathode' ? '#22262d' : undefined);
        const row = (text: string, at: number, size = 24, o: { bold?: boolean; colour?: string } = {}) => {
          g.font = `${o.bold ? 700 : 600} ${size}px ${ink.text}`;
          g.fillStyle = o.colour ?? '#14213a';
          g.textAlign = 'left';
          g.textBaseline = 'middle';
          g.fillText(text, x + 16, y + at, w - 30);
        };
        if (!q.end) {
          ink.lines(screen, 'Clip a lead here. The electrode joined to the negative terminal is the cathode.', x + 16, y + 76, w - 32, 24);
          continue;
        }
        g.fillStyle = q.end === 'cathode' ? '#e2531f' : '#5b2fc0';
        g.beginPath();
        g.arc(x + 25, y + 76, 9, 0, Math.PI * 2);
        g.fill();
        g.font = `600 24px ${ink.text}`;
        g.fillStyle = '#14213a';
        g.textAlign = 'left';
        g.fillText(q.end === 'cathode' ? 'Na⁺ and H⁺ move here' : v.solution === 'concentrated' ? 'OH⁻ and many Cl⁻ move here' : 'Cl⁻ and OH⁻ move here', x + 44, y + 77, w - 56);
        row(`Gas: ${q.named ? q.gas : '?'}`, 118, 28, { bold: true, colour: q.named ? '#1d7a4c' : undefined });
        row(`${round(side)} cm³ collected`, 156, 26, { bold: true });
        if (q.named) {
          row(q.gas === 'hydrogen' ? 'H⁺ is discharged:' : q.gas === 'oxygen' ? 'OH⁻ is discharged:' : 'Cl⁻ is discharged:', 198);
          row(HALF_EQUATIONS[q.gas], 230, 24, { bold: true });
          if (q.end === 'cathode' && v.alkaline) row('Solution here: alkaline', 266, 24, { bold: true, colour: '#1f4fa8' });
        }
      }
      screen.refresh();
    };

    const set: CellSet = { water, gas, low, bulb, taps, lever: lev, clips, leads, bottles, stream, testers, ends, flames, flash, bubbles, cations, anions, screen, draw };
    idle.visible = false;
    object.add(group);
    live = {
      group,
      set,
      free() {
        for (const x of [bulb, leads.red, leads.black, stream, flames.lit, flames.glow, flash, bubbles, cations, anions, screen]) x.dispose();
        column.dispose();
        brine.dispose();
        low.geometry.dispose();
        riser.geometry.dispose();
        for (const s of SIDES) gas[s].material.dispose();
        for (const t of TESTERS) {
          ends[t].geometry.dispose();
          ends[t].material.dispose();
        }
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
