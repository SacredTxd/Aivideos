// The choir's chime bars: eight bars of different length on a timber frame on the stage. A bar that is free at both
// ends sounds lower the longer it is: its frequency goes as 1 over the length squared, so the bar for the high do is
// 1 over the square root of 2 of the length of the bar for the low do. Campfire choir plays them; the rest of the
// time they hang still.
import * as THREE from 'three';
import { boxCollider, place, roundedBox } from '../../core/geo';
import { BARS, HZ, LETTERS, NAMES } from '../../minigames/games/campfire-choir.model';
import { clamp } from '../../core/math';
import { FONT } from '../campus/base/signs';
import { Ghosts } from '../campus/garden/handling';
import type { Batches } from '../hall';
import { CHIMES, STAGE } from './layout';
import { Parts, shape } from '../camp/parts';

export const CHIMES_RIG = 'campfire-choir';
/** one colour for each bar, from low to high */
export const COLOURS = [0xd8412f, 0xe8812a, 0xefc02e, 0x6fb03c, 0x2f9e78, 0x2f86c4, 0x5a5fc0, 0xa14fa8];
const SPACING = 0.31;
const LONGEST = 0.82;
const TOP = 1.5;
const FRAME = 1.68;
const WIDE = 0.17;
export const barLength = (i: number): number => LONGEST * Math.sqrt(HZ[0] / HZ[i]);
export const barX = (i: number): number => (i - (BARS - 1) / 2) * SPACING;

export interface ChimesRig {
  root: THREE.Object3D;
  /** an unseen box round each bar */
  grips: THREE.Object3D[];
  /** an unseen box round all of them: on a small screen the bars are closer together than a finger is wide */
  row: THREE.Object3D;
  /** the bar nearest to where a ray meets the row */
  barAt(ray: THREE.Ray): number;
  /** how far a bar has swung back, in radians, and how brightly it is lit (0 to 1) */
  setBar(i: number, swing: number, lit: number): void;
  /** the mallet in front of a bar, `hit` from 0 (drawn back) to 1 (touching), or null to put it away */
  setMallet(bar: number | null, hit: number): void;
  /** the point above a bar, in the exhibit's own space, for its tag */
  above(i: number): THREE.Vector3;
  /** the bars and the singer; and, where the window is taller than it is wide, the bars alone */
  shot: LocalShot;
  narrow: LocalShot;
}
type LocalShot = { position: [number, number, number]; target: [number, number, number]; fov: number };

