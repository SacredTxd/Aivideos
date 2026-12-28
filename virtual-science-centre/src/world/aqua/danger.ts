// The three animals to look at and never touch: a blue-ringed octopus, a stonefish and a box jellyfish. The octopus
// has two skins, the brown one it wears while it is calm and the one with the blue rings, and the tank fades between
// them. One unit is the octopus's length with its arms, the stonefish's length, and the height of the jellyfish's bell.
import * as THREE from 'three';
import { rng, smooth, TAU } from '../../core/math';
import type { Creature } from './fish';
import { bell, picture, type Jelly } from './jelly';
import { body, eyes, fillCell, fin, into, merged, rays, shade, skin, tube, type Skin } from './shape';
import { waterMaterial, type Water } from './water';

type P3 = [number, number, number];

/* ---------------------------------------------------------------- the octopus */

/** the picture: mantle and head on the left half, the arms on the right */
const ARMS_FROM = 0.5;

/** brown and yellow like the rock it sits on; alarmed, paler, with blue rings in dark patches */
function octopusSkin(alarmed: boolean): THREE.CanvasTexture {
  return skin(1024, 512, (s: Skin) => {
    const { c, w, h } = s;
    shade(s, alarmed ? [[0, '#c99a3a'], [0.6, '#dcb65a'], [1, '#efd9a0']] : [[0, '#7d5f38'], [0.6, '#93754a'], [1, '#b39a6e']]);
    const r = rng(23);
    for (let i = 0; i < 620; i++) {
      c.fillStyle = i % 3 ? 'rgba(70,46,20,0.28)' : alarmed ? 'rgba(255,232,160,0.3)' : 'rgba(205,178,124,0.25)';
      c.beginPath();
      c.ellipse(r() * w, r() * h, 3 + 9 * r(), 2 + 7 * r(), r() * 3, 0, 7);
      c.fill();
    }
    const ring = (x: number, y: number, rx: number, ry: number): void => {
      c.fillStyle = alarmed ? 'rgba(58,34,14,0.92)' : 'rgba(74,50,26,0.5)';
      c.beginPath();
      c.ellipse(x, y, rx * 1.5, ry * 1.5, 0, 0, 7);
      c.fill();
      c.strokeStyle = alarmed ? '#1fb4ff' : 'rgba(110,104,92,0.45)';
      c.lineWidth = Math.min(rx, ry) * 0.44;
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, 7);
      c.stroke();
      if (!alarmed) return;
      c.strokeStyle = '#b9efff';
      c.lineWidth = Math.min(rx, ry) * 0.12;
      c.stroke();
    };
    // the mantle and the head: three rows of rings (the two sides share the picture)
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) ring((0.045 + 0.078 * i + (row % 2) * 0.036) * w, (0.17 + 0.27 * row) * h, 19, 26);
    // the arms: rings in a line down each, smaller towards the tip
    for (let i = 0; i < 9; i++) {
      const k = 1 - i / 11;
      for (const y of [0.24, 0.74]) ring((ARMS_FROM + 0.035 + 0.052 * i) * w, y * h, 10 * k + 3, 50 * k + 10);
    }
    for (const i of [0, 1, 2]) fillCell(s, i, [[0, alarmed ? '#d9b257' : '#8d7046'], [1, alarmed ? '#d9b257' : '#8d7046']]);
  }, ['#0a0a0c', alarmed ? '#e8cf86' : '#a88a58']);
}

