// The court of the Chemistry works: open to the sky, with a giant Periodic Table as its floor. Every element
// is a tile 1.2 m square that shows its symbol and proton number; the tiles of a group share a colour. Group 1
// is the westernmost column, beside the alkali metals station.
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import type { Batches } from '../hall';
import { CELLS, tileColour } from './elements';
import { AREA, LAB, TABLE } from './layout';
import { fitText, paintBlock } from '../../core/lettering';

const PAVING = 0xe7e3da;
const PLANTER = 0xb9b4aa;
const LEAF = [0x3f7d46, 0x4a8a4c, 0x357040];
const INK = '#1c2233';

export interface Court {
  colliders: THREE.BufferGeometry[];
  /** the floor table: one flat mesh with its own picture */
  floor: THREE.Mesh;
  dispose(): void;
}

/** The size of the floor table's picture on the ground, margins and title strip included. */
export const FLOOR = (() => {
  const minX = TABLE.minX - TABLE.margin;
  const maxX = TABLE.minX + 18 * TABLE.tile + TABLE.margin;
  const minZ = TABLE.minZ - TABLE.margin;
  const maxZ = TABLE.minZ + 9 * TABLE.tile + TABLE.gap + TABLE.margin + 0.9;
  return { minX, maxX, minZ, maxZ };
})();

