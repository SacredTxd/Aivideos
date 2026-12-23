// The mineral bench: a tub of sea salts with a scoop, a balance, a tall measuring cylinder with a stirring rod and a
// hydrometer; a rack with four samples of a top-up solution and a shelf with four reagents; and the dosing cylinder,
// whose handle pushes the solution into the reef tank behind the wall. Screens show what is in sea water, and the
// calcium in the tank. The vessels are drawn a little larger than they are, so that the student can see into them.
// Built round its own origin: the visitor stands on the +z side, and the back wall of the reef tank is at z = -1.4.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { AQUA_MINERALS } from '../../../stations/data/aqua/aqua-minerals';
import { REAGENTS, SALTS_PER_DM3, TESTS, TUBE_ACID, inOneDm3, type Reagent } from '../../../stations/sims/aqua/aqua-minerals.model';
import { Ghosts, clearGlass, partMaterial } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { Loose, type Piece } from '../../mangrove/loose';
import { line, nameplate } from '../../mangrove/signs';
import { Panels, PIPE, Water, pipe } from './_plant';

/** Where things are, in the exhibit's own space (metres). */
export const RIG = {
  top: 0.86,
  tub: { x: -2.08, z: -0.62, r: 0.16, h: 0.2 },
  balance: { x: -1.62, z: -0.6, y: 0.985 },
  jug: { x: -1.14, z: -0.64, r: 0.07, h: 0.36, water: 0.25 },
  float: { x: -0.82, z: -0.64, y: 0.9, length: 0.16 },
  tubes: [-0.44, -0.13, 0.18, 0.49],
  tubeZ: -0.52,
  /** the tubes stand in a high rack: their lowest point */
  tubeY: 0.99,
  tube: { r: 0.034, h: 0.25, fill: 0.13 },
  shelf: { y: 1.43, z: -0.86 },
  /** the dosing cylinder: 5 dm³ with its real size (radius 5.6 cm, 50 cm long) */
  dose: { x: 1.16, z: -0.72, y: 1.02, r: 0.0564, h: 0.5, rod: 0.4 },
  bottle: { x: 1.66, z: -0.56 },
  carryZ: -0.46,
} as const;
/** the place of a dropper in its bottle on the shelf */
export const bottleX = (i: number): number => RIG.tubes[i] + 0.09;
export const DROPPER_Y = RIG.shelf.y + 0.03;
/** pieces of water: the jug, the dosing cylinder, the tubes and falling drops */
export const WATER = { jug: 0, dose: 1, tube: 2, drop: 6, count: 7 } as const;

export interface MineralsScreen {
  balance: string;
  /** the hydrometer's reading, or a dash */
  hydrometer: string;
  right: boolean;
  tubes: readonly (Reagent | null)[];
  calcium: string;
  level: number;
  added: string;
  known: boolean;
}
export const IDLE_SCREEN: MineralsScreen = { balance: '0.0 g', hydrometer: '', right: false, tubes: [null, null, null, null], calcium: AQUA_MINERALS.now.toFixed(2), level: AQUA_MINERALS.now, added: '', known: false };

export interface AquaMineralsRig {
  root: THREE.Object3D;
  grips: { scoop: THREE.Object3D; dish: THREE.Object3D; jug: THREE.Object3D; rod: THREE.Object3D; float: THREE.Object3D; droppers: THREE.Object3D[]; plunger: THREE.Object3D };
  /** the scoop by its bowl, tipped, and how full it is (0 to 1) */
  setScoop(x: number, y: number, z: number, tilt: number, full: number): void;
  setDish(x: number, y: number, z: number, tilt: number, grams: number): void;
  setJug(x: number, y: number, tilt: number): void;
  /** salt lying at the bottom of the jug, in grams */
  setHeap(grams: number): void;
  setRod(x: number, z: number): void;
  setFloat(x: number, y: number, z: number): void;
  setDropper(i: number, x: number, y: number, z: number): void;
  /** dm³ pushed out */
  setPlunger(dosed: number): void;
  clear: Water;
  cloudy: Water;
  live(on: boolean): void;
  draw(view: MineralsScreen): void;
}

