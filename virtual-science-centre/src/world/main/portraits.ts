// Six scientists on the north wall: a painted portrait of each, and a panel with who they were and something they
// said or wrote. The faces are simple stylised paintings, not likenesses (nobody knows what Ibn al-Haytham looked
// like). Every saying was looked up; where each comes from is printed under it.
import { boxCollider } from '../../core/geo';
import { TAU } from '../../core/math';
import { BODY, FONT } from '../campus/base/signs';
import type { Batches } from '../hall';
import { BRASS } from './front';
import { PORTRAITS } from './layout';
import type * as THREE from 'three';

type C = CanvasRenderingContext2D;

export interface Sitter {
  id: string;
  name: string;
  /** where and when */
  life: string;
  did: string;
  saying: string;
  source: string;
}

export const SITTERS: Sitter[] = [
  {
    id: 'ibn-al-haytham',
    name: 'Ibn al-Haytham',
    life: 'Basra and Cairo, about 965 to 1040',
    did: 'He tested ideas about light and sight with careful experiments.',
    saying: 'Truth is sought for itself.',
    source: 'Doubts Concerning Ptolemy',
  },
  {
    id: 'galileo',
    name: 'Galileo Galilei',
    life: 'Italy, 1564 to 1642',
    did: 'He timed balls rolling down slopes, studied pendulums and saw four moons beside Jupiter.',
    saying: 'Philosophy is written in this grand book, the universe … It is written in the language of mathematics.',
    source: 'The Assayer, 1623',
  },
  {
    id: 'raman',
    name: 'C. V. Raman',
    life: 'India, 1888 to 1970',
    did: 'He found that a little of the light a substance scatters changes colour. Nobel Prize in Physics, 1930.',
    saying: 'A voyage to Europe in the summer of 1921 gave me the first opportunity of observing the wonderful blue opalescence of the Mediterranean Sea.',
    source: 'Nobel lecture, 1930',
  },
  {
    id: 'wu',
    name: 'Chien-Shiung Wu',
    life: 'China and the United States, 1912 to 1997',
    did: 'Her experiment with cobalt-60 showed that beta decay does not treat left and right alike.',
    saying: 'I wonder whether the tiny atoms and nuclei, or the mathematical symbols, or the DNA molecules have any preference for either masculine or feminine treatment.',
    source: 'at a symposium in 1964',
  },
  {
    id: 'franklin',
    name: 'Rosalind Franklin',
    life: 'Britain, 1920 to 1958',
    did: 'Her X-ray pictures helped to show the shape of DNA.',
    saying: 'Science and everyday life cannot and should not be separated.',
    source: 'letter to her father, 1940',
  },
  {
    id: 'tu',
    name: 'Tu Youyou',
    life: 'China, born 1930',
    did: 'She and her team found artemisinin, a medicine for malaria. Nobel Prize in Physiology or Medicine, 2015.',
    saying: 'Every scientist dreams of doing something that can help the world.',
    source: 'quoted by UN Women, 2020',
  },
];

/** Lines of text that fit a width. */
export function wrap(c: C, text: string, width: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (c.measureText(next).width > width && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/* ---- the paintings: all in a frame 100 wide and 120 tall ---- */

interface Face {
  skin: string;
  shade: string;
  hair: string;
  brow: string;
}

const oval = (c: C, x: number, y: number, rx: number, ry: number, fill: string, turn = 0): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, TAU);
  c.fill();
};
const shape = (c: C, fill: string, draw: () => void): void => {
  c.fillStyle = fill;
  c.beginPath();
  draw();
  c.closePath();
  c.fill();
};
const stroke = (c: C, colour: string, width: number, draw: () => void): void => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  draw();
  c.stroke();
};

function ground(c: C, a: string, b: string): void {
  const g = c.createRadialGradient(38, 40, 8, 50, 60, 85);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  c.fillStyle = g;
  c.fillRect(0, 0, 100, 120);
}

