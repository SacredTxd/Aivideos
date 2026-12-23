// The small and middle-sized fish: each one metre long (its instances give the real size), with its own picture for a
// skin. The marks are the ones a field guide gives; what is simplified is the number of fin rays and scales.
import type * as THREE from 'three';
import { rng } from '../../core/math';
import { body, eyes, fillCell, fin, merged, rays, shade, skin, tube, type Key, type Skin } from './shape';
import type { Swim } from './water';

export interface Creature {
  geometry: THREE.BufferGeometry;
  map: THREE.Texture;
  swim: Swim;
  /** see `Swim` in water.ts */
  size: [number, number, number];
  gloss?: number;
}

const DOWN: [number, number, number] = [0, 0, -1];

interface FishSpec {
  top: Key[];
  bottom: Key[];
  half: Key[];
  /** the tail fin: [height, front edge, back edge, thickness] from the lower tip to the upper one */
  tail: [number, number, number, number][];
  dorsal?: { at: [number, number]; sections: [number, number, number, number][] }[];
  anal?: { at: [number, number]; sections: [number, number, number, number][] }[];
  /** the breast fins: height, distance down the body, length */
  pectoral: { y: number; t: number; x: number; length: number; width: number; droop?: number };
  pelvic?: { y: number; t: number; length: number };
  eye: { t: number; y: number; x: number; r: number };
  rings?: number;
  sides?: number;
  square?: number;
}

function fish(o: FishSpec): THREE.BufferGeometry {
  const parts = [body({ top: o.top, bottom: o.bottom, half: o.half, rings: o.rings ?? 11, sides: o.sides ?? 8, square: o.square ?? 2, end: 0.85 })];
  parts.push(fin({ at: [0, 0, -0.33], out: [0, 1, 0], back: DOWN, sections: o.tail, cell: 1 }));
  for (const d of o.dorsal ?? []) parts.push(fin({ at: [0, d.at[1], 0.5 - d.at[0]], out: [0, 1, 0], back: DOWN, sections: d.sections, cell: 0 }));
  for (const d of o.anal ?? []) parts.push(fin({ at: [0, d.at[1], 0.5 - d.at[0]], out: [0, -1, 0], back: DOWN, sections: d.sections, cell: 0 }));
  const p = o.pectoral;
  parts.push(fin({ at: [p.x, p.y, 0.5 - p.t], out: [0.75, -(p.droop ?? 0.25), -0.75], back: [0, -1, -0.25], sections: [[0, 0, p.width * 0.5, 0.012], [p.length * 0.55, -p.width * 0.15, p.width * 0.95, 0.006], [p.length, p.width * 0.1, p.width * 0.7, 0.002]], cell: 2 }, true));
  if (o.pelvic) parts.push(fin({ at: [0.02, o.pelvic.y, 0.5 - o.pelvic.t], out: [0.3, -1, -0.45], back: DOWN, sections: [[0, 0, 0.07, 0.01], [o.pelvic.length * 0.6, 0.03, 0.09, 0.006], [o.pelvic.length, 0.09, 0.1, 0.002]], cell: 2 }, true));
  parts.push(eyes(o.eye.x, o.eye.y, 0.5 - o.eye.t, o.eye.r, 5));
  return merged(parts);
}

/** scattered soft blotches */
function mottle(s: Skin, seed: number, n: number, r: [number, number], colour: () => string, y0 = 0, y1 = 1): void {
  const q = rng(seed);
  for (let i = 0; i < n; i++) {
    s.c.fillStyle = colour();
    s.c.beginPath();
    s.c.ellipse(q() * s.w, s.h * (y0 + (y1 - y0) * q()), r[0] + q() * (r[1] - r[0]), (r[0] + q() * (r[1] - r[0])) * 0.7, q() * 3, 0, 7);
    s.c.fill();
  }
}

