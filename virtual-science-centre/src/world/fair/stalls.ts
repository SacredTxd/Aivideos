// The three prize stalls of the carnival, side by side. Each has a prize wheel, and all three say that they give the same
// chance. In the game "Which stall is rigged?" one of them does not. Built round the middle stall, the visitor on the +z side.
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import { BODY, FONT } from '../campus/base/signs';
import { Puppet, type Piece } from '../body/puppet';
import type { Batches } from '../hall';
import { FAIR } from './coaster';
import { PRIZES } from './layout';
import { grip } from './pieces';
import { pointerPieces, wheelPieces } from './prizewheel';

export const STALLS_RIG = 'rigged-stall';
/** the wheels: sectors in all, and how many of them can win in each round of the game */
export const SECTORS = 12;
export const WINNING = [6, 4, 3] as const;
export type Winning = (typeof WINNING)[number];
export const STALL_NAMES = ['Lucky Star', 'Golden Duck', 'Big Moon'] as const;
export const PRIZE_WHEEL = { r: 0.74, y: 1.82, z: 0.2 } as const;

export interface StallsRig {
  root: THREE.Object3D;
  /** what the hand presses to spin a wheel */
  grips: THREE.Object3D[];
  /** middle of stall i along x */
  x(i: number): number;
  /** wheel i with this many winning sectors, turned by an angle */
  setWheel(i: number, winning: Winning, angle: number): void;
  /** a lamp over stall i: off, green for a win, red for the stall that was named */
  setLamp(i: number, on: 'off' | 'win' | 'named' | 'cheat'): void;
}

const COLOURS = [
  [FAIR.red, FAIR.yellow],
  [FAIR.teal, FAIR.cream],
  [FAIR.purple, FAIR.yellow],
] as const;
const WIDE = 2.55;
const DEEP = 1.5;

