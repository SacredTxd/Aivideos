// Procedural textures. Until authored textures arrive (see ASSETS.md) every surface is drawn in code.
import * as THREE from 'three';
import { lerp, rng } from './math';
import { paintedTexture } from './painted';

export interface TexOptions {
  /** true for roughness, metalness and normal maps (no colour-space conversion) */
  data?: boolean;
  repeat?: [number, number];
}

/** `draw` runs when the texture is first drawn, and may run again: it has to paint the same each time. */
export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, o: TexOptions = {}): THREE.CanvasTexture {
  const t = paintedTexture('', w, h, (c) => draw(c, w, h));
  t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (o.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(o.repeat[0], o.repeat[1]);
  }
  t.anisotropy = 8;
  return t;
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
  return canvasTex(
    N,
    N,
    (c) => {
      const im = c.createImageData(N, N);
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const dx = (h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]) * strength;
          const dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * strength;
          const l = 1 / Math.hypot(dx, dy, 1);
          const i = (y * N + x) * 4;
          im.data[i] = (-dx * l * 0.5 + 0.5) * 255;
          im.data[i + 1] = (dy * l * 0.5 + 0.5) * 255;
          im.data[i + 2] = (l * 0.5 + 0.5) * 255;
          im.data[i + 3] = 255;
        }
      c.putImageData(im, 0, 0);
    },
    { data: true, repeat },
  );
}

/** Field to texture through a per-texel function that returns [r, g, b] in 0..255. */
export function fieldTex(h: Float32Array, N: number, fn: (v: number, x: number, y: number) => [number, number, number], o: TexOptions = {}): THREE.CanvasTexture {
  return canvasTex(
    N,
    N,
    (c) => {
      const im = c.createImageData(N, N);
      for (let i = 0; i < N * N; i++) {
        const [r, g, b] = fn(h[i], i % N, (i / N) | 0);
        im.data[i * 4] = r;
        im.data[i * 4 + 1] = g;
        im.data[i * 4 + 2] = b;
        im.data[i * 4 + 3] = 255;
      }
      c.putImageData(im, 0, 0);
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