/** Blue-ringed octopus, sitting: a pouch of a body behind the head, and eight arms spread over the rock. */
export function blueRinged(): Creature {
  const parts: THREE.BufferGeometry[] = [];
  const half = (g: THREE.BufferGeometry, from: number): THREE.BufferGeometry => {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, from + uv.getX(i) * 0.5);
    return g;
  };
  // the mantle leans back and up from the head: made along z, nose at the head's front, then tipped
  const pouch = body({
    length: 0.52,
    top: [[0, 0.06], [0.12, 0.17], [0.3, 0.17], [0.42, 0.15], [0.66, 0.25], [0.85, 0.19], [1, 0.02]],
    bottom: [[0, -0.06], [0.12, -0.15], [0.3, -0.15], [0.42, -0.12], [0.66, -0.2], [0.85, -0.14], [1, -0.01]],
    half: [[0, 0.07], [0.12, 0.18], [0.3, 0.19], [0.42, 0.16], [0.66, 0.25], [0.85, 0.17], [1, 0.01]],
    rings: 20,
    sides: 16,
  });
  pouch.rotateX(0.42).translate(0, 0.205, -0.1);
  parts.push(half(pouch, 0));
  const r = rng(8);
  for (let i = 0; i < 8; i++) {
    // out from under the head, down onto the rock, and round in a curl
    const a = ((i + 0.5) / 8) * TAU + (r() - 0.5) * 0.24;
    const curl = (i % 2 ? 1 : -1) * (0.7 + 0.5 * r());
    const pts: P3[] = [];
    let [x, z, dir] = [Math.sin(a) * 0.03, 0.03 + Math.cos(a) * 0.03, a];
    for (let k = 0; k <= 7; k++) {
      const t = k / 7;
      pts.push([x, 0.115 * (1 - smooth(0, 0.34, t)) + 0.026 + 0.03 * Math.sin(t * 5 + i) * t * (1 - t) * 2, z]);
      dir += curl * 0.52 * t * t;
      x += Math.sin(dir) * 0.082;
      z += Math.cos(dir) * 0.082;
    }
    parts.push(half(tube(pts, (t) => 0.043 * Math.pow(1 - t, 0.75) + 0.005, 9), ARMS_FROM));
  }
  // raised eyes, close to the top of the head
  parts.push(eyes(0.074, 0.268, 0.062, 0.03, 8));
  const geometry = merged(parts);
  return { geometry, map: octopusSkin(true), swim: 'rooted', size: [1, 0, 1], gloss: 0.5 };
}

/** The octopus's skin in the tank: `warn` goes from 0, brown and calm, to 1, with every ring lit. The one with the rings is the creature's own picture. */
export function octopusMaterial(water: Water, o: Creature, warn: { value: number }): { material: THREE.ShaderMaterial; calm: THREE.Texture } {
  const calm = octopusSkin(false);
  const material = waterMaterial(water, { map: o.map, swim: o.swim, size: o.size, gloss: o.gloss });
  material.uniforms.uCalm = { value: calm };
  material.uniforms.uWarn = warn;
  material.fragmentShader = material.fragmentShader.replace('base *= tx.rgb;', 'vec3 calm = texture2D(uCalm, vUv).rgb; base *= mix(calm, tx.rgb, uWarn); lit = max(tx.b - tx.r, 0.0) * uWarn;').replace('uniform sampler2D uMap;', 'uniform sampler2D uMap; uniform sampler2D uCalm; uniform float uWarn;').replace('vec3 base = vec3(1.0);', 'vec3 base = vec3(1.0); float lit = 0.0;').replace('c += base * uGlow;', 'c += base * lit * 0.5;');
  return { material, calm };
}

/* ---------------------------------------------------------------- the stonefish */

