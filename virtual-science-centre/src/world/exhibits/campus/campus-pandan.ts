// The scent tubes: a potted pandan to pick a leaf from, a board and a stone roller to crush it, and two glass
// tubes of air, one on a warm plate and one on a chilled stone. A piece of crushed leaf goes in the cup at
// the left end of each tube; a model nose with a lamp waits at the right end, two metres away.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import { glowTex } from '../../../core/textures';
import type { Exhibit } from '../../../core/types';
import { SCENT } from '../../../stations/data/campus/campus-pandan';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts, clearGlass, freeMesh, partMaterial, partsMesh } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';

const T = 0.9;
/** Where things are, in the exhibit's own space (metres). */
export const TUBES = {
  top: T,
  /** x of the leaf end of both tubes; the nose end is `SCENT.tubeLength` further on */
  x0: -0.72,
  z: -0.16,
  radius: 0.088,
  /** height of each tube's centre line */
  y: { warm: T + 0.66, cool: T + 0.235 },
  /** the crushing board: its centre, and how far the roller runs either side of it */
  board: { x: -1.22, z: 0.2, reach: 0.2 },
  /** where the leaf grows, by its base */
  plant: { x: -1.32, y: T + 0.3, z: -0.14 },
} as const;

export type TubeName = 'warm' | 'cool';

export interface ScentRig {
  /** the exhibit itself: every position below is in its space */
  root: THREE.Object3D;
  /** things to take hold of */
  leaf: THREE.Object3D;
  roller: THREE.Object3D;
  pieces: THREE.Object3D[];
  /** true: the leaf, the roller and the particles become separate things that can move */
  setLive(on: boolean): void;
  /** the leaf by its base: `flat` 0 standing on the plant, 1 lying on the board; `crushed` 0 to 1; hidden once it is in pieces */
  moveLeaf(x: number, y: number, z: number, flat: number, crushed: number, show: boolean): void;
  moveRoller(x: number, turn: number): void;
  /** a piece of the crushed leaf by its middle; small once it is in a cup */
  movePiece(i: number, x: number, y: number, z: number, size: number, show: boolean): void;
  /** the scent particles of a tube, in the model's own coordinates */
  setScent(which: TubeName, x: Float32Array, y: Float32Array, count: number): void;
  setAir(which: TubeName, x: Float32Array, y: Float32Array, count: number): void;
  setLamp(which: TubeName, on: boolean): void;
  /** where the cup of each tube is, and where a tag for each nose goes */
  cup: Record<TubeName, THREE.Vector3>;
  tags: Record<TubeName, THREE.Object3D>;
  /** where the leaf and the pieces rest on the board */
  boardTop: number;
}

