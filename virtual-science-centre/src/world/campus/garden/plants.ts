// Plants for the herb garden. Every leaf is a small curved strip cut from one atlas texture, and all the
// leaves of the garden are baked into one or two meshes. Leaves are sorted so a lower quality preset can
// draw only the first part of the list and still show every plant.
import * as THREE from 'three';
import { canvasTex } from '../../../core/textures';

/* ------------------------------------------------------------------ the leaf atlas */

/** Cells of the atlas, 4 across and 3 up. */
export const CELL = { blade: 0, lance: 1, sprig: 2, pinnate: 3, peaFlower: 4, broad: 5, heart: 6, flower: 7, fan: 8, basil: 9, comb: 10, spike: 11 } as const;
const ROWS = 3;

export function leafAtlas(): THREE.CanvasTexture {
  const S = 256;
  const tex = canvasTex(S * 4, S * ROWS, (c) => {
    // each cell is drawn in its own space: x from -0.5 to 0.5 across, y from 0 (leaf base) to 1 (tip)
    const cell = (i: number, draw: () => void) => {
      c.save();
      c.setTransform(S, 0, 0, -S, ((i % 4) + 0.5) * S, (ROWS - Math.floor(i / 4)) * S);
      c.beginPath();
      c.rect(-0.5, 0, 1, 1);
      c.clip();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      draw();
      c.restore();
    };
    const line = (x0: number, y0: number, x1: number, y1: number, w: number, style: string) => {
      c.strokeStyle = style;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    };
    /** a simple leaf outline from (0, y0) to (0, y1), widest w at fraction k of its length */
    const leafPath = (y0: number, y1: number, w: number, k = 0.4) => {
      const L = y1 - y0;
      c.beginPath();
      c.moveTo(0, y0);
      c.bezierCurveTo(w * 0.9, y0 + L * 0.05, w * 1.15, y0 + L * k, w * 0.55, y0 + L * 0.78);
      c.quadraticCurveTo(w * 0.2, y0 + L * 0.95, 0, y1);
      c.quadraticCurveTo(-w * 0.2, y0 + L * 0.95, -w * 0.55, y0 + L * 0.78);
      c.bezierCurveTo(-w * 1.15, y0 + L * k, -w * 0.9, y0 + L * 0.05, 0, y0);
      c.closePath();
    };
    const veins = (y0: number, y1: number, w: number, n: number, style: string) => {
      const L = y1 - y0;
      line(0, y0, 0, y1 - L * 0.04, 0.022, 'rgba(250,255,236,0.9)');
      for (let i = 1; i <= n; i++) {
        const y = y0 + (L * i) / (n + 1.5);
        const reach = w * Math.sin((Math.PI * i) / (n + 1.6)) * 0.95;
        line(0, y, reach, y + L * 0.1, 0.009, style);
        line(0, y, -reach, y + L * 0.1, 0.009, style);
      }
    };

    // 0: blade. The strip itself is cut to shape, so the cell is filled edge to edge.
    cell(CELL.blade, () => {
      const g = c.createLinearGradient(-0.5, 0, 0.5, 0);
      g.addColorStop(0, 'rgb(205,222,196)');
      g.addColorStop(0.5, 'rgb(250,255,244)');
      g.addColorStop(1, 'rgb(205,222,196)');
      c.fillStyle = g;
      c.fillRect(-0.5, 0, 1, 1);
      for (let k = -4; k <= 4; k++) line(k * 0.105, 0, k * 0.105, 1, 0.014, 'rgba(96,132,90,0.3)');
      line(0, 0, 0, 1, 0.05, 'rgba(255,255,240,0.75)');
    });

    // 1: lance leaf with the dark chevron of laksa leaf
    cell(CELL.lance, () => {
      leafPath(0.02, 0.98, 0.4, 0.36);
      c.fillStyle = 'rgb(232,246,224)';
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = 'rgba(86,44,58,0.78)';
      c.beginPath();
      c.moveTo(-0.34, 0.5);
      c.lineTo(0, 0.33);
      c.lineTo(0.34, 0.5);
      c.lineTo(0.26, 0.6);
      c.lineTo(0, 0.45);
      c.lineTo(-0.26, 0.6);
      c.closePath();
      c.fill();
      c.restore();
      veins(0.02, 0.98, 0.36, 6, 'rgba(104,142,98,0.45)');
    });

    // 2: a mint sprig seen from above: pairs of rounded, toothed leaves at right angles
    cell(CELL.sprig, () => {
      const one = (angle: number, len: number, wid: number, fill: string) => {
        c.save();
        c.translate(0, 0.5);
        c.rotate(angle);
        c.beginPath();
        c.moveTo(0, 0.02);
        const teeth = 7;
        for (let i = 1; i <= teeth; i++) {
          const t = i / (teeth + 1);
          const w = wid * Math.sin(Math.PI * Math.pow(t, 0.8)) * 1.05;
          c.lineTo(w, 0.02 + len * t - len * 0.02);
          c.lineTo(w * 0.86, 0.02 + len * t + len * 0.03);
        }
        c.lineTo(0, 0.02 + len);
        for (let i = teeth; i >= 1; i--) {
          const t = i / (teeth + 1);
          const w = wid * Math.sin(Math.PI * Math.pow(t, 0.8)) * 1.05;
          c.lineTo(-w * 0.86, 0.02 + len * t + len * 0.03);
          c.lineTo(-w, 0.02 + len * t - len * 0.02);
        }
        c.closePath();
        c.fillStyle = fill;
        c.fill();
        line(0, 0.03, 0, len * 0.95, 0.014, 'rgba(250,255,238,0.8)');
        for (let i = 1; i <= 4; i++) {
          const y = (len * i) / 5.2;
          line(0, y, wid * 0.7, y + len * 0.1, 0.007, 'rgba(98,140,96,0.5)');
          line(0, y, -wid * 0.7, y + len * 0.1, 0.007, 'rgba(98,140,96,0.5)');
        }
        c.restore();
      };
      for (const a of [0, Math.PI]) one(a + Math.PI / 2, 0.45, 0.2, 'rgb(214,234,206)');
      for (const a of [0, Math.PI]) one(a, 0.42, 0.19, 'rgb(226,242,216)');
      for (let k = 0; k < 4; k++) one(Math.PI / 4 + (k * Math.PI) / 2, 0.24, 0.12, 'rgb(244,255,232)');
    });

    // 3: a pinnate leaf: leaflets in pairs along a stalk, one at the tip
    cell(CELL.pinnate, () => {
      line(0, 0.01, 0, 0.66, 0.02, 'rgb(214,232,196)');
      const leaflet = (x: number, y: number, angle: number, len: number) => {
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        c.beginPath();
        c.ellipse(0, len / 2, len * 0.29, len / 2, 0, 0, Math.PI * 2);
        c.fillStyle = 'rgb(230,246,222)';
        c.fill();
        line(0, 0.01, 0, len * 0.92, 0.01, 'rgba(250,255,238,0.85)');
        c.restore();
      };
      for (const y of [0.16, 0.4]) {
        leaflet(0, y, -1.05, 0.36);
        leaflet(0, y, 1.05, 0.36);
      }
      leaflet(0, 0.62, 0, 0.36);
    });

    // 4: butterfly pea flower: one broad deep-blue petal with a pale throat
    cell(CELL.peaFlower, () => {
      c.beginPath();
      c.moveTo(0, 0.06);
      c.bezierCurveTo(0.2, 0.1, 0.5, 0.36, 0.44, 0.66);
      c.bezierCurveTo(0.4, 0.92, 0.16, 0.98, 0, 0.93);
      c.bezierCurveTo(-0.16, 0.98, -0.4, 0.92, -0.44, 0.66);
      c.bezierCurveTo(-0.5, 0.36, -0.2, 0.1, 0, 0.06);
      c.closePath();
      const g = c.createRadialGradient(0, 0.42, 0.05, 0, 0.5, 0.52);
      g.addColorStop(0, 'rgb(70,84,226)');
      g.addColorStop(0.55, 'rgb(44,50,190)');
      g.addColorStop(1, 'rgb(28,30,136)');
      c.fillStyle = g;
      c.fill();
      c.beginPath();
      c.moveTo(0, 0.1);
      c.bezierCurveTo(0.13, 0.22, 0.12, 0.46, 0, 0.6);
      c.bezierCurveTo(-0.12, 0.46, -0.13, 0.22, 0, 0.1);
      const t = c.createLinearGradient(0, 0.1, 0, 0.6);
      t.addColorStop(0, 'rgb(250,238,150)');
      t.addColorStop(0.6, 'rgb(250,248,226)');
      t.addColorStop(1, 'rgba(236,236,255,0.9)');
      c.fillStyle = t;
      c.fill();
      c.beginPath();
      c.ellipse(0, 0.07, 0.07, 0.06, 0, 0, Math.PI * 2);
      c.fillStyle = 'rgb(120,170,96)';
      c.fill();
    });

    // 5: broad paddle leaf (banana, ginger)
    cell(CELL.broad, () => {
      c.beginPath();
      c.ellipse(0, 0.5, 0.45, 0.49, 0, 0, Math.PI * 2);
      c.fillStyle = 'rgb(226,244,216)';
      c.fill();
      c.save();
      c.clip();
      for (let y = -0.2; y < 1.1; y += 0.036) {
        line(0, y, 0.5, y + 0.2, 0.008, 'rgba(100,146,96,0.42)');
        line(0, y, -0.5, y + 0.2, 0.008, 'rgba(100,146,96,0.42)');
      }
      c.restore();
      line(0, 0, 0, 0.97, 0.04, 'rgba(252,255,236,0.95)');
    });

    // 6: heart-shaped climber leaf
    cell(CELL.heart, () => {
      c.beginPath();
      c.moveTo(0, 0.16);
      c.bezierCurveTo(0.1, 0.0, 0.5, 0.04, 0.46, 0.36);
      c.bezierCurveTo(0.43, 0.62, 0.16, 0.82, 0, 0.98);
      c.bezierCurveTo(-0.16, 0.82, -0.43, 0.62, -0.46, 0.36);
      c.bezierCurveTo(-0.5, 0.04, -0.1, 0.0, 0, 0.16);
      c.closePath();
      c.fillStyle = 'rgb(228,244,218)';
      c.fill();
      for (const a of [-0.95, -0.5, 0, 0.5, 0.95]) line(0, 0.17, Math.sin(a) * 0.42, 0.17 + Math.cos(a) * (a === 0 ? 0.74 : 0.42), a === 0 ? 0.02 : 0.011, 'rgba(250,255,238,0.75)');
    });

    // 7: a many-petalled flower, white so the leaf colour can tint it
    cell(CELL.flower, () => {
      const ring = (n: number, r0: number, r1: number, wid: number, fill: string, turn: number) => {
        for (let i = 0; i < n; i++) {
          c.save();
          c.translate(0, 0.5);
          c.rotate(turn + (i * Math.PI * 2) / n);
          c.beginPath();
          c.ellipse(0, (r0 + r1) / 2, wid, (r1 - r0) / 2, 0, 0, Math.PI * 2);
          c.fillStyle = fill;
          c.fill();
          c.restore();
        }
      };
      ring(12, 0.08, 0.47, 0.1, 'rgb(236,236,236)', 0);
      ring(10, 0.05, 0.33, 0.085, 'rgb(255,255,255)', 0.3);
      c.beginPath();
      c.arc(0, 0.5, 0.1, 0, Math.PI * 2);
      c.fillStyle = 'rgb(255,214,120)';
      c.fill();
    });

    // 8: a coriander leaf: a flat fan cut into three lobes, each cut again into rounded teeth
    cell(CELL.fan, () => {
      line(0, 0, 0, 0.4, 0.03, 'rgb(206,228,186)');
      const lobe = (x: number, y: number, angle: number, len: number) => {
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        c.fillStyle = 'rgb(228,246,218)';
        for (const [a, k] of [[-0.62, 0.78], [0.62, 0.78], [0, 1]] as const) {
          c.save();
          c.rotate(a);
          c.beginPath();
          c.moveTo(-0.018, 0);
          c.lineTo(-len * 0.3, len * k * 0.66);
          // three rounded teeth at the end of each part
          c.arc(-len * 0.2, len * k * 0.84, len * 0.13, Math.PI * 0.95, 0, true);
          c.arc(0, len * k * 0.92, len * 0.13, Math.PI * 0.9, Math.PI * 0.1, true);
          c.arc(len * 0.2, len * k * 0.84, len * 0.13, Math.PI, 0, true);
          c.lineTo(len * 0.3, len * k * 0.66);
          c.lineTo(0.018, 0);
          c.closePath();
          c.fill();
          line(0, 0, 0, len * k * 0.86, 0.011, 'rgba(120,164,112,0.65)');
          c.restore();
        }
        c.restore();
      };
      lobe(0, 0.36, -1.12, 0.42);
      lobe(0, 0.36, 1.12, 0.42);
      lobe(0, 0.4, 0, 0.55);
    });

    // 9: the top of a basil stem seen from above: smooth, cupped, pointed leaves in crossed pairs
    cell(CELL.basil, () => {
      const one = (angle: number, len: number, wid: number, fill: string, mid: string) => {
        c.save();
        c.translate(0, 0.5);
        c.rotate(angle);
        c.beginPath();
        c.moveTo(0, 0.01);
        c.bezierCurveTo(wid * 0.95, len * 0.12, wid * 1.2, len * 0.62, 0, len);
        c.bezierCurveTo(-wid * 1.2, len * 0.62, -wid * 0.95, len * 0.12, 0, 0.01);
        c.closePath();
        c.fillStyle = fill;
        c.fill();
        // the leaf bulges between its veins, so one half catches the light
        c.save();
        c.clip();
        c.fillStyle = 'rgba(96,140,84,0.16)';
        c.fillRect(-0.5, 0, 0.5, 1);
        c.restore();
        line(0, 0.02, 0, len * 0.94, 0.014, mid);
        for (let i = 1; i <= 4; i++) {
          const y = (len * i) / 5.6;
          line(0, y, wid * 0.62, y + len * 0.16, 0.008, 'rgba(96,138,88,0.5)');
          line(0, y, -wid * 0.62, y + len * 0.16, 0.008, 'rgba(96,138,88,0.5)');
        }
        c.restore();
      };
      for (const a of [Math.PI / 2, -Math.PI / 2]) one(a, 0.48, 0.24, 'rgb(212,234,200)', 'rgba(246,255,230,0.85)');
      for (const a of [0, Math.PI]) one(a, 0.46, 0.23, 'rgb(228,246,214)', 'rgba(246,255,230,0.85)');
      for (let k = 0; k < 4; k++) one(Math.PI / 4 + (k * Math.PI) / 2, 0.2, 0.12, 'rgb(246,255,230)', 'rgba(255,255,240,0.8)');
    });

    // 10: a curry leaf: many small pointed leaflets in two rows along one stalk
    cell(CELL.comb, () => {
      line(0, 0, 0, 0.9, 0.016, 'rgb(176,150,120)');
      const leaflet = (y: number, angle: number, len: number) => {
        c.save();
        c.translate(0, y);
        c.rotate(angle);
        c.beginPath();
        c.moveTo(0, 0.012);
        c.quadraticCurveTo(len * 0.27, len * 0.36, 0, len);
        c.quadraticCurveTo(-len * 0.27, len * 0.36, 0, 0.012);
        c.closePath();
        c.fillStyle = 'rgb(224,242,212)';
        c.fill();
        line(0, 0.02, 0, len * 0.9, 0.007, 'rgba(120,160,110,0.7)');
        c.restore();
      };
      for (let i = 0; i < 9; i++) {
        const y = 0.1 + i * 0.09;
        const len = 0.42 * (0.62 + 0.38 * Math.sin((Math.PI * (i + 1.4)) / 10));
        leaflet(y, -1.12, len);
        leaflet(y + 0.02, 1.12, len);
      }
      leaflet(0.86, -0.5, 0.17);
      leaflet(0.87, 0.35, 0.16);
    });

    // 11: a flower spike: small lipped flowers in rings up a square stem, white so the leaf colour can tint it
    cell(CELL.spike, () => {
      line(0, 0, 0, 0.98, 0.05, 'rgb(150,120,140)');
      for (let i = 0; i < 7; i++) {
        const y = 0.12 + i * 0.125;
        const k = 1 - i * 0.085;
        for (const sg of [-1, 1]) {
          c.beginPath();
          c.ellipse(sg * 0.15 * k, y + 0.02, 0.15 * k, 0.05 * k, sg * 0.5, 0, Math.PI * 2);
          c.fillStyle = i % 2 ? 'rgb(255,255,255)' : 'rgb(226,220,232)';
          c.fill();
        }
        c.beginPath();
        c.ellipse(0, y + 0.03, 0.1 * k, 0.055 * k, 0, 0, Math.PI * 2);
        c.fillStyle = 'rgb(196,180,204)';
        c.fill();
      }
    });
  });
  tex.anisotropy = 4;
  return tex;
}

