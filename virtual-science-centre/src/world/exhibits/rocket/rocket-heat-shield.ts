// A heat shield test rig on a bench: a rack of four tiles of the same size, a slot between a glowing hot block
// and a cabin wall with a thermometer, and a model capsule with a seat for the tile that is chosen. Stands on
// the top platform of the gantry, so it is kept under 2.2 m. Built around its own origin, the visitor on the
// +z side; heat flows along +x, from the hot block on the left to the cabin on the right.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { SHIELD } from '../../../stations/data/rocket/rocket-heat-shield';
import { BODY, FONT, HALL_COLOURS } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export type TileId = (typeof SHIELD.materials)[number]['id'];
type Spot = readonly [number, number, number];

export interface ShieldRig {
  root: THREE.Object3D;
  /** unseen shapes over the parts the visitor takes hold of: each tile, and the hot block's handle */
  tiles: Record<TileId, THREE.Object3D>;
  handle: THREE.Object3D;
  /** places in the exhibit's own space: a tile's place in the rack, the slot in the rig, the seat on the capsule */
  rack(id: TileId): Spot;
  slot: Spot;
  seat: Spot;
  /** how far the hot block slides to meet the tile, in metres */
  travel: number;
  /** move a tile, in the exhibit's own space. turned: 0 = its face to the visitor, as in the rack; 1 = edge-on, as in the slot */
  setTile(id: TileId, x: number, y: number, z: number, turned: number): void;
  /** the hot block: 0 = drawn back, 1 = pressed against the tile */
  setBlock(push: number): void;
  /** how brightly the hot block glows: 1 as it waits */
  setGlow(level: number): void;
  /** the thermometer's needle, in °C */
  setNeedle(temperature: number): void;
  /** change a point from world space to the exhibit's own space, in place */
  toLocal(v: THREE.Vector3): THREE.Vector3;
  /** a point of the exhibit's own space, in world space */
  toWorld(x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3;
  /** unit vectors in world space: along the rig from the hot block to the cabin, and out of the front */
  along(out: THREE.Vector3): THREE.Vector3;
  front(out: THREE.Vector3): THREE.Vector3;
  /** where tags hang, in the exhibit's own space */
  tags: { dial: Spot; slot: Spot; capsule: Spot };
  setHighlight(on: boolean): void;
}

const TOP = 0.9;
const BOARD_Z = -0.37;
/** height of the rig's axis: the middle of the hot block, the tile and the cabin wall */
const RY = TOP + 0.22;
const RZ = 0.05;
const SIDE = SHIELD.tile.side;
const THICK = SHIELD.tile.thickness;
const RACK_X: Record<TileId, number> = { copper: -1.22, steel: -0.94, glass: -0.66, ceramic: -0.38 };
const RACK_Y = TOP + 0.05 + SIDE / 2;
const SLOT_X = 0.3;
const BLOCK = { w: 0.2, h: 0.17, off: 0.05, on: SLOT_X - THICK / 2 - 0.1 };
const SEAT_X = 0.965;
const DIAL = { x: 0.5, y: TOP + 0.66, r: 0.2 };
const DARK = 0x232a35;
const STEEL = 0xaeb4bc;
const ACCENT = new THREE.Color(HALL_COLOURS.rocket.main).getHex();
const TILE_COLOURS: Record<TileId, number> = { copper: 0xc0703a, steel: 0x8f99a5, glass: 0x9fd6cc, ceramic: 0xf4f1e8 };
const IDS = SHIELD.materials.map((m) => m.id);
/** four tiles, the handle's rod and knob, the needle */
const BOXES = 7;

export function build(kit: ExhibitKit): Exhibit<ShieldRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.stone.box(3.0, TOP - 0.06, 0.8, 0, (TOP - 0.06) / 2, 0, 0xcfcbc2);
  kit.timber.box(3.1, 0.06, 0.9, 0, TOP - 0.03, 0, 0x9a6b3f);
  kit.paint.box(3.1, 1.15, 0.08, 0, TOP + 0.575, BOARD_Z - 0.04, 0x1d2836);
  kit.paint.box(3.1, 0.07, 0.1, 0, TOP + 1.15, BOARD_Z - 0.04, ACCENT);
  kit.colliders.push(boxCollider(0, 1.05, -0.02, 3.1, 2.1, 0.95));

