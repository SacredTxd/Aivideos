// Small geometry tools for the jet and the hangar: surfaces put together triangle by triangle with their own
// normals, and smooth lofts through rings of points.
import * as THREE from 'three';

export type P3 = [number, number, number];

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();

/** Collects triangles with a normal at every corner. Each triangle is wound to face the way its normals point. */
export class Surface {
  private pos: number[] = [];
  private nor: number[] = [];

  tri(a: P3, b: P3, c: P3, na: P3, nb: P3 = na, nc: P3 = na): this {
    _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    _c.crossVectors(_a, _b);
    const facing = _c.x * (na[0] + nb[0] + nc[0]) + _c.y * (na[1] + nb[1] + nc[1]) + _c.z * (na[2] + nb[2] + nc[2]);
    if (facing >= 0) {
      this.pos.push(...a, ...b, ...c);
      this.nor.push(...na, ...nb, ...nc);
    } else {
      this.pos.push(...a, ...c, ...b);
      this.nor.push(...na, ...nc, ...nb);
    }
    return this;
  }

  /** Four corners in order round the edge. */
  quad(a: P3, b: P3, c: P3, d: P3, na: P3, nb: P3 = na, nc: P3 = na, nd: P3 = na): this {
    return this.tri(a, b, c, na, nb, nc).tri(a, c, d, na, nc, nd);
  }

  get empty(): boolean {
    return this.pos.length === 0;
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    return g;
  }
}

/**
 * A smooth skin through a stack of rings (each ring a closed loop of points, all with the same count).
 * The skin faces outwards, away from the middle of each ring; `inward` turns it to face in (the inside of a duct).
 */
export function loft(rings: P3[][], o: { inward?: boolean; open?: boolean } = {}): THREE.BufferGeometry {
  const n = rings[0].length;
  const pos: number[] = [];
  for (const r of rings) for (const p of r) pos.push(p[0], p[1], p[2]);
  const index: number[] = [];
  const last = o.open ? n - 1 : n;
  for (let i = 0; i + 1 < rings.length; i++)
    for (let j = 0; j < last; j++) {
      const a = i * n + j;
      const b = i * n + ((j + 1) % n);
      const c = (i + 1) * n + ((j + 1) % n);
      const d = (i + 1) * n + j;
      index.push(a, b, c, a, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // which way does it face? compare each normal with the direction away from the middle of its ring
  const nor = g.attributes.normal;
  let out = 0;
  rings.forEach((r, i) => {
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const p of r) {
      cx += p[0] / n;
      cy += p[1] / n;
      cz += p[2] / n;
    }
    r.forEach((p, j) => {
      const k = i * n + j;
      out += nor.getX(k) * (p[0] - cx) + nor.getY(k) * (p[1] - cy) + nor.getZ(k) * (p[2] - cz);
    });
  });
  if (out < 0 !== !!o.inward) {
    for (let k = 0; k < index.length; k += 3) [index[k + 1], index[k + 2]] = [index[k + 2], index[k + 1]];
    g.setIndex(index);
    g.computeVertexNormals();
  }
  return g;
}

/** A flat cap over a ring, facing the way `facing` points. */
export function cap(ring: P3[], facing: P3): THREE.BufferGeometry {
  const s = new Surface();
  const n = ring.length;
  const mid: P3 = [0, 0, 0];
  for (const p of ring) {
    mid[0] += p[0] / n;
    mid[1] += p[1] / n;
    mid[2] += p[2] / n;
  }
  for (let j = 0; j < n; j++) s.tri(mid, ring[j], ring[(j + 1) % n], facing);
  return s.geometry();
}

/** A rounded rectangle as a closed list of 2D points, anticlockwise. */
export function roundedRect(x0: number, y0: number, x1: number, y1: number, r: number, steps = 4): [number, number][] {
  const out: [number, number][] = [];
  const corners: [number, number, number][] = [
    [x1 - r, y0 + r, -Math.PI / 2],
    [x1 - r, y1 - r, 0],
    [x0 + r, y1 - r, Math.PI / 2],
    [x0 + r, y0 + r, Math.PI],
  ];
  for (const [cx, cy, a0] of corners) for (let i = 0; i <= steps; i++) out.push([cx + Math.cos(a0 + (i / steps) * (Math.PI / 2)) * r, cy + Math.sin(a0 + (i / steps) * (Math.PI / 2)) * r]);
  return out;
}

/** Triangles of a flat outline with holes, as index triples into `points` (the outline's points, then each hole's). */
export function triangulate(outline: [number, number][], holes: [number, number][][] = []): { points: [number, number][]; faces: [number, number, number][] } {
  const v = (p: [number, number]) => new THREE.Vector2(p[0], p[1]);
  const faces = THREE.ShapeUtils.triangulateShape(outline.map(v), holes.map((h) => h.map(v))) as [number, number, number][];
  return { points: [...outline, ...holes.flat()], faces };
}
