// The big animals: sharks, the whale shark, the manta ray, the turtle and the two whales. Each is one unit long from
// snout to tail (the manta one unit from wing tip to wing tip, the turtle's shell one unit long), so an instance's
// scale is the animal's real size in metres.
import * as THREE from 'three';
import { rng } from '../../core/math';
import type { Creature } from './fish';
import { body, eyes, fillCell, fin, into, merged, shade, skin, type Key, type Skin } from './shape';

const DOWN: [number, number, number] = [0, 0, -1];

/** five gill slits, and a mouth low on the snout */
function gills(s: Skin, from: number, step: number, top: number, bottom: number, colour: string, width = 3): void {
  s.c.strokeStyle = colour;
  s.c.lineWidth = width;
  for (let i = 0; i < 5; i++) {
    const x = s.w * (from + i * step);
    s.c.beginPath();
    s.c.moveTo(x, s.h * top);
    s.c.quadraticCurveTo(x + s.w * 0.008, s.h * (top + bottom) * 0.5, x - s.w * 0.004, s.h * bottom);
    s.c.stroke();
  }
}

interface SharkSpec {
  top: Key[];
  bottom: Key[];
  half: Key[];
  square?: Key[] | number;
  end: number;
  tail: [number, number, number, number][];
  dorsal: { t: number; y: number; sections: [number, number, number, number][] }[];
  anal: { t: number; y: number; sections: [number, number, number, number][] };
  pectoral: { at: [number, number, number]; droop: number; sweep: number; sections: [number, number, number, number][] };
  pelvic: { at: [number, number, number]; size: number };
  sides?: number;
  rings?: number;
}

function shark(o: SharkSpec): THREE.BufferGeometry[] {
  return [
    body({ top: o.top, bottom: o.bottom, half: o.half, square: o.square, end: o.end, rings: o.rings ?? 18, sides: o.sides ?? 12 }),
    fin({ at: [0, 0, 0.5 - o.end + 0.004], out: [0, 1, 0], back: DOWN, sections: o.tail, cell: 0 }),
    ...o.dorsal.map((d) => fin({ at: [0, d.y, 0.5 - d.t], out: [0, 1, 0], back: DOWN, sections: d.sections, cell: 0 })),
    fin({ at: [0, o.anal.y, 0.5 - o.anal.t], out: [0, -1, 0], back: DOWN, sections: o.anal.sections, cell: 0 }),
    fin({ at: o.pectoral.at, out: [1, -o.pectoral.droop, -o.pectoral.sweep], back: DOWN, sections: o.pectoral.sections, cell: 1, under: 2 }, true),
    fin({ at: o.pelvic.at, out: [1, -0.7, -0.5], back: DOWN, sections: [[0, 0, 0.055, 0.008], [o.pelvic.size, 0.025, 0.055, 0.003]], cell: 1, under: 2 }, true),
  ];
}

const SHARK_TAIL: [number, number, number, number][] = [[-0.085, 0.075, 0.1, 0.003], [-0.045, 0.02, 0.085, 0.007], [0, -0.03, 0.07, 0.013], [0.05, 0.035, 0.105, 0.009], [0.1, 0.095, 0.145, 0.006], [0.155, 0.165, 0.2, 0.003]];

