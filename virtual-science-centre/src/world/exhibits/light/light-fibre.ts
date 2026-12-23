// The optical fibre bench. On its left a semicircular glass block sits on a protractor ring with its curved
// face towards the visitor, and a laser ray box swings round the near half of the ring: its ray goes in
// through the curved face and meets the flat face from inside the glass. In the middle a thick model fibre is
// clamped at the end a laser shines into; its free end is carried round to one of two receivers. Two brass
// keys (one to mark the critical angle, one to send a pulse of light) and a lit board on a sloping desk
// complete it. Built around its own origin: the visitor stands on the +z side.
//
// The bench top's own coordinates (x to the visitor's right, z towards the visitor) are the model's: the
// block's are moved so that the middle of its flat face is at CENTRE, the fibre's so that the middle of its
// lit end is at ORIGIN.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BLOCK, CRITICAL, DOCKS, FIBRE, GLASS, axis, endOf, inside, sineOfCritical, type Dock } from '../../../stations/sims/light/light-fibre.model';
import { RAD } from '../../../stations/sims/light/light-refraction.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { drawDial, pictureQuad } from './light-refraction';

/** What the lit board shows. */
export interface FibreBoard {
  /** the marked angles of incidence whose readings have been seen */
  seen: readonly number[];
  critical: number | null;
  dock: Dock | null;
  /** the share of the light that reaches the far end of the fibre, as a whole percentage */
  percent: number;
  read: number;
}

export interface FibreRig {
  /** the exhibit's own space: points of the bench are given in it */
  root: THREE.Object3D;
  /** height of the rays above the floor */
  beamY: number;
  /** the middle of the block's flat face, the middle of the fibre's lit end, and where the laser's ray leaves it */
  centre: { x: number; z: number };
  origin: { x: number; z: number };
  outlet: { x: number; z: number };
  /** the lamp of each receiver */
  lamps: Record<Dock, { x: number; z: number }>;
  /** the parts to take hold of or tap */
  arm: THREE.Object3D;
  keys: { mark: THREE.Object3D; pulse: THREE.Object3D };
  tip: THREE.Object3D;
  /** how far short of the free end the hand takes the fibre, in m */
  grip: number;
  /** swing the ray box: the angle of incidence in degrees, positive on the visitor's right */
  setAngle(degrees: number): void;
  /** bend the fibre: its free length is turned through this many degrees */
  setFibre(turn: number): void;
  draw(board: FibreBoard): void;
  setHighlight(on: boolean): void;
}

const TOP = 0.9;
const BEAM_Y = TOP + 0.07;
const CENTRE = { x: -1.3, z: -0.28 };
const ORIGIN = { x: -0.42, z: -0.6 };
const KEYS = { mark: { x: -0.68, z: 0.3 }, pulse: { x: -0.02, z: 0.3 } };
const STEEL = 0x8b929b;
const TABLE_TOP = 0x1b1d22;
/** the lit board: its middle, its size in metres and how far it is tipped up towards the visitor */
const BOARD = { x: 1.42, y: TOP + 0.2, z: -0.1, w: 0.84, h: 0.95, tip: 0.35 };
const W = 480;
const H = 544;
/** the fibre is drawn as a strip of this many slices, from `LOW` to `HIGH` above the bench top */
const SLICES = 44;
const LOW = 0.04;
const HIGH = 0.1;
/** the protractor dial is drawn beside the board on the same picture, DIAL pixels square, for a ring DIAL_SIZE metres across */
const DIAL = 512;
const DIAL_SIZE = 1.1;
/** the hand takes the fibre this far short of its free end */
const GRIP = 0.06;