export function buildChimes(b: Batches, near: Batches, colliders: THREE.BufferGeometry[]): { object: THREE.Object3D; rig: ChimesRig; dispose(): void } {
  const m = new THREE.Matrix4().makeRotationY(CHIMES.yaw).setPosition(CHIMES.x, STAGE.y, CHIMES.z);
  const half = barX(BARS - 1) + 0.24;
  const wood = (g: THREE.BufferGeometry, colour: number) => b.timber.add(g.applyMatrix4(m), colour);
  for (const s of [-1, 1]) {
    for (const dz of [-0.32, 0.32]) {
      const d = new THREE.Vector3(0, FRAME + 0.1, -dz);
      const g = new THREE.CylinderGeometry(0.032, 0.036, d.length(), 9);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
      wood(g.translate(s * half, (FRAME + 0.1) / 2, dz / 2), 0x7a5a3b);
    }
    wood(place(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 7).rotateX(Math.PI / 2), s * half, 0.42, 0), 0x7a5a3b);
  }
  wood(place(new THREE.CylinderGeometry(0.036, 0.036, half * 2 + 0.24, 10).rotateZ(Math.PI / 2), 0, FRAME, 0), 0x9a7650);
  colliders.push(boxCollider(CHIMES.x, 0.9, CHIMES.z, half * 2, 1.8, 0.5));

  // the names of the notes on a board along the top
  near.paint.add(place(roundedBox(half * 2, 0.17, 0.03, 0.01, 1), 0, FRAME + 0.13, 0.03).applyMatrix4(m), 0x20354a);
  near.plates.xf = m;
  near.plates.add(half * 2 - 0.02, 0.16, [0, FRAME + 0.13, 0.047], (c, w, h) => {
    c.fillStyle = '#20354a';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < BARS; i++) {
      const x = w / 2 + (barX(i) / (half * 2 - 0.02)) * w;
      c.fillStyle = '#fff6df';
      c.font = `800 ${h * 0.5}px ${FONT}`;
      c.fillText(i === BARS - 1 ? 'do' : NAMES[i], x, h * 0.36);
      c.fillStyle = '#ffd98a';
      c.font = `700 ${h * 0.32}px ${FONT}`;
      c.fillText(LETTERS[i], x, h * 0.78);
    }
  }, { px: 420 });
  near.plates.xf = null;

  const object = new THREE.Group();
  object.name = 'beach-chimes';
  object.position.set(CHIMES.x, STAGE.y, CHIMES.z);
  object.rotation.y = CHIMES.yaw;
  const shapes = Object.fromEntries(
    COLOURS.map((colour, i) => {
      const len = barLength(i);
      return [
        `bar${i}`,
        shape([
          [roundedBox(WIDE, len, 0.022, 0.009, 2).translate(0, TOP - FRAME - len / 2, 0), colour],
          [new THREE.CylinderGeometry(0.003, 0.003, FRAME - TOP + len * 0.224, 5).translate(0, (TOP - FRAME - len * 0.224) / 2, -0.014), 0xe8dcc0],
          [new THREE.CylinderGeometry(0.016, 0.016, 0.03, 12).rotateX(Math.PI / 2).translate(0, TOP - FRAME - len * 0.224, 0), 0x1c2733],
        ]),
      ];
    }),
  ) as Record<`bar${number}`, THREE.BufferGeometry>;
  type Part = `bar${number}` | 'mallet';
  const parts = new Parts<Part>('chimes-parts', {
    ...shapes,
    mallet: shape([
      [new THREE.CylinderGeometry(0.008, 0.01, 0.42, 7).translate(0, -0.21, 0), 0xcaa06a],
      [new THREE.SphereGeometry(0.036, 12, 9), 0xf3ead2],
    ]),
  }, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide }));
  object.add(parts.mesh);
  const ghosts = new Ghosts();
  const grips = COLOURS.map((_, i) => ghosts.make(SPACING * 0.92, barLength(i) + 0.1, 0.05, object, barX(i), TOP - barLength(i) / 2, 0));
  const row = ghosts.make(SPACING * BARS, LONGEST + 0.1, 0.05, object, 0, TOP - LONGEST / 2, 0);
  const tone = new THREE.Color();
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();

  const rig: ChimesRig = {
    root: object,
    grips,
    row,
    barAt(ray) {
      object.updateWorldMatrix(true, false);
      plane.set(hit.set(0, 0, 1), 0).applyMatrix4(object.matrixWorld);
      return ray.intersectPlane(plane, hit) ? clamp(Math.round(object.worldToLocal(hit).x / SPACING + (BARS - 1) / 2), 0, BARS - 1) : 0;
    },
    setBar(i, swing, lit) {
      parts.pose(`bar${i}`, barX(i), FRAME, 0, swing, 0, 0);
      parts.colour(`bar${i}`, tone.setScalar(1 + lit * 5));
    },
    setMallet(bar, hit) {
      parts.show('mallet', bar !== null);
      if (bar === null) return;
      const y = TOP - barLength(bar) + 0.1;
      parts.pose('mallet', barX(bar), y, 0.05 + (1 - hit) * 0.2, -0.9 + (1 - hit) * 0.5, 0, 0);
    },
    above: (i) => new THREE.Vector3(barX(i), TOP - barLength(i) - 0.16, 0.05),
    shot: { position: [0.45, 1.5, 4.3], target: [0.45, 1.05, 0], fov: 44 },
    narrow: { position: [0, 1.5, 4.3], target: [0, 1.05, 0], fov: 44 },
  };
  for (let i = 0; i < BARS; i++) rig.setBar(i, 0, 0);
  rig.setMallet(null, 0);
  return {
    object,
    rig,
    dispose() {
      parts.dispose();
      ghosts.dispose();
    },
  };
}