/** Blacktip reef shark: sandy brown above, white below, a pale streak along the flank, and black tips to every fin. */
export function blacktip(): Creature {
  const map = skin(512, 256, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#7d6f5b'], [0.38, '#9a8c74'], [0.5, '#c9bfa9'], [0.6, '#f0ece2'], [1, '#fbf9f4']]);
    // the pale streak that runs forward along the flank
    c.fillStyle = 'rgba(250,247,238,0.85)';
    c.beginPath();
    c.moveTo(w * 0.36, h * 0.56);
    c.quadraticCurveTo(w * 0.55, h * 0.32, w * 0.74, h * 0.4);
    c.quadraticCurveTo(w * 0.55, h * 0.48, w * 0.36, h * 0.62);
    c.fill();
    gills(s, 0.185, 0.013, 0.4, 0.66, 'rgba(70,58,44,0.85)');
    c.strokeStyle = 'rgba(70,58,44,0.8)';
    c.beginPath();
    c.moveTo(w * 0.055, h * 0.97);
    c.quadraticCurveTo(w * 0.07, h * 0.82, w * 0.1, h * 0.76);
    c.stroke();
    fillCell(s, 0, [[0, '#8d7f68'], [0.45, '#b8ab94'], [0.62, '#efe9dc'], [0.68, '#0d0c0b'], [1, '#0d0c0b']]);
    fillCell(s, 1, [[0, '#8d7f68'], [0.72, '#a2947c'], [0.82, '#0d0c0b'], [1, '#0d0c0b']]);
    fillCell(s, 2, [[0, '#f4f0e8'], [0.76, '#f1ece2'], [0.84, '#0d0c0b'], [1, '#0d0c0b']]);
  }, ['#0a0a0a', '#cbb98a']);
  const geometry = merged([
    ...shark({
      top: [[0, 0.002], [0.03, 0.022], [0.1, 0.045], [0.24, 0.07], [0.38, 0.072], [0.58, 0.045], [0.74, 0.02], [0.8, 0.016]],
      bottom: [[0, -0.006], [0.03, -0.02], [0.1, -0.042], [0.24, -0.064], [0.4, -0.066], [0.58, -0.04], [0.74, -0.017], [0.8, -0.014]],
      half: [[0, 0.014], [0.02, 0.032], [0.08, 0.052], [0.24, 0.067], [0.4, 0.064], [0.58, 0.038], [0.74, 0.016], [0.8, 0.012]],
      end: 0.79,
      tail: SHARK_TAIL,
      dorsal: [{ t: 0.345, y: 0.062, sections: [[0, 0, 0.12, 0.014], [0.055, 0.045, 0.115, 0.009], [0.1, 0.098, 0.125, 0.003]] }, { t: 0.635, y: 0.032, sections: [[0, 0, 0.06, 0.008], [0.036, 0.032, 0.066, 0.003]] }],
      anal: { t: 0.645, y: -0.028, sections: [[0, 0, 0.055, 0.008], [0.036, 0.03, 0.062, 0.003]] },
      pectoral: { at: [0.045, -0.035, 0.27], droop: 0.32, sweep: 0.5, sections: [[0, 0, 0.09, 0.014], [0.08, 0.012, 0.062, 0.009], [0.165, 0.05, 0.068, 0.003]] },
      pelvic: { at: [0.03, -0.045, -0.02], size: 0.05 },
    }),
    eyes(0.047, 0.012, 0.415, 0.0085, 5),
  ]);
  return { geometry, map, swim: 'fish', size: [1, 0.5, 1], gloss: 0.4 };
}

/** Scalloped hammerhead: the wide head with an eye at each end and a notch in the middle of its front edge; a tall first back fin. */
export function hammerhead(): Creature {
  const map = skin(512, 256, (s) => {
    const { c } = s;
    shade(s, [[0, '#5b6458'], [0.35, '#7c8475'], [0.52, '#a9ac9c'], [0.64, '#eceae0'], [1, '#f8f7f1']]);
    gills(s, 0.2, 0.014, 0.4, 0.66, 'rgba(50,52,44,0.85)');
    c.fillStyle = 'rgba(40,44,38,0.1)';
    fillCell(s, 0, [[0, '#6d7568'], [0.8, '#59614f'], [1, '#3d4438']]);
    fillCell(s, 1, [[0, '#7c8475'], [0.8, '#6d7568'], [1, '#454c40']]);
    fillCell(s, 2, [[0, '#f1efe6'], [0.8, '#e3e1d6'], [0.92, '#4b5146'], [1, '#33382f']]);
  }, ['#0a0a0a', '#c8c39a']);
  // the hammer: a wide, thin wing across the snout, its front edge scalloped
  const hammer = fin({ at: [0, 0.004, 0.5], out: [1, 0, 0], back: DOWN, sections: [[0, 0.012, 0.13, 0.05], [0.02, 0.003, 0.115, 0.046], [0.045, 0.004, 0.09, 0.04], [0.062, 0.01, 0.08, 0.037], [0.085, 0.008, 0.074, 0.034], [0.115, 0.02, 0.072, 0.03], [0.132, 0.032, 0.07, 0.016]], cell: 1, under: 2, chord: 4 }, true);
  const geometry = merged([
    ...shark({
      top: [[0, 0.004], [0.05, 0.02], [0.13, 0.045], [0.26, 0.072], [0.4, 0.07], [0.58, 0.044], [0.72, 0.022], [0.78, 0.017]],
      bottom: [[0, -0.006], [0.05, -0.018], [0.13, -0.04], [0.26, -0.06], [0.4, -0.06], [0.58, -0.036], [0.72, -0.017], [0.78, -0.014]],
      half: [[0, 0.02], [0.05, 0.036], [0.13, 0.046], [0.26, 0.06], [0.4, 0.056], [0.58, 0.034], [0.72, 0.016], [0.78, 0.012]],
      end: 0.765,
      tail: [[-0.09, 0.08, 0.105, 0.003], [-0.045, 0.02, 0.085, 0.007], [0, -0.03, 0.07, 0.013], [0.06, 0.045, 0.11, 0.009], [0.12, 0.115, 0.165, 0.006], [0.185, 0.195, 0.228, 0.003]],
      dorsal: [{ t: 0.3, y: 0.062, sections: [[0, 0, 0.11, 0.014], [0.08, 0.05, 0.11, 0.009], [0.15, 0.115, 0.14, 0.003]] }, { t: 0.635, y: 0.032, sections: [[0, 0, 0.045, 0.008], [0.03, 0.025, 0.075, 0.003]] }],
      anal: { t: 0.62, y: -0.03, sections: [[0, 0, 0.06, 0.008], [0.036, 0.03, 0.075, 0.003]] },
      pectoral: { at: [0.042, -0.035, 0.25], droop: 0.35, sweep: 0.45, sections: [[0, 0, 0.085, 0.013], [0.07, 0.012, 0.06, 0.009], [0.14, 0.045, 0.062, 0.003]] },
      pelvic: { at: [0.028, -0.042, -0.02], size: 0.05 },
    }),
    hammer,
    eyes(0.131, 0.004, 0.449, 0.0095, 5),
  ]);
  return { geometry, map, swim: 'fish', size: [1, 0.5, 1], gloss: 0.4 };
}