const atlases = new WeakMap<object, THREE.CanvasTexture>();

/** One atlas per app (keyed by its context), shared by the garden and the playground hedge. */
export function leafAtlasFor(key: object): THREE.CanvasTexture {
  let t = atlases.get(key);
  if (!t) {
    t = leafAtlas();
    atlases.set(key, t);
  }
  return t;
}

/** The material every leaf mesh uses. */
export function leafMaterial(key: object): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ map: leafAtlasFor(key), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.62 });
}

/* ------------------------------------------------------------------ leaf batch */

export interface LeafSpec {
  cell: number;
  /** where the leaf joins its stem */
  base: THREE.Vector3;
  /** unit vector along the leaf at its base */
  dir: THREE.Vector3;
  /** unit vector across the leaf */
  side: THREE.Vector3;
  length: number;
  width: number;
  /** how far the tip sags, as a fraction of the length */
  droop?: number;
  /** segments along the leaf (default 2) */
  segs?: number;
  /** depth of a fold along the midrib, as a fraction of the half width */
  fold?: number;
  /** above 0 the strip narrows to a point; higher keeps it wide for longer */
  taper?: number;
  colour: THREE.Color;
  /** colour at the base, blending into `colour` over the first quarter */
  baseColour?: THREE.Color;
  tipColour?: THREE.Color;
  /** darken towards the base, as leaves deep in a clump are (default true) */
  shade?: boolean;
  /** 0..1: leaves with a low rank are kept at low quality */
  rank: number;
}