export function buildStalls(b: Batches, colliders: THREE.BufferGeometry[]): { object: THREE.Object3D; rig: StallsRig; dispose(): void } {
  const root = new THREE.Group();
  root.name = 'fair-prize-stalls';
  root.position.set(PRIZES.x, 0, PRIZES.z);
  const xf = new THREE.Matrix4().makeTranslation(PRIZES.x, 0, PRIZES.z);
  const all = [b.paint, b.plates];
  for (const k of all) k.xf = xf;
  const x = (i: number): number => (i - 1) * PRIZES.apart;
  const P = PRIZE_WHEEL;
  for (let i = 0; i < 3; i++) {
    const [c0, c1] = COLOURS[i];
    const at = x(i);
    for (const s of [-1, 1]) for (const z of [-1, 1]) b.paint.box(0.09, 2.95, 0.09, at + (s * (WIDE - 0.1)) / 2, 1.475, (z * DEEP) / 2, FAIR.cream);
    // the counter, the back wall, and shelves of prizes left and right of the wheel
    b.paint.box(WIDE, 0.07, 0.36, at, 0.98, DEEP / 2 - 0.04, 0xb98a5a);
    for (let k = 0; k < 8; k++) b.paint.box(WIDE / 8, 0.94, 0.05, at - WIDE / 2 + (k + 0.5) * (WIDE / 8), 0.47, DEEP / 2, k % 2 ? FAIR.cream : c0);
    for (const s of [-1, 1]) b.paint.box(0.05, 0.94, DEEP, at + (s * WIDE) / 2, 0.47, 0, c0);
    b.paint.box(WIDE, 2.9, 0.05, at, 1.45, -DEEP / 2, 0x3d2446);
    for (const s of [-1, 1])
      for (const y of [1.15, 1.65, 2.15]) {
        b.paint.box(0.4, 0.03, 0.22, at + s * 1.02, y, -DEEP / 2 + 0.14, 0xb98a5a);
        // teddy bears: a body, a head and two ears
        const fur = [0xc98a4b, 0xf3d9b1, 0x8f6bb0, 0x6db1d6, 0xef9ab0, 0x9ad08a][(i * 2 + (s + 1) / 2 + Math.round(y * 2)) % 6];
        for (const [px, py, r] of [[0, 0.1, 0.09], [0, 0.24, 0.07], [-0.055, 0.3, 0.028], [0.055, 0.3, 0.028]] as const) b.paint.add(new THREE.SphereGeometry(r, 9, 7).translate(at + s * 1.02 + px, y + py, -DEEP / 2 + 0.15), fur);
      }
    // the stand of the wheel
    b.paint.box(0.12, P.y - 0.2, 0.08, at, (P.y - 0.2) / 2, P.z - 0.12, FAIR.dark);
    // the awning: stripes that slope down to the front, with a scalloped edge, and the name over it
    const n = 9;
    const w = (WIDE + 0.12) / n;
    for (let k = 0; k < n; k++) {
      const sx = at - (WIDE + 0.12) / 2 + (k + 0.5) * w;
      b.paint.add(place(new THREE.BoxGeometry(w, 0.04, DEEP + 0.5), sx, 3.0, 0.12, 0.1, 0, 0), k % 2 ? c1 : c0);
      b.paint.add(new THREE.CylinderGeometry(w / 2, w / 2, 0.02, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(sx, 2.94, DEEP / 2 + 0.36), k % 2 ? c0 : c1);
    }
    b.paint.box(2.0, 0.46, 0.06, at, 3.34, DEEP / 2 + 0.2, FAIR.deep);
    b.plates.add(1.92, 0.4, [at, 3.34, DEEP / 2 + 0.235], (c, W, H) => {
      c.fillStyle = '#5a1c66';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#ffd34d';
      c.beginPath();
      c.arc(H * 0.5, H * 0.5, H * 0.34, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#5a1c66';
      c.font = `800 ${H * 0.5}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('ABC'[i], H * 0.5, H * 0.53);
      c.fillStyle = '#ffffff';
      c.font = `800 ${H * 0.5}px ${FONT}`;
      c.fillText(STALL_NAMES[i], H + (W - H) / 2, H * 0.53, (W - H) * 0.92);
    }, { px: 230 });
    b.plates.add(1.5, 0.3, [at, 0.52, DEEP / 2 + 0.03], (c, W, H) => {
      c.fillStyle = '#f1eee4';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#14213a';
      c.font = `700 ${H * 0.44}px ${BODY}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('Same chance at every stall', W / 2, H * 0.52, W * 0.94);
    }, { px: 230 });
    colliders.push(boxCollider(PRIZES.x + at, 1.4, PRIZES.z, WIDE + 0.05, 2.8, DEEP + 0.1));
  }
  for (const k of all) k.xf = null;

  const parts: Record<string, Piece[]> = {};
  for (let i = 0; i < 3; i++) {
    for (const n of WINNING) parts[`w${i}-${n}`] = wheelPieces(P.r, SECTORS, n);
    parts[`p${i}`] = pointerPieces();
    for (const [id, colour] of [['off', 0x5b5560], ['win', 0x6bff9a], ['named', 0xffc21a], ['cheat', 0xff3b30]] as const) parts[`l${i}-${id}`] = [[new THREE.SphereGeometry(0.1, 14, 10), colour]];
  }
  const works = new Puppet('fair-prize-wheels', parts, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }));
  root.add(works.mesh);
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grips = [0, 1, 2].map((i) => {
    const g = grip(unseen, P.r * 2, P.r * 2, 0.2, x(i), P.y, P.z);
    root.add(g);
    return g;
  });
  const rig: StallsRig = {
    root,
    grips,
    x,
    setWheel(i, winning, angle) {
      for (const n of WINNING) if (n !== winning) works.hide(`w${i}-${n}`);
      works.at(`w${i}-${winning}`, x(i), P.y, P.z, 0, 0, angle);
    },
    setLamp(i, on) {
      for (const id of ['off', 'win', 'named', 'cheat'] as const) {
        if (id === on) works.at(`l${i}-${id}`, x(i), 3.68, DEEP / 2 + 0.2);
        else works.hide(`l${i}-${id}`);
      }
    },
  };
  for (let i = 0; i < 3; i++) {
    works.at(`p${i}`, x(i), P.y + P.r * 0.93, P.z + 0.01);
    rig.setWheel(i, 3, 0.2 + i);
    rig.setLamp(i, 'off');
  }
  return {
    object: root,
    rig,
    dispose() {
      works.dispose();
      for (const g of grips) g.geometry.dispose();
      unseen.dispose();
    },
  };
}
