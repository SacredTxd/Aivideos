// The coaster's own textures, worked out point by point: the tissues seen through the capillary walls, cell by cell
// with their nuclei, and the thin wall itself. Each tile repeats without a seam.
import * as THREE from 'three';
import { clamp, lerp, rng, smooth } from '../../../core/math';
import type { StopId } from '../../../minigames/games/blood-run.model';

const N = 256;

/** The nearest and the second nearest of the scattered middles of cells, on a tile that repeats. */
function cells(across: number, up: number, seed: number, loose: number): (x: number, y: number) => { d1: number; d2: number; id: number; dx: number; dy: number } {
  const R = rng(seed);
  const at = Array.from({ length: across * up }, () => [0.5 + (R() - 0.5) * loose, 0.5 + (R() - 0.5) * loose]);
  const out = { d1: 9, d2: 9, id: 0, dx: 0, dy: 0 };
  return (x, y) => {
    // rows are laid like bricks
    const gy = Math.floor(y);
    out.d1 = out.d2 = 9;
    for (let j = gy - 1; j <= gy + 1; j++) {
      const shift = ((j % 2) + 2) % 2 ? 0.5 : 0;
      const gx = Math.floor(x - shift);
      for (let i = gx - 1; i <= gx + 1; i++) {
        const id = (((j % up) + up) % up) * across + (((i % across) + across) % across);
        const p = at[id];
        const [dx, dy] = [x - (i + shift + p[0]), y - (j + p[1])];
        const d = Math.hypot(dx, dy);
        if (d < out.d1) {
          out.d2 = out.d1;
          Object.assign(out, { d1: d, id, dx, dy });
        } else if (d < out.d2) out.d2 = d;
      }
    }
    return out;
  };
}

type RGB = [number, number, number];
const hex = (h: number): RGB => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function texture(data: Uint8ClampedArray, colour: boolean): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint8Array(data.buffer), N, N, THREE.RGBAFormat);
  t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** How each tissue looks. An even number of rows, so that the bricks meet at the seam. u runs along the capillary and v round it; `tile` is the size of one tile in metres. */
interface Look {
  across: number;
  up: number;
  tile: [number, number];
  body: number;
  other: number;
  edge: number;
  nucleus: number;
  /** half-width of a nucleus, as a part of a cell */
  size: number;
  grains?: number;
  stripes?: number;
}
export const LOOKS: Record<StopId, Look> = {
  // fibres of skeletal muscle: long, side by side, striped, with flat nuclei at their edges
  muscle: { across: 1, up: 5, tile: [6, 6.5], body: 0xc4544a, other: 0xd8796a, edge: 0x8e3630, nucleus: 0x5a2a52, size: 0.12, stripes: 26 },
  // the cells of a kidney tubule, like cubes
  kidney: { across: 5, up: 6, tile: [6, 6.6], body: 0xd99a7c, other: 0xc98268, edge: 0xb06e58, nucleus: 0x6a3f73, size: 0.2 },
  // the cells that line a villus, narrow and close together
  villus: { across: 8, up: 4, tile: [6, 6], body: 0xf0b49c, other: 0xe59f8a, edge: 0xc67c6c, nucleus: 0x7a4a86, size: 0.22 },
  // liver cells, large and many-sided, full of grains
  liver: { across: 4, up: 4, tile: [6, 6], body: 0xa9583f, other: 0x954833, edge: 0x74342a, nucleus: 0x4b2a4a, size: 0.17, grains: 0.35 },
  // the wall of an alveolus: flat, thin cells with air behind them
  lung: { across: 3, up: 4, tile: [6.5, 7.6], body: 0xffdfd8, other: 0xfff0ea, edge: 0xf3beb4, nucleus: 0xb0708c, size: 0.1 },
};