interface Chunk {
  rank: number;
  p: number[];
  n: number[];
  uv: number[];
  c: number[];
  i: number[];
}

export interface BuiltLeaves {
  geometry: THREE.BufferGeometry;
  triangles: number;
  /** draw only the first part of the leaves (0..1) */
  setDensity(fraction: number): void;
}

export class LeafBatch {
  private chunks: Chunk[] = [];
  private tmp = new THREE.Color();

  add(s: LeafSpec): void {
    const segs = s.segs ?? 2;
    const cols = s.fold ? 3 : 2;
    const cx = s.cell % 4;
    const cy = Math.floor(s.cell / 4);
    const droop = s.droop ?? 0;
    const fold = s.fold ?? 0;
    const L = s.length;
    const ch: Chunk = { rank: s.rank, p: [], n: [], uv: [], c: [], i: [] };
    const { base, dir, side } = s;
    for (let j = 0; j <= segs; j++) {
      const v = j / segs;
      const px = base.x + dir.x * L * v;
      const py = base.y + dir.y * L * v - droop * L * v * v;
      const pz = base.z + dir.z * L * v;
      let tx = dir.x;
      let ty = dir.y - 2 * droop * v;
      let tz = dir.z;
      const tl = 1 / Math.hypot(tx, ty, tz);
      tx *= tl;
      ty *= tl;
      tz *= tl;
      // normal = side x tangent
      let nx = side.y * tz - side.z * ty;
      let ny = side.z * tx - side.x * tz;
      let nz = side.x * ty - side.y * tx;
      const nl = 1 / Math.hypot(nx, ny, nz);
      nx *= nl;
      ny *= nl;
      nz *= nl;
      const w = s.width * 0.5 * (s.taper ? Math.max(0.05, 1 - Math.pow(v, s.taper)) : 1);
      const col = this.tmp;
      if (s.baseColour && v < 0.25) col.copy(s.baseColour).lerp(s.colour, v / 0.25);
      else if (s.tipColour) col.copy(s.colour).lerp(s.tipColour, s.baseColour ? (v - 0.25) / 0.75 : v);
      else col.copy(s.colour);
      const shade = s.shade === false ? 1 : 0.74 + 0.26 * Math.min(1, v * 1.6);
      for (let k = 0; k < cols; k++) {
        const u = k / (cols - 1);
        const off = (u - 0.5) * 2 * w;
        let x = px + side.x * off;
        let y = py + side.y * off;
        let z = pz + side.z * off;
        let ax = nx;
        let ay = ny;
        let az = nz;
        if (fold) {
          if (k === 1) {
            x -= nx * fold * w;
            y -= ny * fold * w;
            z -= nz * fold * w;
          } else {
            const sg = k === 0 ? 1 : -1;
            ax += side.x * sg * fold * 1.6;
            ay += side.y * sg * fold * 1.6;
            az += side.z * sg * fold * 1.6;
            const al = 1 / Math.hypot(ax, ay, az);
            ax *= al;
            ay *= al;
            az *= al;
          }
        }
        ch.p.push(x, y, z);
        ch.n.push(ax, ay, az);
        ch.uv.push((cx + 0.02 + u * 0.96) / 4, (cy + 0.02 + v * 0.96) / ROWS);
        ch.c.push(col.r * shade, col.g * shade, col.b * shade);
      }
    }
    for (let j = 0; j < segs; j++)
      for (let k = 0; k < cols - 1; k++) {
        const a = j * cols + k;
        const b = a + 1;
        const d = a + cols;
        ch.i.push(a, b, d, b, d + 1, d);
      }
    this.chunks.push(ch);
  }