  const caption = (lines: string[], x: number, y: number, w: number, size = 0.075) =>
    kit.plates.add(w, size * lines.length * 1.25, [x, y, BOARD_Z + 0.004], (c, cw, ch) => {
      c.fillStyle = '#dfe7f1';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${(ch / lines.length) * 0.72}px ${FONT}`;
      lines.forEach((line, i) => c.fillText(line, cw / 2, (ch * (i + 0.5)) / lines.length));
    }, { px: 420 });

  /* the rack: a rail the tiles stand on, a bar behind them, and each tile's name on the board */
  kit.timber.box(1.18, 0.05, 0.16, -0.8, TOP + 0.025, 0, 0x7b5230);
  kit.steel.beam([-1.38, TOP + 0.13, -0.05], [-0.22, TOP + 0.13, -0.05], 0.02, STEEL);
  for (const x of [-1.38, -0.22]) kit.steel.box(0.02, 0.13, 0.02, x, TOP + 0.065, -0.05, STEEL);
  for (const m of SHIELD.materials) {
    const words = m.name.split(' ');
    caption(words.length > 1 ? [words[0], words.slice(1).join(' ')] : [m.name], RACK_X[m.id], TOP + 0.47, 0.27, 0.062);
  }
  caption(['Tiles: same size, different materials'], -0.8, TOP + 0.7, 1.2, 0.058);

  /* the rig: a burner under the hot block, a cradle for the tile, the cabin wall and the cabin behind it */
  kit.paint.box(0.92, 0.04, 0.36, 0.28, TOP + 0.02, RZ, DARK);
  kit.paint.box(0.4, 0.095, 0.22, 0.1, TOP + 0.0875, RZ, 0x3a3f47);
  kit.steel.beam([0.1, TOP + 0.07, RZ - 0.13], [0.1, TOP + 0.07, BOARD_Z], 0.03, 0xc9a24a);
  kit.steel.box(0.07, 0.08, 0.22, SLOT_X, TOP + 0.08, RZ, STEEL);
  // one guide, behind the tile: the front is left open so that the tile's edge can be seen
  kit.steel.box(0.07, 0.1, 0.012, SLOT_X, TOP + 0.17, RZ - 0.115, STEEL);
  kit.steel.box(0.012, SIDE, SIDE, SLOT_X + THICK / 2 + 0.006, RY, RZ, 0xd9dde2);
  kit.paint.box(0.3, 0.17, 0.17, SLOT_X + THICK / 2 + 0.012 + 0.15, RY, RZ, 0xeef0f1);
  kit.paint.box(0.26, 0.095, 0.15, SLOT_X + THICK / 2 + 0.162, TOP + 0.0875, RZ, 0x3a3f47);
  kit.plates.add(0.22, 0.09, [SLOT_X + THICK / 2 + 0.162, RY, RZ + 0.087], (c, w, h) => {
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.6}px ${FONT}`;
    c.fillText('Cabin', w / 2, h / 2);
  }, { px: 520 });
  // the thermometer's probe: from the cabin wall up to the dial on the board
  kit.paint.beam([SLOT_X + THICK / 2 + 0.006, RY + 0.13, RZ - 0.08], [SLOT_X + THICK / 2 + 0.006, RY + 0.09, RZ - 0.08], 0.014, 0x30343c);
  kit.paint.beam([SLOT_X + THICK / 2 + 0.006, RY + 0.13, RZ - 0.08], [DIAL.x, RY + 0.13, BOARD_Z + 0.02], 0.014, 0x30343c);
  kit.paint.beam([DIAL.x, RY + 0.13, BOARD_Z + 0.02], [DIAL.x, DIAL.y - DIAL.r, BOARD_Z + 0.02], 0.014, 0x30343c);