/** Whale shark: a broad flat head with the mouth right across its front, ridges along the back, rows of pale spots between pale lines. */
export function whaleShark(): Creature {
  const map = skin(1024, 512, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#2f4a58'], [0.4, '#3f6070'], [0.58, '#6d8994'], [0.7, '#dfe7e6'], [1, '#f4f7f5']]);
    const q = rng(21);
    // pale bars from the back down, spots in the squares between them: small and crowded on the head, larger behind
    c.strokeStyle = 'rgba(226,240,240,0.6)';
    for (let x = 0.2; x < 0.86; x += 0.036) {
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(w * x, 0);
      c.quadraticCurveTo(w * (x + 0.007), h * 0.3, w * (x - 0.004), h * 0.6);
      c.stroke();
    }
    // the three ridges along each side
    for (const y of [0.1, 0.26, 0.42]) {
      c.strokeStyle = 'rgba(20,36,46,0.55)';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(w * 0.2, h * (y + 0.03));
      c.quadraticCurveTo(w * 0.5, h * (y - 0.02), w * 0.86, h * (y + 0.02));
      c.stroke();
      c.strokeStyle = 'rgba(200,222,226,0.5)';
      c.lineWidth = 2;
      c.stroke();
    }
    c.fillStyle = 'rgba(240,248,246,0.95)';
    for (let i = 0; i < 1500; i++) {
      const x = q();
      const head = x < 0.2;
      if (!head && q() > 0.34) continue;
      const col = head ? x : 0.2 + (Math.floor((x - 0.2) / 0.036) + 0.5) * 0.036 + (q() - 0.5) * 0.006;
      const y = head ? q() * 0.62 : (Math.floor(q() * 12) + 0.5) * 0.05 + (q() - 0.5) * 0.008;
      const r = head ? 1.6 + q() * 1.6 : 3.4 + q() * 1.8;
      c.beginPath();
      c.ellipse(w * col, h * y, r, r * 1.15, 0, 0, 7);
      c.fill();
    }
    gills(s, 0.205, 0.016, 0.38, 0.66, 'rgba(18,32,40,0.9)', 5);
    // the mouth: a wide dark line across the very front
    c.fillStyle = '#16262e';
    c.fillRect(0, h * 0.4, w * 0.012, h * 0.26);
    const dots = (i: number, base: string, tip: string): void => {
      fillCell(s, i, [[0, base], [1, tip]]);
      const [x0, y0, cw, ch] = s.cell(i);
      c.fillStyle = 'rgba(240,248,246,0.85)';
      for (let k = 0; k < 60; k++) {
        c.beginPath();
        c.arc(x0 + q() * cw, y0 + q() * ch, 2.2, 0, 7);
        c.fill();
      }
    };
    dots(0, '#3f6070', '#35525f');
    dots(1, '#3f6070', '#35525f');
    fillCell(s, 2, [[0, '#eef3f1'], [0.8, '#d3dfe0'], [1, '#7f98a2']]);
  }, ['#0a0a0a', '#7f98a2']);
  const geometry = merged([
    ...shark({
      top: [[0, 0.022], [0.02, 0.034], [0.1, 0.05], [0.25, 0.075], [0.42, 0.085], [0.6, 0.066], [0.74, 0.038], [0.82, 0.026]],
      bottom: [[0, -0.026], [0.02, -0.036], [0.1, -0.055], [0.25, -0.074], [0.42, -0.076], [0.6, -0.052], [0.74, -0.028], [0.82, -0.02]],
      half: [[0, 0.074], [0.02, 0.086], [0.1, 0.094], [0.25, 0.096], [0.42, 0.088], [0.6, 0.058], [0.74, 0.032], [0.82, 0.018]],
      square: [[0, 3.4], [0.15, 2.8], [0.4, 2.2], [1, 2]],
      end: 0.81,
      tail: [[-0.1, 0.075, 0.105, 0.004], [-0.05, 0.015, 0.08, 0.01], [0, -0.035, 0.06, 0.018], [0.065, 0.03, 0.09, 0.011], [0.125, 0.085, 0.135, 0.008], [0.18, 0.15, 0.185, 0.004]],
      dorsal: [{ t: 0.47, y: 0.074, sections: [[0, 0, 0.115, 0.016], [0.05, 0.05, 0.118, 0.01], [0.09, 0.1, 0.13, 0.004]] }, { t: 0.665, y: 0.05, sections: [[0, 0, 0.05, 0.009], [0.034, 0.03, 0.055, 0.004]] }],
      anal: { t: 0.68, y: -0.036, sections: [[0, 0, 0.045, 0.009], [0.032, 0.03, 0.052, 0.004]] },
      pectoral: { at: [0.075, -0.045, 0.235], droop: 0.3, sweep: 0.5, sections: [[0, 0, 0.115, 0.02], [0.09, 0.02, 0.085, 0.013], [0.18, 0.075, 0.1, 0.004]] },
      pelvic: { at: [0.03, -0.058, -0.06], size: 0.05 },
      sides: 16,
      rings: 22,
    }),
    eyes(0.0905, -0.006, 0.44, 0.0062, 5),
  ]);
  return { geometry, map, swim: 'fish', size: [1, 0.5, 1], gloss: 0.35 };
}

