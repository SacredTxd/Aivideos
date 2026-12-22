// The giant open motor: one coil on a shaft between the poles of a magnet, with a split-ring commutator and two
// brushes at the front. Two battery leads clip on to the terminals, the magnet lifts off its rests and turns
// round, a spare cell goes into the holder, and a hand wheel on the front of the shaft turns the coil.
// Built around its own origin: the visitor stands on the +z side and the shaft points at them.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface MotorRig {
  /** what the hand takes hold of: the hand wheel's knob, the magnet's knob, each lead's clip and the spare cell */
  wheel: THREE.Object3D;
  magnetKnob: THREE.Object3D;
  redClip: THREE.Object3D;
  blackClip: THREE.Object3D;
  cell: THREE.Object3D;
  /** the middle of the hand wheel, the shaft's direction (towards the visitor) and the direction of angle zero (to the visitor's right), in world space */
  axis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** the middle of the coil and the exhibit's own x (right), y (up) and z (towards the visitor) directions, in world space */
  frame(origin: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3): void;
  /** the line the clips slide along: a point on it and its direction (to the right), in world space */
  rail(origin: THREE.Vector3, dir: THREE.Vector3): void;
  /** places along that line, in metres from its origin: where each clip is parked, and the two terminals */
  spots: { parkRed: number; parkBlack: number; left: number; right: number };
  /** the coil's radius and the half-length of its sides, in metres */
  coil: { radius: number; half: number };
  /** side A's angle from the x axis, anticlockwise as the visitor sees it */
  setAngle(angle: number): void;
  /** the magnet: how far round it has been turned (0 north pole on the left, π north pole on the right) and how far it is lifted (0..1) */
  setMagnet(turn: number, lift: number): void;
  /** where each clip is along the rail */
  setLeads(red: number, black: number): void;
  /** the spare cell: 0 on its shelf, 1 in the holder */
  setCell(inHolder: number): void;
  tags: { north: THREE.Object3D; south: THREE.Object3D; ring: THREE.Object3D; battery: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const AXLE_Y = 1.3;
const TOP = 0.55;
const R = 0.27;
const HALF = 0.3;
const RED = 0xc0392b;
const BLUE = 0x2b62b8;
const COPPER_A = 0xe08a3c;
const COPPER_B = 0x9a5a2c;
const STEEL = 0x8b929b;
const DARK = 0x2a2f38;
const YELLOW = 0xe2a51f;
const RAIL_Z = 0.74;
const SPOTS = { parkRed: -0.66, parkBlack: -0.92, left: -0.4, right: 0.4 };
const HOLDER = { x: -1.0, y: TOP + 0.13, z: 0.36 };

export function build(kit: ExhibitKit): Exhibit<MotorRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.stone.box(3.0, TOP, 1.9, 0, TOP / 2, 0, 0xb9b4a8);
  kit.stone.box(3.12, 0.08, 2.02, 0, 0.04, 0, 0x8f8b85);
  // the rests the magnet's poles stand on
  for (const x of [-0.48, 0.48]) kit.paint.box(0.3, AXLE_Y - 0.32 - TOP, 0.52, x, (AXLE_Y - 0.32 + TOP) / 2, 0, 0x4b5059);
  // bearings behind the coil and in front of the commutator
  for (const z of [-0.5, 0.78]) {
    kit.steel.box(0.1, AXLE_Y - TOP + 0.06, 0.05, 0, TOP + (AXLE_Y - TOP + 0.06) / 2, z, STEEL);
    kit.steel.add(place(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 14), 0, AXLE_Y, z, Math.PI / 2), STEEL);
  }
  // brushes: a carbon block each side of the split ring, on a post, wired to its terminal
  for (const s of [-1, 1]) {
    kit.paint.box(0.07, 0.06, 0.09, s * 0.118, AXLE_Y, 0.56, 0x1d1f23);
    kit.steel.box(0.2, 0.03, 0.03, s * 0.25, AXLE_Y, 0.56, STEEL);
    kit.steel.box(0.04, AXLE_Y - TOP + 0.02, 0.04, s * 0.34, TOP + (AXLE_Y - TOP + 0.02) / 2, 0.56, STEEL);
    kit.steel.cyl(0.04, 0.04, 0.1, s * 0.4, TOP, RAIL_Z, 0xd8a24a, 12);
    kit.steel.beam([s * 0.4, TOP + 0.02, RAIL_Z], [s * 0.34, TOP + 0.02, 0.56], 0.016, 0x3a3a3a);
  }
  // pegs the clips are parked on
  kit.steel.cyl(0.022, 0.022, 0.1, SPOTS.parkRed, TOP, RAIL_Z, STEEL, 8);
  kit.steel.cyl(0.022, 0.022, 0.1, SPOTS.parkBlack, TOP, RAIL_Z, STEEL, 8);
  // battery holder with the first cell in it, and a shelf for the spare cell
  kit.paint.box(0.72, 0.05, 0.2, HOLDER.x, TOP + 0.025, HOLDER.z, DARK);
  for (const dx of [-0.35, 0.35]) kit.steel.box(0.02, 0.2, 0.16, HOLDER.x + dx, TOP + 0.1, HOLDER.z, 0xd8a24a);
  // a cell lying along x with its positive cap to the right: [geometry, colour] pieces round its own middle
  const cellPieces = (): [THREE.BufferGeometry, number][] => [
    [place(new THREE.CylinderGeometry(0.075, 0.075, 0.27, 16), 0, 0, 0, 0, 0, Math.PI / 2), 0x23406b],
    [place(new THREE.CylinderGeometry(0.076, 0.076, 0.06, 16), 0.105, 0, 0, 0, 0, Math.PI / 2), 0xd8a24a],
    [place(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 10), 0.155, 0, 0, 0, 0, Math.PI / 2), 0xc9ced4],
  ];
  // the first cell sits at the positive end; a spring reaches it from the negative end until the spare cell goes in
  for (const [g, colour] of cellPieces()) kit.paint.add(g.translate(HOLDER.x + 0.17, HOLDER.y, HOLDER.z), colour);
  kit.steel.box(0.36, 0.014, 0.014, HOLDER.x - 0.17, HOLDER.y, HOLDER.z, 0xd8a24a);
  kit.paint.box(0.4, 0.04, 0.2, HOLDER.x, TOP + 0.02, -0.2, DARK);
  kit.colliders.push(boxCollider(0, 1.05, 0, 3.1, 2.1, 2.0));

  /* ---- printed plates ---- */
  kit.plates.add(1.5, 0.3, [0, 0.3, 0.952], (c, w, h) => {
    c.fillStyle = '#17384a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.42}px ${FONT}`;
    c.fillText('Open motor', w / 2, h * 0.36);
    c.font = `600 ${h * 0.21}px ${BODY}`;
    c.fillStyle = '#bfe6f0';
    c.fillText('Clip on the leads and make the coil turn', w / 2, h * 0.76);
  });
  const sign = (text: string, colour: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#f4f1e8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.8}px ${FONT}`;
    c.fillText(text, w / 2, h * 0.56);
  };
  kit.plates.add(0.13, 0.13, [HOLDER.x + 0.28, TOP + 0.052, HOLDER.z + 0.17], sign('+', '#c0392b'), { rx: -Math.PI / 2 });
  kit.plates.add(0.13, 0.13, [HOLDER.x - 0.28, TOP + 0.052, HOLDER.z + 0.17], sign('−', '#14213a'), { rx: -Math.PI / 2 });

  /* ---- the rotor: shaft, coil, split ring and hand wheel, one mesh ---- */
  const parts: THREE.BufferGeometry[] = [];
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number, colour: number) => parts.push(tint(place(new THREE.BoxGeometry(w, h, d), x, y, z), colour));
  parts.push(tint(place(new THREE.CylinderGeometry(0.024, 0.024, 1.56, 12), 0, 0, 0.2, Math.PI / 2), STEEL));
  // the coil lies along the x axis at angle zero: side A on the right, side B on the left
  bar(0.07, 0.07, HALF * 2, R, 0, 0, COPPER_A);
  bar(0.07, 0.07, HALF * 2, -R, 0, 0, COPPER_B);
  bar(R, 0.07, 0.07, R / 2, 0, -HALF, COPPER_A);
  bar(R, 0.07, 0.07, -R / 2, 0, -HALF, COPPER_B);
  // each side is joined to its own half of the split ring
  const ring = (from: number, colour: number) => {
    // the gap at each end of a half is 6 degrees wide, as in the model
    const g = new THREE.CylinderGeometry(0.08, 0.08, 0.13, 18, 1, false, from + 0.105, Math.PI - 0.21);
    parts.push(tint(place(g, 0, 0, 0.56, Math.PI / 2), colour));
  };
  ring(0, COPPER_A);
  ring(Math.PI, COPPER_B);
  for (const [s, colour] of [[1, COPPER_A], [-1, COPPER_B]] as const) {
    // a strip from the front end of each side in to its half of the ring
    const from = new THREE.Vector3(s * R, 0, HALF);
    const d = new THREE.Vector3(s * 0.085, 0, 0.5).sub(from);
    const g = new THREE.BoxGeometry(0.03, d.length(), 0.03);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    parts.push(tint(g.translate(from.x + d.x / 2, 0, from.z + d.z / 2), colour));
  }
  // hand wheel on the front end of the shaft
  parts.push(tint(place(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 24), 0, 0, 0.94, Math.PI / 2), 0x3a4150));
  parts.push(tint(place(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 12), 0.11, 0, 0.99, Math.PI / 2), YELLOW));
  const rotorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.5 });
  const rotor = new THREE.Mesh(merge(parts), rotorMat);
  rotor.position.set(0, AXLE_Y, 0);
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = (w: number, h: number, d: number) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
  const wheel = proxy(0.14, 0.14, 0.14);
  wheel.position.set(0.11, 0, 0.99);
  rotor.add(wheel);
  const axle = new THREE.Object3D();
  axle.position.set(0, AXLE_Y, 0.99);
  object.add(rotor, axle);

  /* ---- the magnet: two poles joined by a yoke over the top, one mesh ---- */
  const mag: THREE.BufferGeometry[] = [];
  const block = (w: number, h: number, d: number, x: number, y: number, z: number, colour: number) => mag.push(tint(place(new THREE.BoxGeometry(w, h, d), x, y, z), colour));
  block(0.28, 0.9, 0.5, -0.48, 0.13, 0, RED);
  block(0.28, 0.9, 0.5, 0.48, 0.13, 0, BLUE);
  block(1.24, 0.14, 0.34, 0, 0.65, 0, 0x5b626b);
  mag.push(tint(place(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 10), 0, 0.78, 0), STEEL));
  mag.push(tint(place(new THREE.SphereGeometry(0.075, 14, 10), 0, 0.9, 0), YELLOW));
  // the letters N and S on both faces of the poles, built from bars so they turn with the magnet
  const stroke = (x: number, y: number, w: number, h: number, tilt: number, cx: number, face: number) => {
    const g = new THREE.BoxGeometry(w, h, 0.012);
    g.rotateZ(tilt * face);
    mag.push(tint(g.translate(cx + x * face, 0.1 + y, face * 0.256), 0xffffff));
  };
  for (const face of [1, -1]) {
    // N
    stroke(-0.06, 0, 0.03, 0.2, 0, -0.48, face);
    stroke(0.06, 0, 0.03, 0.2, 0, -0.48, face);
    stroke(0, 0, 0.03, 0.235, 0.54, -0.48, face);
    // S
    for (const y of [-0.085, 0, 0.085]) stroke(0, y, 0.14, 0.03, 0, 0.48, face);
    stroke(-0.055, 0.043, 0.03, 0.085, 0, 0.48, face);
    stroke(0.055, -0.043, 0.03, 0.085, 0, 0.48, face);
  }
  const magnetMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 });
  const magnet = new THREE.Mesh(merge(mag), magnetMat);
  magnet.position.set(0, AXLE_Y, 0);
  const magnetKnob = proxy(0.2, 0.2, 0.2);
  magnetKnob.position.set(0, 0.9, 0);
  magnet.add(magnetKnob);
  object.add(magnet);

  /* ---- the spare cell ---- */
  const cellMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 });
  const cell = new THREE.Mesh(merge(cellPieces().map(([g, colour]) => tint(g, colour))), cellMat);
  object.add(cell);

  /* ---- the two leads: a clip and a wire each, four stretched boxes in one mesh ---- */
  const leadMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  const leads = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), leadMat, 4);
  leads.frustumCulled = false;
  const colour = new THREE.Color();
  [RED, 0x1d1f23, RED, 0x1d1f23].forEach((hex, i) => leads.setColorAt(i, colour.setHex(hex)));
  const redClip = proxy(0.12, 0.2, 0.12);
  const blackClip = proxy(0.12, 0.2, 0.12);
  object.add(leads, redClip, blackClip);
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const S = new THREE.Vector3();
  const P = new THREE.Vector3();
  const D = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const NOQ = new THREE.Quaternion();
  const CLIP_Y = TOP + 0.16;
  const lead = (i: number, x: number, fromX: number, hold: THREE.Object3D) => {
    leads.setMatrixAt(i, M.compose(P.set(x, CLIP_Y, RAIL_Z), NOQ, S.set(0.07, 0.13, 0.07)));
    hold.position.set(x, CLIP_Y, RAIL_Z);
    // the wire runs from the battery holder's end to the top of the clip
    D.set(x - fromX, CLIP_Y + 0.05 - (TOP + 0.18), RAIL_Z - HOLDER.z);
    const len = D.length();
    Q.setFromUnitVectors(UP, D.normalize());
    leads.setMatrixAt(i + 2, M.compose(P.set((x + fromX) / 2, (CLIP_Y + 0.05 + TOP + 0.18) / 2, (RAIL_Z + HOLDER.z) / 2), Q, S.set(0.018, len, 0.018)));
  };
  const setLeads = (red: number, black: number) => {
    lead(0, red, HOLDER.x + 0.36, redClip);
    lead(1, black, HOLDER.x - 0.36, blackClip);
    leads.instanceMatrix.needsUpdate = true;
  };
  setLeads(SPOTS.parkRed, SPOTS.parkBlack);
  const setCell = (inHolder: number) => {
    const t = Math.max(0, Math.min(1, inHolder));
    // from the shelf, up and over, into the holder beside the first cell
    cell.position.set(HOLDER.x - 0.17 * t, HOLDER.y + Math.sin(t * Math.PI) * 0.28 - (1 - t) * 0.03, -0.2 + (HOLDER.z + 0.2) * t);
  };
  setCell(0);

  const tag = (x: number, y: number, z: number, parent: THREE.Object3D = object) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const tags = { north: tag(-0.48, 0.02, 0.3, magnet), south: tag(0.48, 0.02, 0.3, magnet), ring: tag(0.66, 0.98, 0.72), battery: tag(HOLDER.x, TOP + 0.36, HOLDER.z) };

  const m = new THREE.Matrix4();
  const rig: MotorRig = {
    wheel,
    magnetKnob,
    redClip,
    blackClip,
    cell,
    axis(centre, axis, zero) {
      axle.updateWorldMatrix(true, false);
      m.copy(axle.matrixWorld);
      centre.setFromMatrixPosition(m);
      axis.setFromMatrixColumn(m, 2).normalize();
      zero.setFromMatrixColumn(m, 0).normalize();
    },
    frame(origin, x, y, z) {
      object.updateWorldMatrix(true, false);
      m.copy(object.matrixWorld);
      origin.set(0, AXLE_Y, 0).applyMatrix4(m);
      x.setFromMatrixColumn(m, 0).normalize();
      y.setFromMatrixColumn(m, 1).normalize();
      z.setFromMatrixColumn(m, 2).normalize();
    },
    rail(origin, dir) {
      object.updateWorldMatrix(true, false);
      origin.set(0, CLIP_Y, RAIL_Z).applyMatrix4(object.matrixWorld);
      dir.setFromMatrixColumn(object.matrixWorld, 0).normalize();
    },
    spots: SPOTS,
    coil: { radius: R, half: HALF },
    setAngle(angle) {
      rotor.rotation.z = angle;
    },
    setMagnet(turn, lift) {
      magnet.rotation.y = turn;
      magnet.position.y = AXLE_Y + lift * 0.68;
    },
    setLeads,
    setCell,
    tags,
    setHighlight(on) {
      rotorMat.emissive.setHex(on ? 0x1c1206 : 0x000000);
    },
  };

  return {
    object,
    rig,
    // from in front and well above, so the coil's two sides and the arrows along them are seen between the poles;
    // the station's panel covers the lower part of the screen, so the camera aims low
    shot: { position: [0.47, 3.15, 3.84], target: [0, 1.0, 0.56], fov: 46 },
    dispose() {
      rotor.geometry.dispose();
      magnet.geometry.dispose();
      cell.geometry.dispose();
      leads.geometry.dispose();
      for (const o of [wheel, magnetKnob, redClip, blackClip]) o.geometry.dispose();
      rotorMat.dispose();
      magnetMat.dispose();
      cellMat.dispose();
      leadMat.dispose();
      unseen.dispose();
    },
  };
}
