// The look of a prize wheel, for the station "Is the prize wheel fair?" and for the three prize stalls: a disc of equal
// sectors, some of which win. A winning sector is green and carries a gold star, so that it can be told without its colour.
import * as THREE from 'three';
import { TAU } from '../../core/math';
import type { Piece } from '../body/puppet';

const [WIN, STAR, DARK] = [0x1f9a55, 0xffd34d, 0x30333a];
const LOSE = [0xf1eee4, 0xe3b7e8];

/** Which of `n` sectors win, spread as evenly as they can be. */
export function winners(n: number, wins: number): boolean[] {
  return Array.from({ length: n }, (_, i) => Math.floor(((i + 1) * wins) / n) > Math.floor((i * wins) / n));
}

/** Sector i of n lies at the top when the wheel is turned by this angle (anticlockwise, in radians). */
export const angleOf = (i: number, n: number): number => ((i + 0.5) / n) * TAU;

/** A disc about its own middle, facing +z. Sector 0 begins at the top and the others follow clockwise. */
export function wheelPieces(r: number, n: number, wins: number): Piece[] {
  const win = winners(n, wins);
  const out: Piece[] = [[new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.05, 48).rotateX(Math.PI / 2).translate(0, 0, -0.03), DARK]];
  for (let i = 0; i < n; i++) {
    const from = Math.PI / 2 - ((i + 1) / n) * TAU;
    out.push([new THREE.CircleGeometry(r, 10, from, TAU / n), win[i] ? WIN : LOSE[i % 2]]);
    const a = angleOf(i, n);
    if (win[i]) {
      const star = new THREE.Shape();
      for (let k = 0; k < 10; k++) {
        const q = (k / 10) * TAU;
        const s = r * (k % 2 ? 0.055 : 0.13);
        if (k) star.lineTo(Math.sin(q) * s, Math.cos(q) * s);
        else star.moveTo(0, s);
      }
      out.push([new THREE.ShapeGeometry(star).rotateZ(-a).translate(Math.sin(a) * r * 0.68, Math.cos(a) * r * 0.68, 0.004), STAR]);
    }
    // a peg between two sectors, for the pointer to tick against
    const b = (i / n) * TAU;
    out.push([new THREE.CylinderGeometry(r * 0.018, r * 0.018, 0.05, 6).rotateX(Math.PI / 2).translate(Math.sin(b) * r * 0.97, Math.cos(b) * r * 0.97, 0.02), 0xfff4d8]);
  }
  out.push([new THREE.SphereGeometry(r * 0.12, 16, 10).scale(1, 1, 0.5), 0xd9412f]);
  return out;
}

/** The pointer over the wheel: its tip hangs at the origin. */
export const pointerPieces = (): Piece[] => [
  [new THREE.ConeGeometry(0.055, 0.16, 4).rotateX(Math.PI).translate(0, 0.08, 0.05), 0xd9412f],
  [new THREE.SphereGeometry(0.035, 10, 8).translate(0, 0.17, 0.05), 0xffd34d],
];

/** How a wheel turns from one angle to another in `seconds`: fast at first, then slower and slower. k runs from 0 to 1. */
export const spinning = (from: number, to: number, k: number): number => from + (to - from) * (1 - (1 - Math.min(1, k)) ** 3);