  get count(): number {
    return this.chunks.length;
  }

  build(): BuiltLeaves {
    const chunks = this.chunks.sort((a, b) => a.rank - b.rank);
    let nv = 0;
    let ni = 0;
    for (const ch of chunks) {
      nv += ch.p.length / 3;
      ni += ch.i.length;
    }
    const p = new Float32Array(nv * 3);
    const n = new Float32Array(nv * 3);
    const uv = new Float32Array(nv * 2);
    const c = new Float32Array(nv * 3);
    const idx = new Uint32Array(ni);
    const ends = new Uint32Array(chunks.length);
    let v0 = 0;
    let i0 = 0;
    chunks.forEach((ch, k) => {
      p.set(ch.p, v0 * 3);
      n.set(ch.n, v0 * 3);
      uv.set(ch.uv, v0 * 2);
      c.set(ch.c, v0 * 3);
      for (let i = 0; i < ch.i.length; i++) idx[i0 + i] = ch.i[i] + v0;
      v0 += ch.p.length / 3;
      i0 += ch.i.length;
      ends[k] = i0;
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geometry.setAttribute('color', new THREE.BufferAttribute(c, 3));
    geometry.setIndex(new THREE.BufferAttribute(idx, 1));
    geometry.computeBoundingSphere();
    this.chunks = [];
    return {
      geometry,
      triangles: ni / 3,
      setDensity(fraction) {
        const k = Math.max(1, Math.min(ends.length, Math.round(ends.length * fraction)));
        geometry.setDrawRange(0, ends.length ? ends[k - 1] : 0);
      },
    };
  }
}

/* ------------------------------------------------------------------ plants */

const UP = new THREE.Vector3(0, 1, 0);
const hex = (h: number) => new THREE.Color(h);
const mix = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, t);
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A direction leaning `lean` radians from upright towards compass angle `az`, and the level vector across it. */
function radial(az: number, lean: number): { dir: THREE.Vector3; side: THREE.Vector3 } {
  return { dir: v3(Math.sin(lean) * Math.cos(az), Math.cos(lean), Math.sin(lean) * Math.sin(az)), side: v3(-Math.sin(az), 0, Math.cos(az)) };
}

/** The across vector for a leaf lying along `dir` whose upper face should look towards `face`. */
function across(dir: THREE.Vector3, face: THREE.Vector3, twist = 0): THREE.Vector3 {
  const s = new THREE.Vector3().crossVectors(dir, face);
  if (s.lengthSq() < 1e-6) s.set(1, 0, 0);
  s.normalize();
  if (twist) s.applyAxisAngle(dir, twist);
  return s;
}

/** A point `v` of the way along a drooping stem. */
function along(base: THREE.Vector3, dir: THREE.Vector3, L: number, droop: number, v: number): THREE.Vector3 {
  return v3(base.x + dir.x * L * v, base.y + dir.y * L * v - droop * L * v * v, base.z + dir.z * L * v);
}

/** The inside of a raised bed: centre, half sizes along x and z, and the height of the soil. */
export interface BedArea {
  x: number;
  z: number;
  hx: number;
  hz: number;
  y: number;
}

/** Pandan: fountains of long, keeled, sword-shaped leaves. */
export function pandan(b: LeafBatch, at: THREE.Vector3, r: () => number, size = 1): void {
  const n = 28 + Math.floor(r() * 8);
  const green = hex(0x52a030);
  const deep = hex(0x3c8a2a);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const az = i * 2.39996 + r() * 0.4;
    const lean = 0.1 + t * 1.0 + (r() - 0.5) * 0.16;
    const { dir, side } = radial(az, lean);
    b.add({
      cell: CELL.blade,
      base: v3(at.x + Math.cos(az) * 0.035 * t, at.y, at.z + Math.sin(az) * 0.035 * t),
      dir,
      side,
      length: (0.46 + 0.4 * Math.sin(Math.PI * (0.2 + 0.7 * t))) * size * (0.9 + r() * 0.2),
      width: 0.056 * size * (0.85 + r() * 0.3),
      droop: 0.06 + t * 0.4 + r() * 0.08,
      segs: 5,
      fold: 0.42,
      taper: 3.4,
      colour: mix(green, deep, r()),
      baseColour: hex(0xb6cf7c),
      tipColour: hex(r() < 0.2 ? 0x9cb44a : 0x6cb23c),
      rank: i % 3 === 0 ? r() * 0.16 : r(),
    });
  }
}

