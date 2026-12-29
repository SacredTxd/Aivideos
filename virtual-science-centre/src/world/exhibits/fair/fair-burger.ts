// Three trays with halves of buns, patties and slices of cheese, a shelf for the finished burgers, and a gas ring whose
// air can be set. The screen shows the recipe as an equation, and then the equation of the flame in moles.
import * as THREE from 'three';
import type { Exhibit } from '../../../core/types';
import { AIR, type BurgerModel, burn, enough, FUEL, type Item, ITEMS, limiting, RECIPE, STOCK } from '../../../stations/sims/fair/fair-burger.model';
import { type BenchRig, buildBench, INK, type Paint, plate, sheet, write } from '../../bench';
import type { Piece } from '../../body/puppet';
import type { ExhibitKit } from '../../hall';

const TOP = 0.92;
const R = 0.058;
export const TRAYS: Record<Item, { x: number; z: number; w: number; name: string }> = {
  buns: { x: -0.53, z: 0.17, w: 0.42, name: 'Halves of buns' },
  patties: { x: -0.16, z: 0.17, w: 0.26, name: 'Patties' },
  cheese: { x: 0.12, z: 0.17, w: 0.24, name: 'Cheese' },
};
export const SHELF = { x: -0.32, y: 1.18, z: -0.17, w: 0.86 } as const;
export const SPATULA = { rest: [0.34, TOP + 0.05, 0.2], goal: [SHELF.x, SHELF.y + 0.16, 0.02] } as const;
export const RING = { x: 0.58, y: 1.12, z: -0.08 } as const;
export const WHEEL = { x: 0.58, y: 1.02, z: 0.28, r: 0.075 } as const;
/** mol of oxygen for a whole turn of the wheel */
export const TURN = 4;
const MOST = burgers();
function burgers(): number {
  return enough(STOCK, limiting(STOCK));
}

/* ---- where every piece lies on its tray, and where it goes in its burger ---- */
type P3 = [number, number, number];
const onTray = (item: Item, i: number): P3 => {
  const t = TRAYS[item];
  if (item === 'buns') return [t.x + ((i % 5) - 2) * 0.082, TOP + 0.024, t.z + (i < 5 ? -0.055 : 0.06)];
  if (item === 'patties') return [t.x + ((i % 2) - 0.5) * 0.125, TOP + 0.024, t.z + (i < 2 ? -0.055 : 0.06)];
  return [t.x + ((i % 2) - 0.5) * 0.11, TOP + 0.022 + Math.floor(i / 2) * 0.012, t.z];
};
/** the middle of burger b on the shelf */
const plateAt = (b: number): P3 => [SHELF.x + (b - (MOST - 1) / 2) * 0.26, SHELF.y + 0.016, SHELF.z];
/** piece i of an item: the burger it goes into, and how high in it */
const inBurger = (item: Item, i: number): { b: number; up: number } => {
  if (item === 'buns') return i < 5 ? { b: i, up: 0.077 } : { b: i - 5, up: 0 };
  if (item === 'patties') return { b: i, up: 0.042 };
  return { b: Math.floor(i / 2), up: i % 2 ? 0.068 : 0.034 };
};

export interface BurgerView {
  made: number;
  /** how far the newest burger is put together, 0 to 1 */
  building: number;
  picked: Item | null;
  oxygen: number;
  grilling: boolean;
  time: number;
}

