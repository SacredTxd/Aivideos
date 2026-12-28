// Two front teeth, a natural one and a porcelain crown beside it, on a stand with a fan of sample shades. In front of
// them stand a cup of tea, a clock of years and the three ways to a whiter tooth: polishing paste, a tray of peroxide
// gel, and a new porcelain shell. The screen on the board shows a cut through the surface, far enlarged.
import * as THREE from 'three';
import { roundedBox } from '../../../core/geo';
import { rng } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { type Way, YEARS } from '../../../stations/sims/body/body-whitening.model';
import { ball, type BenchRig, buildBench, INK, type Paint, plate, sheet, write } from '../../bench';
import { egg, limb } from '../../body/mesher';
import type { Piece } from '../../body/puppet';
import type { ExhibitKit } from '../../hall';

const TOP = 0.92;
export const TEETH = { x: [-0.12, 0.12], y: TOP + 0.2, z: -0.06 } as const;
export const CLOCK = { x: -0.62, y: 1.33, z: -0.29, r: 0.13 } as const;
export const THINGS = {
  tea: { rest: [-0.62, TOP + 0.055, 0.14], goal: [-0.27, 1.4, 0.06] },
  polish: { rest: [0.38, TOP + 0.03, 0.2], goal: [-0.08, 1.24, 0.09] },
  gel: { rest: [0.58, TOP + 0.03, 0.02], goal: [0, 1.2, 0.06] },
  cover: { rest: [0.66, TOP + 0.06, 0.24], goal: [0.12, 1.24, 0.04] },
} as const satisfies Record<'tea' | Way, { rest: [number, number, number]; goal: [number, number, number] }>;

/** the sixteen shades, from the lightest to the darkest */
const LIGHT = new THREE.Color('#fbf8ee');
const DARK = new THREE.Color('#b98f4e');
export const shadeColour = (n: number, out = new THREE.Color()): THREE.Color => out.copy(LIGHT).lerp(DARK, Math.min(1, Math.max(0, (n - 1) / 15)));

/** an upper front tooth hanging from its gum: broad and flat, its origin in the middle of the crown */
// (shaped ten times as large: limb() gives small things no round ends)
const front = (colour = 0xffffff): Piece[] => [[limb([[0, 1.6, 0, 0.5], [0, 0.9, 0, 0.8], [0, 0.1, 0, 0.98], [0, -0.32, 0, 0.98]], 14, 26, { flat: 0.5 }).scale(0.1, 0.1, 0.1).translate(0, -0.02, 0), colour]];
/** which way the flat side looks: limb() puts it across the first normal */
const FLAT = new THREE.Matrix4();
{
  const g = front()[0][0];
  g.computeBoundingBox();
  const s = g.boundingBox!.getSize(new THREE.Vector3());
  if (s.x < s.z) FLAT.makeRotationY(Math.PI / 2);
  g.dispose();
}
const turned = (list: Piece[]): Piece[] => list.map(([g, c]) => [g.applyMatrix4(FLAT), c]);

const SPECKS = (() => {
  const r = rng(31);
  return Array.from({ length: 46 }, () => ({ x: r(), y: r(), q: r() }));
})();

export interface WhiteningView {
  film: number;
  years: number;
  inside: number;
  bleached: number;
  covered: boolean;
  gelOn: boolean;
  shade: number;
  crown: number;
  t: number;
}

