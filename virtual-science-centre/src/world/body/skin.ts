// The giant from outside: a child who lies on their front reading, chin on the ground, with their arms stretched out
// beside the head and their feet in the air. They wear a plain swimsuit with short sleeves and legs, in the hall's
// colour. Everything above CUT (the back, the crown of the head, the face, the legs) is the lid that comes off while
// the student is inside; it is the last part of the mesh, as Lid wants it.
import * as THREE from 'three';
import { boxCollider, cylinderCollider } from '../../core/geo';
import { egg, hem, limb, Mesher, rgb, sliced, type P3 } from './mesher';
import { FILL, WALL_HIGH } from './carve';
import { east, north } from './layout';
import { HEAD, headAt, nearest, TALL, TRUNK, trunk, trunkAt, WIDE } from './rooms';
import { FLANK_DOOR, MOUTH, WAY_OUT } from './ways';

/** the skin is cut open at this height */
export const CUT = 1.75;
export const SKIN = 0xd49a72;
export const SUIT = 0xb02e55;
const TRIM = 0xf3d3dc;
const HAIR = 0x2e2320;
const LIP = 0xbe5f60;
const FLESH = 0xe9a898;

/** half the width of the open mouth at height y */
export function gape(y: number): number {
  const M = MOUTH;
  if (y <= M.corner) return M.half + (M.wide - M.half) * Math.sin((Math.max(0, y) / M.corner) * (Math.PI / 2)) ** 0.9;
  const t = (y - M.corner) / (M.high - M.corner);
  return t >= 1 ? 0 : M.wide * (1 - t ** 1.7) ** (1 / 2.1);
}

/** v of the front of the face at a place on it (b, y) */
export const face = (b: number, y: number): number => {
  const k = headAt(y);
  return HEAD.v - HEAD.rv * k * Math.sqrt(Math.max(0, 1 - (b / (HEAD.rb * Math.max(0.01, k))) ** 2)) - swell(b, y);
};
/** the cheeks and the brow swell, the eyes lie deeper */
function swell(b: number, y: number): number {
  const g = (x: number, s: number): number => Math.exp(-((x / s) ** 2));
  const ab = Math.abs(b);
  return 0.62 * g(ab - 3.6, 1.15) * g(y - 3.9, 1.15) - 0.35 * g(ab - 2.35, 1.1) * g(y - 6.5, 1.0) + 0.25 * g(ab - 2.3, 1.7) * g(y - 8.1, 0.7) - 0.18 * g(b, 1.6) * g(y - 1.0, 0.8);
}

export interface Skin {
  mesh: Mesher;
  /** the first point of the lid */
  lidFrom: number;
  /** …and the first of the small things on the lid, which cast no shadow */
  fineFrom: number;
  /** the middle of each eye */
  eyes: P3[];
  colliders: THREE.BufferGeometry[];
}