/** a band across the body with a soft bulge forwards (to the left) half-way down, and dark edges */
function band(s: Skin, from: number, to: number, bulge: number, fill: string, edge: string, line: number): void {
  const { c, w, h } = s;
  c.beginPath();
  c.moveTo(from * w, 0);
  c.quadraticCurveTo((from - bulge) * w, h * 0.5, from * w, h);
  c.lineTo(to * w, h);
  c.quadraticCurveTo((to - bulge * 0.4) * w, h * 0.5, to * w, 0);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = edge;
  c.lineWidth = line;
  c.stroke();
}

/** Clown anemonefish: orange, three white bands with thin black edges, black tips to the fins. */
export function clownfish(): Creature {
  const map = skin(512, 256, (s) => {
    shade(s, [[0, '#d9560c'], [0.4, '#f47b1b'], [1, '#ff9d3c']]);
    band(s, 0.235, 0.315, 0.02, '#fbf8ef', '#17110d', 5);
    band(s, 0.5, 0.605, 0.07, '#fbf8ef', '#17110d', 5);
    band(s, 0.785, 0.83, 0, '#fbf8ef', '#17110d', 4);
    for (const i of [0, 1, 2]) {
      fillCell(s, i, [[0, '#f0721a'], [0.72, '#f78a28'], [0.8, '#17110d'], [0.9, '#17110d'], [1, '#e8e2d4']]);
      rays(s, i, 'rgba(120,40,0,0.35)');
    }
  }, ['#0c0a08', '#c9701f']);
  const geometry = fish({
    top: [[0, 0.01], [0.05, 0.075], [0.16, 0.145], [0.36, 0.195], [0.55, 0.18], [0.72, 0.115], [0.82, 0.07], [1, 0.06]],
    bottom: [[0, -0.01], [0.05, -0.06], [0.16, -0.125], [0.36, -0.185], [0.55, -0.18], [0.72, -0.11], [0.82, -0.068], [1, -0.06]],
    half: [[0, 0.008], [0.06, 0.05], [0.2, 0.09], [0.4, 0.088], [0.65, 0.05], [0.85, 0.018], [1, 0.01]],
    tail: [[-0.115, 0.05, 0.12, 0.004], [-0.075, 0, 0.165, 0.01], [0, -0.03, 0.175, 0.014], [0.075, 0, 0.165, 0.01], [0.115, 0.05, 0.12, 0.004]],
    dorsal: [{ at: [0.26, 0.13], sections: [[0, 0, 0.46, 0.02], [0.09, 0.04, 0.47, 0.012], [0.13, 0.27, 0.48, 0.004]] }],
    anal: [{ at: [0.52, -0.13], sections: [[0, 0, 0.22, 0.02], [0.09, 0.06, 0.25, 0.01], [0.12, 0.13, 0.24, 0.004]] }],
    pectoral: { y: -0.02, t: 0.33, x: 0.075, length: 0.17, width: 0.13 },
    pelvic: { y: -0.15, t: 0.34, length: 0.14 },
    eye: { t: 0.115, y: 0.055, x: 0.056, r: 0.026 },
  });
  return { geometry, map, swim: 'fish', size: [1, 0.5, 1] };
}

