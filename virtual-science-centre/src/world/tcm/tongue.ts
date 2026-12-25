// The stand for tongue diagnosis (舌诊), on the porch beside the front door: a board with six drawn tongues and, next to
// it, a round mirror with a ring of lamps and a tray of white cards. It opens the page src/pages/tongue-check.ts, where the
// same drawings are learned and matched and the mirror works with the camera.
import * as THREE from 'three';
import { boxCollider, place, roundedBox } from '../../core/geo';
import { fitText } from '../../core/lettering';
import { TAU } from '../../core/math';
import { drawTongue } from '../../pages/tongue-check/draw';
import { GROUPS, HEALTHY, NAMES, type Feature, type Look } from '../../pages/tongue-check/names';
import { BODY, FONT } from '../campus/base/signs';
import type { Batches, Plates } from '../hall';
import { TONGUE_STAND } from './layout';
import { ZH } from './signs';

const LACQUER = 0x7d2f22;
const DARK = 0x3f2318;
const WOOD = 0x7a4327;
const GOLD = 0xd9ab45;
const BULB = 0xfff0cf;

/** The six on the board: the healthy one first, then one feature each. */
export const SHOWN: readonly Feature[] = ['lightred', 'pale', 'red', 'purple', 'yellow', 'cracks'];
const showing = (f: Feature): Look => ({ ...HEALTHY, [GROUPS.find((g) => (g.list as readonly string[]).includes(f))!.id]: f }) as Look;

/** The board: its name in Chinese and in English, what it is, and the six tongues with their names. */
function board(c: CanvasRenderingContext2D, w: number, h: number): void {
  c.fillStyle = '#f6efdd';
  c.fillRect(0, 0, w, h);
  const head = h * 0.25;
  c.fillStyle = '#7d2f22';
  c.fillRect(0, 0, w, head);
  c.fillStyle = '#d9ab45';
  c.fillRect(0, head, w, h * 0.006);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#ffe9b8';
  c.font = `700 ${h * 0.105}px ${ZH}`;
  c.fillText('舌诊', w / 2, h * 0.064);
  c.fillStyle = '#ffffff';
  c.font = `800 ${h * 0.064}px ${FONT}`;
  fitText(c, 'Tongue diagnosis', w / 2, h * 0.154, w * 0.94);
  c.fillStyle = '#ffe9b8';
  c.font = `600 ${h * 0.04}px ${BODY}`;
  fitText(c, 'A tradition of Chinese medicine', w / 2, h * 0.214, w * 0.94);
  const cw = w / 3;
  const ch = (h - head) / 2;
  SHOWN.forEach((f, i) => {
    const x = (i % 3) * cw;
    const y = head + Math.floor(i / 3) * ch;
    const pw = Math.round(cw * 0.86);
    const ph = Math.round(ch * 0.78);
    const one = document.createElement('canvas');
    one.width = pw;
    one.height = ph;
    drawTongue(one, showing(f), { seed: i + 1 });
    c.save();
    c.beginPath();
    c.roundRect(x + (cw - pw) / 2, y + ch * 0.05, pw, ph, pw * 0.09);
    c.clip();
    c.drawImage(one, x + (cw - pw) / 2, y + ch * 0.05);
    c.restore();
    c.fillStyle = '#241a14';
    c.font = `700 ${h * 0.042}px ${BODY}`;
    fitText(c, NAMES[f].name, x + cw / 2, y + ch * 0.91, cw * 0.92);
  });
}

/** The glass: sky in it, and the outline that the tongue goes into. */
function glass(c: CanvasRenderingContext2D, w: number, h: number): void {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#eef6f8');
  g.addColorStop(0.45, '#bcd6de');
  g.addColorStop(1, '#8fb2be');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255, 255, 255, 0.5)';
  for (const [x, wide] of [[0.2, 0.1], [0.36, 0.035]]) {
    c.beginPath();
    c.moveTo(w * (x + 0.28), 0);
    c.lineTo(w * (x + 0.28 + wide), 0);
    c.lineTo(w * (x - 0.12 + wide), h);
    c.lineTo(w * (x - 0.12), h);
    c.fill();
  }
  c.strokeStyle = 'rgba(125, 47, 34, 0.85)';
  c.lineWidth = w * 0.018;
  c.lineCap = 'round';
  c.setLineDash([w * 0.035, w * 0.04]);
  c.beginPath();
  c.moveTo(w * 0.35, h * 0.34);
  c.bezierCurveTo(w * 0.31, h * 0.62, w * 0.37, h * 0.82, w * 0.5, h * 0.82);
  c.bezierCurveTo(w * 0.63, h * 0.82, w * 0.69, h * 0.62, w * 0.65, h * 0.34);
  c.quadraticCurveTo(w * 0.5, h * 0.27, w * 0.35, h * 0.34);
  c.stroke();
}

