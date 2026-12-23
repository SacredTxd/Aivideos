// The refraction bench: a black bench with a protractor ring let into its top. A semicircular glass block
// sits at the middle of the ring with its flat face towards the visitor, and a laser ray box swings round the
// near half of the ring on an arm, always aimed at the middle of the flat face. A thin-walled tank of an
// unknown liquid, the same shape, waits beside the ring to be put on instead. A brass key notes a reading, and
// a lit board on a sloping desk shows a table of refractive indices and works sin i ÷ sin r for each reading;
// the liquid is named by tapping its row of the table. Built around its own origin: the visitor stands on the
// +z side.
//
// The bench top's own coordinates (x to the visitor's right, z towards the visitor) are the model's, moved so
// that the middle of the flat face is at CENTRE.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BENCH, LIQUIDS, TABLE, working, type Block, type Liquid, type Reading } from '../../../stations/sims/light/light-refraction.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

/** What the lit board shows. */
export interface RefractionBoard {
  glass: Reading[];
  liquid: Reading | null;
  named: Liquid | null;
}

export interface RefractionRig {
  /** the exhibit's own space: points of the bench are given in it */
  root: THREE.Object3D;
  /** height of the ray above the floor, and where the middle of the flat face is on the bench */
  beamY: number;
  centre: { x: number; z: number };
  /** the parts to take hold of or tap */
  arm: THREE.Object3D;
  key: THREE.Object3D;
  blocks: Record<Block, THREE.Object3D>;
  /** the part of the table with the rows that name a liquid, and which of them a ray from the eye falls on */
  table: THREE.Object3D;
  rowAt(ray: THREE.Ray): Liquid | null;
  /** swing the ray box: the angle of incidence in degrees, positive on the visitor's right */
  setAngle(degrees: number): void;
  /** `on` is the block going onto the turntable; t runs from 0 (the other one still there) to 1 (the swap is done) */
  setBlocks(on: Block, t: number): void;
  draw(board: RefractionBoard): void;
  setHighlight(on: boolean): void;
}

const TOP = 0.9;
const BEAM_Y = TOP + 0.07;
const CENTRE = { x: -0.85, z: -0.22 };
const PARK: Record<Block, { x: number; z: number }> = { glass: { x: 0.14, z: -0.16 }, liquid: { x: 0.14, z: -0.6 } };
const KEY = { x: 0.14, z: 0.32 };
const STEEL = 0x8b929b;
const TABLE_TOP = 0x1b1d22;
/** the lit board: its middle, its size in metres and how far it is tipped up towards the visitor */
const BOARD = { x: 1.02, y: TOP + 0.2, z: -0.1, w: 1.1, h: 0.95, tip: 0.35 };
const W = 640;
const H = 552;
/** where each row of the table is on the board's picture, in pixels from its top */
const ROW0 = 72;
const ROW = 38;

/** the protractor dial is drawn beside the board on the same picture, DIAL pixels square, for a ring DIAL_SIZE metres across */
const DIAL = 512;
const DIAL_SIZE = 1.1;

/**
 * A flat rectangle, width x height metres, that shows one part of a picture: `part` is that part as
 * [left, top, width, height] in pixels of a picture `whole` pixels wide and high. It faces +z until it is turned.
 * (Big printed things are drawn on an exhibit's own picture this way, to spare the hall's shared sheet of plates.)
 */
export function pictureQuad(width: number, height: number, part: [number, number, number, number], whole: [number, number]): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(width, height).toNonIndexed();
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (part[0] + uv.getX(i) * part[2]) / whole[0], 1 - (part[1] + (1 - uv.getY(i)) * part[3]) / whole[1]);
  return g;
}

/**
 * Draw a protractor dial in a square of `size` pixels with its top left corner at (left, top): a ring of
 * radius `ring` metres on a square `across` metres wide. Every angle on it is measured from the normal, the
 * broken line through the middle; `marks` are the angles of incidence that get an orange dot on the near half.
 */