/** Blue tang: deep blue, a black mark along the back that loops round a blue oval, a yellow tail. */
export function blueTang(): Creature {
  const map = skin(512, 256, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#1035b8'], [0.45, '#1c55e8'], [1, '#3d7bf2']]);
    // the black "palette": from the eye along the back to the tail, and a tongue that runs forward under the blue oval
    c.fillStyle = '#0a0c1e';
    c.beginPath();
    c.moveTo(w * 0.13, h * 0.3);
    c.quadraticCurveTo(w * 0.3, h * 0.06, w * 0.62, h * 0.1);
    c.lineTo(w * 0.86, h * 0.2);
    c.lineTo(w * 0.86, h * 0.84);
    c.quadraticCurveTo(w * 0.78, h * 0.62, w * 0.62, h * 0.62);
    c.quadraticCurveTo(w * 0.42, h * 0.66, w * 0.31, h * 0.44);
    c.quadraticCurveTo(w * 0.22, h * 0.36, w * 0.13, h * 0.38);
    c.fill();
    c.fillStyle = '#1e5cf0';
    c.beginPath();
    c.ellipse(w * 0.5, h * 0.37, w * 0.135, h * 0.13, 0.08, 0, 7);
    c.fill();
    // the yellow wedge that leads into the tail
    c.fillStyle = '#ffd21f';
    c.beginPath();
    c.moveTo(w * 0.87, h * 0.1);
    c.lineTo(w * 0.76, h * 0.5);
    c.lineTo(w * 0.87, h * 0.9);
    c.fill();
    fillCell(s, 0, [[0, '#1b4fe0'], [0.75, '#1a48d0'], [0.9, '#0a0c1e'], [1, '#0a0c1e']]);
    fillCell(s, 1, [[0, '#ffd21f'], [0.7, '#ffcf1a'], [0.86, '#0a0c1e'], [1, '#0a0c1e']]);
    fillCell(s, 2, [[0, '#1b4fe0'], [0.45, '#2a63ea'], [0.6, '#ffd21f'], [1, '#ffe36a']]);
    rays(s, 0, 'rgba(0,0,40,0.4)', 20);
    rays(s, 1, 'rgba(150,100,0,0.35)');
  }, ['#06070f', '#16246a']);
  const geometry = fish({
    top: [[0, -0.01], [0.05, 0.05], [0.14, 0.15], [0.34, 0.225], [0.55, 0.2], [0.74, 0.1], [0.83, 0.05], [1, 0.045]],
    bottom: [[0, -0.045], [0.05, -0.09], [0.14, -0.16], [0.34, -0.22], [0.55, -0.195], [0.74, -0.1], [0.83, -0.05], [1, -0.045]],
    half: [[0, 0.01], [0.08, 0.045], [0.25, 0.068], [0.5, 0.058], [0.8, 0.018], [1, 0.01]],
    tail: [[-0.16, 0.12, 0.2, 0.003], [-0.09, 0.02, 0.15, 0.008], [0, -0.03, 0.13, 0.012], [0.09, 0.02, 0.15, 0.008], [0.16, 0.12, 0.2, 0.003]],
    dorsal: [{ at: [0.24, 0.16], sections: [[0, 0, 0.55, 0.016], [0.08, 0.03, 0.58, 0.01], [0.115, 0.08, 0.59, 0.003]] }],
    anal: [{ at: [0.42, -0.17], sections: [[0, 0, 0.38, 0.016], [0.07, 0.03, 0.41, 0.01], [0.1, 0.08, 0.41, 0.003]] }],
    pectoral: { y: -0.01, t: 0.28, x: 0.06, length: 0.17, width: 0.11 },
    eye: { t: 0.135, y: 0.07, x: 0.046, r: 0.022 },
  });
  return { geometry, map, swim: 'fish', size: [1, 0.5, 1] };
}