/** Lemongrass: a dense clump of narrow arching leaves, pale at the base. */
export function lemongrass(b: LeafBatch, at: THREE.Vector3, r: () => number, size = 1): void {
  const n = 130 + Math.floor(r() * 20);
  for (let i = 0; i < n; i++) {
    const az = r() * Math.PI * 2;
    const spread = Math.pow(r(), 1.4);
    const { dir, side } = radial(az, 0.05 + spread * 0.6);
    const rad = r() * 0.1 * size;
    b.add({
      cell: CELL.blade,
      base: v3(at.x + Math.cos(az) * rad, at.y, at.z + Math.sin(az) * rad),
      dir,
      side,
      length: (0.95 + r() * 0.7) * size,
      width: 0.02 + r() * 0.014,
      droop: 0.08 + spread * 0.42 + r() * 0.22,
      segs: 5,
      taper: 1.7,
      colour: mix(hex(0x86a862), hex(0x6f9c5c), r()),
      baseColour: hex(0xdfe0b4),
      tipColour: hex(r() < 0.25 ? 0xbcaa6c : 0x98b86c),
      rank: i < 42 ? r() * 0.3 : r(),
    });
  }
}

/** Mint: a low, dense mat of small rounded leaves that spills over the edge of the bed. */
export function mint(b: LeafBatch, bed: BedArea, r: () => number): void {
  const green = hex(0x58a248);
  const deep = hex(0x3f8a3c);
  const place = (spill: number) => {
    const fx = (r() * 2 - 1) * (1 + spill);
    const fz = (r() * 2 - 1) * (1 + spill);
    return { fx, fz, x: bed.x + fx * bed.hx, z: bed.z + fz * bed.hz };
  };
  // a flat layer first, so the soil is covered even when few leaves are drawn
  for (let i = 0; i < 110; i++) {
    const p = place(0.02);
    const az = r() * Math.PI * 2;
    const { dir, side } = radial(az, 1.42 + r() * 0.1);
    const len = 0.17 + r() * 0.07;
    b.add({ cell: CELL.sprig, base: v3(p.x - dir.x * len * 0.5, bed.y + 0.03 + r() * 0.03, p.z - dir.z * len * 0.5), dir, side, length: len, width: len, segs: 1, colour: mix(deep, hex(0x356f34), r()), shade: false, rank: r() * 0.12 });
  }
  for (let i = 0; i < 720; i++) {
    const p = place(0.07);
    const edge = Math.max(Math.abs(p.fx), Math.abs(p.fz));
    const az = r() * Math.PI * 2;
    const { dir, side } = radial(az, 0.45 + r() * 0.8);
    const len = 0.095 + r() * 0.06;
    const dome = 0.1 * (1 - edge * edge);
    b.add({
      cell: CELL.sprig,
      base: v3(p.x, bed.y + 0.02 + r() * 0.06 + dome + (edge > 1 ? 0.05 : 0), p.z),
      dir,
      side,
      length: len,
      width: len,
      droop: 0.2,
      colour: r() < 0.16 ? hex(0x86c868) : mix(green, deep, r()),
      shade: false,
      rank: i < 260 ? r() * 0.14 : 0.12 + r() * 0.88,
    });
  }
}

