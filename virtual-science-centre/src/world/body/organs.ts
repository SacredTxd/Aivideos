// The giant heart, the walkway across its front, the lungs in their rib cage and the vessels that join them.
//
// The heart is a model, not a portrait. It is drawn as a textbook draws it: cut down its front and seen from
// the front, so its right side is on the visitor's left. The four chambers are plain rooms, the two arteries
// leave side by side between the atria (in a real heart the pulmonary artery crosses in front of the aorta),
// and blue stands for deoxygenated blood and red for oxygenated blood, as in a diagram.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { BODY as TEXT, FONT } from '../campus/base/signs';
import type { Batch } from '../campus/base/kit';
import type { Batches, Plates } from '../hall';
import { board } from './building';
import { HALL, HEART, LUNGS, WALKWAY } from './layout';
import { face, hollow, sheet, skin, tube, type P2, type P3 } from './shapes';

export const BLUE = 0x3f78d8;
export const RED = 0xd9483b;
const MUSCLE = 0xc24c4b;
const CUT = 0xe38c82;
const BLUE_ROOM = 0x86abea;
const RED_ROOM = 0xea7d73;
const VALVE = 0xf6ead2;
const LUNG = 0xf3a7b4;
const BONE = 0xf1ead9;
const RAIL = 0x59626e;
const BLUE_CSS = '#2f5fb5';
const RED_CSS = '#b5382d';

export function buildOrgans(model: Batch, inn: Batches, signs: Plates, colliders: THREE.BufferGeometry[]): void {
  heart(model, inn, signs, colliders);
  walkway(inn, colliders);
  lungs(model, inn, colliders);
  vessels(model, inn, signs);
}

