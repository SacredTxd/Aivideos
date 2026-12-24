// A coarser copy of a dense mesh, for when it is seen from far off: the points that fall in the same small cube become
// one, and the triangles that shrink to nothing go. Points that face different ways are kept apart, so that a thin
// wall does not close up. The colours and the light on it stay (and, on a far shell, how rough and metallic it is:
// see far.ts); it has no texture coordinates, so its material must need none.
import * as THREE from 'three';

/** three numbers below this fit into one */
const MANY = 131072;

/** @param cellOf the side of the cubes in metres, everywhere or by the place: small details want smaller cubes */
export function coarse(g: THREE.BufferGeometry, cellOf: number | ((x: number, y: number, z: number) => number)): THREE.BufferGeometry {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const c = g.attributes.color;
  const pbr = g.attributes.pbr;
  const count = g.index ? g.index.count : p.count;
  /** the points of each cube: one, or two or three where the surface in it faces opposite ways */
  const cubes = new Map<number, number[]>();
  const sizes: number[] = [];
  const sums: number[][] = [];
  const cubeOf = (i: number): number => {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const cell = typeof cellOf === 'number' ? cellOf : cellOf(x, y, z);
    const normal = [n.getX(i), n.getY(i), n.getZ(i)];
    let size = sizes.indexOf(cell);
    if (size < 0) size = sizes.push(cell) - 1;
    // the cube's place as one number: room for 8000 cubes each way on the map and 1000 below the ground
    const key = (((Math.round(x / cell) + 8192) * 16384 + Math.round(z / cell) + 8192) * 8192 + Math.round(y / cell) + 1024) * 8 + size;
    let own = cubes.get(key);
    if (!own) cubes.set(key, (own = []));
    let at = own.find((k) => sums[k][3] * normal[0] + sums[k][4] * normal[1] + sums[k][5] * normal[2] > 0);
    if (at === undefined) {
      at = sums.length;
      own.push(at);
      sums.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    }
    const s = sums[at];
    s[0] += x;
    s[1] += y;
    s[2] += z;
    for (let k = 0; k < 3; k++) s[3 + k] += normal[k];
    if (c) {
      s[6] += c.getX(i);
      s[7] += c.getY(i);
      s[8] += c.getZ(i);
    }
    s[9]++;
    if (pbr) {
      s[10] += pbr.getX(i);
      s[11] += pbr.getY(i);
    }
    return at;
  };
  const corners: number[] = [];
  const seen = new Set<number>();
  for (let i = 0; i + 2 < count; i += 3) {
    const [a, b, d] = [0, 1, 2].map((k) => cubeOf(g.index ? g.index.getX(i + k) : i + k));
    if (a === b || b === d || a === d) continue;
    // the same triangle again, however it is turned, adds nothing
    const [k, l, m] = a < b && a < d ? [a, b, d] : b < d ? [b, d, a] : [d, a, b];
    if (Math.max(a, b, d) < MANY) {
      const key = (k * MANY + l) * MANY + m;
      if (seen.has(key)) continue;
      seen.add(key);
    }
    corners.push(a, b, d);
  }
  const out = new THREE.BufferGeometry();
  const set = (name: string, from: number, unit = false): void => {
    const a = new Float32Array(sums.length * 3);
    sums.forEach((s, i) => {
      const k = unit ? 1 / (Math.hypot(s[from], s[from + 1], s[from + 2]) || 1) : 1 / s[9];
      for (let j = 0; j < 3; j++) a[i * 3 + j] = s[from + j] * k;
    });
    out.setAttribute(name, new THREE.BufferAttribute(a, 3));
  };
  set('position', 0);
  set('normal', 3, true);
  if (c) set('color', 6);
  if (pbr) out.setAttribute('pbr', new THREE.BufferAttribute(new Float32Array(sums.flatMap((s) => [s[10] / s[9], s[11] / s[9]])), 2));
  out.setIndex(corners);
  return out;
}
