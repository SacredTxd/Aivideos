// Geometry helpers shared by the world builders.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp } from './math';

/** Box with rounded edges and smooth normals: s segments per side, r = edge radius. */
export function roundedBox(w: number, h: number, d: number, r: number, s = 4): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, s, s, s);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  const q = new THREE.Vector3();
  const hx = w / 2 - r;
  const hy = h / 2 - r;
  const hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    q.set(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz));
    v.sub(q);
    if (v.lengthSq() < 1e-10) v.fromBufferAttribute(n, i);
    v.normalize();
    p.setXYZ(i, q.x + v.x * r, q.y + v.y * r, q.z + v.z * r);
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** Paint a whole geometry with one vertex colour (so many parts can share a material and a draw call). */
export function tint<T extends THREE.BufferGeometry>(g: T, colour: THREE.ColorRepresentation): T {
  const c = new THREE.Color(colour);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    a[i * 3] = c.r;
    a[i * 3 + 1] = c.g;
    a[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

/** Move, turn and scale a geometry in place. Rotation is XYZ Euler angles in radians. */
export function place<T extends THREE.BufferGeometry>(g: T, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1): T {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    Array.isArray(s) ? new THREE.Vector3(s[0], s[1], s[2]) : new THREE.Vector3(s, s, s),
  );
  g.applyMatrix4(m);
  return g;
}

/** Merge geometries that share the same attributes into one. Indexed and non-indexed inputs may be mixed. */
export function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const anyNon = list.some((g) => !g.index);
  const src = anyNon ? list.map((g) => (g.index ? g.toNonIndexed() : g)) : list;
  const out = mergeGeometries(src, false);
  if (!out) throw new Error('merge: geometries do not share the same attributes');
  return out;
}

/** A collision box in world space: centre, size and a turn about y. */
export function boxCollider(cx: number, cy: number, cz: number, w: number, h: number, d: number, ry = 0): THREE.BufferGeometry {
  return place(new THREE.BoxGeometry(w, h, d), cx, cy, cz, 0, ry, 0);
}

/** An upright collision cylinder in world space (8 sides is plenty for walking round). */
export function cylinderCollider(cx: number, cz: number, radius: number, height: number, y0 = 0): THREE.BufferGeometry {
  return place(new THREE.CylinderGeometry(radius, radius, height, 8), cx, y0 + height / 2, cz);
}

/** Strip a geometry down to positions only, ready to merge into a collision mesh. */
export function collisionOnly(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const src = g.index ? g.toNonIndexed() : g;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', src.attributes.position.clone());
  return out;
}
