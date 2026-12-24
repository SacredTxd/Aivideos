// Procedural textures and the materials built from them. Light, near-neutral textures are tinted by vertex
// colours, so many differently coloured pieces can share one material and one draw call.
import * as THREE from 'three';
import { clamp, rng, smooth, TAU } from '../../../core/math';
import { glowAtNight } from '../../night';
import { canvasTex, fbm, fieldTex, normalTex } from '../../../core/textures';
import type { Ctx } from '../../../core/types';
import { cutoutTex, foliageMaterial } from './kit';

const N = 512;
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);

function leaf(c: CanvasRenderingContext2D, x: number, y: number, len: number, wide: number, angle: number, fill: string, rib?: string): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(-len / 2, 0);
  c.quadraticCurveTo(0, -wide, len / 2, 0);
  c.quadraticCurveTo(0, wide, -len / 2, 0);
  c.fillStyle = fill;
  c.fill();
  if (rib) {
    c.strokeStyle = rib;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-len / 2, 0);
    c.lineTo(len / 2, 0);
    c.stroke();
  }
  c.restore();
}

export function makeMaterials(ctx: Ctx) {
  const R = rng(9011);

  /* ---- grass: one tile is 5 m ---- */
  const gBase = fbm(N, 31, { oct: 5, fx: 5, fy: 5 });
  const gDry = fbm(N, 34, { oct: 3, fx: 3, fy: 3 });
  const gBlade = fbm(N, 32, { oct: 3, fx: 96, fy: 28, gain: 0.6 });
  const gFine = fbm(N, 33, { oct: 3, fx: 90, fy: 90, gain: 0.6 });
  const grassH = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) grassH[i] = gBlade[i] * 0.6 + gFine[i] * 0.4;
  const terrain = std({
    map: fieldTex(gBase, N, (v, x, y) => {
      const i = y * N + x;
      const k = 0.7 + v * 0.34 + (gBlade[i] - 0.5) * 0.55 + (gFine[i] - 0.5) * 0.3;
      const dry = smooth(0.56, 0.74, gDry[i]) * 0.55;
      return [clamp((66 + dry * 44) * k, 0, 255), clamp((108 + dry * 20) * k, 0, 255), clamp((38 + dry * 8) * k, 0, 255)];
    }),
    normalMap: normalTex(grassH, N, 2.2),
    roughness: 0.95,
    vertexColors: true,
  });

  /* ---- plaza slabs: one tile is 2.4 m, slabs 1.2 x 0.6 m in a running bond ---- */
  const speck = fbm(N, 41, { oct: 3, fx: 120, fy: 120, gain: 0.65 });
  const stain = fbm(N, 42, { oct: 4, fx: 4, fy: 4 });
  function bond(cols: number, rows: number, jointPx: number, seed: number) {
    const tone = new Float32Array(N * N);
    const joint = new Float32Array(N * N);
    const cw = N / cols;
    const rh = N / rows;
    const rr = rng(seed);
    const tones = Array.from({ length: cols * rows }, () => rr());
    for (let y = 0; y < N; y++) {
      const row = Math.floor(y / rh);
      const off = (row % 2) * cw * 0.5;
      for (let x = 0; x < N; x++) {
        const xx = (x + off) % N;
        const col = Math.floor(xx / cw);
        tone[y * N + x] = tones[row * cols + col];
        joint[y * N + x] = xx % cw < jointPx || y % rh < jointPx ? 1 : 0;
      }
    }
    return { tone, joint };
  }
  const sb = bond(2, 4, 3, 77);
  const slabH = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) slabH[i] = speck[i] * 0.22 - sb.joint[i] * 1.0;
  const slabs = std({
    map: fieldTex(stain, N, (v, x, y) => {
      const i = y * N + x;
      const g = 176 + (sb.tone[i] - 0.5) * 26 + (speck[i] - 0.5) * 46 - smooth(0.55, 0.8, v) * 18 - sb.joint[i] * 62;
      return [g, g * 0.975, g * 0.93];
    }),
    normalMap: normalTex(slabH, N, 1.6),
    roughness: 0.82,
    vertexColors: true,
  });

  /* ---- path pavers: one tile is 1.92 m, pavers 0.24 x 0.12 m ---- */
  const pb = bond(8, 16, 2, 78);
  const paverH = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) paverH[i] = speck[i] * 0.3 - pb.joint[i] * 1.0 + pb.tone[i] * 0.15;
  const pavers = std({
    map: fieldTex(stain, N, (v, x, y) => {
      const i = y * N + x;
      const t = pb.tone[i];
      const k = 1 + (speck[i] - 0.5) * 0.28 - smooth(0.5, 0.8, v) * 0.1 - pb.joint[i] * 0.38;
      // mostly warm buff, with some terracotta and some grey-brown pavers
      const c = t < 0.2 ? [171, 122, 96] : t > 0.82 ? [156, 142, 124] : [193 + (t - 0.5) * 22, 168 + (t - 0.5) * 20, 134 + (t - 0.5) * 14];
      return [c[0] * k, c[1] * k, c[2] * k];
    }),
    normalMap: normalTex(paverH, N, 1.8),
    roughness: 0.88,
    vertexColors: true,
  });

  /* ---- stone and concrete: light and neutral, tinted per piece; one tile is 2 m ---- */
  const stFine = fbm(N, 51, { oct: 4, fx: 48, fy: 48, gain: 0.6 });
  const stBig = fbm(N, 52, { oct: 4, fx: 5, fy: 5 });
  const streak = fbm(N, 53, { oct: 3, fx: 40, fy: 3 });
  const stoneMap = fieldTex(stBig, N, (v, x, y) => {
    const i = y * N + x;
    const g = 214 + (v - 0.5) * 40 + (stFine[i] - 0.5) * 38 - smooth(0.6, 0.85, streak[i]) * 16;
    return [g, g * 0.99, g * 0.965];
  });
  const stoneNormal = normalTex(stFine, N, 1.4);
  const stone = std({ map: stoneMap, normalMap: stoneNormal, roughness: 0.86, vertexColors: true });
  // painted metal and boards share the stone detail, smoother
  const paint = std({ map: stoneMap, roughness: 0.5, metalness: 0.05, vertexColors: true });
  const steel = std({ map: stoneMap, roughness: 0.42, metalness: 0.78, vertexColors: true });

  /* ---- timber: the grain runs along u; one tile is 1.2 m ---- */
  const grain = fbm(N, 61, { oct: 4, fx: 3, fy: 56, gain: 0.55 });
  const pores = fbm(N, 62, { oct: 3, fx: 24, fy: 160, gain: 0.6 });
  const timberH = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) timberH[i] = grain[i] * 0.7 + pores[i] * 0.3;
  const timber = std({
    map: fieldTex(grain, N, (v, x, y) => {
      const g = 178 + v * 70 - smooth(0.55, 0.9, pores[y * N + x]) * 34;
      return [g, g * 0.95, g * 0.88];
    }),
    normalMap: normalTex(timberH, N, 1.6),
    roughness: 0.72,
    vertexColors: true,
  });

  /* ---- bark: ridges run up the trunk ---- */
  const ridge = fbm(256, 71, { oct: 4, fx: 22, fy: 3, gain: 0.6 });
  const bark = std({
    map: fieldTex(ridge, 256, (v) => {
      const g = 92 + v * 96;
      return [g, g * 0.9, g * 0.78];
    }),
    normalMap: normalTex(ridge, 256, 3.2),
    roughness: 0.95,
    vertexColors: true,
  });

  /* ---- dense leaves, for hedges and the solid heart of tree crowns; one tile is 1.3 m ---- */
  const leafCanvas = document.createElement('canvas');
  leafCanvas.width = leafCanvas.height = N;
  {
    const c = leafCanvas.getContext('2d')!;
    c.fillStyle = '#1d3418';
    c.fillRect(0, 0, N, N);
    for (let i = 0; i < 3400; i++) {
      const t = i / 3400; // later leaves are lighter, so they read as the top layer
      const x = R() * N;
      const y = R() * N;
      const len = 13 + R() * 11;
      const col = `hsl(${96 + R() * 26}, ${34 + R() * 16}%, ${13 + t * 20 + R() * 7}%)`;
      const a = R() * TAU;
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) if (x + ox > -20 && x + ox < N + 20 && y + oy > -20 && y + oy < N + 20) leaf(c, x + ox, y + oy, len, len * 0.36, a, col);
    }
  }
  const leafMap = new THREE.CanvasTexture(leafCanvas);
  leafMap.colorSpace = THREE.SRGBColorSpace;
  leafMap.wrapS = leafMap.wrapT = THREE.RepeatWrapping;
  leafMap.anisotropy = 8;
  const leafH = new Float32Array(N * N);
  {
    const d = leafCanvas.getContext('2d')!.getImageData(0, 0, N, N).data;
    for (let i = 0; i < N * N; i++) leafH[i] = d[i * 4 + 1] / 255;
  }
  const leafSolid = std({ map: leafMap, normalMap: normalTex(leafH, N, 3.2), roughness: 0.9, vertexColors: true });

  /* ---- cut-out cards ---- */
  const cardTex = cutoutTex(
    256,
    256,
    (c, w) => {
      for (let i = 0; i < 64; i++) {
        const t = i / 64;
        const a = R() * TAU;
        const r = Math.sqrt(R()) * w * 0.4;
        const len = 34 + R() * 20;
        leaf(c, w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, len, len * 0.3, R() * TAU, `hsl(${92 + R() * 26}, ${38 + R() * 16}%, ${17 + t * 21 + R() * 8}%)`, 'rgba(190,215,140,0.3)');
      }
    },
    [52, 86, 38],
  );
  const cards = foliageMaterial(ctx, cardTex, { normal: 'attr', sway: { amount: 0.1, from: -2, to: -1.9, flutter: 0.025 } });

  const bladeTex = cutoutTex(
    128,
    128,
    (c, w, h) => {
      for (let i = 0; i < 30; i++) {
        const x0 = w * (0.14 + R() * 0.72);
        const lean = (R() - 0.5) * w * 0.5;
        const top = h * (0.04 + R() * 0.5);
        const wd = 2.2 + R() * 2;
        const g = c.createLinearGradient(0, h, 0, top);
        g.addColorStop(0, `hsl(${94 + R() * 12}, 44%, ${20 + R() * 5}%)`);
        g.addColorStop(1, `hsl(${84 + R() * 16}, 46%, ${30 + R() * 10}%)`);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x0 - wd, h);
        c.quadraticCurveTo(x0 - wd * 0.5 + lean * 0.35, h * 0.5, x0 + lean, top);
        c.quadraticCurveTo(x0 + wd * 0.5 + lean * 0.35, h * 0.5, x0 + wd, h);
        c.fill();
      }
    },
    [62, 104, 40],
  );
  const grass = foliageMaterial(ctx, bladeTex, { normal: 'up', sway: { amount: 0.05, from: 0.02, to: 0.3 }, alphaTest: 0.35, roughness: 0.9 });

  const frondTex = cutoutTex(
    512,
    128,
    (c, w, h) => {
      const mid = h / 2;
      for (let x = 10; x < w - 6; x += 7) {
        const t = x / w;
        const len = h * 0.5 * Math.sin(Math.PI * Math.pow(t, 0.6)) * (0.86 + R() * 0.14) + 3;
        for (const s of [-1, 1]) {
          c.fillStyle = `hsl(${88 + R() * 16}, ${40 + R() * 12}%, ${20 + R() * 14 + t * 6}%)`;
          c.beginPath();
          c.moveTo(x - 3.2, mid);
          c.lineTo(x + 3.6, mid);
          c.lineTo(x + 14 + R() * 8, mid + s * len);
          c.fill();
        }
      }
      c.strokeStyle = '#8a9a52';
      c.lineWidth = 3.4;
      c.beginPath();
      c.moveTo(0, mid);
      c.lineTo(w - 8, mid);
      c.stroke();
    },
    [58, 96, 40],
  );
  const fronds = foliageMaterial(ctx, frondTex, { normal: 'up', sway: { amount: 0.32, from: 0.4, to: 3.4, flutter: 0.015 }, alphaTest: 0.35, roughness: 0.8 });
  const frondDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: frondTex, alphaTest: 0.35 });

  const flowerTex = cutoutTex(
    64,
    64,
    (c, w) => {
      c.translate(w / 2, w / 2);
      for (let i = 0; i < 5; i++) {
        c.rotate(TAU / 5);
        const g = c.createLinearGradient(0, 0, 0, -w * 0.46);
        g.addColorStop(0, '#d8d2c0');
        g.addColorStop(1, '#ffffff');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(0, -w * 0.26, w * 0.15, w * 0.22, 0, 0, TAU);
        c.fill();
      }
      c.fillStyle = '#e2b84a';
      c.beginPath();
      c.arc(0, 0, w * 0.1, 0, TAU);
      c.fill();
    },
    [235, 230, 220],
  );
  const flowers = foliageMaterial(ctx, flowerTex, { normal: 'up', sway: { amount: 0.05, from: -2, to: -1.9 }, alphaTest: 0.4, roughness: 0.7 });

  /* ---- glass: reflects the sky, with a hint of lit rooms behind ---- */
  const lit = Array.from({ length: 26 }, () => ({ x: R(), y: 0.12 + R() * 0.62, r: 8 + R() * 22, colour: `rgba(255,${190 + R() * 50},${120 + R() * 60},${0.25 + R() * 0.3})` }));
  const rooms = canvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    for (const at of lit) {
      const [x, y, r] = [at.x * w, at.y * h, at.r];
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, at.colour);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const glass = std({ color: 0xffffff, vertexColors: true, roughness: 0.06, metalness: 0.88, envMapIntensity: 1.05, emissive: 0xffffff, emissiveMap: rooms, emissiveIntensity: 0.22 });
  glowAtNight(glass, 0.22, 0.55);

  /* ---- lamp glass: plain by day, lit at night ---- */
  const lamp = glowAtNight(std({ color: 0xf2efe6, vertexColors: true, roughness: 0.4, emissive: 0xffd08a }), 0, 3.2);

  /* ---- water: one tile is 3 m; the ripples drift in update() ---- */
  const ripple = fbm(256, 81, { oct: 4, fx: 7, fy: 7, gain: 0.55 });
  const waterNormal = normalTex(ripple, 256, 2.4);
  const water = std({ color: 0xffffff, vertexColors: true, roughness: 0.1, metalness: 0.62, normalMap: waterNormal, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.15 });

  /* ---- clouds: tileable noise the sky shader reads ---- */
  const cloudNoise = fieldTex(fbm(256, 91, { oct: 5, fx: 4, fy: 4, gain: 0.55 }), 256, (v) => [v * 255, v * 255, v * 255], { data: true });

  return { terrain, slabs, pavers, stone, paint, steel, timber, bark, leafSolid, cards, grass, fronds, frondDepth, flowers, glass, lamp, water, waterNormal, cloudNoise };
}

export type Materials = ReturnType<typeof makeMaterials>;