export const paintRecipe = (s: BurgerView): Paint => (c, w, h) => {
  sheet(c, w, h);
  const cell = (text: string, x: number, y: number, o: { size?: number; colour?: string; align?: CanvasTextAlign; max?: number } = {}): void => write(c, text, w * x, h * y, h * (o.size ?? 0.082), { colour: o.colour, align: o.align ?? 'center', max: w * (o.max ?? 0.2) });
  const band = (y: number, high: number, colour: string): void => {
    c.fillStyle = colour;
    c.fillRect(0, h * y, w, h * high);
  };
  if (!s.grilling) {
    band(0, 0.19, '#fbe3c0');
    cell('2 halves of a bun + 1 patty + 2 slices of cheese → 1 burger', 0.5, 0.1, { size: 0.098, max: 0.97 });
    const X = [0.43, 0.65, 0.86];
    ['Halves of buns', 'Patties', 'Cheese'].forEach((t, i) => cell(t, X[i], 0.28));
    const rows: [string, (i: Item) => string][] = [
      ['At the start', (i) => `${STOCK[i]}`],
      ['Used', (i) => `${s.made * RECIPE[i]}`],
      ['Left over', (i) => `${STOCK[i] - s.made * RECIPE[i]}`],
      ['Alone enough for', (i) => (s.made >= MOST ? `${STOCK[i]} ÷ ${RECIPE[i]} = ${enough(STOCK, i)}` : '?')],
    ];
    rows.forEach(([name, value], r) => {
      const y = 0.42 + r * 0.15;
      if (r === 2) band(y - 0.075, 0.15, '#eef3f7');
      cell(name, 0.02, y, { align: 'left', max: 0.28 });
      ITEMS.forEach((item, i) => cell(value(item), X[i], y, { size: 0.092, colour: s.made >= MOST && r === 2 && value(item) === '0' ? '#a8231a' : INK }));
    });
    return;
  }
  const a = burn(FUEL, s.oxygen);
  band(0, 0.19, '#d9e8f7');
  const X = [0.36, 0.53, 0.71, 0.88];
  // the equation, each formula over its own column
  ['C₃H₈', '5O₂', '3CO₂', '4H₂O'].forEach((t, i) => cell(t, X[i], 0.1, { size: 0.12 }));
  ['+', '→', '+'].forEach((t, i) => cell(t, (X[i] + X[i + 1]) / 2, 0.1, { size: 0.12 }));
  cell('The flame', 0.02, 0.1, { align: 'left', size: 0.09, max: 0.26 });
  const n = (v: number): string => v.toFixed(2);
  const rows: [string, string[]][] = [
    ['At the start, in mol', [n(FUEL), n(s.oxygen), '0', '0']],
    ['Used or made', [`−${n(FUEL - a.propane)}`, `−${n(s.oxygen - a.oxygen)}`, `+${n(a.carbonDioxide)}`, `+${n(a.water)}`]],
    ['Afterwards, in mol', [n(a.propane), n(a.oxygen), n(a.carbonDioxide), n(a.water)]],
  ];
  rows.forEach(([name, list], r) => {
    const y = 0.3 + r * 0.17;
    if (r === 2) band(y - 0.085, 0.17, '#eef3f7');
    cell(name, 0.02, y, { align: 'left', max: 0.26 });
    list.forEach((v, i) => cell(v, X[i], y, { size: 0.092, colour: r === 2 && i < 2 && Number(v) === 0 ? '#a8231a' : INK }));
  });
  cell(a.limit === 'oxygen' ? 'Oxygen is the limiting reactant. Propane is left over.' : a.limit === 'propane' ? 'Propane is the limiting reactant. Oxygen is left over.' : 'Just right: 0.50 mol of propane needs 5 × 0.50 = 2.50 mol of oxygen.', 0.5, 0.83, { colour: a.limit === 'both' ? '#2c6a1e' : '#a8231a', max: 0.96 });
  cell(`${n(a.carbonDioxide)} mol of CO₂ is ${n(a.carbonDioxide)} × 44 = ${Math.round(a.carbonDioxide * 44)} g`, 0.5, 0.94, { size: 0.074, max: 0.96 });
};

