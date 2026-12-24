// The signs along the two ways and in the garden: a name, and what the part does in one plain line. They stand
// beside the way on the rims of the organs, printed on both faces, so that they read from either direction.
import * as THREE from 'three';
import { cylinderCollider, place } from '../../core/geo';
import { BODY, FONT } from '../campus/base/signs';
import type { Batches, Plates } from '../hall';
import { east, north, UPPER } from './layout';

/** the colour of each system's signs */
const FOOD = '#8a4316';
const AIR = '#1f6379';
const BLOOD = '#9c1f33';
const ROSE = '#b02e55';
const NOTE = '#4a4a55';

export interface Sign {
  b: number;
  v: number;
  /** height of the floor the visitor stands on */
  y?: number;
  /** the way the front looks: 0 south, π/2 east, π north, −π/2 west */
  yaw: number;
  title: string;
  text?: string;
  colour: string;
  w?: number;
  h?: number;
  /** metres from the visitor's floor to the middle of the board */
  up?: number;
  /** what the back says, if not the same; null where the back is against a wall or nobody gets behind it: plain paint */
  back?: { title: string; text?: string; colour?: string } | null;
  /** foot of the post, if it does not stand on the filling between the organs */
  foot?: number;
  /** half the distance between the two posts, if they do not stand near the ends of the board */
  posts?: number;
  /** no post: the board is fixed to something */
  hung?: boolean;
}

/** a sign at the end of a way hangs this high, above the camera of a visitor who walks away from it */
const OVER = 3.75;

const [S, E, N, WEST] = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

