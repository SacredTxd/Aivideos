// Three gravity bays in a row: Earth, the Moon and Mars. Each has a large newton meter on its wall and a
// beam balance on a plinth, and a shelf for the 5 kg mass the visitor carries from bay to bay. A results
// board in each bay fills in as readings are taken. Built around its own origin, the visitor on the +z side.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, merge, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { WEIGH } from '../../../stations/data/rocket/rocket-weigh-yourself';
import { BEAM, type Place } from '../../../stations/sims/rocket/rocket-weigh-yourself.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { BAY_PAD, BAYS } from '../../rocket/layout';
import { fitText } from '../../../core/lettering';

export interface WeighRig {
  /** the exhibit itself: positions below are in its space */
  root: THREE.Object3D;
  /** the 5 kg mass; its position is the centre of its base */
  mass: THREE.Object3D;
  /** the upright plane the mass is carried in, as its distance in front of the exhibit's origin */
  carryZ: number;
  /** how far the mass may be carried: left, right, bottom and top */
  reach: readonly [number, number, number, number];
  /** Where the base of the mass sits in a bay: on the shelf, hanging from the newton meter or on the pan. */
  slot(bay: number, at: Place, stretch: number, tilt: number, out: THREE.Vector3): THREE.Vector3;
  /** Move a bay's newton meter (spring stretched by `stretch` metres) and beam (tilted by `tilt` radians). */
  pose(bay: number, stretch: number, tilt: number): void;
  /** Fill in the results boards: the readings taken so far, null where none. */
  drawBoard(weights: readonly (number | null)[], masses: readonly (number | null)[]): void;
  setHighlight(on: boolean): void;
}

/** the mass: a brass cylinder with a ring on top */
export const MASS = { radius: 0.13, height: 0.26, ring: 0.09 } as const;

const WALL_Z = -0.45;
const HEIGHT = 3.5;
/** the newton meter, from the centre of its bay */
const METER = { x: -0.86, z: -0.3, zero: 2.7, top: 2.92, hook: 0.5 };
/** the beam balance: where its pivot is, and how far the pans hang below the ends of the beam */
const BALANCE = { x: 0.62, y: 1.8, z: 0, drop: 0.5, pan: 0.38 };
const SHELF = { x: -0.26, y: 0.95, z: 0.55 };
const COLOURS: Record<string, { wall: number; css: string }> = {
  earth: { wall: 0x2e6da4, css: '#2e6da4' },
  moon: { wall: 0x7d848f, css: '#6b727d' },
  mars: { wall: 0xb4532e, css: '#b4532e' },
};
const STONE = 0xcfcbc2;
const DARK = 0x232a35;
const BRASS = 0xc9a24a;
const STEEL = 0xaeb4bc;
const RED = 0xd8402c;
/** boxes that move, for each bay: pointer, rod, hook, ten turns of spring, beam, needle, two pans with their hangers, three standard masses */
const PER_BAY = 26;
const TURNS = 10;

