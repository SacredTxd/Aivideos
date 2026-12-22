// The seatbelt test rig: a half-size seat on a rail, with a padded seat in front of it, carries one of three
// crash dummies (40, 60 and 80 kg) down the rail towards the plane's nose. A green button releases it, a red
// lever sets how hard the brakes slow it, and the buckle on the seat fastens the belt. The dummies wait on a
// shelf above the start of the rail.
// Built around its own origin against the cabin wall: the visitor stands on the +z side, and the sled runs
// towards +x, which is forward in this cabin.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface SeatbeltRig {
  /** the exhibit itself: arrows and the results board are placed in its space */
  root: THREE.Object3D;
  /** what the hand takes hold of: the three dummies (unseen boxes round each), the buckle, the brake lever, the release button */
  dummies: THREE.Object3D[];
  buckle: THREE.Object3D;
  lever: THREE.Object3D;
  release: THREE.Object3D;
  /** the brake lever's line in world space (from the first notch towards the last) and its length in metres */
  leverLine(origin: THREE.Vector3, direction: THREE.Vector3): void;
  leverTravel: number;
  /** 0 = first notch, 1 = last notch */
  setLever(along: number): void;
  setRelease(pressed: number): void;
  /** the sled, by the metres it has travelled from its start */
  setSled(travel: number): void;
  setBelt(on: boolean): void;
  /** put dummy i back on its shelf */
  shelve(i: number): void;
  /** put dummy i on the seat: `travel` of the sled, metres slid `ahead` over the seat, forward `lean` of its body in radians */
  seatDummy(i: number, travel: number, ahead: number, lean: number): void;
  /** hold dummy i in the air at a place in the exhibit's own space */
  carry(i: number, x: number, y: number): void;
  /** the upright plane the dummies are carried in, in world space */
  carryPlane(point: THREE.Vector3, normal: THREE.Vector3): void;
  /** where a dummy sits when the sled is at its start, where the hand carries it, and where the board hangs (exhibit space) */
  hip: { x: number; y: number; z: number };
  carryZ: number;
  board: { x: number; y: number; z: number; w: number; h: number };
  setHighlight(on: boolean): void;
}

const FRAME = 0x59626d;
const TOP = 0.69; // the cabinet's top
const HIP = { x: -1.27, y: 1.03, z: 0.11 };
const SHELF = { y: 1.6, z: 0.1, slots: [-1.46, -1.08, -0.7] };
const SCALE = [0.9, 1, 1.1];
const COLOUR = [0xf2c230, 0xee8f2d, 0xd9532b];
const LEVER = { x: -1.05, z: 0.37, travel: 0.6 };
const RELEASE = { x: -1.5, z: 0.37 };
const BOARD = { x: 0.5, y: 1.835, z: -0.03, w: 1.7, h: 0.41 };
const FRONT = 0.412; // the cabinet's front face
const CARRY_Z = 0.14;

/** A dummy's parts, about the point of the seat it sits on, facing +x: [centre x, y, size x, y, z, leans with the body] */
const PARTS: [number, number, number, number, number, boolean][] = [
  [0, 0.155, 0.17, 0.27, 0.24, true], // body
  [0.01, 0.365, 0.13, 0.14, 0.13, true], // head
  [0.1, 0.045, 0.25, 0.085, 0.22, false], // thighs
  [0.19, -0.085, 0.075, 0.21, 0.2, false], // lower legs, hanging
];
/** the lower legs when the dummy sits on the shelf with its legs out straight */
const STRAIGHT: [number, number, number, number, number, boolean] = [0.325, 0.045, 0.2, 0.075, 0.2, false];

