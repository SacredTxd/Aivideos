// The Punnett board on the mezzanine of the genes gallery: an upright board with a 2 x 2 grid, loose allele
// tokens for two parent pea plants, a hand-cranked drum that draws gametes at random, and a stepped tray in
// which the seedlings it plants stand. The tokens differ in size and colour as well as in the letter: T is a
// large purple disc and t a small yellow one.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { phenotypeOf, type Allele, type Genotype } from '../../../stations/sims/body/body-punnett.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

/** the board: its left edge, its top, its size, and the planes of its face and of the tokens carried over it */
const B = { x0: -1.5, top: 2.47, w: 3, h: 1.5, z: -0.605, carry: -0.56 } as const;
const PXM = 1024 / B.w;
const COLS = [-0.4, -0.04];
const ROWS = [1.62, 1.26];
const BOX = 0.34;
const SLOT_Y = 1.97;
const SLOT_X = -0.78;
const HOME: [number, number][][] = [
  [[-0.31, 2.27], [-0.13, 2.27]],
  [[-1.16, 1.53], [-1.16, 1.35]],
];
const CHIPS = { x: [0.46, 0.86, 1.26], y: 1.82, w: 0.34, h: 0.14 } as const;
const DRUM = { x: 1.24, y: 2.25, z: -0.385 } as const;
const TRAY = { x0: 0.39, pitch: 0.14, y0: 1.02, rise: 0.08, z0: -0.1, step: 0.1 } as const;
export const TOKEN = { T: { r: 0.062, colour: '#6a3d9a', ink: '#ffffff' }, t: { r: 0.046, colour: '#f2b233', ink: '#14213a' } } as const;
const MOST = 40;
const PLANT = { tall: 0.17, short: 0.07 } as const;

/**
 * Several small solid parts drawn as one mesh. Each part can be moved (not turned) and scaled by itself:
 * the mesh's positions are rewritten from the parts' own shapes, so however many parts there are it is one draw call.
 */
export class LooseParts {
  readonly mesh: THREE.Mesh;
  private readonly base: Float32Array;
  private readonly first: number[] = [];
  private readonly size: number[] = [];
  private readonly pos: THREE.BufferAttribute;

  constructor(parts: THREE.BufferGeometry[], material: THREE.Material) {
    const flat = parts.map((p) => (p.index ? p.toNonIndexed() : p));
    const total = flat.reduce((n, p) => n + p.attributes.position.count, 0);
    this.base = new Float32Array(total * 3);
    const nor = new Float32Array(total * 3);
    const uv = new Float32Array(total * 2);
    const colour = flat.every((p) => p.attributes.color) ? new Float32Array(total * 3) : null;
    let at = 0;
    for (const p of flat) {
      if (!p.attributes.normal) p.computeVertexNormals();
      const n = p.attributes.position.count;
      this.first.push(at);
      this.size.push(n);
      this.base.set(p.attributes.position.array as Float32Array, at * 3);
      nor.set(p.attributes.normal.array as Float32Array, at * 3);
      if (p.attributes.uv) uv.set(p.attributes.uv.array as Float32Array, at * 2);
      if (colour) colour.set(p.attributes.color.array as Float32Array, at * 3);
      at += n;
    }
    for (const p of flat) p.dispose();
    for (const p of parts) p.dispose();
    const geo = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(total * 3), 3);
    this.pos.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (colour) geo.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    this.mesh = new THREE.Mesh(geo, material);
    // the parts move about, so the mesh is never judged to be off the screen from where they began
    this.mesh.frustumCulled = false;
    for (let i = 0; i < this.first.length; i++) this.hide(i);
  }

  /** Put part i at a place, at a scale (1 if left out). */
  place(i: number, x: number, y: number, z: number, s = 1): void {
    const a = this.pos.array as Float32Array;
    const from = this.first[i] * 3;
    const to = from + this.size[i] * 3;
    for (let k = from; k < to; k += 3) {
      a[k] = this.base[k] * s + x;
      a[k + 1] = this.base[k + 1] * s + y;
      a[k + 2] = this.base[k + 2] * s + z;
    }
    this.pos.needsUpdate = true;
  }

  hide(i: number): void {
    this.place(i, 0, -50, 0, 0);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
  }
}