function heart(model: Batch, inn: Batches, signs: Plates, colliders: THREE.BufferGeometry[]): void {
  const H = HEART;
  const C = H.ceiling;
  const U = H.upper;
  const AT = H.atriaTop;
  const top = 5.45;
  /* the cut face: the heart's outline, with the two ventricles and the two arteries cut into it from below */
  const outline: P2[] = [
    [-2.9, 0], [H.rv[0], 0], [H.rv[0], C - 0.25], [H.rv[0] + 0.25, C], [H.pulmonary[0], C], [H.pulmonary[0], top], [H.pulmonary[1], top], [H.rv[1], 0],
    [H.lv[0], 0], [H.aorta[0], top], [H.aorta[1], top], [H.aorta[1], C], [H.lv[1] - 0.25, C], [H.lv[1], C - 0.25], [H.lv[1], 0], [2.6, 0],
    [3.25, 0.5], [H.half, 1.4], [H.half, 2.6], [3.2, U], [3.15, 3.6], [3.15, 5.0], [2.8, 5.6], [1.5, 5.75], [1.0, H.top], [-1.0, H.top], [-1.5, 5.75], [-2.9, 5.65],
    [-3.3, 5.1], [-3.3, 3.6], [-3.25, U], [-H.half, 2.6], [-H.half, 1.2], [-3.25, 0.4],
  ];
  const ra: P2[] = [[H.ra[0], U], [H.ra[1], U], [H.ra[1], AT - 0.25], [H.ra[1] - 0.25, AT], [H.ra[0] + 0.25, AT], [H.ra[0], AT - 0.25]];
  const la: P2[] = [[H.la[0], U], [H.la[1], U], [H.la[1], AT - 0.25], [H.la[1] - 0.25, AT], [H.la[0] + 0.25, AT], [H.la[0], AT - 0.25]];
  const rv: P2[] = [[H.rv[0], 0], [H.rv[1], 0], [H.pulmonary[1], top], [H.pulmonary[0], top], [H.pulmonary[0], C], [H.rv[0] + 0.25, C], [H.rv[0], C - 0.25]];
  const lv: P2[] = [[H.lv[0], 0], [H.lv[1], 0], [H.lv[1], C - 0.25], [H.lv[1] - 0.25, C], [H.aorta[1], C], [H.aorta[1], top], [H.aorta[0], top]];
  const here = <T extends THREE.BufferGeometry>(g: T): T => g.translate(H.x, 0.04, H.face) as T;
  model.add(here(face(outline, [ra, la])), CUT);
  for (const [room, colour] of [[rv, BLUE_ROOM], [ra, BLUE_ROOM], [lv, RED_ROOM], [la, RED_ROOM]] as const) {
    const hole = hollow(room, H.hollow);
    model.add(here(hole.walls), colour);
    model.add(here(hole.end), colour);
  }

  /* the outside: the whole outline (without the cuts) drawn back to a blunt, rounded end */
  const whole: P2[] = [[-2.9, 0], [2.6, 0], ...outline.slice(16)];
  const mid = new THREE.Vector2(0, 2.9);
  const rings = [0, 0.35, 0.6, 0.8, 0.92, 0.985].map((t) => {
    const s = (1 - t ** 4) ** 0.25;
    return whole.map(([x, y]) => new THREE.Vector3(H.x + mid.x + (x - mid.x) * s, Math.max(0.04, mid.y + (y - mid.y) * s), H.face - H.depth * t));
  });
  model.add(skin(rings, { closed: true, out: true, tip: true }), MUSCLE);

  /* valves: flaps between each atrium and its ventricle, and cusps at the foot of each artery */
  const flap = (u: number, y: number, lean: number, len: number) => model.add(place(new THREE.BoxGeometry(0.07, len, 2.4), H.x + u, y, H.face - 1.5, 0, 0, lean), VALVE);
  for (const [a, b] of [[H.ra[0] + 0.55, H.ra[1] - 0.4], [H.la[0] + 0.15, H.lv[1] - 0.25]] as const) {
    flap(a, C - 0.33, 0.3, 0.72);
    flap(b, C - 0.33, -0.3, 0.72);
  }
  for (const [a, b] of [H.pulmonary, H.aorta] as const) {
    flap(a + 0.12, U + 0.2, -0.4, 0.42);
    flap(b - 0.12, U + 0.2, 0.4, 0.42);
  }

  /* what the student cannot walk through: the walls, the septum, the floor of the atria and the back */
  const zm = H.face - H.hollow / 2;
  const box = (u0: number, u1: number, y0: number, y1: number) => colliders.push(boxCollider(H.x + (u0 + u1) / 2, (y0 + y1) / 2, zm, u1 - u0, y1 - y0, H.hollow));
  colliders.push(boxCollider(H.x, H.top / 2, H.face - (H.hollow + H.depth) / 2, H.half * 2, H.top, H.depth - H.hollow));
  box(-H.half, H.rv[0], 0, U);
  box(H.rv[1], H.lv[0], 0, H.top);
  box(H.lv[1], H.half, 0, U);
  box(-H.half, H.half, C, U);
  box(-H.half, H.ra[0], U, H.top);
  box(H.ra[1], H.la[0], U, H.top);
  box(H.la[1], H.half, U, H.top);
  box(-H.half, H.half, AT, H.top);

  /* names: on the far wall of each chamber, and on the cut face */
  const back = H.face - H.hollow + 0.06;
  const plate = (u: number, y: number, w: number, h: number, title: string, sub: string, ground: string) => signs.add(w, h, [H.x + u, y, back], card(title, sub, ground), { px: 240 });
  plate((H.rv[0] + H.rv[1]) / 2, 1.7, 2.2, 0.9, 'Right ventricle', 'pumps blood to the lungs', BLUE_CSS);
  plate((H.lv[0] + H.lv[1]) / 2, 1.7, 1.8, 0.9, 'Left ventricle', 'pumps blood to the rest of the body', RED_CSS);
  plate((H.ra[0] + H.ra[1]) / 2, U + 1.25, 1.6, 0.8, 'Right atrium', 'blood arrives from the body', BLUE_CSS);
  plate((H.la[0] + H.la[1]) / 2, U + 1.25, 1.45, 0.8, 'Left atrium', 'blood arrives from the lungs', RED_CSS);
  const onFace = (u: number, y: number, w: number, h: number, title: string, sub: string | null) =>
    signs.add(w, h, [H.x + u, y, H.face + 0.05], (c, pw, ph) => {
      c.fillStyle = '#5a1f1c';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${ph * (sub ? 0.4 : 0.6)}px ${FONT}`;
      c.fillText(title, pw / 2, ph * (sub ? 0.3 : 0.52));
      if (sub) {
        c.font = `600 ${ph * 0.26}px ${TEXT}`;
        c.fillText(sub, pw / 2, ph * 0.74);
      }
    }, { px: 320 });
  onFace((H.lv[1] + H.half) / 2, 1.5, 1.1, 0.5, 'Thick wall', 'of muscle');
  onFace(0, 1.75, 0.54, 0.2, 'Septum', null);
  onFace(0, H.top - 0.26, 1.7, 0.3, 'Pulmonary artery · Aorta', null);

  /* a board at the foot of the heart: how to read the model */
  const bx = H.x;
  const bz = H.face + 3.4;
  inn.steel.cyl(0.05, 0.05, 1.0, bx, 0, bz, RAIL, 8);
  inn.paint.add(place(new THREE.BoxGeometry(1.5, 0.05, 0.95), bx, 1.06, bz, 0.6), 0x2a2f38);
  signs.add(1.42, 0.87, [bx, 1.06 + 0.03 * Math.cos(0.6), bz + 0.03 * Math.sin(0.6)], (c, w, h) => {
    c.fillStyle = '#fffaf2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#b02e55';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.13}px ${FONT}`;
    c.fillText('A heart to walk into', w * 0.05, h * 0.12);
    c.fillStyle = '#14213a';
    c.font = `500 ${h * 0.076}px ${TEXT}`;
    const lines = [
      'This model shows the heart from the front,',
      'so the heart’s right side is on your left.',
      'Blue stands for deoxygenated blood and red',
      'for oxygenated blood, as in a diagram.',
      'Walk into the two ventricles from the floor.',
      'Take the ramp up to the two atria.',
    ];
    lines.forEach((t, i) => c.fillText(t, w * 0.05, h * (0.3 + i * 0.115)));
  }, { rx: -Math.PI / 2 + 0.6, px: 360 });
  colliders.push(cylinderCollider(bx, bz, 0.3, 1.1));
}

