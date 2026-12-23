// The pH bench: a small copy of the reef tank with corals, fish and algae under a lamp, a clock whose hand the student
// turns through day and night, test tubes, a bottle of indicator with its dropper, a colour chart and the screen of a
// pH meter. A yellow hand wheel opens the air line, and a cord switches on a small lamp over the algae for the night.
// Built round its own origin: the visitor stands on the +z side, and the back wall of the reef tank is at z = -1.4.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import { rng } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { AQUA_PH } from '../../../stations/data/aqua/aqua-ph';
import { TUBES, indicator, isDay } from '../../../stations/sims/aqua/aqua-ph.model';
import { BODY } from '../../campus/base/signs';
import { Ghosts, clearGlass, partMaterial } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { Loose, type Piece } from '../../mangrove/loose';
import { line, nameplate } from '../../mangrove/signs';
import { Dots, Panels, PIPE, Water, pipe } from './_plant';

/** Where things are, in the exhibit's own space (metres). */
export const RIG = {
  top: 0.86,
  clock: { x: -1.86, y: 1.4, z: -0.62, r: 0.31 },
  tank: { x: -0.48, w: 1.42, y: 0.9, h: 0.68, z: -0.88, d: 0.52, water: 0.6 },
  lamp: { y: 1.84, cord: -1.02, cordY: 1.68, cordZ: -0.56 },
  valve: { x: 0.5, y: 1.5, z: -0.66 },
  rack: [0.78, 0.94, 1.1],
  rackZ: -0.5,
  tube: { r: 0.04, h: 0.25 },
  bottle: { x: 1.38, z: -0.5, h: 0.15 },
  /** the chart: the middle of the first colour, the step to the next, and its middle height */
  chart: { x: 1.02, step: 0.175, y: 1.33, z: -0.8, h: 0.25 },
  screen: { x: 1.56, y: 1.755, w: 1.32, h: 0.55 },
  carryZ: -0.46,
} as const;
/** the middle of colour i of the chart */
export const chartX = (i: number): number => RIG.chart.x + i * RIG.chart.step;
export const FISH = 3;
export const CO2_DOTS = 60;
export const AIR = 36;

/** a colour in linear light as a CSS colour */
const css = (c: readonly number[]): string => `rgb(${c.map((x) => Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055))).join(' ')})`;

export interface PhScreen {
  /** hours since midnight of the first day, and the pH: what the meter wrote down (empty while it is off) */
  trace: readonly { t: number; pH: number }[];
  /** what was read off the chart by hand */
  points: readonly { t: number; pH: number }[];
  t: number;
  now: string;
  /** dissolved carbon dioxide in mg/dm³ and the H⁺ ions compared with pH 8.2, or empty */
  gas: string;
  ions: string;
  lit: boolean;
}
export const IDLE_SCREEN: PhScreen = { trace: [], points: [], t: AQUA_PH.off, now: '', gas: '', ions: '', lit: true };

export interface AquaPhRig {
  root: THREE.Object3D;
  grips: { clock: THREE.Object3D; cord: THREE.Object3D; valve: THREE.Object3D; tubes: THREE.Object3D[]; dropper: THREE.Object3D };
  setClock(hour: number): void;
  /** how far the cord is pulled down, in metres */
  setCord(pull: number): void;
  setValve(turn: number): void;
  setTube(i: number, x: number, y: number, z: number): void;
  setDropper(x: number, y: number, z: number): void;
  setFish(i: number, x: number, y: number, z: number, heading: number): void;
  /** how light it is in the tank, 0 to 1 */
  setLight(light: number): void;
  live(on: boolean): void;
  water: Water;
  co2: Dots;
  air: Dots;
  draw(view: PhScreen): void;
}