/** Laksa leaf: sprawling reddish stems with pointed lance leaves in two ranks. */
export function laksa(b: LeafBatch, bed: BedArea, r: () => number): void {
  for (let s = 0; s < 78; s++) {
    const base = v3(bed.x + (r() * 2 - 1) * bed.hx * 0.92, bed.y, bed.z + (r() * 2 - 1) * bed.hz * 0.9);
    const { dir } = radial(r() * Math.PI * 2, 0.4 + r() * 0.8);
    const L = 0.36 + r() * 0.36;
    const droop = 0.15 + r() * 0.35;
    const rank = s < 26 ? r() * 0.3 : r();
    b.add({ cell: CELL.blade, base, dir, side: across(dir, UP), length: L, width: 0.008, droop, segs: 4, taper: 1.2, colour: hex(0x8c5648), shade: false, rank });
    const m = Math.floor(L / 0.05);
    for (let j = 0; j < m; j++) {
      const v = (j + 1.2) / (m + 1);
      const p = along(base, dir, L, droop, v);
      const out = across(dir, UP).multiplyScalar(j % 2 ? 1 : -1);
      const ld = v3(dir.x * 0.5 + out.x * 0.8, dir.y * 0.5 + 0.22 - droop * v, dir.z * 0.5 + out.z * 0.8).normalize();
      const len = (0.1 + 0.05 * Math.sin(Math.PI * v)) * (0.85 + r() * 0.3);
      b.add({
        cell: CELL.lance,
        base: p,
        dir: ld,
        side: across(ld, UP, (r() - 0.5) * 0.9),
        length: len,
        width: len * 0.38,
        droop: 0.22,
        colour: mix(hex(0x4e9642), hex(0x3d8038), r()),
        tipColour: hex(0x6aa648),
        shade: false,
        rank: Math.min(1, rank + r() * 0.2),
      });
    }
  }
}

/** Butterfly pea: a climber covering a trellis that stands in the plane x = x0, with deep blue flowers. */
export function butterflyPea(b: LeafBatch, x0: number, zA: number, zB: number, y0: number, y1: number, r: () => number): void {
  for (let i = 0; i < 470; i++) {
    const sg = r() < 0.5 ? 1 : -1;
    const h = Math.pow(r(), 0.85);
    const dir = v3(sg * (0.25 + r() * 0.5), 0.75 - r() * 1.1, (r() - 0.5) * 1.5).normalize();
    const len = 0.11 + r() * 0.06;
    b.add({
      cell: CELL.pinnate,
      base: v3(x0 + sg * r() * 0.1, y0 + h * (y1 - y0), zA + r() * (zB - zA)),
      dir,
      side: across(dir, v3(sg, 0.45, (r() - 0.5) * 0.6).normalize(), (r() - 0.5) * 0.5),
      length: len,
      width: len * 0.92,
      droop: 0.15,
      colour: mix(hex(0x52a048), hex(0x3d873c), r()),
      shade: false,
      rank: i < 210 ? r() * 0.18 : r(),
    });
  }
  for (let i = 0; i < 70; i++) {
    const sg = r() < 0.72 ? 1 : -1;
    const dir = v3(sg * 0.5, 0.75 + r() * 0.2, (r() - 0.5) * 0.7).normalize();
    const len = 0.078 + r() * 0.02;
    b.add({
      cell: CELL.peaFlower,
      base: v3(x0 + sg * (0.1 + r() * 0.06), y0 + 0.15 + r() * (y1 - y0 - 0.2), zA + r() * (zB - zA)),
      dir,
      side: across(dir, v3(sg, 0.3, 0).normalize()),
      length: len,
      width: len * 0.95,
      segs: 1,
      colour: hex(0xffffff),
      shade: false,
      rank: r() * 0.3,
    });
  }
}