/** White words on a coloured card with rounded ends. */
const card = (title: string, sub: string, ground: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = ground;
  c.beginPath();
  c.roundRect(0, 0, w, h, h * 0.16);
  c.fill();
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  let size = h * 0.3;
  c.font = `800 ${size}px ${FONT}`;
  const tw = c.measureText(title).width;
  if (tw > w * 0.9) {
    size *= (w * 0.9) / tw;
    c.font = `800 ${size}px ${FONT}`;
  }
  c.fillText(title, w / 2, h * 0.34);
  let small = h * 0.17;
  c.font = `600 ${small}px ${TEXT}`;
  const sw = c.measureText(sub).width;
  if (sw > w * 0.92) {
    small *= (w * 0.92) / sw;
    c.font = `600 ${small}px ${TEXT}`;
  }
  c.fillText(sub, w / 2, h * 0.7);
};

/** A handrail between two points at floor level `y`: posts, two rails and something to stop the student. */
function rail(inn: Batches, colliders: THREE.BufferGeometry[], a: P3, b: P3): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const posts = Math.max(1, Math.round(len / 1.5));
  for (let i = 0; i <= posts; i++) {
    const t = i / posts;
    inn.steel.cyl(0.03, 0.03, 1.05, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, RAIL, 6);
  }
  for (const up of [1.05, 0.55]) inn.steel.beam([a[0], a[1] + up, a[2]], [b[0], b[1] + up, b[2]], up > 1 ? 0.06 : 0.035, RAIL);
  colliders.push(sheet(a, b, 1.15));
}

function walkway(inn: Batches, colliders: THREE.BufferGeometry[]): void {
  const W = WALKWAY;
  const y = W.y;
  const cx = (W.minX + W.maxX) / 2;
  const cz = (W.minZ + W.maxZ) / 2;
  /* the deck */
  inn.paint.box(W.maxX - W.minX, 0.15, W.maxZ - W.minZ, cx, y - 0.075, cz, 0xdad5cc);
  inn.paint.box(W.rampMinX - W.minX, 0.2, 0.05, (W.minX + W.rampMinX) / 2, y - 0.1, W.maxZ + 0.025, 0xb02e55);
  colliders.push(boxCollider(cx, y - 0.075, cz, W.maxX - W.minX, 0.15, W.maxZ - W.minZ));
  for (const x of [W.minX + 0.12, HEART.x]) {
    inn.steel.cyl(0.08, 0.08, y - 0.15, x, 0, W.maxZ - 0.1, RAIL, 8);
    colliders.push(cylinderCollider(x, W.maxZ - 0.1, 0.12, y - 0.15));
  }
  rail(inn, colliders, [W.minX, y, W.maxZ], [W.rampMinX, y, W.maxZ]);
  rail(inn, colliders, [W.minX, y, W.minZ], [W.minX, y, W.maxZ]);
  rail(inn, colliders, [W.maxX, y, W.minZ], [W.maxX, y, W.maxZ]);
  rail(inn, colliders, [HEART.x + 3.2, y, W.minZ], [W.maxX, y, W.minZ]);

  /* the ramp: a sloping deck from the floor to the walkway's east end */
  const rx = (W.rampMinX + W.rampMaxX) / 2;
  const run = W.maxZ - W.rampLowZ;
  const len = Math.hypot(run, y);
  const lean = Math.atan(y / -run);
  const deck = () => place(new THREE.BoxGeometry(W.rampMaxX - W.rampMinX, 0.15, len), rx, y / 2 - 0.075 * Math.cos(lean), (W.maxZ + W.rampLowZ) / 2 - 0.075 * Math.sin(lean), lean);
  inn.paint.add(deck(), 0xdad5cc);
  colliders.push(deck());
  for (const x of [W.rampMinX, W.rampMaxX]) rail(inn, colliders, [x, 0, W.rampLowZ], [x, y, W.maxZ]);
  for (const t of [0.5, 0.82]) {
    const z = W.rampLowZ + (W.maxZ - W.rampLowZ) * t;
    for (const x of [W.rampMinX + 0.1, W.rampMaxX - 0.1]) {
      inn.steel.cyl(0.06, 0.06, y * t - 0.12, x, 0, z, RAIL, 8);
      colliders.push(cylinderCollider(x, z, 0.1, y * t - 0.12));
    }
  }
}