/** What the board shows. The loose tokens of the first cross are solid; everything else is printed here. */
export interface BoardView {
  /** false: the first cross, tall x tall. true: the test cross, mystery tall plant x short plant */
  testing: boolean;
  /** the first cross: is there an allele in each gamete ([parent][slot])? Empty ones are drawn as dashed rings */
  filled: boolean[][];
  /** the genotype in each box, row by row, or null while it is not complete */
  boxes: (Genotype | null)[];
  /** under the grid, once it is full */
  ratio: string;
  /** the question over the chips, and the chips' words; one chip alone is a card across the strip */
  question: string;
  chips: string[];
  /** the chip that was picked and is right, or -1 */
  picked: number;
  tally: { tall: number; short: number; of: number; expected: string } | null;
  /** the test cross: the mystery plant's second allele once it is known */
  known: boolean;
}

export interface TokenAt {
  allele: Allele;
  x: number;
  y: number;
}

export interface PunnettRig {
  root: THREE.Object3D;
  /** the four loose alleles, to take hold of: parent 1's T and t, then parent 2's */
  grips: THREE.Object3D[];
  chips: THREE.Object3D[];
  crank: THREE.Object3D;
  home(parent: number, allele: number): [number, number];
  slot(parent: number, slot: number): [number, number];
  /** where a copy sits in a box: 0 the column's copy, 1 the row's */
  spot(box: number, which: number): [number, number];
  boxAt(x: number, y: number): number;
  slotAt(x: number, y: number): [0 | 1, 0 | 1] | null;
  /** the plane a token is carried in: a point on it and its normal, in the exhibit's own space */
  carry: { point: THREE.Vector3; normal: THREE.Vector3; minX: number; maxX: number; minY: number; maxY: number };
  /** draw these loose tokens, and no others */
  tokens(list: TokenAt[]): void;
  setGrip(k: number, x: number, y: number): void;
  seedlings(list: readonly Genotype[]): void;
  turnCrank(angle: number): void;
  /** the crank's centre, its axis (towards the visitor) and a direction square to it, in world space */
  crankFrame(): { centre: THREE.Vector3; axis: THREE.Vector3; zero: THREE.Vector3 };
  draw(view: BoardView): void;
  toWorld(local: THREE.Vector3, out: THREE.Vector3): THREE.Vector3;
}

export const IDLE_VIEW: BoardView = {
  testing: false,
  filled: [[false, false], [false, false]],
  boxes: [null, null, null, null],
  ratio: '',
  question: '',
  chips: [],
  picked: -1,
  tally: null,
  known: false,
};