/** every sign inside the body */
export const INSIDE: Sign[] = [
  /* way 1, the food */
  { b: -4.15, v: 49.6, yaw: S, up: 2.6, title: 'Mouth', text: 'Teeth cut and grind food. Saliva holds amylase, which starts to digest starch.', colour: FOOD },
  { b: 4.15, v: 49.6, yaw: S, up: 2.6, title: 'Salivary glands', text: 'Make saliva. A duct carries it into the mouth.', colour: FOOD, w: 2.0, h: 0.86 },
  { b: 4.75, v: 55.6, yaw: S, up: 2.45, posts: 0.55, title: 'Oesophagus  ↑', text: 'Pushes food to the stomach by peristalsis.', colour: FOOD, back: { title: 'Oesophagus', text: 'Pushes food to the stomach by peristalsis.' } },
  { b: -4.75, v: 55.6, yaw: S, up: 2.45, posts: 0.55, title: '↑  Windpipe (trachea)', text: 'Carries air to and from the lungs. Rings of cartilage keep it open.', colour: AIR, back: { title: 'Windpipe (trachea)', text: 'Carries air to and from the lungs. Rings of cartilage keep it open.' } },
  { b: 0, v: 55.75, yaw: S, up: OVER, title: 'Epiglottis', text: 'Covers the opening of the trachea during swallowing. In a real body the oesophagus lies behind the trachea, not beside it.', colour: NOTE, w: 1.75, h: 1.2, posts: 0.25 },
  { b: 11.75, v: 83.25, y: UPPER, up: OVER, yaw: WEST, title: 'Stomach', text: 'Its muscular wall churns food. Gastric juice holds hydrochloric acid and protease.', colour: FOOD, w: 2.6, h: 1.1 },
  // (beside the enzyme station, not behind it, where its board would cover the words)
  { b: -5.5, v: 86.4, y: UPPER, up: 3.15, yaw: 0.8, title: 'Small intestine: duodenum', text: 'Bile and pancreatic juice arrive here. Enzymes finish digesting the food.', colour: FOOD, w: 2.6 },
  { b: -5.6, v: 79.1, y: UPPER, up: 2.55, yaw: 1.2, title: 'Liver', text: 'Makes bile, which emulsifies fats.', colour: FOOD, w: 2.0, h: 0.82, foot: 2.6 },
  { b: -6.35, v: 82.0, y: UPPER, up: 2.95, yaw: 2.0, title: 'Gall bladder', text: 'Stores bile.', colour: '#3f6f2c', w: 1.25, h: 0.5, foot: 3.6 },
  { b: -4.7, v: 80.7, y: UPPER, up: 2.65, yaw: N, title: 'Pancreas', text: 'Makes pancreatic juice with amylase, protease and lipase.', colour: FOOD, w: 2.1, h: 0.9 },
  { b: 8.25, v: 90.35, y: 1.5, up: OVER, yaw: WEST, title: 'Small intestine', text: 'Its villi give it a large surface, where digested food is absorbed.', colour: FOOD, w: 2.1 },
  { b: -12.2, v: 91.1, yaw: 1.85, up: OVER, title: 'Large intestine', text: 'Absorbs water and mineral salts. Follow it up, across and down.', colour: FOOD },
  { b: -7.1, v: 98.45, yaw: S, up: OVER, title: 'Appendix', text: 'A small pouch. It takes no part in digestion in humans.', colour: FOOD, w: 2.1, h: 0.86 },
  // on the wall under the stomach, whose face is at v = 86.12
  { b: 3.2, v: 86.23, yaw: N, up: 2.6, title: '←  Large intestine', text: 'Its pouches squeeze what is left along.', colour: FOOD, w: 2.0, h: 0.8, hung: true, back: null },
  { b: -2.0, v: 95.75, yaw: E, up: 2.95, title: 'Rectum', text: 'Stores faeces.', colour: FOOD, w: 1.3, h: 0.72 },
  { b: 0, v: 100.35, yaw: S, up: 3.62, title: 'Anus', text: 'Faeces leave the body here. This is egestion.', colour: FOOD, w: 2.3, h: 0.86, hung: true, back: { title: 'Way out', text: 'The way in is at the mouth, at the other end.', colour: ROSE } },
  /* way 1, the air */
  // (straight ahead in the windpipe, and clear of the oesophagus, whose base rises beside it from b = -0.05)
  { b: -2.0, v: 67.6, yaw: S, up: OVER, title: '←  Bronchi  →', text: 'The windpipe splits into two bronchi, one for each lung.', colour: AIR, w: 2.0, back: null },
  { b: -11.75, v: 67.6, yaw: E, up: OVER, title: 'Bronchioles', text: 'Fine branches of the bronchi. They end in air sacs, the alveoli.', colour: AIR },
  { b: -10.75, v: 75.95, yaw: 0.6, up: OVER, title: 'Alveoli (air sacs)', text: 'Oxygen diffuses into the blood here, and carbon dioxide diffuses out.', colour: AIR, w: 2.5 },
  /* way 2, the heart */
  { b: 10.35, v: 69.05, yaw: S, title: '←  Pulmonary vein', text: 'Carries oxygenated blood from the lung to the left atrium.', colour: BLOOD, back: { title: 'Pulmonary vein  →', text: 'Carries oxygenated blood from the lung to the left atrium.' } },
  // (high enough to read over the clock of the challenge post)
  { b: 10.0, v: 75.0, yaw: S, up: 3.05, title: 'Left atrium', text: 'Receives oxygenated blood from the lungs.', colour: BLOOD, w: 1.9, h: 0.86, back: { title: 'Left ventricle', text: 'Pumps blood into the aorta, to the whole body.' } },
  { b: 0.72, v: 73.2, yaw: E, up: 4.4, posts: 0.5, title: 'Right atrium', text: 'Receives deoxygenated blood from the body.', colour: '#27498f', w: 1.9, h: 0.86 },
  { b: 0.35, v: 77.9, yaw: E, title: 'Right ventricle', text: 'Pumps deoxygenated blood to the lungs.', colour: '#27498f', w: 1.9, h: 0.86, back: null },
  { b: 5.6, v: 74.35, yaw: S, up: 2.02, title: "Visitors' gap", text: 'In a healthy heart this wall is closed.', colour: NOTE, w: 1.5, h: 0.62, back: null },
  { b: 10.2, v: 80.12, yaw: S, up: 3.2, title: 'Aorta', text: 'Oxygenated blood leaves the heart here.', colour: BLOOD, w: 2.0, h: 0.78, hung: true, back: null },
];

/** the signs outside */
export const OUTSIDE: Sign[] = [
  // (on the side of the eye: on the other side the dental clinic stands beside the mouth)
  { b: 5.65, v: 46.4, yaw: S, up: 2.8, title: '←  Mouth', text: 'Way in for food and air', colour: ROSE, w: 2.25, h: 0.86, foot: 0, back: { title: 'Mouth', text: 'Way in for food and air' } },
  { b: 14.9, v: 42.0, yaw: S, up: 1.9, title: 'Heart  →', text: 'Round door in the left side of the body', colour: BLOOD, w: 2.6, h: 0.95, foot: 0, back: { title: '→  Mouth' } },
  { b: 13.4, v: 72.3, yaw: E, up: 4.5, title: 'Heart', colour: BLOOD, w: 3.4, h: 1.15, hung: true, back: { title: 'Way out' } },
  { b: 12.95, v: 80.9, yaw: E, up: 3.3, title: 'Kidney', text: 'Makes urine, which holds urea, excess water and mineral salts.', colour: BLOOD, w: 2.1, h: 0.86, hung: true, back: null },
  { b: 14.75, v: 56.3, yaw: E, up: 1.95, title: 'Arm muscles', text: 'Respiration in their cells releases the energy to contract.', colour: BLOOD, w: 1.9, h: 0.82, foot: 0, back: null },
  { b: -9.0, v: 100.75, yaw: WEST, up: 3.45, title: 'Knee', text: 'A tap just below the kneecap starts a reflex action.', colour: NOTE, w: 1.8, h: 0.8, foot: 0 },
  { b: 14.6, v: 69.6, yaw: S, up: 1.95, title: '←  Heart', text: 'Way in', colour: BLOOD, w: 1.7, h: 0.8, foot: 0, back: { title: 'Heart  →', text: 'Way in' } },
];

