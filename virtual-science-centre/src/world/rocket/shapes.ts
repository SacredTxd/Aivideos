// Small geometry helpers for the Launch pad: flat panels between four points, ramps, and shells seen from inside.
import * as THREE from 'three';
import { place } from '../../core/geo';

export type P = [number, number, number];

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _n = new THREE.Vector3();

/** True if the corners a, b, c wind the wrong way to be seen from the side `toward` points to. */
function turned(a: P, b: P, c: P, toward: P): boolean {
  _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  _n.crossVectors(_a, _b);
  return _n.x * toward[0] + _n.y * toward[1] + _n.z * toward[2] < 0;
}

const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * A four-sided sheet between the corners a, b, c, d (in order round its edge), cut into nu x nv cells so its
 * vertices can carry varying colours. `toward` is any direction on the side it must be seen from.
 */
export function sheet(a: P, b: P, c: P, d: P, toward: P, nu = 1, nv = 1): THREE.BufferGeometry {
  const flip = turned(a, b, c, toward);
  const at = (u: number, v: number): P => mix(mix(a, b, u), mix(d, c, u), v);
  const pos: number[] = [];
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const p00 = at(i / nu, j / nv);
      const p10 = at((i + 1) / nu, j / nv);
      const p11 = at((i + 1) / nu, (j + 1) / nv);
      const p01 = at(i / nu, (j + 1) / nv);
      const order = flip ? [p00, p01, p11, p00, p11, p10] : [p00, p10, p11, p00, p11, p01];
      for (const p of order) pos.push(p[0], p[1], p[2]);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * A ramp: a solid wedge `width` wide that rises from the floor at (lowX, lowZ) to height h at (highX, highZ).
 * It serves as the thing drawn and as the thing walked on.
 */
export function ramp(lowX: number, lowZ: number, highX: number, highZ: number, width: number, h: number): THREE.BufferGeometry {
  const len = Math.hypot(highX - lowX, highZ - lowZ);
  const w = width / 2;
  const A: P = [0, 0, -w];
  const B: P = [0, 0, w];
  const C: P = [len, 0, -w];
  const D: P = [len, 0, w];
  const E: P = [len, h, -w];
  const F: P = [len, h, w];
  // the sloping top, the two sides and the tall end, each wound to face outwards
  const tris: P[] = [A, B, F, A, F, E, A, E, C, B, D, F, C, E, F, C, F, D];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  return place(g, lowX, 0, lowZ, 0, Math.atan2(-(highZ - lowZ), highX - lowX), 0);
}

/** Turn a shell inside out, so it is seen from within (the inside of the capsule). */
export function inward(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i += 3) {
    const bx = p.getX(i + 1);
    const by = p.getY(i + 1);
    const bz = p.getZ(i + 1);
    p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
    p.setXYZ(i + 2, bx, by, bz);
    if (uv) {
      const u = uv.getX(i + 1);
      const v = uv.getY(i + 1);
      uv.setXY(i + 1, uv.getX(i + 2), uv.getY(i + 2));
      uv.setXY(i + 2, u, v);
    }
  }
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  return g;
}