/** The picture of a tissue and its relief. */
export function tissueTex(id: StopId): { map: THREE.Texture; bump: THREE.Texture } {
  const L = LOOKS[id];
  const near = cells(L.across, L.up, 40 + id.length * 7, id === 'muscle' ? 0.1 : 0.62);
  const map = new Uint8ClampedArray(N * N * 4);
  const bump = new Uint8ClampedArray(N * N * 4);
  const R = rng(9);
  const own = Array.from({ length: L.across * L.up }, () => R());
  const [body, other, edge, nucleus] = [L.body, L.other, L.edge, L.nucleus].map(hex);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const [u, v] = [x / N, y / N];
      const i = (y * N + x) * 4;
      const grain = R();
      let c: RGB;
      let h: number;
      if (L.stripes) {
        // fibres run along u: the edge is where two of them meet
        const row = v * L.up;
        const k = Math.floor(row);
        const f = row - k;
        const across = Math.abs(f - 0.5) * 2;
        h = Math.sqrt(Math.max(0, 1 - across ** 2.6));
        const stripe = 0.5 + 0.5 * Math.sin(u * L.stripes * Math.PI * 2 + own[k] * 9);
        c = mix(mix(body, other, 0.25 + 0.75 * smooth(0.35, 0.65, stripe)), edge, smooth(0.72, 1, across));
        // the nuclei lie flat just under the edge of a fibre
        for (const n of [0.18, 0.68]) {
          const du = Math.abs(((u - n - own[k] * 0.3 + 1.5) % 1) - 0.5) * 6;
          const dv = (f - 0.74) * 5.2;
          const e = Math.hypot(du / 1.5, dv / 0.62);
          if (e < 1) c = mix(c, nucleus, 0.85 * (1 - smooth(0.75, 1, e)));
        }
      } else {
        const o = near(u * L.across, v * L.up);
        const gap = o.d2 - o.d1;
        h = smooth(0, 0.34, gap);
        c = mix(mix(body, other, own[o.id]), edge, 1 - smooth(0.02, 0.13, gap));
        const e = Math.hypot(o.dx, o.dy * (id === 'villus' ? 0.7 : 1)) / L.size;
        if (e < 1.12) {
          c = mix(c, nucleus, 0.88 * (1 - smooth(0.9, 1.12, e)));
          if (e < 0.35) c = mix(c, [255, 255, 255], 0.12);
          h += 0.25 * (1 - e / 1.12);
        } else if (L.grains && grain < L.grains * 0.5) c = mix(c, [235, 190, 150], 0.3);
      }
      const k = 0.94 + 0.12 * grain;
      map.set([c[0] * k, c[1] * k, c[2] * k, 255], i);
      const g = clamp(h, 0, 1.25) * 200;
      bump.set([g, g, g, 255], i);
    }
  return { map: texture(map, true), bump: texture(bump, false) };
}

/** The wall of a capillary: one layer of thin, flat cells, drawn long the way the blood flows, each with its nucleus. */
export function liningTex(): THREE.Texture {
  const [across, up] = [2, 4];
  const near = cells(across, up, 77, 0.35);
  const out = new Uint8ClampedArray(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const o = near((x / N) * across, (y / N) * up);
      const line = 1 - smooth(0.0, 0.05, o.d2 - o.d1);
      const e = Math.hypot(o.dx / 0.17, o.dy / 0.2);
      const n = 1 - smooth(0.8, 1, e);
      const c = mix(mix([255, 226, 214], [214, 120, 112], line), [150, 88, 140], n * 0.9);
      out.set([c[0], c[1], c[2], 255 * Math.max(0.17, line * 0.62, n * 0.7)], (y * N + x) * 4);
    }
  return texture(out, true);
}

/** Streaks that slide along the plasma to show which way it flows. */
export function streamTex(): THREE.Texture {
  const out = new Uint8ClampedArray(N * N * 4);
  const R = rng(5);
  const streaks = Array.from({ length: 46 }, () => ({ y: R(), x: R(), long: 0.08 + R() * 0.22, thick: 0.004 + R() * 0.008, on: 0.3 + R() * 0.6 }));
  const a = new Float32Array(N * N);
  for (const s of streaks)
    for (let j = -3; j <= 3; j++) {
      const y = Math.round(s.y * N) + j;
      for (let i = 0; i < s.long * N; i++) {
        const along = i / (s.long * N);
        const w = Math.exp(-((j / N / s.thick) ** 2)) * Math.sin(along * Math.PI) * s.on;
        const at = (((y % N) + N) % N) * N + ((Math.round(s.x * N) + i) % N);
        a[at] = Math.max(a[at], w);
      }
    }
  for (let i = 0; i < N * N; i++) out.set([252, 214 + 34 * a[i], 118 + 110 * a[i], 255 * (0.66 + 0.3 * a[i])], i * 4);
  return texture(out, true);
}