/** a cut through the front of both teeth: on the left the natural tooth, on the right the crown */
export const paintLayers = (s: WhiteningView): Paint => (c, w, h) => {
  sheet(c, w, h);
  const [y0, y1] = [h * 0.2, h * 0.86];
  const split = w * 0.66;
  const thick = 1 - 0.34 * (s.years / YEARS);
  // outside to the left: film, enamel, dentine
  const x0 = w * 0.09;
  const enamel = w * 0.27 * thick;
  const dentine = split - 14 - x0 - enamel;
  c.fillStyle = '#f3f7f8';
  c.fillRect(x0, y0, enamel, y1 - y0);
  c.fillStyle = `#${shadeColour(4 + (s.years / YEARS) * 9 * (1 - 0.55 * s.bleached)).getHexString()}`;
  c.fillRect(x0 + enamel, y0, dentine, y1 - y0);
  c.strokeStyle = 'rgba(20,33,58,0.25)';
  c.lineWidth = 2;
  for (let i = 1; i < 9; i++) {
    const y = y0 + ((y1 - y0) * i) / 9;
    c.beginPath();
    c.moveTo(x0, y);
    c.lineTo(x0 + enamel, y - h * 0.02);
    c.stroke();
  }
  // the crown: porcelain all through
  c.fillStyle = `#${shadeColour(s.covered ? 2 : 9).getHexString()}`;
  c.fillRect(split + 26, y0, w - split - 40, y1 - y0);
  const film = (x: number): void => {
    if (s.film < 0.02) return;
    c.fillStyle = '#7b4a1e';
    c.globalAlpha = 0.35 + 0.6 * s.film;
    for (let i = 0; i < 12; i++) {
      const y = y0 + ((y1 - y0) * (i + 0.5)) / 12;
      c.beginPath();
      c.ellipse(x, y, w * 0.013 * (0.5 + s.film), (y1 - y0) / 21, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  };
  film(x0 - w * 0.008);
  film(split + 20);
  // coloured molecules inside; oxidised ones are pale and in pieces
  SPECKS.forEach((p, i) => {
    if (p.q > s.inside) return;
    const x = x0 + 14 + p.x * (enamel + dentine * 0.62 - 20);
    const y = y0 + 10 + p.y * (y1 - y0 - 20);
    if (i / SPECKS.length < s.bleached) for (const d of [-1, 1]) ball(c, x + d * w * 0.007, y + d * h * 0.012, h * 0.011, '#ffffff');
    else ball(c, x, y, h * 0.026, '#b06a1c');
  });
  if (s.gelOn)
    for (let i = 0; i < 16; i++) {
      const u = (s.t * 0.45 + i * 0.137) % 1;
      const y = y0 + (((i * 0.618) % 1) * 0.92 + 0.04) * (y1 - y0);
      ball(c, x0 - w * 0.07 + u * w * 0.42, y, h * 0.022, '#2f7fd8');
      // on the crown they get no further than the surface
      ball(c, split + 6 + Math.min(u, 0.3) * w * 0.03, y, h * 0.022, '#2f7fd8');
    }
  const size = h * 0.075;
  write(c, 'Natural tooth', x0, h * 0.09, h * 0.085);
  write(c, 'Porcelain crown', split + 26, h * 0.09, h * 0.085, { max: w - split - 34 });
  write(c, 'Enamel', x0 + enamel / 2, h * 0.93, size, { align: 'center' });
  write(c, 'Dentine', x0 + enamel + dentine / 2, h * 0.93, size, { align: 'center' });
  if (s.gelOn) write(c, 'Peroxide', w * 0.012, h * 0.93, size * 0.9, { colour: '#1d5fa8', max: x0 - 4 + w * 0.02 });
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.strokeRect(1.5, 1.5, w - 3, h - 3);
};

export type WhiteningRig = BenchRig & { pose(s: WhiteningView, at: Record<'tea' | Way, THREE.Vector3>, work: { tip: number }): void };
export const FRESH: WhiteningView = { film: 0, years: 0, inside: 0, bleached: 0, covered: false, gelOn: false, shade: 2, crown: 9, t: 0 };

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const tab = (): Piece[] => [[new THREE.CylinderGeometry(0.03, 0.026, 0.016, 18).rotateX(Math.PI / 2), 0xffffff]];
  const b = buildBench(kit, {
    name: 'body-whitening',
    width: 1.6,
    depth: 0.7,
    top: TOP,
    colour: 0xd98f00,
    board: { high: 2.36, colour: 0x23385e, title: 'Yellow teeth, white teeth' },
    parts: {
      natural: turned(front()),
      crown: turned(front()),
      gum: [
        [roundedBox(0.62, 0.13, 0.17, 0.055, 4).translate(0, 0, 0), 0xd86a70],
        ...[-0.12, 0.12].map((x): Piece => [egg(x, -0.05, 0.02, 0.1, 0.05, 0.075, { across: 16, up: 9 }), 0xd86a70]),
      ],
      cup: [
        [new THREE.CylinderGeometry(0.075, 0.05, 0.1, 24, 1, true), 0xf6f3ea],
        [new THREE.CylinderGeometry(0.05, 0.05, 0.006, 20).translate(0, -0.048, 0), 0xf6f3ea],
        [new THREE.CylinderGeometry(0.068, 0.068, 0.004, 24).translate(0, 0.034, 0), 0x8a4a18],
        [new THREE.TorusGeometry(0.03, 0.009, 8, 18).translate(-0.085, 0, 0), 0xf6f3ea],
      ],
      tea: [[new THREE.CylinderGeometry(0.009, 0.013, 0.22, 8).translate(0, -0.11, 0), 0x8a4a18]],
      hand: [[new THREE.BoxGeometry(0.014, CLOCK.r * 0.82, 0.01).translate(0, CLOCK.r * 0.36, 0), 0xd9482f], [new THREE.SphereGeometry(0.02, 12, 8), 0xd9482f]],
      polish: [
        [roundedBox(0.2, 0.055, 0.075, 0.024, 3), 0xf5f7f8],
        [new THREE.BoxGeometry(0.12, 0.004, 0.05).translate(-0.01, 0.029, 0), 0x1d8f97],
        [new THREE.CylinderGeometry(0.018, 0.018, 0.04, 14).rotateZ(Math.PI / 2).translate(-0.115, 0, 0), 0x1d8f97],
      ],
      gel: [
        [roundedBox(0.46, 0.05, 0.05, 0.02, 3).translate(0, 0, 0.055), 0x9fd0f2],
        [roundedBox(0.46, 0.02, 0.11, 0.009, 2).translate(0, -0.025, 0.02), 0x9fd0f2],
      ],
      cover: turned(front()).map(([g, c]): Piece => [g.scale(1.04, 1.02, 0.5).translate(0, 0, 0.045), c]),
      marker: [[new THREE.ConeGeometry(0.016, 0.04, 4).rotateX(Math.PI), 0xffffff]],
      marker2: [[new THREE.ConeGeometry(0.016, 0.04, 4), 0x9fd0f2]],
      ...Object.fromEntries(Array.from({ length: 16 }, (_, i) => [`tab${i}`, tab()])),
    },
    grips: { tea: [0.24, 0.16, 0.16], clock: [0.3, 0.3, 0.08], polish: [0.26, 0.1, 0.12], gel: [0.4, 0.1, 0.16], cover: [0.2, 0.2, 0.12] },
    screen: { x: 0, y: 1.96, w: 1.5, h: 0.56, idle: paintLayers({ ...FRESH, years: 0 }) },
    shot: { position: [0, 1.75, 2.95], target: [0, 1.6, -0.1], fov: 38 },
  });
  // the stand that holds the gum, and the little shelf of the crown's shell
  kit.steel.box(0.03, 0.44, 0.03, 0, TOP + 0.22, -0.24, 0x8c949e);
  kit.steel.box(0.03, 0.03, 0.2, 0, TOP + 0.43, -0.15, 0x8c949e);
  kit.paint.box(0.2, 0.025, 0.12, 0.66, TOP + 0.012, 0.24, 0x23385e);
  // the clock of years on its post
  kit.paint.add(new THREE.CylinderGeometry(CLOCK.r + 0.015, CLOCK.r + 0.015, 0.03, 32).rotateX(Math.PI / 2).translate(CLOCK.x, CLOCK.y, CLOCK.z - 0.02), 0xd98f00);
  kit.steel.box(0.03, CLOCK.y - TOP, 0.03, CLOCK.x, (CLOCK.y + TOP) / 2 - 0.05, CLOCK.z - 0.03, 0x8c949e);
  kit.plates.add(CLOCK.r * 2, CLOCK.r * 2, [CLOCK.x, CLOCK.y, CLOCK.z], (c, W) => {
    c.fillStyle = '#fffdf4';
    c.beginPath();
    c.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
      write(c, i ? `${i * 10}` : '0', W / 2 + Math.cos(a) * W * 0.37, W / 2 + Math.sin(a) * W * 0.37, W * 0.13, { align: 'center' });
    }
    write(c, 'years', W / 2, W * 0.66, W * 0.1, { align: 'center' });
  }, { px: 520 });
  plate(kit, 'Shades 1 (light) to 16 (dark)', 0.36, 1.605, b.board, 0.72, 0.055, '#c3d8de');

  const rig = b.rig as WhiteningRig;
  const tone = new THREE.Color();
  const tabAt = (n: number): number => 0.03 + (n - 1) * 0.045;
  for (let i = 0; i < 16; i++) {
    rig.works.at(`tab${i}`, tabAt(i + 1), 1.5, b.board + 0.02);
    rig.works.tint(`tab${i}`, shadeColour(i + 1, tone));
  }
  rig.works.at('gum', 0, TEETH.y + 0.2, TEETH.z - 0.03);
  rig.pose = (s, at, work) => {
    rig.works.at('natural', TEETH.x[0], TEETH.y, TEETH.z);
    rig.works.tint('natural', shadeColour(s.shade, tone));
    rig.works.at('crown', TEETH.x[1], TEETH.y, TEETH.z);
    rig.works.tint('crown', shadeColour(s.crown, tone));
    rig.works.at('cup', at.tea.x, at.tea.y, at.tea.z, 0, 0, -work.tip);
    if (work.tip > 0.7) rig.works.at('tea', at.tea.x + 0.09, at.tea.y + 0.0, at.tea.z - 0.02);
    else rig.works.hide('tea');
    rig.works.at('hand', CLOCK.x, CLOCK.y, CLOCK.z + 0.012, 0, 0, -(s.years / YEARS) * Math.PI * 2);
    rig.grip('clock', CLOCK.x, CLOCK.y, CLOCK.z + 0.02);
    const rub = at.polish.y > TOP + 0.2 ? 0.05 * Math.sin(s.t * 14) : 0;
    rig.works.at('polish', at.polish.x + rub, at.polish.y, at.polish.z, 0, 0, at.polish.y > TOP + 0.2 ? 0.2 : 0);
    rig.works.at('gel', at.gel.x, at.gel.y, at.gel.z, 0, 0, 0, at.gel.y > TOP + 0.15 ? 1 : 0.78);
    if (s.covered) rig.works.at('cover', TEETH.x[1], TEETH.y, TEETH.z - 0.006);
    else rig.works.at('cover', at.cover.x, at.cover.y, at.cover.z, at.cover.y > TOP + 0.15 ? 0 : -0.5, 0, 0, at.cover.y > TOP + 0.15 ? 1 : 0.62);
    rig.works.tint('cover', shadeColour(s.covered ? s.crown : 2, tone));
    rig.works.at('marker', tabAt(Math.max(1, s.shade)), 1.555, b.board + 0.02);
    rig.works.at('marker2', tabAt(Math.max(1, s.crown)), 1.445, b.board + 0.02);
    rig.draw(paintLayers(s));
  };
  const rest = Object.fromEntries(Object.entries(THINGS).map(([k, v]) => [k, new THREE.Vector3(...v.rest)])) as Record<'tea' | Way, THREE.Vector3>;
  rig.pose(FRESH, rest, { tip: 0 });
  for (const [k, v] of Object.entries(rest)) rig.grip(k, v.x, v.y, v.z);
  return b.exhibit();
}
