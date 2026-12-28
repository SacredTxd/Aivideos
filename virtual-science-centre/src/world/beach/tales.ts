// The storyteller's corner on the land side of the campfire: a tent with an open front and the tarot table under it,
// and two painted wheels, one with the twelve animals of the Chinese calendar and one with the twelve signs. What
// they tell is on the pages src/pages/tarot.ts and src/pages/zodiacs.ts.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place, roundedBox } from '../../core/geo';
import type { Host, Interactable, Lamp } from '../../core/types';
import { ANIMALS, ZODIAC } from '../../pages/fireside/zodiacs.model';
import type { Batch } from '../campus/base/kit';
import { FONT } from '../campus/base/signs';
import type { Batches } from '../hall';
import type { Pool } from '../lamplight';
import { ZH } from '../tcm/signs';
import { ANIMAL_WHEEL, SIGN_WHEEL, TENT } from './layout';
import { groundY } from './terrain';
import { plankSign } from './things';

const [POLE, RED, CREAM, GOLD, TEAL] = [0x7a5a3a, 0xb5523f, 0xf3e6c8, 0xe2b04a, 0x2b6f78];

/** A wheel of twelve fields with a word round the hub, painted on a square board. */
const wheel = (title: string, ink: string, mark: (c: CanvasRenderingContext2D, i: number, r: number) => void) => (c: CanvasRenderingContext2D, w: number, h: number): void => {
  c.fillStyle = '#6b4a2e';
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h / 2);
  const r = Math.min(w, h) * 0.48;
  for (let i = 0; i < 12; i++) {
    const [a, b] = [((i - 0.5) / 12) * Math.PI * 2 - Math.PI / 2, ((i + 0.5) / 12) * Math.PI * 2 - Math.PI / 2];
    c.beginPath();
    c.moveTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
    c.arc(0, 0, r, a, b);
    c.arc(0, 0, r * 0.42, b, a, true);
    c.closePath();
    c.fillStyle = i % 2 ? '#f3dfb6' : '#fbeed0';
    c.fill();
    c.strokeStyle = '#6b4a2e';
    c.lineWidth = r * 0.02;
    c.stroke();
    c.save();
    c.translate(Math.cos((a + b) / 2) * r * 0.72, Math.sin((a + b) / 2) * r * 0.72);
    mark(c, i, r);
    c.restore();
  }
  c.beginPath();
  c.arc(0, 0, r * 0.38, 0, 7);
  c.fillStyle = ink;
  c.fill();
  c.fillStyle = '#fff3d6';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  title.split(' ').forEach((t, i) => {
    let size = r * 0.2;
    c.font = `800 ${size}px ${FONT}`;
    while (c.measureText(t).width > r * 0.62 && size > 6) c.font = `800 ${(size -= 1)}px ${FONT}`;
    c.fillText(t, 0, (i - 0.5) * r * 0.2);
  });
  c.restore();
};
const animals = wheel('Twelve animals', '#a83e2c', (c, i, r) => {
  c.fillStyle = '#5a2616';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `700 ${r * 0.3}px ${ZH}`;
  c.fillText(ANIMALS[i].zh, 0, 0);
});
const signs = wheel('Twelve signs', '#1f5863', (c, i, r) => {
  c.translate(-r * 0.17, -r * 0.17);
  c.scale((r * 0.34) / 24, (r * 0.34) / 24);
  c.strokeStyle = '#173f48';
  c.lineWidth = 2.4;
  c.lineCap = c.lineJoin = 'round';
  c.stroke(new Path2D(ZODIAC[i].path));
});

