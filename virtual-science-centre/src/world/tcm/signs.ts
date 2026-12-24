// The painted things of the Chinese medicine hall: the name board over the porch, the couplet on its columns, and
// the picture board of the eight movements beside the class leader's stage.
import { MOVEMENTS, poseIn } from '../../pose/routine';
import { handAt, headAt, type BodyPose, type V3 } from '../../pose/body';
import { BODY, FONT } from '../campus/base/signs';
import type { Plates } from '../hall';
import { BOARD, HALL } from './layout';
import { fitText } from '../../core/lettering';

/** the typeface for Chinese (a subset with only the characters the game shows: see tools/zh-font.py) */
export const ZH = '"Noto Serif SC", "Songti SC", SimSun, serif';

/** When, in each movement, its picture on the board is taken. */
const MOMENT: Record<string, number> = { sky: 3.4, bow: 4, raise: 3.4, look: 3.4, sway: 1.7, feet: 9, fist: 3.2, heels: 1 };

/** A small figure in a pose, seen from the front, drawn with thick strokes. */
export function drawFigure(c: CanvasRenderingContext2D, p: BodyPose, x: number, foot: number, k: number, ink: string, shirt: string): void {
  const at = (v: V3): [number, number] => [x + v[0] * k, foot - v[1] * k];
  const line = (pts: [number, number][], wide: number, colour: string) => {
    c.strokeStyle = colour;
    c.lineWidth = wide * k;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
    c.stroke();
  };
  const rise = p.heels * 0.075 - p.sink;
  const hip: V3 = [p.side * 0.1, 0.9 + rise, 0];
  // legs, with the knees pushed out by a sunk stance
  for (const s of [1, -1]) {
    const footAt: V3 = [(s * p.stance) / 2, 0.06 + p.heels * 0.05, 0];
    const h: V3 = [hip[0] + s * 0.075, hip[1] - 0.05, 0];
    const knee: V3 = [(footAt[0] + h[0]) / 2 + s * p.sink * 0.75, (footAt[1] + h[1]) / 2 + p.sink * 0.1, 0];
    line([at(h), at(knee), at(footAt)], 0.105, ink);
    line([at([footAt[0], 0.03, 0]), at([footAt[0] + s * 0.09, 0.03, 0])], 0.06, ink);
  }
  const up = 0.34;
  const neck: V3 = [hip[0] + Math.sin(p.side) * Math.cos(p.bend) * (up + 0.06), 0.95 + rise + Math.cos(p.bend) * Math.cos(p.side) * up, 0];
  line([at([hip[0], hip[1] - 0.02, 0]), at(neck)], 0.22, shirt);
  for (const side of [0, 1] as const) {
    const s = side === 0 ? 1 : -1;
    const hand = handAt(p, side);
    const f = p.fore[side];
    const elbow: V3 = [hand[0] - f[0] * 0.3, hand[1] - f[1] * 0.3, 0];
    const u = p.upper[side];
    const shoulder: V3 = [elbow[0] - u[0] * 0.262, elbow[1] - u[1] * 0.262, 0];
    void s;
    line([at(shoulder), at(elbow)], 0.09, shirt);
    line([at(elbow), at(hand)], 0.07, '#d9a07a');
  }
  const head = at(headAt(p));
  c.fillStyle = '#d9a07a';
  c.beginPath();
  c.arc(head[0], head[1], 0.105 * k, 0, 7);
  c.fill();
  c.fillStyle = '#2a211d';
  c.beginPath();
  c.arc(head[0] - Math.sin(p.headYaw) * 0.02 * k, head[1] - 0.02 * k, 0.108 * k, Math.PI, Math.PI * 2);
  c.fill();
  // the nose says which way the head is turned
  if (Math.abs(p.headYaw) > 0.5) {
    c.fillStyle = '#d9a07a';
    c.beginPath();
    c.arc(head[0] + Math.sign(p.headYaw) * 0.105 * k, head[1] + 0.015 * k, 0.03 * k, 0, 7);
    c.fill();
  }
}

