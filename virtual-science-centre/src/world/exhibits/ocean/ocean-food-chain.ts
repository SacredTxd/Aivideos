// Deep sea food chain: a wall board in the submarine's cabin. Eight picture tiles stand on a ledge under the
// board. Five of them make the chain that runs from the sunlit surface down to the dark sea floor; three make
// the chain at a hot vent (enrichment). The student lifts each tile into a space on the board. When the first
// chain is right an energy pyramid builds beside it.
// Built around its own origin: the visitor stands on the +z side; the cabin wall is behind the exhibit.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { FOOD } from '../../../stations/data/ocean/ocean-food-chain';
import { CHAINS, NAMES, chainOf, pyramid, spaced, type ChainId, type Organism } from '../../../stations/sims/ocean/ocean-food-chain.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

/** What the board shows. */
export interface BoardView {
  /** how many bars of the energy pyramid have been built, from the producers up */
  bars: number;
}

export interface FoodChainRig {
  /** the exhibit itself: the tiles' places are measured from it */
  root: THREE.Object3D;
  /** the picture tiles: the parts to take hold of */
  tiles: Record<Organism, THREE.Mesh>;
  /** where each tile stands on the ledge, and the spaces of each chain, in the exhibit's own space */
  tray: Record<Organism, THREE.Vector3>;
  slots: Record<ChainId, THREE.Vector3[]>;
  /** how far in front of the wall a tile is carried, and the part of the board it can be carried over */
  carry: { z: number; minX: number; maxX: number; minY: number; maxY: number };
  /** a tile that cannot be handled yet is dimmed */
  setLit(o: Organism, on: boolean): void;
  /** the tiles of a chain that has been built get a green rim */
  setRight(chain: ChainId, on: boolean): void;
  draw(view: BoardView): void;
  setHighlight(on: boolean): void;
}

const NAVY = 0x16324f;
const DARK = 0x222a35;
/** the board's printed face: its edges in metres, and how far it stands out from the wall behind the exhibit */
// (the hatch's frame is 0.3 m beyond its left edge and the sonar's cabinet just beyond its right edge)
export const BOARD = { x0: -2.1, x1: 2.35, y0: 1.62, y1: 2.8, face: -0.81, tile: 0.36, pitch: 0.44 };
const PX = 500;
const ROW = 2.42;
const LEDGE = BOARD.y0;
const DEEP_X = BOARD.x0 + 0.22;
const VENT_X = 0.32;
/** the energy pyramid's panel */
const PANEL = { x0: 1.53, x1: 2.31, y0: 1.66, y1: 2.62 };
const CELL = 320;
const ORDER = Object.keys(FOOD.organisms) as Organism[];

type Ctx2 = CanvasRenderingContext2D;
const blob = (c: Ctx2, x: number, y: number, rx: number, ry: number, fill: string, turn = 0) => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  c.fill();
};
const stroke = (c: Ctx2, points: number[], colour: string, width: number) => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
};