/** Reef manta ray: black above with pale shoulder patches, white below with dark spots and gill slits, two scoops beside a wide mouth. */
export function manta(): Creature {
  const map = skin(512, 512, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#14171c'], [0.44, '#1b1f26'], [0.52, '#c9cdd0'], [0.58, '#f4f5f4'], [1, '#fbfbfa']]);
    // shoulder patches fade out to the back
    const g = c.createLinearGradient(w * 0.16, 0, w * 0.45, 0);
    g.addColorStop(0, 'rgba(226,230,232,0.95)');
    g.addColorStop(1, 'rgba(226,230,232,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(w * 0.16, h * 0.2);
    c.lineTo(w * 0.45, h * 0.3);
    c.lineTo(w * 0.45, h * 0.46);
    c.lineTo(w * 0.16, h * 0.46);
    c.fill();
    // underneath: gill slits and the spots that tell one manta from another
    gills(s, 0.26, 0.05, 0.68, 0.86, 'rgba(60,64,70,0.85)', 5);
    const q = rng(8);
    c.fillStyle = '#16181c';
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.ellipse(w * (0.55 + 0.28 * q()), h * (0.7 + 0.28 * q()), 5 + q() * 8, 4 + q() * 5, q() * 3, 0, 7);
      c.fill();
    }
    fillCell(s, 0, [[0, '#1b1f26'], [1, '#14171c']]);
    fillCell(s, 1, [[0, '#1d222a'], [0.75, '#14171c'], [1, '#2c333c']]);
    const [x1, y1, cw, ch] = s.cell(1);
    const g1 = c.createLinearGradient(0, y1, 0, y1 + ch * 0.55);
    g1.addColorStop(0, 'rgba(220,226,230,0.75)');
    g1.addColorStop(1, 'rgba(220,226,230,0)');
    c.fillStyle = g1;
    c.fillRect(x1 + cw * 0.06, y1, cw * 0.36, ch * 0.55);
    fillCell(s, 2, [[0, '#fbfbfa'], [0.7, '#e9ebeb'], [1, '#6b737b']]);
    const [x2, y2] = s.cell(2);
    c.fillStyle = 'rgba(60,66,74,0.7)';
    c.fillRect(x2 + cw * 0.88, y2, cw * 0.12, ch);
  }, ['#050505', '#3a4048']);
  const trunk = body({
    length: 0.46,
    top: [[0, 0.03], [0.1, 0.07], [0.35, 0.115], [0.65, 0.08], [0.9, 0.03], [1, 0.018]],
    bottom: [[0, -0.03], [0.1, -0.055], [0.35, -0.08], [0.65, -0.055], [0.9, -0.022], [1, -0.014]],
    half: [[0, 0.13], [0.1, 0.18], [0.35, 0.23], [0.65, 0.16], [0.9, 0.05], [1, 0.02]],
    square: 2.6,
    rings: 12,
    sides: 14,
  });
  const wing = fin({ at: [0.05, 0, 0.2], out: [1, 0, 0], back: DOWN, sections: [[0, 0.0, 0.36, 0.085], [0.1, 0.03, 0.3, 0.055], [0.2, 0.075, 0.255, 0.034], [0.3, 0.14, 0.25, 0.02], [0.38, 0.215, 0.275, 0.01], [0.445, 0.305, 0.325, 0.003]], cell: 1, under: 2, chord: 5 }, true);
  const scoop = fin({ at: [0.066, 0.004, 0.225], out: [0.1, -0.12, 1], back: [0.35, -1, 0], sections: [[0, -0.018, 0.022, 0.014], [0.045, -0.016, 0.026, 0.01], [0.085, -0.006, 0.018, 0.004]], cell: 0, under: 0 }, true);
  const tail = fin({ at: [0, 0.002, -0.22], out: [0, 0, -1], back: [1, 0, 0], sections: [[0, -0.008, 0.008, 0.012], [0.2, -0.004, 0.004, 0.006], [0.36, -0.0015, 0.0015, 0.002]], cell: 0 });
  const back = fin({ at: [0, 0.008, -0.2], out: [0, 1, 0], back: DOWN, sections: [[0, 0, 0.035, 0.006], [0.022, 0.018, 0.038, 0.002]], cell: 0 });
  return { geometry: merged([trunk, wing, scoop, tail, back, eyes(0.08, 0.004, 0.205, 0.008, 5)]), map, swim: 'wings', size: [0.46, 0.23, 0.5], gloss: 0.4 };
}