/** the name board is the first of the signs: these are its vertices, left out while the roof is off */
export const NAME_BOARD = 6;

export function buildSigns(plates: Plates): void {
  /* ---- the name board over the way in (first: see NAME_BOARD) ---- */
  const midZ = (HALL.door.from + HALL.door.to) / 2;
  plates.add(
    2.7,
    0.68,
    [HALL.porch + 0.2, 2.68, midZ],
    (c, w, h) => {
      c.fillStyle = '#c89a3c';
      c.fillRect(0, 0, w, h);
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1f1512');
      g.addColorStop(1, '#2e1c16');
      c.fillStyle = g;
      c.fillRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
      c.fillStyle = '#f1c860';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${h * 0.56}px ${ZH}`;
      ['中', '医', '馆'].forEach((t, i) => c.fillText(t, w * (0.27 + i * 0.23), h * 0.4));
      c.font = `800 ${h * 0.165}px ${FONT}`;
      c.fillText('Chinese medicine hall', w / 2, h * 0.82);
    },
    { ry: Math.PI / 2, px: 360 },
  );

  /* ---- the couplet every old medicine shop hangs: may the world be free of illness, even if the medicines gather dust ---- */
  const couplet = ['但愿世间人无病', '何愁架上药生尘'];
  [HALL.door.from, HALL.door.to].forEach((z, i) =>
    plates.add(
      0.24,
      1.9,
      [HALL.porch + 0.15, 1.5, z],
      (c, w, h) => {
        c.fillStyle = '#c89a3c';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#241713';
        c.fillRect(w * 0.06, w * 0.06, w * 0.88, h - w * 0.12);
        c.fillStyle = '#f1c860';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = `700 ${w * 0.66}px ${ZH}`;
        [...couplet[i]].forEach((t, j) => c.fillText(t, w / 2, (h * (j + 0.56)) / 7.1));
      },
      { ry: Math.PI / 2, px: 300 },
    ),
  );

  /* ---- the eight movements, on a board beside the stage ---- */
  plates.add(
    BOARD.w,
    BOARD.h,
    [BOARD.x + Math.sin(BOARD.yaw) * 0.035, 1.55, BOARD.z + Math.cos(BOARD.yaw) * 0.035],
    (c, w, h) => {
      c.fillStyle = '#f6efdd';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#7d2f22';
      c.fillRect(0, 0, w, h * 0.15);
      c.fillStyle = '#ffffff';
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.font = `700 ${h * 0.1}px ${ZH}`;
      c.fillText('八段锦', w * 0.03, h * 0.075);
      c.font = `800 ${h * 0.062}px ${FONT}`;
      c.fillText('Baduanjin, the eight movements', w * 0.25, h * 0.079);
      const cw = w / 4;
      const ch = (h * 0.85) / 2;
      MOVEMENTS.forEach((m, i) => {
        const x = cw * (i % 4);
        const y = h * 0.15 + ch * Math.floor(i / 4);
        if ((i + Math.floor(i / 4)) % 2) {
          c.fillStyle = '#efe4c8';
          c.fillRect(x, y, cw, ch);
        }
        // the board is read like a mirror, so that everyone's left is on the left
        c.save();
        c.translate(x + cw / 2, 0);
        c.scale(-1, 1);
        drawFigure(c, poseIn(m, MOMENT[m.id]), 0, y + ch * 0.79, (ch * 0.7) / 1.95, '#26364a', '#c23a2b');
        c.restore();
        c.fillStyle = '#7d2f22';
        c.font = `800 ${h * 0.052}px ${FONT}`;
        c.textAlign = 'left';
        c.fillText(String(i + 1), x + cw * 0.06, y + ch * 0.1);
        c.fillStyle = '#241a14';
        c.textAlign = 'center';
        c.font = `700 ${h * 0.04}px ${BODY}`;
        fitText(c, m.name, x + cw / 2, y + ch * 0.92, cw * 0.94);
      });
    },
    { ry: BOARD.yaw, px: 400 },
  );
}
