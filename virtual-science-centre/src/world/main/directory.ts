// The directory on the east wall: a lit plan of the museum with its nineteen places, a model of the grounds on a table
// before it, and the leaderboard screen on the wall beside the way in.
import * as THREE from 'three';
import { boxCollider, place, roundedBox } from '../../core/geo';
import { BOARD_PICTURE, drawBoard } from '../campus/base/board';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import { LAYOUT } from '../campus/layout';
import type { Batches, Plates } from '../hall';
import { TOWER_AT } from '../fair/layout';
import { ROCKET } from '../rocket/layout';
import { BRASS, DARK_STEEL } from './front';
import { BOARDS, DIRECTORY, DOME, MODEL } from './layout';
import { drawKey, drawPlan, EXTENT } from './plan';

/** how tall each part stands on the model, in metres of the real thing (the grounds with no building of their own lie flat) */
const TALL: Record<string, number> = { plane: 13, rocket: 3, ocean: 2, body: 9, chem: 9, light: 8, power: 11, fair: 3, mangrove: 2, tcm: 6, main: 9, gate: 1.5, aqua: 9, hotel: 18, camp: 1.5, dome: 2, sky: 1.5, beach: 1 };

export function buildDirectory(k: Batches, lit: Plates, colliders: THREE.BufferGeometry[]): void {
  const D = DIRECTORY;
  const x = D.x - 0.06;
  k.paint.box(0.12, D.height + 0.16, D.width + 0.16, x, D.y, D.z, 0x1a1f2b);
  for (const s of [-1, 1]) {
    k.steel.box(0.15, 0.05, D.width + 0.24, x, D.y + s * (D.height / 2 + 0.1), D.z, BRASS);
    k.steel.box(0.15, D.height + 0.24, 0.05, x, D.y, D.z + s * (D.width / 2 + 0.1), BRASS);
  }
  lit.add(
    D.width,
    D.height,
    [x - 0.065, D.y, D.z],
    (c, w, h) => {
      c.fillStyle = '#111a36';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#f0c75e';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.098}px ${FONT}`;
      c.fillText('Find your way', w * 0.475, h * 0.095);
      c.fillStyle = '#cfd8f5';
      c.font = `600 ${h * 0.045}px ${BODY}`;
      c.fillText('Nineteen places, all in one museum.', w * 0.477, h * 0.178);
      drawPlan(c, w * 0.012, h * 0.025, w * 0.44, h * 0.95, { x: DOME.x, z: DOME.z });
      drawKey(c, w * 0.475, h * 0.235, w * 0.51, h * 0.65, 2, '#f6f1e4');
      c.fillStyle = '#e8453a';
      c.strokeStyle = '#ffffff';
      c.lineWidth = h * 0.007;
      c.beginPath();
      c.arc(w * 0.49, h * 0.935, h * 0.021, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#f6f1e4';
      c.font = `700 ${h * 0.05}px ${BODY}`;
      c.fillText('You are here', w * 0.515, h * 0.938);
    },
    { ry: -Math.PI / 2, px: 200 },
  );

  buildModel(k, lit, colliders);

  // the leaderboard screen faces into the room from the front wall
  const B = BOARDS;
  const bz = B.z - 0.05;
  k.paint.box(B.width + 0.12, B.height + 0.12, 0.08, B.x, B.y, bz, 0x1a1f2b);
  k.steel.box(B.width + 0.12, 0.045, 0.1, B.x, B.y + B.height / 2 + 0.08, bz, BRASS);
  lit.add(B.width, B.height, [B.x, B.y, bz - 0.045], drawBoard, { ry: Math.PI, px: BOARD_PICTURE.w * 150 });
}

/** The model: every part of the museum as a block in its own colour, north to the north. */
function buildModel(k: Batches, lit: Plates, colliders: THREE.BufferGeometry[]): void {
  const M = MODEL;
  const E = EXTENT;
  const s = Math.min(M.width / (E.maxX - E.minX), M.length / (E.maxZ - E.minZ));
  const cx = (E.minX + E.maxX) / 2;
  const cz = (E.minZ + E.maxZ) / 2;
  const px = (v: number) => M.x + (v - cx) * s;
  const pz = (v: number) => M.z + (v - cz) * s;
  const top = M.top + 0.012;
  k.timber.add(place(roundedBox(M.width + 0.24, 0.09, M.length + 0.24, 0.03, 2), M.x, M.top - 0.05, M.z), 0xa9764a);
  k.paint.box(M.width - 0.5, M.top - 0.1, M.length - 0.6, M.x, (M.top - 0.1) / 2, M.z, 0x24346e);
  k.steel.box(M.width - 0.44, 0.08, M.length - 0.54, M.x, 0.05, M.z, DARK_STEEL);
  colliders.push(boxCollider(M.x, 0.45, M.z, M.width + 0.24, 0.9, M.length + 0.24));
  // the ground, painted like the plan
  lit.add(M.width, M.length, [M.x, top, M.z], (c, w, h) => drawPlan(c, 0, 0, w, h, { x: DOME.x, z: DOME.z }), { rx: -Math.PI / 2, px: 240 });
  LAYOUT.halls.forEach((g) => {
    const a = g.area;
    const tall = TALL[g.id] * s * 1.9;
    const w = (a.maxX - a.minX) * s;
    const d = (a.maxZ - a.minZ) * s;
    const colour = HALL_COLOURS[g.id].main;
    if (TALL[g.id] < 5) return;
    // the building stands on part of its ground, so that its number on the plan can still be read beside it
    const deep = d * (g.id === 'main' || g.id === 'tcm' ? 0.8 : 0.42);
    const back = a.maxZ < -30 ? pz(a.minZ) + deep / 2 + d * 0.05 : pz(a.maxZ) - deep / 2 - d * 0.05;
    k.paint.add(place(roundedBox(w * 0.86, tall, deep, 0.008, 2), (px(a.minX) + px(a.maxX)) / 2, top + tall / 2, back), new THREE.Color(colour).lerp(new THREE.Color(0xffffff), 0.18));
    k.paint.box(w * 0.8, 0.006, deep * 0.84, (px(a.minX) + px(a.maxX)) / 2, top + tall + 0.002, back, 0xf2efe6);
  });
  // small landmarks: the dome, the rocket on its pad, the drop tower at the fair, the tents at the camp
  k.steel.add(place(new THREE.SphereGeometry(4.5 * s * 1.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), px(DOME.x), top + 9 * s * 1.9, pz(DOME.z)), 0xcfe6ee);
  k.paint.cyl(0.012, 0.016, 0.15, px(ROCKET.x), top, pz(ROCKET.z), 0xf4f1ea, 10);
  k.paint.cyl(0.001, 0.012, 0.05, px(ROCKET.x), top + 0.15, pz(ROCKET.z), 0xd1482f, 10);
  k.steel.box(0.022, 0.3, 0.022, px(TOWER_AT.x), top + 0.15, pz(TOWER_AT.z), 0xf0c75e);
  k.paint.box(0.06, 0.02, 0.06, px(TOWER_AT.x), top + 0.2, pz(TOWER_AT.z), 0x9b2fa5);
  for (const [tx, tz] of [[62, 96], [76, 106], [92, 94]]) k.paint.add(place(new THREE.ConeGeometry(0.035, 0.045, 5), px(tx), top + 0.022, pz(tz)), 0xe08a3c);
}