  /* the thermometer: a dial on the board, 0 to 600 °C */
  kit.paint.add(place(new THREE.CylinderGeometry(DIAL.r + 0.015, DIAL.r + 0.015, 0.05, 32), DIAL.x, DIAL.y, BOARD_Z + 0.025, Math.PI / 2), DARK);
  kit.plates.add(DIAL.r * 2, DIAL.r * 2, [DIAL.x, DIAL.y, BOARD_Z + 0.052], (c, w) => {
    const r = w / 2;
    c.fillStyle = '#f6f3ea';
    c.beginPath();
    c.arc(r, r, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#14213a';
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let k = 0; k <= 12; k++) {
      // 0 °C at the lower left, 600 °C at the lower right, clockwise over the top
      const a = Math.PI * 0.75 + (Math.PI * 1.5 * k) / 12;
      const long = k % 2 === 0;
      c.lineWidth = r * (long ? 0.05 : 0.025);
      c.beginPath();
      c.moveTo(r + Math.cos(a) * r * 0.92, r + Math.sin(a) * r * 0.92);
      c.lineTo(r + Math.cos(a) * r * (long ? 0.76 : 0.83), r + Math.sin(a) * r * (long ? 0.76 : 0.83));
      c.stroke();
      if (long) {
        c.font = `800 ${r * 0.17}px ${BODY}`;
        c.fillText(String(k * 50), r + Math.cos(a) * r * 0.58, r + Math.sin(a) * r * 0.58);
      }
    }
    c.font = `800 ${r * 0.2}px ${FONT}`;
    c.fillText('°C', r, r * 0.66);
    c.font = `800 ${r * 0.14}px ${BODY}`;
    c.fillText('cabin wall', r, r * 1.56);
  }, { px: 520 });
  caption(['Hot block', `${SHIELD.hot} °C`], BLOCK.off - 0.02, TOP + 0.5, 0.36, 0.062);