/** shoulders and collar */
function shoulders(c: C, main: string, dark: string): void {
  shape(c, main, () => {
    c.moveTo(6, 122);
    c.bezierCurveTo(8, 96, 24, 90, 40, 86);
    c.lineTo(60, 86);
    c.bezierCurveTo(76, 90, 92, 96, 94, 122);
  });
  // the side away from the light
  shape(c, dark, () => {
    c.moveTo(66, 122);
    c.bezierCurveTo(68, 104, 64, 94, 60, 86);
    c.bezierCurveTo(76, 90, 92, 96, 94, 122);
  });
}

/** neck, head and features, lit from the left */
function head(c: C, f: Face, o: { glasses?: string; old?: boolean; lips?: string } = {}): void {
  shape(c, f.shade, () => {
    c.moveTo(41, 70);
    c.lineTo(41, 88);
    c.quadraticCurveTo(50, 96, 59, 88);
    c.lineTo(59, 70);
  });
  oval(c, 30.6, 53, 3.2, 5, f.shade);
  oval(c, 69.4, 53, 3.2, 5, f.shade);
  shape(c, f.skin, () => {
    c.moveTo(31, 46);
    c.bezierCurveTo(31, 24, 69, 24, 69, 46);
    c.bezierCurveTo(69, 66, 62, 80, 50, 80);
    c.bezierCurveTo(38, 80, 31, 66, 31, 46);
  });
  shape(c, f.shade, () => {
    c.moveTo(60, 30);
    c.bezierCurveTo(70, 34, 70, 46, 68.6, 52);
    c.bezierCurveTo(66, 68, 60, 79, 50, 80);
    c.bezierCurveTo(58, 74, 63, 62, 62.4, 48);
    c.bezierCurveTo(62, 40, 62, 34, 60, 30);
  });
  // eyes, brows, nose, mouth
  for (const s of [-1, 1]) {
    const x = 50 + s * 8.4;
    oval(c, x, 51.5, 3.5, 2.1, '#fbf6ec');
    oval(c, x + 0.4, 51.6, 1.75, 2, '#2c2019');
    oval(c, x - 0.2, 51, 0.5, 0.5, '#ffffff');
    stroke(c, 'rgba(50,30,22,0.75)', 0.8, () => {
      c.moveTo(x - 3.8, 50.7);
      c.quadraticCurveTo(x, 48.4, x + 3.8, 50.7);
    });
    stroke(c, f.brow, 1.7, () => {
      c.moveTo(x - 4.4, 46.4 + (s > 0 ? -0.4 : 0.4));
      c.quadraticCurveTo(x, 43.8, x + 4.4, 46.4 + (s > 0 ? 0.4 : -0.4));
    });
    if (o.old)
      stroke(c, 'rgba(90,55,40,0.4)', 0.7, () => {
        c.moveTo(x - 3, 55.6);
        c.quadraticCurveTo(x, 57, x + 3, 55.6);
      });
  }
  stroke(c, 'rgba(110,65,45,0.75)', 1.2, () => {
    c.moveTo(51.5, 52);
    c.quadraticCurveTo(54.4, 61, 52, 62.6);
    c.quadraticCurveTo(49.6, 63.8, 47.4, 62.4);
  });
  stroke(c, o.lips ?? '#9a5447', 1.7, () => {
    c.moveTo(44.4, 69.6);
    c.quadraticCurveTo(50, 73, 55.6, 69.2);
  });
  if (o.glasses)
    stroke(c, o.glasses, 1.1, () => {
      for (const s of [-1, 1]) c.roundRect(50 + s * 8.6 - 5.8, 47.2, 11.6, 9, 3.4);
      c.moveTo(47.2, 50.6);
      c.quadraticCurveTo(50, 49.2, 52.8, 50.6);
    });
}