function rounded(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** Paint the floor table. `ppm` is pixels to the metre. North is at the top, so it reads the right way up from the way in. */
function paintTable(ppm: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((FLOOR.maxX - FLOOR.minX) * ppm);
  canvas.height = Math.round((FLOOR.maxZ - FLOOR.minZ) * ppm);
  const c = canvas.getContext('2d')!;
  const S = TABLE.tile * ppm;
  const M = TABLE.margin * ppm;
  c.fillStyle = '#ece9e2';
  c.fillRect(0, 0, canvas.width, canvas.height);
  const at = (row: number, column: number): [number, number] => [M + (column - 1) * S, M + (row - 1) * S + (row > 7 ? TABLE.gap * ppm : 0)];
  const tile = (row: number, column: number, fill: string, edge: string | null) => {
    const [x, y] = at(row, column);
    const inset = 0.045 * ppm;
    rounded(c, x + inset, y + inset, S - inset * 2, S - inset * 2, 0.08 * ppm);
    c.fillStyle = fill;
    c.fill();
    if (edge) {
      c.lineWidth = 0.05 * ppm;
      c.strokeStyle = edge;
      c.stroke();
    }
    return [x, y] as const;
  };
  c.textBaseline = 'middle';
  for (const e of CELLS) {
    // the alkali metals, Group 1 without hydrogen, are picked out with a darker edge
    const [x, y] = tile(e.row, e.column, tileColour(e), e.group === 1 && e.z > 1 ? '#b5471c' : null);
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.font = `800 ${Math.round(S * 0.42)}px ${FONT}`;
    fitText(c, e.symbol, x + S / 2, y + S * 0.58, S * 0.8);
    c.textAlign = 'left';
    c.font = `700 ${Math.round(S * 0.19)}px ${BODY}`;
    c.fillText(String(e.z), x + S * 0.12, y + S * 0.2);
  }
  // where the lanthanoids and actinoids belong
  for (const [row, text] of [
    [6, '57–71'],
    [7, '89–103'],
  ] as const) {
    const [x, y] = tile(row, 3, '#dfe2d6', null);
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.font = `700 ${Math.round(S * 0.2)}px ${BODY}`;
    fitText(c, text, x + S / 2, y + S / 2, S * 0.84);
  }
  // group numbers along the north edge, period numbers down the west edge
  c.fillStyle = HALL_COLOURS.chem.dark;
  c.textAlign = 'center';
  c.font = `800 ${Math.round(M * 0.52)}px ${FONT}`;
  for (let g = 1; g <= 18; g++) c.fillText(String(g), M + (g - 0.5) * S, M * 0.55);
  for (let p = 1; p <= 7; p++) c.fillText(String(p), M * 0.5, M + (p - 0.5) * S);
  c.font = `700 ${Math.round(M * 0.3)}px ${BODY}`;
  c.textAlign = 'left';
  fitText(c, 'lanthanoids', M + 0.1 * S, at(8, 1)[1] + S * 0.5, S * 1.8);
  fitText(c, 'actinoids', M + 0.1 * S, at(9, 1)[1] + S * 0.5, S * 1.8);
  // the title, along the south edge
  const y0 = canvas.height - 0.9 * ppm;
  c.fillStyle = HALL_COLOURS.chem.main;
  c.fillRect(0, y0, canvas.width, 0.9 * ppm);
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.font = `800 ${Math.round(0.5 * ppm)}px ${FONT}`;
  c.fillText('THE PERIODIC TABLE', canvas.width * 0.24, y0 + 0.48 * ppm);
  c.font = `700 ${Math.round(0.3 * ppm)}px ${BODY}`;
  paintBlock(c, 'Groups run from north to south, periods from west to east. Each tile shows the symbol and the proton number.', canvas.width * 0.69, y0 + 0.46 * ppm, canvas.width * 0.58, 0.8 * ppm);
  return canvas;
}

export function buildCourt(b: Batches, quality: 'low' | 'medium' | 'high'): Court {
  const colliders: THREE.BufferGeometry[] = [];
  const A = AREA;
  const front = LAB.maxZ + LAB.wall;
  const flat = (w: number, d: number, x: number, z: number, y = 0.012) => place(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), x, y, z);

  /* ---- paving, from the way in to the laboratory's front wall ---- */
  b.slabs.add(flat(A.maxX - A.minX, A.maxZ - front, (A.minX + A.maxX) / 2, (A.maxZ + front) / 2), PAVING);

  /* ---- the floor table ---- */
  const map = new THREE.CanvasTexture(paintTable(quality === 'low' ? 64 : 120));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const floor = new THREE.Mesh(flat(FLOOR.maxX - FLOOR.minX, FLOOR.maxZ - FLOOR.minZ, (FLOOR.minX + FLOOR.maxX) / 2, (FLOOR.minZ + FLOOR.maxZ) / 2, 0.02), material);
  floor.name = 'chem-floor-table';
  floor.receiveShadow = true;
  // a dark kerb round it
  const w = FLOOR.maxX - FLOOR.minX;
  const d = FLOOR.maxZ - FLOOR.minZ;
  for (const z of [FLOOR.minZ - 0.06, FLOOR.maxZ + 0.06]) b.stone.box(w + 0.24, 0.035, 0.12, (FLOOR.minX + FLOOR.maxX) / 2, 0.018, z, 0x6d6a75);
  for (const x of [FLOOR.minX - 0.06, FLOOR.maxX + 0.06]) b.stone.box(0.12, 0.035, d, x, 0.018, (FLOOR.minZ + FLOOR.maxZ) / 2, 0x6d6a75);

  /* ---- planters along the two sides, and two benches that look over the table ---- */
  const planter = (x: number, z0: number, z1: number) => {
    const zc = (z0 + z1) / 2;
    b.stone.box(1.3, 0.55, z1 - z0, x, 0.275, zc, PLANTER);
    b.paint.box(1.06, 0.5, z1 - z0 - 0.24, x, 0.78, zc, LEAF[0]);
    for (let z = z0 + 0.9, i = 0; z < z1 - 0.5; z += 1.7, i++) b.paint.add(place(new THREE.SphereGeometry(0.62, 7, 5), x, 1.25, z, 0, i * 0.9, 0, [1, 0.85 + (i % 3) * 0.12, 1]), LEAF[(i + 1) % 3]);
    colliders.push(boxCollider(x, 0.8, zc, 1.3, 1.6, z1 - z0));
  };
  planter(A.minX + 1.1, -49.6, -41.2);
  planter(A.maxX - 1.3, front + 1.2, -50.2);
  planter(A.maxX - 1.3, -48.2, -41.2);
  const bench = (x: number, z: number) => {
    b.timber.box(0.5, 0.06, 1.8, x, 0.46, z, 0xb98a54);
    b.timber.box(0.06, 0.4, 1.8, x + 0.28, 0.74, z, 0xb98a54);
    for (const s of [-0.75, 0.75]) b.steel.box(0.46, 0.44, 0.06, x, 0.22, z + s, 0x3a3f47);
    colliders.push(boxCollider(x, 0.5, z, 0.7, 1, 1.9));
  };
  bench(17.2, -52.2);
  bench(17.2, -46.2);

  /* ---- walls out from the laboratory's front corners, each ending short of the edge of the ground: one can walk round either side ---- */
  const purple = new THREE.Color(HALL_COLOURS.chem.main).getHex();
  for (const [x0, x1] of [
    [A.minX + 2.6, LAB.minX - LAB.wall],
    [LAB.maxX + LAB.wall, A.maxX - 2.6],
  ]) {
    const xc = (x0 + x1) / 2;
    b.paint.box(x1 - x0, 2.5, 0.3, xc, 1.25, front - 0.15, 0xf1f2ee);
    b.paint.box(x1 - x0, 0.3, 0.34, xc, 2.65, front - 0.15, purple);
    b.stone.box(x1 - x0, 0.5, 0.36, xc, 0.25, front - 0.15, 0x9aa0a8);
    colliders.push(boxCollider(xc, 2, front - 0.15, x1 - x0, 4, 0.4));
  }
  return {
    colliders,
    floor,
    dispose() {
      floor.geometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