  /* the model capsule: a cone on a post, its blunt base towards the rig, where the heat shield goes */
  kit.paint.add(place(new THREE.CylinderGeometry(0.05, 0.2, 0.34, 28), 1.17, RY, RZ, 0, 0, -Math.PI / 2), 0xe9ecef);
  kit.paint.add(place(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 28), 0.996, RY, RZ, 0, 0, -Math.PI / 2), 0x3a3f47);
  kit.paint.add(place(new THREE.SphereGeometry(0.05, 14, 10), 1.34, RY, RZ), ACCENT);
  kit.steel.cyl(0.02, 0.02, RY - 0.16 - TOP, 1.17, TOP, RZ, STEEL, 8);
  kit.paint.cyl(0.1, 0.12, 0.03, 1.17, TOP, RZ, DARK, 14);
  caption(['Capsule'], 1.16, TOP + 0.62, 0.4);
  caption(['fit the best tile'], 1.16, TOP + 0.53, 0.5, 0.05);

  /* ---- the hot block: it glows, so it has a material of its own ---- */
  const blockGeo = new THREE.BoxGeometry(BLOCK.w, BLOCK.h, BLOCK.h);
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x6a2a14, roughness: 0.7, metalness: 0.1, emissive: 0xff5216, emissiveIntensity: 1.5 });
  const block = new THREE.Mesh(blockGeo, blockMat);
  block.name = 'hot-block';
  block.position.set(BLOCK.off, RY, RZ);
  object.add(block);

  /* ---- the tiles, the handle and the needle: one instanced mesh of boxes ---- */
  const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.3 });
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxMat, BOXES);
  boxes.name = 'shield-parts';
  boxes.castShadow = false;
  boxes.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);
  const Z = new THREE.Vector3(0, 0, 1);
  const c = new THREE.Color();
  const box = (index: number, x: number, y: number, z: number, w: number, h: number, d: number, axis = Z, turn = 0) => {
    m.compose(p.set(x, y, z), q.setFromAxisAngle(axis, turn), s.set(w, h, d));
    boxes.setMatrixAt(index, m);
    boxes.instanceMatrix.needsUpdate = true;
  };
  [...IDS.map((id) => TILE_COLOURS[id]), DARK, 0x15191f, 0xd8402c].forEach((hex, i) => boxes.setColorAt(i, c.setHex(hex)));
  if (boxes.instanceColor) boxes.instanceColor.needsUpdate = true;
  object.add(boxes);

  /* ---- unseen shapes to take hold of ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grabGeo = new THREE.BoxGeometry(1, 1, 1);
  const grab = (w: number, h: number, d: number) => {
    const g = new THREE.Mesh(grabGeo, unseen);
    g.scale.set(w, h, d);
    object.add(g);
    return g;
  };
  const tiles = Object.fromEntries(IDS.map((id) => [id, grab(SIDE + 0.02, SIDE + 0.02, THICK + 0.04)])) as unknown as Record<TileId, THREE.Object3D>;
  const handle = grab(0.3, 0.18, 0.18);

  const setTile = (id: TileId, x: number, y: number, z: number, turned: number) => {
    const turn = (Math.max(0, Math.min(1, turned)) * Math.PI) / 2;
    box(IDS.indexOf(id), x, y, z, SIDE, SIDE, THICK, Y, turn);
    tiles[id].position.set(x, y, z);
    tiles[id].rotation.y = turn;
  };
  const setBlock = (push: number) => {
    const x = BLOCK.off + (BLOCK.on - BLOCK.off) * Math.max(0, Math.min(1, push));
    block.position.x = x;
    box(4, x - BLOCK.w / 2 - 0.09, RY, RZ, 0.18, 0.03, 0.03);
    box(5, x - BLOCK.w / 2 - 0.2, RY, RZ, 0.06, 0.12, 0.12);
    handle.position.set(x - BLOCK.w / 2 - 0.13, RY, RZ);
  };
  const setNeedle = (temperature: number) => {
    // seen from the front, 0 °C is at the lower left and the needle swings clockwise over the top
    const a = Math.PI * 1.25 - Math.PI * 1.5 * Math.max(0, Math.min(1, temperature / 600));
    box(6, DIAL.x + Math.cos(a) * 0.07, DIAL.y + Math.sin(a) * 0.07, BOARD_Z + 0.064, 0.16, 0.014, 0.008, Z, a);
  };
  for (const id of IDS) setTile(id, RACK_X[id], RACK_Y, 0, 0);
  setBlock(0);
  setNeedle(SHIELD.start);

  const rig: ShieldRig = {
    root: object,
    tiles,
    handle,
    rack: (id) => [RACK_X[id], RACK_Y, 0],
    slot: [SLOT_X, RY, RZ],
    seat: [SEAT_X, RY, RZ],
    travel: BLOCK.on - BLOCK.off,
    setTile,
    setBlock,
    setGlow(level) {
      blockMat.emissiveIntensity = 1.5 * level;
    },
    setNeedle,
    toLocal(v) {
      object.updateWorldMatrix(true, false);
      return object.worldToLocal(v);
    },
    toWorld(x, y, z, out) {
      object.updateWorldMatrix(true, false);
      return out.set(x, y, z).applyMatrix4(object.matrixWorld);
    },
    along(out) {
      object.updateWorldMatrix(true, false);
      return out.set(1, 0, 0).transformDirection(object.matrixWorld);
    },
    front(out) {
      object.updateWorldMatrix(true, false);
      return out.set(0, 0, 1).transformDirection(object.matrixWorld);
    },
    tags: { dial: [DIAL.x, DIAL.y + DIAL.r + 0.03, BOARD_Z + 0.06], slot: [SLOT_X, RY + 0.12, RZ], capsule: [1.17, RY + 0.42, RZ] },
    setHighlight(on) {
      boxMat.emissive.setHex(on ? 0x14100a : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0.35, 1.86, 4.0], target: [0, 1.45, 0], fov: 38 },
    dispose() {
      blockGeo.dispose();
      blockMat.dispose();
      boxes.geometry.dispose();
      boxMat.dispose();
      boxes.dispose();
      grabGeo.dispose();
      unseen.dispose();
    },
  };
}
