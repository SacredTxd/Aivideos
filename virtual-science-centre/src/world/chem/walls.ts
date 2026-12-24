// What hangs on the walls of the laboratory: eight chemists at eye level where the long walls are free, line drawings of
// apparatus between the high windows, posters of chemistry above the shelves, the gas tests and the front windows, and
// four signs out of doors, towards the court and by the doors onto the yard.
//
// All the indoor pictures are one texture and one draw call. Their frames go to the laboratory's shared timber, and the
// outdoor ones to the plates of the grounds. A portrait can be pressed: it opens the page `chem-people` at its chemist.
import * as THREE from 'three';
import type { Host, Interactable, QualityName } from '../../core/types';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import { type Batches, Plates } from '../hall';
import { ZH } from '../tcm/signs';
import { LAB } from './layout';
import { looked, paintPortrait, PEOPLE, personOf, PORTRAIT, type PersonId } from './people';
import { drawApparatus, drawHazards, drawIons, drawMole, drawMolecules, drawScale, drawStates, FRIEZE, wrap } from './posters';

type C = CanvasRenderingContext2D;
type Draw = (c: C, w: number, h: number) => void;

const OAK = 0x7a5433;
const INK = '#1f2536';
const VIOLET = HALL_COLOURS.chem.main;

/** size of a portrait with its label, and the height of its middle above the floor */
export const CARD = { w: 1.18, h: 1.96, y: 1.9 } as const;
/**
 * Where the eight portraits hang, in four pairs: `x` is the wall (-1 west, 1 east) and `z` the middle of the card. They
 * take the stretches of the two long walls where neither a station nor a shelf stands.
 */
export const HUNG: readonly { id: PersonId; x: -1 | 1; z: number }[] = [
  { id: 'lavoisier', x: -1, z: -60.7 },
  { id: 'mendeleev', x: -1, z: -59.3 },
  { id: 'ball', x: 1, z: -60.7 },
  { id: 'curie', x: 1, z: -59.3 },
  { id: 'hou', x: -1, z: -74.1 },
  { id: 'hodgkin', x: -1, z: -72.7 },
  { id: 'zewail', x: 1, z: -74.1 },
  { id: 'franklin', x: 1, z: -72.7 },
];

/** A portrait with its label: the painting, the name and the years, what they did, and a saying or a fact. */
export function drawCard(c: C, w: number, h: number, id: PersonId): void {
  const p = personOf(id);
  c.fillStyle = '#faf6ec';
  c.fillRect(0, 0, w, h);
  const m = w * 0.05;
  const pw = w - m * 2;
  const ph = pw / PORTRAIT;
  c.save();
  c.translate(m, m);
  paintPortrait(c, id, pw, ph);
  c.restore();
  c.strokeStyle = '#b79a5b';
  c.lineWidth = w * 0.008;
  c.strokeRect(m, m, pw, ph);
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  let y = m + ph + w * 0.105;
  c.fillStyle = INK;
  let size = w * 0.088;
  c.font = `800 ${size}px ${FONT}`;
  const room = pw * (p.written ? 0.68 : 1);
  size *= Math.min(1, room / c.measureText(p.name).width);
  c.font = `800 ${size}px ${FONT}`;
  c.fillText(p.name, m, y);
  if (p.written) {
    c.textAlign = 'right';
    c.font = `700 ${w * 0.08}px ${ZH}`;
    c.fillText(p.written, w - m, y);
    c.textAlign = 'left';
  }
  y += w * 0.066;
  c.fillStyle = VIOLET;
  c.font = `700 ${w * 0.05}px ${BODY}`;
  c.fillText(p.years, m, y, pw);
  y += w * 0.074;
  c.fillStyle = INK;
  c.font = `600 ${w * 0.053}px ${BODY}`;
  for (const l of wrap(c, p.line, pw)) {
    c.fillText(l, m, y);
    y += w * 0.061;
  }
  y += w * 0.02;
  c.fillStyle = '#5a4a2c';
  c.font = `${p.saying.from ? 'italic ' : ''}600 ${w * 0.049}px ${BODY}`;
  for (const l of wrap(c, p.saying.from ? `“${p.saying.text}”` : p.saying.text, pw)) {
    c.fillText(l, m, y);
    y += w * 0.057;
  }
}