function lungs(model: Batch, inn: Batches, colliders: THREE.BufferGeometry[]): void {
  const L = LUNGS;
  /* a low stand */
  inn.stone.box(L.maxX - L.minX, 0.5, L.maxZ - L.minZ, (L.minX + L.maxX) / 2, 0.25, (L.minZ + L.maxZ) / 2, 0xcfc8bd);
  colliders.push(boxCollider((L.minX + L.maxX) / 2, 3.2, (L.minZ + L.maxZ) / 2, L.maxX - L.minX, 6.4, L.maxZ - L.minZ));
  /* the two lungs: rounded, narrower at the top, flatter where they face each other */
  for (const side of [-1, 1]) {
    const g = new THREE.SphereGeometry(1, 20, 14);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const taper = 1 - 0.38 * Math.max(0, y) - 0.08 * Math.max(0, -y);
      // towards the other lung (z of the sign opposite to `side`) the lung is flatter
      const z = p.getZ(i) * taper;
      p.setXYZ(i, p.getX(i) * taper * 1.25, y * 2.15, (z * side < 0 ? z * 0.55 : z) * 1.55);
    }
    g.computeVertexNormals();
    model.add(place(g, L.x, 3.55, L.z + side * 1.25), LUNG, 'box', (v, c) => c.multiplyScalar(0.86 + 0.14 * Math.min(1, Math.max(0, (v.y - 1.4) / 4))));
  }
  /* the windpipe and its two branches */
  const WIND = 0xe6dccb;
  model.add(tube([[L.x, 7.3, L.z], [L.x, 6.2, L.z], [L.x, 5.3, L.z]], 0.24, 8, 8), WIND);
  for (const side of [-1, 1]) model.add(tube([[L.x, 5.4, L.z], [L.x, 4.9, L.z + side * 0.35], [L.x, 4.5, L.z + side * 0.85]], 0.17, 8, 8), WIND);
  /* the diaphragm: a dome of muscle under the lungs */
  const dome = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  model.add(place(dome, L.x - 0.1, 0.5, L.z, 0, 0, 0, [2.5, 0.85, 3.1]), 0xc9705f);
  /* the rib cage: a backbone at the wall, a breastbone in front, and six pairs of ribs round the lungs */
  const spine = HALL.maxX - HALL.wall / 2 - 0.25;
  const front = L.x - 2.55;
  model.add(place(new THREE.CylinderGeometry(0.22, 0.22, 5.6, 8), spine, 3.5, L.z), BONE);
  model.add(place(new THREE.BoxGeometry(0.16, 3.0, 0.5), front, 3.9, L.z), BONE);
  for (let i = 0; i < 6; i++) {
    const y = 2.55 + i * 0.6;
    // the lower ribs are wider; each rib slopes down from the backbone to the breastbone
    const wide = 3.15 - i * 0.16;
    for (const side of [-1, 1]) {
      model.add(tube([
        [spine, y + 0.55, L.z + side * 0.2],
        [spine - 0.7, y + 0.45, L.z + side * wide * 0.78],
        [L.x - 0.2, y + 0.2, L.z + side * wide],
        [front + 0.75, y - 0.05, L.z + side * wide * 0.72],
        [front, Math.min(y - 0.15, 5.3), L.z + side * 0.28],
      ], 0.085, 14, 6), BONE);
    }
  }
}

