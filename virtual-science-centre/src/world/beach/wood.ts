// The wood on the beach: its colours, and bent boughs of driftwood.
import * as THREE from 'three';
import type { Batch, Colour } from '../campus/base/kit';
import { noise } from './terrain';

export const DRIFT = 0xb9ab98;
export const WOOD = 0xb08a5e;
export const DARK_WOOD = 0x6f5338;
export const ROPE = 0xc8b48c;

/** A bent, tapered log: pieces of one curve, each a shade of its own. */
export function bough(b: Batch, points: THREE.Vector3[], r0: number, r1: number, colour: Colour, sides = 8): void {
  const curve = new THREE.CatmullRomCurve3(points);
  const n = Math.max(3, points.length * 2);
  const g = new THREE.TubeGeometry(curve, n, 1, sides, false);
  const p = g.attributes.position;
  const c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const k = Math.floor(i / (sides + 1)) / n;
    curve.getPointAt(Math.min(1, k), c);
    const r = r0 + (r1 - r0) * k;
    const lump = 0.86 + noise(i * 3.1, k * 9, 1) * 0.28;
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * r * lump, c.y + (p.getY(i) - c.y) * r * lump, c.z + (p.getZ(i) - c.z) * r * lump);
  }
  g.computeVertexNormals();
  b.add(g, colour, 'keep');
  for (const [k, r] of [[0, r0], [1, r1]] as const) {
    const at = curve.getPointAt(k);
    const t = curve.getTangentAt(k).multiplyScalar(k ? 1 : -1);
    b.add(new THREE.CircleGeometry(r * 0.96, sides).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), t)).translate(at.x, at.y, at.z), new THREE.Color(colour).multiplyScalar(1.15));
  }
}
