// The base-pairing bench beside the cell nucleus with its double helix: a stretch of DNA laid out straight. The top strand
// is whole: ten nucleotides, each a phosphate group, a sugar and a base. Under each base is a gap. A rack
// below holds nucleotide blocks of the four kinds; the student lifts them into the gaps to build the second
// strand. The bases are shaped so that only partners fit: A and G are long with a notch, T and C short with
// a tongue; A and T meet in a point, C and G in a curve. A counter shows the bases on the stretch.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, merge } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BASES, BASE_NAMES, TEMPLATE, countBases } from '../../../stations/sims/body/body-dna.model';
import { BASE_COLOURS, type Base } from '../../body/layout';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

const PITCH = 0.23;
const X0 = -1.47 + PITCH / 2;
/** the plane the stretch lies in, and the plane the rack's blocks stand in */
const Z = -0.5;
const RACK_Z = -0.28;
const DEPTH = 0.07;
const W = 0.19;
/** A and G are long and T and C short, so a rung is always one long base and one short */
const LONG = 0.26;
const SHORT = 0.18;
const KEY = 0.05;
/** the top edge of the top strand's bases, and the top of the shelf the rack's blocks stand on */
const TOP = 2.16;
const SHELF = 1.06;
const RACK_X: Record<Base, number> = { A: -1.2, T: -0.6, C: 0, G: 0.6 };
const SUGAR = 0xcfc7e6;
const PHOSPHATE = 0xf0c84a;
const LINK = 0x4a4f5a;
const PANEL = { x: 1.2, w: 0.52, counter: 1.99, key: 1.36, h: 0.52 } as const;
/** as many loose and fitted blocks of one kind as can ever be seen at once */
const MOST = 12;

const long = (b: Base): boolean => b === 'A' || b === 'G';
export const lengthOf = (b: Base): number => (long(b) ? LONG : SHORT);
/** the height of the shaped edge of a block of this kind as it stands on the rack */
const rackY = (b: Base): number => SHELF + 0.125 + lengthOf(b);
const css = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;

/** The outline of a base with its shaped edge along y = 0, uppermost, and its body below. */
function outline(b: Base): THREE.Shape {
  const h = lengthOf(b);
  const s = new THREE.Shape();
  s.moveTo(-W / 2, -h);
  s.lineTo(W / 2, -h);
  s.lineTo(W / 2, 0);
  s.lineTo(0.045, 0);
  if (b === 'T') s.lineTo(0, KEY);
  else if (b === 'A') s.lineTo(0, -KEY);
  // C carries a round tongue, G the round notch it fits
  else s.absarc(0, 0, 0.045, 0, Math.PI, b === 'G');
  s.lineTo(-0.045, 0);
  s.lineTo(-W / 2, 0);
  s.closePath();
  return s;
}