export function build(kit: ExhibitKit): Exhibit<ScentRig> {
  const object = new THREE.Group();
  const L = SCENT.tubeLength;
  const X0 = TUBES.x0;
  const X1 = X0 + L;
  const Z = TUBES.z;

  /* ---------- the table and the board behind the tubes ---------- */
  const W = 3.3;
  const D = 0.84;
  for (let i = 0; i < 5; i++) kit.timber.box(W, 0.05, D / 5 - 0.006, 0, T - 0.025, -D / 2 + (i + 0.5) * (D / 5), 0x9a7c54, 0, 'turn');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.timber.box(0.1, T - 0.05, 0.1, sx * (W / 2 - 0.14), (T - 0.05) / 2, sz * (D / 2 - 0.1), 0x7a5d40);
  for (const sz of [-1, 1]) kit.timber.box(W - 0.3, 0.12, 0.035, 0, T - 0.12, sz * (D / 2 - 0.07), 0x7a5d40, 0, 'turn');
  kit.timber.box(1.9, 0.34, 0.03, 0.2, 0.58, D / 2 - 0.03, 0x2f4a3a);
  kit.colliders.push(boxCollider(0, 1.0, -0.02, W + 0.1, 2.0, D + 0.08));
  // backboard: a plain pale panel so the particles can be seen
  const BX0 = X0 - 0.2;
  const BX1 = X1 + 0.36;
  kit.paint.box(BX1 - BX0, 1.02, 0.03, (BX0 + BX1) / 2, T + 0.51, -0.36, 0xf1ecdf);
  for (const x of [BX0 - 0.03, BX1 + 0.03]) kit.timber.box(0.06, 1.1, 0.06, x, T + 0.55, -0.36, 0x7a5d40);
  kit.timber.box(BX1 - BX0 + 0.12, 0.05, 0.08, (BX0 + BX1) / 2, T + 1.045, -0.36, 0x7a5d40, 0, 'turn');

  /* ---------- the chilled stone and the warm plate ---------- */
  const cy = TUBES.y.cool;
  const wy = TUBES.y.warm;
  const R = TUBES.radius;
  const slabX = (X0 + X1) / 2;
  const slabW = L + 0.16;
  // chilled stone: a thick pale slab on the table, frost along its top edge
  kit.stone.box(slabW, cy - R - T, 0.3, slabX, (T + cy - R) / 2, Z, 0xaebfca);
  kit.paint.box(slabW + 0.004, 0.018, 0.304, slabX, cy - R - 0.012, Z, 0xeaf4f8);
  // warm plate: a dark plate on a shelf, with a heating strip glowing along the front
  const shelf = wy - R - 0.05;
  kit.timber.box(slabW + 0.1, 0.035, 0.32, slabX, shelf - 0.0175, Z, 0x7a5d40, 0, 'turn');
  for (const x of [X0 - 0.02, slabX, X1 + 0.02]) kit.timber.box(0.05, 0.14, 0.2, x, shelf - 0.105, Z - 0.09, 0x7a5d40);
  kit.steel.box(slabW, 0.05, 0.3, slabX, shelf + 0.025, Z, 0x34373c);
  kit.paint.box(slabW - 0.1, 0.018, 0.012, slabX, shelf + 0.025, Z + 0.152, 0xe2552a);
  // saddles that hold each tube, and the cup the leaf goes in
  for (const y of [cy, wy]) {
    for (const x of [X0 + 0.25, X1 - 0.25]) kit.steel.box(0.03, 0.03, 0.2, x, y - R - 0.004, Z, 0x8a9097);
    kit.steel.add(place(new THREE.CylinderGeometry(0.055, 0.03, 0.07, 12, 1, true), X0 + 0.06, y + R + 0.03, Z), 0xb9bfc6);
    kit.steel.add(place(new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.02, 20), X0 - 0.008, y, Z, 0, 0, Math.PI / 2), 0xb9bfc6);
    // the nose: a plaster model on a little stand, facing the open end of the tube
    const nx = X1 + 0.1;
    kit.stone.add(place(new THREE.SphereGeometry(0.05, 12, 8), nx + 0.02, y - 0.02, Z, 0, 0, 0, [1.1, 1, 0.9]), 0xe6d3bd);
    kit.stone.add(place(new THREE.SphereGeometry(0.05, 10, 8), nx + 0.06, y + 0.04, Z, 0, 0, -0.5, [0.75, 1.5, 0.7]), 0xe6d3bd);
    for (const s of [-1, 1]) kit.stone.add(place(new THREE.SphereGeometry(0.03, 8, 6), nx + 0.03, y - 0.035, Z + s * 0.04), 0xdcc6ae);
    kit.steel.box(0.02, R + 0.02, 0.02, nx + 0.06, y - (R + 0.02) / 2 - 0.03, Z, 0x8a9097);
    kit.steel.box(0.012, 0.13, 0.012, nx + 0.16, y + 0.045, Z, 0x8a9097);
  }

  /* ---------- the pandan in its pot, and the crushing board ---------- */
  const P = TUBES.plant;
  kit.paint.add(place(new THREE.CylinderGeometry(0.17, 0.12, 0.26, 14), P.x, T + 0.13, P.z), 0xae6240);
  kit.paint.add(place(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 14), P.x, T + 0.262, P.z), 0x33261c);
  let seed = 19;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 17; i++) {
    const az = i * 2.4 + rnd() * 0.3;
    const lean = 0.2 + (i / 17) * 0.75;
    const len = 0.42 + rnd() * 0.2;
    const blade = new THREE.BoxGeometry(0.05, len, 0.004);
    blade.translate(0, len / 2, 0);
    blade.rotateX(lean);
    blade.rotateY(az);
    blade.translate(P.x, T + 0.26, P.z);
    kit.paint.add(blade, [0x52a030, 0x3c8a2a, 0x62ad3a][i % 3]);
  }
  const B = TUBES.board;
  const boardTop = T + 0.03;
  kit.timber.box(0.66, 0.03, 0.32, B.x, T + 0.015, B.z, 0xc9a877, 0, 'turn');

  /* ---------- printed plates ---------- */
  const words = (c: CanvasRenderingContext2D, w: number, h: number, bg: string | null, lines: [string, number, string, string][]) => {
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const [t, y, font, colour] of lines) {
      c.font = font;
      c.fillStyle = colour;
      c.fillText(t, w / 2, h * y);
    }
  };
  kit.plates.add(1.78, 0.26, [0.2, 0.58, D / 2 - 0.012], (c, w, h) =>
    words(c, w, h, '#2f4a3a', [
      ['Scent tubes', 0.36, `800 ${h * 0.42}px ${FONT}`, '#f2ead2'],
      ['How the smell of a crushed leaf spreads', 0.76, `600 ${h * 0.2}px ${BODY}`, '#cfe3c8'],
    ]),
  );
  const strip = (x: number, y: number, title: string, note: string, colour: string) =>
    kit.plates.add(1.5, 0.1, [x, y, -0.343], (c, w, h) => {
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.fillStyle = colour;
      c.font = `800 ${h * 0.62}px ${FONT}`;
      c.fillText(title, 0, h * 0.54);
      const used = c.measureText(title).width;
      c.fillStyle = '#3d4654';
      c.font = `600 ${h * 0.46}px ${BODY}`;
      c.fillText(note, used + h * 0.5, h * 0.56);
    });
  strip(slabX - 0.1, wy + R + 0.11, 'Warm tube', `air at ${SCENT.warm} °C, on a warm plate`, '#b5451b');
  // the cool tube's label sits clear of the shelf's middle bracket
  strip(slabX + 0.72, cy + R + 0.052, 'Cool tube', `air at ${SCENT.cool} °C, on a chilled stone`, '#0b6f8c');
  kit.plates.add(0.62, 0.11, [X1 - 0.42, wy + R + 0.11, -0.342], (c, w, h) =>
    words(c, w, h, null, [
      ['A model, greatly speeded up.', 0.28, `600 ${h * 0.34}px ${BODY}`, '#5b6577'],
      ['In still air this takes hours.', 0.74, `600 ${h * 0.34}px ${BODY}`, '#5b6577'],
    ]),
  );
  kit.plates.add(0.5, 0.08, [B.x, T + 0.004, B.z + 0.215], (c, w, h) => words(c, w, h, null, [['Crush the leaf here', 0.55, `700 ${h * 0.6}px ${BODY}`, '#3a2f22']]), { rx: -Math.PI / 2 });

  /* ---------- moving parts ---------- */
  const part = partMaterial(0.7);
  const glass = clearGlass(0.13);
  const ghosts = new Ghosts();

  // the two glass tubes: one mesh
  const tube = (y: number): [THREE.BufferGeometry, number][] => [
    [place(new THREE.CylinderGeometry(R, R, L, 18, 1, true), (X0 + X1) / 2, y, Z, 0, 0, Math.PI / 2), 0xffffff],
  ];
  const tubes = partsMesh([...tube(cy), ...tube(wy)], glass, false);
  tubes.renderOrder = 1;
  object.add(tubes);

  // lamps over the noses: dark until the scent arrives
  const lampMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 12, 8), lampMat, 2);
  const lm = new THREE.Matrix4();
  const OFF = new THREE.Color(0x4c535b);
  const ON = new THREE.Color(0x35e06f);
  (['warm', 'cool'] as const).forEach((which, i) => {
    lamps.setMatrixAt(i, lm.makeTranslation(X1 + 0.26, TUBES.y[which] + 0.125, Z));
    lamps.setColorAt(i, OFF);
  });
  object.add(lamps);

  // the leaf and the roller
  const LEAF = 0.46;
  const leafShape = (): [THREE.BufferGeometry, number][] => [[new THREE.BoxGeometry(0.055, LEAF, 0.006).translate(0, LEAF / 2, 0), 0xffffff]];
  const pieceShape = (): [THREE.BufferGeometry, number][] => [[new THREE.BoxGeometry(LEAF / 2 - 0.02, 0.012, 0.07), 0xffffff]];
  const rollerShape = (): [THREE.BufferGeometry, number][] => [
    [new THREE.CylinderGeometry(0.05, 0.05, 0.2, 16).rotateX(Math.PI / 2), 0xb6b0a4],
    [new THREE.CylinderGeometry(0.016, 0.016, 0.38, 8).rotateX(Math.PI / 2), 0x6b5238],
    [new THREE.BoxGeometry(0.012, 0.1004, 0.2).translate(0, 0, 0), 0x9a9488],
  ];
  const rollerHome = new THREE.Vector3(B.x + B.reach + 0.07, boardTop + 0.05, B.z);
  const FRESH = new THREE.Color(0x55a833);
  const BRUISED = new THREE.Color(0x2f5a22);
  const idleProps = partsMesh(
    [
      ...leafShape().map(([g, c]): [THREE.BufferGeometry, number] => [g.rotateZ(-0.5).translate(P.x, P.y, P.z + 0.1), c === 0xffffff ? 0x55a833 : c]),
      ...rollerShape().map(([g, c]): [THREE.BufferGeometry, number] => [g.translate(rollerHome.x, rollerHome.y, rollerHome.z), c]),
    ],
    part,
  );
  object.add(idleProps);

  interface Live {
    leaf: THREE.Mesh;
    leafMat: THREE.MeshStandardMaterial;
    roller: THREE.Mesh;
    pieces: THREE.Mesh[];
    scent: THREE.Points;
    air: THREE.Points;
    dot: THREE.Texture;
  }
  let live: Live | null = null;
  const leaf = ghosts.make(0.2, LEAF, 0.12, object, P.x + 0.12, P.y + LEAF / 2 - 0.03, P.z + 0.1);
  const roller = ghosts.make(0.14, 0.14, 0.4, object, rollerHome.x, rollerHome.y, rollerHome.z);
  const pieces = [0, 1].map((i) => ghosts.make(LEAF / 2, 0.08, 0.12, object, B.x + (i ? 0.12 : -0.12), boardTop + 0.02, B.z));
  for (const p of pieces) p.visible = false;
  const tags = {
    warm: new THREE.Object3D(),
    cool: new THREE.Object3D(),
  };
  tags.warm.position.set(X1 + 0.12, wy + 0.2, Z);
  tags.cool.position.set(X1 + 0.12, cy + 0.2, Z);
  object.add(tags.warm, tags.cool);

  const points = (count: number, size: number, colour: number, opacity: number, dot: THREE.Texture): THREE.Points => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3).fill(-50), 3));
    const m = new THREE.PointsMaterial({ map: dot, size, sizeAttenuation: true, color: colour, transparent: true, opacity, alphaTest: 0.35, depthWrite: false, toneMapped: false });
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    // drawn after the glass, so the dots stay crisp behind its shine
    p.renderOrder = 2;
    return p;
  };
  /** the model's tube is `tubeHeight` across; it sits in the middle of the glass */
  const write = (pts: THREE.Points, which: TubeName, size: number, x: Float32Array, y: Float32Array, count: number, depth: number) => {
    const a = pts.geometry.attributes.position as THREE.BufferAttribute;
    const from = which === 'warm' ? 0 : size;
    const y0 = TUBES.y[which] - SCENT.tubeHeight / 2;
    for (let i = 0; i < size; i++) {
      if (i < count) a.setXYZ(from + i, X0 + x[i], y0 + y[i], Z + depth);
      else a.setXYZ(from + i, 0, -50, 0);
    }
    a.needsUpdate = true;
  };

  const rig: ScentRig = {
    root: object,
    leaf,
    roller,
    pieces,
    tags,
    boardTop,
    cup: { warm: new THREE.Vector3(X0 + 0.06, wy, Z), cool: new THREE.Vector3(X0 + 0.06, cy, Z) },
    setLive(on) {
      if (on === !!live) return;
      idleProps.visible = !on;
      if (on) {
        const dot = glowTex(64, [[0, 'rgba(255,255,255,1)'], [0.78, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]);
        const leafMat = new THREE.MeshStandardMaterial({ color: FRESH, roughness: 0.7, side: THREE.DoubleSide });
        live = {
          leaf: partsMesh(leafShape(), leafMat),
          leafMat,
          roller: partsMesh(rollerShape(), part),
          pieces: [partsMesh(pieceShape(), leafMat), partsMesh(pieceShape(), leafMat)],
          scent: points(SCENT.particles * 2, 0.062, 0x0b7a30, 1, dot),
          air: points(SCENT.air * 2, 0.036, 0x7f8ea3, 0.9, dot),
          dot,
        };
        live.roller.position.copy(rollerHome);
        for (const p of live.pieces) p.visible = false;
        object.add(live.leaf, live.roller, ...live.pieces, live.air, live.scent);
      } else if (live) {
        freeMesh(live.leaf);
        freeMesh(live.roller);
        for (const p of live.pieces) freeMesh(p);
        live.leafMat.dispose();
        for (const p of [live.scent, live.air]) {
          p.removeFromParent();
          p.geometry.dispose();
          (p.material as THREE.Material).dispose();
        }
        live.dot.dispose();
        live = null;
        leaf.position.set(P.x + 0.12, P.y + LEAF / 2 - 0.03, P.z + 0.1);
        leaf.rotation.set(0, 0, 0);
        leaf.visible = true;
        roller.position.copy(rollerHome);
        for (const p of pieces) p.visible = false;
        rig.setLamp('warm', false);
        rig.setLamp('cool', false);
      }
    },
    moveLeaf(x, y, z, flat, crushed, show) {
      leaf.visible = show;
      if (!live) return;
      live.leaf.visible = show;
      // stands leaning on the plant; lies along the board when flat
      live.leaf.position.set(x, y, z);
      live.leaf.rotation.set(0, 0, -0.5 - flat * (Math.PI / 2 - 0.5));
      live.leaf.scale.set(1 + crushed * 0.5, 1, 1);
      live.leafMat.color.copy(FRESH).lerp(BRUISED, crushed);
      const mid = LEAF / 2;
      const a = live.leaf.rotation.z;
      leaf.position.set(x - Math.sin(a) * mid, y + Math.cos(a) * mid, z);
      leaf.rotation.set(0, 0, a);
    },
    moveRoller(x, turn) {
      roller.position.set(x, rollerHome.y, rollerHome.z);
      if (!live) return;
      live.roller.position.set(x, rollerHome.y, rollerHome.z);
      live.roller.rotation.z = -turn;
    },
    movePiece(i, x, y, z, size, show) {
      pieces[i].visible = show;
      pieces[i].position.set(x, y, z);
      if (!live) return;
      live.pieces[i].visible = show;
      live.pieces[i].position.set(x, y, z);
      live.pieces[i].scale.set(size, 1, size);
    },
    setScent(which, x, y, count) {
      if (live) write(live.scent, which, SCENT.particles, x, y, count, 0.01);
    },
    setAir(which, x, y, count) {
      if (live) write(live.air, which, SCENT.air, x, y, count, 0);
    },
    setLamp(which, on) {
      lamps.setColorAt(which === 'warm' ? 0 : 1, on ? ON : OFF);
      if (lamps.instanceColor) lamps.instanceColor.needsUpdate = true;
    },
  };

  return {
    object,
    rig,
    shot: { position: [0.3, 2.1, 3.6], target: [0.1, 1.42, 0], fov: 36 },
    dispose() {
      rig.setLive(false);
      tubes.geometry.dispose();
      lamps.geometry.dispose();
      lamps.dispose();
      lampMat.dispose();
      idleProps.geometry.dispose();
      part.dispose();
      glass.dispose();
      ghosts.dispose();
    },
  };
}