/** Green turtle: a smooth, heart-shaped shell in olive and brown rays, a small blunt head, long front flippers. */
export function turtle(): Creature {
  const map = skin(1024, 512, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#4d4a26'], [0.4, '#5a552d'], [0.5, '#857a48'], [0.54, '#d8cb98'], [1, '#e6dcb4']]);
    const q = rng(31);
    // the plates of the shell: five along the middle (half of each here), four at the side, small ones round the rim
    const plate = (x0: number, y0: number, x1: number, y1: number, cx: number, cy: number): void => {
      c.save();
      c.beginPath();
      c.rect(w * x0, h * y0, w * (x1 - x0), h * (y1 - y0));
      c.clip();
      for (let i = 0; i < 46; i++) {
        const a = q() * 6.3;
        const len = h * 0.34;
        c.strokeStyle = ['rgba(40,32,14,0.6)', 'rgba(150,122,56,0.42)', 'rgba(72,82,34,0.6)'][i % 3];
        c.lineWidth = 3 + q() * 6;
        c.beginPath();
        c.moveTo(w * cx, h * cy);
        c.lineTo(w * cx + Math.cos(a) * len, h * cy + Math.sin(a) * len);
        c.stroke();
      }
      c.restore();
      c.strokeStyle = 'rgba(196,180,118,0.9)';
      c.lineWidth = 3.5;
      c.strokeRect(w * x0, h * y0, w * (x1 - x0), h * (y1 - y0));
    };
    for (let i = 0; i < 5; i++) plate(0.05 + i * 0.185, -0.1, 0.235 + i * 0.185, 0.14, 0.2 + i * 0.185, 0);
    for (let i = 0; i < 4; i++) plate(0.12 + i * 0.205, 0.14, 0.325 + i * 0.205, 0.385, 0.28 + i * 0.205, 0.17);
    for (let i = 0; i < 12; i++) plate(i / 12, 0.385, (i + 1) / 12, 0.5, (i + 0.8) / 12, 0.4);
    // skin: brown plates edged in cream
    const scales = (i: number, dark: string, rows: number, wide: number): void => {
      fillCell(s, i, [[0, '#b7a873'], [1, '#c2b47e']]);
      const [x0, y0, cw, ch] = s.cell(i);
      c.save();
      c.beginPath();
      c.rect(x0, y0, cw, ch);
      c.clip();
      const step = ch / rows;
      const across = cw / wide;
      for (let r = 0; r < rows; r++) for (let k = -1; k <= wide; k++) {
        c.fillStyle = dark;
        c.beginPath();
        c.roundRect(x0 + (k + (r % 2) / 2) * across + 1.5, y0 + r * step + 1.5, across - 3, step - 3, 7);
        c.fill();
      }
      c.restore();
    };
    scales(0, '#54492c', 6, 3);
    scales(1, '#54492c', 5, 5);
    scales(2, '#6a5d3c', 5, 3);
    const [x2, y2, cw, ch] = s.cell(2);
    c.fillStyle = '#efe6c2';
    c.fillRect(x2, y2, cw * 0.05, ch);
  }, ['#080806', '#3d3420']);
  const shell = body({
    length: 1,
    top: [[0, 0.01], [0.06, 0.07], [0.25, 0.165], [0.45, 0.185], [0.7, 0.13], [0.9, 0.045], [1, 0.0]],
    bottom: [[0, -0.02], [0.06, -0.055], [0.3, -0.085], [0.6, -0.08], [0.9, -0.03], [1, -0.012]],
    half: [[0, 0.09], [0.05, 0.2], [0.2, 0.355], [0.4, 0.4], [0.65, 0.33], [0.88, 0.16], [1, 0.02]],
    square: 1.75,
    rings: 16,
    sides: 16,
  });
  const head = into(body({ length: 0.36, top: [[0, 0.03], [0.1, 0.13], [0.35, 0.21], [0.6, 0.19], [1, 0.19]], bottom: [[0, -0.08], [0.1, -0.13], [0.35, -0.16], [0.7, -0.16], [1, -0.17]], half: [[0, 0.05], [0.1, 0.12], [0.35, 0.18], [0.65, 0.155], [1, 0.2]], rings: 9, sides: 10 }), 1).scale(1.12, 1.12, 1).translate(0, 0.0, 0.575);
  const front = fin({ at: [0.24, -0.02, 0.36], out: [1, -0.05, -0.12], back: DOWN, sections: [[0, 0, 0.17, 0.05], [0.16, -0.055, 0.12, 0.04], [0.33, -0.035, 0.12, 0.026], [0.5, 0.06, 0.18, 0.015], [0.64, 0.19, 0.24, 0.004]], cell: 0, chord: 4 }, true);
  const hind = fin({ at: [0.17, -0.03, -0.34], out: [0.75, -0.05, -1], back: [-0.4, 0, -1], sections: [[0, -0.07, 0.06, 0.035], [0.13, -0.09, 0.08, 0.022], [0.25, -0.05, 0.06, 0.005]], cell: 0 }, true);
  const tail = fin({ at: [0, -0.015, -0.48], out: [0, 0, -1], back: [1, 0, 0], sections: [[0, -0.03, 0.03, 0.04], [0.09, -0.005, 0.005, 0.005]], cell: 0 });
  return { geometry: merged([shell, head, front, hind, tail, eyes(0.066, 0.03, 0.672, 0.018, 6)]), map, swim: 'flippers', size: [1, 0.5, 0.34], gloss: 0.5 };
}