/** Hollow-cheeked stonefish: a lump with a wide mouth that opens upwards, warts and weed for a skin, and a row of spines in thick sheaths. */
export function stonefish(): Creature {
  const map = skin(1024, 512, (s) => {
    const { c, w, h } = s;
    shade(s, [[0, '#5d5244'], [0.5, '#75685a'], [1, '#948672']]);
    const r = rng(61);
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = ['rgba(48,40,32,0.5)', 'rgba(150,134,108,0.42)', 'rgba(104,74,58,0.45)', 'rgba(94,108,66,0.42)', 'rgba(150,92,84,0.3)'][Math.floor(r() * 5)];
      const k = 2 + 15 * r() * r();
      c.beginPath();
      c.ellipse(r() * w, r() * h, k, k * (0.6 + 0.5 * r()), r() * 3, 0, 7);
      c.fill();
    }
    // warts: a light top and a dark foot
    for (let i = 0; i < 260; i++) {
      const [x, y, k] = [r() * w, r() * h * 0.8, 3 + 5 * r()];
      c.fillStyle = 'rgba(34,28,22,0.6)';
      c.beginPath();
      c.arc(x + 1, y + k * 0.5, k, 0, 7);
      c.fill();
      c.fillStyle = 'rgba(176,160,132,0.7)';
      c.beginPath();
      c.arc(x, y, k * 0.75, 0, 7);
      c.fill();
    }
    // the mouth: a dark line that starts high at the snout and turns down
    c.strokeStyle = '#1d1712';
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(0, h * 0.24);
    c.quadraticCurveTo(w * 0.05, h * 0.3, w * 0.085, h * 0.62);
    c.stroke();
    fillCell(s, 0, [[0, '#6b5e4e'], [0.7, '#877860'], [1, '#c2b28e']]);
    fillCell(s, 1, [[0, '#6a5c4c'], [0.5, '#8d7e66'], [0.62, '#4a4034'], [1, '#a2937a']]);
    fillCell(s, 2, [[0, '#6a5c4c'], [0.6, '#95866c'], [0.8, '#4e4436'], [1, '#c0ae88']]);
    rays(s, 1, 'rgba(40,30,20,0.5)', 9);
    rays(s, 2, 'rgba(40,30,20,0.5)', 14);
  }, ['#0b0a08', '#7a6a50']);
  const skinOf = body({
    top: [[0, 0.09], [0.05, 0.13], [0.13, 0.155], [0.2, 0.125], [0.32, 0.2], [0.5, 0.17], [0.72, 0.09], [0.85, 0.055], [1, 0.05]],
    bottom: [[0, 0.0], [0.06, -0.07], [0.2, -0.1], [0.5, -0.1], [0.75, -0.075], [0.86, -0.05], [1, -0.05]],
    half: [[0, 0.075], [0.06, 0.135], [0.2, 0.185], [0.36, 0.18], [0.6, 0.095], [0.85, 0.032], [1, 0.014]],
    rings: 30,
    sides: 20,
    end: 0.86,
  });
  // lumps and hollows, as in the stone it lies beside
  const [p, n] = [skinOf.attributes.position, skinOf.attributes.normal];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 0.011 * (Math.sin(Math.abs(x) * 47 + z * 31) + Math.sin(y * 53 - z * 43 + 1) * 0.8) * smooth(-0.09, 0, y);
    p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k);
  }
  skinOf.computeVertexNormals();
  const parts = [skinOf];
  // thirteen spines, each in a fleshy sheath with a sharp tip; the third is the longest
  for (let i = 0; i < 13; i++) {
    const t = 0.24 + i * 0.038;
    const tall = [0.07, 0.105, 0.115, 0.105][i] ?? 0.085 - 0.0028 * i;
    const foot = 0.125 + (t < 0.32 ? (t - 0.2) * 0.6 : 0.072 - (t - 0.32) * 0.22);
    parts.push(into(tube([[0, foot - 0.02, 0.5 - t], [0, foot + tall * 0.5, 0.488 - t], [0, foot + tall, 0.466 - t]], (u) => (u > 0.8 ? 0.0055 * (1 - u) * 5 : 0.0155 - 0.0105 * u) + 0.0005, 6), 0));
  }
  parts.push(
    fin({ at: [0, 0.0, -0.33], out: [0, 1, 0], back: [0, 0, -1], sections: [[-0.075, 0.02, 0.13, 0.006], [-0.045, 0, 0.165, 0.014], [0, -0.03, 0.172, 0.02], [0.045, 0, 0.165, 0.014], [0.075, 0.02, 0.13, 0.006]], cell: 1 }),
    fin({ at: [0, -0.06, -0.06], out: [0, -0.4, -1], back: [0, 0, -1], sections: [[0, 0, 0.18, 0.012], [0.06, 0.03, 0.2, 0.004]], cell: 1 }),
    // broad breast fins, spread flat on the sand like fans
    fin({ at: [0.13, -0.03, 0.24], out: [1, 0.02, -0.35], back: [-0.25, 0, -1], sections: [[0, 0, 0.2, 0.03], [0.09, -0.03, 0.25, 0.018, 0.012], [0.165, 0, 0.23, 0.008, 0.006], [0.2, 0.05, 0.18, 0.002]], cell: 2, chord: 6 }, true),
    eyes(0.068, 0.158, 0.4, 0.014, 6),
  );
  return { geometry: merged(parts), map, swim: 'none', size: [1, 0.5, 1], gloss: 0.02 };
}

