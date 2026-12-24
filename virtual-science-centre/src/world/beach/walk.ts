// The beach walk: a broad track of trodden sand behind the launch pad's south bank, from the stargazers' camp to the beach.
import * as THREE from 'three';
import { smooth } from '../../core/math';
import type { Batch } from '../campus/base/kit';
import { groundY, noise } from './terrain';

/** where the track runs, from the sand of the beach to the camp's own paths */
export const TRACK: [number, number][] = [[-38.4, 113], [-34, 112.9], [-24, 112.6], [-10, 113.6], [6, 112.7], [22, 113.7], [33, 112.9], [41.4, 113.1]];
/** its width in metres: beginning as a tongue in the sand, broad behind the launch pad, as narrow as the camp's own path where it meets that, and running out on it */
const widthAt = (x: number): number => 0.5 + 2.4 * smooth(-38.4, -34.6, x) - 1.1 * smooth(30, 39.5, x) - 1.3 * smooth(39.6, 41.4, x);

const SAND = new THREE.Color(0xf4d6a6);
const EARTH = new THREE.Color(0x9c8260);
/** worn grass, for the fringe between the sand and the lawn */
const WORN = new THREE.Color(0x66793a);

/** How far a point is from the edge of the track (0 or less on it). */
export function offTrack(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < TRACK.length - 1; i++) {
    const [ax, az] = TRACK[i];
    const [bx, bz] = TRACK[i + 1];
    const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    best = Math.min(best, Math.hypot(x - ax - k * (bx - ax), z - az - k * (bz - az)) - widthAt(x) / 2);
  }
  return best;
}

export function buildTrack(track: Batch): void {
  const curve = new THREE.CatmullRomCurve3(TRACK.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5);
  const n = Math.round(curve.getLength() / 0.5);
  // across the track: worn grass, the edge of the sand, and the trodden middle
  const ACROSS = [-1.3, -1, -0.45, 0.45, 1, 1.3];
  const K = ACROSS.length;
  const pos: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    curve.getPointAt(i / n, p);
    curve.getTangentAt(i / n, t);
    const wide = widthAt(p.x) / 2;
    for (const s of ACROSS) {
      const w = s * wide * (Math.abs(s) < 1 ? 1 : 0.8 + noise(p.x * 0.33 + Math.sign(s) * 7, p.z * 0.33, 2) * 0.42);
      const [x, z] = [p.x - t.z * w, p.z + t.x * w];
      pos.push(x, groundY(x, z) + (Math.abs(s) <= 1 ? 0.012 : 0.003), z);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < K - 1; j++) {
      const a = i * K + j;
      idx.push(a, a + 1, a + K, a + 1, a + K + 1, a + K);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  track.add(g, 0xffffff, 'box', (v, c) => {
    // from the colour of the sand to that of the camp's paths
    c.copy(SAND).lerp(EARTH, smooth(-34, 40, v.x)).multiplyScalar(0.8 + noise(v.x * 0.6, v.z * 0.6, 2) * 0.4);
    // (the fringe lies lower than the sand)
    if (v.y < groundY(v.x, v.z) + 0.008) c.lerp(WORN, smooth(-36, -33.4, v.x) - smooth(37, 40, v.x));
  });
}