export function drawDial(c: CanvasRenderingContext2D, left: number, top: number, size: number, across: number, ring: number, marks: readonly number[]): void {
  const k = size / across;
  const R = ring * k;
  const cx = left + size / 2;
  const cy = top + size / 2;
  c.save();
  c.fillStyle = '#1b1d22';
  c.fillRect(left, top, size, size);
  // a dark dial with pale marks, so that the rays and the clear block show up on it
  c.fillStyle = '#2b303a';
  c.beginPath();
  c.arc(cx, cy, R + 0.03 * k, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#f3ecd8';
  c.fillStyle = '#f3ecd8';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  // both halves of the ring count from 0 at the normal to 90 at the flat face
  for (const far of [1, -1]) {
    for (let a = -90; a <= 90; a += 5) {
      const s = Math.sin((a * Math.PI) / 180);
      const co = Math.cos((a * Math.PI) / 180) * far;
      const long = a % 30 === 0;
      const inner = R - (long ? 0.07 : a % 10 === 0 ? 0.05 : 0.035) * k;
      c.lineWidth = long ? 4 : a % 10 === 0 ? 3 : 1.6;
      c.beginPath();
      c.moveTo(cx + s * R, cy + co * R);
      c.lineTo(cx + s * inner, cy + co * inner);
      c.stroke();
      if (long && (far === 1 || Math.abs(a) !== 90)) {
        c.font = `800 ${0.05 * k}px ${BODY}`;
        c.fillText(`${Math.abs(a)}`, cx + s * (R - 0.11 * k), cy + co * (R - 0.11 * k));
      }
    }
  }
  // the marked angles of incidence, on the near half where the ray box swings
  c.fillStyle = '#ff8a3d';
  for (const mark of marks) {
    for (const side of [1, -1]) {
      const a = (side * mark * Math.PI) / 180;
      c.beginPath();
      c.arc(cx + Math.sin(a) * (R + 0.012 * k), cy + Math.cos(a) * (R + 0.012 * k), 0.016 * k, 0, Math.PI * 2);
      c.fill();
    }
  }
  // the normal (broken) and the line the flat face stands on
  c.strokeStyle = '#f3ecd8';
  c.lineWidth = 3;
  c.setLineDash([0.03 * k, 0.022 * k]);
  c.beginPath();
  c.moveTo(cx, cy - R + 0.14 * k);
  c.lineTo(cx, cy + R - 0.14 * k);
  c.stroke();
  c.setLineDash([]);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx - R + 0.14 * k, cy);
  c.lineTo(cx + R - 0.14 * k, cy);
  c.stroke();
  c.restore();
}