export function build(kit: ExhibitKit): Exhibit<WeighRig> {
  const object = new THREE.Group();
  const half = (BAYS.length * 2.8) / 2;

  /* ---- what never moves ---- */
  kit.stone.box(half * 2 + 0.3, 0.1, 1.5, 0, 0.05, 0.15, 0xb9b4a8);
  for (let k = 0; k <= BAYS.length; k++) kit.stone.box(0.14, HEIGHT, 0.4, -half + k * 2.8, HEIGHT / 2, WALL_Z + 0.13, STONE);
  kit.stone.box(half * 2 + 0.14, 0.16, 0.5, 0, HEIGHT + 0.08, WALL_Z + 0.13, STONE);
  kit.colliders.push(boxCollider(0, HEIGHT / 2, -0.05, half * 2 + 0.2, HEIGHT, 0.95));
  BAYS.forEach((bay) => {
    const bx = bay.x;
    const colour = COLOURS[bay.id];
    kit.paint.box(2.66, HEIGHT, 0.14, bx, HEIGHT / 2, WALL_Z, colour.wall);
    kit.plates.add(2.3, 0.34, [bx, HEIGHT - 0.24, WALL_Z + 0.075], (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.font = `800 ${h * 0.74}px ${FONT}`;
      c.fillText(bay.name, 0, h / 2);
      c.textAlign = 'right';
      c.font = `700 ${h * 0.5}px ${BODY}`;
      c.fillText(`g = ${bay.g} N/kg`, w, h / 2);
    }, { px: 220 });

    /* the newton meter: a board on the wall with its scale; the spring, pointer and hook move in front of it */
    const mx = bx + METER.x;
    kit.paint.box(0.66, 1.46, 0.06, mx, 2.27, METER.z, DARK);
    kit.steel.box(0.2, 0.08, 0.14, mx, METER.top + 0.03, METER.z + 0.05, STEEL);
    kit.plates.add(0.58, 1.36, [mx, 2.27, METER.z + 0.032], (c, w, h) => {
      const u = w / 0.58;
      c.fillStyle = '#f6f3ea';
      c.fillRect(0, 0, w, h);
      const y = (newtons: number) => (2.27 + 0.68 - (METER.zero - (newtons * WEIGH.meter.travel) / WEIGH.meter.fullScale)) * u;
      c.strokeStyle = '#14213a';
      c.fillStyle = '#14213a';
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      for (let n = 0; n <= WEIGH.meter.fullScale; n += 2) {
        const long = n % 10 === 0;
        c.lineWidth = (long ? 0.012 : 0.006) * u;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(w / 2 + side * 0.1 * u, y(n));
          c.lineTo(w / 2 + side * (long ? 0.17 : 0.14) * u, y(n));
          c.stroke();
        }
        if (long) {
          c.font = `800 ${0.072 * u}px ${BODY}`;
          c.fillText(String(n), w / 2 + 0.18 * u, y(n));
        }
      }
      c.font = `800 ${0.07 * u}px ${FONT}`;
      c.textAlign = 'center';
      c.fillText('newtons', w / 2, h - 0.07 * u);
    }, { px: 300 });

    /* the shelf where the mass waits */
    kit.stone.cyl(0.2, 0.24, SHELF.y, bx + SHELF.x, 0, SHELF.z, 0x9b978f, 14);
    kit.colliders.push(cylinderCollider(bx + SHELF.x, SHELF.z, 0.26, SHELF.y, 0));

    /* the beam balance: plinth, pillar and the little scale its needle swings over */
    const px = bx + BALANCE.x;
    kit.stone.box(1.42, 0.9, 0.62, px, 0.45, BALANCE.z, STONE);
    kit.paint.box(1.42, 0.08, 0.63, px, 0.8, BALANCE.z, colour.wall);
    kit.steel.box(0.5, 0.06, 0.3, px, 0.93, BALANCE.z - 0.06, STEEL);
    kit.steel.cyl(0.032, 0.04, BALANCE.y - 0.9 + 0.05, px, 0.9, BALANCE.z - 0.07, STEEL, 10);
    kit.steel.add(place(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 12), px, BALANCE.y, BALANCE.z - 0.03, Math.PI / 2), DARK);
    kit.plates.add(0.34, 0.16, [px, BALANCE.y - 0.47, BALANCE.z - 0.03], (c, w, h) => {
      c.fillStyle = '#f6f3ea';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#14213a';
      for (let k = -4; k <= 4; k++) {
        c.lineWidth = k === 0 ? h * 0.07 : h * 0.03;
        c.beginPath();
        c.moveTo(w / 2 + (k * w) / 10, h * (k === 0 ? 0.12 : 0.4));
        c.lineTo(w / 2 + (k * w) / 10, h * 0.88);
        c.stroke();
      }
    }, { px: 300 });
    kit.plates.add(1.2, 0.3, [px, 0.42, BALANCE.z + 0.315], (c, w, h) => {
      c.fillStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.4}px ${FONT}`;
      c.fillText('Beam balance', w / 2, h * 0.28);
      c.font = `600 ${h * 0.27}px ${BODY}`;
      c.fillText(`Standard masses: ${WEIGH.standard} kg`, w / 2, h * 0.74);
    }, { px: 240 });

    /* the pad on the floor in front, where the visitor feels this bay's gravity */
    kit.paint.add(place(new THREE.CylinderGeometry(BAY_PAD.radius, BAY_PAD.radius, 0.03, 40), bx, 0.016, BAY_PAD.z), colour.wall);
    kit.plates.add(1.5, 0.62, [bx, 0.034, BAY_PAD.z], (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.36}px ${FONT}`;
      c.fillText(`${bay.name} gravity`, w / 2, h * 0.3);
      c.font = `600 ${h * 0.26}px ${BODY}`;
      fitText(c, 'Stand here and jump', w / 2, h * 0.74, w * 0.92);
    }, { rx: -Math.PI / 2, px: 200 });
  });

  /* ---- the moving parts of all three bays: one instanced mesh of boxes ---- */
  const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.35 });
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxMat, PER_BAY * BAYS.length);
  boxes.name = 'weigh-instruments';
  boxes.castShadow = false;
  boxes.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const Z = new THREE.Vector3(0, 0, 1);
  const c = new THREE.Color();
  const box = (index: number, x: number, y: number, z: number, w: number, h: number, d: number, turn = 0) => {
    m.compose(p.set(x, y, z), q.setFromAxisAngle(Z, turn), s.set(w, h, d));
    boxes.setMatrixAt(index, m);
  };
  /** a thin bar between two points in an upright plane */
  const bar = (index: number, x1: number, y1: number, x2: number, y2: number, z: number, thick: number) => {
    box(index, (x1 + x2) / 2, (y1 + y2) / 2, z, Math.hypot(x2 - x1, y2 - y1), thick, thick, Math.atan2(y2 - y1, x2 - x1));
  };
  const colours = [RED, STEEL, STEEL, ...Array<number>(TURNS).fill(0x6c7480), DARK, RED, STEEL, STEEL, STEEL, STEEL, STEEL, STEEL, STEEL, STEEL, BRASS, BRASS, BRASS];
  for (let i = 0; i < BAYS.length; i++) for (let k = 0; k < PER_BAY; k++) boxes.setColorAt(i * PER_BAY + k, c.setHex(colours[k]));

  const pose = (bay: number, stretch: number, tilt: number) => {
    const bx = BAYS[bay].x;
    let n = bay * PER_BAY;
    /* newton meter */
    const mx = bx + METER.x;
    const z = METER.z + 0.07;
    const y = METER.zero - stretch;
    box(n++, mx, y, z + 0.01, 0.56, 0.035, 0.03);
    box(n++, mx, y - METER.hook / 2, z, 0.03, METER.hook, 0.03);
    box(n++, mx, y - METER.hook, z, 0.13, 0.03, 0.04);
    for (let k = 0; k < TURNS; k++) {
      const y1 = METER.top + ((y - METER.top) * k) / TURNS;
      const y2 = METER.top + ((y - METER.top) * (k + 1)) / TURNS;
      const x1 = k === 0 ? 0 : k % 2 ? 0.06 : -0.06;
      const x2 = k === TURNS - 1 ? 0 : k % 2 ? -0.06 : 0.06;
      bar(n++, mx + x1, y1, mx + x2, y2, z, 0.022);
    }
    /* beam balance: positive tilt puts the left pan, for the mass being measured, down */
    const px = bx + BALANCE.x;
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    box(n++, px, BALANCE.y, BALANCE.z, BEAM.arm * 2 + 0.08, 0.05, 0.05, tilt);
    box(n++, px + sin * 0.22, BALANCE.y - cos * 0.22, BALANCE.z + 0.03, 0.02, 0.44, 0.02, tilt);
    for (const side of [-1, 1]) {
      const ex = px + side * BEAM.arm * cos;
      const ey = BALANCE.y + side * BEAM.arm * sin;
      const w = BALANCE.pan;
      box(n++, ex, ey - BALANCE.drop, BALANCE.z, w, 0.03, w);
      box(n++, ex, ey - 0.03, BALANCE.z, w, 0.025, 0.03);
      box(n++, ex - w / 2 + 0.012, ey - BALANCE.drop / 2 - 0.015, BALANCE.z, 0.022, BALANCE.drop - 0.03, 0.03);
      box(n++, ex + w / 2 - 0.012, ey - BALANCE.drop / 2 - 0.015, BALANCE.z, 0.022, BALANCE.drop - 0.03, 0.03);
      if (side === 1) {
        // the standard masses: 2 kg, 2 kg and 1 kg
        const top = ey - BALANCE.drop + 0.015;
        box(n++, ex - 0.09, top + 0.08, BALANCE.z, 0.13, 0.16, 0.13);
        box(n++, ex + 0.07, top + 0.08, BALANCE.z, 0.13, 0.16, 0.13);
        box(n++, ex - 0.01, top + 0.215, BALANCE.z, 0.11, 0.11, 0.11);
      }
    }
    boxes.instanceMatrix.needsUpdate = true;
  };
  BAYS.forEach((_, i) => pose(i, 0, -BEAM.stop));
  if (boxes.instanceColor) boxes.instanceColor.needsUpdate = true;
  object.add(boxes);

  /* ---- the mass ---- */
  const massMat = new THREE.MeshStandardMaterial({ color: BRASS, roughness: 0.32, metalness: 0.75, emissive: 0x000000 });
  const lathe = new THREE.LatheGeometry(
    [
      [0, 0],
      [MASS.radius, 0],
      [MASS.radius, MASS.height - 0.03],
      [MASS.radius - 0.03, MASS.height],
      [0.03, MASS.height],
      [0.03, MASS.height + 0.03],
      [0, MASS.height + 0.03],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    28,
  );
  // the ring it hangs by is part of the same mesh
  const massGeo = merge([lathe, place(new THREE.TorusGeometry(MASS.ring / 2, 0.014, 8, 18), 0, MASS.height + 0.03 + MASS.ring / 2 - 0.01, 0)]);
  lathe.dispose();
  const mass = new THREE.Mesh(massGeo, massMat);
  mass.castShadow = false;
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 128;
  labelCanvas.height = 64;
  {
    const g = labelCanvas.getContext('2d')!;
    g.fillStyle = '#3a2c08';
    g.font = `800 44px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(`${WEIGH.mass} kg`, 64, 34);
  }
  const labelMap = new THREE.CanvasTexture(labelCanvas);
  labelMap.colorSpace = THREE.SRGBColorSpace;
  const labelMat = new THREE.MeshBasicMaterial({ map: labelMap, transparent: true });
  const labelGeo = new THREE.PlaneGeometry(0.2, 0.1);
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.position.set(0, MASS.height * 0.5, MASS.radius + 0.004);
  mass.add(label);
  object.add(mass);

  const slot: WeighRig['slot'] = (bay, at, stretch, tilt, out) => {
    const bx = BAYS[bay].x;
    if (at === 'shelf') return out.set(bx + SHELF.x, SHELF.y, SHELF.z);
    if (at === 'hook') return out.set(bx + METER.x, METER.zero - stretch - METER.hook - MASS.ring - MASS.height - 0.02, METER.z + 0.07 + MASS.radius + 0.02);
    return out.set(bx + BALANCE.x - BEAM.arm * Math.cos(tilt), BALANCE.y - BEAM.arm * Math.sin(tilt) - BALANCE.drop + 0.015, BALANCE.z);
  };
  slot(0, 'shelf', 0, 0, mass.position);

  /* ---- the results boards: one picture shared by three panels ---- */
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 1536;
  boardCanvas.height = 256;
  const bg = boardCanvas.getContext('2d')!;
  const boardMap = new THREE.CanvasTexture(boardCanvas);
  boardMap.colorSpace = THREE.SRGBColorSpace;
  boardMap.anisotropy = 4;
  const boardMat = new THREE.MeshBasicMaterial({ map: boardMap, toneMapped: false });
  const BOARD = { w: 1.5, h: 0.75, x: 0.56, y: 2.52 };
  const boardGeo = new THREE.BufferGeometry();
  {
    const pos: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    BAYS.forEach((bay, i) => {
      const x0 = bay.x + BOARD.x - BOARD.w / 2;
      const x1 = x0 + BOARD.w;
      const y0 = BOARD.y - BOARD.h / 2;
      const y1 = y0 + BOARD.h;
      const z = WALL_Z + 0.08;
      pos.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z);
      uv.push(i / 3, 0, (i + 1) / 3, 0, (i + 1) / 3, 1, i / 3, 1);
      index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    boardGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    boardGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    boardGeo.setIndex(index);
    boardGeo.computeVertexNormals();
  }
  const board = new THREE.Mesh(boardGeo, boardMat);
  object.add(board);
  const drawBoard: WeighRig['drawBoard'] = (weights, masses) => {
    const w = boardCanvas.width / 3;
    const h = boardCanvas.height;
    BAYS.forEach((bay, i) => {
      const x = i * w;
      bg.fillStyle = '#fbf8ef';
      bg.fillRect(x, 0, w, h);
      bg.fillStyle = COLOURS[bay.id].css;
      bg.fillRect(x, 0, w, h * 0.26);
      bg.fillStyle = '#ffffff';
      bg.textBaseline = 'middle';
      bg.textAlign = 'left';
      bg.font = `800 ${h * 0.17}px ${FONT}`;
      bg.fillText(`${bay.name}: g = ${bay.g} N/kg`, x + 18, h * 0.14);
      const row = (label: string, value: string | null, y: number) => {
        bg.fillStyle = '#14213a';
        bg.textAlign = 'left';
        bg.font = `600 ${h * 0.15}px ${BODY}`;
        bg.fillText(label, x + 18, y);
        bg.textAlign = 'right';
        bg.font = `800 ${h * 0.2}px ${BODY}`;
        bg.fillStyle = value ? '#0b6f8c' : '#9aa1ad';
        bg.fillText(value ?? '?', x + w - 18, y);
      };
      const weight = weights[i];
      const massRead = masses[i];
      row('Newton meter', weight === null ? null : `${weight.toFixed(1)} N`, h * 0.48);
      row('Beam balance', massRead === null ? null : `${massRead.toFixed(1)} kg`, h * 0.8);
      bg.strokeStyle = '#14213a';
      bg.lineWidth = 4;
      bg.strokeRect(x + 2, 2, w - 4, h - 4);
    });
    boardMap.needsUpdate = true;
  };
  drawBoard([null, null, null], [null, null, null]);

  const rig: WeighRig = {
    root: object,
    mass,
    carryZ: 0.12,
    reach: [-half + 0.3, half - 0.3, 0.92, 2.5],
    slot,
    pose,
    drawBoard,
    setHighlight(on) {
      massMat.emissive.setHex(on ? 0x3a2a06 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0, 2.3, 9.1], target: [0, 1.84, 0], fov: 30 },
    dispose() {
      boxes.geometry.dispose();
      boxMat.dispose();
      boxes.dispose();
      massGeo.dispose();
      massMat.dispose();
      labelMap.dispose();
      labelMat.dispose();
      labelGeo.dispose();
      boardGeo.dispose();
      boardMap.dispose();
      boardMat.dispose();
    },
  };
}