interface WhaleSpec {
  top: Key[];
  bottom: Key[];
  half: Key[];
  square: Key[];
  flipper: { at: [number, number, number]; droop: number; sweep: number; sections: [number, number, number, number][] };
  fluke: [number, number, number, number][];
  dorsal: { t: number; y: number; sections: [number, number, number, number][] };
  eye: [number, number, number, number];
}

function whale(o: WhaleSpec): THREE.BufferGeometry[] {
  return [
    body({ top: o.top, bottom: o.bottom, half: o.half, square: o.square, end: 0.93, rings: 26, sides: 18 }),
    fin({ at: o.flipper.at, out: [1, -o.flipper.droop, -o.flipper.sweep], back: DOWN, sections: o.flipper.sections, cell: 1, under: 2, chord: 4 }, true),
    fin({ at: [0, 0, -0.4], out: [1, 0, 0], back: DOWN, sections: o.fluke, cell: 0, under: 2, chord: 4 }, true),
    fin({ at: [0, o.dorsal.y, 0.5 - o.dorsal.t], out: [0, 1, 0], back: DOWN, sections: o.dorsal.sections, cell: 0 }),
    eyes(o.eye[0], o.eye[1], o.eye[2], o.eye[3], 5),
  ];
}

/** the grooves of the throat, from the chin to past the middle */
function grooves(s: Skin, to: number, from: number, light: string, dark: string, n: number): void {
  const { c, w, h } = s;
  for (let i = 0; i < n; i++) {
    const y = h * (from + ((1 - from) * (i + 0.5)) / n);
    const end = w * to * (1 - 0.28 * (1 - i / n));
    c.lineWidth = (h * (1 - from)) / n / 1.9;
    c.strokeStyle = i % 1 === 0 ? dark : light;
    c.beginPath();
    c.moveTo(w * 0.012, y);
    c.lineTo(end, y);
    c.stroke();
  }
}

