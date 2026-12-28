// Two teeth in two beakers of the same liquid, a toothbrush with fluoride toothpaste, and a wheel that lets in the acid
// that plaque bacteria make from sugar. The screen on the board shows the crystals of both surfaces, far enlarged.
import * as THREE from 'three';
import { rng } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { PH } from '../../../stations/sims/body/body-fluoride.model';
import { ball, type BenchRig, buildBench, INK, type Paint, plate, sheet, write } from '../../bench';
import { egg, limb } from '../../body/mesher';
import type { Piece } from '../../body/puppet';
import type { ExhibitKit } from '../../hall';

const TOP = 0.92;
export const BEAKER = { x: [-0.4, 0.14], y: TOP, r: 0.17, high: 0.4, z: 0.02 } as const;
export const WHEEL = { x: -0.13, y: 1.02, z: 0.27, r: 0.085 } as const;
export const BRUSH = { rest: [0.62, 1.02, 0.06], goal: [0.36, 1.27, 0.12] } as const;
/** pH 7 to 4 as universal indicator shows it */
const COLOURS: [number, string][] = [[7, '#5fae4a'], [6, '#b5c93b'], [5, '#e8a52c'], [4, '#d9482f']];
export function indicator(ph: number, out = new THREE.Color()): THREE.Color {
  for (let i = 1; i < COLOURS.length; i++) {
    const [[a, ca], [b, cb]] = [COLOURS[i - 1], COLOURS[i]];
    if (ph >= b) return out.set(cb).lerp(new THREE.Color(ca), Math.min(1, (ph - b) / (a - b)));
  }
  return out.set(COLOURS[COLOURS.length - 1][1]);
}

/** a back tooth on two roots, its origin at the neck; about 0.3 m high */
export function backTooth(enamel = 0xf6efdf, root = 0xe2cda0): Piece[] {
  const list: Piece[] = [[limb([[0, 0, 0, 0.075], [0, 0.05, 0, 0.1], [0, 0.11, 0, 0.098]], 10, 26), enamel]];
  for (const [x, z] of [[-0.045, -0.042], [0.045, -0.042], [-0.045, 0.042], [0.045, 0.042]]) list.push([egg(x, 0.165, z, 0.05, 0.045, 0.05, { across: 14, up: 9 }), enamel]);
  for (const s of [-1, 1]) list.push([limb([[s * 0.036, 0, 0, 0.055], [s * 0.05, -0.08, 0, 0.036], [s * 0.052, -0.15, 0, 0.014]], 8, 12), root]);
  return list;
}

/** the crystals: which of them go first */
const GRID = { across: 11, down: 5 } as const;
const ORDER = (() => {
  const r = rng(77);
  const cells = Array.from({ length: GRID.across * GRID.down }, (_, i) => ({ i, v: Math.floor(i / GRID.across) + r() * 1.3 }));
  const at = new Array<number>(cells.length);
  cells.sort((a, b) => a.v - b.v).forEach((c, n) => (at[c.i] = n / cells.length));
  return at;
})();

export interface FluorideView {
  ph: number;
  fluoride: boolean;
  mineral: readonly [number, number];
  dissolving: readonly [boolean, boolean];
  t: number;
}

