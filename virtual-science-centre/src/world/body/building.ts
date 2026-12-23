// The Body hall's building: four walls, a flat roof and a wide doorway on the concourse side, with the
// forecourt in front. The walls, roof and floor belong to the shell, so the doorway never shows a hole.
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import { FONT } from '../campus/base/signs';
import type { Batches, Plates } from '../hall';
import { ANCHORS, AREA, GAP, HALL, HELIX, MEZZANINE } from './layout';

export const WHITE = 0xece5da;
export const ROSE = 0xb02e55;
const ROSE_CSS = '#b02e55';
const PLINTH = 0xb9b2a8;
const FLOOR = 0xcdc3b4;

/** White words on a plate, one or two lines, on a coloured ground. */
export const words = (title: string, sub: string | null, ground: string, colour = '#ffffff') => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = ground;
  c.fillRect(0, 0, w, h);
  c.fillStyle = colour;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  let size = h * (sub ? 0.46 : 0.62);
  c.font = `800 ${size}px ${FONT}`;
  // shrink a long title to fit
  const wide = c.measureText(title).width;
  if (wide > w * 0.92) {
    size *= (w * 0.92) / wide;
    c.font = `800 ${size}px ${FONT}`;
  }
  c.fillText(title, w / 2, sub ? h * 0.33 : h * 0.54);
  if (sub) {
    let small = h * 0.24;
    c.font = `600 ${small}px ${FONT}`;
    const sw = c.measureText(sub).width;
    if (sw > w * 0.94) {
      small *= (w * 0.94) / sw;
      c.font = `600 ${small}px ${FONT}`;
    }
    c.fillText(sub, w / 2, h * 0.75);
  }
};

/** A board with words on its south face, hung or fixed at a point. */
export function board(paint: Batches['paint'], signs: Plates, at: [number, number, number], w: number, h: number, title: string, sub: string | null, ground: string, ry = 0): void {
  paint.add(place(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.05), at[0], at[1], at[2], 0, ry, 0), 0x2a2f38);
  const out = 0.03;
  signs.add(w, h, [at[0] + Math.sin(ry) * out, at[1], at[2] + Math.cos(ry) * out], words(title, sub, ground), { ry, px: 240 });
}

export interface Building {
  /** the ceiling's light panels, to be drawn with a material that glows */
  glow: THREE.BufferGeometry[];
}

/**
 * out: the shell's batches. inn: the interior's batches. signs: the plates of the hall's own signs indoors.
 */