function caption(c: CanvasRenderingContext2D, w: number, h: number): void {
  c.fillStyle = '#f6efdd';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#241a14';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `800 ${h * 0.44}px ${FONT}`;
  fitText(c, 'Mirror', w / 2, h * 0.3, w * 0.9);
  c.font = `600 ${h * 0.27}px ${BODY}`;
  fitText(c, 'See your own tongue', w / 2, h * 0.73, w * 0.92);
}

/** Its own ground runs along x, with its front to +z; it is set down at TONGUE_STAND. */
export function buildTongueStand(b: Batches, signs: Plates, colliders: THREE.BufferGeometry[]): void {
  const S = TONGUE_STAND;
  const xf = new THREE.Matrix4().makeRotationY(S.yaw).setPosition(S.x, 0, S.z);
  const { timber, paint, lamp } = b;
  const were = [timber.xf, paint.xf, lamp.xf, signs.xf] as const;
  timber.xf = paint.xf = lamp.xf = signs.xf = xf;

  /* ---- the frame: three posts on a plinth, two panels, and a beam with turned-up ends ---- */
  timber.box(S.w + 0.08, 0.09, 0.44, 0, 0.065, 0.04, DARK, 0, 'turn');
  const [left, mid, right] = [-S.w / 2 + 0.04, S.w / 2 - 0.82, S.w / 2 - 0.04];
  for (const x of [left, mid, right]) timber.box(0.08, 2.02, 0.08, x, 1.1, 0, DARK);
  const B = { x: (left + mid) / 2, w: mid - left - 0.08 };
  const M = { x: (mid + right) / 2, w: right - mid - 0.08 };
  for (const p of [B, M]) timber.box(p.w, 1.5, 0.05, p.x, 1.34, 0, LACQUER);
  timber.box(S.w + 0.16, 0.09, 0.14, 0, 2.14, 0, DARK, 0, 'turn');
  for (const s of [-1, 1]) {
    timber.add(place(new THREE.BoxGeometry(0.24, 0.075, 0.13), s * (S.w / 2 + 0.16), 2.18, 0, 0, 0, s * 0.42), DARK);
    paint.add(place(new THREE.SphereGeometry(0.045, 10, 8), s * (S.w / 2 + 0.27), 2.24, 0), GOLD);
  }

  /* ---- the board of tongues ---- */
  signs.add(B.w - 0.05, 1.45, [B.x, 1.34, 0.03], board, { px: 480 });
  for (const s of [-1, 1]) paint.box(B.w - 0.02, 0.016, 0.02, B.x, 1.34 + s * 0.735, 0.034, GOLD);

  /* ---- the mirror with its lamps, a tray with white cards, and its label ---- */
  const at = { y: 1.55, r: 0.255 };
  // a round of glass: the corners of its painted square lie under the wooden ring that carries the lamps
  const side = at.r * 2;
  signs.add(side, side, [M.x, at.y, 0.032], (c, w, h) => {
    c.fillStyle = '#7d2f22';
    c.fillRect(0, 0, w, h);
    c.beginPath();
    c.arc(w / 2, h / 2, w / 2, 0, TAU);
    c.clip();
    glass(c, w, h);
  }, { px: 520 });
  timber.add(place(new THREE.RingGeometry(at.r - 0.005, at.r + 0.115, 40), M.x, at.y, 0.034), DARK);
  paint.add(place(new THREE.TorusGeometry(at.r + 0.018, 0.026, 8, 40), M.x, at.y, 0.036), GOLD);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    lamp.add(place(new THREE.SphereGeometry(0.02, 8, 6), M.x + Math.cos(a) * (at.r + 0.075), at.y + Math.sin(a) * (at.r + 0.075), 0.04), BULB);
  }
  signs.add(M.w - 0.1, 0.19, [M.x, 1.07, 0.03], caption, { px: 520 });
  timber.box(M.w - 0.04, 0.03, 0.2, M.x, 0.86, 0.11, WOOD);
  timber.box(M.w - 0.04, 0.05, 0.02, M.x, 0.885, 0.2, WOOD);
  for (const [i, turn] of [0.05, -0.08, 0.02].entries()) paint.add(place(roundedBox(0.2, 0.006, 0.13, 0.003, 1), M.x - 0.12, 0.88 + i * 0.007, 0.11, 0, turn), 0xffffff);

  [timber.xf, paint.xf, lamp.xf, signs.xf] = were;
  colliders.push(boxCollider(S.x, 1.1, S.z, S.w + 0.1, 2.2, 0.36, S.yaw));
}
