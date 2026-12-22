// Mirrors and a laser: a black bench with a laser, a low wall and two plane mirrors, each standing on a
// turntable that carries a protractor. The protractor turns with its mirror: its zero is the mirror's normal.
// Two round targets stand beyond the wall. Built around its own origin: the visitor stands on the +z side.
//
// The bench top's own coordinates (x to the visitor's right, z towards the visitor) are the model's, so a
// point of the model at (x, z) is at (x, BEAM_Y, z) here.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BENCH } from '../../../stations/sims/light/light-mirrors.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export type TargetState = 'off' | 'wanted' | 'lit';

export interface MirrorsRig {
  /** the exhibit's own space: points of the bench are given in it */
  root: THREE.Object3D;
  /** height of the beam above the floor */
  beamY: number;
  /** the turntables, to take hold of: one for each mirror of the model */
  turntables: THREE.Object3D[];
  /** turn a mirror: the angle of its normal in degrees, anticlockwise seen from above, 0 pointing to the visitor's right */
  setAngle(mirror: number, degrees: number): void;
  setTarget(target: number, state: TargetState): void;
  setHighlight(on: boolean): void;
}

const TOP = 0.9;
export const BEAM_Y = TOP + 0.13;
const TABLE = 0x1b1d22;
const STEEL = 0x8b929b;

