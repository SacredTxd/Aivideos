// What stands inside the Chinese medicine hall, apart from the exhibits: the wall of drawers (three of them stand
// open), the acupuncture chart, the physician's table with its cushion for taking the pulse, scrolls on the walls, a
// bench for those who wait, and shelves.
import * as THREE from 'three';
import { boxCollider, place, roundedBox } from '../../core/geo';
import { paintView, VIEWS } from '../../pages/tcm/figure';
import { paintHerb } from '../../pages/tcm/pictures';
import { BODY } from '../campus/base/signs';
import type { Batches } from '../hall';
import { ANCHORS, CHART, HALL, SCROLL } from './layout';
import { ZH } from './signs';

const WOOD = 0x7a4327;
const DARK = 0x54301e;
const PALE = 0xb07a4a;
const BRASS = 0xd8ab4e;
const CELADON = 0x8fb39a;
const BLUE = 0x2f5487;

/** Herbs on the drawers, as a dispensary labels them. Chinese names only: they are the fabric of the room, not a lesson. */
const DRAWERS = ['菊花', '枸杞', '甘草', '当归', '黄芪', '陈皮', '薄荷', '人参', '红枣', '生姜', '桂枝', '白芍', '茯苓', '川芎', '金银花', '连翘', '麦冬', '百合', '莲子', '山药', '丹参', '决明子', '桔梗', '杏仁', '荷叶', '桑叶', '玉竹', '砂仁', '丁香', '乌梅', '杜仲', '党参', '白术', '半夏', '柴胡', '黄芩'];

/** The drawers left open, with what lies in them: column and row from the top left. */
const OPEN = [
  { col: 0, row: 3, herb: 'goji', name: '枸杞' },
  { col: 1, row: 4, herb: 'chrysanthemum', name: '菊花' },
  { col: 2, row: 3, herb: 'chenpi', name: '陈皮' },
];

/** The front of one drawer, w by h pixels, with its paper label. */
function drawerFront(c: CanvasRenderingContext2D, x: number, y: number, dw: number, dh: number, name: string, tone: number): void {
  const g = c.createLinearGradient(0, y, 0, y + dh);
  g.addColorStop(0, `rgb(${150 + tone}, ${88 + tone}, ${54 + tone})`);
  g.addColorStop(1, `rgb(${122 + tone}, ${68 + tone}, ${40 + tone})`);
  c.fillStyle = g;
  c.fillRect(x + dw * 0.03, y + dh * 0.04, dw * 0.94, dh * 0.92);
  c.fillStyle = 'rgba(255, 225, 180, 0.22)';
  c.fillRect(x + dw * 0.03, y + dh * 0.04, dw * 0.94, dh * 0.03);
  c.fillStyle = '#f2e7cd';
  c.fillRect(x + dw * 0.13, y + dh * 0.13, dw * 0.74, dh * 0.4);
  c.fillStyle = '#2a1a12';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `700 ${dh * (name.length > 2 ? 0.25 : 0.31)}px ${ZH}`;
  c.fillText(name, x + dw / 2, y + dh * 0.34);
}

/** The chart on the wall: the figure from the front and the back with its channels, as the chart page shows it. */
function chartPaper(c: CanvasRenderingContext2D, w: number, h: number): void {
  c.fillStyle = '#f3e8cd';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#8b2f22';
  c.lineWidth = w * 0.006;
  c.strokeRect(w * 0.022, w * 0.022, w * 0.956, h - w * 0.044);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#241a14';
  c.font = `700 ${w * 0.085}px ${ZH}`;
  c.fillText('经络图', w / 2, h * 0.075);
  c.fillStyle = '#5a3a26';
  c.font = `700 ${w * 0.034}px ${BODY}`;
  c.fillText('Channels and points of the body', w / 2, h * 0.135);
  const V = VIEWS.whole;
  const k = Math.min((w * 0.94) / V.w, (h * 0.82) / V.h);
  c.save();
  c.translate((w - V.w * k) / 2, h * 0.165);
  c.scale(k, k);
  paintView(c, 'whole');
  c.restore();
}

