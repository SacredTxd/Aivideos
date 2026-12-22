// The inside of the jet. `buildCabin` makes the room itself (floor, ceiling, bulkheads and the partitions
// by the doors), which can be glimpsed from the airstairs. `buildBays` makes the furniture of the six bays:
// rows of seats down one side, the exhibit's wall on the other.
import * as THREE from 'three';
import { boxCollider, place, roundedBox } from '../../core/geo';
import type { Batch } from '../campus/base/kit';
import type { Batches } from '../hall';
import { FONT, BODY, HALL_COLOURS } from '../campus/base/signs';
import { ANCHORS, BAY_LENGTH, BAYS, CABIN_FLOOR, JET } from './layout';
import { buildLining, LINING } from './jet';

const F = CABIN_FLOOR;
const wx = (X: number) => JET.x + X;
const wz = (Z: number) => JET.z + Z;
/** half the width of the cabin at a height above its floor */
const halfWidth = (above: number) => Math.sqrt(LINING * LINING - (above - JET.floorDrop) ** 2);

const CARPET = 0x35526a;
const AISLE = 0x27839c;
const PANEL = 0xe6e2d8;

/** `liner` takes the smooth wall and ceiling panels; it is drawn with the jet's own gloss paint. */
export function buildCabin(b: Batches, liner: Batch): { colliders: THREE.BufferGeometry[]; glow: THREE.BufferGeometry[] } {
  const colliders: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  const x0 = JET.cabinStart;
  const x1 = JET.cabinEnd;
  const mid = (x0 + x1) / 2;
  const len = x1 - x0;
  buildLining(liner);

  // floor: carpet with a lighter aisle
  b.paint.box(len + 0.3, 0.1, 5.0, wx(mid), F - 0.05, wz(0), CARPET);
  b.paint.box(JET.partitions[1] - JET.partitions[0], 0.012, 1.3, wx((JET.partitions[0] + JET.partitions[1]) / 2), F + 0.006, wz(0), AISLE);
  colliders.push(boxCollider(wx(mid), F - 0.2, wz(0), len + 0.3, 0.4, 5.0));
  // ceiling, with two long lamps
  const cw = halfWidth(JET.ceiling);
  liner.add(place(new THREE.PlaneGeometry(len + 0.2, cw * 2).rotateX(Math.PI / 2), wx(mid), F + JET.ceiling, wz(0)), 0xf2efe8);
  colliders.push(boxCollider(wx(mid), F + JET.ceiling + 0.1, wz(0), len, 0.2, 5.0));
  for (const Z of [-1.25, 1.25]) glow.push(place(new THREE.BoxGeometry(len - 0.6, 0.03, 0.16), wx(mid), F + JET.ceiling - 0.02, wz(Z)));

  // the bulkheads at either end
  for (const [X, dir] of [
    [x0, 1],
    [x1, -1],
  ] as const) {
    liner.box(0.12, JET.ceiling + 0.4, 5.0, wx(X - dir * 0.06), F + JET.ceiling / 2, wz(0), PANEL);
    colliders.push(boxCollider(wx(X - dir * 0.06), F + JET.ceiling / 2, wz(0), 0.14, JET.ceiling, 5.0));
  }
  // the flight deck's door, shut, with a welcome beside it
  liner.box(0.05, 2.0, 0.8, wx(x0 + 0.03), F + 1.0, wz(0), 0xcfcac0);
  b.steel.box(0.07, 0.04, 0.14, wx(x0 + 0.05), F + 1.02, wz(0.28), 0x8d949c);
  b.plates.add(
    1.25,
    0.62,
    [wx(x0 + 0.012), F + 1.5, wz(-1.25)],
    (c, w, h) => {
      c.fillStyle = HALL_COLOURS.plane.dark;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.font = `700 ${Math.round(h * 0.2)}px ${FONT}`;
      c.fillText('Welcome aboard', w / 2, h * 0.4, w * 0.9);
      c.font = `500 ${Math.round(h * 0.115)}px ${BODY}`;
      c.fillStyle = HALL_COLOURS.plane.light;
      c.fillText('Walk down the aisle.', w / 2, h * 0.64, w * 0.9);
      c.fillText('There is an exhibit in every bay.', w / 2, h * 0.82, w * 0.9);
    },
    { ry: Math.PI / 2 },
  );

  // the partitions between the doors and the bays, open at the aisle
  for (const X of JET.partitions) {
    for (const side of [-1, 1]) {
      liner.box(0.08, JET.ceiling, 1.82, wx(X), F + JET.ceiling / 2, wz(side * 1.56), PANEL);
      colliders.push(boxCollider(wx(X), F + JET.ceiling / 2, wz(side * 1.56), 0.1, JET.ceiling, 1.82));
      liner.box(0.1, JET.ceiling, 0.06, wx(X), F + JET.ceiling / 2, wz(side * 0.66), 0x1c7f9c);
    }
    liner.box(0.08, 0.34, 1.3, wx(X), F + JET.ceiling - 0.17, wz(0), PANEL);
  }
  return { colliders, glow };
}

