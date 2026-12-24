// The beach walk: a broad track of trodden sand behind the launch pad's south bank, from the stargazers' camp to the beach.
import * as THREE from 'three';
import { smooth } from '../../core/math';
import type { Batches } from '../hall';
import { groundY, noise } from './terrain';

/** where the track runs, from the sand of the beach to the camp's own paths */
export const TRACK: [number, number][] = [[-35.6, 113], [-24, 112.6], [-10, 113.6], [6, 112.7], [22, 113.7], [34, 112.9], [42, 113.2], [49, 113], [54, 110.4], [56, 106.4]];
export const TRACK_WIDTH = 2.9;

const SAND = new THREE.Color(0xf4d6a6);
const EARTH = new THREE.Color(0x9c8260);

/** How far a point is from the edge of the track (0 or less on it). */
export function offTrack(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < TRACK.length - 1; i++) {
    const [ax, az] = TRACK[i];
    const [bx, bz] = TRACK[i + 1];
    const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    best = Math.min(best, Math.hypot(x - ax - k * (bx - ax), z - az - k * (bz - az)) - (x > 42 ? 0.9 : TRACK_WIDTH / 2));
  }
  return best;
}

export function buildTrack(b: Batches): void {
  const curve = new THREE.CatmullRomCurve3(TRACK.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5);
  const n = Math.round(curve.getLength() / 0.42);
  const pos: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    curve.getPointAt(i / n, p);
    curve.getTangentAt(i / n, t);
    const wide = p.x > 42 ? 0.9 + 0.55 * smooth(50, 42, p.x) : TRACK_WIDTH / 2;
    for (const s of [-1, -0.4, 0.4, 1]) {
      const w = s * wide * (Math.abs(s) < 1 ? 1 : 0.8 + noise(p.x * 0.7 + s * 7, p.z * 0.7, 3) * 0.42);
      const [x, z] = [p.x - t.z * w, p.z + t.x * w];
      pos.push(x, groundY(x, z) + (Math.abs(s) < 1 ? 0.012 : 0.004), z);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 3; j++) {
      const a = i * 4 + j;
      idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  b.stone.add(g, 0xffffff, 'box', (v, c) => {
    // from the colour of the sand to that of the camp's paths
    c.copy(SAND).lerp(EARTH, smooth(-34, 40, v.x)).multiplyScalar(0.8 + noise(v.x * 0.6, v.z * 0.6, 2) * 0.4);
  });
}