const baseGeo = (b: Base): THREE.BufferGeometry => new THREE.ExtrudeGeometry(outline(b), { depth: DEPTH, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -DEPTH / 2);
/** The sugar, the phosphate group and the link between them, for a base whose far edge is at y = -length. */
const sugarGeo = (h: number): THREE.BufferGeometry => new THREE.CylinderGeometry(0.058, 0.058, DEPTH, 5).rotateX(Math.PI / 2).translate(0, -h - 0.05, 0);
const phosphateGeo = (h: number): THREE.BufferGeometry => new THREE.SphereGeometry(0.036, 12, 8).translate(PITCH / 2, -h - 0.085, 0);
const linkGeo = (h: number): THREE.BufferGeometry => new THREE.BoxGeometry(PITCH - 0.06, 0.022, 0.03).translate(PITCH / 2, -h - 0.085, 0);

export interface LooseBlock {
  base: Base;
  /** where the middle of the block's shaped edge is, in the exhibit's own space */
  x: number;
  y: number;
  z: number;
  /** a lean, in radians, for a block that will not go in */
  tilt?: number;
}

export interface DnaRig {
  root: THREE.Object3D;
  /** the four blocks on the rack: the parts to take hold of */
  rack: Record<Base, THREE.Object3D>;
  /** where a block rests on the rack, and where it sits when fitted in gap i: both in the exhibit's own space */
  rackAt(base: Base, out: THREE.Vector3): THREE.Vector3;
  slotAt(i: number, out: THREE.Vector3): THREE.Vector3;
  /** the gap under a point of the bench, or -1 */
  slotNear(x: number, y: number): number;
  /** the plane a block is carried in: a point on it and its normal, in the exhibit's own space */
  carry: { point: THREE.Vector3; normal: THREE.Vector3; minX: number; maxX: number; minY: number; maxY: number };
  /** draw these blocks: the fitted ones and any on the move */
  show(blocks: LooseBlock[]): void;
  /** the counter */
  draw(counts: Record<Base, number>, done: boolean): void;
  toWorld(local: THREE.Vector3, out: THREE.Vector3): THREE.Vector3;
  setLive(on: boolean): void;
}

export function build(kit: ExhibitKit): Exhibit<DnaRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.0, 0.95, 0.62, 0, 0.475, -0.54, 0x3d4a8f);
  kit.steel.box(3.06, 0.04, 0.68, 0, 0.97, -0.54, 0x2a2f38);
  kit.paint.box(3.0, 1.46, 0.06, 0, 0.99 + 0.73, -0.64, 0xf4efe6);
  kit.colliders.push(boxCollider(0, 1.25, -0.54, 3.06, 2.5, 0.7));
  // the rack: a shelf the four kinds of block stand on
  kit.steel.box(2.3, 0.05, 0.26, -0.3, SHELF - 0.025, RACK_Z, 0x59626e);
  const slotY = (i: number): number => TOP - lengthOf(TEMPLATE[i]);
  const slotX = (i: number): number => X0 + PITCH * i;
  // the top strand: each nucleotide turned upside down, its base pointing down at the gap
  const flip = new THREE.Matrix4().makeRotationZ(Math.PI);
  const still = (g: THREE.BufferGeometry, x: number, y: number, z: number, colour: number, turned = false) => {
    if (turned) g.applyMatrix4(flip);
    kit.paint.add(g.translate(x, y, z), colour);
  };
  const letter = (b: Base, x: number, y: number, z: number, size = 0.15) =>
    kit.plates.add(size, size, [x, y, z + DEPTH / 2 + 0.004], (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.92}px ${FONT}`;
      c.fillText(b, w / 2, h * 0.54);
    }, { px: 240 });
  TEMPLATE.forEach((b, i) => {
    const h = lengthOf(b);
    still(baseGeo(b), slotX(i), slotY(i), Z, BASE_COLOURS[b], true);
    still(sugarGeo(h), slotX(i), slotY(i), Z, SUGAR, true);
    still(phosphateGeo(h), slotX(i), slotY(i), Z, PHOSPHATE, true);
    still(linkGeo(h), slotX(i), slotY(i), Z, LINK, true);
    letter(b, slotX(i), slotY(i) + h / 2 + (long(b) ? 0.02 : -0.012), Z, long(b) ? 0.15 : 0.13);
  });
  // the blocks that stand on the rack, one of each kind, with their names on the edge of the shelf
  kit.paint.box(2.3, 0.13, 0.012, -0.3, SHELF - 0.085, RACK_Z + 0.136, 0x2a2f38);
  for (const b of BASES) {
    const h = lengthOf(b);
    still(baseGeo(b), RACK_X[b], rackY(b), RACK_Z, BASE_COLOURS[b]);
    still(sugarGeo(h), RACK_X[b], rackY(b), RACK_Z, SUGAR);
    still(phosphateGeo(h), RACK_X[b], rackY(b), RACK_Z, PHOSPHATE);
    still(linkGeo(h), RACK_X[b], rackY(b), RACK_Z, LINK);
    letter(b, RACK_X[b], rackY(b) - h / 2 - (long(b) ? 0.02 : -0.012), RACK_Z, long(b) ? 0.15 : 0.13);
    kit.plates.add(0.4, 0.1, [RACK_X[b], SHELF - 0.085, RACK_Z + 0.144], (c, w, hh) => {
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${hh * 0.66}px ${BODY}`;
      c.fillText(BASE_NAMES[b], w / 2, hh * 0.52);
    }, { px: 300 });
  }
  // the key: what one nucleotide is made of
  kit.plates.add(PANEL.w, PANEL.h, [PANEL.x, PANEL.key, Z + 0.02], (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.roundRect(0, 0, w, h, w * 0.05);
    c.fill();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#14213a';
    c.font = `800 ${w * 0.095}px ${FONT}`;
    c.fillText('ONE NUCLEOTIDE', w / 2, h * 0.1);
    // phosphate group, sugar and base, drawn as on the bench
    c.strokeStyle = css(LINK);
    c.lineWidth = w * 0.02;
    c.beginPath();
    c.moveTo(w * 0.2, h * 0.31);
    c.lineTo(w * 0.34, h * 0.4);
    c.stroke();
    c.fillStyle = css(PHOSPHATE);
    c.beginPath();
    c.arc(w * 0.17, h * 0.29, w * 0.07, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = css(SUGAR);
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k * Math.PI * 2) / 5;
      const px = w * 0.36 + Math.cos(a) * w * 0.1;
      const py = h * 0.43 + Math.sin(a) * w * 0.1;
      if (k) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.closePath();
    c.fill();
    c.fillStyle = css(BASE_COLOURS.A);
    c.fillRect(w * 0.27, h * 0.55, w * 0.18, h * 0.34);
    c.fillStyle = '#14213a';
    c.textAlign = 'left';
    c.font = `700 ${w * 0.082}px ${BODY}`;
    c.fillText('phosphate', w * 0.5, h * 0.24);
    c.fillText('group', w * 0.5, h * 0.33);
    c.fillText('sugar', w * 0.52, h * 0.46);
    c.fillText('base:', w * 0.52, h * 0.64);
    c.fillText('A, T, C or G', w * 0.52, h * 0.74);
  }, { px: 320 });

  /* ---- the blocks that move: one mesh for each kind of nucleotide, all painted from one small picture ---- */
  const cell = 128;
  const paintCanvas = document.createElement('canvas');
  paintCanvas.width = cell * 4;
  paintCanvas.height = cell * 2;
  const pc = paintCanvas.getContext('2d')!;
  BASES.forEach((b, col) => {
    pc.fillStyle = css(BASE_COLOURS[b]);
    pc.fillRect(col * cell, 0, cell, cell);
    pc.fillStyle = '#ffffff';
    pc.textAlign = 'center';
    pc.textBaseline = 'middle';
    pc.font = `800 62px ${FONT}`;
    pc.fillText(b, col * cell + cell / 2, cell / 2 + 4);
  });
  [SUGAR, PHOSPHATE, LINK, LINK].forEach((colour, col) => {
    pc.fillStyle = css(colour);
    pc.fillRect(col * cell, cell, cell, cell);
  });
  const paint = new THREE.CanvasTexture(paintCanvas);
  paint.colorSpace = THREE.SRGBColorSpace;
  paint.generateMipmaps = false;
  paint.minFilter = THREE.LinearFilter;
  const blockMat = new THREE.MeshStandardMaterial({ map: paint, roughness: 0.55 });
  /** Paint a part from one square of the picture: flat colour, or for a base its letter on the front face. */
  const painted = (g: THREE.BufferGeometry, col: number, row: number, lettered?: { middle: number }): THREE.BufferGeometry => {
    const flat = g.index ? g.toNonIndexed() : g;
    if (!flat.attributes.normal) flat.computeVertexNormals();
    const p = flat.attributes.position;
    const n = flat.attributes.normal;
    const uv = new Float32Array(p.count * 2);
    // the picture's top row is the letters: v runs upwards, so that row is v from 0.5 to 1
    const u0 = col / 4;
    const v0 = row === 0 ? 0.5 : 0;
    const span = 0.36;
    for (let i = 0; i < p.count; i++) {
      let u = 0.08;
      let v = 0.08;
      if (lettered && n.getZ(i) > 0.5) {
        u = THREE.MathUtils.clamp(0.5 + p.getX(i) / span, 0.04, 0.96);
        v = THREE.MathUtils.clamp(0.5 + (p.getY(i) - lettered.middle) / span, 0.04, 0.96);
      }
      uv[i * 2] = u0 + u * 0.25;
      uv[i * 2 + 1] = v0 + v * 0.5;
    }
    flat.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return flat;
  };
  const meshes = {} as Record<Base, THREE.InstancedMesh>;
  const geos: THREE.BufferGeometry[] = [];
  BASES.forEach((b, col) => {
    const h = lengthOf(b);
    // the letter sits on the body of the base, clear of its notch or tongue
    const pieces = [painted(baseGeo(b), col, 0, { middle: -h / 2 - (long(b) ? 0.02 : -0.012) }), painted(sugarGeo(h), 0, 1), painted(phosphateGeo(h), 1, 1), painted(linkGeo(h), 2, 1)];
    const geo = merge(pieces);
    for (const piece of pieces) piece.dispose();
    geos.push(geo);
    const mesh = new THREE.InstancedMesh(geo, blockMat, MOST);
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false;
    object.add(mesh);
    meshes[b] = mesh;
  });

  /* ---- grips on the rack: unseen boxes over the standing blocks, for the hand to find ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const gripGeo = new THREE.BoxGeometry(0.34, 0.5, 0.14);
  const rack = {} as Record<Base, THREE.Object3D>;
  for (const b of BASES) {
    const grip = new THREE.Mesh(gripGeo, unseen);
    grip.position.set(RACK_X[b] + 0.04, SHELF + 0.24, RACK_Z);
    object.add(grip);
    rack[b] = grip;
  }

  /* ---- the counter ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 4;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screenGeo = new THREE.PlaneGeometry(PANEL.w, PANEL.h);
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(PANEL.x, PANEL.counter, Z + 0.02);
  object.add(screen);
  const draw = (counts: Record<Base, number>, done: boolean) => {
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, 256, 256);
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillStyle = '#9fb3c8';
    g.font = `700 19px ${FONT}`;
    g.fillText('BASES ON THE STRETCH', 128, 22);
    // A beside T and C beside G, so that the pairs can be compared
    (['A', 'T', 'C', 'G'] as Base[]).forEach((b, k) => {
      const x = k % 2 ? 190 : 66;
      const y = k < 2 ? 84 : 164;
      g.fillStyle = css(BASE_COLOURS[b]);
      g.beginPath();
      g.roundRect(x - 54, y - 32, 108, 64, 10);
      g.fill();
      g.fillStyle = '#ffffff';
      g.font = `800 44px ${FONT}`;
      g.fillText(`${b} ${counts[b]}`, x, y + 3);
    });
    g.fillStyle = done ? '#7be0a0' : '#9fb3c8';
    g.font = `800 ${done ? 26 : 20}px ${FONT}`;
    g.fillText(done ? 'A = T    C = G' : 'so far', 128, 228);
    if (done) {
      g.font = `800 30px ${FONT}`;
      g.fillText('=', 128, 86);
      g.fillText('=', 128, 166);
    }
    screenMap.needsUpdate = true;
  };
  draw(countBases([...TEMPLATE]), false);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const at = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const rig: DnaRig = {
    root: object,
    rack,
    rackAt: (base, out) => out.set(RACK_X[base], rackY(base), RACK_Z),
    slotAt: (i, out) => out.set(slotX(i), slotY(i), Z),
    slotNear(x, y) {
      if (y < TOP - LONG - SHORT - 0.3 || y > TOP + 0.2) return -1;
      const i = Math.round((x - X0) / PITCH);
      return i >= 0 && i < TEMPLATE.length && Math.abs(x - slotX(i)) <= PITCH * 0.6 ? i : -1;
    },
    carry: { point: new THREE.Vector3(0, 0, RACK_Z), normal: new THREE.Vector3(0, 0, 1), minX: -1.5, maxX: 0.95, minY: 1.3, maxY: 2.05 },
    show(blocks) {
      for (const b of BASES) meshes[b].count = 0;
      for (const block of blocks) {
        const mesh = meshes[block.base];
        if (mesh.count >= MOST) continue;
        q.setFromAxisAngle(zAxis, block.tilt ?? 0);
        mesh.setMatrixAt(mesh.count++, m.compose(at.set(block.x, block.y, block.z), q, one));
        mesh.instanceMatrix.needsUpdate = true;
      }
      for (const b of BASES) meshes[b].visible = meshes[b].count > 0;
    },
    draw,
    toWorld(local, out) {
      object.updateWorldMatrix(true, false);
      return out.copy(local).applyMatrix4(object.matrixWorld);
    },
    setLive(on) {
      blockMat.emissive.setHex(on ? 0x0a0a0a : 0x000000);
    },
  };

  return {
    object,
    rig,
    // the game slides the picture up so that the target sits in the middle of the space above the panel
    shot: { position: [0, 1.66, 2.7], target: [0, 1.66, Z], fov: 58 },
    dispose() {
      for (const geo of geos) geo.dispose();
      for (const b of BASES) meshes[b].dispose();
      blockMat.dispose();
      paint.dispose();
      gripGeo.dispose();
      unseen.dispose();
      screenGeo.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