function wrap(c: CanvasRenderingContext2D, text: string, wide: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const more = line ? `${line} ${word}` : word;
    if (line && c.measureText(more).width > wide) {
      lines.push(line);
      line = word;
    } else line = more;
  }
  if (line) lines.push(line);
  return lines;
}

/** the face of a sign: a white name on the system's colour, and one plain line under it */
export const paintFace = (title: string, text: string | undefined, colour: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = colour;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  let size = text ? Math.min(h * 0.3, 62) : h * 0.6;
  c.font = `800 ${size}px ${FONT}`;
  const wide = c.measureText(title).width;
  if (wide > w * 0.92) {
    size *= (w * 0.92) / wide;
    c.font = `800 ${size}px ${FONT}`;
  }
  if (!text) {
    c.fillText(title, w / 2, h * 0.53);
    return;
  }
  // the largest lettering at which the line fits under the name
  const room = h * 0.94 - h * 0.07 - size * 1.1;
  let small = 44;
  let lines: string[] = [];
  for (; small > 12; small -= 1) {
    c.font = `600 ${small}px ${BODY}`;
    lines = wrap(c, text, w * 0.92);
    if (lines.length * small * 1.18 <= room && lines.every((l) => c.measureText(l).width <= w * 0.93)) break;
  }
  const all = size * 1.1 + lines.length * small * 1.18;
  const top = (h - all) / 2;
  c.font = `800 ${size}px ${FONT}`;
  c.fillText(title, w / 2, top + size * 0.55);
  c.font = `600 ${small}px ${BODY}`;
  lines.forEach((l, i) => c.fillText(l, w / 2, top + size * 1.1 + (i + 0.55) * small * 1.18));
};

/** pixels for a metre of sign */
const PX = 235;

export function standSigns(list: Sign[], paint: Batches['paint'], steel: Batches['steel'], plates: Plates, colliders: THREE.BufferGeometry[]): void {
  for (const s of list) {
    const [w, h] = [s.w ?? 2.3, s.h ?? 0.98];
    const floor = s.y ?? 0;
    const y = floor + (s.up ?? 2.2);
    const [x, z] = [east(s.b), north(s.v)];
    paint.add(place(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.07), x, y, z, 0, s.yaw, 0), 0xf4eee6);
    const [dx, dz] = [Math.sin(s.yaw) * 0.04, Math.cos(s.yaw) * 0.04];
    plates.add(w, h, [x + dx, y, z + dz], paintFace(s.title, s.text, s.colour), { ry: s.yaw, px: PX });
    if (s.back === null) paint.add(place(new THREE.PlaneGeometry(w, h), x - dx, y, z - dz, 0, s.yaw + Math.PI, 0), s.colour);
    else {
      const b = s.back ?? s;
      plates.add(w, h, [x - dx, y, z - dz], paintFace(b.title, b.text, b.colour ?? s.colour), { ry: s.yaw + Math.PI, px: PX });
    }
    // the board is solid, so that the camera stops in front of it and nobody jumps through it
    colliders.push(place(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.09), x, y, z, 0, s.yaw, 0));
    if (s.hung) continue;
    const foot = s.foot ?? (floor > 0 ? floor + 1.3 : 1.3);
    for (const side of [-1, 1]) {
      const o = side * (s.posts ?? w / 2 - 0.22);
      const [px, pz] = [x + Math.cos(s.yaw) * o, z - Math.sin(s.yaw) * o];
      steel.cyl(0.04, 0.04, y - h / 2 - foot, px, foot, pz, 0x5b616a, 8);
      if (foot === 0) colliders.push(cylinderCollider(px, pz, 0.12, 2));
    }
  }
}