/* ---------------------------------------------------------------- the box jellyfish */

/** Box jellyfish: a clear bell with four sides, a foot at each corner, and seven banded tentacles on each foot. */
export function boxJelly(): Jelly {
  const map = picture((c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 1024, 512);
    const g = c.createRadialGradient(256, 256, 30, 256, 256, 250);
    g.addColorStop(0, '#303030');
    g.addColorStop(0.7, '#282828');
    g.addColorStop(1, '#6a6a6a');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
    // fine grains on the skin, and the stomach's pale folds in the middle
    const r = rng(77);
    for (let i = 0; i < 500; i++) {
      c.fillStyle = 'rgba(255,255,255,0.12)';
      c.fillRect(r() * 512, r() * 512, 2, 2);
    }
    c.strokeStyle = 'rgba(255,255,255,0.5)';
    c.lineWidth = 12;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      c.beginPath();
      c.arc(256 + Math.cos(a) * 60, 256 + Math.sin(a) * 60, 30, a - 1.2, a + 1.2);
      c.stroke();
    }
    // the tentacles: pale, with a darker band at every step (here: less light)
    const f = c.createLinearGradient(0, 0, 0, 512);
    f.addColorStop(0, 'rgba(255,255,255,1)');
    f.addColorStop(0.75, 'rgba(255,255,255,0.75)');
    f.addColorStop(1, 'rgba(255,255,255,0.1)');
    c.fillStyle = f;
    c.fillRect(512, 0, 512, 512);
    c.fillStyle = 'rgba(0,0,0,0.6)';
    for (let y = 0; y < 512; y += 15) c.fillRect(512, y, 512, 6);
  });
  // the bell: round when it is turned on the lathe, then pressed out to four corners
  const cup = bell([[0.001, 0.5], [0.16, 0.492], [0.3, 0.455], [0.4, 0.37], [0.435, 0.2], [0.445, -0.1], [0.455, -0.36], [0.45, -0.49], [0.4, -0.5], [0.36, -0.44], [0.385, -0.1], [0.36, 0.2], [0.24, 0.34], [0.001, 0.38]], 40);
  const p = cup.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const a = Math.atan2(z, x);
    const corner = Math.pow(Math.pow(Math.abs(Math.cos(a)), 5) + Math.pow(Math.abs(Math.sin(a)), 5), -1 / 5);
    // (the widest side to side is 0.93 of the height)
    const k = 1 + (corner - 1) * 0.72 * smooth(0.05, 0.3, Math.hypot(x, z));
    p.setX(i, x * k * 0.98);
    p.setZ(i, z * k * 0.98);
  }
  cup.computeVertexNormals();
  const parts = [cup];
  const r = rng(5);
  const lit = (t: number, round: number): [number, number] => [0.55 + 0.4 * round, 0.99 - 0.97 * t];
  for (let q = 0; q < 4; q++) {
    const a = Math.PI / 4 + (q * Math.PI) / 2;
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    const foot = (t: number): P3 => [cx * (0.5 + 0.1 * t), -0.44 - 0.2 * t, cz * (0.5 + 0.1 * t)];
    // the foot at the corner: a thick clear blade
    parts.push(tube([foot(0), foot(0.4), foot(1)], (t) => 0.05 + 0.025 * Math.sin(t * Math.PI), 8, (t, round) => [0.5 + 0.06 * round, 0.99 - 0.02 * t]));
    for (let k = 0; k < 7; k++) {
      const side = (k - 3) / 3;
      const long = 2.1 + 1.1 * r();
      const [w, ph] = [0.05 + 0.05 * r(), r() * TAU];
      const pts: P3[] = [];
      for (let j = 0; j <= 7; j++) {
        const t = j / 7;
        const out = 0.6 + 0.1 * t + 0.05 * Math.abs(side);
        pts.push([cx * out - cz * side * (0.05 + 0.13 * t) + w * Math.sin(t * 6 + ph) * t, -0.62 - long * t, cz * out + cx * side * (0.05 + 0.13 * t) + w * Math.cos(t * 5 + ph) * t]);
      }
      parts.push(tube(pts, (t) => 0.02 * (1 - 0.7 * t), 4, lit, 0.6));
    }
  }
  return { geometry: merged(parts), map };
}