export function buildInterior(b: Batches, colliders: THREE.BufferGeometry[]): void {
  /* ---- the wall of drawers, behind the herb counter ---- */
  const cx = ANCHORS['tcm-herbs'].x;
  const W = 5.4;
  const D = 0.42;
  const back = HALL.minZ + HALL.wall / 2;
  const z = back + D / 2;
  const front = back + D;
  const cols = 12;
  const rows = 5;
  const from = 0.62;
  const rowH = 0.29;
  const cw = (W - 0.16) / cols;
  b.timber.box(W, 0.6, D + 0.1, cx, 0.3, z + 0.05, WOOD, 0, 'turn');
  b.timber.box(W, 0.05, D + 0.14, cx, 0.61, z + 0.05, DARK, 0, 'turn');
  b.timber.box(W, rows * rowH + 0.06, D - 0.04, cx, from + (rows * rowH) / 2, z - 0.02, DARK, 0, 'turn');
  b.timber.box(W + 0.12, 0.08, D + 0.1, cx, from + rows * rowH + 0.08, z, WOOD, 0, 'turn');
  b.plates.add(
    W - 0.1,
    rows * rowH,
    [cx, from + (rows * rowH) / 2 + 0.02, front - 0.035],
    (c, w, h) => {
      const dw = w / cols;
      const dh = h / rows;
      c.fillStyle = '#3c2114';
      c.fillRect(0, 0, w, h);
      for (let r = 0; r < rows; r++)
        for (let i = 0; i < cols; i++) {
          if (OPEN.some((o) => o.col === i && o.row === r)) {
            // the dark place an open drawer has come out of
            c.fillStyle = '#1c0f08';
            c.fillRect(i * dw + dw * 0.03, r * dh + dh * 0.04, dw * 0.94, dh * 0.92);
          } else drawerFront(c, i * dw, r * dh, dw, dh, DRAWERS[(r * cols + i * 7 + r) % DRAWERS.length], 6 * Math.sin(i * 5.1 + r * 3.7));
        }
    },
    { px: 190 },
  );
  /** the middle of a column, and the lower edge of a row */
  const colX = (i: number): number => cx - (W - 0.1) / 2 + ((W - 0.1) / cols) * (i + 0.5);
  const rowY = (r: number): number => from + (rows - r - 1) * rowH;
  /** how far the open drawers have been pulled */
  const PULL = 0.27;
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) b.steel.box(0.075, 0.018, 0.03, colX(i), rowY(r) + 0.085, front - 0.02 + (OPEN.some((o) => o.col === i && o.row === r) ? PULL + 0.025 : 0), BRASS);
  for (const o of OPEN) {
    const x = colX(o.col);
    const y = rowY(o.row) + 0.02;
    const face = front - 0.035;
    b.timber.box(cw - 0.03, rowH - 0.02, 0.024, x, y + rowH / 2, face + PULL, WOOD, 0, 'turn');
    b.plates.add(cw - 0.03, rowH - 0.02, [x, y + rowH / 2, face + PULL + 0.0135], (c, w, h) => drawerFront(c, 0, 0, w, h, o.name, 8), { px: 260 });
    b.timber.box(cw - 0.05, 0.014, PULL, x, y + 0.035, face + PULL / 2, DARK, 0, 'turn');
    for (const s of [-1, 1]) b.timber.box(0.014, 0.2, PULL, x + s * (cw / 2 - 0.03), y + 0.13, face + PULL / 2, WOOD);
    b.plates.add(cw - 0.075, PULL - 0.015, [x, y + 0.185, face + PULL / 2], (c, w, h) => paintHerb(c, o.herb, 0, 0, w, h), { rx: -Math.PI / 2, px: 520 });
  }
  // jars on top, blue and white, and celadon
  for (let i = 0; i < 9; i++) {
    const x = cx - W / 2 + 0.4 + i * ((W - 0.8) / 8);
    const tall = i % 2 ? 0.3 : 0.38;
    const colour = i % 3 === 0 ? CELADON : 0xf0eee6;
    const y = from + rows * rowH + 0.12;
    const pts = [[0.07, 0], [0.125, 0.3], [0.135, 0.62], [0.08, 0.86], [0.085, 1]].map(([r, t]) => new THREE.Vector2(r, t * tall));
    b.paint.add(place(new THREE.LatheGeometry(pts, 12), x, y, z), colour);
    b.paint.add(place(new THREE.SphereGeometry(0.085, 10, 5, 0, 6.3, 0, 1.5), x, y + tall, z), i % 3 === 0 ? CELADON : BLUE);
    if (i % 3) b.paint.cyl(0.139, 0.139, 0.05, x, y + tall * 0.58, z, BLUE, 12);
  }
  colliders.push(boxCollider(cx, 1.2, z, W, 2.4, D + 0.1));
  colliders.push(boxCollider(colX(1), 1.0, front + PULL / 2, cw * 3, 2, PULL));

  /* ---- the acupuncture chart, on the wall between the drawers and the tuina bench ---- */
  b.plates.add(CHART.w, CHART.h, [CHART.x, CHART.y, back + 0.025], chartPaper, { px: 430 });
  for (const s of [-1, 1]) b.timber.add(place(new THREE.CylinderGeometry(0.024, 0.024, CHART.w + 0.12, 8), CHART.x, CHART.y + (s * CHART.h) / 2, back + 0.035, 0, 0, Math.PI / 2), DARK);

  /* ---- the physician's table, at the back by the west wall ---- */
  const tx = -36.1;
  const tz = 30.6;
  b.timber.add(place(roundedBox(0.75, 0.05, 1.5, 0.02, 1), tx + 0.1, 0.76, tz), WOOD, 'turn');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.timber.box(0.06, 0.74, 0.06, tx + 0.1 + sx * 0.31, 0.37, tz + sz * 0.68, DARK);
  b.timber.box(0.6, 0.12, 0.03, tx + 0.1, 0.67, tz - 0.7, DARK);
  // the cushion the wrist rests on while the pulse is taken, a brush stand and paper
  b.paint.add(place(roundedBox(0.16, 0.07, 0.26, 0.035, 2), tx + 0.24, 0.82, tz + 0.1), 0xb23b36);
  b.paint.box(0.24, 0.008, 0.34, tx + 0.02, 0.79, tz - 0.3, 0xf4efe0);
  b.timber.cyl(0.045, 0.045, 0.12, tx - 0.1, 0.785, tz + 0.5, DARK, 10);
  for (const [dx, dz] of [[0.01, 0.01], [-0.015, 0.012], [0.0, -0.02]]) b.timber.beam([tx - 0.1 + dx, 0.8, tz + 0.5 + dz], [tx - 0.1 + dx * 4, 1.06, tz + 0.5 + dz * 4], 0.012, PALE);
  for (const [sx, col] of [[-0.45, DARK], [0.75, WOOD]] as const) {
    b.timber.cyl(0.18, 0.18, 0.04, tx + sx, 0.45, tz, col, 14);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.785;
      b.timber.beam([tx + sx + Math.cos(a) * 0.13, 0.45, tz + Math.sin(a) * 0.13], [tx + sx + Math.cos(a) * 0.17, 0, tz + Math.sin(a) * 0.17], 0.035, col);
    }
  }
  colliders.push(boxCollider(tx + 0.1, 0.5, tz, 0.8, 1, 1.5));

  /* ---- a bench for those who wait, inside the front lattice ---- */
  for (const [x, zz, w, d] of [[-25.35, 32.3, 0.42, 1.5], [-25.35, 26.2, 0.42, 1.4]] as const) {
    b.timber.box(w, 0.05, d, x, 0.45, zz, WOOD, 0, 'turn');
    for (const s of [-1, 1]) b.timber.box(w - 0.06, 0.43, 0.05, x, 0.215, zz + s * (d / 2 - 0.12), DARK);
    colliders.push(boxCollider(x, 0.35, zz, w, 0.7, d));
  }

  /* ---- a tall blue and white vase beside the glass strip, with bamboo in it ---- */
  const vase = [[0.12, 0], [0.2, 0.18], [0.23, 0.42], [0.15, 0.68], [0.09, 0.8], [0.13, 0.9]].map(([r, y]) => new THREE.Vector2(r, y));
  b.paint.add(place(new THREE.LatheGeometry(vase, 16), -33.9, 0.02, 32.6), 0xf1efe8);
  for (const [y, r] of [[0.16, 0.2], [0.42, 0.234], [0.64, 0.17]]) b.paint.cyl(r, r, 0.03, -33.9, y, 32.6, BLUE, 16);
  for (let i = 0; i < 5; i++) b.timber.beam([-33.9, 0.8, 32.6], [-33.9 + Math.cos(i * 1.3) * 0.22, 1.75 + (i % 3) * 0.16, 32.6 + Math.sin(i * 1.3) * 0.16], 0.02, 0x8a9a55);
  colliders.push(boxCollider(-33.9, 0.6, 32.6, 0.4, 1.2, 0.4));

  /* ---- three scrolls on the west wall: 望闻问切, the four ways a physician examines a patient ---- */
  const wx = HALL.minX + HALL.wall / 2 + 0.03;
  const scroll = (zz: number, w: number, h: number, y: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) => {
    b.plates.add(w, h, [wx, y, zz], draw, { ry: Math.PI / 2, px: 260 });
    for (const s of [-1, 1]) b.timber.add(place(new THREE.CylinderGeometry(0.022, 0.022, w + 0.1, 8), wx + 0.01, y + (s * h) / 2, zz, Math.PI / 2), DARK);
  };
  scroll(29.2, 1.0, 1.9, 1.95, (c, w, h) => {
    c.fillStyle = '#efe6cf';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#d9c9a4';
    c.fillRect(0, 0, w, h * 0.06);
    c.fillRect(0, h * 0.94, w, h * 0.06);
    // an ink landscape: three washes of hills and a sun
    c.fillStyle = '#c0392b';
    c.beginPath();
    c.arc(w * 0.72, h * 0.2, w * 0.075, 0, 7);
    c.fill();
    [[0.42, 'rgba(60, 74, 78, 0.28)', 1.7], [0.54, 'rgba(48, 60, 64, 0.42)', 3.1], [0.68, 'rgba(34, 44, 48, 0.62)', 5.3]].forEach(([y, colour, f]) => {
      c.fillStyle = colour as string;
      c.beginPath();
      c.moveTo(0, h * 0.94);
      for (let i = 0; i <= 40; i++) c.lineTo((w * i) / 40, h * (y as number) - h * 0.09 * Math.abs(Math.sin(i * 0.11 * (f as number) * 0.5 + (f as number))) ** 1.6);
      c.lineTo(w, h * 0.94);
      c.fill();
    });
    c.fillStyle = 'rgba(239, 230, 207, 0.75)';
    c.fillRect(0, h * 0.63, w, h * 0.03);
  });
  const words = ['望', '闻', '问', '切'];
  scroll(SCROLL.z, 1.1, 1.75, 2.0, (c, w, h) => {
    c.fillStyle = '#efe6cf';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#7d2f22';
    c.fillRect(0, 0, w, h * 0.03);
    c.fillRect(0, h * 0.97, w, h * 0.03);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    words.forEach((t, i) => {
      const x = w * (i % 2 ? 0.72 : 0.28);
      const y = h * (i < 2 ? 0.27 : 0.7);
      c.fillStyle = '#241a14';
      c.font = `700 ${w * 0.36}px ${ZH}`;
      c.fillText(t, x, y);
      c.fillStyle = '#5a3a26';
      c.font = `700 ${w * 0.07}px ${BODY}`;
      c.fillText(['look', 'listen, smell', 'ask', 'feel the pulse'][i], x, y + h * 0.15);
    });
  });
}