export function build(kit: ExhibitKit): Exhibit<SeatbeltRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.1, 0.64, 0.72, -0.15, 0.32, 0.05, 0x1f5f77);
  kit.timber.box(3.2, 0.05, 0.8, -0.15, TOP - 0.025, 0.05, 0xc9a877);
  // the back panel
  kit.paint.box(3.1, 1.36, 0.03, -0.15, 1.37, -0.07, FRAME);
  kit.paint.box(3.04, 1.3, 0.03, -0.15, 1.37, -0.055, 0xf3f1ea);
  // the rail, with a buffer at each end
  for (const z of [0.0, 0.22]) kit.steel.beam([-1.62, TOP + 0.02, z], [1.3, TOP + 0.02, z], 0.03, 0x9aa6b2);
  for (const x of [-1.64, 1.32]) kit.paint.box(0.05, 0.1, 0.3, x, TOP + 0.05, 0.11, 0xd3452f);
  // the shelf the dummies wait on
  kit.timber.box(1.24, 0.03, 0.3, -1.08, SHELF.y - 0.015, SHELF.z + 0.05, 0xc9a877);
  for (const x of [-1.66, -0.5]) kit.steel.beam([x, SHELF.y - 0.03, -0.04], [x, SHELF.y - 0.03, 0.28], 0.025, FRAME);
  // the brake lever's slot with its five notches, and the collar of the release button
  kit.paint.box(LEVER.travel + 0.08, 0.012, 0.045, LEVER.x + LEVER.travel / 2, TOP + 0.006, LEVER.z, 0x2a2f38);
  for (let n = 0; n < 5; n++) kit.paint.box(0.012, 0.014, 0.09, LEVER.x + (n * LEVER.travel) / 4, TOP + 0.007, LEVER.z, 0xf3f1ea);
  kit.paint.cyl(0.07, 0.075, 0.02, RELEASE.x, TOP, RELEASE.z, 0x2a2f38, 18);
  kit.colliders.push(boxCollider(-0.15, 1.0, 0.05, 3.3, 2.0, 0.86));

  /* ---- printed plates ---- */
  const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string, weight = 700, max?: number) => {
    c.fillStyle = colour;
    c.font = `${weight} ${size}px ${BODY}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(s, x, y, max);
  };
  // the board, as it looks before a run has been made (the experiment draws its own over it)
  kit.plates.add(BOARD.w, BOARD.h, [BOARD.x, BOARD.y, -0.037], (c, w, h) => {
    c.fillStyle = '#14213a';
    c.fillRect(0, 0, w, h);
    text(c, 'FORCE FROM THE BELT', w / 2, h * 0.24, h * 0.15, '#bfe6f0', 800, w * 0.9);
    text(c, 'resultant force = mass × acceleration', w / 2, h * 0.52, h * 0.17, '#ffffff', 700, w * 0.9);
    text(c, 'F = ma', w / 2, h * 0.8, h * 0.17, '#ffd166', 800);
  });
  // the mass of each dummy, under its place on the shelf
  SHELF.slots.forEach((x, i) => {
    kit.plates.add(0.26, 0.07, [x, SHELF.y - 0.07, SHELF.z + 0.202], (c, w, h) => {
      c.fillStyle = '#14213a';
      c.fillRect(0, 0, w, h);
      text(c, `${[40, 60, 80][i]} kg`, w / 2, h * 0.54, h * 0.7, '#ffffff', 800);
    });
  });
  // the brake lever's scale and the release button's name, on the cabinet's front
  kit.plates.add(0.84, 0.12, [LEVER.x + LEVER.travel / 2, 0.59, FRONT], (c, w, h) => {
    c.fillStyle = '#7a1f14';
    c.fillRect(0, 0, w, h);
    const at = (n: number) => ((0.12 + (n * LEVER.travel) / 4) / 0.84) * w;
    for (let n = 0; n < 5; n++) text(c, String(n + 1), at(n), h * 0.34, h * 0.5, '#ffffff', 800);
    text(c, 'BRAKES: deceleration of the seat in m/s²', w / 2, h * 0.8, h * 0.26, '#ffd9cf', 600, w * 0.94);
  });
  kit.plates.add(0.34, 0.12, [RELEASE.x, 0.59, FRONT], (c, w, h) => {
    c.fillStyle = '#1d6b3a';
    c.fillRect(0, 0, w, h);
    text(c, 'RELEASE', w / 2, h * 0.34, h * 0.42, '#ffffff', 800, w * 0.9);
    text(c, 'sends the seat off', w / 2, h * 0.78, h * 0.26, '#d6f5df', 600, w * 0.92);
  });
  kit.plates.add(
    1.5,
    0.3,
    [0.5, 0.3, FRONT],
    (c, w, h) => {
      c.fillStyle = '#0f4c63';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffffff';
      c.font = `800 ${h * 0.4}px ${FONT}`;
      c.fillText('Seatbelt sign', w / 2, h * 0.36);
      c.font = `600 ${h * 0.2}px ${BODY}`;
      c.fillStyle = '#bfe6f0';
      c.fillText('Brake the seat with the belt undone, then fastened', w / 2, h * 0.76, w * 0.94);
    },
    { px: 300 },
  );
  kit.plates.add(0.9, 0.09, [0.85, 0.6, FRONT], (c, w, h) => {
    c.fillStyle = '#1f5f77';
    c.fillRect(0, 0, w, h);
    text(c, 'Each run is shown at half speed', w / 2, h * 0.54, h * 0.5, '#e8f4f8', 600, w * 0.94);
  });

  /* ---- the sled: a seat, the padded seat in front of it, and the trolley under them ---- */
  const sledMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x000000 });
  const wheel = (x: number, z: number) => tint(place(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14), x, -0.265, z, Math.PI / 2), 0x2a2f38);
  const sled = new THREE.Mesh(
    merge([
      tint(place(roundedBox(0.22, 0.05, 0.3, 0.02, 2), 0.03, -0.025, 0), 0x235f86), // seat
      tint(place(roundedBox(0.05, 0.46, 0.3, 0.02, 2), -0.123, 0.2, 0, 0, 0, 0.05), 0x235f86), // its back
      tint(place(new THREE.BoxGeometry(0.1, 0.17, 0.24), 0, -0.135, 0), 0x6b7682), // its leg
      tint(place(new THREE.BoxGeometry(0.9, 0.03, 0.3), 0.16, -0.235, 0), 0x3a424d), // the trolley
      tint(place(roundedBox(0.08, 0.62, 0.3, 0.03, 2), 0.4875, 0.09, 0), 0x2d7aa8), // the seat in front
      tint(place(new THREE.BoxGeometry(0.08, 0.06, 0.035), 0.02, 0.03, 0.166), 0xb9c1ca), // the buckle
      tint(place(new THREE.BoxGeometry(0.035, 0.03, 0.012), 0.02, 0.03, 0.188), 0xd3452f),
      wheel(-0.2, -0.11),
      wheel(-0.2, 0.11),
      wheel(0.5, -0.11),
      wheel(0.5, 0.11),
    ]),
    sledMat,
  );
  sled.position.set(HIP.x, HIP.y, HIP.z);
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x14213a, roughness: 0.8 });
  const belt = new THREE.Mesh(place(new THREE.BoxGeometry(0.2, 0.035, 0.29), 0.035, 0.085, 0, 0, 0, 0.5), beltMat);
  belt.visible = false;
  // unseen boxes to take hold of: they cost no drawing
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), unseen);
  buckle.position.set(0.02, 0.03, 0.17);
  sled.add(belt, buckle);
  object.add(sled);

  /* ---- the three dummies: twelve blocks drawn in one go ---- */
  const block = roundedBox(1, 1, 1, 0.24, 2);
  const dummyMat = new THREE.MeshStandardMaterial({ roughness: 0.55 });
  const blocks = new THREE.InstancedMesh(block, dummyMat, 12);
  blocks.frustumCulled = false;
  const colour = new THREE.Color();
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) blocks.setColorAt(i * 4 + k, colour.set(COLOUR[i]).multiplyScalar(k === 1 ? 0.82 : 1));
  object.add(blocks);
  const boxGeo = new THREE.BoxGeometry(0.34, 0.52, 0.28);
  const dummies = SCALE.map((s) => {
    const m = new THREE.Mesh(boxGeo, unseen);
    m.scale.setScalar(s);
    object.add(m);
    return m;
  });
  const base = new THREE.Matrix4();
  const turn = new THREE.Matrix4();
  const part = new THREE.Matrix4();
  const out = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const pose = (i: number, x: number, y: number, z: number, ry: number, lean: number, straight: boolean) => {
    const s = SCALE[i];
    base.compose(at.set(x, y, z), q.setFromAxisAngle(UP, ry), size.setScalar(s));
    turn.makeRotationZ(-lean); // a forward lean tips the head towards +x
    PARTS.forEach((p, k) => {
      const [cx, cy, sx, sy, sz, leans] = k === 3 && straight ? STRAIGHT : p;
      part.compose(at.set(cx, cy, 0), q.identity(), size.set(sx, sy, sz));
      out.copy(base);
      if (leans) out.multiply(turn);
      blocks.setMatrixAt(i * 4 + k, out.multiply(part));
    });
    blocks.instanceMatrix.needsUpdate = true;
    // the unseen box round it
    at.set(0.07 * s, 0.17 * s, 0).applyAxisAngle(UP, ry);
    dummies[i].position.set(x + at.x, y + at.y, z + at.z);
    dummies[i].rotation.y = ry;
  };

  /* ---- the brake lever and the release button ---- */
  const leverMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, emissive: 0x000000 });
  const lever = new THREE.Mesh(merge([tint(place(new THREE.SphereGeometry(0.045, 16, 12), 0, 0.13, 0), 0xd3452f), tint(place(new THREE.CylinderGeometry(0.013, 0.013, 0.12, 10), 0, 0.06, 0), 0xb9c1ca)]), leverMat);
  lever.position.set(LEVER.x, TOP, LEVER.z);
  const leverHome = new THREE.Object3D();
  leverHome.position.copy(lever.position);
  const releaseMat = new THREE.MeshStandardMaterial({ color: 0x2fa856, roughness: 0.45, emissive: 0x000000 });
  const release = new THREE.Mesh(place(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 20), 0, 0.025, 0), releaseMat);
  release.position.set(RELEASE.x, TOP + 0.02, RELEASE.z);
  object.add(lever, leverHome, release);

  const rig: SeatbeltRig = {
    root: object,
    dummies,
    buckle,
    lever,
    release,
    leverLine(origin, direction) {
      leverHome.updateWorldMatrix(true, false);
      origin.setFromMatrixPosition(leverHome.matrixWorld);
      direction.setFromMatrixColumn(leverHome.matrixWorld, 0).normalize();
    },
    leverTravel: LEVER.travel,
    setLever(along) {
      lever.position.x = LEVER.x + Math.max(0, Math.min(1, along)) * LEVER.travel;
    },
    setRelease(pressed) {
      release.position.y = TOP + 0.02 - Math.max(0, Math.min(1, pressed)) * 0.018;
    },
    setSled(travel) {
      sled.position.x = HIP.x + travel;
    },
    setBelt(on) {
      belt.visible = on;
    },
    shelve(i) {
      pose(i, SHELF.slots[i], SHELF.y, SHELF.z, -Math.PI / 2, 0, true);
    },
    seatDummy(i, travel, ahead, lean) {
      pose(i, HIP.x + travel + ahead, HIP.y, HIP.z, 0, lean, false);
    },
    carry(i, x, y) {
      pose(i, x, y, CARRY_Z, 0, 0, false);
    },
    carryPlane(point, normal) {
      object.updateWorldMatrix(true, false);
      point.set(0, 0, CARRY_Z).applyMatrix4(object.matrixWorld);
      normal.setFromMatrixColumn(object.matrixWorld, 2).normalize();
    },
    hip: HIP,
    carryZ: CARRY_Z,
    board: BOARD,
    setHighlight(on) {
      leverMat.emissive.setHex(on ? 0x4a1208 : 0x000000);
      releaseMat.emissive.setHex(on ? 0x0c3a1a : 0x000000);
    },
  };
  for (let i = 0; i < 3; i++) rig.shelve(i);

  return {
    object,
    rig,
    shot: { position: [-0.15, 1.62, 4.1], target: [-0.15, 1.47, 0.1], fov: 46 },
    dispose() {
      sled.geometry.dispose();
      sledMat.dispose();
      belt.geometry.dispose();
      beltMat.dispose();
      unseen.dispose();
      buckle.geometry.dispose();
      block.dispose();
      dummyMat.dispose();
      blocks.dispose();
      boxGeo.dispose();
      lever.geometry.dispose();
      leverMat.dispose();
      release.geometry.dispose();
      releaseMat.dispose();
    },
  };
}