/** what the screen shows: the surface of each tooth as rows of ions, with the acid over it */
export const paintCrystals = (s: FluorideView): Paint => (c, w, h) => {
  sheet(c, w, h);
  const half = w / 2;
  for (const i of [0, 1] as const) {
    const x0 = i * half;
    c.fillStyle = `#${indicator(s.ph).getHexString()}`;
    c.globalAlpha = 0.22;
    c.fillRect(x0 + 6, h * 0.17, half - 12, h * 0.77);
    c.globalAlpha = 1;
    write(c, i === 0 ? 'Without fluoride' : s.fluoride ? 'Brushed with fluoride' : 'Not brushed yet', x0 + half / 2, h * 0.085, h * 0.085, { align: 'center', max: half * 0.94 });
    const step = (half - 24) / GRID.across;
    const top = h * 0.42;
    const kept = s.mineral[i] / 100;
    for (let n = 0; n < ORDER.length; n++) {
      if (ORDER[n] < 1 - kept) continue;
      const row = Math.floor(n / GRID.across);
      const x = x0 + 12 + step * ((n % GRID.across) + 0.5);
      const y = top + row * h * 0.108;
      ball(c, x - step * 0.2, y, step * 0.25, '#5b8fd1');
      ball(c, x + step * 0.24, y + h * 0.03, step * 0.2, '#e39a45');
      ball(c, x + step * 0.08, y - h * 0.036, step * 0.12, i === 1 && s.fluoride && row < 3 ? '#1fa35b' : '#ffffff');
    }
    // hydrogen ions: the lower the pH, the more
    const ions = Math.round((PH.neutral - s.ph) * 4);
    for (let k = 0; k < ions; k++) {
      const a = k * 2.4 + i;
      const x = x0 + 16 + ((k * 0.381 + 0.03 * Math.sin(s.t * 1.7 + a)) % 1) * (half - 32);
      const y = h * (0.265 + 0.055 * Math.sin(s.t * 2.1 + a * 3));
      ball(c, x, y, h * 0.03, '#d9482f');
      write(c, '+', x, y + 1, h * 0.05, { colour: '#ffffff', align: 'center' });
    }
    // ions on their way out of the surface
    if (s.dissolving[i])
      for (let k = 0; k < 5; k++) {
        const u = (s.t * 0.5 + k / 5) % 1;
        const x = x0 + half * (0.15 + 0.17 * k);
        ball(c, x, top - u * h * 0.2, step * 0.2, k % 2 ? '#e39a45' : '#5b8fd1');
      }
    write(c, `${Math.round(s.mineral[i])}% of the minerals`, x0 + half / 2, h * 0.955, h * 0.07, { align: 'center', max: half * 0.94, colour: s.dissolving[i] ? '#a8231a' : INK });
  }
  c.fillStyle = INK;
  c.fillRect(half - 1.5, 0, 3, h);
};