/** Daisy parrotfish, a grown male: blue-green, each scale edged in pink, a pale cheek and a beak. */
export function parrotfish(): Creature {
  const map = skin(512, 256, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#1f7f86'], [0.35, '#2fae9f'], [0.75, '#66c9a8'], [1, '#a5dcc0']]);
    // scales
    const r = w * 0.026;
    c.lineWidth = 2.4;
    for (let row = 0; row < 15; row++) for (let i = 0; i < 26; i++) {
      const x = w * 0.24 + (i + (row % 2) / 2) * r * 1.12;
      const y = (row + 0.5) * (h / 14);
      if (x > w * 0.86) continue;
      c.strokeStyle = `rgba(222,120,132,${0.62 - 0.35 * (y / h)})`;
      c.beginPath();
      c.arc(x, y, r * 0.8, -1.35, 1.35);
      c.stroke();
    }
    // the pale orange cheek, and green lines back from the mouth and round the eye
    const g = c.createRadialGradient(w * 0.17, h * 0.62, 4, w * 0.17, h * 0.62, w * 0.12);
    g.addColorStop(0, 'rgba(255,196,140,0.95)');
    g.addColorStop(1, 'rgba(255,196,140,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w * 0.32, h);
    c.strokeStyle = '#0f7f78';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(w * 0.03, h * 0.42);
    c.quadraticCurveTo(w * 0.1, h * 0.34, w * 0.2, h * 0.36);
    c.moveTo(w * 0.03, h * 0.62);
    c.quadraticCurveTo(w * 0.09, h * 0.7, w * 0.15, h * 0.74);
    c.stroke();
    // the beak: fused teeth
    c.fillStyle = '#e9f1dc';
    c.fillRect(0, h * 0.2, w * 0.026, h * 0.6);
    c.strokeStyle = '#315d58';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, h * 0.5);
    c.lineTo(w * 0.05, h * 0.52);
    c.stroke();
    fillCell(s, 0, [[0, '#2fae9f'], [0.35, '#e08a86'], [0.7, '#e39a8c'], [0.82, '#1b7fc0'], [1, '#1b6fc0']]);
    fillCell(s, 1, [[0, '#2fae9f'], [0.5, '#3fb8c8'], [0.85, '#1b7fc0'], [1, '#1b6fc0']]);
    fillCell(s, 2, [[0, '#4fbfae'], [0.5, '#7fd6c4'], [1, '#2a8fc4']]);
    for (const i of [0, 1, 2]) rays(s, i, 'rgba(10,60,80,0.3)');
  }, ['#101010', '#e8a24a']);
  const geometry = fish({
    top: [[0, 0.035], [0.04, 0.075], [0.14, 0.125], [0.32, 0.16], [0.52, 0.145], [0.72, 0.09], [0.83, 0.062], [1, 0.058]],
    bottom: [[0, -0.035], [0.04, -0.07], [0.14, -0.12], [0.32, -0.158], [0.52, -0.14], [0.72, -0.085], [0.83, -0.06], [1, -0.056]],
    half: [[0, 0.028], [0.06, 0.055], [0.25, 0.085], [0.45, 0.08], [0.7, 0.042], [0.85, 0.02], [1, 0.012]],
    tail: [[-0.13, 0.06, 0.16, 0.004], [-0.08, 0, 0.14, 0.01], [0, -0.03, 0.14, 0.014], [0.08, 0, 0.14, 0.01], [0.13, 0.06, 0.16, 0.004]],
    dorsal: [{ at: [0.26, 0.12], sections: [[0, 0, 0.52, 0.018], [0.06, 0.02, 0.54, 0.01], [0.085, 0.05, 0.55, 0.003]] }],
    anal: [{ at: [0.5, -0.115], sections: [[0, 0, 0.28, 0.018], [0.055, 0.03, 0.3, 0.01], [0.075, 0.06, 0.3, 0.003]] }],
    pectoral: { y: 0.0, t: 0.27, x: 0.075, length: 0.2, width: 0.12 },
    pelvic: { y: -0.135, t: 0.3, length: 0.11 },
    eye: { t: 0.12, y: 0.055, x: 0.062, r: 0.02 },
  });
  return { geometry, map, swim: 'fish', size: [1, 0.5, 1] };
}

