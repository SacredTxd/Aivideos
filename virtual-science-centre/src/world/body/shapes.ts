// Shapes the Body hall is made of: tubes for vessels, a skin through rings for the organs, a flat cut face
// with hollows behind it for the heart, an arched passage for the gut, and sloping floors to walk up.
import * as THREE from 'three';

export type P2 = [number, number];
export type P3 = [number, number, number];

/** A round tube along a smooth line through some points. */
export function tube(points: P3[], radius: number, segments = 24, sides = 8, closed = false): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed, 'centripetal');
  return new THREE.TubeGeometry(curve, segments, radius, sides, closed);
}

/** A straight round bar from one point to another, open at the ends. */
export function rod(a: P3, b: P3, radius: number, sides = 6): THREE.BufferGeometry {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const g = new THREE.CylinderGeometry(radius, radius, len, sides, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

/**
 * A skin through rings of points, every ring the same length. `closed` joins the last point of each ring to
 * its first. `out` says which way the faces look: away from the line through the rings' middles, or towards it.
 * `tip` closes the last ring with a fan to its middle.
 */
export function skin(rings: THREE.Vector3[][], o: { closed?: boolean; out?: boolean; tip?: boolean } = {}): THREE.BufferGeometry {
  const closed = o.closed ?? true;
  const n = rings[0].length;
  const pos: number[] = [];
  for (const ring of rings) for (const p of ring) pos.push(p.x, p.y, p.z);
  const idx: number[] = [];
  const across = closed ? n : n - 1;
  for (let r = 0; r < rings.length - 1; r++) {
    for (let k = 0; k < across; k++) {
      const a = r * n + k;
      const b = r * n + ((k + 1) % n);
      const c = (r + 1) * n + ((k + 1) % n);
      const d = (r + 1) * n + k;
      idx.push(a, b, c, a, c, d);
    }
  }
  if (o.tip) {
    const last = rings[rings.length - 1];
    const mid = last.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / n);
    const m = pos.length / 3;
    pos.push(mid.x, mid.y, mid.z);
    const base = (rings.length - 1) * n;
    for (let k = 0; k < across; k++) idx.push(base + k, base + ((k + 1) % n), m);
  }
  // which way does the first face look, measured from the middle of the first two rings?
  const mid = new THREE.Vector3();
  for (const p of rings[0]) mid.add(p);
  for (const p of rings[1]) mid.add(p);
  mid.multiplyScalar(1 / (2 * n));
  const A = rings[0][0];
  const B = rings[0][1 % n];
  const C = rings[1][1 % n];
  const normal = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A));
  const away = new THREE.Vector3().addVectors(A, B).add(C).multiplyScalar(1 / 3).sub(mid);
  const looksOut = normal.dot(away) > 0;
  if (looksOut !== (o.out ?? true)) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const signedArea = (pts: P2[]): number => pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0) / 2;

/** A flat face in the plane z = 0, looking towards +z, with holes cut in it. Outline and holes are in x and y. */
export function face(outline: P2[], holes: P2[][] = []): THREE.BufferGeometry {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return new THREE.ShapeGeometry(shape);
}

/**
 * The inside of a hollow cut straight back from a flat face: its walls and its far end, seen from within.
 * The outline is in x and y; the mouth of the hollow is at z = 0 and its far end at z = -depth.
 */
export function hollow(outline: P2[], depth: number): { walls: THREE.BufferGeometry; end: THREE.BufferGeometry } {
  const pts = signedArea(outline) < 0 ? [...outline].reverse() : outline;
  const pos: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    // going round anticlockwise the inside is on the left, and these two triangles look that way
    pos.push(ax, ay, 0, bx, by, 0, bx, by, -depth, ax, ay, 0, bx, by, -depth, ax, ay, -depth);
  }
  const walls = new THREE.BufferGeometry();
  walls.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  walls.computeVertexNormals();
  const end = face(pts);
  end.translate(0, 0, -depth);
  return { walls, end };
}

/** A wedge to walk up: from the ground at one end to height h at the other, `width` wide. */
export function wedge(lowX: number, lowZ: number, highX: number, highZ: number, width: number, h: number): THREE.BufferGeometry {
  const len = Math.hypot(highX - lowX, highZ - lowZ);
  const w = width / 2;
  const A: P3 = [0, 0, -w];
  const B: P3 = [0, 0, w];
  const C: P3 = [len, 0, -w];
  const D: P3 = [len, 0, w];
  const E: P3 = [len, h, -w];
  const F: P3 = [len, h, w];
  // the sloping top, the two sides and the tall end, each wound to face outwards
  const tris: P3[] = [A, B, F, A, F, E, A, E, C, B, D, F, C, E, F, C, F, D];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  g.rotateY(Math.atan2(-(highZ - lowZ), highX - lowX));
  g.translate(lowX, 0, lowZ);
  return g;
}

/** An upright sheet between two points, `h` high from each: collision only, for a handrail that slopes. */
export function sheet(a: P3, b: P3, h: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, b[0], b[1] + h, b[2], ...a, b[0], b[1] + h, b[2], a[0], a[1] + h, a[2]], 3));
  return g;
}

/** One place along a passage: the middle of its floor, half its width and its height. */
export interface PassagePoint {
  x: number;
  z: number;
  /** half the width inside, in metres */
  w: number;
  /** height inside, in metres */
  h: number;
}

export interface Passage {
  /** rings of the lining, seen from within, one for each sample */
  inner: THREE.Vector3[][];
  /** rings of the outside */
  outer: THREE.Vector3[][];
  /** the middle of the floor at each sample */
  mid: THREE.Vector3[];
  /** the two foot points of the lining at each sample: left and right of the way along */
  feet: [THREE.Vector3, THREE.Vector3][];
}

/**
 * An arched passage that winds through some points on the floor. It is sampled evenly along the list;
 * `arch` is how many pieces the arch has from foot to foot, `thick` how thick the wall is.
 */
export function passage(path: PassagePoint[], samples: number, arch = 10, thick = 0.22): Passage {
  const line = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(p.x, 0, p.z)), false, 'centripetal');
  const size = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(p.w, p.h, 0)), false, 'centripetal');
  const out: Passage = { inner: [], outer: [], mid: [], feet: [] };
  const c = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const s = new THREE.Vector3();
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    line.getPoint(t, c);
    line.getTangent(t, tan);
    size.getPoint(t, s);
    // sideways, to the left of the way along
    const lx = tan.z;
    const lz = -tan.x;
    const ring = (w: number, h: number): THREE.Vector3[] => {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= arch; k++) {
        const a = (Math.PI * k) / arch;
        // fuller than a half circle, so the walls stand nearly upright at the floor
        const side = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.55 * w;
        const up = Math.sin(a) ** 0.55 * h;
        pts.push(new THREE.Vector3(c.x + lx * side, up, c.z + lz * side));
      }
      return pts;
    };
    const inner = ring(s.x, s.y);
    out.inner.push(inner);
    out.outer.push(ring(s.x + thick, s.y + thick));
    out.mid.push(c.clone());
    out.feet.push([inner[0].clone(), inner[arch].clone()]);
  }
  return out;
}