export function build(kit: ExhibitKit): Exhibit<RefractionRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the bench, the back panel, the stands ---- */
  kit.stone.box(3.1, TOP - 0.08, 1.45, 0, (TOP - 0.08) / 2, -0.22, 0x3b3e46);
  kit.paint.box(3.2, 0.08, 1.55, 0, TOP - 0.04, -0.22, TABLE_TOP);
  kit.colliders.push(boxCollider(0, 0.7, -0.22, 3.3, 1.4, 1.65));
  // where each block waits, the key, and the desk the board lies on
  for (const b of ['glass', 'liquid'] as const) kit.paint.box(0.58, 0.006, 0.32, PARK[b].x, TOP + 0.003, PARK[b].z - 0.12, 0x2c3038);
  kit.steel.cyl(0.07, 0.08, 0.03, KEY.x, TOP, KEY.z, STEEL, 14);
  kit.paint.cyl(0.05, 0.05, 0.035, KEY.x, TOP + 0.03, KEY.z, 0xe2a51f, 14);
  kit.paint.add(place(new THREE.BoxGeometry(BOARD.w + 0.08, 0.04, BOARD.h + 0.08), BOARD.x, BOARD.y - 0.025, BOARD.z, BOARD.tip), 0x23262d);
  kit.paint.box(BOARD.w, 0.3, 0.06, BOARD.x, TOP + 0.15, BOARD.z - 0.36, 0x23262d);

  /* ---- printed plates ---- */
  const words = (title: string, sub?: string, dark = true) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = dark ? '#101116' : '#f3ecd8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = dark ? '#ffffff' : '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * (sub ? 0.4 : 0.52)}px ${FONT}`;
    c.fillText(title, w / 2, h * (sub ? 0.36 : 0.54));
    if (sub) {
      c.font = `600 ${h * 0.22}px ${BODY}`;
      c.fillStyle = dark ? '#f5e3b3' : '#3a2a08';
      c.fillText(sub, w / 2, h * 0.76);
    }
  };
  kit.plates.add(1.7, 0.32, [0, 0.42, 0.512], words('Refraction', 'Send a ray of light into the glass'), { px: 260 });
  kit.plates.add(0.5, 0.1, [PARK.glass.x, TOP + 0.007, PARK.glass.z + 0.09], words('Glass block'), { rx: -Math.PI / 2, px: 320 });
  kit.plates.add(0.5, 0.1, [PARK.liquid.x, TOP + 0.007, PARK.liquid.z + 0.09], words('Unknown liquid'), { rx: -Math.PI / 2, px: 320 });
  kit.plates.add(0.5, 0.1, [KEY.x, TOP + 0.004, KEY.z - 0.17], words('Note the reading'), { rx: -Math.PI / 2, px: 320 });

  /* ---- the ray box on its arm: it swings about the middle of the ring ---- */
  const armMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, emissive: 0x000000 });
  const S = BENCH.source;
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
  arm.rotation.y = (BENCH.start * Math.PI) / 180;
  object.add(arm);

  /* ---- the two blocks: half-discs, flat face towards the visitor ---- */
  const half = merge(
    [new THREE.CylinderGeometry(BENCH.block, BENCH.block, 0.13, 28, 1, false, Math.PI / 2, Math.PI), place(new THREE.PlaneGeometry(BENCH.block * 2, 0.13), 0, 0, 0)].map((g) => (g.index ? g.toNonIndexed() : g)),
  );
  half.translate(0, 0.07, 0);
  // the top face is drawn brighter than the walls, so the block's outline reads from above
  const shade = new Float32Array(half.attributes.position.count * 3);
  for (let i = 0; i < half.attributes.position.count; i++) shade.fill(half.attributes.normal.getY(i) > 0.5 ? 1 : 0.5, i * 3, i * 3 + 3);
  half.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  const blockMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
  const blocks = new THREE.InstancedMesh(half, blockMat, 2);
  blocks.renderOrder = 2;
  const colour = new THREE.Color();
  blocks.setColorAt(0, colour.setHex(0xa6e6d2));
  blocks.setColorAt(1, colour.setHex(0x6fb4ff));
  blocks.frustumCulled = false;
  object.add(blocks);

  /* ---- things to tap that are drawn elsewhere: unseen boxes the hand can find ---- */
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
  const key = proxy(0.18, 0.1, 0.18, KEY.x, TOP + 0.04, KEY.z);
  const blockProxy: Record<Block, THREE.Mesh> = { glass: proxy(0.5, 0.14, 0.26, 0, 0, 0), liquid: proxy(0.5, 0.14, 0.26, 0, 0, 0) };
  /** a point of the board's picture, x and y in pixels, as a place on the bench */
  const onBoard = (px: number, py: number): [number, number, number] => {
    const u = (px / W - 0.5) * BOARD.w;
    const v = (0.5 - py / H) * BOARD.h;
    return [BOARD.x + u, BOARD.y + v * Math.sin(BOARD.tip), BOARD.z - v * Math.cos(BOARD.tip)];
  };
  const rowOf = (id: string): number => TABLE.findIndex((t) => t.id === id);
  // one target lies over the rows of the liquids, tipped with the board; which row was meant is worked out
  // from where the ray from the eye meets the board, because the rows are too close for a target each
  const first = Math.min(...LIQUIDS.map(rowOf));
  const last = Math.max(...LIQUIDS.map(rowOf));
  const table = proxy(BOARD.w * 0.52, 0.01, ((last - first + 1) * ROW * BOARD.h) / H, ...onBoard(W * 0.27, ROW0 + ((first + last) / 2) * ROW));
  table.rotation.x = BOARD.tip;
  const boardPlane = new THREE.Plane();
  const boardNormal = new THREE.Vector3();
  const boardPoint = new THREE.Vector3();
  const boardHit = new THREE.Vector3();
  const rowAt = (ray: THREE.Ray): Liquid | null => {
    object.updateWorldMatrix(true, false);
    boardNormal.set(0, Math.cos(BOARD.tip), Math.sin(BOARD.tip)).transformDirection(object.matrixWorld);
    boardPoint.set(BOARD.x, BOARD.y, BOARD.z).applyMatrix4(object.matrixWorld);
    if (!ray.intersectPlane(boardPlane.setFromNormalAndCoplanarPoint(boardNormal, boardPoint), boardHit)) return null;
    object.worldToLocal(boardHit);
    // back from a place on the board to a height in its picture
    const v = (boardHit.y - BOARD.y) * Math.sin(BOARD.tip) - (boardHit.z - BOARD.z) * Math.cos(BOARD.tip);
    const row = Math.round(((0.5 - v / BOARD.h) * H - ROW0) / ROW);
    return LIQUIDS.find((id) => rowOf(id) === row) ?? null;
  };

  const m4 = new THREE.Matrix4();
  const setBlocks = (on: Block, t: number): void => {
    const u = Math.max(0, Math.min(1, t));
    const ease = u * u * (3 - 2 * u);
    (['glass', 'liquid'] as const).forEach((b, n) => {
      // the block going on travels from its own place to the ring; the other one travels back to its place
      const k = b === on ? 1 - ease : ease;
      const x = CENTRE.x + (PARK[b].x - CENTRE.x) * k;
      const z = CENTRE.z + (PARK[b].z - CENTRE.z) * k;
      const y = TOP + 0.005 + Math.sin(Math.PI * u) * 0.3;
      blocks.setMatrixAt(n, m4.makeTranslation(x, y, z));
      blockProxy[b].position.set(x, y + 0.07, z - 0.12);
    });
    blocks.instanceMatrix.needsUpdate = true;
  };
  setBlocks('glass', 1);

  /* ---- the lit board: a table of refractive indices, and the working for each reading ---- */
  // one picture holds the board (on the left, redrawn as readings come in) and the protractor dial (on the
  // right, drawn once); one mesh shows the two parts of it, the board on its desk and the dial flat on the bench
  const canvas = document.createElement('canvas');
  canvas.width = W + DIAL;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  drawDial(c, W, 0, DIAL, DIAL_SIZE, BENCH.ring, BENCH.marks);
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
  const draw = (b: RefractionBoard): void => {
    c.fillStyle = '#0c1512';
    c.fillRect(0, 0, W, H);
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    // the table: once the liquid has been measured, its two possible names can be tapped
    const ask = b.liquid !== null && b.named === null;
    c.fillStyle = '#f5e3b3';
    c.font = `800 27px ${FONT}`;
    c.fillText('Refractive index', 24, 34);
    c.font = `600 25px ${BODY}`;
    TABLE.forEach((row, n) => {
      const y = ROW0 + n * ROW;
      const liquid = (LIQUIDS as readonly string[]).includes(row.id);
      if (ask && liquid) {
        c.fillStyle = 'rgba(245,227,179,0.16)';
        c.fillRect(14, y - ROW / 2 + 2, W * 0.52 - 14, ROW - 4);
      }
      c.fillStyle = b.named === row.id ? '#7dffb0' : '#e8efe9';
      c.fillText(row.name, 24, y);
      c.textAlign = 'right';
      c.fillText(row.n.toFixed(2), W * 0.5, y);
      c.textAlign = 'left';
    });
    if (ask) {
      c.fillStyle = '#f5e3b3';
      c.font = `700 21px ${BODY}`;
      c.fillText('Which liquid is in', W * 0.56, ROW0 + rowOf('water') * ROW);
      c.fillText('the tank? Tap its row', W * 0.56, ROW0 + rowOf('oil') * ROW);
    } else if (b.named) {
      c.fillStyle = '#7dffb0';
      c.font = `700 21px ${BODY}`;
      c.fillText('the liquid in the tank', W * 0.56, ROW0 + rowOf(b.named) * ROW);
    }
    c.fillStyle = 'rgba(232,239,233,0.3)';
    c.fillRect(20, 268, W - 40, 2);
    // the working: each sine to three decimal places, then divided
    c.fillStyle = '#f5e3b3';
    c.font = `800 27px ${FONT}`;
    c.fillText('Readings', 24, 304);
    c.font = `700 22px ${BODY}`;
    c.fillText('i', 150, 342);
    c.fillText('r', 232, 342);
    c.fillText('sin i ÷ sin r', 330, 342);
    c.font = `600 25px ${BODY}`;
    const line = (label: string, got: Reading | undefined, mark: number | null, y: number, colour: string): void => {
      c.fillStyle = got ? colour : 'rgba(232,239,233,0.42)';
      c.fillText(label, 24, y);
      if (!got) {
        c.fillText(mark === null ? 'not noted yet' : `${mark}°`, 150, y);
        if (mark !== null) c.fillText('not noted yet', 232, y);
        return;
      }
      c.fillText(`${got.i}°`, 150, y);
      c.fillText(`${got.r.toFixed(1)}°`, 232, y);
      c.fillText(working(got).split(' = ').slice(1).join(' = '), 330, y);
    };
    BENCH.marks.forEach((mark, n) => line('Glass', b.glass.find((g) => g.i === mark), mark, 382 + n * ROW, '#e8efe9'));
    line('Liquid', b.liquid ?? undefined, null, 382 + 3 * ROW + 12, '#9fd4ff');
    boardTex.needsUpdate = true;
  };
  draw({ glass: [], liquid: null, named: null });

  const rig: RefractionRig = {
    root: object,
    beamY: BEAM_Y,
    centre: CENTRE,
    arm,
    key,
    blocks: blockProxy,
    table,
    rowAt,
    setAngle(degrees) {
      arm.rotation.y = (degrees * Math.PI) / 180;
    },
    setBlocks,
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
    shot: { position: [0, 3.2, 1.66], target: [0, 0.96, -0.2], fov: 44 },
    dispose() {
      armGeo.dispose();
      armMat.dispose();
      half.dispose();
      blockMat.dispose();
      blocks.dispose();
      proxyGeo.dispose();
      unseen.dispose();
      board.geometry.dispose();
      boardMat.dispose();
      boardTex.dispose();
    },
  };
}