export type BurgerRig = BenchRig & { pose(s: BurgerView, spatula: THREE.Vector3): void };
export const view = (m: BurgerModel, building: number, time: number): BurgerView => ({ made: m.made, building, picked: m.picked, oxygen: m.mol, grilling: m.grilling, time });

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const idle: BurgerView = { made: 0, building: 1, picked: null, oxygen: AIR.least, grilling: false, time: 0 };
  const disc = (r: number, h: number, colour: number): Piece => [new THREE.CylinderGeometry(r, r, h, 22).translate(0, h / 2, 0), colour];
  const cone = (r: number, h: number, colour: number): Piece[] =>
    Array.from({ length: 12 }, (_, i): Piece => {
      const a = (i / 12) * Math.PI * 2;
      return [new THREE.ConeGeometry(r, h, 10).translate(Math.cos(a) * 0.075, h / 2, Math.sin(a) * 0.075), colour];
    });
  const parts: Record<string, Piece[]> = {
    spatula: [
      [new THREE.BoxGeometry(0.1, 0.006, 0.09).translate(-0.03, -0.02, 0), 0xb9c0c6],
      [new THREE.BoxGeometry(0.16, 0.01, 0.018).rotateZ(0.3).translate(0.085, 0.002, 0), 0xb9c0c6],
      [new THREE.CylinderGeometry(0.014, 0.014, 0.12, 12).rotateZ(Math.PI / 2 + 0.3).translate(0.2, 0.038, 0), 0x2f3944],
    ],
    wheel: [
      [new THREE.TorusGeometry(WHEEL.r, 0.013, 10, 32), 0x2f7fd8],
      ...[0, 1, 2].map((i): Piece => [new THREE.BoxGeometry(WHEEL.r * 2, 0.013, 0.013).rotateZ((i * Math.PI) / 3), 0x2f7fd8]),
      [new THREE.SphereGeometry(0.018, 12, 8).translate(0, WHEEL.r, 0.012), 0xfff4d8],
    ],
    soot: [[new THREE.CylinderGeometry(0.095, 0.095, 0.004, 24), 0x14161a]],
  };
  for (let i = 0; i < STOCK.buns; i++)
    parts[`buns${i}`] = i < 5 ? [[new THREE.SphereGeometry(R, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1), 0xd99a4e], disc(R, 0.002, 0xf3dcae), ...Array.from({ length: 9 }, (_, k): Piece => [new THREE.SphereGeometry(0.0034, 6, 4).translate(Math.cos(k * 2.4) * 0.011 * Math.sqrt(k), 0.0415 - 0.0009 * k, Math.sin(k * 2.4) * 0.011 * Math.sqrt(k)), 0xfbeccb])] : [disc(R, 0.03, 0xd99a4e), [new THREE.CylinderGeometry(R * 0.97, R * 0.97, 0.004, 22).translate(0, 0.032, 0), 0xf3dcae]];
  for (let i = 0; i < STOCK.patties; i++) parts[`patties${i}`] = [disc(R * 1.03, 0.026, 0x5b3320)];
  for (let i = 0; i < STOCK.cheese; i++) parts[`cheese${i}`] = [[new THREE.BoxGeometry(R * 1.75, 0.008, R * 1.75).translate(0, 0.004, 0), 0xf4b52e]];
  const b = buildBench(kit, {
    name: 'fair-burger',
    width: 1.6,
    depth: 0.7,
    top: TOP,
    colour: 0xe08a1e,
    board: { high: 2.36, colour: 0x4d2f10, title: 'A recipe in moles' },
    parts,
    glass: { blue: cone(0.022, 0.09, 0x3b8df2), core: cone(0.011, 0.05, 0xbfe6ff), yellow: cone(0.026, 0.13, 0xffb52e) },
    grips: { spatula: [0.34, 0.12, 0.16], wheel: [0.22, 0.22, 0.1], buns: [0.42, 0.1, 0.25], patties: [0.26, 0.1, 0.25], cheese: [0.22, 0.1, 0.2] },
    screen: { x: 0, y: 1.98, w: 1.5, h: 0.54, idle: paintRecipe(idle) },
    shot: { position: [0, 1.75, 2.95], target: [0, 1.6, -0.1], fov: 38 },
  });
  for (const t of Object.values(TRAYS)) {
    kit.paint.box(t.w, 0.014, 0.26, t.x, TOP + 0.007, t.z, 0x2f3944);
    plate(kit, t.name, t.x, TOP - 0.115, 0.7 / 2 - 0.02, t.w, 0.06);
  }
  plate(kit, 'Air', WHEEL.x, TOP - 0.115, 0.7 / 2 - 0.02, 0.2, 0.07);
  // the shelf with its plates, and the gas ring on its stove
  kit.timber.box(SHELF.w, 0.02, 0.2, SHELF.x, SHELF.y - 0.01, SHELF.z, 0xc49762);
  for (const s of [-1, 1]) kit.steel.box(0.02, SHELF.y - TOP - 0.02, 0.16, SHELF.x + s * (SHELF.w / 2 - 0.05), (SHELF.y + TOP) / 2 - 0.01, SHELF.z, 0x8c949e);
  for (let i = 0; i < MOST; i++) kit.paint.cyl(0.095, 0.07, 0.014, plateAt(i)[0], SHELF.y, SHELF.z, 0xfdfcf6, 26);
  kit.steel.box(0.3, 0.13, 0.28, RING.x, TOP + 0.065, RING.z, 0x5b646d);
  kit.steel.add(new THREE.TorusGeometry(0.075, 0.016, 10, 28).rotateX(Math.PI / 2).translate(RING.x, TOP + 0.15, RING.z), 0x3a3f45);
  for (const a of [0, Math.PI / 2]) kit.steel.box(0.3, 0.012, 0.014, RING.x, TOP + 0.33, RING.z, 0x3a3f45, a);
  for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) kit.steel.box(0.012, 0.2, 0.012, RING.x + x * 0.144, TOP + 0.23, RING.z + z * 0.144, 0x3a3f45);
  kit.steel.cyl(0.11, 0.095, 0.03, RING.x, TOP + 0.336, RING.z, 0x2b2f34, 26);
  kit.steel.cyl(0.015, 0.018, 0.1, WHEEL.x, TOP, WHEEL.z - 0.02, 0x8c949e, 10);

  const rig = b.rig as BurgerRig;
  rig.pose = (s, spatula) => {
    for (const item of ITEMS)
      for (let i = 0; i < STOCK[item]; i++) {
        const { b: n, up } = inBurger(item, i);
        const from = onTray(item, i);
        const newest = n === s.made - 1;
        const k = n >= s.made ? 0 : newest ? THREE.MathUtils.smoothstep(s.building * 1.5 - up * 5.5, 0, 1) : 1;
        const to = plateAt(n);
        const lift = Math.sin(Math.PI * k) * 0.12;
        rig.works.at(`${item}${i}`, from[0] + (to[0] - from[0]) * k, from[1] + (to[1] + up - from[1]) * k + lift, from[2] + (to[2] - from[2]) * k, 0, item === 'cheese' ? 0.5 * k * ((i % 2) + 0.4) : 0, 0);
      }
    rig.works.at('spatula', spatula.x, spatula.y, spatula.z);
    rig.works.at('wheel', WHEEL.x, WHEEL.y, WHEEL.z, 0, 0, (-(s.oxygen - AIR.least) / TURN) * Math.PI * 2);
    rig.grip('wheel', WHEEL.x, WHEEL.y, WHEEL.z);
    // the flame: yellow and tall with too little air, blue and short with enough
    const poor = s.grilling ? Math.min(1, burn(FUEL, s.oxygen).propane / 0.3) : 0;
    const flick = 1 + 0.08 * Math.sin(s.time * 17) + 0.05 * Math.sin(s.time * 29);
    const y = TOP + 0.155;
    if (s.grilling) {
      if (poor > 0.01) rig.glass!.at('yellow', RING.x, y, RING.z, 0, 0, 0, 1, (0.55 + 0.6 * poor) * flick, 1);
      else rig.glass!.hide('yellow');
      rig.glass!.at('blue', RING.x, y, RING.z, 0, 0, 0, 1, (1.1 - 0.55 * poor) * (0.5 + 0.5 * flick), 1);
      rig.glass!.at('core', RING.x, y, RING.z, 0, 0, 0, 1, 1.1 - 0.7 * poor, 1);
    } else for (const f of ['yellow', 'blue', 'core']) rig.glass!.hide(f);
    if (poor > 0.01) rig.works.at('soot', RING.x, TOP + 0.334, RING.z);
    else rig.works.hide('soot');
    rig.draw(paintRecipe(s));
  };
  rig.pose(idle, new THREE.Vector3(...SPATULA.rest));
  rig.grip('spatula', SPATULA.rest[0] + 0.08, SPATULA.rest[1], SPATULA.rest[2]);
  for (const [k, t] of Object.entries(TRAYS)) rig.grip(k, t.x, TOP + 0.05, t.z);
  return b.exhibit();
}
