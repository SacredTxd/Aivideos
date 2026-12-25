// Procedural textures. Until authored textures arrive (see ASSETS.md) every surface is drawn in code.
import * as THREE from 'three';
import { lerp, rng } from './math';
import { paintedTexture, type Stroke } from './painted';

export interface TexOptions {
  /** true for roughness, metalness and normal maps (no colour-space conversion) */
  data?: boolean;
  repeat?: [number, number];
}

/** `draw` runs when the texture is first drawn, and may run again: it has to paint the same each time. */
export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, o: TexOptions = {}): THREE.CanvasTexture {
  return dress(paintedTexture('', w, h, (c) => draw(c, w, h)), o);
}

function dress(t: THREE.CanvasTexture, o: TexOptions): THREE.CanvasTexture {
  t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (o.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(o.repeat[0], o.repeat[1]);
  }
  t.anisotropy = 8;
  return t;
}

/** how many rows of a surface are painted in one go: all of them at once would hold up a frame for a tenth of a second and more */
const BAND = 32;
/** A square picture given texel by texel: `put` writes the one at (x, y) to `d`, from place `i` on. */
function texels(N: number, put: (d: Uint8ClampedArray, i: number, x: number, y: number) => void, o: TexOptions): THREE.CanvasTexture {
  const strokes: Stroke[] = [];
  for (let top = 0; top < N; top += BAND)
    strokes.push((c) => {
      const rows = Math.min(BAND, N - top);
      const im = c.createImageData(N, rows);
      for (let y = 0; y < rows; y++) for (let x = 0; x < N; x++) put(im.data, (y * N + x) * 4, x, top + y);
      c.putImageData(im, 0, top);
    });
  return dress(paintedTexture('', N, N, strokes), o);
}

/** Tileable fractal value noise: N*N floats in 0..1. fx, fy = cells across at the first octave. */
export function fbm(N: number, seed: number, { oct = 4, fx = 4, fy = 4, gain = 0.5 } = {}): Float32Array {
  const out = new Float32Array(N * N);
  let amp = 1;
  let tot = 0;
  for (let o = 0; o < oct; o++) {
    const cx = fx << o;
    const cy = fy << o;
    const r = rng(seed + o * 101);
    const g = new Float32Array(cx * cy);
    for (let i = 0; i < g.length; i++) g[i] = r();
    for (let y = 0; y < N; y++) {
      const v = (y / N) * cy;
      const y0 = Math.floor(v);
      const ty = v - y0;
      const sy = ty * ty * (3 - 2 * ty);
      const ya = (y0 % cy) * cx;
      const yb = ((y0 + 1) % cy) * cx;
      for (let x = 0; x < N; x++) {
        const u = (x / N) * cx;
        const x0 = Math.floor(u);
        const tx = u - x0;
        const sx = tx * tx * (3 - 2 * tx);
        const xa = x0 % cx;
        const xb = (x0 + 1) % cx;
        out[y * N + x] += amp * lerp(lerp(g[ya + xa], g[ya + xb], sx), lerp(g[yb + xa], g[yb + xb], sx), sy);
      }
    }
    tot += amp;
    amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

/** Height field (N*N, tileable) to a tangent-space normal map. */
export function normalTex(h: Float32Array, N: number, strength = 2, repeat: [number, number] = [1, 1]): THREE.CanvasTexture {
  return texels(
    N,
    (d, i, x, y) => {
      const dx = (h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]) * strength;
      const dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * strength;
      const l = 1 / Math.hypot(dx, dy, 1);
      d[i] = (-dx * l * 0.5 + 0.5) * 255;
      d[i + 1] = (dy * l * 0.5 + 0.5) * 255;
      d[i + 2] = (l * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    },
    { data: true, repeat },
  );
}

/** Field to texture through a per-texel function that returns [r, g, b] in 0..255. */
export function fieldTex(h: Float32Array, N: number, fn: (v: number, x: number, y: number) => [number, number, number], o: TexOptions = {}): THREE.CanvasTexture {
  return texels(
    N,
    (d, i, x, y) => {
      [d[i], d[i + 1], d[i + 2]] = fn(h[y * N + x], x, y);
      d[i + 3] = 255;
    },
    { data: o.data ?? false, repeat: o.repeat ?? [1, 1] },
  );
}

/** Soft round sprite for glows, dust and light cones. */
export function glowTex(size = 128, stops: [number, string][] = [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]): THREE.CanvasTexture {
  return canvasTex(size, size, (c) => {
    const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [p, col] of stops) g.addColorStop(p, col);
    c.fillStyle = g;
    c.fillRect(0, 0, size, size);
  });
}