export function build(kit: ExhibitKit): Exhibit<FibreRig> {
  const object = new THREE.Group();
  const bench = (p: { x: number; z: number }): { x: number; z: number } => ({ x: ORIGIN.x + p.x, z: ORIGIN.z + p.z });

  /* ---- what never moves: the bench, the laser, the receivers, the keys, the desk of the board ---- */
  kit.stone.box(3.7, TOP - 0.08, 1.45, 0, (TOP - 0.08) / 2, -0.22, 0x3b3e46);
  kit.paint.box(3.8, 0.08, 1.55, 0, TOP - 0.04, -0.22, TABLE_TOP);
  kit.colliders.push(boxCollider(0, 0.7, -0.22, 3.9, 1.4, 1.65));
  // the laser: it meets the fibre's end face at FIBRE.aim from the normal, from the visitor's side
  const aim = FIBRE.aim * RAD;
  const outlet = { x: ORIGIN.x - 0.16 * Math.cos(aim), z: ORIGIN.z + 0.16 * Math.sin(aim) };
  kit.paint.box(0.2, 0.09, 0.1, outlet.x - 0.1 * Math.cos(aim), TOP + 0.045, outlet.z + 0.1 * Math.sin(aim), 0xb3261e, aim);
  kit.steel.box(0.03, 0.05, 0.05, outlet.x - 0.005 * Math.cos(aim), BEAM_Y - 0.025, outlet.z + 0.005 * Math.sin(aim), 0xdfe5ea, aim);
  // the clamp that holds the first length of the fibre straight
  for (const s of [0.03, FIBRE.lead - 0.03]) {
    kit.steel.box(0.03, HIGH + 0.02, 0.02, ORIGIN.x + s, TOP + (HIGH + 0.02) / 2, ORIGIN.z - FIBRE.half - 0.012, STEEL);
    kit.steel.box(0.03, HIGH + 0.02, 0.02, ORIGIN.x + s, TOP + (HIGH + 0.02) / 2, ORIGIN.z + FIBRE.half + 0.012, STEEL);
  }
  // the receivers: an upright plate the end of the fibre butts against, and a lamp on a low plinth behind it
  // (the lamp is low enough for its glow, drawn at the height of the rays, to wrap it)
  const lamps = {} as Record<Dock, { x: number; z: number }>;
  for (const d of DOCKS) {
    const end = endOf(FIBRE.docks[d]);
    const along = (m: number): { x: number; z: number } => bench({ x: end.x + end.dir.x * m, z: end.z + end.dir.z * m });
    const turn = -Math.atan2(end.dir.z, end.dir.x);
    kit.steel.box(0.014, 0.13, 0.16, along(0.012).x, TOP + 0.065, along(0.012).z, 0x4a505a, turn);
    kit.steel.box(0.15, 0.03, 0.16, along(0.095).x, TOP + 0.015, along(0.095).z, 0x4a505a, turn);
    lamps[d] = along(0.1);
    kit.paint.cyl(0.032, 0.032, 0.065, lamps[d].x, TOP + 0.03, lamps[d].z, 0x1e2a24, 14);
  }
  for (const k of [KEYS.mark, KEYS.pulse]) {
    kit.steel.cyl(0.07, 0.08, 0.03, k.x, TOP, k.z, STEEL, 14);
    kit.paint.cyl(0.05, 0.05, 0.035, k.x, TOP + 0.03, k.z, 0xe2a51f, 14);
  }
  kit.paint.add(place(new THREE.BoxGeometry(BOARD.w + 0.08, 0.04, BOARD.h + 0.08), BOARD.x, BOARD.y - 0.025, BOARD.z, BOARD.tip), 0x23262d);
  kit.paint.box(BOARD.w, 0.3, 0.06, BOARD.x, TOP + 0.15, BOARD.z - 0.36, 0x23262d);

  /* ---- printed plates ---- */
  const words = (title: string, sub?: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#101116';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * (sub ? 0.4 : 0.52)}px ${FONT}`;
    c.fillText(title, w / 2, h * (sub ? 0.36 : 0.54));
    if (sub) {
      c.font = `600 ${h * 0.22}px ${BODY}`;
      c.fillStyle = '#f5e3b3';
      c.fillText(sub, w / 2, h * 0.76);
    }
  };
  const flat = { rx: -Math.PI / 2, px: 320 };
  const LABEL = TOP + 0.006;
  kit.plates.add(1.7, 0.32, [0, 0.42, 0.512], words('Optical fibre', 'Trap a ray of light inside glass'), { px: 260 });
  kit.plates.add(0.44, 0.1, [KEYS.mark.x + 0.33, LABEL, KEYS.mark.z], words('Mark the angle'), flat);
  kit.plates.add(0.38, 0.1, [KEYS.pulse.x + 0.3, LABEL, KEYS.pulse.z], words('Send a pulse'), flat);
  kit.plates.add(0.34, 0.1, [lamps.A.x + 0.28, LABEL, lamps.A.z], words('Receiver A'), flat);
  kit.plates.add(0.34, 0.1, [lamps.B.x, LABEL, lamps.B.z - 0.16], words('Receiver B'), flat);
  kit.plates.add(0.2, 0.1, [outlet.x - 0.1, LABEL, outlet.z + 0.24], words('Laser'), flat);
  // the way the free end of the fibre travels as it is carried round: a row of studs on the bench top
  for (let turn = 0; turn <= FIBRE.limit; turn += 5) {
    const p = bench(endOf(turn));
    kit.paint.box(0.012, 0.003, 0.012, p.x, TOP + 0.0015, p.z, 0x5b6472);
  }

  /* ---- the ray box on its arm: it swings about the middle of the ring ---- */
  const armMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, emissive: 0x000000 });
  const S = BLOCK.source;
  const armGeo = merge(
    [
      tint(place(new THREE.BoxGeometry(0.05, 0.012, 0.36), 0, 0.012, S + 0.02), 0x565c66),
      tint(place(new THREE.BoxGeometry(0.13, 0.1, 0.17), 0, 0.07, S + 0.09), 0xb3261e),
      tint(place(new THREE.BoxGeometry(0.05, 0.05, 0.012), 0, BEAM_Y - TOP, S + 0.001), 0xdfe5ea),
      tint(place(new THREE.CylinderGeometry(0.03, 0.036, 0.06, 12), 0, 0.15, S + 0.1), 0xe2a51f),
      // a white pointer over the scale
      tint(place(new THREE.BoxGeometry(0.012, 0.004, 0.06), 0, 0.02, S - 0.03), 0xffffff),
    ].map((g) => (g.index ? g.toNonIndexed() : g)),
  );
  const arm = new THREE.Mesh(armGeo, armMat);
  arm.position.set(CENTRE.x, TOP, CENTRE.z);
  arm.rotation.y = BLOCK.start * RAD;
  object.add(arm);

  /* ---- the glass: the half-disc block (curved face towards the visitor) and the fibre, in one mesh ---- */
  const half = merge(
    [new THREE.CylinderGeometry(BLOCK.block, BLOCK.block, 0.13, 28, 1, false, -Math.PI / 2, Math.PI), place(new THREE.PlaneGeometry(BLOCK.block * 2, 0.13), 0, 0, 0)].map((g) => (g.index ? g.toNonIndexed() : g)),
  );
  half.translate(CENTRE.x, TOP + 0.075, CENTRE.z);
  const blockCount = half.attributes.position.count;
  // each slice of the fibre: a top face and two walls; then the two end faces
  const fibreCount = (SLICES - 1) * 18 + 12;
  const positions = new Float32Array((blockCount + fibreCount) * 3);
  const colours = new Float32Array((blockCount + fibreCount) * 3);
  positions.set(half.attributes.position.array as Float32Array, 0);
  const tone = new THREE.Color();
  // top faces are drawn brighter than walls, so the outlines read from above
  for (let i = 0; i < blockCount; i++) {
    tone.setHex(0xa6e6d2).multiplyScalar(half.attributes.normal.getY(i) > 0.5 ? 1 : 0.5);
    colours.set([tone.r, tone.g, tone.b], i * 3);
  }
  half.dispose();
  const glassGeo = new THREE.BufferGeometry();
  glassGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  glassGeo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const glassMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 2;
  glass.frustumCulled = false;
  object.add(glass);

  /* ---- things to tap or take hold of that are drawn elsewhere: unseen boxes the hand can find ---- */
  const unseen = new THREE.MeshBasicMaterial();
  const proxyGeo = new THREE.BoxGeometry(1, 1, 1);
  const proxy = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(proxyGeo, unseen);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    // layer 1 is never drawn: the camera looks at layer 0 only
    mesh.layers.set(1);
    object.add(mesh);
    return mesh;
  };
  const keys = { mark: proxy(0.18, 0.1, 0.18, KEYS.mark.x, TOP + 0.04, KEYS.mark.z), pulse: proxy(0.18, 0.1, 0.18, KEYS.pulse.x, TOP + 0.04, KEYS.pulse.z) };
  const tip = proxy(0.16, 0.12, 0.16, 0, TOP + 0.07, 0);

  // a dark top and paler walls: the strip's outline reads from above and the ray inside it stands out
  const fibreTop = new THREE.Color(0x2f566e);
  const fibreWall = new THREE.Color(0xa9d4ea);
  const setFibre = (turn: number): void => {
    let n = blockCount * 3;
    const put = (x: number, y: number, z: number, colour: THREE.Color): void => {
      positions[n] = x;
      positions[n + 1] = y;
      positions[n + 2] = z;
      colours[n] = colour.r;
      colours[n + 1] = colour.g;
      colours[n + 2] = colour.b;
      n += 3;
    };
    // a four-sided face from its corners, given in order round it
    const quad = (a: number[], b: number[], c: number[], d: number[], colour: THREE.Color): void => {
      for (const p of [a, b, c, a, c, d]) put(p[0], p[1], p[2], colour);
    };
    const y0 = TOP + LOW;
    const y1 = TOP + HIGH;
    // the two edges of the strip at each slice: the first slice is the clamped length, the rest share the bend
    const edge = (k: number): { l: number[]; r: number[] } => {
      const s = k === 0 ? 0 : FIBRE.lead + (FIBRE.free * (k - 1)) / (SLICES - 2);
      const p = axis(turn, s);
      const x = ORIGIN.x + p.x;
      const z = ORIGIN.z + p.z;
      return { l: [x - p.dir.z * FIBRE.half, z + p.dir.x * FIBRE.half], r: [x + p.dir.z * FIBRE.half, z - p.dir.x * FIBRE.half] };
    };
    let a = edge(0);
    quad([a.l[0], y0, a.l[1]], [a.r[0], y0, a.r[1]], [a.r[0], y1, a.r[1]], [a.l[0], y1, a.l[1]], fibreWall);
    for (let k = 1; k < SLICES; k++) {
      const b = edge(k);
      quad([a.l[0], y1, a.l[1]], [a.r[0], y1, a.r[1]], [b.r[0], y1, b.r[1]], [b.l[0], y1, b.l[1]], fibreTop);
      quad([a.l[0], y0, a.l[1]], [a.l[0], y1, a.l[1]], [b.l[0], y1, b.l[1]], [b.l[0], y0, b.l[1]], fibreWall);
      quad([a.r[0], y0, a.r[1]], [a.r[0], y1, a.r[1]], [b.r[0], y1, b.r[1]], [b.r[0], y0, b.r[1]], fibreWall);
      a = b;
    }
    quad([a.l[0], y0, a.l[1]], [a.r[0], y0, a.r[1]], [a.r[0], y1, a.r[1]], [a.l[0], y1, a.l[1]], fibreWall);
    glassGeo.attributes.position.needsUpdate = true;
    glassGeo.attributes.color.needsUpdate = true;
    // the hand takes the fibre by its free end
    const end = endOf(turn);
    tip.position.set(ORIGIN.x + end.x - end.dir.x * GRIP, TOP + 0.07, ORIGIN.z + end.z - end.dir.z * GRIP);
  };
  setFibre(0);

  /* ---- the lit board: the readings on the block, the critical angle, and what reaches the receiver ---- */
  // one picture holds the board (on the left, redrawn as things are found) and the protractor dial (on the
  // right, drawn once); one mesh shows the two parts of it, the board on its desk and the dial flat on the bench
  const canvas = document.createElement('canvas');
  canvas.width = W + DIAL;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  drawDial(c, W, 0, DIAL, DIAL_SIZE, BLOCK.ring, BLOCK.marks);
  const boardTex = new THREE.CanvasTexture(canvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = 8;
  const boardMat = new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false });
  const whole: [number, number] = [W + DIAL, H];
  const boardGeo = merge([
    place(pictureQuad(BOARD.w, BOARD.h, [0, 0, W, H], whole), BOARD.x, BOARD.y, BOARD.z, -Math.PI / 2 + BOARD.tip),
    place(pictureQuad(DIAL_SIZE, DIAL_SIZE, [W, 0, DIAL, DIAL], whole), CENTRE.x, TOP + 0.003, CENTRE.z, -Math.PI / 2),
  ]);
  const board = new THREE.Mesh(boardGeo, boardMat);
  object.add(board);
  const draw = (b: FibreBoard): void => {
    const PALE = '#e8efe9';
    const FAINT = 'rgba(232,239,233,0.42)';
    const GOLD = '#f5e3b3';
    const GREEN = '#7dffb0';
    c.fillStyle = '#0c1512';
    c.fillRect(0, 0, W, H);
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillStyle = GOLD;
    c.font = `800 25px ${FONT}`;
    c.fillText(`Out of glass (n = ${GLASS.toFixed(2)})`, 22, 32);
    c.font = `700 20px ${BODY}`;
    c.fillText('i in the glass', 22, 68);
    c.fillText('r in the air', 250, 68);
    c.font = `600 24px ${BODY}`;
    BLOCK.marks.forEach((mark, n) => {
      const y = 104 + n * 36;
      const got = b.seen.includes(mark);
      c.fillStyle = got ? PALE : FAINT;
      c.fillText(`${mark}°`, 22, y);
      c.fillText(got ? `${inside(mark).r!.toFixed(1)}°` : 'not seen yet', 250, y);
    });
    c.fillStyle = 'rgba(232,239,233,0.3)';
    c.fillRect(18, 208, W - 36, 2);
    c.fillStyle = GOLD;
    c.font = `800 25px ${FONT}`;
    c.fillText('Critical angle c', 22, 240);
    c.font = `600 24px ${BODY}`;
    if (b.critical === null) {
      c.fillStyle = FAINT;
      c.fillText('not found yet', 22, 280);
    } else {
      c.fillStyle = PALE;
      c.fillText(`by hand: about ${b.critical}°`, 22, 280);
      c.fillText(`sin c = 1 ÷ n = 1 ÷ ${GLASS.toFixed(2)} = ${sineOfCritical(GLASS).toFixed(3)}`, 22, 318);
      c.fillStyle = GREEN;
      c.fillText(`c = ${CRITICAL.toFixed(1)}°`, 22, 356);
    }
    c.fillStyle = 'rgba(232,239,233,0.3)';
    c.fillRect(18, 386, W - 36, 2);
    c.fillStyle = GOLD;
    c.font = `800 25px ${FONT}`;
    c.fillText('Model fibre', 22, 418);
    c.font = `600 24px ${BODY}`;
    c.fillStyle = PALE;
    // (a bend that leaks never loses quite all of the light)
    const share = b.percent < 1 ? 'less than 1%' : `${b.percent}%`;
    c.fillText(b.dock ? `At receiver ${b.dock}: ${share} arrives` : `Reaching its end: ${share}`, 22, 456);
    // a bar for the share of the light that arrives
    c.fillStyle = 'rgba(232,239,233,0.16)';
    c.fillRect(22, 478, W - 44, 12);
    c.fillStyle = b.percent >= FIBRE.enough * 100 ? GREEN : '#ff8a3d';
    c.fillRect(22, 478, ((W - 44) * b.percent) / 100, 12);
    c.fillStyle = b.read >= FIBRE.pulses ? GREEN : PALE;
    c.fillText(`Pulses read: ${b.read} of ${FIBRE.pulses}`, 22, 516);
    boardTex.needsUpdate = true;
  };
  draw({ seen: [], critical: null, dock: null, percent: 100, read: 0 });

  const rig: FibreRig = {
    root: object,
    beamY: BEAM_Y,
    centre: CENTRE,
    origin: ORIGIN,
    outlet,
    lamps,
    arm,
    keys,
    tip,
    grip: GRIP,
    setAngle(degrees) {
      arm.rotation.y = degrees * RAD;
    },
    setFibre,
    draw,
    setHighlight(on) {
      armMat.emissive.setHex(on ? 0x2a2418 : 0x000000);
    },
  };

  return {
    object,
    rig,
    // the game puts the target in the middle of the screen that the panel leaves free
    // (and the camera stays below the room's two overhead beams, which would otherwise cross the picture)
    shot: { position: [0, 3.45, 1.85], target: [0, 0.96, -0.2], fov: 48 },
    dispose() {
      armGeo.dispose();
      armMat.dispose();
      glassGeo.dispose();
      glassMat.dispose();
      proxyGeo.dispose();
      unseen.dispose();
      board.geometry.dispose();
      boardMat.dispose();
      boardTex.dispose();
    },
  };
}