export function buildTales(b: Batches, near: Batches, cloth: Batch, colliders: THREE.BufferGeometry[]): { lamps: Lamp[]; pools: Pool[]; interactables(host: () => Host | null): Interactable[] } {
  const T = TENT;
  const y0 = groundY(T.x, T.z);
  const m = new THREE.Matrix4().makeRotationY(T.yaw).setPosition(T.x, y0, T.z);
  const at = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z).applyMatrix4(m);

  /* ---- the tent: four poles, a striped roof that comes to a point, and a cloth at the back; it opens to the fire (+z) ---- */
  const [half, tall, top] = [T.half, 2.25, 3.25];
  for (const t of [b.timber, b.paint, near.paint, near.timber, near.lamp, near.plates, cloth]) t.xf = m;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.timber.cyl(0.04, 0.05, tall + 0.35, sx * half, -0.3, sz * half, POLE, 8);
    colliders.push(cylinderCollider(sx * half, sz * half, 0.07, 2.4).applyMatrix4(m));
  }
  const sheet = (p: [number, number, number][], colour: number): void => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3));
    g.computeVertexNormals();
    cloth.add(g, colour);
  };
  const eave = half + 0.18;
  const n = 6;
  for (let side = 0; side < 4; side++) {
    const turn = (x: number, y: number, z: number): [number, number, number] => {
      const a = (side * Math.PI) / 2;
      return [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
    };
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [-eave + (2 * eave * i) / n, -eave + (2 * eave * (i + 1)) / n];
      const colour = i % 2 ? CREAM : RED;
      // the roof hangs in a little between the eave and the point
      const [mid, hang] = [0.45, tall + (top - tall) * 0.36];
      sheet([turn(u0, tall, eave), turn(u1, tall, eave), turn(u1 * mid, hang, eave * mid)], colour);
      sheet([turn(u0, tall, eave), turn(u1 * mid, hang, eave * mid), turn(u0 * mid, hang, eave * mid)], colour);
      sheet([turn(u0 * mid, hang, eave * mid), turn(u1 * mid, hang, eave * mid), turn(0, top, 0)], colour);
      // and a hem with points
      sheet([turn(u0, tall, eave), turn((u0 + u1) / 2, tall - 0.26, eave + 0.02), turn(u1, tall, eave)], colour);
    }
  }
  for (let i = 0; i < 8; i++) {
    // the cloth at the back, in soft folds
    const [u0, u1] = [-half + (2 * half * i) / 8, -half + (2 * half * (i + 1)) / 8];
    const [z0, z1] = [-half + (i % 2 ? 0.07 : -0.03), -half + (i % 2 ? -0.03 : 0.07)];
    sheet([[u0, 0.08, z0], [u1, 0.08, z1], [u1, tall, z1]], TEAL);
    sheet([[u0, 0.08, z0], [u1, tall, z1], [u0, tall, z0]], TEAL);
  }
  colliders.push(boxCollider(0, 1.1, -half, half * 2, 2.2, 0.12).applyMatrix4(m));
  b.paint.add(place(new THREE.SphereGeometry(0.07, 10, 8), 0, top + 0.03, 0), GOLD);

  /* ---- under it: a rug, a low round table with a cloth, the cards, two cushions and a lantern ---- */
  near.paint.add(place(new THREE.CylinderGeometry(1.15, 1.15, 0.02, 28), 0, 0.05, 0.1), 0x8d3b52);
  near.paint.add(place(new THREE.CylinderGeometry(0.98, 0.98, 0.022, 28), 0, 0.052, 0.1), GOLD);
  near.paint.add(place(new THREE.CylinderGeometry(0.94, 0.94, 0.024, 28), 0, 0.054, 0.1), 0x8d3b52);
  near.paint.add(place(new THREE.CylinderGeometry(0.56, 0.6, 0.62, 24), 0, 0.36, -0.15), 0x3a2b5c);
  near.paint.add(place(new THREE.CylinderGeometry(0.6, 0.6, 0.02, 24), 0, 0.68, -0.15), 0x4d3a78);
  colliders.push(cylinderCollider(0, -0.15, 0.6, 0.75).applyMatrix4(m));
  const card = (x: number, z: number, turn: number, y: number, colour: number): void => void near.paint.add(place(new THREE.BoxGeometry(0.115, 0.004, 0.16), x, y, z, 0, turn, 0), colour);
  for (let i = 0; i < 6; i++) card(-0.32, -0.28, 0.2 + i * 0.03, 0.695 + i * 0.005, 0xa83e2c);
  for (const [i, c] of [0x1c2550, 0x1c2550, 0xa83e2c].entries()) card(-0.14 + i * 0.19, 0.08 - (i % 2) * 0.03, -0.08 + i * 0.08, 0.694, c);
  for (const x of [-0.14, 0.05]) near.paint.add(place(new THREE.CylinderGeometry(0.03, 0.03, 0.002, 10), x, 0.6985, x < 0 ? 0.08 : 0.05), GOLD);
  for (const [x, c] of [[-0.42, 0xd9a441], [0.44, 0x3f6f7c]] as const) near.paint.add(place(roundedBox(0.46, 0.14, 0.46, 0.06, 2), x, 0.13, 0.86, 0, x, 0), c);
  // the lantern on the table and one that hangs from the roof
  for (const [x, y, z] of [[0.33, 0.69, -0.33], [0, 1.98, 0]]) {
    near.paint.add(place(new THREE.CylinderGeometry(0.07, 0.08, 0.03, 8), x, y + 0.015, z), 0x2c3035);
    near.lamp.add(place(new THREE.CylinderGeometry(0.055, 0.06, 0.15, 8), x, y + 0.105, z), 0xffd58a);
    near.paint.add(place(new THREE.ConeGeometry(0.09, 0.08, 8), x, y + 0.22, z), 0x2c3035);
  }
  near.timber.cyl(0.008, 0.008, 1.0, 0, 2.24, 0, POLE, 5);
  near.plates.add(1.5, 0.3, [0, 2.0, half + 0.24], (c, w, h) => {
    c.fillStyle = '#3a2b5c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffe2a4';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let size = h * 0.66;
    c.font = `800 ${size}px ${FONT}`;
    while (c.measureText('Tarot table').width > w * 0.9 && size > 6) c.font = `800 ${(size -= 1)}px ${FONT}`;
    c.fillText('Tarot table', w / 2, h * 0.54);
  }, { px: 340 });
  near.paint.box(1.56, 0.36, 0.03, 0, 2.0, half + 0.215, 0x7a5a3a);
  for (const t of [b.timber, b.paint, near.paint, near.timber, near.lamp, near.plates, cloth]) t.xf = null;

  /* ---- the two wheels ---- */
  for (const [w, draw] of [[ANIMAL_WHEEL, animals], [SIGN_WHEEL, signs]] as const) plankSign(b, near, colliders, { ...w, w: 1.5, h: 1.5, y: 1.35, draw, px: 420 });

  const lamp = at(0, 1.8, 0.3);
  const spot = (x: number, z: number, yaw: number, out: number): THREE.Vector3 => new THREE.Vector3(x + Math.sin(yaw) * out, groundY(x, z), z + Math.cos(yaw) * out);
  const open = (id: string, position: THREE.Vector3, radius: number, prompt: string, page: string, host: () => Host | null): Interactable => ({ id, kind: 'use', position, radius, prompt, onInteract: () => host()?.open(page) });
  return {
    lamps: [{ position: lamp.toArray(), colour: 0xffc27a, intensity: 9, distance: 8 }],
    pools: [{ x: T.x, y: y0 + 0.09, z: T.z, r: 2.6, colour: 0xffb868, strength: 0.1 }],
    interactables: (host) => [
      open('beach-tarot-table', at(0, 0, 0.75), 1.5, 'Sit down at the tarot table', 'tarot', host),
      open('beach-wheel-animals', spot(ANIMAL_WHEEL.x, ANIMAL_WHEEL.z, ANIMAL_WHEEL.yaw, 0.7), 1.6, 'Look at the twelve animals', 'zodiacs#animals', host),
      open('beach-wheel-signs', spot(SIGN_WHEEL.x, SIGN_WHEEL.z, SIGN_WHEEL.yaw, 0.7), 1.6, 'Look at the twelve signs', 'zodiacs#signs', host),
    ],
  };
}
