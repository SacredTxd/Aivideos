// The filters of the reef tank: a clear filter column that the student packs from three buckets, a pump, and the living
// filter, a second column in which bacteria live on a basket of plastic wheels while air bubbles through. The cloudy
// tank water comes out of the wall on the left and goes back through the wall on the right. There is a sample tap
// before the column, after it and after the living filter, and a screen shows what is dissolved in the living filter.
// Built round its own origin: the visitor stands on the +z side, and the back wall of the reef tank is at z = -1.4.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import { rng } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { MEDIA, TAPS, type Medium, type Tap } from '../../../stations/sims/aqua/aqua-filter.model';
import { BODY } from '../../campus/base/signs';
import { Ghosts, clearGlass, partMaterial } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { Loose, type Piece } from '../../mangrove/loose';
import { line, nameplate } from '../../mangrove/signs';
import { Dots, Panels, PIPE, Water, pipe, sampleTap } from './_plant';

/** Where things are, in the exhibit's own space (metres). */
export const RIG = {
  top: 0.86,
  /** the plane of the pipes and the two columns */
  z: -0.82,
  buckets: { gravel: -2.05, sand: -1.72, carbon: -1.39 } as Record<Medium, number>,
  bucketZ: -0.6,
  column: { x: -0.7, r: 0.2, plate: 1.08, rim: 1.78 },
  /** how thick each layer lies */
  layer: { gravel: 0.13, sand: 0.23, carbon: 0.13 } as Record<Medium, number>,
  tower: { x: 0.3, r: 0.25, floor: 1.08, rim: 1.8, water: 1.7 },
  /** the basket of wheels: its height, and where it waits */
  basket: { h: 0.46, r: 0.2, wait: [2.2, 0.86, -0.62] as [number, number, number], in: 1.12 },
  valve: { x: -1.1, y: 1.72, z: -0.6 },
  air: { x: 0.74, y: 1.56, z: -0.7 },
  /** the upright pipes with a sample tap, and the height and depth of the spouts */
  taps: { tank: -1.1, filter: -0.28, living: 1.0 } as Record<Tap, number>,
  spout: { y: 1.35, z: -0.64 },
  /** the rack: a place for each tube, by the tap it is for */
  rack: { tank: 1.36, filter: 1.57, living: 1.78 } as Record<Tap, number>,
  rackZ: -0.56,
  tube: { r: 0.042, h: 0.27 },
  /** things are carried in this plane */
  carryZ: -0.5,
} as const;

/** pieces of water: levels in the columns and tubes, and streams */
export const WATER = { column: 0, tower: 1, tube: { tank: 2, filter: 3, living: 4 } as Record<Tap, number>, stream: 5, spout: 6, count: 7 } as const;
export const BUBBLES = 44;

const GRAIN: Record<Medium, number> = { gravel: 0x8b8a82, sand: 0xdcc48c, carbon: 0x24272b };

export interface FilterScreen {
  /** ammonia, nitrite and nitrate in mg/dm³ at equal steps of time */
  lines: { ammonia: number[]; nitrite: number[]; nitrate: number[] };
  now: { ammonia: string; nitrite: string; nitrate: string };
  /** one line under the graph */
  note: string;
}
export const IDLE_SCREEN: FilterScreen = { lines: { ammonia: [], nitrite: [], nitrate: [] }, now: { ammonia: '1.7', nitrite: '0.0', nitrate: '0.0' }, note: 'No bacteria at work' };
/** how many points the graph holds, and its top in mg/dm³ */
export const GRAPH = { points: 90, top: 7 } as const;