/** Emperor angelfish, grown: thin yellow and blue stripes, a dark mask through the eye, a dark patch behind the head, a yellow tail. */
export function emperorAngelfish(): Creature {
  const map = skin(512, 256, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#26399a'], [0.5, '#2c49b8'], [1, '#3a5cc8']]);
    // the stripes run back and slightly up
    c.strokeStyle = '#ffd43a';
    c.lineWidth = 5.4;
    for (let i = 0; i < 17; i++) {
      const y = h * (0.02 + i * 0.074);
      c.beginPath();
      c.moveTo(w * 0.26, y);
      c.bezierCurveTo(w * 0.45, y - h * 0.02, w * 0.65, y - h * 0.09, w * 0.9, y - h * 0.13);
      c.stroke();
    }
    // the dark patch behind the gill cover, edged with electric blue
    c.fillStyle = '#0a1030';
    c.beginPath();
    c.moveTo(w * 0.24, h * 0.26);
    c.quadraticCurveTo(w * 0.34, h * 0.42, w * 0.33, h * 0.78);
    c.lineTo(w * 0.24, h * 0.98);
    c.quadraticCurveTo(w * 0.21, h * 0.6, w * 0.24, h * 0.26);
    c.fill();
    c.strokeStyle = '#3aa8ff';
    c.lineWidth = 3.5;
    c.stroke();
    // face: pale snout, yellow-grey forehead, the mask through the eye
    c.fillStyle = '#c9c7a8';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(w * 0.22, 0);
    c.quadraticCurveTo(w * 0.23, h * 0.5, w * 0.2, h);
    c.lineTo(0, h);
    c.fill();
    c.fillStyle = '#eceade';
    c.fillRect(0, h * 0.28, w * 0.07, h * 0.5);
    c.fillStyle = '#0a1030';
    c.beginPath();
    c.moveTo(w * 0.09, 0);
    c.quadraticCurveTo(w * 0.08, h * 0.5, w * 0.13, h * 0.66);
    c.lineTo(w * 0.19, h * 0.6);
    c.quadraticCurveTo(w * 0.16, h * 0.3, w * 0.19, 0);
    c.fill();
    c.strokeStyle = '#3aa8ff';
    c.lineWidth = 3;
    c.stroke();
    fillCell(s, 0, [[0, '#2c49b8'], [0.5, '#31428a'], [0.8, '#1c2a66'], [0.92, '#4aa8e8'], [1, '#bfe0f0']]);
    c.strokeStyle = 'rgba(255,212,58,0.7)';
    c.lineWidth = 4;
    const [x0, y0, cw] = s.cell(0);
    for (const k of [10, 22]) {
      c.beginPath();
      c.moveTo(x0, y0 + k);
      c.lineTo(x0 + cw, y0 + k);
      c.stroke();
    }
    fillCell(s, 1, [[0, '#ffcf2a'], [1, '#ffb414']]);
    fillCell(s, 2, [[0, '#1c2a66'], [0.4, '#4a5a90'], [1, '#9fb4d0']]);
    rays(s, 1, 'rgba(160,90,0,0.4)');
  }, ['#05060c', '#23306a']);
  const geometry = fish({
    top: [[0, 0.0], [0.05, 0.075], [0.15, 0.19], [0.34, 0.27], [0.55, 0.25], [0.73, 0.13], [0.82, 0.075], [1, 0.065]],
    bottom: [[0, -0.03], [0.05, -0.08], [0.15, -0.19], [0.34, -0.265], [0.55, -0.24], [0.73, -0.125], [0.82, -0.073], [1, -0.065]],
    half: [[0, 0.012], [0.07, 0.045], [0.25, 0.075], [0.5, 0.066], [0.8, 0.02], [1, 0.012]],
    tail: [[-0.12, 0.05, 0.13, 0.004], [-0.07, 0, 0.16, 0.01], [0, -0.03, 0.17, 0.012], [0.07, 0, 0.16, 0.01], [0.12, 0.05, 0.13, 0.004]],
    dorsal: [{ at: [0.3, 0.18], sections: [[0, 0, 0.48, 0.018], [0.12, 0.08, 0.52, 0.01], [0.19, 0.3, 0.55, 0.003]] }],
    anal: [{ at: [0.48, -0.17], sections: [[0, 0, 0.31, 0.018], [0.1, 0.08, 0.35, 0.01], [0.15, 0.2, 0.36, 0.003]] }],
    pectoral: { y: -0.02, t: 0.29, x: 0.068, length: 0.18, width: 0.12 },
    pelvic: { y: -0.22, t: 0.33, length: 0.19 },
    eye: { t: 0.125, y: 0.06, x: 0.052, r: 0.023 },
  });
  return { geometry, map, swim: 'fish', size: [1, 0.5, 1] };
}