export function build(kit: ExhibitKit): Exhibit<PunnettRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.0, 0.95, 0.66, 0, 0.475, -0.33, 0x3d4a8f);
  kit.steel.box(3.06, 0.04, 0.7, 0, 0.97, -0.33, 0x2a2f38);
  kit.paint.box(3.0, B.h, 0.06, 0, B.top - B.h / 2, -0.64, 0xe9e2d4);
  kit.colliders.push(boxCollider(0, 1.25, -0.33, 3.06, 2.5, 0.72));
  // the tray: five steps of soil, so that every row of seedlings can be seen from the front
  for (let r = 0; r < 5; r++) {
    const top = TRAY.y0 + TRAY.rise * r;
    kit.timber.box(1.14, top - 0.99, TRAY.step, 0.88, 0.99 + (top - 0.99) / 2, TRAY.z0 - TRAY.step * r, 0x6b4a2e);
  }
  // the drum that draws the gametes
  kit.steel.add(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 20).rotateX(Math.PI / 2).translate(DRUM.x, DRUM.y, -0.5), 0x8792a0);
  kit.steel.add(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12).rotateX(Math.PI / 2).translate(DRUM.x, DRUM.y, -0.392), 0x2a2f38);
  kit.plates.add(1.5, 0.17, [0, 0.62, 0.004], (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.5}px ${FONT}`;
    c.fillText('Pea plants: tall or short?', w / 2, h * 0.36);
    c.font = `600 ${h * 0.3}px ${BODY}`;
    c.fillText('One gene, two alleles: T and t', w / 2, h * 0.78);
  }, { px: 230 });

  /* ---- the board's face: one picture, repainted when the state of the cross changes ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const g = canvas.getContext('2d')!;
  const face = new THREE.CanvasTexture(canvas);
  face.colorSpace = THREE.SRGBColorSpace;
  face.anisotropy = 4;
  const faceMat = new THREE.MeshBasicMaterial({ map: face, toneMapped: false });
  const faceGeo = new THREE.PlaneGeometry(B.w, B.h);
  const board = new THREE.Mesh(faceGeo, faceMat);
  board.position.set(0, B.top - B.h / 2, B.z);
  object.add(board);
  const X = (x: number): number => (x - B.x0) * PXM;
  const Y = (y: number): number => (B.top - y) * PXM;
  const INK = '#14213a';
  const text = (s: string, x: number, y: number, size: number, o: { weight?: number; colour?: string; align?: CanvasTextAlign; font?: string } = {}) => {
    g.font = `${o.weight ?? 700} ${size * PXM}px ${o.font ?? BODY}`;
    g.fillStyle = o.colour ?? INK;
    g.textAlign = o.align ?? 'center';
    g.textBaseline = 'middle';
    g.fillText(s, X(x), Y(y));
  };
  const disc = (x: number, y: number, what: Allele | '?') => {
    const t = what === '?' ? { r: 0.054, colour: '#8a93a0', ink: '#ffffff' } : TOKEN[what];
    g.fillStyle = t.colour;
    g.beginPath();
    g.arc(X(x), Y(y), t.r * PXM, 0, Math.PI * 2);
    g.fill();
    text(what, x, y - 0.004, t.r * 1.35, { weight: 800, colour: t.ink, font: FONT });
  };
  const ring = (x: number, y: number) => {
    g.strokeStyle = '#9aa3b0';
    g.lineWidth = 2.5;
    g.setLineDash([7, 6]);
    g.beginPath();
    g.arc(X(x), Y(y), 0.075 * PXM, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
  };
  /** a pea plant in a pot, its foot at (x, y) */
  const plant = (x: number, y: number, tall: boolean, k = 1) => {
    const h = (tall ? 0.17 : 0.07) * k;
    g.fillStyle = '#a5673f';
    g.beginPath();
    g.moveTo(X(x - 0.04), Y(y));
    g.lineTo(X(x + 0.04), Y(y));
    g.lineTo(X(x + 0.03), Y(y - 0.05));
    g.lineTo(X(x - 0.03), Y(y - 0.05));
    g.closePath();
    g.fill();
    g.strokeStyle = '#2f8f46';
    g.lineWidth = 0.012 * PXM;
    g.beginPath();
    g.moveTo(X(x), Y(y));
    g.lineTo(X(x), Y(y + h));
    g.stroke();
    g.fillStyle = '#3fae5a';
    const pairs = tall ? 3 : 1;
    for (let k = 1; k <= pairs; k++) {
      const at = y + (h * k) / (pairs + 0.25);
      for (const side of [-1, 1]) {
        g.beginPath();
        g.ellipse(X(x + side * 0.03), Y(at), 0.03 * PXM, 0.014 * PXM, side * -0.4, 0, Math.PI * 2);
        g.fill();
      }
    }
  };
  const boxCentre = (box: number): [number, number] => [COLS[box % 2], ROWS[box >> 1]];

  const draw = (v: BoardView) => {
    g.fillStyle = '#f6f1e7';
    g.fillRect(0, 0, 1024, 512);
    // the heading and the key
    text(v.testing ? 'TEST CROSS' : 'TALL × TALL', -1.45, 2.39, 0.078, { weight: 800, align: 'left', font: FONT });
    disc(-1.39, 2.22, 'T');
    text('tall (dominant)', -1.3, 2.22, 0.058, { align: 'left' });
    disc(-1.39, 2.07, 't');
    text('short (recessive)', -1.3, 2.07, 0.058, { align: 'left' });
    // the two parents
    text(v.testing ? 'MYSTERY' : 'PARENT 1', -0.22, 2.425, 0.055, { weight: 800 });
    plant(-0.52, 2.17, true);
    text(v.testing ? 'SHORT' : 'PARENT 2', -1.16, 1.72, 0.055, { weight: 800 });
    plant(-1.37, 1.36, !v.testing);
    text('gametes', -0.22, 2.14, 0.052, { colour: '#59626e' });
    if (v.testing) {
      disc(HOME[0][0][0], HOME[0][0][1], 'T');
      disc(HOME[0][1][0], HOME[0][1][1], v.known ? 't' : '?');
      disc(HOME[1][0][0], HOME[1][0][1], 't');
      disc(HOME[1][1][0], HOME[1][1][1], 't');
      disc(COLS[0], SLOT_Y, 'T');
      disc(COLS[1], SLOT_Y, v.known ? 't' : '?');
      disc(SLOT_X, ROWS[0], 't');
      disc(SLOT_X, ROWS[1], 't');
    } else {
      for (const s of [0, 1]) {
        if (!v.filled[0][s]) ring(COLS[s], SLOT_Y);
        if (!v.filled[1][s]) ring(SLOT_X, ROWS[s]);
      }
    }
    // gametes are drawn in circles
    g.strokeStyle = INK;
    g.lineWidth = 2;
    for (const s of [0, 1]) {
      if (v.testing || v.filled[0][s]) {
        g.beginPath();
        g.arc(X(COLS[s]), Y(SLOT_Y), 0.075 * PXM, 0, Math.PI * 2);
        g.stroke();
      }
      if (v.testing || v.filled[1][s]) {
        g.beginPath();
        g.arc(X(SLOT_X), Y(ROWS[s]), 0.075 * PXM, 0, Math.PI * 2);
        g.stroke();
      }
    }
    // the square
    g.fillStyle = '#ffffff';
    g.fillRect(X(COLS[0] - BOX / 2), Y(ROWS[0] + BOX / 2), BOX * 2 * PXM, BOX * 2 * PXM);
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.strokeRect(X(COLS[0] - BOX / 2), Y(ROWS[0] + BOX / 2), BOX * 2 * PXM, BOX * 2 * PXM);
    g.beginPath();
    g.moveTo(X(COLS[0] + BOX / 2), Y(ROWS[0] + BOX / 2));
    g.lineTo(X(COLS[0] + BOX / 2), Y(ROWS[1] - BOX / 2));
    g.moveTo(X(COLS[0] - BOX / 2), Y(ROWS[0] - BOX / 2));
    g.lineTo(X(COLS[1] + BOX / 2), Y(ROWS[0] - BOX / 2));
    g.stroke();
    for (let box = 0; box < 4; box++) {
      const [cx, cy] = boxCentre(box);
      if (v.testing) {
        const settled = box % 2 === 0 || v.known;
        const geno: Genotype = box % 2 === 0 ? 'Tt' : 'tt';
        disc(cx - 0.07, cy + 0.1, box % 2 === 0 ? 'T' : v.known ? 't' : '?');
        disc(cx + 0.065, cy + 0.1, 't');
        if (settled) {
          plant(cx - 0.09, cy - 0.115, geno !== 'tt', 0.82);
          text(geno, cx + 0.065, cy - 0.045, 0.082, { weight: 800, font: FONT });
          text(phenotypeOf(geno), cx + 0.065, cy - 0.125, 0.055);
        } else text('?', cx, cy - 0.07, 0.11, { weight: 800, colour: '#8a93a0', font: FONT });
        continue;
      }
      const geno = v.boxes[box];
      if (!geno) continue;
      plant(cx - 0.09, cy - 0.115, geno !== 'tt', 0.82);
      text(geno, cx + 0.065, cy - 0.045, 0.082, { weight: 800, font: FONT });
      text(phenotypeOf(geno), cx + 0.065, cy - 0.125, 0.055);
    }
    if (v.ratio) text(v.ratio, -0.22, 1.035, 0.066, { weight: 800 });
    // the seedlings counted
    g.fillStyle = '#0b1622';
    g.beginPath();
    g.roundRect(X(0.27), Y(2.43), 0.73 * PXM, 0.35 * PXM, 10);
    g.fill();
    text('SEEDLINGS', 0.635, 2.375, 0.048, { weight: 700, colour: '#9fb3c8', font: FONT });
    if (v.tally) {
      text(`tall ${v.tally.tall}  short ${v.tally.short}`, 0.635, 2.265, 0.084, { weight: 800, colour: '#ffffff', font: FONT });
      text(v.tally.expected, 0.635, 2.145, 0.05, { colour: '#7be0a0' });
    } else text('from the drum', 0.635, 2.24, 0.055, { colour: '#9fb3c8' });
    // the question and its chips
    if (v.question) text(v.question, 0.86, 1.98, 0.057, { weight: 800 });
    if (v.chips.length === 1) {
      g.fillStyle = '#1f6fd0';
      g.beginPath();
      g.roundRect(X(0.29), Y(CHIPS.y + CHIPS.h / 2), 1.14 * PXM, CHIPS.h * PXM, 9);
      g.fill();
      text(v.chips[0], 0.86, CHIPS.y - 0.003, 0.064, { weight: 800, colour: '#ffffff' });
    } else {
      v.chips.forEach((word, i) => {
        g.fillStyle = v.picked === i ? '#1f8a4c' : '#1f6fd0';
        g.beginPath();
        g.roundRect(X(CHIPS.x[i] - CHIPS.w / 2), Y(CHIPS.y + CHIPS.h / 2), CHIPS.w * PXM, CHIPS.h * PXM, 9);
        g.fill();
        text(word, CHIPS.x[i], CHIPS.y - 0.003, 0.066, { weight: 800, colour: '#ffffff' });
      });
    }
    face.needsUpdate = true;
  };

  /* ---- the loose tokens: eight of each kind, one mesh, one small picture ---- */
  const paintCanvas = document.createElement('canvas');
  paintCanvas.width = 256;
  paintCanvas.height = 128;
  const pc = paintCanvas.getContext('2d')!;
  (['T', 't'] as Allele[]).forEach((a, col) => {
    pc.fillStyle = TOKEN[a].colour;
    pc.fillRect(col * 128, 0, 128, 128);
    pc.fillStyle = TOKEN[a].ink;
    pc.textAlign = 'center';
    pc.textBaseline = 'middle';
    pc.font = `800 88px ${FONT}`;
    pc.fillText(a, col * 128 + 64, 68);
  });
  const paint = new THREE.CanvasTexture(paintCanvas);
  paint.colorSpace = THREE.SRGBColorSpace;
  const tokenMat = new THREE.MeshStandardMaterial({ map: paint, roughness: 0.5 });
  const tokenGeo = (a: Allele): THREE.BufferGeometry[] => {
    const r = TOKEN[a].r;
    const u0 = a === 'T' ? 0 : 0.5;
    const front = new THREE.CircleGeometry(r, 24).translate(0, 0, 0.012).toNonIndexed();
    const fu = front.attributes.uv;
    for (let i = 0; i < fu.count; i++) fu.setX(i, u0 + (0.08 + fu.getX(i) * 0.84) * 0.5);
    const rim = new THREE.CylinderGeometry(r, r, 0.024, 24, 1, true).rotateX(Math.PI / 2).toNonIndexed();
    const ru = rim.attributes.uv;
    for (let i = 0; i < ru.count; i++) ru.setXY(i, u0 + 0.02, 0.04);
    return [front, rim];
  };
  /** eight tokens of each kind; a token is two parts, its face and its rim */
  const PER = 8;
  const tokenParts: THREE.BufferGeometry[] = [];
  for (const a of ['T', 't'] as Allele[]) for (let i = 0; i < PER; i++) tokenParts.push(...tokenGeo(a));
  const loose = new LooseParts(tokenParts, tokenMat);
  object.add(loose.mesh);
  const tokens = (list: TokenAt[]) => {
    const used = { T: 0, t: 0 };
    for (const t of list) {
      const n = used[t.allele]++;
      if (n >= PER) continue;
      const part = ((t.allele === 'T' ? 0 : PER) + n) * 2;
      loose.place(part, t.x, t.y, B.carry);
      loose.place(part + 1, t.x, t.y, B.carry);
    }
    for (const a of ['T', 't'] as Allele[]) for (let n = used[a]; n < PER; n++) {
      const part = ((a === 'T' ? 0 : PER) + n) * 2;
      loose.hide(part);
      loose.hide(part + 1);
    }
  };

  /* ---- grips: unseen boxes for the hand to find ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const gripGeo = new THREE.BoxGeometry(0.15, 0.15, 0.05);
  const grips = [0, 1, 2, 3].map((k) => {
    const m = new THREE.Mesh(gripGeo, unseen);
    const [x, y] = HOME[k >> 1][k % 2];
    m.position.set(x, y, B.carry);
    object.add(m);
    return m;
  });
  const chipGeo = new THREE.BoxGeometry(CHIPS.w, CHIPS.h, 0.03);
  const chips = CHIPS.x.map((x) => {
    const m = new THREE.Mesh(chipGeo, unseen);
    m.position.set(x, CHIPS.y, B.z + 0.02);
    object.add(m);
    return m;
  });
  const crankGripGeo = new THREE.BoxGeometry(0.34, 0.34, 0.08);
  const crankGrip = new THREE.Mesh(crankGripGeo, unseen);
  crankGrip.position.set(DRUM.x, DRUM.y, DRUM.z + 0.04);
  object.add(crankGrip);

  /* ---- the drum's handle ---- */
  const arm = new THREE.BoxGeometry(0.036, 0.15, 0.02).translate(0, 0.06, 0).toNonIndexed();
  const knob = new THREE.CylinderGeometry(0.03, 0.03, 0.08, 12).rotateX(Math.PI / 2).translate(0, 0.12, 0.05).toNonIndexed();
  const crankGeo = new THREE.BufferGeometry();
  crankGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...(arm.attributes.position.array as Float32Array), ...(knob.attributes.position.array as Float32Array)]), 3));
  crankGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([...(arm.attributes.normal.array as Float32Array), ...(knob.attributes.normal.array as Float32Array)]), 3));
  arm.dispose();
  knob.dispose();
  const crankMat = new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.5 });
  const crank = new THREE.Mesh(crankGeo, crankMat);
  crank.position.set(DRUM.x, DRUM.y, DRUM.z);
  object.add(crank);

  /* ---- the seedlings: one mesh for all forty ---- */
  const stem = new THREE.CylinderGeometry(0.006, 0.008, 1, 5).translate(0, 0.5, 0).toNonIndexed();
  const leaves = [0.4, 0.75].flatMap((at, k) => [-1, 1].map((side) => new THREE.SphereGeometry(0.024, 5, 3).scale(1, 1.5, 0.6).translate(side * 0.024, at, 0).rotateY(k * 1.2).toNonIndexed()));
  const seedParts = [stem, ...leaves];
  const seedGeo = new THREE.BufferGeometry();
  seedGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(seedParts.flatMap((p) => [...(p.attributes.position.array as Float32Array)])), 3));
  seedGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(seedParts.flatMap((p) => [...(p.attributes.normal.array as Float32Array)])), 3));
  for (const p of seedParts) p.dispose();
  const seedMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const seeds = new THREE.InstancedMesh(seedGeo, seedMat, MOST);
  seeds.count = 0;
  seeds.visible = false;
  seeds.frustumCulled = false;
  object.add(seeds);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const at = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const tint = new THREE.Color();
  const seedlings = (list: readonly Genotype[]) => {
    const n = Math.min(MOST, list.length);
    for (let i = 0; i < n; i++) {
      const tall = phenotypeOf(list[i]) === 'tall';
      const r = Math.floor(i / 8);
      at.set(TRAY.x0 + TRAY.pitch * (i % 8), TRAY.y0 + TRAY.rise * r, TRAY.z0 - TRAY.step * r);
      scale.set(tall ? 1 : 0.85, tall ? PLANT.tall : PLANT.short, tall ? 1 : 0.85);
      seeds.setMatrixAt(i, m4.compose(at, q, scale));
      seeds.setColorAt(i, tint.setHex(tall ? 0x3f9a4a : 0x86c247));
    }
    seeds.count = n;
    seeds.visible = n > 0;
    seeds.instanceMatrix.needsUpdate = true;
    if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
  };

  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  const rig: PunnettRig = {
    root: object,
    grips,
    chips,
    crank: crankGrip,
    home: (parent, allele) => HOME[parent][allele],
    slot: (parent, slot) => (parent === 0 ? [COLS[slot], SLOT_Y] : [SLOT_X, ROWS[slot]]),
    spot(box, which) {
      const [cx, cy] = boxCentre(box);
      return [which === 0 ? cx - 0.07 : cx + 0.065, cy + 0.1];
    },
    boxAt(x, y) {
      for (let box = 0; box < 4; box++) {
        const [cx, cy] = boxCentre(box);
        if (Math.abs(x - cx) <= BOX / 2 && Math.abs(y - cy) <= BOX / 2) return box;
      }
      return -1;
    },
    slotAt(x, y) {
      for (const s of [0, 1] as const) {
        if (Math.hypot(x - COLS[s], y - SLOT_Y) < 0.13) return [0, s];
        if (Math.hypot(x - SLOT_X, y - ROWS[s]) < 0.13) return [1, s];
      }
      return null;
    },
    carry: { point: new THREE.Vector3(0, 0, B.carry), normal: new THREE.Vector3(0, 0, 1), minX: -1.42, maxX: 0.2, minY: 1.08, maxY: 2.4 },
    tokens,
    setGrip(k, x, y) {
      grips[k].position.set(x, y, B.carry);
    },
    seedlings,
    turnCrank(angle) {
      crank.rotation.z = angle;
    },
    crankFrame() {
      object.updateWorldMatrix(true, false);
      centre.set(DRUM.x, DRUM.y, DRUM.z).applyMatrix4(object.matrixWorld);
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(1, 0, 0).transformDirection(object.matrixWorld);
      return { centre, axis, zero };
    },
    draw,
    toWorld(local, out) {
      object.updateWorldMatrix(true, false);
      return out.copy(local).applyMatrix4(object.matrixWorld);
    },
  };
  // as the board stands when nobody is using it: both parents' alleles in their places, nothing crossed yet
  draw(IDLE_VIEW);
  tokens([0, 1, 2, 3].map((k) => ({ allele: k % 2 === 0 ? 'T' : 't', x: HOME[k >> 1][k % 2][0], y: HOME[k >> 1][k % 2][1] })));

  return {
    object,
    rig,
    // the game slides the picture up so that the target sits in the middle of the space above the panel
    shot: { position: [0, 1.9, 2.4], target: [0, 1.87, B.z], fov: 58 },
    dispose() {
      loose.dispose();
      tokenMat.dispose();
      paint.dispose();
      faceGeo.dispose();
      faceMat.dispose();
      face.dispose();
      gripGeo.dispose();
      chipGeo.dispose();
      crankGripGeo.dispose();
      unseen.dispose();
      crankGeo.dispose();
      crankMat.dispose();
      seedGeo.dispose();
      seeds.dispose();
      seedMat.dispose();
    },
  };
}
