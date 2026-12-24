// The class leaderboard screen on the centre square: a free-standing display with a ranking picture.
// The picture is generic (a podium, bars and stars). It shows no names and no real scores: those are in the
// leaderboard panel, which opens when the player uses the screen.
import { boxCollider } from '../../../core/geo';
import { LAYOUT } from '../layout';
import type { Kit } from './kit';
import { signQuad, type Patch } from './signs';

const FONT = '"Bricolage Grotesque", "Arial Black", system-ui, sans-serif';
const GOLD = '#f2b233';
const SILVER = '#cbd3dc';
const BRONZE = '#d99a5b';

/** size of the lit picture in metres; the atlas patch has the same shape */
export const BOARD_PICTURE = { w: 1.66, h: 1.0 } as const;

function star(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.45 : r;
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  c.closePath();
  c.fill();
}

function pill(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  c.beginPath();
  c.roundRect(x, y, w, h, h / 2);
  c.fill();
}

/** The ranking picture: a podium on the left, ranked bars on the right. */
export function drawBoard(c: CanvasRenderingContext2D, w: number, h: number): void {
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#16304d');
  sky.addColorStop(1, '#0d1c30');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);

  // heading: a star and the one word
  c.fillStyle = GOLD;
  star(c, w * 0.075, h * 0.13, h * 0.07);
  c.fillStyle = '#f6f1e4';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.font = `800 ${h * 0.125}px ${FONT}`;
  c.fillText('Leaderboard', w * 0.13, h * 0.135);
  c.fillStyle = 'rgba(246, 241, 228, 0.22)';
  c.fillRect(w * 0.04, h * 0.245, w * 0.92, h * 0.008);

  // podium: second, first, third
  const base = h * 0.9;
  const steps: [number, number, string, string][] = [
    [0.06, 0.3, SILVER, '2'],
    [0.185, 0.42, GOLD, '1'],
    [0.31, 0.22, BRONZE, '3'],
  ];
  c.textAlign = 'center';
  for (const [x, tall, colour, n] of steps) {
    const bw = w * 0.12;
    const bh = h * tall;
    c.fillStyle = colour;
    c.beginPath();
    c.roundRect(w * x, base - bh, bw, bh, [h * 0.02, h * 0.02, 0, 0]);
    c.fill();
    c.fillStyle = '#14213a';
    c.font = `800 ${h * 0.13}px ${FONT}`;
    c.fillText(n, w * x + bw / 2, base - bh + h * 0.1);
  }
  c.fillStyle = GOLD;
  star(c, w * 0.245, base - h * 0.42 - h * 0.075, h * 0.055);
  c.fillStyle = 'rgba(246, 241, 228, 0.3)';
  c.fillRect(w * 0.04, base, w * 0.41, h * 0.012);

  // ranked rows: a numbered disc, a bar and stars; the bars stand in for scores and mean nothing
  const lengths = [1, 0.86, 0.7, 0.52, 0.38];
  const discs = [GOLD, SILVER, BRONZE, '#3d5674', '#3d5674'];
  const x0 = w * 0.52;
  const row = h * 0.125;
  lengths.forEach((len, i) => {
    const y = h * 0.33 + i * row;
    c.fillStyle = discs[i];
    c.beginPath();
    c.arc(x0 + h * 0.04, y, h * 0.045, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = i < 3 ? '#14213a' : '#f6f1e4';
    c.font = `800 ${h * 0.062}px ${FONT}`;
    c.fillText(String(i + 1), x0 + h * 0.04, y + h * 0.004);
    c.fillStyle = 'rgba(246, 241, 228, 0.12)';
    pill(c, x0 + h * 0.12, y - h * 0.03, w * 0.3, h * 0.06);
    c.fillStyle = i === 0 ? GOLD : '#5fd3ee';
    pill(c, x0 + h * 0.12, y - h * 0.03, w * 0.3 * len, h * 0.06);
    c.fillStyle = GOLD;
    for (let s = 0; s < 3 - Math.min(i, 2); s++) star(c, w * 0.905 + s * h * 0.062, y, h * 0.026);
  });
}

/** The screen on its stand. `front` is the picture's patch in the sign atlas; both faces show it. */
export function buildBoard(k: Kit, front: Patch): void {
  const { x, z, yaw } = LAYOUT.leaderboard;
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const at = (lx: number, lz: number): [number, number] => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
  const W = BOARD_PICTURE.w + 0.14;
  const H = BOARD_PICTURE.h + 0.14;
  const Y = 1.52;
  const DARK = 0x23303c;

  k.stone.box(2.0, 0.1, 0.52, x, 0.05, z, 0x8f8b85, yaw);
  for (const s of [-1, 1]) {
    const [lx, lz] = at(s * 0.62, 0);
    k.steel.box(0.09, Y - H / 2 - 0.08, 0.09, lx, (Y - H / 2 + 0.1) / 2, lz, 0x262a30, yaw);
  }
  // the case, with an amber cap like the map totem's
  k.paint.box(W, H, 0.13, x, Y, z, DARK, yaw);
  k.paint.box(W, 0.06, 0.13, x, Y + H / 2 + 0.03, z, 0xe2a91a, yaw);
  k.paint.box(W - 0.3, 0.09, 0.1, x, Y - H / 2 - 0.045, z, DARK, yaw);
  for (const s of [-1, 1]) {
    const [qx, qz] = at(0, s * 0.067);
    signQuad(k.signs, front, BOARD_PICTURE.w, BOARD_PICTURE.h, qx, Y, qz, yaw + (s < 0 ? Math.PI : 0));
  }
  k.colliders.push(boxCollider(x, 1.1, z, 2.0, 2.2, 0.52, yaw));
}