export function build(kit: ExhibitKit): Exhibit<AquaPhRig> {
  const object = new THREE.Group();
  const R = RIG;
  const T = R.top;
  const K = R.tank;
  const back = K.z - K.d / 2;
  const front = K.z + K.d / 2;

  /* ---- what never moves ---- */
  kit.steel.box(4.7, 0.04, 0.92, 0, T - 0.02, -0.8, 0xb9c4c8);
  kit.paint.box(4.6, T - 0.14, 0.05, 0, (T - 0.04) / 2 + 0.05, -0.4, 0x15566b);
  kit.paint.box(4.6, 0.1, 0.8, 0, 0.05, -0.8, 0x2a3a42);
  for (const x of [-2.27, 2.27]) kit.paint.box(0.05, T - 0.14, 0.8, x, (T - 0.04) / 2 + 0.05, -0.8, 0x15566b);
  kit.colliders.push(boxCollider(0, 0.95, -0.86, 4.7, 1.9, 1.02));
  kit.plates.add(4.3, 0.2, [0, 0.7, -0.372], (c, w, h) => nameplate(c, w, h, 'The pH of the reef tank', 'A small copy of the tank, in which a day takes seconds', { title: '#eefaff', remark: '#ffe08a' }), { px: 330 });
  kit.plates.add(4.3, 0.34, [0, 0.4, -0.372], (c, w, h) => {
    const rows = ['The lamps over the tank are on from 7 am to 7 pm. A reef tank is kept between pH 8.0 and pH 8.4.', 'Indicator: add 3 drops to the sample, then compare its colour with the chart.'];
    rows.forEach((t, i) => line(c, t, w * 0.015, h * (0.28 + 0.44 * i), { size: h * 0.27, max: w * 0.97, colour: '#d7eef4' }));
  }, { px: 330 });

  // the clock on its stand: one turn of the hand is 24 hours, with noon at the top
  const Q = R.clock;
  kit.paint.box(0.09, Q.y - Q.r - T + 0.04, 0.05, Q.x, (T + Q.y - Q.r) / 2, Q.z - 0.045, 0x2a3a42);
  kit.paint.box(0.4, 0.03, 0.22, Q.x, T + 0.015, Q.z - 0.04, 0x2a3a42);
  kit.paint.box(0.8, 0.8, 0.03, Q.x, Q.y, Q.z - 0.045, 0x15566b);
  kit.plates.add(0.76, 0.76, [Q.x, Q.y, Q.z - 0.028], (c, w, h) => {
    c.fillStyle = '#15566b';
    c.fillRect(0, 0, w, h);
    const [mx, my, r] = [w / 2, h / 2, (w * Q.r) / 0.76];
    // angles from the top, clockwise: 24 hours in a full turn
    const at = (hour: number): number => ((hour - 12) / 24) * Math.PI * 2 - Math.PI / 2;
    c.beginPath();
    c.arc(mx, my, r, 0, 7);
    c.fillStyle = '#1d2c49';
    c.fill();
    c.beginPath();
    c.moveTo(mx, my);
    c.arc(mx, my, r, at(AQUA_PH.on), at(AQUA_PH.off));
    c.closePath();
    c.fillStyle = '#ffe9a6';
    c.fill();
    for (let i = 0; i < 24; i++) {
      const a = at(i);
      c.strokeStyle = isDay(i) ? '#4a4020' : '#cfe0ff';
      c.lineWidth = i % 6 ? w * 0.007 : w * 0.014;
      c.beginPath();
      c.moveTo(mx + Math.cos(a) * r * 0.9, my + Math.sin(a) * r * 0.9);
      c.lineTo(mx + Math.cos(a) * r * 0.985, my + Math.sin(a) * r * 0.985);
      c.stroke();
    }
    const say = (t: string, x: number, y: number, colour: string, size = 0.085): void => void line(c, t, x, y, { size: w * size, max: w * 0.42, align: 'center', colour, weight: 700 });
    say('noon', mx, my - r * 0.74, '#4a4020');
    say('midnight', mx, my + r * 0.74, '#dbe8ff');
    say('7 am', mx - r * 0.62, my - r * 0.34, '#4a4020', 0.078);
    say('7 pm', mx + r * 0.62, my - r * 0.06, '#4a4020', 0.078);
    say('lamps on', mx, my - r * 0.4, '#7a6420', 0.07);
    say('lamps off', mx, my + r * 0.42, '#aebfe6', 0.07);
  }, { px: 520 });

  // the small tank: a dark frame, sand, rock, corals on the right and algae on the left
  for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) kit.paint.box(0.022, K.h + 0.02, 0.022, K.x + (x * K.w) / 2, K.y + K.h / 2, K.z + (z * K.d) / 2, 0x1b262d);
  for (const y of [K.y - 0.015, K.y + K.h + 0.005]) {
    for (const z of [back, front]) kit.paint.box(K.w + 0.03, 0.03, 0.026, K.x, y, z, 0x1b262d);
    for (const x of [-1, 1]) kit.paint.box(0.026, 0.03, K.d, K.x + (x * K.w) / 2, y, K.z, 0x1b262d);
  }
  kit.paint.box(K.w, 0.02, K.d, K.x, K.y - 0.02, K.z, 0x1b262d);
  kit.paint.box(K.w - 0.03, 0.06, K.d - 0.03, K.x, K.y + 0.025, K.z, 0xd9c9a0);
  const rnd = rng(12);
  for (const [x, z, s, tone] of [[0.42, -0.06, 0.16, 0x7d6f62], [0.26, 0.05, 0.11, 0x8b7b6b], [0.57, 0.06, 0.1, 0x75685c], [-0.02, -0.12, 0.09, 0x83766a]] as const) kit.paint.add(place(new THREE.IcosahedronGeometry(s, 1).scale(1.2, 0.8, 0.9), K.x + x, K.y + 0.05 + s * 0.35, K.z + z, 0, x * 5, 0), tone);
  // branching corals: short tapering fingers
  for (const [x, z, y, tone, n] of [[0.42, 0.02, 0.17, 0xd9776a, 9], [0.27, 0.08, 0.13, 0xb487c9, 7], [0.58, 0.05, 0.12, 0xe0a04e, 7]] as const)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      const lean = i % 3 === 0 ? 0.12 : 0.55;
      const len = 0.09 + rnd() * 0.05;
      kit.paint.add(new THREE.CylinderGeometry(0.008, 0.015, len, 6).translate(0, len / 2, 0).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.sin(a) * lean, 0, Math.cos(a) * lean))).translate(K.x + x + Math.cos(a) * 0.02, K.y + y, K.z + z + Math.sin(a) * 0.02), tone);
    }
  // green algae and seagrass: thin blades that stand in the sand
  for (let i = 0; i < 60; i++) {
    const len = 0.14 + rnd() * 0.2;
    kit.paint.add(place(new THREE.ConeGeometry(0.009, len, 4).scale(1, 1, 0.45), K.x - 0.62 + rnd() * 0.44, K.y + 0.05 + len / 2, K.z - 0.18 + rnd() * 0.36, (rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.5), [0x3f8f43, 0x57a44c, 0x2f7a3d][i % 3]);
  }
  // the lamp bar on two posts
  for (const x of [-1, 1]) kit.steel.box(0.024, R.lamp.y - T + 0.06, 0.024, K.x + x * (K.w / 2 + 0.045), (R.lamp.y + 0.06 + T) / 2, back + 0.02, 0x4a565c);
  kit.paint.box(K.w + 0.14, 0.1, 0.22, K.x, R.lamp.y + 0.035, K.z, 0x24323a);

  // the air line: from the wall, through the hand wheel and over the rim to the bottom of the tank
  const V = R.valve;
  pipe(kit.paint, [[V.x, 2.02, -1.4], [V.x, 2.02, -0.86], [V.x, 1.7, -0.86], [V.x, 1.3, -0.86], [V.x - 0.14, 1.3, -0.86], [V.x - 0.14, 1.66, -0.86], [K.x + K.w / 2 - 0.06, 1.66, -0.86], [K.x + K.w / 2 - 0.06, K.y + 0.08, -0.86]], 0.018, PIPE.yellow, false);
  kit.steel.add(place(new THREE.CylinderGeometry(0.04, 0.04, 0.09, 12), V.x, V.y, -0.86, Math.PI / 2), PIPE.dark);
  kit.steel.add(place(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), V.x, V.y, (V.z - 0.86) / 2, Math.PI / 2), PIPE.dark);
  kit.steel.add(place(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 8), K.x + 0.34, K.y + 0.075, -0.8, 0, 0, Math.PI / 2), 0x3d4a50);

  // the rack for the tubes, the bottle, and the stand of the chart and the screen
  const [r0, r1] = [R.rack[0], R.rack[TUBES - 1]];
  kit.paint.box(r1 - r0 + 0.16, 0.05, 0.13, (r0 + r1) / 2, T + 0.025, R.rackZ, 0xe8eef0);
  const B = R.bottle;
  kit.paint.cyl(0.055, 0.055, B.h - 0.04, B.x, T, B.z, 0x6b3d1e, 16);
  kit.paint.cyl(0.026, 0.05, 0.03, B.x, T + B.h - 0.04, B.z, 0x6b3d1e, 16);
  kit.paint.cyl(0.0565, 0.0565, 0.055, B.x, T + 0.03, B.z, 0xf4f1e6, 16);
  const S = R.screen;
  const cx = chartX(3);
  for (const x of [S.x - 0.6, S.x + 0.6]) kit.steel.box(0.026, 1.2, 0.026, x, T + 0.6, R.chart.z - 0.07, 0x4a565c);
  kit.paint.box(S.w + 0.06, S.h + 0.06, 0.05, S.x, S.y, R.chart.z - 0.03, 0x101c24);
  kit.paint.box(1.3, R.chart.h + 0.03, 0.03, cx, R.chart.y, R.chart.z - 0.02, 0xf5f2e8);

  /* ---- glass: the tank, three test tubes and the dropper, one clear mesh ---- */
  const glassMat = clearGlass(0.07);
  const TB = R.tube;
  const tube = (): Piece[] => [
    [new THREE.CylinderGeometry(TB.r, TB.r, TB.h - TB.r, 14, 1, true).translate(0, TB.r + (TB.h - TB.r) / 2, 0), 0xffffff],
    [new THREE.SphereGeometry(TB.r, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, TB.r, 0), 0xffffff],
    [place(new THREE.TorusGeometry(TB.r, 0.004, 5, 16), 0, TB.h, 0, Math.PI / 2), 0xffffff],
  ];
  const glass = new Loose([[[new THREE.BoxGeometry(K.w, K.h, K.d).translate(K.x, K.y + K.h / 2, K.z), 0xe6f7ff], [new THREE.BoxGeometry(K.w - 0.03, K.water, K.d - 0.03).translate(K.x, K.y + K.water / 2, K.z), 0x4fb4dc]], ...Array.from({ length: TUBES }, tube)], glassMat);
  glass.mesh.renderOrder = 5;
  object.add(glass.mesh);

  /* ---- what is moved: the hand, the wheel, the cord, the dropper and the fish, one mesh ---- */
  const partMat = partMaterial(0.55);
  const parts: Piece[][] = [];
  const hand: Piece[] = [
    [new THREE.BoxGeometry(0.022, Q.r * 0.86, 0.012).translate(0, Q.r * 0.36, 0), 0xc0392b],
    [place(new THREE.CylinderGeometry(0.034, 0.034, 0.02, 18), 0, 0, 0, Math.PI / 2), 0xc0392b],
    [place(new THREE.SphereGeometry(0.036, 14, 10), 0, Q.r * 0.8, 0.012), 0xe25141],
  ];
  const wheel: Piece[] = [[new THREE.TorusGeometry(0.085, 0.012, 8, 24), 0xe6b32c], [place(new THREE.CylinderGeometry(0.022, 0.022, 0.035, 10), 0, 0, 0, Math.PI / 2), 0xe6b32c]];
  for (let i = 0; i < 2; i++) wheel.push([place(new THREE.BoxGeometry(0.165, 0.013, 0.011), 0, 0, 0, 0, 0, (i * Math.PI) / 2), 0xcf9d1f]);
  const cord: Piece[] = [[new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6).translate(0, 0.08, 0), 0xe8eef0], [new THREE.SphereGeometry(0.032, 14, 10), 0xe25141]];
  const dropper: Piece[] = [
    [new THREE.CylinderGeometry(0.009, 0.004, 0.12, 8).translate(0, 0.06, 0), 0xcfe3ea],
    [new THREE.CylinderGeometry(0.028, 0.028, 0.03, 14).translate(0, 0.125, 0), 0x22282c],
    [new THREE.SphereGeometry(0.024, 12, 10).scale(1, 1.5, 1).translate(0, 0.17, 0), 0x8e2f2a],
  ];
  parts.push(hand, wheel, cord, dropper);
  for (let i = 0; i < FISH; i++) {
    const tone = [0xf2a531, 0x3f8fd0, 0xf2d24a][i];
    parts.push([
      [new THREE.SphereGeometry(0.04, 12, 8).scale(1.15, 0.72, 0.36), tone],
      [place(new THREE.ConeGeometry(0.03, 0.04, 4).scale(1, 1, 0.25), -0.056, 0, 0, 0, 0, -Math.PI / 2), tone],
      [place(new THREE.BoxGeometry(0.012, 0.05, 0.031), 0.012, 0, 0), i === 0 ? 0xffffff : 0x23405c],
      [new THREE.SphereGeometry(0.005, 6, 5).translate(0.034, 0.008, 0.01), 0x111111],
      [new THREE.SphereGeometry(0.005, 6, 5).translate(0.034, 0.008, -0.01), 0x111111],
    ]);
  }
  const loose = new Loose(parts, partMat);
  object.add(loose.mesh);

  const ghosts = new Ghosts();
  const grips = {
    clock: ghosts.make(0.74, 0.74, 0.05, object, Q.x, Q.y, Q.z + 0.02),
    cord: ghosts.make(0.14, 0.26, 0.1, object),
    valve: ghosts.make(0.24, 0.24, 0.06, object, V.x, V.y, V.z),
    tubes: Array.from({ length: TUBES }, () => ghosts.make(0.13, 0.3, 0.1, object)),
    dropper: ghosts.make(0.13, 0.3, 0.12, object),
  };

  const water = new Water(object, TUBES + 1, 1, 6, true);
  const co2 = new Dots(object, CO2_DOTS, 0xff9d3c, 1, 3);
  const air = new Dots(object, AIR, 0xf4fdff, 0.8, 3);
  // the light in the tank during an experiment: a clear blue by day, dark at night
  const seaMat = new THREE.MeshBasicMaterial({ color: 0x9fdcf0, transparent: true, opacity: 0.2, depthWrite: false });
  const sea = new THREE.Mesh(new THREE.BoxGeometry(K.w - 0.02, K.water, K.d - 0.02), seaMat);
  sea.position.set(K.x, K.y + K.water / 2, K.z);
  sea.renderOrder = 2;

  /* ---- the screens: the graph, the face of the lamp and the colour chart ---- */
  const W = 1000;
  const GRAPH: [number, number, number, number] = [0, 0, W, 416];
  const LAMP: [number, number, number, number] = [0, 416, W, 24];
  const CHART: [number, number, number, number] = [0, 440, W, 200];
  const screens = new Panels(W, 640, [
    { at: [S.x, S.y, R.chart.z], w: S.w, h: S.h, px: GRAPH },
    { at: [K.x, R.lamp.y + 0.02, K.z + 0.112], w: K.w + 0.08, h: 0.05, px: LAMP },
    { at: [cx, R.chart.y, R.chart.z], w: AQUA_PH.chart.length * R.chart.step + 0.03, h: R.chart.h, px: CHART },
  ]);
  object.add(screens.mesh);
  screens.paint(CHART, (c, w, h) => {
    c.fillStyle = '#f5f2e8';
    c.fillRect(0, 0, w, h);
    const span = AQUA_PH.chart.length * R.chart.step + 0.03;
    AQUA_PH.chart.forEach((p, i) => {
      const x = (w * ((i + 0.5) * R.chart.step + 0.015)) / span;
      const half = (w * R.chart.step * 0.46) / span;
      c.fillStyle = css(indicator(p));
      c.fillRect(x - half, h * 0.3, half * 2, h * 0.66);
      line(c, p.toFixed(1), x, h * 0.15, { size: h * 0.27, max: half * 2, align: 'center', colour: '#14213a', weight: 700 });
    });
  });
  const draw = (v: PhScreen): void => {
    screens.paint(LAMP, (c, w, h) => {
      c.fillStyle = v.lit ? '#fff6d8' : '#1a242b';
      c.fillRect(0, 0, w, h);
    });
    screens.paint(GRAPH, (c, w, h) => {
      c.fillStyle = '#0a2430';
      c.fillRect(0, 0, w, h);
      const on = v.trace.length > 0;
      const [x0, x1, y0, y1] = [92, on ? 716 : w - 30, h - 62, 30];
      // 36 hours, up to a little after now
      const t1 = Math.max(AQUA_PH.off + 35, v.t + 1);
      const X = (t: number): number => x0 + ((t - (t1 - 36)) / 36) * (x1 - x0);
      const Y = (p: number): number => y0 - ((p - 7.6) / 1) * (y0 - y1);
      c.save();
      c.beginPath();
      c.rect(x0, y1, x1 - x0, y0 - y1);
      c.clip();
      for (let d = Math.floor((t1 - 36) / 24) - 1; d <= t1 / 24 + 1; d++) {
        c.fillStyle = '#10151f';
        c.fillRect(X(d * 24 + AQUA_PH.off), y1, X(12) - X(0), y0 - y1);
        c.fillStyle = '#24505f';
        c.fillRect(X(d * 24 + AQUA_PH.on), y1, X(12) - X(0), y0 - y1);
      }
      // where the tank should be
      c.fillStyle = 'rgba(143, 240, 176, .2)';
      c.fillRect(x0, Y(AQUA_PH.high), x1 - x0, Y(AQUA_PH.low) - Y(AQUA_PH.high));
      c.strokeStyle = '#8ff0b0';
      c.lineWidth = 9;
      c.lineJoin = 'round';
      c.beginPath();
      v.trace.forEach((q, i) => (i ? c.lineTo(X(q.t), Y(q.pH)) : c.moveTo(X(q.t), Y(q.pH))));
      c.stroke();
      c.restore();
      for (const q of v.points) {
        if (q.t < t1 - 36) continue;
        c.beginPath();
        c.arc(X(q.t), Y(q.pH), 14, 0, 7);
        c.fillStyle = '#ffd873';
        c.fill();
      }
      for (const p of [7.8, 8, 8.2, 8.4]) line(c, p.toFixed(1), x0 - 12, Y(p), { size: 38, max: 74, align: 'right', colour: '#cfe6ee' });
      for (let k = Math.ceil((t1 - 36 - 7) / 12); k * 12 + 7 <= t1; k++) {
        const x = X(k * 12 + 7);
        if (x > x0 + 40 && x < x1 - 30) line(c, k % 2 ? '7 pm' : '7 am', x, h - 34, { size: 36, max: 110, align: 'center', colour: '#cfe6ee' });
      }
      if (!on) {
        line(c, 'pH', x0 + 16, 58, { size: 44, max: 100, title: true, colour: '#7fe0f2' });
        return;
      }
      const right = w - 26;
      line(c, 'pH meter', 742, 48, { size: 42, max: 230, title: true, colour: '#7fe0f2' });
      line(c, v.now, right, 122, { size: 100, max: 236, align: 'right', title: true, colour: '#8ff0b0' });
      line(c, 'H⁺, against 8.2', 742, 204, { size: 34, max: 232, colour: '#cfe6ee' });
      line(c, v.ions, right, 244, { size: 44, max: 232, align: 'right', weight: 700, colour: '#ffffff' });
      line(c, 'Dissolved CO₂', 742, 306, { size: 34, max: 232, colour: '#cfe6ee' });
      line(c, v.gas, right, 346, { size: 44, max: 232, align: 'right', weight: 700, colour: '#ffffff' });
      c.font = `600 26px ${BODY}`;
      c.textAlign = 'right';
      c.fillStyle = '#9fc4cf';
      c.fillText('model values', right, h - 16);
    });
  };

  const setTube = (i: number, x: number, y: number, z: number): void => {
    glass.put(1 + i, x, y, z);
    grips.tubes[i].position.set(x, y + 0.13, z);
  };
  const setDropper = (x: number, y: number, z: number): void => {
    loose.put(3, x, y, z);
    grips.dropper.position.set(x, y + 0.08, z);
  };
  const setClock = (hour: number): void => loose.put(0, Q.x, Q.y, Q.z, 0, 0, (-(hour - 12) / 24) * Math.PI * 2);
  const setCord = (pull: number): void => {
    loose.put(2, R.lamp.cord, R.lamp.cordY - pull, R.lamp.cordZ);
    grips.cord.position.set(R.lamp.cord, R.lamp.cordY - pull + 0.02, R.lamp.cordZ);
  };
  const setValve = (turn: number): void => loose.put(1, V.x, V.y, V.z, 0, 0, turn);
  const setFish = (i: number, x: number, y: number, z: number, heading: number): void => loose.put(4 + i, x, y, z, 0, heading, 0);
  const [day, dark] = [new THREE.Color(0x9fdcf0), new THREE.Color(0x06121f)];
  const setLight = (light: number): void => {
    seaMat.color.copy(dark).lerp(day, light);
    seaMat.opacity = 0.78 - 0.58 * light;
  };
  setClock(AQUA_PH.off);
  setCord(0);
  setValve(0);
  R.rack.forEach((x, i) => setTube(i, x, T + 0.02, R.rackZ));
  setDropper(B.x, T + B.h - 0.115, B.z);
  for (let i = 0; i < FISH; i++) setFish(i, K.x - 0.3 + i * 0.3, K.y + 0.4 + 0.06 * (i % 2), K.z + 0.06 * (i - 1), i % 2 ? Math.PI : 0);
  setLight(1);
  draw(IDLE_SCREEN);

  return {
    object,
    rig: {
      root: object, grips, setClock, setCord, setValve, setTube, setDropper, setFish, setLight, water, co2, air, draw,
      live(on) {
        water.live(on);
        co2.live(on);
        air.live(on);
        if (on) object.add(sea);
        else sea.removeFromParent();
      },
    },
    shot: { position: [0, 1.72, 3.05], target: [0, 1.42, -0.75], fov: 40 },
    dispose() {
      ghosts.dispose();
      loose.dispose();
      glass.dispose();
      glassMat.dispose();
      partMat.dispose();
      water.dispose();
      co2.dispose();
      air.dispose();
      sea.geometry.dispose();
      seaMat.dispose();
      screens.dispose();
    },
  };
}