export function build(kit: ExhibitKit): Exhibit<MirrorsRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the bench, the laser, the wall, the stands of the targets ---- */
  kit.stone.box(2.7, TOP - 0.08, 1.4, 0, (TOP - 0.08) / 2, 0, 0x3b3e46);
  kit.paint.box(BENCH.maxX - BENCH.minX + 0.1, 0.08, BENCH.maxZ - BENCH.minZ + 0.1, 0, TOP - 0.04, 0, TABLE);
  kit.colliders.push(boxCollider(0, 0.6, 0, 3.1, 1.2, 1.8));
  // the laser: a red box with its window towards the back of the bench
  const L = BENCH.laser;
  kit.paint.box(0.14, 0.14, 0.36, L.x, TOP + 0.1, L.z + 0.18, 0xb3261e);
  kit.steel.box(0.06, 0.06, 0.04, L.x, BEAM_Y, L.z - 0.01, STEEL);
  kit.steel.box(0.1, 0.03, 0.3, L.x, TOP + 0.015, L.z + 0.18, STEEL);
  // the wall the beam must go round
  for (const w of BENCH.walls) kit.paint.box(0.05, 0.26, Math.abs(w.z1 - w.z0), w.x0, TOP + 0.13, (w.z0 + w.z1) / 2, 0x96690a);
  // a rim round the edge of the bench stops a stray beam
  kit.paint.box(BENCH.maxX - BENCH.minX + 0.1, 0.2, 0.04, 0, TOP + 0.1, BENCH.minZ - 0.03, 0x2a2d35);
  for (const x of [BENCH.minX - 0.03, BENCH.maxX + 0.03]) kit.paint.box(0.04, 0.2, BENCH.maxZ - BENCH.minZ + 0.1, x, TOP + 0.1, 0, 0x2a2d35);
  for (const t of BENCH.targets) kit.steel.cyl(0.02, 0.03, 0.05, t.x, TOP, t.z, STEEL, 8);

  /* ---- printed plates ---- */
  kit.plates.add(1.7, 0.32, [0, 0.42, 0.702], (c, w, h) => {
    c.fillStyle = '#101116';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.42}px ${FONT}`;
    c.fillText('Mirrors and a laser', w / 2, h * 0.36);
    c.font = `600 ${h * 0.22}px ${BODY}`;
    c.fillStyle = '#f5e3b3';
    c.fillText('Steer the beam round the wall', w / 2, h * 0.76);
  });
  const letter = (text: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#f5e3b3';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.86}px ${FONT}`;
    c.fillText(text, w / 2, h * 0.54);
  };
  BENCH.mirrors.forEach((m) => kit.plates.add(0.16, 0.16, [m.x + 0.36, TOP + 0.004, m.z - 0.22], letter(m.name), { rx: -Math.PI / 2 }));
  BENCH.targets.forEach((t, i) => kit.plates.add(0.14, 0.14, [t.x, TOP + 0.004, t.z + 0.2], letter(String(i + 1)), { rx: -Math.PI / 2 }));

  /* ---- the turntables: a disc that carries the protractor, the mirror standing across its middle and a knob ---- */
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 512, 512);
  // On the texture the mirror's normal points to the right and its shiny face is the right-hand half.
  c.fillStyle = '#e9e4d6';
  c.beginPath();
  c.arc(256, 256, 252, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#c9c4b6';
  c.beginPath();
  c.arc(256, 256, 252, Math.PI / 2, Math.PI * 1.5);
  c.fill();
  c.strokeStyle = '#14213a';
  c.fillStyle = '#14213a';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let a = -90; a <= 90; a += 5) {
    const r = (a * Math.PI) / 180;
    const long = a % 30 === 0;
    c.lineWidth = long ? 5 : a % 10 === 0 ? 3.5 : 2;
    c.beginPath();
    c.moveTo(256 + Math.cos(r) * 250, 256 - Math.sin(r) * 250);
    c.lineTo(256 + Math.cos(r) * (long ? 204 : a % 10 === 0 ? 222 : 232), 256 - Math.sin(r) * (long ? 204 : a % 10 === 0 ? 222 : 232));
    c.stroke();
    if (long) {
      c.font = `800 34px ${BODY}`;
      c.fillText(`${Math.abs(a)}`, 256 + Math.cos(r) * 172, 256 - Math.sin(r) * 172);
    }
  }
  // the normal: a broken line from the middle of the mirror to the 0 mark
  c.lineWidth = 5;
  c.setLineDash([16, 12]);
  c.beginPath();
  c.moveTo(262, 256);
  c.lineTo(452, 256);
  c.stroke();
  c.setLineDash([]);
  const dial = new THREE.CanvasTexture(canvas);
  dial.colorSpace = THREE.SRGBColorSpace;
  dial.anisotropy = 8;
  const tableMat = new THREE.MeshStandardMaterial({ map: dial, vertexColors: true, roughness: 0.55, metalness: 0.1, emissive: 0x000000 });
  /** every part that is not the dial's face takes the white corner of the texture, so its own colour shows */
  const plain = <T extends THREE.BufferGeometry>(g: T, colour: number): T => {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.005, 0.995);
    return tint(g, colour);
  };
  const R = 0.25;
  const parts: THREE.BufferGeometry[] = [
    tint(place(new THREE.CircleGeometry(R, 40).rotateX(-Math.PI / 2), 0, 0.031, 0), 0xffffff),
    plain(place(new THREE.CylinderGeometry(R, R, 0.03, 40, 1, true), 0, 0.015, 0), 0x565c66),
    // the mirror: its shiny face looks along +x, its back is black
    plain(place(new THREE.BoxGeometry(0.004, 0.24, BENCH.mirrors[0].half * 2), 0.002, 0.151, 0), 0xdcecf5),
    plain(place(new THREE.BoxGeometry(0.014, 0.25, BENCH.mirrors[0].half * 2 + 0.02), -0.008, 0.151, 0), 0x16181d),
    // a knob at the back to turn it by
    plain(place(new THREE.CylinderGeometry(0.028, 0.034, 0.07, 12), -0.19, 0.065, 0), 0xe2a51f),
  ].map((g) => (g.index ? g.toNonIndexed() : g));
  const turntableGeo = merge(parts);
  const turntables = BENCH.mirrors.map((m) => {
    const mesh = new THREE.Mesh(turntableGeo, tableMat);
    mesh.position.set(m.x, TOP, m.z);
    mesh.rotation.y = (m.start * Math.PI) / 180;
    object.add(mesh);
    return mesh;
  });

  /* ---- the targets: round sensors that glow when the beam rests on them ---- */
  const targetMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const targets = new THREE.InstancedMesh(new THREE.CylinderGeometry(BENCH.targets[0].r, BENCH.targets[0].r, 0.16, 20), targetMat, BENCH.targets.length);
  const m4 = new THREE.Matrix4();
  const colour = new THREE.Color();
  const SHADES: Record<TargetState, number> = { off: 0x2b2f38, wanted: 0xb8791a, lit: 0x4dff88 };
  BENCH.targets.forEach((t, i) => {
    targets.setMatrixAt(i, m4.makeTranslation(t.x, TOP + 0.13, t.z));
    targets.setColorAt(i, colour.setHex(SHADES.off));
  });
  object.add(targets);

  const rig: MirrorsRig = {
    root: object,
    beamY: BEAM_Y,
    turntables,
    setAngle(mirror, degrees) {
      turntables[mirror].rotation.y = (degrees * Math.PI) / 180;
    },
    setTarget(target, state) {
      targets.setColorAt(target, colour.setHex(SHADES[state]));
      if (targets.instanceColor) targets.instanceColor.needsUpdate = true;
    },
    setHighlight(on) {
      tableMat.emissive.setHex(on ? 0x2a2418 : 0x000000);
    },
  };

  return {
    object,
    rig,
    // the game puts the target in the middle of the screen that the panel leaves free
    // (and the camera stays below the room's two overhead beams, which would otherwise cross the picture)
    shot: { position: [0.15, 3.5, 3.4], target: [0, 0.95, 0.05], fov: 44 },
    dispose() {
      dial.dispose();
      tableMat.dispose();
      targetMat.dispose();
      turntableGeo.dispose();
      targets.geometry.dispose();
      targets.dispose();
    },
  };
}