/** Blue-green chromis: a small, plain fish that shines pale green and blue; dozens hang over a branching coral. */
export function chromis(): Creature {
  const map = skin(256, 128, (s) => {
    shade(s, [[0, '#3fa7a0'], [0.4, '#7fdcd0'], [1, '#d6f5e6']]);
    const q = rng(5);
    for (let i = 0; i < 120; i++) {
      s.c.fillStyle = `rgba(90,190,235,${0.25 + q() * 0.3})`;
      s.c.fillRect(q() * s.w, q() * s.h * 0.75, 5, 2);
    }
    for (const i of [0, 1, 2]) fillCell(s, i, [[0, '#8fdccf'], [1, '#c9f0e6']]);
  });
  const geometry = fish({
    top: [[0, 0.0], [0.08, 0.09], [0.3, 0.17], [0.55, 0.14], [0.8, 0.055], [1, 0.05]],
    bottom: [[0, -0.02], [0.08, -0.09], [0.3, -0.165], [0.55, -0.135], [0.8, -0.055], [1, -0.05]],
    half: [[0, 0.01], [0.1, 0.05], [0.35, 0.07], [0.7, 0.03], [1, 0.01]],
    tail: [[-0.15, 0.12, 0.2, 0.003], [0, -0.03, 0.08, 0.01], [0.15, 0.12, 0.2, 0.003]],
    dorsal: [{ at: [0.3, 0.12], sections: [[0, 0, 0.42, 0.014], [0.1, 0.12, 0.44, 0.003]] }],
    anal: [{ at: [0.5, -0.11], sections: [[0, 0, 0.24, 0.014], [0.09, 0.1, 0.26, 0.003]] }],
    pectoral: { y: 0, t: 0.3, x: 0.06, length: 0.14, width: 0.08 },
    eye: { t: 0.13, y: 0.035, x: 0.045, r: 0.03 },
    rings: 7,
    sides: 6,
  });
  return { geometry, map, swim: 'fish', size: [1, 0.5, 1] };
}

/** Bigeye trevally: silver, dark along the back, a black spot at the top of the gill cover, a deeply forked tail, a large eye. */
export function trevally(): Creature {
  const map = skin(256, 128, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#30505e'], [0.22, '#5f8896'], [0.45, '#c3d3d8'], [0.75, '#e9f0f1'], [1, '#ffffff']]);
    c.fillStyle = '#10161a';
    c.beginPath();
    c.arc(w * 0.275, h * 0.34, 3.4, 0, 7);
    c.fill();
    // the lateral line's dark scutes along the rear half
    c.fillStyle = 'rgba(40,52,60,0.75)';
    c.fillRect(w * 0.52, h * 0.47, w * 0.33, 3);
    fillCell(s, 0, [[0, '#6a7f88'], [0.7, '#3d5058'], [1, '#e8edee']]);
    fillCell(s, 1, [[0, '#7f8f86'], [0.6, '#8a8a58'], [1, '#22282a']]);
    fillCell(s, 2, [[0, '#d5dfe0'], [1, '#aeb98c']]);
  }, ['#0a0c0e', '#e6e2c8']);
  const geometry = fish({
    top: [[0, 0.01], [0.08, 0.07], [0.28, 0.125], [0.5, 0.115], [0.72, 0.05], [0.83, 0.016], [1, 0.014]],
    bottom: [[0, -0.02], [0.08, -0.065], [0.28, -0.12], [0.5, -0.11], [0.72, -0.05], [0.83, -0.016], [1, -0.014]],
    half: [[0, 0.012], [0.1, 0.048], [0.35, 0.062], [0.7, 0.026], [1, 0.008]],
    tail: [[-0.17, 0.15, 0.2, 0.003], [-0.08, 0.04, 0.12, 0.008], [0, -0.03, 0.05, 0.012], [0.08, 0.04, 0.12, 0.008], [0.17, 0.15, 0.2, 0.003]],
    dorsal: [{ at: [0.44, 0.105], sections: [[0, 0, 0.36, 0.012], [0.045, 0.04, 0.14, 0.008], [0.09, 0.1, 0.13, 0.003]] }],
    anal: [{ at: [0.48, -0.1], sections: [[0, 0, 0.32, 0.012], [0.045, 0.04, 0.14, 0.008], [0.08, 0.09, 0.12, 0.003]] }],
    pectoral: { y: -0.015, t: 0.28, x: 0.055, length: 0.2, width: 0.06, droop: 0.35 },
    eye: { t: 0.115, y: 0.02, x: 0.043, r: 0.028 },
    rings: 8,
    sides: 6,
  });
  return { geometry, map, swim: 'fish', size: [1, 0.5, 1], gloss: 0.9 };
}