export function build(kit: ExhibitKit): Exhibit<AquaMineralsRig> {
  const object = new THREE.Group();
  const R = RIG;
  const T = R.top;

  /* ---- what never moves ---- */
  kit.steel.box(4.7, 0.04, 0.92, 0, T - 0.02, -0.8, 0xb9c4c8);
  kit.paint.box(4.6, T - 0.14, 0.05, 0, (T - 0.04) / 2 + 0.05, -0.4, 0x15566b);
  kit.paint.box(4.6, 0.1, 0.8, 0, 0.05, -0.8, 0x2a3a42);
  for (const x of [-2.27, 2.27]) kit.paint.box(0.05, T - 0.14, 0.8, x, (T - 0.04) / 2 + 0.05, -0.8, 0x15566b);
  kit.colliders.push(boxCollider(0, 0.95, -0.86, 4.7, 1.9, 1.02));
  kit.plates.add(4.3, 0.2, [0, 0.7, -0.372], (c, w, h) => nameplate(c, w, h, 'Minerals of the reef tank', 'Make sea water, test the top-up solution, dose the tank', { title: '#eefaff', remark: '#ffe08a' }), { px: 330 });
  kit.plates.add(4.3, 0.34, [0, 0.4, -0.372], (c, w, h) => {
    const rows = ['Sea water: 35 g of salts in every kg, density 1.025 kg/dm³. The measuring cylinder holds 2.0 dm³ of purified water.', 'Corals take in calcium ions from the water, so the keeper has to add them again.'];
    rows.forEach((t, i) => line(c, t, w * 0.015, h * (0.28 + 0.44 * i), { size: h * 0.27, max: w * 0.97, colour: '#d7eef4' }));
  }, { px: 330 });

  // the tub of salts
  const U = R.tub;
  kit.paint.add(new THREE.CylinderGeometry(U.r, U.r * 0.88, U.h, 24, 1, true).translate(U.x, T + U.h / 2, U.z), 0x2f7fb5);
  kit.paint.add(place(new THREE.TorusGeometry(U.r, 0.009, 6, 26), U.x, T + U.h, U.z, Math.PI / 2), 0x23658f);
  kit.paint.add(new THREE.SphereGeometry(U.r * 0.97, 22, 8, 0, 6.2832, 0, Math.PI / 2).scale(1, 0.34, 1).translate(U.x, T + U.h - 0.045, U.z), 0xf7f8f6);
  // the balance
  const B = R.balance;
  kit.paint.box(0.32, 0.075, 0.27, B.x, T + 0.0375, B.z, 0xe4e9eb);
  kit.steel.cyl(0.03, 0.03, 0.03, B.x, T + 0.075, B.z, PIPE.steel, 12);
  kit.steel.cyl(0.115, 0.115, 0.012, B.x, T + 0.105, B.z, 0xd4dcdf, 24);
  // a ring to keep the hydrometer in, on a small foot
  kit.paint.cyl(0.055, 0.055, 0.02, R.float.x, T, R.float.z, 0x2a3a42, 16);
  kit.steel.cyl(0.005, 0.005, 0.22, R.float.x + 0.045, T, R.float.z - 0.02, 0x4a565c, 6);
  kit.steel.add(place(new THREE.TorusGeometry(0.03, 0.005, 6, 18), R.float.x, T + 0.2, R.float.z, Math.PI / 2), 0x4a565c);

  // the shelf with the reagents, the card behind the tubes and the rack
  const [t0, t3] = [R.tubes[0], R.tubes[3]];
  const mid = (t0 + t3) / 2 + 0.12;
  const wide = t3 - t0 + 0.42;
  kit.paint.box(wide, 0.03, 0.17, mid, R.shelf.y - 0.015, R.shelf.z, 0x2a3a42);
  for (const x of [mid - wide / 2 + 0.012, mid + wide / 2 - 0.012]) kit.paint.box(0.024, R.shelf.y - T, 0.17, x, (R.shelf.y + T) / 2, R.shelf.z, 0x2a3a42);
  kit.paint.box(wide, R.tubeY - T + 0.025, 0.12, mid, (T + R.tubeY + 0.025) / 2, R.tubeZ, 0xe8eef0);
  REAGENTS.forEach((_, i) => {
    const x = bottleX(i);
    kit.paint.cyl(0.05, 0.05, 0.12, x, R.shelf.y, R.shelf.z, [0x7f9aa5, 0x7f9aa5, 0x6b3d1e, 0x7f9aa5][i], 16);
    kit.paint.cyl(0.024, 0.045, 0.028, x, R.shelf.y + 0.12, R.shelf.z, [0x7f9aa5, 0x7f9aa5, 0x6b3d1e, 0x7f9aa5][i], 16);
  });

  // the dosing cylinder in its frame, and its pipe into the tank
  const D = R.dose;
  kit.paint.cyl(0.09, 0.1, 0.05, D.x, T, D.z, 0x2a3a42, 20);
  kit.steel.cyl(0.02, 0.02, D.y - T - 0.05, D.x, T + 0.05, D.z, PIPE.steel, 10);
  kit.steel.cyl(D.r + 0.012, D.r + 0.012, 0.02, D.x, D.y - 0.02, D.z, PIPE.steel, 24);
  kit.steel.add(place(new THREE.TorusGeometry(D.r + 0.006, 0.01, 6, 24), D.x, D.y + D.h + 0.01, D.z, Math.PI / 2), PIPE.steel);
  for (const x of [-1, 1]) kit.steel.cyl(0.007, 0.007, D.h + 0.02, D.x + x * (D.r + 0.02), D.y - 0.01, D.z - 0.02, PIPE.steel, 8);
  pipe(kit.paint, [[D.x, D.y - 0.09, D.z], [D.x, D.y - 0.09, -1.4]], 0.022, PIPE.green, false);
  kit.plates.add(0.13, D.h + 0.06, [D.x + D.r + 0.105, D.y + D.h / 2, D.z + 0.01], (c, w, h) => {
    c.fillStyle = '#f5f2e8';
    c.fillRect(0, 0, w, h);
    const pad = (h * 0.03) / (D.h + 0.06);
    for (let i = 0; i <= 10; i++) {
      const y = pad + ((h - 2 * pad) * i) / 10;
      c.fillStyle = '#14213a';
      c.fillRect(0, y - h * 0.004, w * (i % 2 ? 0.2 : 0.38), h * 0.008);
      if (i % 2 === 0) line(c, String(i / 2), w * 0.7, y, { size: h * 0.085, max: w * 0.5, align: 'center', colour: '#14213a', weight: 700 });
    }
  }, { px: 700 });
  // the bottle that has lost its label
  const L = R.bottle;
  kit.paint.cyl(0.085, 0.085, 0.2, L.x, T, L.z, 0xdfeaee, 20);
  kit.paint.cyl(0.034, 0.08, 0.05, L.x, T + 0.2, L.z, 0xdfeaee, 20);
  kit.paint.cyl(0.036, 0.036, 0.035, L.x, T + 0.25, L.z, 0x2b86c5, 16);
  kit.paint.box(0.1, 0.09, 0.004, L.x, T + 0.1, L.z + 0.085, 0xcdbf9d);
  // the frames of the two screens
  kit.paint.box(1.36, 0.866, 0.04, -1.9, 1.76, -1.365, 0x101c24);
  kit.paint.box(1.05, 0.66, 0.04, 1.94, 1.7, -0.93, 0x101c24);
  for (const x of [1.52, 2.24]) kit.steel.box(0.026, 0.62, 0.026, x, T + 0.31, -0.96, 0x4a565c);

  /* ---- glass: jug, tubes, dosing cylinder ---- */
  const glassMat = clearGlass(0.12);
  const J = R.jug;
  const TB = R.tube;
  const jug: Piece[] = [
    [new THREE.CylinderGeometry(J.r, J.r, J.h, 24, 1, true).translate(0, J.h / 2, 0), 0xffffff],
    [new THREE.CylinderGeometry(J.r * 1.35, J.r * 1.35, 0.012, 24).translate(0, 0.006, 0), 0xffffff],
    [place(new THREE.TorusGeometry(J.r, 0.004, 5, 24), 0, J.h, 0, Math.PI / 2), 0xffffff],
    [place(new THREE.TorusGeometry(J.r + 0.001, 0.0025, 4, 24), 0, J.water + 0.012, 0, Math.PI / 2), 0x20404c],
  ];
  const fixed: Piece[] = [[new THREE.CylinderGeometry(D.r, D.r, D.h, 24, 1, true).translate(D.x, D.y + D.h / 2, D.z), 0xffffff]];
  for (const x of R.tubes) {
    fixed.push([new THREE.CylinderGeometry(TB.r, TB.r, TB.h - TB.r, 14, 1, true).translate(x, R.tubeY + TB.r + (TB.h - TB.r) / 2, R.tubeZ), 0xffffff]);
    fixed.push([new THREE.SphereGeometry(TB.r, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(x, R.tubeY + TB.r, R.tubeZ), 0xffffff]);
    fixed.push([place(new THREE.TorusGeometry(TB.r, 0.004, 5, 16), x, R.tubeY + TB.h, R.tubeZ, Math.PI / 2), 0xffffff]);
  }
  const glass = new Loose([fixed, jug], glassMat);
  glass.mesh.renderOrder = 5;
  object.add(glass.mesh);

  /* ---- what is moved, one mesh ---- */
  const partMat = partMaterial(0.55);
  const parts: Piece[][] = [];
  const SALT = 0xf7f8f6;
  // 0 the scoop (its bowl at the origin, open to the left), 1 the salt in it
  parts.push([
    [place(new THREE.CylinderGeometry(0.05, 0.05, 0.13, 16, 1, false, Math.PI, Math.PI), 0, 0, 0, 0, 0, Math.PI / 2), 0x9fb0b7],
    [place(new THREE.CylinderGeometry(0.05, 0.05, 0.006, 16), 0.066, 0, 0, 0, 0, Math.PI / 2), 0x8ea0a8],
    [place(new THREE.CylinderGeometry(0.012, 0.014, 0.13, 10), 0.13, 0.012, 0, 0, 0, Math.PI / 2 - 0.15), 0x2b86c5],
  ]);
  parts.push([[new THREE.SphereGeometry(0.044, 14, 8).scale(1.35, 0.55, 1), SALT]]);
  // 2 the dish, 3 the salt on it (made for 100 g)
  parts.push([
    [new THREE.CylinderGeometry(0.1, 0.07, 0.03, 24, 1, true).translate(0, 0.015, 0), 0x3f6f86],
    [new THREE.CylinderGeometry(0.07, 0.07, 0.004, 24).translate(0, 0.003, 0), 0x3f6f86],
  ]);
  parts.push([[new THREE.ConeGeometry(0.085, 0.06, 20).translate(0, 0.03, 0), SALT]]);
  // 4 the heap at the bottom of the jug
  parts.push([[new THREE.ConeGeometry(J.r - 0.008, 0.05, 18).translate(0, 0.025, 0), SALT]]);
  // 5 the stirring rod, by the middle of the mouth of the jug; 6 the hydrometer, by its lowest point
  parts.push([[new THREE.CylinderGeometry(0.006, 0.006, 0.44, 8).translate(0, -0.06, 0), 0xdfeef3], [new THREE.SphereGeometry(0.014, 10, 8).translate(0, 0.165, 0), 0xe25141]]);
  parts.push([
    [new THREE.SphereGeometry(0.02, 12, 8).scale(1, 1.1, 1).translate(0, 0.022, 0), 0x4a5258],
    [new THREE.CylinderGeometry(0.02, 0.02, 0.07, 12).translate(0, 0.06, 0), 0xf6d9a0],
    [new THREE.CylinderGeometry(0.006, 0.02, 0.02, 12).translate(0, 0.105, 0), 0xf6d9a0],
    [new THREE.CylinderGeometry(0.0065, 0.0065, 0.17, 8).translate(0, 0.2, 0), 0xfff7e2],
    [new THREE.CylinderGeometry(0.0072, 0.0072, 0.012, 8).translate(0, R.float.length + 0.036, 0), 0xc0392b],
  ]);
  // 7 to 10 the droppers
  for (let i = 0; i < REAGENTS.length; i++)
    parts.push([
      [new THREE.CylinderGeometry(0.009, 0.004, 0.13, 8).translate(0, 0.065, 0), 0xcfe3ea],
      [new THREE.CylinderGeometry(0.027, 0.027, 0.028, 14).translate(0, 0.134, 0), 0x22282c],
      [new THREE.SphereGeometry(0.023, 12, 10).scale(1, 1.5, 1).translate(0, 0.178, 0), [0x2b6fb5, 0x3a8f54, 0x8e2f2a, 0xc98a1f][i]],
    ]);
  // 11 the plunger: by the middle of its lower face
  parts.push([
    [new THREE.CylinderGeometry(D.r - 0.003, D.r - 0.003, 0.03, 22).translate(0, 0.015, 0), 0x22282c],
    [new THREE.CylinderGeometry(0.01, 0.01, D.rod, 10).translate(0, D.rod / 2, 0), PIPE.steel],
    [place(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 12), 0, D.rod, 0, 0, 0, Math.PI / 2), 0xe25141],
  ]);
  const loose = new Loose(parts, partMat);
  object.add(loose.mesh);

  const ghosts = new Ghosts();
  const grips = {
    scoop: ghosts.make(0.34, 0.26, 0.3, object),
    dish: ghosts.make(0.26, 0.14, 0.24, object),
    jug: ghosts.make(0.2, 0.2, 0.12, object),
    rod: ghosts.make(0.12, 0.2, 0.1, object),
    float: ghosts.make(0.12, 0.34, 0.1, object),
    droppers: REAGENTS.map(() => ghosts.make(0.13, 0.3, 0.12, object)),
    plunger: ghosts.make(0.32, 0.14, 0.12, object),
  };
  const clear = new Water(object, WATER.count, 0.34, 2);
  const cloudy = new Water(object, WATER.count, 0.94, 3);

  /* ---- the screens: composition of sea water, calcium in the tank, the results of the tests, the balance ---- */
  type Px = [number, number, number, number];
  const LEFT: Px = [0, 0, 800, 496];
  const SCALE: Px = [800, 0, 160, 64];
  const RIGHT: Px = [0, 496, 720, 440];
  const CARDS: Px = [0, 936, 1024, 216];
  const NAMES: Px = [0, 1152, 1024, 64];
  const screens = new Panels(1024, 1216, [
    { at: [-1.9, 1.76, -1.342], w: 1.3, h: 0.806, px: LEFT },
    { at: [B.x, T + 0.04, B.z + 0.137], w: 0.15, h: 0.06, px: SCALE },
    { at: [1.94, 1.7, -0.907], w: 1, h: 0.611, px: RIGHT },
    { at: [mid, 1.215, R.shelf.z + 0.09], w: wide, h: wide * (216 / 1024), px: CARDS },
    { at: [mid, R.shelf.y - 0.04, R.shelf.z + 0.092], w: wide, h: wide * (64 / 1024), px: NAMES },
  ]);
  object.add(screens.mesh);
  // where a tube seems to stand on the card behind it, seen from the visitor's place
  const cell = (i: number, w: number): number => (w * (R.tubes[i] * 1.07 - (mid - wide / 2))) / wide;
  screens.paint(NAMES, (c, w, h) => {
    c.fillStyle = '#f5f2e8';
    c.fillRect(0, 0, w, h);
    REAGENTS.forEach((r, i) => line(c, TESTS[r].formula, (w * (bottleX(i) - (mid - wide / 2))) / wide, h * 0.54, { size: h * 0.8, max: w * 0.23, align: 'center', colour: '#14213a', weight: 700 }));
  });
  const draw = (v: MineralsScreen): void => {
    screens.paint(SCALE, (c, w, h) => {
      c.fillStyle = '#14261d';
      c.fillRect(0, 0, w, h);
      line(c, v.balance, w - 10, h * 0.54, { size: 48, max: w - 16, align: 'right', weight: 700, colour: '#a6f0b8' });
    });
    screens.paint(LEFT, (c, w, h) => {
      c.fillStyle = '#0a2430';
      c.fillRect(0, 0, w, h);
      line(c, 'In 1 dm³ of sea water', 26, 38, { size: 46, max: 520, title: true, colour: '#7fe0f2' });
      line(c, `${SALTS_PER_DM3.toFixed(1)} g of salts`, w - 26, 38, { size: 40, max: 250, align: 'right', weight: 700, colour: '#ffe08a' });
      const rows: [string, number, string][] = [
        ['chloride', inOneDm3('chloride'), '#6fc3e8'], ['sodium', inOneDm3('sodium'), '#6fc3e8'], ['sulfate', inOneDm3('sulfate'), '#6fc3e8'],
        ['magnesium', inOneDm3('magnesium'), '#6fc3e8'], ['calcium', inOneDm3('calcium'), '#ff9d6b'], ['potassium', inOneDm3('potassium'), '#6fc3e8'],
      ];
      rows.forEach(([name, g, tone], i) => {
        const y = 92 + i * 51;
        line(c, name, 26, y, { size: 42, max: 196, colour: '#e6f4f8' });
        c.fillStyle = tone;
        c.fillRect(240, y - 17, Math.max(5, (g / 20) * 396), 34);
        line(c, `${g.toFixed(g < 1 ? 2 : 1)} g`, w - 26, y, { size: 42, max: 130, align: 'right', weight: 700, colour: '#ffffff' });
      });
      c.fillStyle = v.right ? '#1d5c3a' : '#15394a';
      c.fillRect(0, 404, w, h - 404);
      line(c, 'Hydrometer', 26, 450, { size: 46, max: 330, colour: '#e6f4f8' });
      line(c, v.hydrometer ? `${v.hydrometer} kg/dm³` : 'not used yet', w - 26, 450, { size: 54, max: 400, align: 'right', title: true, colour: v.right ? '#a6f0b8' : '#ffffff' });
    });
    screens.paint(CARDS, (c, w, h) => {
      // dark, so that a white precipitate shows up in front of it
      c.fillStyle = '#17323f';
      c.fillRect(0, 0, w, h);
      v.tubes.forEach((r, i) => {
        const x = cell(i, w);
        if (i) {
          c.fillStyle = '#4d6a78';
          c.fillRect(x - 42, 10, 3, h - 20);
        }
        if (r || TUBE_ACID[i]) line(c, r ? TESTS[r].formula : '+ HNO₃', x + 38, h * 0.18, { size: r ? 44 : 38, max: 164, colour: r ? '#ffe08a' : '#9fc4cf', weight: 700 });
        if (!r) return;
        TESTS[r].card.forEach((t, k) => line(c, t, x + 38, h * (0.5 + 0.24 * k), { size: 44, max: 172, colour: '#ffffff', weight: 700 }));
      });
    });
    screens.paint(RIGHT, (c, w, h) => {
      c.fillStyle = '#0a2430';
      c.fillRect(0, 0, w, h);
      line(c, 'Calcium in the reef tank', 26, 38, { size: 46, max: 660, title: true, colour: '#7fe0f2' });
      line(c, `${v.calcium} g/dm³`, w - 26, 112, { size: 82, max: 460, align: 'right', title: true, colour: '#ff9d6b' });
      line(c, 'now', 26, 118, { size: 46, max: 160, colour: '#cfe6ee' });
      // a scale from 0.34 to 0.50 with the wanted value marked
      const X = (g: number): number => 40 + ((g - 0.34) / 0.16) * (w - 80);
      c.fillStyle = '#1d4a5c';
      c.fillRect(X(0.34), 170, X(0.5) - X(0.34), 28);
      c.fillStyle = '#ff9d6b';
      c.fillRect(X(0.34), 170, Math.min(X(0.5), X(v.level)) - X(0.34), 28);
      c.fillStyle = '#8ff0b0';
      c.fillRect(X(AQUA_MINERALS.wanted) - 4, 158, 8, 52);
      line(c, `wanted: ${AQUA_MINERALS.wanted} g/dm³`, X(AQUA_MINERALS.wanted), 236, { size: 44, max: 400, align: 'center', weight: 700, colour: '#8ff0b0' });
      line(c, `Tank: ${AQUA_MINERALS.tank} dm³`, 26, 296, { size: 44, max: w - 52, colour: '#e6f4f8' });
      line(c, v.known ? `Solution: ${AQUA_MINERALS.stock} g of Ca²⁺ in 1 dm³` : 'Solution: not known yet', 26, 348, { size: 44, max: w - 52, colour: '#e6f4f8' });
      line(c, v.added || 'Nothing added yet', 26, 402, { size: 44, max: w - 52, weight: 700, colour: '#ffffff' });
    });
  };

  const setScoop = (x: number, y: number, z: number, tilt: number, full: number): void => {
    loose.put(0, x, y, z, 0, 0, tilt);
    const k = full > 0.02 ? 0.35 + 0.65 * full : 0;
    loose.put(1, x, y - 0.004, z, 0, 0, tilt, k, k, k);
    grips.scoop.position.set(x + 0.05, y + 0.02, z);
  };
  const setDish = (x: number, y: number, z: number, tilt: number, grams: number): void => {
    loose.put(2, x, y, z, 0, 0, tilt);
    const k = grams > 0.05 ? Math.cbrt(grams / 100) : 0;
    loose.put(3, x, y + 0.006, z, 0, 0, tilt, k, k, k);
    grips.dish.position.set(x, y + 0.03, z);
  };
  let jugAt = { x: J.x as number, y: T as number, tilt: 0 };
  let heap = 0;
  const setHeap = (grams: number): void => {
    heap = grams;
    const k = grams > 0.05 ? Math.min(1, Math.cbrt(grams / 70)) : 0;
    loose.put(4, jugAt.x - Math.sin(jugAt.tilt) * 0.013, jugAt.y + 0.013, J.z, 0, 0, jugAt.tilt, k, k, k);
  };
  const setJug = (x: number, y: number, tilt: number): void => {
    jugAt = { x, y, tilt };
    glass.put(1, x, y, J.z, 0, 0, tilt);
    grips.jug.position.set(x, y + 0.1, J.z);
    setHeap(heap);
  };
  const setRod = (x: number, z: number): void => {
    // it leans on the rim, away from where it is held
    loose.put(5, J.x + x, T + J.h + 0.05, J.z + z, z * 2.4, 0, -x * 2.4);
    grips.rod.position.set(J.x + x, T + J.h + 0.14, J.z + z);
  };
  const setFloat = (x: number, y: number, z: number): void => {
    loose.put(6, x, y, z);
    grips.float.position.set(x, y + 0.15, z);
  };
  const setDropper = (i: number, x: number, y: number, z: number): void => {
    loose.put(7 + i, x, y, z);
    grips.droppers[i].position.set(x, y + 0.1, z);
  };
  const setPlunger = (dosed: number): void => {
    const y = D.y + D.h * (1 - dosed / AQUA_MINERALS.cylinder);
    loose.put(11, D.x, y, D.z);
    grips.plunger.position.set(D.x, y + D.rod, D.z);
  };
  setScoop(U.x + 0.02, T + U.h + 0.045, U.z, 0, 1);
  setDish(B.x, B.y, B.z, 0, 0);
  setJug(J.x, T, 0);
  setRod(-0.045, 0);
  setFloat(R.float.x, R.float.y, R.float.z);
  REAGENTS.forEach((_, i) => setDropper(i, bottleX(i), DROPPER_Y, R.shelf.z));
  setPlunger(0);
  draw(IDLE_SCREEN);

  return {
    object,
    rig: {
      root: object, grips, setScoop, setDish, setJug, setHeap, setRod, setFloat, setDropper, setPlunger, clear, cloudy, draw,
      live(on) {
        clear.live(on);
        cloudy.live(on);
      },
    },
    shot: { position: [0, 1.72, 3.05], target: [0, 1.42, -0.75], fov: 40 },
    dispose() {
      ghosts.dispose();
      loose.dispose();
      glass.dispose();
      glassMat.dispose();
      partMat.dispose();
      clear.dispose();
      cloudy.dispose();
      screens.dispose();
    },
  };
}