export interface AquaFilterRig {
  root: THREE.Object3D;
  grips: { buckets: Record<Medium, THREE.Object3D>; tubes: THREE.Object3D[]; valve: THREE.Object3D; basket: THREE.Object3D; air: THREE.Object3D };
  /** a bucket by the middle of its base, tipped about z, with this much in it (0 to 1) */
  setBucket(m: Medium, x: number, y: number, z: number, tilt: number, full: number): void;
  /** a layer in the column: the height of its base above the plate and how much of it is there (0 to 1) */
  setLayer(m: Medium, y: number, amount: number): void;
  setValve(turn: number): void;
  setAir(open: number): void;
  setBasket(x: number, y: number, z: number): void;
  setTube(i: number, x: number, y: number, z: number, tilt?: number): void;
  /** water you can see through, water you cannot, and bubbles: made for an experiment and freed after it */
  live(on: boolean): void;
  clear: Water;
  cloudy: Water;
  bubbles: Dots;
  draw(view: FilterScreen): void;
}

export function build(kit: ExhibitKit): Exhibit<AquaFilterRig> {
  const object = new THREE.Group();
  const R = RIG;
  const T = R.top;
  const [C, W] = [R.column, R.tower];

  /* ---- what never moves: the stand, the pipes and their taps ---- */
  kit.steel.box(4.7, 0.04, 0.92, 0.15, T - 0.02, -0.8, 0xb9c4c8);
  kit.paint.box(4.6, T - 0.14, 0.05, 0.15, (T - 0.04) / 2 + 0.05, -0.4, 0x15566b);
  kit.paint.box(4.6, 0.1, 0.8, 0.15, 0.05, -0.8, 0x2a3a42);
  for (const x of [-2.12, 2.42]) kit.paint.box(0.05, T - 0.14, 0.8, x, (T - 0.04) / 2 + 0.05, -0.8, 0x15566b);
  kit.colliders.push(boxCollider(0.15, 0.95, -0.86, 4.7, 1.9, 1.02));
  // from the tank, up past the valve and over the rim of the column
  pipe(kit.paint, [[R.taps.tank, 1.0, -1.4], [R.taps.tank, 1.0, R.z], [R.taps.tank, 1.9, R.z], [C.x, 1.9, R.z], [C.x, 1.83, R.z]], 0.045, PIPE.green);
  // under the column, through the pump and up to the top of the living filter
  kit.steel.add(place(new THREE.CylinderGeometry(C.r, 0.05, 0.09, 24), C.x, C.plate - 0.065, R.z), PIPE.steel);
  pipe(kit.paint, [[C.x, C.plate - 0.1, R.z], [C.x, 0.94, R.z], [R.taps.filter, 0.94, R.z], [R.taps.filter, 1.9, R.z], [W.x, 1.9, R.z], [W.x, 1.83, R.z]], 0.045, PIPE.blue, false);
  kit.paint.cyl(0.085, 0.085, 0.15, R.taps.filter, T, R.z, 0x2c6fa6, 16);
  kit.steel.cyl(0.095, 0.095, 0.03, R.taps.filter, T + 0.15, R.z, PIPE.steel, 16);
  // out of the living filter: its overflow stands as high as the water in it, and goes back to the tank
  kit.steel.add(place(new THREE.CylinderGeometry(W.r, 0.05, 0.09, 24), W.x, W.floor - 0.065, R.z), PIPE.steel);
  pipe(kit.paint, [[W.x, W.floor - 0.1, R.z], [W.x, 0.94, R.z], [R.taps.living, 0.94, R.z], [R.taps.living, W.water, R.z], [R.taps.living, W.water, -1.4]], 0.045, PIPE.green, false);
  // the air line: down from the wall, through its lever and in at the foot of the living filter
  pipe(kit.paint, [[R.air.x, 1.95, -1.4], [R.air.x, 1.95, R.z], [R.air.x, 1.16, R.z], [W.x + W.r - 0.02, 1.16, R.z]], 0.018, PIPE.yellow, false);
  kit.steel.add(place(new THREE.CylinderGeometry(0.036, 0.036, 0.1, 12), R.air.x, R.air.y, R.z + 0.05, Math.PI / 2), PIPE.dark);
  kit.steel.add(place(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 10), R.valve.x, R.valve.y, (R.z + R.valve.z) / 2, Math.PI / 2), PIPE.dark);
  kit.steel.add(place(new THREE.CylinderGeometry(0.075, 0.075, 0.13, 14), R.valve.x, R.valve.y, R.z, Math.PI / 2), PIPE.dark);
  for (const t of TAPS) sampleTap(kit.steel, R.taps[t], R.spout.y + 0.05, R.z, R.spout.z - R.z);
  // rings round the feet and the rims of the two columns
  for (const [x, r, y] of [[C.x, C.r, C.plate], [C.x, C.r, C.rim], [W.x, W.r, W.floor], [W.x, W.r, W.rim]]) kit.steel.add(place(new THREE.TorusGeometry(r + 0.006, 0.013, 6, 30), x, y, R.z, Math.PI / 2), 0x8d9ba1);
  kit.steel.cyl(C.r - 0.004, C.r - 0.004, 0.012, C.x, C.plate - 0.014, R.z, 0x5d696f, 24);
  // the rack, with a lined card behind the tubes: the lines show how clear a sample is
  const [r0, r1] = [R.rack.tank, R.rack.living];
  kit.paint.box(r1 - r0 + 0.26, 0.05, 0.13, (r0 + r1) / 2, T + 0.025, R.rackZ, 0xe8eef0);
  kit.paint.box(r1 - r0 + 0.26, 0.36, 0.012, (r0 + r1) / 2, T + 0.22, R.rackZ - 0.07, 0x123240);
  kit.plates.add(r1 - r0 + 0.24, 0.27, [(r0 + r1) / 2, T + 0.195, R.rackZ - 0.062], (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#10222c';
    for (let y = h * 0.06; y < h; y += h * 0.13) c.fillRect(0, y, w, h * 0.045);
  }, { px: 300 });
  kit.plates.add(r1 - r0 + 0.26, 0.07, [(r0 + r1) / 2, T + 0.367, R.rackZ - 0.062], (c, w, h) => {
    c.fillStyle = '#123240';
    c.fillRect(0, 0, w, h);
    for (const t of TAPS) line(c, t, (w * (R.rack[t] - r0 + 0.13)) / (r1 - r0 + 0.26), h * 0.54, { size: h * 0.86, max: w * 0.31, align: 'center', colour: '#ffffff', weight: 700 });
  }, { px: 700 });
  // the names along the front, and the board under them
  kit.plates.add(4.3, 0.2, [0.15, 0.7, -0.372], (c, w, h) => nameplate(c, w, h, 'Filters of the reef tank', 'The water goes round and round: tank, sand filter, living filter, tank', { title: '#eefaff', remark: '#ffe08a' }), { px: 330 });
  kit.plates.add(4.3, 0.34, [0.15, 0.4, -0.372], (c, w, h) => {
    const rows = ['Grains: gravel from 20 mm at the bottom to 2 mm at the top, sand 0.5 mm, carbon 1 mm. Holes in the plate: 3 mm.', 'The basket: plastic wheels with a film of living bacteria on them.'];
    rows.forEach((t, i) => line(c, t, w * 0.015, h * (0.28 + 0.44 * i), { size: h * 0.27, max: w * 0.97, colour: '#d7eef4' }));
  }, { px: 330 });
  // the screen's frame, on the wall
  kit.paint.box(1.42, 0.74, 0.05, 1.98, 1.67, -1.36, 0x101c24);

  /* ---- glass: the two columns and three test tubes, one clear mesh ---- */
  const glassMat = clearGlass(0.1);
  const TB = R.tube;
  const tube = (): Piece[] => [
    [new THREE.CylinderGeometry(TB.r, TB.r, TB.h - TB.r, 14, 1, true).translate(0, TB.r + (TB.h - TB.r) / 2, 0), 0xffffff],
    [new THREE.SphereGeometry(TB.r, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, TB.r, 0), 0xffffff],
    [place(new THREE.TorusGeometry(TB.r, 0.004, 5, 16), 0, TB.h, 0, Math.PI / 2), 0xffffff],
  ];
  const glass = new Loose(
    [
      [
        [place(new THREE.CylinderGeometry(C.r, C.r, C.rim - C.plate, 28, 1, true), C.x, (C.rim + C.plate) / 2, R.z), 0xffffff],
        [place(new THREE.CylinderGeometry(W.r, W.r, W.rim - W.floor, 28, 1, true), W.x, (W.rim + W.floor) / 2, R.z), 0xffffff],
      ],
      ...TAPS.map(tube),
    ],
    glassMat,
  );
  glass.mesh.renderOrder = 4;
  object.add(glass.mesh);

  /* ---- what is moved: buckets, layers, the wheel, the lever and the basket, one mesh ---- */
  const rnd = rng(41);
  const partMat = partMaterial(0.72);
  const parts: Piece[][] = [];
  for (const m of MEDIA) {
    // the bucket, then what is in it (it sinks as the bucket empties)
    parts.push([
      [new THREE.CylinderGeometry(0.145, 0.115, 0.25, 20, 1, true).translate(0, 0.125, 0), 0xeef2f3],
      [new THREE.CylinderGeometry(0.115, 0.115, 0.01, 20).translate(0, 0.006, 0), 0xdfe6e8],
      [new THREE.CylinderGeometry(0.1475, 0.137, 0.07, 20, 1, true).translate(0, 0.17, 0), GRAIN[m]],
      [place(new THREE.TorusGeometry(0.14, 0.006, 4, 12, Math.PI), 0, 0.245, 0), 0x4a5258],
    ]);
    parts.push([[new THREE.CylinderGeometry(0.136, 0.13, 0.03, 20).translate(0, 0.195, 0), GRAIN[m]]]);
  }
  for (const m of MEDIA) {
    const h = R.layer[m];
    const list: Piece[] = [];
    if (m === 'gravel') {
      // graded: large stones on the plate, smaller ones on top
      list.push([new THREE.CylinderGeometry(C.r - 0.008, C.r - 0.008, h * 0.92, 26).translate(0, h * 0.46, 0), 0x6f6e67]);
      for (let i = 0; i < 46; i++) {
        const low = i < 18;
        const a = rnd() * 6.283;
        const y = low ? h * 0.27 : h * 0.74 + (rnd() - 0.5) * h * 0.24;
        list.push([place(new THREE.IcosahedronGeometry(low ? 0.036 : 0.02, 0), Math.cos(a) * (C.r - (low ? 0.036 : 0.024)), y, Math.sin(a) * (C.r - (low ? 0.036 : 0.024)), a * 3, a * 5, 0), [0x8b8a82, 0xa3a29a, 0x75746c, 0x9a8f7e][i % 4]]);
      }
    } else {
      list.push([new THREE.CylinderGeometry(C.r - 0.006, C.r - 0.006, h, 26).translate(0, h / 2, 0), GRAIN[m]]);
      if (m === 'carbon') for (let i = 0; i < 34; i++) {
        const a = rnd() * 6.283;
        list.push([place(new THREE.OctahedronGeometry(0.011, 0), Math.cos(a) * (C.r - 0.006), h * rnd(), Math.sin(a) * (C.r - 0.006), a, a * 3, 0), i % 2 ? 0x3c4147 : 0x14161a]);
      }
    }
    parts.push(list);
  }
  const wheel: Piece[] = [[new THREE.TorusGeometry(0.115, 0.014, 6, 22), 0xc0392b], [place(new THREE.CylinderGeometry(0.026, 0.026, 0.04, 10), 0, 0, 0, Math.PI / 2), 0xc0392b]];
  for (let i = 0; i < 3; i++) wheel.push([place(new THREE.BoxGeometry(0.22, 0.014, 0.012), 0, 0, 0, 0, 0, (i * Math.PI) / 3), 0xa93226]);
  parts.push(wheel);
  // the lever points along the pipe (down) when it is open, as such levers do, and across it when it is shut
  parts.push([[new THREE.BoxGeometry(0.15, 0.024, 0.014).translate(0.06, 0, 0), 0xd9a531], [place(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 12), 0, 0, -0.004, Math.PI / 2), 0x4a5258]]);
  // the basket: hoops and bars round plastic wheels with a brown film of bacteria on them
  const B = R.basket;
  const cage: Piece[] = [];
  for (const y of [0.01, B.h / 2, B.h]) cage.push([place(new THREE.TorusGeometry(B.r, 0.006, 4, 18), 0, y, 0, Math.PI / 2), 0x5b686e]);
  for (let i = 0; i < 8; i++) cage.push([place(new THREE.CylinderGeometry(0.004, 0.004, B.h, 4), Math.cos(i * 0.785) * B.r, B.h / 2, Math.sin(i * 0.785) * B.r), 0x5b686e]);
  cage.push([place(new THREE.TorusGeometry(0.1, 0.006, 5, 12, Math.PI), 0, B.h, 0), 0x5b686e]);
  for (let i = 0; i < 54; i++) {
    const a = rnd() * 6.283;
    const r = i < 44 ? B.r - 0.03 : rnd() * 0.12;
    const g = place(new THREE.TorusGeometry(0.03, 0.011, 3, 7), Math.cos(a) * r, 0.035 + (i < 44 ? (i / 44) * (B.h - 0.06) : B.h - 0.05), Math.sin(a) * r, rnd() * 3, rnd() * 3, rnd() * 3);
    cage.push([g, [0x9a7a4c, 0x86693f, 0xb08d58, 0x74603c][i % 4]]);
  }
  parts.push(cage);
  const loose = new Loose(parts, partMat);
  object.add(loose.mesh);
  const [LAYER, VALVE, AIR, BASKET] = [6, 9, 10, 11];

  const ghosts = new Ghosts();
  const grips = {
    buckets: Object.fromEntries(MEDIA.map((m) => [m, ghosts.make(0.3, 0.36, 0.28, object)])) as unknown as Record<Medium, THREE.Object3D>,
    tubes: TAPS.map(() => ghosts.make(0.13, 0.3, 0.1, object)),
    valve: ghosts.make(0.28, 0.28, 0.06, object, R.valve.x, R.valve.y, R.valve.z),
    basket: ghosts.make(0.42, 0.56, 0.4, object),
    air: ghosts.make(0.26, 0.22, 0.06, object, R.air.x + 0.03, R.air.y - 0.03, R.air.z + 0.04),
  };

  const clear = new Water(object, WATER.count, 0.34, 2);
  const cloudy = new Water(object, WATER.count, 0.9, 1);
  const bubbles = new Dots(object, BUBBLES, 0xf4fdff, 0.75, 3);

  /* ---- the screen ---- */
  const FULL: [number, number, number, number] = [0, 0, 1000, 500];
  const screen = new Panels(1000, 500, [{ at: [1.98, 1.67, -1.332], w: 1.34, h: 0.67, px: FULL }]);
  object.add(screen.mesh);
  const draw = (v: FilterScreen): void =>
    screen.paint(FULL, (c, w, h) => {
      c.fillStyle = '#0a2430';
      c.fillRect(0, 0, w, h);
      line(c, 'In the living filter', 34, 48, { size: 50, max: 560, title: true, colour: '#7fe0f2' });
      line(c, 'mg/dm³', w - 34, 48, { size: 38, max: 240, align: 'right', colour: '#b9dbe4' });
      const [x0, x1, y0, y1] = [40, 610, 420, 92];
      c.strokeStyle = '#2c5564';
      c.lineWidth = 3;
      c.strokeRect(x0, y1, x1 - x0, y0 - y1);
      const tone = { ammonia: '#ff8f6b', nitrite: '#ffe08a', nitrate: '#8ff0b0' } as const;
      (['ammonia', 'nitrite', 'nitrate'] as const).forEach((k, i) => {
        const list = v.lines[k];
        c.strokeStyle = tone[k];
        c.lineWidth = 9;
        c.lineJoin = 'round';
        c.beginPath();
        list.forEach((q, j) => {
          const x = x0 + ((x1 - x0) * j) / (GRAPH.points - 1);
          const y = y0 - (Math.min(q, GRAPH.top) / GRAPH.top) * (y0 - y1);
          if (j) c.lineTo(x, y);
          else c.moveTo(x, y);
        });
        c.stroke();
        const y = 140 + i * 108;
        c.fillStyle = tone[k];
        c.fillRect(640, y - 34, 12, 74);
        line(c, k === 'ammonia' ? 'Ammonia' : k === 'nitrite' ? 'Nitrite' : 'Nitrate', 668, y + 2, { size: 40, max: 164, colour: '#e6f4f8' });
        line(c, v.now[k], w - 30, y, { size: 68, max: 122, align: 'right', title: true, colour: tone[k] });
      });
      line(c, 'time, speeded up', (x0 + x1) / 2, 448, { size: 32, max: 500, align: 'center', colour: '#9fc4cf' });
      line(c, v.note, w - 34, 448, { size: 36, max: 345, align: 'right', colour: '#ffffff', weight: 700 });
      c.font = `600 30px ${BODY}`;
      c.textAlign = 'left';
      c.fillStyle = '#9fc4cf';
      c.fillText('Model values', 40, 482);
    });
  draw(IDLE_SCREEN);

  const setBucket = (m: Medium, x: number, y: number, z: number, tilt: number, full: number): void => {
    const i = MEDIA.indexOf(m) * 2;
    loose.put(i, x, y, z, 0, 0, tilt);
    // the filling lies in the tipped bucket: deeper down as it empties
    const d = -(1 - full) * 0.18;
    const k = full > 0.02 ? 1 : 0;
    loose.put(i + 1, x - Math.sin(tilt) * d, y + Math.cos(tilt) * d, z, 0, 0, tilt, k * (1 - (1 - full) * 0.14), k, k * (1 - (1 - full) * 0.14));
    grips.buckets[m].position.set(x, y + 0.17, z);
  };
  const setTube = (i: number, x: number, y: number, z: number, tilt = 0): void => {
    glass.put(1 + i, x, y, z, 0, 0, tilt);
    grips.tubes[i].position.set(x, y + 0.14, z);
  };
  const setBasket = (x: number, y: number, z: number): void => {
    loose.put(BASKET, x, y, z);
    grips.basket.position.set(x, y + 0.27, z);
  };
  const setLayer = (m: Medium, y: number, amount: number): void => {
    const s = amount > 0.004 ? 1 : 0;
    loose.put(LAYER + MEDIA.indexOf(m), C.x, C.plate + 0.004 + y, R.z, 0, 0, 0, s, s * amount, s);
  };
  const setValve = (turn: number): void => loose.put(VALVE, R.valve.x, R.valve.y, R.valve.z, 0, 0, turn);
  const setAir = (open: number): void => loose.put(AIR, R.air.x, R.air.y, R.air.z, 0, 0, (-Math.PI / 2) * open);
  for (const m of MEDIA) {
    setBucket(m, R.buckets[m], T, R.bucketZ, 0, 1);
    setLayer(m, 0, 0);
  }
  TAPS.forEach((t, i) => setTube(i, R.rack[t], T + 0.02, R.rackZ));
  setValve(0);
  setAir(0);
  setBasket(...R.basket.wait);

  return {
    object,
    rig: {
      root: object, grips, setBucket, setLayer, setValve, setAir, setBasket, setTube, clear, cloudy, bubbles, draw,
      live(on) {
        clear.live(on);
        cloudy.live(on);
        bubbles.live(on);
      },
    },
    shot: { position: [0.08, 1.72, 3.05], target: [0.08, 1.42, -0.75], fov: 40 },
    dispose() {
      ghosts.dispose();
      loose.dispose();
      glass.dispose();
      glassMat.dispose();
      partMat.dispose();
      clear.dispose();
      cloudy.dispose();
      bubbles.dispose();
      screen.dispose();
    },
  };
}