/** A grid of points as one smooth surface, handed out piece by piece, so that parts of it can be left out or sorted. */
function surface(rows: P3[][], closed: boolean, inside: P3, each: (row: number, col: number, middle: P3) => { into: Mesher; colour: (p: P3, m: P3) => P3 } | null): void {
  const n = rows[0].length;
  const pos: number[] = rows.flat(2);
  const across = closed ? n : n - 1;
  const build = (turned: boolean): THREE.BufferGeometry => {
    const idx: number[] = [];
    for (let r = 0; r < rows.length - 1; r++)
      for (let k = 0; k < across; k++) {
        const [a, b] = [r * n + k, r * n + ((k + 1) % n)];
        if (turned) idx.push(a, b + n, b, a, a + n, b + n);
        else idx.push(a, b, b + n, a, b + n, a + n);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  let turned = false;
  let g = build(false);
  let sum = 0;
  for (let i = 0; i < pos.length / 3; i++) {
    const N = g.attributes.normal;
    sum += Math.sign(N.getX(i) * (pos[i * 3] - inside[0]) + N.getY(i) * (pos[i * 3 + 1] - inside[1]) + N.getZ(i) * (pos[i * 3 + 2] - inside[2]));
  }
  if (sum < 0) {
    turned = true;
    g = build(true);
  }
  const N = g.attributes.normal;
  const nor = (i: number): P3 => [N.getX(i), N.getY(i), N.getZ(i)];
  const at = (i: number): P3 => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  for (let r = 0; r < rows.length - 1; r++)
    for (let k = 0; k < across; k++) {
      let ids = [r * n + k, r * n + ((k + 1) % n), (r + 1) * n + ((k + 1) % n), (r + 1) * n + k];
      if (turned) ids = [ids[0], ids[3], ids[2], ids[1]];
      const p = ids.map(at) as [P3, P3, P3, P3];
      const m: P3 = [0, 1, 2].map((i) => (p[0][i] + p[1][i] + p[2][i] + p[3][i]) / 4) as P3;
      const out = each(r, k, m);
      if (!out) continue;
      out.into.quad(p, ids.map(nor) as [P3, P3, P3, P3], p.map((q) => out.colour(q, m)) as [P3, P3, P3, P3]);
    }
}

export function buildSkin(): Skin {
  const low = new Mesher();
  const lid = new Mesher();
  /** the last part of the lid: small things that need no shadow */
  const fine = new Mesher();
  const colliders: THREE.BufferGeometry[] = [];
  const eyes: P3[] = [];
  const world = (b: number, y: number, v: number): P3 => [east(b), y, north(v)];
  const skin = rgb(SKIN);
  const suit = rgb(SUIT);
  const trim = rgb(TRIM);
  const flesh = rgb(FLESH);
  /** softly darker near the ground */
  const shade = (c: P3, y: number): P3 => {
    const k = 0.76 + 0.24 * Math.min(1, y / 2.2);
    return [c[0] * k, c[1] * k, c[2] * k];
  };

  /* ---- the trunk ---- */
  /** the round neckline of the swimsuit: v at b */
  const neckline = (b: number): number => 58.9 + 1.5 * (1 - Math.min(1, Math.abs(b) / 5.2) ** 2.4) - Math.max(0, Math.abs(b) - 5.2) * 0.42;
  const suitAt = (p: P3): P3 => shade(suit, p[1]);
  const neckAt = (p: P3): P3 => shade(skin, p[1]);
  const LOW = [0, 0.45, 0.9, 1.35, CUT];
  const ARCH = 26;
  /** a point of the back, a being the angle over the arch from east to west */
  const back = (v: number, a: number): P3 => {
    const t = trunk(v);
    const c = Math.cos(a);
    const b = Math.sign(c) * t.half * Math.abs(c) ** (2 / WIDE);
    // the furrow of the spine and the shoulder blades, both shallow
    const furrow = 0.3 * Math.exp(-((b / 1.4) ** 2)) * Math.min(1, Math.max(0, (v - 58) / 4)) * (1 + 0.5 * Math.min(1, Math.max(0, (v - 90) / 4)));
    const blades = 0.38 * Math.exp(-(((Math.abs(b) - 5.4) / 2.4) ** 2) - ((v - 65.5) / 3.8) ** 2);
    return world(b, t.height * Math.sin(a) ** (2 / TALL) - furrow + blades, v);
  };
  const cutAt = (v: number): number => Math.asin((CUT / trunk(v).height) ** (TALL / 2));
  /** the rows run round the body; those near the neck follow the neckline, which is row NECK */
  const NECK = 9;
  const WARP = 18;
  const flat: number[] = [];
  // (closer together at the round door, so that its edge hides under the door's frame)
  for (let v = 64; v < TRUNK.to - 0.05; v += v > 94 ? 0.55 : Math.abs(v - FLANK_DOOR.v) < FLANK_DOOR.r + 0.6 ? 0.7 : 1.6) flat.push(v);
  flat.push(TRUNK.to);
  /** v of a row where the line across the body is at `spot(v)` */
  const settle = (r: number, spot: (v: number) => number): number => {
    let v = 59;
    for (let k = 0; k < 8; k++) {
      const n = neckline(spot(v));
      v = r <= NECK ? TRUNK.from + ((n - TRUNK.from) * r) / NECK : n + ((64 - n) * (r - NECK)) / (WARP - NECK);
    }
    return v;
  };
  const rows: P3[][] = [];
  for (let r = 0; r < WARP + flat.length; r++) {
    const row = (spot: (v: number) => P3): P3 => (r < WARP ? spot(settle(r, (v) => spot(v)[0] - east(0))) : spot(flat[r - WARP]));
    const ring: P3[] = LOW.map((y) => row((v) => world(trunkAt(v, y), y, v)));
    for (let k = 1; k < ARCH; k++)
      ring.push(
        row((v) => {
          const a0 = cutAt(v);
          return back(v, a0 + ((Math.PI - 2 * a0) * k) / ARCH);
        }),
      );
    for (const y of [...LOW].reverse()) ring.push(row((v) => world(-trunkAt(v, y), y, v)));
    rows.push(ring);
  }
  const lowCols = LOW.length - 1;
  const cols = rows[0].length - 1;
  surface(rows, false, world(0, 2, 78), (r, k, m) => {
    const [b, v] = [m[0] - east(0), -m[2]];
    if (b > 0 && Math.hypot(v - FLANK_DOOR.v, m[1] - FLANK_DOOR.y) < FLANK_DOOR.r + 0.5) return null;
    return { into: k < lowCols || k >= cols - lowCols ? low : lid, colour: r < NECK ? neckAt : suitAt };
  });
  // the far end: a gently rounded cap with the round way out in it
  const cap = trunk(TRUNK.to);
  const capRows: P3[][] = [0, 0.35, 0.7, 1.05, 1.4, CUT, 2.15, 2.5, 2.8, cap.height * 0.985].map((y) => {
    const half = trunkAt(TRUNK.to, y);
    return Array.from({ length: 41 }, (_, k) => world(-half + (2 * half * k) / 40, y, TRUNK.to + 0.4 * (1 - ((k - 20) / 20) ** 4) * (1 - (y / cap.height) ** 4)));
  });
  surface(capRows, false, world(0, 1.5, 90), (r, _k, m) => {
    if (Math.hypot(m[0] - east(0), m[1] - WAY_OUT.y) < WAY_OUT.r + 0.3) return null;
    return { into: r < 5 ? low : lid, colour: suitAt };
  });
  // the trim along the neckline and one stripe down each side
  fine.add(limb(rows[NECK].slice(lowCols, cols - lowCols + 1).map((p) => [...p, 0.12]), 44, 5), trim);
  for (const s of [-1, 1]) {
    const stripe: [number, number, number, number][] = [];
    for (let i = 0; i <= 30; i++) {
      const p = back(61 + (i / 30) * 36.5, s > 0 ? 0.42 : Math.PI - 0.42);
      stripe.push([p[0], p[1] - 0.03, p[2], 0.11]);
    }
    fine.add(limb(stripe, 32, 5), trim);
  }

  // the cut edge of the skin, all the way round
  const rim = (pts: { b: number; v: number; nb: number; nv: number }[], skip: (b: number, v: number) => boolean) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [p, q] = [pts[i], pts[i + 1]];
      if (skip((p.b + q.b) / 2, (p.v + q.v) / 2)) continue;
      const at = (o: typeof p, s: number, y: number): P3 => world(o.b + o.nb * s, y, o.v + o.nv * s);
      const up: P3 = [0, 1, 0];
      const line: [number, number, P3][] = [[0.12, CUT - 0.01, flesh], [0.6, CUT - 0.06, flesh], [0.95, FILL - 0.05, flesh]];
      for (let k = 0; k < line.length - 1; k++) {
        const [a, c] = [line[k], line[k + 1]];
        low.quad([at(p, a[0], a[1]), at(q, a[0], a[1]), at(q, c[0], c[1]), at(p, c[0], c[1])], [up, up, up, up], [a[2], a[2], c[2], c[2]]);
      }
    }
  };
  for (const side of [1, -1]) {
    const line = rows.map((ring) => {
      const p = ring[side > 0 ? lowCols : cols - lowCols];
      const v = -p[2];
      return { b: p[0] - east(0), v, nb: -side, nv: v < 59 ? 0.6 : v > 98 ? -0.6 : 0 };
    });
    rim(side > 0 ? line : line.reverse(), (b, v) => (b > 0 && Math.abs(v - FLANK_DOOR.v) < FLANK_DOOR.r + 0.4) || (v < 57 && Math.abs(b) < 5.4));
  }

  /* ---- the two round doors: a clean round edge in the skin, and a frame ---- */
  // the skin above ends in steps round a door, so a collar of skin lies over them
  const collar = (r: number, wide: number, at: (side: number, up: number) => P3, middle: P3): void => {
    const rings = [0, 0.5, 1].map((t) => Array.from({ length: 37 }, (_, k) => {
      const a = (k / 36) * Math.PI * 2;
      return at((r + wide * t) * Math.cos(a), (r + wide * t) * Math.sin(a));
    }));
    surface(rings, false, middle, (_r, _k, m) => (m[1] < 0.01 ? null : { into: m[1] < CUT ? low : lid, colour: suitAt }));
  };
  const above = (y: number): number => Math.max(0, y);
  collar(FLANK_DOOR.r + 0.1, 0.9, (side, up) => {
    const [y, v] = [above(FLANK_DOOR.y + up), FLANK_DOOR.v + side];
    return world(trunkAt(v, y) + 0.03, y, v);
  }, world(0, 1.2, FLANK_DOOR.v));
  collar(WAY_OUT.r + 0.12, 0.43, (side, up) => {
    const y = Math.min(above(WAY_OUT.y + up), cap.height * 0.98);
    const half = Math.max(2.4, trunkAt(TRUNK.to, y));
    return world(side, y, TRUNK.to + 0.4 * (1 - (side / half) ** 4) * (1 - (y / cap.height) ** 4) + 0.03);
  }, world(0, 1.2, 90));
  const ring = (r: number, thick: number): THREE.BufferGeometry => new THREE.TorusGeometry(r, thick, 7, 36);
  low.add(ring(FLANK_DOOR.r + 0.16, 0.24).rotateY(Math.PI / 2).translate(east(trunkAt(FLANK_DOOR.v, 1.2) + 0.02), FLANK_DOOR.y, north(FLANK_DOOR.v)), trim);
  low.add(ring(WAY_OUT.r + 0.14, 0.2).translate(east(0), WAY_OUT.y, north(WAY_OUT.v)), trim);

  /* ---- the head ---- */
  // the face is finer than the back of the head
  const [FRONT, BACK] = [44, 20];
  const COLS = FRONT + BACK;
  const levels = [0, 0.45, 0.9, 1.35, CUT];
  const TOPS = 23;
  for (let i = 1; i <= TOPS; i++) levels.push(CUT + (HEAD.y + HEAD.up - 0.02 - CUT) * Math.sin((i / TOPS) * (Math.PI / 2)) ** 1.15);
  const headRows = levels.map((y) => {
    const k = headAt(y);
    return Array.from({ length: COLS }, (_, i) => {
      const a = Math.PI * (i < FRONT ? 1 + i / FRONT : (i - FRONT) / BACK);
      const [b, dv] = [HEAD.rb * k * Math.cos(a), HEAD.rv * k * Math.sin(a)];
      return world(b, y, HEAD.v + dv - (dv < 0 ? swell(b, y) * Math.min(1, -dv / 1.5) : 0));
    });
  });
  const blush = rgb(0xd9695f);
  const skinAt = (p: P3): P3 => {
    const [b, y, v] = [p[0] - east(0), p[1], -p[2]];
    const c = shade(skin, y);
    if (v > HEAD.v) return c;
    const t = 0.45 * Math.exp(-(((Math.abs(b) - 3.95) / 0.95) ** 2) - ((y - 4.15) / 0.75) ** 2);
    return [c[0] + (blush[0] - c[0]) * t, c[1] + (blush[1] - c[1]) * t, c[2] + (blush[2] - c[2]) * t];
  };
  surface(headRows, true, world(0, 4, HEAD.v), (r, _k, m) => {
    const [b, y, v] = [m[0] - east(0), m[1], -m[2]];
    if (v < HEAD.v && Math.abs(b) < gape(y)) return null;
    // (inside the neck nothing shows)
    if (v > 55.3 && y < 4.2) return null;
    return { into: r < 4 ? low : lid, colour: skinAt };
  });
  const cutK = headAt(CUT);
  const round = Array.from({ length: 121 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 120) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return { b: HEAD.rb * cutK * c, v: HEAD.v + HEAD.rv * cutK * s, nb: -c, nv: -s };
  });
  rim(round, (b, v) => v > 55.2 || (v < HEAD.v && Math.abs(b) < 3.2));

  /* the lips, along the edge of the opening */
  const edge: [number, number][] = [];
  for (let i = 0; i <= 5; i++) edge.push([gape((MOUTH.corner * i) / 5), (MOUTH.corner * i) / 5]);
  for (let i = 1; i <= 9; i++) {
    const a = (i / 9) * (Math.PI / 2);
    const y = MOUTH.corner + (MOUTH.high - MOUTH.corner) * Math.sin(a) ** 0.9;
    edge.push([i === 9 ? 0 : gape(y), y - (i > 7 ? 0.04 * (i - 7) : 0)]);
  }
  const lipLine = [...edge.map(([b, y]) => [b, y]), ...edge.slice(0, -1).reverse().map(([b, y]) => [-b, y])];
  const lip = limb(
    lipLine.map(([b, y]) => [east(b), y, north(face(b, Math.max(0.05, y)) - 0.03), y < MOUTH.corner ? 0.25 : 0.25 + 0.1 * ((y - MOUTH.corner) / (MOUTH.high - MOUTH.corner))] as [number, number, number, number]),
    64,
    8,
  );
  const lips = sliced(lip, 1, CUT);
  low.add(lips.below, LIP);
  for (const side of [-1, 1]) low.add(egg(east(side * gape(CUT)), CUT - 0.01, north(face(gape(CUT), CUT) - 0.03), 0.25, 0.03, 0.25, { across: 12, up: 6 }), FLESH);
  lips.face.dispose();
  fine.add(lips.above, LIP);
  // the inside of the mouth as seen from outside: a dark red dome with the throat at the back, and the upper teeth
  const dome = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(-1, 1, 1);
  const inwards = dome.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < inwards.count; i++) inwards.setXYZ(i, -inwards.getX(i), -inwards.getY(i), -inwards.getZ(i));
  fine.add(dome.applyMatrix4(new THREE.Matrix4().makeScale(3.9, 3.35, 5.4)).translate(east(0), 0.75, north(50.6)), 0x8c2f3b, (_x, y, z, c) => {
    // darker towards the throat
    const k = 0.03 + 0.97 * Math.min(1, Math.max(0, (z + 54.2) / 7.4)) ** 1.6 * (0.7 + 0.3 * Math.min(1, (4.2 - y) / 2));
    return [c[0] * k, c[1] * k, c[2] * k];
  });
  fine.add(limb([[east(0), 3.6, north(52.2), 0.42], [east(0), 2.7, north(52.1), 0.3], [east(0), 2.25, north(52.1), 0.27]], 8, 10), 0xa8434e);
  for (let i = -4; i <= 4; i++) {
    const b = i * 0.64;
    const w = Math.abs(i) < 2 ? 0.32 : 0.29;
    fine.add(egg(east(b), 2.86 - 0.012 * b * b, north(face(b, 3) + 0.4), w, 0.46, 0.22, { across: 8, up: 6 }), 0xfaf5ea);
  }

  /* the tongue is the carpet in: broad and soft, with its tip over the edge of the lips */
  const TIP = 45.0;
  const ROOT = 52.0;
  const tongueRows: P3[][] = Array.from({ length: 19 }, (_, r) => {
    const t = r / 18;
    const v = TIP + (ROOT - TIP) * t;
    const end = Math.min(1, (1 - t) / 0.16);
    const half = (1.62 + 0.18 * t) * Math.sqrt(1 - (1 - Math.min(1, t / 0.24)) ** 2) * Math.sqrt(1 - (1 - end) ** 2) + 0.01;
    return Array.from({ length: 13 }, (_2, k) => {
      const x = (k - 6) / 6;
      const y = 0.035 + 0.085 * (1 - x ** 6) * Math.min(1, t * 9) * end - 0.045 * Math.exp(-((x / 0.09) ** 2));
      return world(half * x, y, v);
    });
  });
  const pink = rgb(0xe0697b);
  surface(tongueRows, false, world(0, -8, 48), () => ({ into: low, colour: (q) => {
    const k = 0.84 + 0.05 * Math.sin(q[0] * 9) * Math.sin(q[2] * 8) - (Math.abs(q[0] - east(0)) < 0.12 ? 0.12 : 0);
    return [pink[0] * k, pink[1] * k, pink[2] * k];
  } }));

  /* what is seen through the round doors while the lid is on: a dark red inside. It comes off with the lid */
  const inside = (_x: number, y: number, _z: number, c: P3): P3 => {
    const k = 0.35 + 0.35 * Math.min(1, Math.max(0, y) / 2);
    return [c[0] * k, c[1] * k, c[2] * k];
  };
  /** half a ball to look into, behind a door */
  const hollow = (rx: number, rz: number): THREE.BufferGeometry => {
    const g = new THREE.SphereGeometry(1, 20, 12).scale(-rx, Math.min(rx, rz) + 0.03, rz);
    const n = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    return g;
  };
  fine.add(sliced(hollow(2.4, FLANK_DOOR.r + 0.08).translate(east(trunkAt(FLANK_DOOR.v, 1.2)), FLANK_DOOR.y, north(FLANK_DOOR.v)), 0, east(trunkAt(FLANK_DOOR.v, 1.2) - 0.1)).below, 0xa82e30, inside);
  fine.add(sliced(hollow(WAY_OUT.r + 0.08, 2.2).translate(east(0), WAY_OUT.y, north(WAY_OUT.v)), 2, north(WAY_OUT.v)).above, 0x8f5444, inside);
  // and a floor under all the organs
  const under = rgb(0x8f4a44);
  for (let r = 0; r < rows.length - 1; r++) low.quad([[...rows[r][0]], [...rows[r + 1][0]], [...rows[r + 1][cols]], [...rows[r][cols]]].map((q) => [q[0], 0.012, q[2]] as P3) as [P3, P3, P3, P3], [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], [under, under, under, under]);
  const base = headAt(0.1) - 0.02;
  low.add(new THREE.CircleGeometry(1, 60).rotateX(-Math.PI / 2).scale(HEAD.rb * base, 1, HEAD.rv * base).translate(east(0), 0.01, north(HEAD.v)), under);

  /* nose, ears */
  const at = (b: number, y: number, out: number): P3 => world(b, y, face(b, y) - out);
  const lift = (geo: THREE.BufferGeometry) => lid.add(geo, skin, (_x, y, _z, c) => shade(c, y));
  lift(egg(...at(0, 5.0, 0.22), 0.72, 0.58, 0.72, { across: 16, up: 10 }));
  lift(egg(...at(0, 5.75, -0.2), 0.4, 1.05, 0.55, { turn: [-0.16, 0, 0], across: 14, up: 10 }));
  for (const s of [-1, 1]) {
    lift(egg(...at(s * 0.58, 4.88, 0.04), 0.38, 0.35, 0.46, { across: 12, up: 8 }));
    fine.add(egg(...at(s * 0.3, 4.55, 0.42), 0.13, 0.08, 0.17, { across: 8, up: 6 }), 0x8a5a43);
    const [ex, ez] = [east(s * 5.95), north(52.1)];
    lift(egg(ex, 5.8, ez, 0.42, 1.3, 0.85, { turn: [0, s * 0.3, s * 0.1], across: 14, up: 10 }));
    fine.add(egg(ex + s * 0.24, 5.85, ez + 0.05, 0.28, 0.92, 0.52, { turn: [0, s * 0.3, s * 0.1], across: 12, up: 8 }), 0xb87a5d);
    lift(egg(ex + s * 0.05, 4.65, ez + 0.1, 0.36, 0.42, 0.42, { across: 10, up: 7 }));
  }

  /* eyes: open wide, looking down at whoever comes in, with an upper lid, lashes and a brow */
  for (const s of [-1, 1]) {
    const b = s * 2.3;
    const yaw = s * 0.34;
    const c = at(b, 6.45, -0.45);
    eyes.push(c);
    /** a place by the eye: x to the viewer's right, up, and out of the face */
    const by = (x: number, up: number, out: number): P3 => [c[0] + Math.cos(yaw) * x + Math.sin(yaw) * out, c[1] + up, c[2] - Math.sin(yaw) * x + Math.cos(yaw) * out];
    const ball = (x: number, up: number, out: number, rx: number, ry: number, rz: number, colour: number) => fine.add(egg(...by(x, up, out), rx, ry, rz, { turn: [0, yaw, 0], across: rx > 0.5 ? 18 : 10, up: rx > 0.5 ? 10 : 6 }), colour);
    ball(0, 0, 0, 0.98, 1.1, 0.72, 0xfaf7f1);
    const look = -s * 0.12;
    ball(look, -0.2, 0.36, 0.6, 0.68, 0.39, 0x6b4024);
    ball(look, -0.2, 0.52, 0.36, 0.42, 0.26, 0x140f0d);
    ball(look + 0.2, 0.1, 0.74, 0.14, 0.16, 0.06, 0xffffff);
    ball(look - 0.16, -0.38, 0.75, 0.07, 0.08, 0.04, 0xffffff);
    // the upper lid: the top of a slightly larger ball
    const cover = new THREE.SphereGeometry(1, 20, 6, 0, Math.PI * 2, 0, 0.98);
    fine.add(cover.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...by(0, 0.02, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, yaw, 0, 'YXZ')), new THREE.Vector3(1.09, 1.18, 0.86))), skin);
    // lashes along its edge
    const lash: [number, number, number, number][] = [];
    for (let i = 0; i <= 10; i++) {
      const x = -1 + (2 * i) / 10;
      const h = Math.sqrt(Math.max(0, 1 - x * x));
      lash.push([...by(x * 0.98, 0.52 + 0.2 * h - (Math.abs(x) > 0.75 ? 0.25 * (Math.abs(x) - 0.75) * 4 : 0), 0.08 + 0.66 * h), 0.04 + 0.05 * h]);
    }
    fine.add(limb(lash, 16, 5), HAIR);
    const brow: [number, number, number, number][] = [];
    for (let i = 0; i <= 6; i++) {
      const x = s * (-0.9 + (i / 6) * 2.0);
      brow.push([...at(b + x, 8.12 + 0.34 * Math.sin((Math.PI * (i + 0.7)) / 7), 0.08), 0.09 + 0.09 * Math.sin((Math.PI * (i + 0.5)) / 7)]);
    }
    fine.add(limb(brow, 12, 6), HAIR);
  }

  /* hair: a cap over the crown and the back of the head, with a fringe and sides of thick locks */
  const line = (a: number): number => {
    // height of the hair's edge going round the head: high over the brow, down behind the ears, low at the nape
    const s = Math.sin(a);
    if (s < -0.3) return 9.35 - 0.7 * Math.min(1, Math.abs(Math.cos(a)) * 1.1);
    if (s < 0.25) return 8.65 - ((s + 0.3) / 0.55) * 3.7;
    return 4.95 - Math.min(1, (s - 0.25) / 0.6) * 0.8;
  };
  const top = HEAD.y + HEAD.up;
  const hairRows = Array.from({ length: 18 }, (_, r) =>
    Array.from({ length: 54 }, (_2, i) => {
      const a = (i / 54) * Math.PI * 2;
      const t = r / 17;
      const y0 = line(a);
      const y = y0 + (top - y0) * Math.sin((t * Math.PI) / 2);
      const k = headAt(Math.min(top - 0.001, y));
      const thick = (0.14 + 0.5 * Math.sin(Math.min(1, t * 2.2) * (Math.PI / 2)) + 0.05 * Math.sin(a * 18 + t * 3)) * (1 - t ** 6);
      const shut = 1 - t ** 14;
      return world((HEAD.rb * k + thick) * Math.cos(a) * shut, y + 0.5 * t, HEAD.v + (HEAD.rv * k + thick) * Math.sin(a) * shut);
    }),
  );
  const strands = (p: P3): P3 => rgb(HAIR, 0.95 + 0.55 * Math.max(0, Math.sin(Math.atan2(-p[2] - HEAD.v, p[0] - east(0)) * 18)));
  surface(hairRows, true, world(0, 5, HEAD.v), () => ({ into: lid, colour: strands }));
  const lock = (a0: number, a1: number, y1: number, r: number) => {
    const p = (a: number, y: number, out: number): P3 => {
      const k = headAt(Math.min(top - 0.01, y));
      const b = (HEAD.rb * k + out) * Math.cos(a);
      return world(b, y, HEAD.v + (HEAD.rv * k + out) * Math.sin(a));
    };
    const high = Math.min(10.7, Math.max(line(a0) + 1.3, y1 + 1.3));
    fine.add(limb([[...p(a0, high, 0.18), r * 0.8], [...p((a0 + a1) / 2, (high + y1) / 2 + 0.1, 0.3), r], [...p(a1, y1, 0.12), r * 0.16]], 6, 6, { flat: 0.5 }), HAIR);
  };
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 - 0.8 + (i / 8) * 1.6;
    lock(a + 0.1, a - 0.06, 8.75 + 0.22 * Math.sin(i * 2.3) + 0.25 * Math.abs(i / 4 - 1), 0.62);
  }
  for (const s of [0, 1])
    for (let i = 0; i < 3; i++) {
      const a = s ? -0.6 + i * 0.22 : Math.PI + 0.6 - i * 0.22;
      lock(a, a + (s ? 0.04 : -0.04), 7.0 - i * 0.25, 0.5);
    }

  /* ---- arms, hands, legs and feet ---- */
  for (const s of [-1, 1]) {
    const arm = (list: [number, number, number, number][]) => list.map(([b, y, v, r]) => [...world(s * b, y, v), r] as [number, number, number, number]);
    // the arm is cut off where the trunk begins: the shoulder belongs to the lid
    const tone = (_x: number, y: number, _z: number, c: P3): P3 => shade(c, y);
    const whole = sliced(limb(arm([[9.8, 3.5, 61.0, 2.7], [11.5, 3.0, 57.9, 2.2], [12.3, 2.2, 54.2, 1.7], [12.6, 1.6, 51.0, 1.42], [12.45, 1.25, 48.2, 1.2], [12.2, 0.95, 46.0, 0.86]]), 24, 16), 2, north(58.3));
    const sleeve = sliced(whole.above, 2, north(55.2));
    low.add(sleeve.above, skin, tone);
    low.add(sleeve.below, suit, tone);
    low.add(hem(sleeve.face, 0.12), trim);
    // while the lid is off, the sleeve ends in a plain round face
    low.add(whole.face, suit, tone);
    lid.add(sliced(whole.below, 1, CUT).above, suit, tone);
    low.add(egg(...world(s * 12.15, 0.55, 44.9), 0.98, 0.46, 1.05), skin);
    for (let i = 0; i < 4; i++) {
      const b = 12.15 + (i - 1.5) * 0.46;
      const long = [1.35, 1.7, 1.75, 1.45][i];
      low.add(limb(arm([[b, 0.5, 44.4, 0.27], [b + (i - 1.5) * 0.05, 0.52, 44.2 - long * 0.5, 0.25], [b + (i - 1.5) * 0.1, 0.3, 44.15 - long, 0.2]]), 4, 7), skin);
    }
    low.add(limb(arm([[11.5, 0.5, 45.2, 0.3], [10.95, 0.5, 44.7, 0.29], [10.65, 0.35, 44.1, 0.22]]), 5, 7), skin);

    // the leg: the knee on the ground, the shin and the foot in the air
    const lean = s > 0 ? 0 : 0.9;
    const thigh = sliced(limb(arm([[5.3, 3.4, 93.4, 3.1], [5.5, 3.0, 96.8, 2.85], [5.6, 2.45, 100.4, 2.42]]), 12, 18), 2, north(99.7));
    lid.add(sliced(thigh.above, 1, CUT).above, suit, tone);
    const knee = sliced(thigh.below, 1, CUT);
    low.add(knee.below, skin, tone);
    low.add(knee.face, FLESH);
    lid.add(knee.above, skin, tone);
    fine.add(sliced(hem(thigh.face, 0.13), 1, CUT).above, trim);
    lid.add(limb(arm([[5.6, 2.5, 100.5, 2.36], [5.65, 4.6, 100.9 - lean * 0.2, 1.95], [5.55, 7.3, 100.3 - lean, 1.62], [5.35, 9.8, 99.2 - lean * 2.2, 1.05], [5.25, 11.0, 98.5 - lean * 2.9, 0.88]]), 16, 15), skin, tone);
    // the foot: heel towards the head, toes pointing away and up
    const f = lean * 3.1 - 0.4;
    lid.add(limb(arm([[5.25, 11.2, 97.4 - f, 0.72], [5.25, 11.75, 98.4 - f, 0.82], [5.25, 12.5, 99.7 - f, 0.86], [5.25, 13.05, 100.5 - f, 0.62]]), 9, 10, { flat: 0.8 }), skin);
    for (let i = 0; i < 5; i++) fine.add(egg(...world(s * (4.67 + i * 0.29), 13.35 - i * 0.07, 100.98 - f - i * 0.05), i ? 0.17 : 0.24, i ? 0.2 : 0.27, i ? 0.22 : 0.3, { across: 7, up: 6 }), skin);

    // what stops the student: the arm, the hand and the knee
    colliders.push(boxCollider(east(s * 12.3), 1.6, north(51.6), 2.9, 3.2, 12.0), boxCollider(east(s * 12.0), 0.9, north(44.1), 2.4, 1.8, 3.4));
    colliders.push(cylinderCollider(east(s * 5.6), north(100.4), 2.35, 4));
  }

  /* ---- the outline on the ground, a sheet to stop the student outside; open at the three ways in and out ---- */
  const sheets: number[] = [];
  const fence = (b0: number, v0: number, b1: number, v1: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b1 - b0, v1 - v0) / 0.35));
    for (let i = 0; i < n; i++) {
      const [p, q] = [i / n, (i + 1) / n].map((t) => [b0 + (b1 - b0) * t, v0 + (v1 - v0) * t]);
      if (nearest((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0).d < 0.05) continue;
      const [a, c] = [world(p[0], 0, p[1]), world(q[0], 0, q[1])];
      sheets.push(a[0], 0, a[2], c[0], 0, c[2], c[0], WALL_HIGH, c[2], a[0], 0, a[2], c[0], WALL_HIGH, c[2], a[0], WALL_HIGH, a[2]);
    }
  };
  for (const c of [2, cols - 2]) for (let i = 0; i < rows.length - 1; i++) fence(rows[i][c][0] - east(0), -rows[i][c][2], rows[i + 1][c][0] - east(0), -rows[i + 1][c][2]);
  fence(-trunkAt(TRUNK.to, 0.8), TRUNK.to + 0.3, trunkAt(TRUNK.to, 0.8), TRUNK.to + 0.3);
  const k = headAt(0.8);
  for (let i = 0; i < 48; i++) {
    const [a, c] = [(i / 48) * Math.PI * 2, ((i + 1) / 48) * Math.PI * 2];
    const [v0, v1] = [HEAD.v + HEAD.rv * k * Math.sin(a), HEAD.v + HEAD.rv * k * Math.sin(c)];
    if (v0 > 56 && v1 > 56) continue;
    fence(HEAD.rb * k * Math.cos(a), v0, HEAD.rb * k * Math.cos(c), v1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(sheets, 3));
  colliders.push(g);

  const lidFrom = low.vertices;
  low.append(lid);
  const fineFrom = low.vertices;
  low.append(fine);
  return { mesh: low, lidFrom, fineFrom, eyes, colliders };
}