/** Giant moray: tan-brown with dark leopard spots, a dark patch round the gill opening; only its front third is out of the hole. */
export function moray(): Creature {
  const map = skin(1024, 256, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#6b4d2c'], [0.5, '#8a6840'], [1, '#c0a070']]);
    mottle(s, 41, 260, [5, 15], () => 'rgba(44,28,14,0.8)', 0, 0.8);
    mottle(s, 42, 500, [2, 4], () => 'rgba(230,205,150,0.35)');
    c.fillStyle = 'rgba(20,12,6,0.92)';
    c.beginPath();
    c.ellipse(w * 0.285, h * 0.52, 26, 24, 0, 0, 7);
    c.fill();
    // the line of the mouth
    c.strokeStyle = '#26170b';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(0, h * 0.62);
    c.quadraticCurveTo(w * 0.05, h * 0.58, w * 0.11, h * 0.5);
    c.stroke();
    fillCell(s, 0, [[0, '#5a4024'], [1, '#8f7148']]);
    for (const i of [1, 2]) fillCell(s, i, [[0, '#7a5a34'], [1, '#7a5a34']]);
  }, ['#050505', '#d9c37a']);
  // the length here is the metre and a bit that shows, not the whole animal
  const geometry = merged([
    body({
      top: [[0, 0.012], [0.03, 0.03], [0.1, 0.058], [0.18, 0.085], [0.3, 0.1], [0.6, 0.095], [1, 0.09]],
      bottom: [[0, -0.012], [0.03, -0.03], [0.1, -0.052], [0.2, -0.068], [0.35, -0.078], [1, -0.08]],
      half: [[0, 0.01], [0.04, 0.028], [0.12, 0.044], [0.25, 0.058], [0.5, 0.06], [1, 0.06]],
      rings: 22,
      sides: 12,
      spine: (t) => [Math.sin(t * 5) * 0.05 * t, 0.06 * (1 - t) * (1 - t)],
    }),
    fin({ at: [0, 0.085, 0.24], out: [0, 1, 0], back: DOWN, sections: [[0, 0, 0.74, 0.02], [0.035, 0.05, 0.74, 0.008], [0.055, 0.1, 0.74, 0.002]], cell: 0, chord: 5 }),
    eyes(0.029, 0.083, 0.432, 0.0105, 6),
  ]);
  return { geometry, map, swim: 'moray', size: [1, 0.5, 0.02], gloss: 0.5 };
}