/** Humpback whale: long white-edged flippers, knobs on the head, a low hump of a back fin, grooves under the throat. */
export function humpback(): Creature {
  const map = skin(1024, 512, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#23292f'], [0.5, '#2f373f'], [0.7, '#434c54'], [1, '#5b656c']]);
    const q = rng(14);
    // white throat
    const g = c.createLinearGradient(0, h * 0.62, 0, h * 0.8);
    g.addColorStop(0, 'rgba(226,232,232,0)');
    g.addColorStop(1, 'rgba(226,232,232,0.92)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, h * 0.62);
    c.lineTo(w * 0.42, h * 0.64);
    c.quadraticCurveTo(w * 0.58, h * 0.8, w * 0.55, h);
    c.lineTo(0, h);
    c.fill();
    grooves(s, 0.56, 0.62, '#fff', 'rgba(30,36,42,0.75)', 13);
    // the mouth line bends down below the eye
    c.strokeStyle = '#0f1316';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(0, h * 0.5);
    c.quadraticCurveTo(w * 0.1, h * 0.48, w * 0.17, h * 0.56);
    c.lineTo(w * 0.205, h * 0.64);
    c.stroke();
    // scratches and round barnacle scars
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = `rgba(200,212,216,${0.12 + q() * 0.22})`;
      c.lineWidth = 1 + q() * 1.5;
      c.beginPath();
      const [x, y] = [q() * w, q() * h * 0.7];
      if (q() < 0.5) c.arc(x, y, 3 + q() * 6, 0, 7);
      else {
        c.moveTo(x, y);
        c.lineTo(x + 30 + q() * 50, y + (q() - 0.5) * 24);
      }
      c.stroke();
    }
    fillCell(s, 0, [[0, '#2a3138'], [1, '#1d2227']]);
    fillCell(s, 1, [[0, '#2f373f'], [0.35, '#59646b'], [0.6, '#c3ccce'], [1, '#e8edec']]);
    fillCell(s, 2, [[0, '#e6ebea'], [1, '#f2f5f4']]);
    const [x2, y2, cw, ch] = s.cell(2);
    c.fillStyle = '#20262b';
    c.fillRect(x2 + cw * 0.9, y2, cw * 0.1, ch);
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.ellipse(x2 + q() * cw, y2 + q() * ch, 3 + q() * 9, 2 + q() * 4, q() * 3, 0, 7);
      c.fill();
    }
  }, ['#050505', '#3a332a']);
  // the front edge of the flipper is knobbly
  const flipper: [number, number, number, number][] = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const knob = i % 2 ? -0.005 : 0.003;
    flipper.push([0.3 * u, 0.06 * u * u + knob, 0.085 - 0.03 * u + 0.05 * u * u - (u > 0.9 ? 0.018 : 0), 0.024 * (1 - u) + 0.003]);
  }
  const parts = whale({
    top: [[0, 0.004], [0.04, 0.026], [0.14, 0.05], [0.28, 0.088], [0.42, 0.1], [0.58, 0.086], [0.72, 0.056], [0.85, 0.032], [0.93, 0.02]],
    bottom: [[0, -0.02], [0.04, -0.05], [0.14, -0.09], [0.28, -0.116], [0.42, -0.108], [0.58, -0.074], [0.72, -0.042], [0.85, -0.022], [0.93, -0.015]],
    half: [[0, 0.018], [0.04, 0.046], [0.14, 0.076], [0.28, 0.1], [0.42, 0.099], [0.58, 0.072], [0.72, 0.038], [0.85, 0.017], [0.93, 0.01]],
    square: [[0, 2.6], [0.3, 2.3], [0.6, 2], [1, 2]],
    flipper: { at: [0.075, -0.062, 0.235], droop: 0.42, sweep: 0.62, sections: flipper },
    fluke: [[0, -0.02, 0.066, 0.026], [0.018, -0.012, 0.088, 0.022], [0.06, 0.008, 0.088, 0.014], [0.11, 0.045, 0.092, 0.008], [0.165, 0.1, 0.112, 0.003]],
    dorsal: { t: 0.6, y: 0.076, sections: [[0, 0, 0.11, 0.02], [0.016, 0.03, 0.09, 0.012], [0.032, 0.07, 0.085, 0.004]] },
    eye: [0.082, -0.028, 0.315, 0.0055],
  });
  // knobs in rows along the snout and the jaw
  const knobs: [number, number, number][] = [[0, 0.03, 0.45], [0, 0.042, 0.4], [0, 0.053, 0.35], [0.028, 0.03, 0.44], [0.036, 0.04, 0.39], [0.042, 0.05, 0.34], [0.045, -0.026, 0.455], [0.058, -0.034, 0.42], [0.068, -0.04, 0.385], [0.075, -0.048, 0.35]];
  for (const [x, y, z] of knobs) for (const side of x ? [-1, 1] : [1]) {
    const g = new THREE.IcosahedronGeometry(0.0062, 1);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.12, 0.95);
    parts.push(g.translate(side * x, y, z));
  }
  return { geometry: merged(parts), map, swim: 'whale', size: [1, 0.5, 0.1], gloss: 0.45 };
}