export type FluorideRig = BenchRig & { pose(s: FluorideView, brush: THREE.Vector3): void };

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const idle: FluorideView = { ph: 7, fluoride: false, mineral: [100, 100], dissolving: [false, false], t: 0 };
  const b = buildBench(kit, {
    name: 'body-fluoride',
    width: 1.6,
    depth: 0.7,
    top: TOP,
    colour: 0x1d8f97,
    board: { high: 2.36, colour: 0x14595f, title: 'Fluoride and enamel' },
    parts: {
      tooth0: backTooth(),
      tooth1: backTooth(),
      spot0: [[egg(0, 0, 0, 0.05, 0.06, 0.02, { across: 14, up: 8 }), 0xffffff]],
      spot1: [[egg(0, 0, 0, 0.05, 0.06, 0.02, { across: 14, up: 8 }), 0xffffff]],
      paste: [[limb([[-0.055, 0.075, 0, 0.014], [0, 0.082, 0, 0.018], [0.05, 0.078, 0, 0.012]], 6, 8), 0x7fd8c4]],
      brush: [
        [limb([[-0.07, 0, 0, 0.016], [0.08, 0, 0, 0.014], [0.3, -0.03, 0, 0.02], [0.42, -0.03, 0, 0.016]], 14, 10), 0x2f7fd8],
        ...Array.from({ length: 15 }, (_, i): Piece => [new THREE.CylinderGeometry(0.008, 0.009, 0.06, 6).translate(-0.06 + (i % 5) * 0.026, 0.04, (Math.floor(i / 5) - 1) * 0.016), i % 2 ? 0xffffff : 0xbfe4f5]),
      ],
      wheel: [
        [new THREE.TorusGeometry(WHEEL.r, 0.014, 10, 32), 0xd9482f],
        ...[0, 1, 2].map((i): Piece => [new THREE.BoxGeometry(WHEEL.r * 2, 0.014, 0.014).rotateZ((i * Math.PI) / 3), 0xd9482f]),
        [new THREE.SphereGeometry(0.02, 12, 8).translate(0, WHEEL.r, 0.012), 0xfff4d8],
      ],
      pointer: [[new THREE.ConeGeometry(0.02, 0.045, 4).rotateZ(-Math.PI / 2), 0xffffff]],
    },
    glass: {
      liquid0: [[new THREE.CylinderGeometry(BEAKER.r - 0.008, BEAKER.r - 0.008, 0.32, 32).translate(0, 0.165, 0), 0xffffff]],
      liquid1: [[new THREE.CylinderGeometry(BEAKER.r - 0.008, BEAKER.r - 0.008, 0.32, 32).translate(0, 0.165, 0), 0xffffff]],
      beakers: BEAKER.x.map((x): Piece => [new THREE.CylinderGeometry(BEAKER.r, BEAKER.r, BEAKER.high, 32, 1, true).translate(x, BEAKER.high / 2, 0), 0xdff1f7]),
    },
    grips: { brush: [0.44, 0.16, 0.12], wheel: [0.24, 0.24, 0.1] },
    screen: { x: 0, y: 1.98, w: 1.5, h: 0.54, idle: paintCrystals(idle) },
    shot: { position: [0, 1.75, 2.95], target: [0, 1.6, -0.1], fov: 38 },
  });
  // feet for the teeth, the column of the wheel, and the rest for the brush
  for (const x of BEAKER.x) kit.steel.cyl(0.05, 0.06, 0.035, x, TOP, BEAKER.z, 0x9aa3aa, 16);
  kit.steel.cyl(0.016, 0.02, 0.1, WHEEL.x, TOP, WHEEL.z - 0.02, 0x8c949e, 10);
  kit.paint.box(0.2, 0.05, 0.12, 0.66, TOP + 0.03, 0.06, 0x14595f);
  // the pH scale on the board, beside the screen's foot
  const scale = { x0: -0.7, x1: 0.7, y: 1.62 } as const;
  kit.plates.add(1.5, 0.1, [0, scale.y, b.board + 0.008], (c, W, H) => {
    const g = c.createLinearGradient(W * (0.05 / 1.5), 0, W * (1.45 / 1.5), 0);
    COLOURS.forEach(([ph, colour]) => g.addColorStop((7 - ph) / 3, colour));
    c.fillStyle = g;
    c.fillRect(W * (0.05 / 1.5), H * 0.02, W * (1.4 / 1.5), H * 0.44);
    for (let i = 0; i <= 6; i++) write(c, i % 2 ? '' : `pH ${7 - i / 2}`, W * ((0.05 + (1.4 * i) / 6) / 1.5), H * 0.74, H * 0.42, { colour: '#ffffff', align: 'center' });
  }, { px: 480 });
  plate(kit, 'Acid', WHEEL.x, TOP - 0.115, 0.7 / 2 - 0.02, 0.24, 0.07);
  const rig = b.rig as FluorideRig;
  const tone = new THREE.Color();
  rig.pose = (s, brush) => {
    for (const i of [0, 1] as const) {
      const x = BEAKER.x[i];
      rig.works.at(`tooth${i}`, x, TOP + 0.185, BEAKER.z);
      // a white patch where the surface has lost minerals, as the first sign of decay looks
      const lost = Math.max(0, (100 - s.mineral[i]) / 60);
      if (lost > 0.03) rig.works.at(`spot${i}`, x, TOP + 0.265, BEAKER.z + 0.088, 0, 0, 0, 0.4 + 0.75 * lost, 0.3 + 0.7 * lost, 1);
      else rig.works.hide(`spot${i}`);
      rig.glass!.at(`liquid${i}`, x, TOP, BEAKER.z);
      rig.glass!.tint(`liquid${i}`, indicator(s.ph, tone));
    }
    rig.glass!.at('beakers', 0, TOP, BEAKER.z);
    rig.works.tint('tooth1', s.fluoride ? 0xf4ffff : 0xffffff);
    const stroke = brush.y > TOP + 0.24 ? 0.02 * Math.sin(s.t * 18) : 0;
    rig.works.at('brush', brush.x + stroke, brush.y, brush.z, 0, 0, 0);
    if (s.fluoride) rig.works.hide('paste');
    else rig.works.at('paste', brush.x + stroke, brush.y, brush.z);
    rig.works.at('wheel', WHEEL.x, WHEEL.y, WHEEL.z, 0, 0, (-(7 - s.ph) / 3) * Math.PI * 2);
    rig.works.at('pointer', scale.x0 + ((7 - s.ph) / 3) * (scale.x1 - scale.x0), scale.y + 0.062, b.board + 0.02, 0, 0, -Math.PI / 2);
    rig.grip('wheel', WHEEL.x, WHEEL.y, WHEEL.z);
    rig.draw(paintCrystals(s));
  };
  rig.pose(idle, new THREE.Vector3(...BRUSH.rest));
  rig.grip('brush', BRUSH.rest[0] + 0.12, BRUSH.rest[1], BRUSH.rest[2]);
  return b.exhibit();
}