/** The big paddle leaves of one banana stem, springing from the top of the stem. */
export function bananaLeaves(b: LeafBatch, top: THREE.Vector3, r: () => number, size = 1): void {
  const n = 6 + Math.floor(r() * 2);
  const turn = r() * 6;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const az = turn + i * 2.39996;
    const { dir, side } = radial(az, 0.12 + t * 1.05);
    b.add({
      cell: CELL.broad,
      base: top,
      dir,
      side,
      length: (i === 0 ? 1.0 : 1.25 + r() * 0.45) * size,
      width: (i === 0 ? 0.26 : 0.4 + r() * 0.1) * size,
      droop: 0.05 + t * 0.55,
      segs: 7,
      fold: 0.22,
      colour: mix(hex(0x5c9c3c), hex(0x4a8a36), r()),
      tipColour: hex(0x7aa848),
      rank: i < 3 ? r() * 0.3 : r(),
    });
  }
}

/** A clump of ginger-like canes with leaves in two ranks and a few red flower heads. */
export function ginger(b: LeafBatch, at: THREE.Vector3, r: () => number): void {
  for (let s = 0; s < 10; s++) {
    const az = r() * Math.PI * 2;
    const base = v3(at.x + Math.cos(az) * r() * 0.3, at.y, at.z + Math.sin(az) * r() * 0.3);
    const { dir } = radial(az, 0.12 + r() * 0.4);
    const L = 1.0 + r() * 0.55;
    const droop = 0.15 + r() * 0.3;
    const rank = s % 2 ? r() * 0.12 : r();
    b.add({ cell: CELL.blade, base, dir, side: across(dir, UP), length: L, width: 0.02, droop, segs: 5, taper: 1.5, colour: hex(0x6f9a4a), shade: false, rank });
    const m = Math.floor((L * 0.72) / 0.1);
    const out = across(dir, UP);
    for (let j = 0; j < m; j++) {
      const v = 0.28 + (0.7 * (j + 0.5)) / m;
      const sg = j % 2 ? 1 : -1;
      const ld = v3(dir.x * 0.45 + out.x * sg * 0.85, dir.y * 0.45 + 0.3 - droop * v, dir.z * 0.45 + out.z * sg * 0.85).normalize();
      const len = 0.26 + r() * 0.1;
      b.add({ cell: CELL.broad, base: along(base, dir, L, droop, v), dir: ld, side: across(ld, UP, (r() - 0.5) * 0.5), length: len, width: len * 0.3, droop: 0.32, segs: 3, colour: mix(hex(0x4f8f3c), hex(0x427c36), r()), tipColour: hex(0x6a9e46), rank: Math.min(1, rank + r() * 0.2) });
    }
    if (s % 3 === 0) {
      const tip = along(base, dir, L, droop, 1);
      for (let k = 0; k < 4; k++) {
        const { dir: fd, side } = radial(k * 1.6 + r(), 0.25 + r() * 0.3);
        b.add({ cell: CELL.lance, base: v3(tip.x, tip.y + k * 0.025 - 0.05, tip.z), dir: fd, side, length: 0.13, width: 0.06, droop: 0.1, colour: hex(k % 2 ? 0xd9482c : 0xe8702e), shade: false, rank: r() * 0.4 });
      }
    }
  }
}

/** A flower border along a line on the ground: low leafy mounds with flowers on short stems. */
export function flowerBorder(b: LeafBatch, x0: number, z0: number, x1: number, z1: number, width: number, palette: number[], r: () => number): void {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const nx = -(z1 - z0) / len;
  const nz = (x1 - x0) / len;
  const at = () => {
    const t = r();
    const o = (r() - 0.5) * width;
    return v3(x0 + (x1 - x0) * t + nx * o, 0, z0 + (z1 - z0) * t + nz * o);
  };
  for (let i = 0; i < len * 46; i++) {
    const p = at();
    const { dir, side } = radial(r() * Math.PI * 2, 0.25 + r() * 0.95);
    const l = 0.1 + r() * 0.07;
    p.y = 0.04 + r() * 0.2;
    b.add({ cell: r() < 0.5 ? CELL.heart : CELL.sprig, base: p, dir, side, length: l, width: l * 0.95, droop: 0.25, colour: mix(hex(0x407e3a), hex(0x4e9042), r()), shade: false, rank: i < len * 20 ? r() * 0.16 : r() });
  }
  for (let i = 0; i < len * 22; i++) {
    const p = at();
    const h = 0.2 + r() * 0.26;
    const { dir: sd } = radial(r() * Math.PI * 2, r() * 0.25);
    const rank = i % 2 ? r() * 0.16 : r();
    b.add({ cell: CELL.blade, base: v3(p.x, 0.02, p.z), dir: sd, side: across(sd, v3(1, 0, 0)), length: h, width: 0.007, taper: 1.3, colour: hex(0x4f8840), shade: false, rank });
    const head = v3(p.x + sd.x * h, 0.02 + sd.y * h, p.z + sd.z * h);
    const { dir, side } = radial(r() * Math.PI * 2, 0.55 + r() * 0.6);
    const s = 0.075 + r() * 0.035;
    b.add({ cell: CELL.flower, base: v3(head.x - dir.x * s * 0.5, head.y - dir.y * s * 0.5, head.z - dir.z * s * 0.5), dir, side, length: s, width: s, segs: 1, colour: hex(palette[Math.floor(r() * palette.length)]), shade: false, rank });
  }
}