/** The picture on each tile, drawn in a box 300 wide and 150 tall. */
const PICTURES: Record<Organism, { sky: string; draw(c: Ctx2): void }> = {
  phytoplankton: {
    sky: '#9fdcf0',
    draw(c) {
      for (const [x, y, r, t] of [[62, 52, 30, 0.4], [150, 92, 36, -0.3], [236, 50, 28, 0.9], [100, 118, 20, 0.2], [226, 116, 22, -0.6]]) {
        blob(c, x, y, r, r * 0.62, '#2e9e5b', t);
        blob(c, x, y, r * 0.55, r * 0.3, '#8fe0a0', t);
      }
    },
  },
  zooplankton: {
    sky: '#7cc4e6',
    draw(c) {
      stroke(c, [120, 62, 30, 20], '#b5451b', 5);
      stroke(c, [120, 88, 26, 132], '#b5451b', 5);
      blob(c, 150, 75, 58, 30, '#f2a25c');
      blob(c, 218, 75, 30, 14, '#f2a25c');
      stroke(c, [240, 75, 282, 60], '#b5451b', 5);
      stroke(c, [240, 75, 282, 92], '#b5451b', 5);
      blob(c, 112, 72, 9, 9, '#c4202a');
    },
  },
  snow: {
    sky: '#16324f',
    draw(c) {
      for (const [x, y, r] of [[40, 30, 9], [92, 84, 13], [150, 36, 7], [196, 104, 11], [250, 48, 12], [128, 124, 8], [270, 120, 7], [58, 122, 10], [214, 24, 6]]) {
        stroke(c, [x, y - r * 2.4, x, y - r], 'rgba(255,255,255,0.35)', 3);
        blob(c, x, y, r, r * 0.8, 'rgba(255,255,255,0.9)', 0.5);
      }
    },
  },
  amphipod: {
    sky: '#0e2238',
    draw(c) {
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * (1.08 + i * 0.118);
        const x = 150 + Math.cos(a) * 78;
        const y = 122 + Math.sin(a) * 70;
        stroke(c, [x, y, 150 + Math.cos(a) * 46, 128 + Math.sin(a) * 34], '#c97c68', 4);
        blob(c, x, y, 21 - i * 0.9, 19 - i * 0.9, '#f0a58f');
      }
      stroke(c, [74, 96, 36, 70], '#f0a58f', 4);
      blob(c, 80, 90, 5, 5, '#14213a');
    },
  },
  rattail: {
    sky: '#0a1a2c',
    draw(c) {
      c.fillStyle = '#8fa3b5';
      c.beginPath();
      c.moveTo(30, 78);
      c.quadraticCurveTo(60, 30, 112, 40);
      c.quadraticCurveTo(200, 62, 288, 80);
      c.quadraticCurveTo(200, 96, 118, 116);
      c.quadraticCurveTo(56, 124, 30, 78);
      c.fill();
      stroke(c, [112, 40, 150, 22, 200, 60], '#6b8194', 5);
      blob(c, 74, 66, 17, 17, '#ffffff');
      blob(c, 76, 66, 9, 9, '#14213a');
      stroke(c, [38, 92, 60, 98], '#14213a', 3);
    },
  },
  bacteria: {
    sky: '#2a1408',
    draw(c) {
      for (const [x, y, t, colour] of [[50, 40, 0.5, '#ffd76a'], [120, 96, -0.4, '#ff9f43'], [176, 38, 1.1, '#ffd76a'], [238, 100, 0.2, '#ffd76a'], [84, 120, 1.3, '#ff9f43'], [250, 40, -0.9, '#ff9f43'], [170, 118, 0.8, '#ffd76a']] as const) {
        blob(c, x, y, 27, 10, colour, t);
      }
    },
  },
  snail: {
    sky: '#22170f',
    draw(c) {
      blob(c, 150, 120, 96, 17, '#e8d5b0');
      stroke(c, [226, 112, 252, 70], '#e8d5b0', 7);
      stroke(c, [212, 112, 226, 66], '#e8d5b0', 7);
      blob(c, 136, 74, 60, 54, '#c9a36b');
      c.strokeStyle = '#8a6a3c';
      c.lineWidth = 6;
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = i * 0.36;
        const r = 4 + i * 1.2;
        c.lineTo(136 + Math.cos(a) * r, 74 + Math.sin(a) * r);
      }
      c.stroke();
    },
  },
  crab: {
    sky: '#1d1218',
    draw(c) {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) stroke(c, [150 + side * 44, 84 + i * 10, 150 + side * 96, 62 + i * 26, 150 + side * 112, 96 + i * 20], '#d9d2c2', 6);
        stroke(c, [150 + side * 40, 62, 150 + side * 78, 34], '#d9d2c2', 8);
        blob(c, 150 + side * 88, 28, 22, 15, '#f2efe6', side * 0.5);
      }
      blob(c, 150, 84, 58, 40, '#f2efe6');
      blob(c, 132, 58, 6, 6, '#14213a');
      blob(c, 168, 58, 6, 6, '#14213a');
    },
  },
};