/** Spotted garden eel: a thin pale body standing out of the sand, finely spotted, with three dark blotches; the head bends into the current. */
export function gardenEel(): Creature {
  const map = skin(256, 64, (s) => {
    const { c, w, h } = s;
    c.fillStyle = '#f1ead6';
    c.fillRect(0, 0, w, h);
    const q = rng(9);
    for (let i = 0; i < 420; i++) {
      c.fillStyle = 'rgba(40,34,30,0.85)';
      c.beginPath();
      c.arc(q() * w, q() * h, 0.8 + q() * 0.8, 0, 7);
      c.fill();
    }
    c.fillStyle = '#26201c';
    for (const t of [0.7, 0.45]) {
      c.beginPath();
      c.ellipse(w * t, h * 0.5, 6, 11, 0, 0, 7);
      c.fill();
    }
  });
  // upright, 1 unit from the sand to the crown
  const stem = tube([[0, -0.12, 0], [0.01, 0.3, 0], [0, 0.65, 0.01], [0, 0.9, 0.05], [0, 0.985, 0.13], [0, 0.965, 0.215]], (t) => (t > 0.93 ? 0.028 * (1 - ((t - 0.93) / 0.07) * 0.65) : 0.022 + 0.006 * t), 7);
  return { geometry: merged([stem, eyes(0.02, 0.985, 0.165, 0.011, 4)]), map, swim: 'rooted', size: [1, 0, 1] };
}

/** Spotted seahorse: upright, ringed in bony plates, a tube of a snout, a small crown, a fanned fin on the back, the tail curled round a blade of seagrass. */
export function seahorse(): Creature {
  const map = skin(256, 256, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#c98d1e'], [0.6, '#e6b53c'], [1, '#f6dc8c']]);
    c.strokeStyle = 'rgba(120,70,10,0.55)';
    c.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      c.beginPath();
      c.moveTo((w * i) / 40, 0);
      c.lineTo((w * i) / 40, h);
      c.stroke();
    }
    mottle(s, 3, 130, [1.5, 3.5], () => 'rgba(90,45,8,0.7)', 0, 0.8);
    fillCell(s, 0, [[0, '#e6b53c'], [1, '#f8e6b0']]);
    rays(s, 0, 'rgba(120,70,10,0.6)', 12);
  }, ['#0a0805', '#f3d680']);
  // height 1 from the bend of the tail to the crown; it faces +z
  const trunk = tube(
    [[0, 0.07, 0.03], [0, 0.0, 0.055], [0, -0.03, 0.0], [0, 0.03, -0.045], [0, 0.13, -0.025], [0, 0.26, 0.02], [0, 0.4, 0.065], [0, 0.56, 0.075], [0, 0.7, 0.02], [0, 0.8, -0.03], [0, 0.875, -0.01], [0, 0.89, 0.05]],
    (t) => 0.012 + 0.075 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.18) / 0.62))), 1.5) + 0.042 * Math.exp(-(((t - 0.93) / 0.08) ** 2)) + 0.045 * Math.max(0, t - 0.55) + 0.004 * Math.sin(t * 120),
    9,
    undefined,
    0.72,
  );
  const snout = tube([[0, 0.89, 0.05], [0, 0.875, 0.12], [0, 0.855, 0.19], [0, 0.85, 0.21]], (t) => (t < 0.85 ? 0.034 - 0.018 * t : 0.021), 7);
  const crown = fin({ at: [0, 0.915, 0.02], out: [0, 1, -0.25], back: DOWN, sections: [[0, -0.02, 0.045, 0.03], [0.045, -0.01, 0.03, 0.022], [0.07, -0.02, 0.04, 0.008]], cell: 0 });
  const back = fin({ at: [0, 0.56, 0.025], out: [0, 0.25, -1], back: [0, -1, 0], sections: [[0, -0.02, 0.1, 0.008], [0.06, -0.05, 0.12, 0.004], [0.1, -0.06, 0.13, 0.002]], cell: 0 });
  const ears = fin({ at: [0.03, 0.85, 0.0], out: [1, 0.1, -0.8], back: [0, -1, 0], sections: [[0, 0, 0.03, 0.004], [0.04, -0.01, 0.045, 0.002]], cell: 0 }, true);
  return { geometry: merged([trunk, snout, crown, back, ears, eyes(0.036, 0.9, 0.065, 0.014, 5)]), map, swim: 'rooted', size: [1, 0, 1] };
}