/** A climber spread over a flat roof of rafters, with trails hanging down at the given points. */
export function roofClimber(b: LeafBatch, minX: number, maxX: number, minZ: number, maxZ: number, y: number, trails: THREE.Vector3[], bloom: number[], r: () => number): void {
  for (let i = 0; i < 420; i++) {
    const { dir, side } = radial(r() * Math.PI * 2, 0.85 + r() * 0.7);
    const l = 0.11 + r() * 0.07;
    b.add({ cell: CELL.heart, base: v3(minX + r() * (maxX - minX), y + r() * 0.14, minZ + r() * (maxZ - minZ)), dir, side, length: l, width: l * 0.95, droop: 0.2, colour: mix(hex(0x427f3c), hex(0x52943f), r()), shade: false, rank: i < 130 ? r() * 0.3 : r() });
  }
  for (const t of trails)
    for (let i = 0; i < 70; i++) {
      const drop = Math.pow(r(), 1.3) * 1.5;
      const az = r() * Math.PI * 2;
      const { dir, side } = radial(az, 1.5 + r() * 0.9);
      const l = 0.1 + r() * 0.06;
      const rad = 0.08 + r() * 0.1;
      b.add({ cell: CELL.heart, base: v3(t.x + Math.cos(az) * rad, t.y - drop, t.z + Math.sin(az) * rad), dir, side, length: l, width: l * 0.95, colour: mix(hex(0x427f3c), hex(0x52943f), r()), shade: false, rank: i < 22 ? r() * 0.3 : r() });
    }
  for (let i = 0; i < 90; i++) {
    const edge = r() < 0.6;
    const p = v3(minX + r() * (maxX - minX), y + 0.08 + r() * 0.1, edge ? (r() < 0.75 ? maxZ - r() * 0.2 : minZ + r() * 0.2) : minZ + r() * (maxZ - minZ));
    if (i % 5 === 0 && trails.length) {
      const t = trails[i % trails.length];
      p.set(t.x + (r() - 0.5) * 0.3, t.y - r() * 1.2, t.z + (r() - 0.5) * 0.3);
    }
    const { dir, side } = radial(r() * Math.PI * 2, 0.5 + r() * 0.8);
    const s = 0.07 + r() * 0.03;
    b.add({ cell: CELL.flower, base: p, dir, side, length: s, width: s, segs: 1, colour: hex(bloom[Math.floor(r() * bloom.length)]), shade: false, rank: r() * 0.6 });
  }
}

/** A small upright bush of needle-like leaves, for a pot. */
export function potHerb(b: LeafBatch, at: THREE.Vector3, r: () => number, size = 1): void {
  for (let i = 0; i < 46; i++) {
    const az = r() * Math.PI * 2;
    const { dir, side } = radial(az, r() * 0.6);
    const rad = r() * 0.07 * size;
    b.add({ cell: CELL.blade, base: v3(at.x + Math.cos(az) * rad, at.y, at.z + Math.sin(az) * rad), dir, side, length: (0.2 + r() * 0.18) * size, width: 0.014, droop: 0.1 + r() * 0.2, segs: 3, taper: 1.6, colour: mix(hex(0x6c9068), hex(0x5a8458), r()), rank: i < 16 ? r() * 0.3 : r() });
  }
}

/** The leafy skin of a clipped hedge that fills the given box. */
export function hedgeLeaves(b: LeafBatch, minX: number, maxX: number, minZ: number, maxZ: number, height: number, r: () => number): void {
  const dark = hex(0x2a5a30);
  const mid = hex(0x3a7034);
  const leaf = (p: THREE.Vector3, out: THREE.Vector3, keep: number) => {
    // each leaf points roughly along the surface and faces out of it
    const dir = v3(r() - 0.5, r() - 0.2, r() - 0.5).addScaledVector(out, 0.35).normalize();
    const len = 0.08 + r() * 0.05;
    b.add({ cell: r() < 0.6 ? CELL.heart : CELL.sprig, base: p.addScaledVector(out, (r() - 0.6) * 0.06), dir, side: across(dir, out, (r() - 0.5) * 0.8), length: len, width: len * 0.95, segs: 1, colour: r() < 0.06 ? hex(0x4f8a3c) : mix(dark, mid, r()), shade: false, rank: r() < keep ? r() * 0.3 : r() });
  };
  const lenX = maxX - minX;
  const lenZ = maxZ - minZ;
  const fill = (count: number, at: () => THREE.Vector3, out: THREE.Vector3) => {
    for (let i = 0; i < count; i++) leaf(at(), out, 0.3);
  };
  fill(lenX * height * 210, () => v3(minX + r() * lenX, 0.03 + r() * height, maxZ), v3(0, 0, 1));
  fill(lenX * height * 100, () => v3(minX + r() * lenX, 0.03 + r() * height, minZ), v3(0, 0, -1));
  fill(lenX * lenZ * 200, () => v3(minX + r() * lenX, height, minZ + r() * lenZ), v3(0, 1, 0));
  fill(lenZ * height * 150, () => v3(minX, 0.03 + r() * height, minZ + r() * lenZ), v3(-1, 0, 0));
  fill(lenZ * height * 150, () => v3(maxX, 0.03 + r() * height, minZ + r() * lenZ), v3(1, 0, 0));
}