/** A saying or a fact in large letters, with the portrait of whoever it is about beside it. */
function drawWords(c: C, w: number, h: number, id: PersonId): void {
  const p = personOf(id);
  const g = c.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, HALL_COLOURS.chem.dark);
  g.addColorStop(1, VIOLET);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const m = h * 0.08;
  const ph = h - m * 2;
  const pw = ph * PORTRAIT;
  c.save();
  c.translate(m, m);
  paintPortrait(c, id, pw, ph);
  c.restore();
  c.strokeStyle = '#e8d6a0';
  c.lineWidth = h * 0.012;
  c.strokeRect(m, m, pw, ph);
  const x = m * 2.2 + pw;
  const tw = w - x - m * 1.4;
  const text = p.saying.from ? `“${p.saying.text}”` : p.line;
  // as large as still leaves room for the name
  let size = h * 0.24;
  let rows: string[] = [];
  for (; size > h * 0.06; size *= 0.94) {
    c.font = `700 ${size}px ${BODY}`;
    rows = wrap(c, text, tw);
    if (rows.length * size * 1.16 < h * 0.6 && rows.every((r) => c.measureText(r).width <= tw)) break;
  }
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#ffffff';
  const nameSize = Math.min(h * 0.12, size * 0.8);
  let y = (h - rows.length * size * 1.16 - nameSize * 1.5) / 2 + size * 0.86;
  for (const r of rows) {
    c.fillText(r, x, y);
    y += size * 1.16;
  }
  c.fillStyle = HALL_COLOURS.chem.light;
  c.font = `800 ${nameSize}px ${FONT}`;
  c.fillText(p.name, x, y + nameSize * 0.45, tw);
}

/** All eight faces, to say what is on the walls inside. */
function drawEight(c: C, w: number, h: number): void {
  c.fillStyle = HALL_COLOURS.chem.dark;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = `800 ${w * 0.115}px ${FONT}`;
  c.fillText('Eight portraits', w / 2, w * 0.15, w * 0.92);
  c.font = `600 ${w * 0.068}px ${BODY}`;
  c.fillText('on the walls inside', w / 2, w * 0.245, w * 0.92);
  const top = w * 0.31;
  const gap = w * 0.03;
  const ph = (h - top - gap * 4) / 4;
  const pw = Math.min(ph * PORTRAIT, (w - gap * 3) / 2);
  const x0 = (w - pw * 2 - gap) / 2;
  PEOPLE.forEach((p, i) => {
    c.save();
    c.translate(x0 + (i % 2) * (pw + gap), top + Math.floor(i / 2) * (ph + gap));
    paintPortrait(c, p.id, pw, pw / PORTRAIT);
    c.restore();
  });
}

const EAST = Math.PI / 2;

/** A picture on a wall: `at` is its middle on the wall's face, `yaw` the way it faces. The frame is one board behind it. */
function hang(b: Batches, plates: Plates, w: number, h: number, at: [number, number, number], yaw: number, px: number, draw: Draw, frame = OAK, edge = 0.05): void {
  const [x, y, z] = at;
  const [nx, nz] = [Math.sin(yaw), Math.cos(yaw)];
  const across = Math.abs(nx) > 0.5;
  const d = 0.035;
  b.timber.box(across ? d : w + edge * 2, h + edge * 2, across ? w + edge * 2 : d, x + (nx * d) / 2, y, z + (nz * d) / 2, frame);
  plates.add(w, h, [x + nx * (d + 0.004), y, z + nz * (d + 0.004)], draw, { ry: yaw, px });
}

export interface Walls {
  /** the indoor pictures */
  mesh: THREE.Mesh;
  interactables: Interactable[];
  attach(host: Host): void;
}