export function build(kit: ExhibitKit): Exhibit<FoodChainRig> {
  const object = new THREE.Group();
  const midX = (BOARD.x0 + BOARD.x1) / 2;
  const wide = BOARD.x1 - BOARD.x0;

  /* ---- what never moves: the cabinet, whose top is the ledge, and the board's backing ---- */
  kit.paint.box(wide + 0.1, LEDGE, 0.3, midX, LEDGE / 2, -0.75, NAVY);
  kit.steel.box(wide + 0.14, 0.03, 0.34, midX, LEDGE - 0.015, -0.74, DARK);
  kit.paint.box(wide + 0.1, BOARD.y1 - LEDGE + 0.06, 0.07, midX, (BOARD.y1 + LEDGE) / 2 + 0.03, -0.855, DARK);
  kit.colliders.push(boxCollider(midX, 1.45, -0.75, wide + 0.16, 2.9, 0.34));
  kit.plates.add(2.2, 0.3, [midX, 1.2, -0.598], (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.42}px ${FONT}`;
    c.fillText('Deep sea food chains', w / 2, h * 0.32);
    c.font = `600 ${h * 0.22}px ${BODY}`;
    c.fillStyle = '#bcd9f5';
    c.fillText('Who gets energy from whom, with no plants down there?', w / 2, h * 0.76);
  });

  /* ---- where the tiles go ---- */
  const tileZ = -0.7;
  const slotZ = BOARD.face + 0.02;
  const slots: Record<ChainId, THREE.Vector3[]> = {
    deep: CHAINS.deep.map((_, i) => new THREE.Vector3(DEEP_X + i * BOARD.pitch, ROW, slotZ)),
    vent: CHAINS.vent.map((_, i) => new THREE.Vector3(VENT_X + i * BOARD.pitch, ROW, slotZ)),
  };
  // on the ledge each chain's tiles stand under its own row of spaces, in the order the data gives
  const tray = {} as Record<Organism, THREE.Vector3>;
  const seen: Record<ChainId, number> = { deep: 0, vent: 0 };
  for (const o of FOOD.tray) {
    const chain = chainOf(o);
    tray[o] = new THREE.Vector3((chain === 'deep' ? DEEP_X : VENT_X) + seen[chain]++ * BOARD.pitch, LEDGE + BOARD.tile / 2 + 0.006, tileZ);
  }

  /* ---- the tiles: one texture holds all eight pictures ---- */
  const atlasCanvas = document.createElement('canvas');
  atlasCanvas.width = CELL * 4;
  atlasCanvas.height = CELL * 2;
  const a = atlasCanvas.getContext('2d')!;
  const atlas = new THREE.CanvasTexture(atlasCanvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 8;
  const paintTile = (o: Organism, right: boolean) => {
    const i = ORDER.indexOf(o);
    const x = (i % 4) * CELL;
    const y = Math.floor(i / 4) * CELL;
    const vent = chainOf(o) === 'vent';
    a.save();
    a.translate(x, y);
    a.fillStyle = right ? '#1d8a4f' : vent ? '#b5451b' : '#0b6f8c';
    a.fillRect(0, 0, CELL, CELL);
    a.fillStyle = vent ? '#fff1e0' : '#f6f8fb';
    a.fillRect(10, 10, CELL - 20, CELL - 20);
    a.save();
    a.beginPath();
    a.rect(10, 10, 300, 150);
    a.clip();
    a.translate(10, 10);
    a.fillStyle = PICTURES[o].sky;
    a.fillRect(0, 0, 300, 150);
    PICTURES[o].draw(a);
    a.restore();
    a.fillStyle = '#14213a';
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    a.font = `800 42px ${FONT}`;
    fitText(a, FOOD.organisms[o].name, CELL / 2, 196, CELL - 40);
    a.fillStyle = '#33415c';
    a.font = `700 27px ${BODY}`;
    FOOD.organisms[o].does.forEach((line, k) => a.fillText(line, CELL / 2, 244 + k * 32));
    a.restore();
  };
  for (const o of ORDER) paintTile(o, false);
  const tileMat = new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true, toneMapped: false });
  const tiles = {} as Record<Organism, THREE.Mesh>;
  const DIM = 0.4;
  ORDER.forEach((o, i) => {
    const geo = new THREE.BoxGeometry(BOARD.tile, BOARD.tile, 0.025);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    const u0 = (i % 4) / 4;
    const v0 = 1 - (Math.floor(i / 4) + 1) / 2;
    for (let k = 0; k < uv.count; k++) {
      // the front face carries the picture; the edges and the back take the colour of the rim
      const front = k >= 16 && k < 20;
      uv.setXY(k, u0 + (front ? uv.getX(k) : 0.015) / 4, v0 + (front ? uv.getY(k) : 0.985) / 2);
    }
    // the vent chain's tiles wait, dimmed, until the first chain is built
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(chainOf(o) === 'vent' ? DIM : 1), 3));
    const tile = new THREE.Mesh(geo, tileMat);
    tile.position.copy(tray[o]);
    tiles[o] = tile;
    object.add(tile);
  });

  /* ---- the board's face: the spaces, the arrows and the energy pyramid ---- */
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(wide * PX);
  canvas.height = Math.round((BOARD.y1 - BOARD.y0) * PX);
  const g = canvas.getContext('2d')!;
  const faceMap = new THREE.CanvasTexture(canvas);
  faceMap.colorSpace = THREE.SRGBColorSpace;
  faceMap.anisotropy = 8;
  const faceMat = new THREE.MeshBasicMaterial({ map: faceMap, toneMapped: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(wide, BOARD.y1 - BOARD.y0), faceMat);
  face.position.set(midX, (BOARD.y0 + BOARD.y1) / 2, BOARD.face);
  object.add(face);
  const X = (x: number) => (x - BOARD.x0) * PX;
  const Y = (y: number) => (BOARD.y1 - y) * PX;
  const half = (BOARD.tile / 2) * PX;
  const band = (x0: number, x1: number, from: string, to: string) => {
    const fill = g.createLinearGradient(X(x0), 0, X(x1), 0);
    fill.addColorStop(0, from);
    fill.addColorStop(1, to);
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(X(x0), Y(ROW + 0.25), X(x1) - X(x0), 0.53 * PX, 18);
    g.fill();
  };
  const row = (chain: ChainId) => {
    slots[chain].forEach((s, i) => {
      g.setLineDash([14, 10]);
      g.strokeStyle = 'rgba(255,255,255,0.75)';
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(X(s.x) - half, Y(s.y) - half, half * 2, half * 2, 10);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.textAlign = 'center';
      g.font = `800 92px ${FONT}`;
      g.fillText(`${i + 1}`, X(s.x), Y(s.y) + 4);
      if (i === 0) return;
      // the arrow from the space before: from the one eaten to the one that eats it
      const x0 = X(slots[chain][i - 1].x) + half + 7;
      const x1 = X(s.x) - half - 7;
      g.strokeStyle = '#ffffff';
      g.fillStyle = '#ffffff';
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(x0, Y(s.y));
      g.lineTo(x1 - 12, Y(s.y));
      g.stroke();
      g.beginPath();
      g.moveTo(x1, Y(s.y));
      g.lineTo(x1 - 16, Y(s.y) - 14);
      g.lineTo(x1 - 16, Y(s.y) + 14);
      g.fill();
    });
  };
  const BARS = ['#2e9e5b', '#3aa6dc', '#e8862a', '#c44d58'];
  const WIDTHS = [340, 250, 165, 90];
  const levels = pyramid('deep');
  const draw = (v: BoardView) => {
    g.fillStyle = '#12283f';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = '#bcd9f5';
    g.font = `800 31px ${FONT}`;
    g.fillText('Each arrow shows the way the energy goes: from the one that is eaten, or its remains, to the one that feeds on it.', 26, 34, canvas.width - 52);
    // the two rows: from the sunlit surface (left) down to the dark sea floor, and the hot vent
    band(BOARD.x0 + 0.03, DEEP_X + 4 * BOARD.pitch + 0.2, '#3a9ad4', '#07111f');
    band(VENT_X - 0.2, VENT_X + 2 * BOARD.pitch + 0.2, '#07111f', '#6a2a12');
    row('deep');
    row('vent');
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = `800 29px ${FONT}`;
    const under = Y(ROW - BOARD.tile / 2 - 0.036);
    g.fillText('sunlit surface water', X(DEEP_X + 0.5 * BOARD.pitch), under);
    g.fillText('sinks', X(DEEP_X + 2 * BOARD.pitch), under);
    g.fillText('dark sea floor', X(DEEP_X + 3.5 * BOARD.pitch), under);
    g.fillText('at a hot vent (enrichment)', X(VENT_X + BOARD.pitch), under);
    // the ledge's backdrop
    g.fillStyle = '#0e2034';
    g.fillRect(0, Y(LEDGE + BOARD.tile + 0.05), X(PANEL.x0 - 0.06), canvas.height);
    /* the energy pyramid */
    const px0 = X(PANEL.x0);
    const pw = X(PANEL.x1) - px0;
    g.fillStyle = '#0b1a2b';
    g.beginPath();
    g.roundRect(px0, Y(PANEL.y1), pw, Y(PANEL.y0) - Y(PANEL.y1), 16);
    g.fill();
    const mid = px0 + pw / 2;
    g.fillStyle = '#9fc3dc';
    g.font = `800 30px ${FONT}`;
    g.fillText('ENERGY PYRAMID', mid, Y(PANEL.y1) + 30);
    const base = Y(PANEL.y1) + 356;
    levels.forEach((level, k) => {
      const top = base - (k + 1) * 64 - k * 8;
      const w = WIDTHS[k];
      if (k < v.bars) {
        g.fillStyle = BARS[k];
        g.fillRect(mid - w / 2, top, w, 64);
        // each bar is named: marine snow is dead material, not a level, so the four bars are not the first four tiles
        g.fillStyle = '#ffffff';
        g.font = `700 21px ${BODY}`;
        g.fillText(NAMES[level.organism], mid, top + 17);
        g.font = `800 31px ${FONT}`;
        g.fillText(spaced(level.energy), mid, top + 44);
      } else {
        g.setLineDash([10, 8]);
        g.strokeStyle = '#41586f';
        g.lineWidth = 3;
        g.strokeRect(mid - w / 2, top, w, 64);
        g.setLineDash([]);
      }
    });
    g.fillStyle = '#d5e4f0';
    g.font = `700 25px ${BODY}`;
    g.fillText('units of energy at each level', mid, base + 30);
    g.fillStyle = '#9fc3dc';
    g.fillText('A tenth passed on at each', mid, base + 64);
    g.fillText('step is an illustration.', mid, base + 94);
    faceMap.needsUpdate = true;
  };
  draw({ bars: 0 });

  const right: Record<ChainId, boolean> = { deep: false, vent: false };
  const rig: FoodChainRig = {
    root: object,
    tiles,
    tray,
    slots,
    carry: { z: -0.62, minX: BOARD.x0 + 0.2, maxX: BOARD.x1 - 0.2, minY: LEDGE + 0.2, maxY: BOARD.y1 - 0.15 },
    setLit(o, on) {
      const colour = tiles[o].geometry.attributes.color as THREE.BufferAttribute;
      (colour.array as Float32Array).fill(on ? 1 : DIM);
      colour.needsUpdate = true;
    },
    setRight(chain, on) {
      if (right[chain] === on) return;
      right[chain] = on;
      for (const o of CHAINS[chain]) paintTile(o, on);
      atlas.needsUpdate = true;
    },
    draw,
    setHighlight() {
      // the tiles are plain to see; nothing needs a glow
    },
  };

  return {
    object,
    rig,
    // level with the board, so its edges stay upright
    shot: { position: [midX, 2.36, 1.5], target: [midX, 2.36, BOARD.face], fov: 60 },
    dispose() {
      for (const o of ORDER) tiles[o].geometry.dispose();
      tileMat.dispose();
      atlas.dispose();
      face.geometry.dispose();
      faceMat.dispose();
      faceMap.dispose();
    },
  };
}