/** Blue whale: very long and slender, a broad flat U of a head, mottled blue-grey, a tiny back fin far down the body. */
export function blueWhale(): Creature {
  const map = skin(1024, 512, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#4a6a80'], [0.5, '#58798e'], [0.75, '#7595a6'], [1, '#93aeba']]);
    const q = rng(53);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = q() < 0.55 ? `rgba(172,196,206,${0.16 + q() * 0.22})` : `rgba(44,68,84,${0.16 + q() * 0.2})`;
      c.beginPath();
      c.ellipse(w * (0.16 + 0.84 * q()), h * q() * 0.95, 4 + q() * 12, 3 + q() * 7, q() * 3, 0, 7);
      c.fill();
    }
    grooves(s, 0.6, 0.64, '#fff', 'rgba(52,76,92,0.6)', 15);
    c.strokeStyle = '#223542';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(0, h * 0.44);
    c.quadraticCurveTo(w * 0.1, h * 0.36, w * 0.175, h * 0.44);
    c.lineTo(w * 0.2, h * 0.54);
    c.stroke();
    fillCell(s, 0, [[0, '#567689'], [1, '#456374']]);
    fillCell(s, 1, [[0, '#58798e'], [0.8, '#56768a'], [1, '#8aa6b4']]);
    fillCell(s, 2, [[0, '#a9c0ca'], [1, '#c6d6dc']]);
  }, ['#050505', '#39505e']);
  const geometry = merged(whale({
    top: [[0, 0.008], [0.03, 0.02], [0.12, 0.036], [0.25, 0.056], [0.4, 0.068], [0.56, 0.064], [0.7, 0.047], [0.83, 0.03], [0.93, 0.017]],
    bottom: [[0, -0.012], [0.03, -0.032], [0.12, -0.058], [0.25, -0.076], [0.4, -0.076], [0.56, -0.056], [0.7, -0.034], [0.83, -0.02], [0.93, -0.013]],
    half: [[0, 0.03], [0.03, 0.048], [0.12, 0.064], [0.25, 0.073], [0.4, 0.072], [0.56, 0.055], [0.7, 0.033], [0.83, 0.017], [0.93, 0.009]],
    square: [[0, 3], [0.2, 2.6], [0.5, 2.1], [1, 2]],
    flipper: { at: [0.058, -0.045, 0.255], droop: 0.5, sweep: 0.8, sections: [[0, 0, 0.05, 0.016], [0.05, 0.006, 0.05, 0.012], [0.1, 0.028, 0.055, 0.007], [0.135, 0.056, 0.064, 0.002]] },
    fluke: [[0, -0.02, 0.05, 0.022], [0.016, -0.012, 0.062, 0.018], [0.05, 0.006, 0.066, 0.012], [0.09, 0.032, 0.07, 0.007], [0.128, 0.07, 0.08, 0.003]],
    dorsal: { t: 0.76, y: 0.036, sections: [[0, 0, 0.03, 0.007], [0.012, 0.016, 0.03, 0.003]] },
    eye: [0.0665, -0.012, 0.325, 0.0032],
  }));
  return { geometry, map, swim: 'whale', size: [1, 0.5, 0.073], gloss: 0.35 };
}