const PAINT: Record<string, (c: C) => void> = {
  'ibn-al-haytham'(c) {
    ground(c, '#d9a55a', '#6c3b22');
    // light from a small hole in the wall, spreading across the room
    shape(c, 'rgba(255,240,190,0.55)', () => {
      c.moveTo(6, 14);
      c.lineTo(100, 46);
      c.lineTo(100, 70);
    });
    oval(c, 6, 14, 2.2, 2.2, '#fff6d8');
    shoulders(c, '#2f6b52', '#1f4c3a');
    head(c, { skin: '#c98f62', shade: '#a86f47', hair: '#2a1d16', brow: '#2a1d16' });
    shape(c, '#3a2a20', () => {
      c.moveTo(31.5, 56);
      c.bezierCurveTo(32, 78, 40, 92, 50, 93);
      c.bezierCurveTo(60, 92, 68, 78, 68.5, 56);
      c.bezierCurveTo(66, 66, 60, 65, 50, 65.4);
      c.bezierCurveTo(40, 65, 34, 66, 31.5, 56);
    });
    stroke(c, '#b56a58', 1.7, () => {
      c.moveTo(45.4, 70);
      c.quadraticCurveTo(50, 72, 54.6, 69.8);
    });
    // the turban
    shape(c, '#f1e6cf', () => {
      c.moveTo(27, 42);
      c.bezierCurveTo(20, 14, 42, 8, 52, 10);
      c.bezierCurveTo(72, 10, 80, 24, 73, 42);
      c.bezierCurveTo(60, 32, 40, 32, 27, 42);
    });
    for (const d of [0, 7, 14])
      stroke(c, 'rgba(150,120,80,0.6)', 1.1, () => {
        c.moveTo(27 + d * 0.5, 38 - d);
        c.bezierCurveTo(44, 24 - d, 62, 30 - d * 0.7, 73, 38 - d * 0.8);
      });
  },
  galileo(c) {
    ground(c, '#54627e', '#161d33');
    // Jupiter and its four moons in a row
    oval(c, 78, 20, 6.4, 6, '#e6c08f');
    stroke(c, 'rgba(140,90,55,0.8)', 1.2, () => {
      c.moveTo(72.4, 18);
      c.lineTo(83.6, 18);
      c.moveTo(72.2, 22.4);
      c.lineTo(83.8, 22.4);
    });
    for (const x of [62, 67.6, 89, 95]) oval(c, x, 20.4, 1.1, 1.1, '#fff8e2');
    shoulders(c, '#3b2c2a', '#241a1a');
    head(c, { skin: '#dcae88', shade: '#bd8762', hair: '#8f867c', brow: '#7d746a' }, { old: true });
    shape(c, '#f3eee2', () => {
      c.moveTo(35, 88);
      c.quadraticCurveTo(50, 100, 65, 88);
      c.lineTo(69, 95);
      c.quadraticCurveTo(50, 109, 31, 95);
    });
    // a full grey beard and thin hair at the sides of a high forehead
    shape(c, '#a79f94', () => {
      c.moveTo(31.4, 55);
      c.bezierCurveTo(30, 82, 40, 99, 50, 99);
      c.bezierCurveTo(60, 99, 70, 82, 68.6, 55);
      c.bezierCurveTo(66, 66, 60, 64.4, 50, 65);
      c.bezierCurveTo(40, 64.4, 34, 66, 31.4, 55);
    });
    for (const s of [-1, 1])
      shape(c, '#8f867c', () => {
        c.moveTo(50 + s * 19, 56);
        c.bezierCurveTo(50 + s * 24, 46, 50 + s * 21, 32, 50 + s * 12, 28.6);
        c.bezierCurveTo(50 + s * 17, 36, 50 + s * 18, 44, 50 + s * 19, 56);
      });
    stroke(c, '#a5614f', 1.7, () => {
      c.moveTo(45.4, 70);
      c.quadraticCurveTo(50, 72, 54.6, 69.8);
    });
  },
  raman(c) {
    ground(c, '#7cc3d8', '#0f5c86');
    // the blue sea he wrote about
    for (let i = 0; i < 6; i++)
      stroke(c, `rgba(225,248,255,${0.5 - i * 0.05})`, 1.4, () => {
        const y = 62 + i * 7;
        c.moveTo(-4, y);
        for (let x = -4; x < 104; x += 18) c.quadraticCurveTo(x + 9, y - 5, x + 18, y);
      });
    shoulders(c, '#343a45', '#20242c');
    head(c, { skin: '#a9714b', shade: '#875534', hair: '#1d1613', brow: '#1d1613' });
    shape(c, '#f6f2e8', () => {
      c.moveTo(42, 87);
      c.lineTo(50, 99);
      c.lineTo(58, 87);
      c.lineTo(63, 92);
      c.lineTo(50, 112);
      c.lineTo(37, 92);
    });
    shape(c, '#8d2f36', () => {
      c.moveTo(47.6, 98);
      c.lineTo(52.4, 98);
      c.lineTo(54, 122);
      c.lineTo(46, 122);
    });
    shape(c, '#1d1613', () => {
      c.moveTo(43.6, 67.4);
      c.quadraticCurveTo(50, 62.8, 56.4, 67.4);
      c.quadraticCurveTo(50, 67.6, 43.6, 67.4);
    });
    // his turban
    shape(c, '#f4ecd8', () => {
      c.moveTo(28, 41);
      c.bezierCurveTo(24, 18, 40, 11, 52, 13);
      c.bezierCurveTo(70, 13, 78, 24, 72, 41);
      c.bezierCurveTo(60, 30, 40, 31, 28, 41);
    });
    stroke(c, '#c99a3b', 1.8, () => {
      c.moveTo(29, 36);
      c.bezierCurveTo(42, 23, 60, 23, 71.6, 36);
    });
    for (const d of [6, 12])
      stroke(c, 'rgba(150,125,85,0.55)', 1, () => {
        c.moveTo(30 + d * 0.5, 34 - d);
        c.bezierCurveTo(44, 20 - d * 0.7, 60, 22 - d * 0.6, 71, 33 - d);
      });
  },
  wu(c) {
    ground(c, '#d98a8a', '#6e2141');
    // an atom, as such pictures draw it
    for (const a of [0, TAU / 6, TAU / 3])
      stroke(c, 'rgba(255,232,210,0.6)', 0.9, () => c.ellipse(80, 25, 14, 4.6, a, 0, TAU));
    oval(c, 80, 25, 2.4, 2.4, '#ffe9b0');
    // hair behind, drawn back into a bun
    oval(c, 50, 21, 10, 8, '#17120f');
    oval(c, 50, 43, 22.4, 22, '#1d1714');
    shoulders(c, '#26559a', '#183a70');
    head(c, { skin: '#ecc39c', shade: '#cf9c73', hair: '#1d1714', brow: '#241b17' }, { lips: '#b2413f' });
    shape(c, '#1d1714', () => {
      c.moveTo(30.4, 50);
      c.bezierCurveTo(27, 22, 73, 22, 69.6, 50);
      c.bezierCurveTo(68, 38, 61, 33.6, 47, 33.4);
      c.bezierCurveTo(38, 34, 32, 40, 30.4, 50);
    });
    // the high collar of a cheongsam, with its knot
    shape(c, '#1f498a', () => {
      c.moveTo(38.6, 81);
      c.quadraticCurveTo(50, 90, 61.4, 81);
      c.lineTo(63, 90);
      c.quadraticCurveTo(50, 100, 37, 90);
    });
    stroke(c, '#f2cf6a', 1.3, () => {
      c.moveTo(50, 88);
      c.quadraticCurveTo(58, 96, 66, 99);
    });
    oval(c, 51, 90, 1.7, 1.7, '#f2cf6a');
  },
  franklin(c) {
    ground(c, '#9fb0a5', '#33473f');
    // the cross that a helix leaves on an X-ray film
    oval(c, 80, 26, 15, 15, '#151a1a');
    for (const [ax, ay] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
      for (let i = 1; i <= 4; i++) oval(c, 80 + ax * i * 2.1, 26 + ay * i * 2.7, 1.9 - i * 0.22, 0.95, `rgba(235,240,235,${0.95 - i * 0.14})`, ax * ay * 0.5);
    oval(c, 80, 26, 2, 2, '#e9eeea');
    oval(c, 50, 47, 24.5, 25, '#2b1d16');
    shoulders(c, '#7a3040', '#551f2c');
    head(c, { skin: '#f0cdb0', shade: '#d3a282', hair: '#2b1d16', brow: '#3a271d' }, { lips: '#b04a45' });
    // short dark hair with a side parting
    shape(c, '#2b1d16', () => {
      c.moveTo(29.6, 60);
      c.bezierCurveTo(22, 22, 48, 16, 58, 22);
      c.bezierCurveTo(78, 24, 78, 46, 70.4, 61);
      c.bezierCurveTo(70, 46, 66, 38, 58, 33);
      c.bezierCurveTo(48, 40, 36, 40, 33, 46);
      c.bezierCurveTo(31.4, 50, 31, 56, 29.6, 60);
    });
    for (const s of [-1, 1])
      shape(c, '#f4efe4', () => {
        c.moveTo(50, 98);
        c.lineTo(50 + s * 10, 84);
        c.lineTo(50 + s * 17, 92);
        c.lineTo(50 + s * 9, 104);
      });
  },
  tu(c) {
    ground(c, '#cfe0a2', '#4c7a35');
    // sprigs of the plant the medicine came from
    for (const [x, y, s] of [[14, 40, 1], [86, 34, -1]] as const) {
      stroke(c, '#2f5a22', 1.3, () => {
        c.moveTo(x, y + 34);
        c.quadraticCurveTo(x + s * 2, y + 10, x, y - 18);
      });
      for (let i = 0; i < 7; i++)
        for (const side of [-1, 1]) oval(c, x + side * (7.6 - i * 0.7), y + 24 - i * 6.4, 6.6 - i * 0.6, 1.5, i % 2 ? '#3f7a2c' : '#57943a', side * -0.6);
    }
    oval(c, 50, 42, 22, 21, '#2a2524');
    shoulders(c, '#f3f4f1', '#cfd6d6');
    head(c, { skin: '#edc6a0', shade: '#cf9f77', hair: '#2a2524', brow: '#3b322f' }, { glasses: '#3a2f2a', old: true, lips: '#b0564c' });
    // short wavy hair
    shape(c, '#2a2524', () => {
      c.moveTo(29.4, 52);
      c.bezierCurveTo(22, 40, 27, 24, 38, 22);
      c.bezierCurveTo(44, 15, 58, 16, 63, 22);
      c.bezierCurveTo(74, 25, 77, 40, 70.6, 52);
      c.bezierCurveTo(69, 42, 66, 37, 60, 35);
      c.bezierCurveTo(54, 38, 48, 33, 42, 36);
      c.bezierCurveTo(35, 36, 31, 43, 29.4, 52);
    });
    shape(c, '#8fb7c9', () => {
      c.moveTo(42, 88);
      c.lineTo(50, 102);
      c.lineTo(58, 88);
      c.quadraticCurveTo(50, 95, 42, 88);
    });
    for (const s of [-1, 1])
      stroke(c, '#b9c2c2', 1.4, () => {
        c.moveTo(50 + s * 9, 87);
        c.lineTo(50 + s * 15, 101);
        c.lineTo(50 + s * 2, 122);
      });
  },
};

export function drawPortrait(id: string, c: C, w: number, h: number): void {
  c.save();
  c.scale(w / 100, h / 120);
  PAINT[id](c);
  // a little of the canvas and the brush
  c.globalAlpha = 0.05;
  for (let i = 0; i < 60; i++) {
    c.fillStyle = i % 2 ? '#ffffff' : '#000000';
    c.fillRect((i * 37) % 100, (i * 53) % 120, 22, 1.1);
  }
  c.restore();
}

/** The panel under a portrait. */
function drawPanel(s: Sitter, c: C, w: number, h: number): void {
  c.fillStyle = '#efe7d5';
  c.fillRect(0, 0, w, h);
  const m = w * 0.055;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#1b2768';
  c.font = `800 ${w * 0.083}px ${FONT}`;
  c.fillText(s.name, m, h * 0.13);
  c.fillStyle = '#333b4a';
  c.font = `700 ${w * 0.043}px ${BODY}`;
  c.fillText(s.life, m, h * 0.205);
  let y = h * 0.3;
  c.fillStyle = '#14213a';
  c.font = `600 ${w * 0.0475}px ${BODY}`;
  for (const line of wrap(c, s.did, w - m * 2)) {
    c.fillText(line, m, y);
    y += w * 0.059;
  }
  // the saying, as large as the room left for it allows
  const top = y + w * 0.012;
  const room = h * 0.9 - top;
  let size = w * 0.068;
  let lines: string[];
  do {
    size -= 0.5;
    c.font = `700 ${size}px ${BODY}`;
    lines = wrap(c, `“${s.saying}”`, w - m * 2.6);
  } while (lines.length * size * 1.2 > room && size > 10);
  c.fillStyle = BRASS_INK;
  c.fillRect(m, top - w * 0.004, w * 0.012, lines.length * size * 1.2 + w * 0.012);
  c.fillStyle = '#1b2768';
  lines.forEach((line, i) => c.fillText(line, m * 1.7, top + size * (0.95 + i * 1.2)));
  c.fillStyle = '#333b4a';
  c.font = `700 ${w * 0.038}px ${BODY}`;
  c.fillText(s.source, m * 1.7, h * 0.955);
}
const BRASS_INK = '#c79a45';

export function buildPortraits(k: Batches, colliders: THREE.BufferGeometry[]): void {
  SITTERS.forEach((s, i) => {
    const x = PORTRAITS.xs[i];
    const z = PORTRAITS.z;
    const [w, h] = [1.3, 1.56];
    const y = 2.98;
    for (const e of [-1, 1]) {
      k.timber.box(0.09, h + 0.18, 0.07, x + e * (w / 2 + 0.045), y, z + 0.05, 0x7a4c2a, 0, 'turn');
      k.timber.box(w, 0.09, 0.07, x, y + e * (h / 2 + 0.045), z + 0.05, 0x7a4c2a);
      k.steel.box(0.016, h + 0.02, 0.075, x + e * (w / 2 + 0.002), y, z + 0.05, BRASS);
      k.steel.box(w, 0.016, 0.075, x, y + e * (h / 2 + 0.002), z + 0.05, BRASS);
    }
    k.plates.add(w, h, [x, y, z + 0.045], (c, cw, ch) => drawPortrait(s.id, c, cw, ch), { px: 290 });
    // a little lamp over each
    k.steel.box(0.03, 0.03, 0.26, x, y + h / 2 + 0.2, z + 0.13, BRASS);
    k.steel.box(0.62, 0.05, 0.06, x, y + h / 2 + 0.19, z + 0.27, BRASS);
    k.lamp.box(0.56, 0.012, 0.04, x, y + h / 2 + 0.16, z + 0.27, 0xfff3d8);
    // the panel, tipped back a little on a rail
    k.paint.box(1.42, 1.02, 0.03, x, 1.46, z + 0.055, 0x24346e);
    k.plates.add(1.36, 0.96, [x, 1.46, z + 0.074], (c, cw, ch) => drawPanel(s, c, cw, ch), { px: 470 });
  });
  colliders.push(boxCollider(PORTRAITS.xs[1], 1.5, PORTRAITS.z + 0.05, 5.6, 3, 0.1), boxCollider(PORTRAITS.xs[4], 1.5, PORTRAITS.z + 0.05, 5.6, 3, 0.1));
}