/** The pictures in the laboratory. `b` takes their frames. */
export function hangInside(b: Batches, quality: QualityName): Walls {
  // the texture is 2048 px wide at high quality, and smaller where the graphics have less room
  const k = quality === 'high' ? 1 : quality === 'medium' ? 0.75 : 0.5;
  const plates = new Plates('chem-walls', 2048 * k);
  const put = (w: number, h: number, at: [number, number, number], yaw: number, px: number, draw: Draw, edge?: number): void => hang(b, plates, w, h, at, yaw, px * k, draw, OAK, edge);

  /* ---- eye level, on the long walls: the chemists ---- */
  for (const p of HUNG) put(CARD.w, CARD.h, [p.x < 0 ? LAB.minX : LAB.maxX, CARD.y, p.z], p.x < 0 ? EAST : -EAST, 344, (c, w, h) => drawCard(c, w, h, p.id));

  /* ---- between the high windows of the long walls: the apparatus ---- */
  FRIEZE.forEach((items, i) => {
    const west = i < 3;
    put(0.76, 1.6, [west ? LAB.minX : LAB.maxX, 4.06, [-63.8, -69, -74.2][i % 3]], west ? EAST : -EAST, 268, (c, w, h) => drawApparatus(c, w, h, items), 0.03);
  });

  /* ---- the north wall, which the student sees on the way in: over the gas tests, and over the shelves ---- */
  put(3.3, 1.84, [-2.05, 3.92, LAB.minZ], 0, 300, drawMolecules);
  put(2.66, 2.16, [7.86, 3.72, LAB.minZ], 0, 384, drawHazards);
  put(2.66, 2.16, [10.72, 3.72, LAB.minZ], 0, 384, drawIons);

  /* ---- the south wall, over the front windows ---- */
  put(6.9, 1.58, [-2.95, 4.04, LAB.maxZ], Math.PI, 296, drawScale);
  put(6.9, 1.58, [8.95, 4.04, LAB.maxZ], Math.PI, 296, drawStates);

  const mesh = plates.build()!;
  let host: Host | null = null;
  return {
    mesh,
    interactables: HUNG.map((p): Interactable => ({
      id: `chem-person-${p.id}`,
      kind: 'use',
      position: new THREE.Vector3(p.x < 0 ? LAB.minX + 0.9 : LAB.maxX - 0.9, 0, p.z),
      radius: 1.5,
      prompt: `Read about ${personOf(p.id).name}`,
      onInteract() {
        looked.person = p.id;
        host?.sound('open');
        host?.open('chem-people');
      },
    })),
    attach(h) {
      host = h;
    },
  };
}

/** The signs on the outside of the laboratory: two sayings over the front windows, two tall sheets at the corners, two by the yard doors. */
export function hangOutside(b: Batches): void {
  const [south, north] = [LAB.maxZ + LAB.wall, LAB.minZ - LAB.wall];
  const dark = 0x33287a;
  hang(b, b.plates, 5.3, 1.02, [-3.05, 3.74, south], 0, 184, (c, w, h) => drawWords(c, w, h, 'hodgkin'), dark);
  hang(b, b.plates, 5.3, 1.02, [9.05, 3.74, south], 0, 184, (c, w, h) => drawWords(c, w, h, 'curie'), dark);
  hang(b, b.plates, 0.98, 1.72, [-6.38, 1.95, south], 0, 400, drawMole, dark, 0.04);
  hang(b, b.plates, 0.98, 1.72, [12.4, 1.95, south], 0, 400, drawEight, dark, 0.04);
  hang(b, b.plates, 3.2, 1.5, [-5.05, 2.1, north], Math.PI, 312, (c, w, h) => drawWords(c, w, h, 'hou'), dark);
  hang(b, b.plates, 3.2, 1.5, [11.05, 2.1, north], Math.PI, 312, (c, w, h) => drawWords(c, w, h, 'franklin'), dark);
}