/** One seat, facing the nose. `X` is the middle of its cushion. */
function seat(b: Batches, X: number, Z: number, colour: number): void {
  b.paint.add(place(roundedBox(0.5, 0.16, 0.48, 0.05, 2), wx(X), F + 0.45, wz(Z)), colour);
  b.paint.add(place(roundedBox(0.13, 0.78, 0.48, 0.05, 2), wx(X + 0.3), F + 0.86, wz(Z), 0, 0, -0.12), colour);
  b.paint.box(0.09, 0.2, 0.36, wx(X + 0.3), F + 1.2, wz(Z), 0xeef1f3);
  b.paint.box(0.38, 0.37, 0.4, wx(X + 0.02), F + 0.185, wz(Z), 0x2a3038);
}

export function buildBays(b: Batches, liner: Batch): { colliders: THREE.BufferGeometry[] } {
  const colliders: THREE.BufferGeometry[] = [];
  BAYS.forEach((bay, i) => {
    // the seats are on the side the exhibit is not
    const side = bay.side === 'north' ? 1 : -1;
    const mid = bay.from + BAY_LENGTH / 2;
    // The rows open out in the middle of the bay: the exhibit opposite is looked at from there, over the
    // seats and from against this wall, and a headrest must not stand in front of the camera.
    for (let r = 0; r < 4; r++) {
      const X = bay.from + [0.3, 1.18, 2.62, 3.5][r];
      const colour = (i + r) % 2 ? 0x2a7f99 : 0x235f86;
      for (const Z of [0.95, 1.47, 1.99]) seat(b, X, side * Z, colour);
      for (const Z of [0.69, 1.21, 1.73, 2.25]) b.paint.box(0.42, 0.05, 0.05, wx(X + 0.04), F + 0.66, wz(side * Z), 0x2a3038);
    }
    colliders.push(boxCollider(wx(mid), F + 0.65, wz(side * 1.57), BAY_LENGTH, 1.3, 1.76));
    // the lockers over the seats
    liner.add(place(roundedBox(BAY_LENGTH - 0.06, 0.44, 0.76, 0.08, 2), wx(mid), F + 2.16, wz(side * 1.63)), 0xe9e6de);
    b.paint.box(BAY_LENGTH - 0.5, 0.03, 0.02, wx(mid), F + 2.03, wz(side * 1.255), 0x8d949c);
    colliders.push(boxCollider(wx(mid), F + 2.2, wz(side * 1.7), BAY_LENGTH, 0.5, 0.9));
    // a mat in the aisle where the visitor stands
    b.paint.box(1.5, 0.012, 1.24, wx(mid), F + 0.014, wz(0), 0x3aa3bd);
  });
  // the galley at the back has a mat too
  const galley = ANCHORS['plane-alloy'];
  b.paint.box(1.5, 0.012, 1.24, galley.x, F + 0.008, wz(0), 0x3aa3bd);
  return { colliders };
}