function vessels(model: Batch, inn: Batches, signs: Plates): void {
  const H = HEART;
  const L = LUNGS;
  const zh = H.face - 2.2;
  const R = 0.34;
  /* pulmonary artery: from the right ventricle, up between the atria, across the hall to the two lungs */
  const pa: P3 = [L.x - 1.75, 5.75, L.z];
  model.add(tube([[H.x - 0.6, H.top - 0.3, zh], [H.x - 0.6, 7.0, zh], [H.x + 1.4, 7.75, zh - 0.2], [-31, 7.6, L.z], [L.x - 3.6, 6.9, L.z], pa], R, 40, 8), BLUE);
  for (const side of [-1, 1]) model.add(tube([pa, [L.x - 0.9, 5.2, L.z + side * 0.45], [L.x - 0.2, 4.3, L.z + side * 0.8]], 0.2, 10, 8), BLUE);
  /* pulmonary veins: from the two lungs back to the left atrium */
  const pv: P3 = [L.x - 2.2, 3.45, L.z - 1.0];
  for (const side of [-1, 1]) model.add(tube([[L.x - 0.2, 3.5, L.z + side * 0.8], [L.x - 1.2, 3.3, L.z + side * 0.5 - 0.5], pv], 0.2, 10, 8), RED);
  model.add(tube([pv, [-27.6, 3.95, L.z - 1.75], [-30.5, 4.3, zh - 1.1], [H.x + H.half + 0.5, 4.3, zh - 0.5], [H.x + H.la[1] - 0.1, 4.2, zh - 0.2]], R * 0.9, 32, 8), RED);
  /* aorta: from the left ventricle, up between the atria, over the top of the heart and away to the body */
  const bed: P3 = [HALL.minX + 1.15, 6.9, -50.5];
  const out: P3 = [HALL.minX + 1.15, 4.7, -50.5];
  model.add(tube([[H.x + 0.6, H.top - 0.3, zh - 0.4], [H.x + 0.6, 7.6, zh - 0.6], [H.x - 0.6, 8.75, zh - 0.2], [-41, 8.8, -61], [-46, 8.4, -57], [-50.4, 7.9, -53.2], [bed[0] + 0.1, 7.25, -50.9], bed], R, 56, 8), RED);
  /* the capillaries, on the wall above the gym corner: the blood gives up oxygen here and comes back blue */
  const red = new THREE.Color(RED);
  const blue = new THREE.Color(BLUE);
  for (let k = -2; k <= 2; k++) {
    const g = tube([bed, [bed[0] - 0.2, 6.5, bed[2] + k * 0.3], [bed[0] - 0.3, 5.8, bed[2] + k * 0.62], [bed[0] - 0.2, 5.1, bed[2] + k * 0.3], out], 0.06, 16, 5);
    model.add(g, RED, 'box', (v, c) => c.copy(red).lerp(blue, Math.min(1, Math.max(0, (6.25 - v.y) / 0.9))));
  }
  /* vena cava: from the body back to the right atrium */
  model.add(tube([out, [out[0] + 0.5, 4.55, -51.6], [-50.4, 5.2, -53.6], [-46.5, 6.3, -57.3], [-42.6, 6.95, -60.4], [H.x - 2.6, 7.0, zh + 0.3], [H.x - 2.05, 6.5, zh], [H.x - 2.05, H.atriaTop + 0.3, zh]], R, 56, 8), BLUE);
  // and a second, from the lower body, up the side of the heart
  model.add(tube([[H.x - H.half - 0.75, 0.1, zh], [H.x - H.half - 0.7, 1.6, zh], [H.x - H.half - 0.45, 3.0, zh], [H.x + H.ra[0] + 0.1, 3.75, zh]], R * 0.85, 16, 8), BLUE);

  /* names, each hung just under its vessel and facing the door */
  board(inn.paint, signs, [-30.6, 6.75, L.z + 0.42], 3.0, 0.56, 'Pulmonary artery', 'deoxygenated blood, to the lungs', BLUE_CSS);
  board(inn.paint, signs, [-30.2, 5.05, zh - 0.6], 3.0, 0.56, 'Pulmonary veins', 'oxygenated blood, from the lungs', RED_CSS);
  board(inn.paint, signs, [-43.4, 7.85, -58.6], 3.0, 0.56, 'Aorta', 'oxygenated blood, to the rest of the body', RED_CSS);
  board(inn.paint, signs, [-45.6, 5.55, -57.2], 3.0, 0.56, 'Venae cavae', 'deoxygenated blood, from the body', BLUE_CSS);
  board(inn.paint, signs, [HALL.minX + HALL.wall / 2 + 0.03, 5.75, -47.45], 3.2, 0.62, 'Capillaries in the body', 'oxygen passes from the blood to the cells', '#5a3d8a', Math.PI / 2);
}