export function buildBuilding(out: Batches, inn: Batches, signs: Plates, colliders: THREE.BufferGeometry[]): Building {
  const H = HALL;
  const A = AREA;
  const T = H.wall;
  const cx = (H.minX + H.maxX) / 2;
  const cz = (H.minZ + H.maxZ) / 2;
  const lenX = H.maxX - H.minX;
  const lenZ = H.maxZ - H.minZ;
  const flat = (w: number, d: number, x: number, z: number, y: number) => place(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), x, y, z);

  /* ---- the ground: slabs over the whole part, a paved way from the opening to the door, the hall's floor ---- */
  out.slabs.add(flat(A.maxX - A.minX, A.maxZ - A.minZ, (A.minX + A.maxX) / 2, (A.minZ + A.maxZ) / 2, 0.012), 0xd8d4cb);
  out.pavers.add(flat(GAP.to - GAP.from, A.maxZ - H.maxZ, (GAP.from + GAP.to) / 2, (A.maxZ + H.maxZ) / 2, 0.02), 0xe8c9c2);
  out.stone.add(flat(lenX, lenZ, cx, cz, 0.03), FLOOR);

  /* ---- walls ---- */
  const wall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    out.paint.box(w, h, d, x, y, z, WHITE);
    colliders.push(boxCollider(x, y, z, w, h, d));
  };
  wall(T, H.height, lenZ + T, H.minX, H.height / 2, cz);
  wall(T, H.height, lenZ + T, H.maxX, H.height / 2, cz);
  wall(lenX + T, H.height, T, cx, H.height / 2, H.minZ);
  const D = H.door;
  wall(D.from - H.minX + T / 2, H.height, T, (H.minX - T / 2 + D.from) / 2, H.height / 2, H.maxZ);
  wall(H.maxX + T / 2 - D.to, H.height, T, (H.maxX + T / 2 + D.to) / 2, H.height / 2, H.maxZ);
  wall(D.to - D.from, H.height - D.height, T, (D.from + D.to) / 2, (H.height + D.height) / 2, H.maxZ);
  // the roof, with a low kerb round it (the camera stays under it, on the upper floor too)
  colliders.push(boxCollider(cx, H.height + 0.2, cz, lenX + T, 0.4, lenZ + T));
  out.paint.box(lenX + T + 0.6, 0.4, lenZ + T + 0.6, cx, H.height + 0.2, cz, 0xe3ded6);
  // a stone course along the foot of the walls outside
  for (const x of [H.minX - T / 2 - 0.04, H.maxX + T / 2 + 0.04]) out.stone.box(0.08, 0.7, lenZ + T, x, 0.35, cz, PLINTH);
  out.stone.box(lenX + T, 0.7, 0.08, cx, 0.35, H.minZ - T / 2 - 0.04, PLINTH);
  for (const [a, b] of [[H.minX - T / 2, D.from - 0.5], [D.to + 0.5, H.maxX + T / 2]] as const) out.stone.box(b - a, 0.7, 0.08, (a + b) / 2, 0.35, H.maxZ + T / 2 + 0.04, PLINTH);

  /* ---- the front: a coloured frame round the doorway, a band along the wall and the name over the door ---- */
  const fz = H.maxZ + T / 2;
  const mid = (D.from + D.to) / 2;
  for (const x of [D.from - 0.25, D.to + 0.25]) out.paint.box(0.5, D.height + 0.5, T + 0.3, x, (D.height + 0.5) / 2, H.maxZ, ROSE);
  out.paint.box(D.to - D.from + 1, 0.5, T + 0.3, mid, D.height + 0.25, H.maxZ, ROSE);
  out.paint.box(lenX + T + 0.04, 0.9, 0.06, cx, 7.6, fz + 0.03, ROSE);
  // the name, and beside it the trace of a heartbeat
  out.plates.add(8.4, 1.5, [mid, 6.05, fz + 0.012], (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h);
    c.fillStyle = ROSE_CSS;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.7}px ${FONT}`;
    c.fillText('BODY HALL', w / 2, h * 0.55);
  }, { px: 150 });
  const beat = (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.strokeStyle = '#ffffff';
    c.lineWidth = h * 0.09;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.beginPath();
    const y0 = h * 0.6;
    c.moveTo(0, y0);
    for (let x = 0; x < w; x += h * 2.6) {
      c.lineTo(x + h * 0.9, y0);
      c.lineTo(x + h * 1.08, y0 - h * 0.14);
      c.lineTo(x + h * 1.22, y0 + h * 0.12);
      c.lineTo(x + h * 1.4, y0 - h * 0.48);
      c.lineTo(x + h * 1.6, y0 + h * 0.3);
      c.lineTo(x + h * 1.76, y0);
      c.lineTo(x + h * 2.6, y0);
    }
    c.stroke();
  };
  for (const x of [mid - 11.2, mid + 11.2]) out.plates.add(12, 0.8, [x, 7.6, fz + 0.065], beat, { px: 90 });

  /* ---- indoors: a coloured band round the walls and light panels in the ceiling ---- */
  const inX0 = H.minX + T / 2;
  const inX1 = H.maxX - T / 2;
  const inZ0 = H.minZ + T / 2;
  const inZ1 = H.maxZ - T / 2;
  for (const x of [inX0 + 0.015, inX1 - 0.015]) inn.paint.box(0.03, 0.35, inZ1 - inZ0, x, 6.4, cz, ROSE);
  inn.paint.box(inX1 - inX0, 0.35, 0.03, cx, 6.4, inZ0 + 0.015, ROSE);
  for (const [a, b] of [[inX0, D.from - 0.5], [D.to + 0.5, inX1]] as const) inn.paint.box(b - a, 0.35, 0.03, (a + b) / 2, 6.4, inZ1 - 0.015, ROSE);
  const glow: THREE.BufferGeometry[] = [];
  for (let x = H.minX + 5; x < H.maxX - 2; x += 8) for (let z = H.minZ + 5.5; z < H.maxZ - 2; z += 9) glow.push(place(new THREE.BoxGeometry(1.3, 0.06, 5.4), x, H.height - 0.03, z));

  /* ---- the bays that wait for their exhibits: a mat on the floor and a name on the wall ---- */
  const bays: [string, string, string][] = [
    ['body-exercise', 'GYM CORNER', '#1f7a4d'],
    ['body-reflex', 'NERVE BAY', '#8a5a00'],
    ['body-dialysis', 'CLINIC BAY', '#0b6f8c'],
  ];
  for (const [id, title, colour] of bays) {
    const a = ANCHORS[id];
    const west = a.yaw > 0;
    // the mat reaches from the wall to just past the ring
    const x0 = west ? inX0 : inX1;
    const x1 = a.x + (west ? 3.9 : -3.9);
    inn.paint.add(flat(Math.abs(x1 - x0), 4.6, (x0 + x1) / 2, a.z, 0.036), new THREE.Color(colour).lerp(new THREE.Color(0xffffff), 0.72).getHex());
    board(inn.paint, signs, [west ? inX0 + 0.03 : inX1 - 0.03, 3.55, a.z], 2.6, 0.5, title, null, colour, west ? Math.PI / 2 : -Math.PI / 2);
  }
  // the genes gallery's name, on the edge of the mezzanine east of the ramp
  signs.add(5.2, 0.42, [HELIX.x + 8.2, MEZZANINE.y - 0.24, MEZZANINE.maxZ + 0.045], words('GENES GALLERY', null, ROSE_CSS), { px: 260 });

  return { glow };
}
