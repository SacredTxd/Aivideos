// The three supply levers in front of the control desk, for the game "Keep the lights on": gas, battery and
// solar. The frame and its labels go into the hall's batches; the levers themselves are one mesh (one draw call).
// While the game runs it puts its own screen over the diagram on the wall behind the desk: `screen` says where.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../core/geo';
import { BODY, FONT } from '../campus/base/signs';
import type { Batches } from '../hall';
import { DESK } from './layout';

export interface DeskRig {
  /** the group to add the game's own things to; its origin is the world's */
  group: THREE.Group;
  /** what the hand takes hold of: the knobs of the gas, battery and solar levers */
  knobs: THREE.Object3D[];
  /** put lever i somewhere on its travel, 0 (towards the player) to 1 (pushed away) */
  set(i: number, at: number): void;
  /** how far a knob rises and moves away over its whole travel, for turning a drag into a place: world direction and metres */
  travel: { dir: THREE.Vector3; length: number };
  screen: { position: THREE.Vector3; width: number; height: number; yaw: number };
  /** where the player stands to work the levers, and where the middle of the levers is */
  middle: THREE.Vector3;
}

const X = 104.42;
const TOP = 0.94;
const SPREAD = 0.62;
const LENGTH = 0.42;
const SWING = 0.62;
/** left to right for someone facing the desk (they look east, so south is on their right) */
const LEVERS = [
  { name: 'Gas', note: 'slow', colour: 0xd2561f, z: DESK.z - SPREAD },
  { name: 'Battery', note: 'give or take', colour: 0x2f8f5b, z: DESK.z },
  { name: 'Solar', note: 'panels in use', colour: 0xe2a51f, z: DESK.z + SPREAD },
];

export function buildDesk(b: Batches, colliders: THREE.BufferGeometry[]): { object: THREE.Object3D; rig: DeskRig; dispose(): void } {
  const group = new THREE.Group();
  group.name = 'power-levers';
  b.paint.box(0.44, TOP - 0.02, 2.0, X, (TOP - 0.02) / 2, DESK.z, 0x2f3841);
  b.paint.box(0.48, 0.03, 2.04, X, TOP - 0.01, DESK.z, 0x4a5560);
  for (const l of LEVERS) {
    // a slot with a scale of notches beside it
    b.paint.box(0.3, 0.012, 0.06, X, TOP + 0.008, l.z, 0x14191e);
    for (let k = 0; k <= 4; k++) b.paint.box(0.016, 0.008, 0.05, X - 0.13 + k * 0.065, TOP + 0.008, l.z + 0.075, 0xe8e4d8);
  }
  b.plates.add(1.96, 0.3, [X - 0.226, TOP - 0.2, DESK.z], (g, w, h) => {
    g.fillStyle = '#1e262d';
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    LEVERS.forEach((l, i) => {
      const x = w / 2 + ((i - 1) * SPREAD * w) / 1.96;
      g.fillStyle = `#${new THREE.Color(l.colour).getHexString()}`;
      g.fillRect(x - w * 0.13, h * 0.08, w * 0.26, h * 0.06);
      g.fillStyle = '#ffffff';
      g.font = `800 ${h * 0.4}px ${FONT}`;
      g.fillText(l.name, x, h * 0.43);
      g.fillStyle = '#c9d2d9';
      g.font = `600 ${h * 0.23}px ${BODY}`;
      g.fillText(l.note, x, h * 0.78);
    });
  }, { ry: -Math.PI / 2, px: 300 });
  colliders.push(boxCollider(X, 0.7, DESK.z, 0.5, 1.4, 2.06));

  // one lever: a steel rod with a round grip, turning about its foot. The grip takes the lever's own colour.
  const geometry = merge([
    tint(place(new THREE.CylinderGeometry(0.016, 0.02, LENGTH, 8), 0, LENGTH / 2, 0), 0xffffff),
    tint(place(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 14), 0, LENGTH, 0, Math.PI / 2), 0xffffff),
  ]);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.2 });
  const levers = new THREE.InstancedMesh(geometry, material, LEVERS.length);
  levers.name = 'power-levers';
  levers.frustumCulled = false;
  const colour = new THREE.Color();
  LEVERS.forEach((l, i) => levers.setColorAt(i, colour.setHex(l.colour)));
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const knobs = LEVERS.map(() => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.26), unseen);
    group.add(m);
    return m;
  });
  group.add(levers);
  const M = new THREE.Matrix4();
  const P = new THREE.Vector3();
  const Q = new THREE.Quaternion();
  const ONE = new THREE.Vector3(1, 1, 1);
  const Z = new THREE.Vector3(0, 0, 1);
  const set = (i: number, at: number) => {
    // pushed away (east) at 1, pulled towards the player (west) at 0
    const a = (Math.min(1, Math.max(0, at)) * 2 - 1) * SWING;
    levers.setMatrixAt(i, M.compose(P.set(X, TOP, LEVERS[i].z), Q.setFromAxisAngle(Z, -a), ONE));
    levers.instanceMatrix.needsUpdate = true;
    knobs[i].position.set(X + Math.sin(a) * LENGTH, TOP + Math.cos(a) * LENGTH, LEVERS[i].z);
  };
  set(0, 0.6);
  set(1, 0.5);
  set(2, 1);
  return {
    object: group,
    rig: {
      group,
      knobs,
      set,
      travel: { dir: new THREE.Vector3(1, 0, 0), length: 2 * Math.sin(SWING) * LENGTH },
      // (in front of the hall's steel columns, over the back edge of the desk)
      screen: { position: new THREE.Vector3(DESK.x + 1.1, 2.08, DESK.z), width: 3.7, height: 1.627, yaw: -Math.PI / 2 },
      middle: new THREE.Vector3(X, TOP + LENGTH, DESK.z),
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      levers.dispose();
      unseen.dispose();
      knobs.forEach((k) => k.geometry.dispose());
    },
  };
}
