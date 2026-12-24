// The amylase bench at the start of the small intestine. On the left, three water baths (ice, body temperature, hot)
// each hold a tube of starch solution; a red plunger adds the amylase, and a dropper is carried from a tube to
// the spotting tile on the board behind, where every well holds iodine solution. On the right is a lock-and-key
// model: two big enzyme shapes on the board (amylase, and amylase that has been heated) and two pieces on a
// shelf (a starch chain and a protein chain) to offer to their active sites.
// Everything on the board is one painted picture; everything that moves is one mesh.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { ENZYME } from '../../../stations/data/body/body-enzymes';
import type { Iodine, Tube } from '../../../stations/sims/body/body-enzymes.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

/**
 * Several small moving parts drawn as one mesh. Each part keeps its own shape; `place` and `matrix` move
 * its points. One draw call however many parts there are.
 */
export class Movers {
  private parts: { start: number; count: number; pos: Float32Array; nor: Float32Array }[] = [];
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private geo: THREE.BufferGeometry | null = null;
  private material: THREE.MeshStandardMaterial | null = null;
  private readonly m = new THREE.Matrix4();
  private readonly n = new THREE.Matrix3();
  private readonly q = new THREE.Quaternion();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly v = new THREE.Vector3();
  private static readonly Z = new THREE.Vector3(0, 0, 1);

  /** Add a part made of coloured pieces, each given in the part's own space. Returns the part's number. */
  add(pieces: [THREE.BufferGeometry, number][]): number {
    const start = this.pos.length / 3;
    const c = new THREE.Color();
    for (const [g0, colour] of pieces) {
      const g = g0.index ? g0.toNonIndexed() : g0;
      if (!g.attributes.normal) g.computeVertexNormals();
      const p = g.attributes.position;
      const n = g.attributes.normal;
      c.setHex(colour, THREE.SRGBColorSpace);
      for (let i = 0; i < p.count; i++) {
        this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
        this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
        this.col.push(c.r, c.g, c.b);
      }
      if (g !== g0) g.dispose();
      g0.dispose();
    }
    const count = this.pos.length / 3 - start;
    this.parts.push({ start, count, pos: new Float32Array(this.pos.slice(start * 3)), nor: new Float32Array(this.nor.slice(start * 3)) });
    return this.parts.length - 1;
  }

  build(): THREE.Mesh {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    this.pos = this.nor = this.col = [];
    this.geo = geo;
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
    const mesh = new THREE.Mesh(geo, this.material);
    mesh.frustumCulled = false;
    return mesh;
  }

  /** Move a part with any matrix. */
  matrix(i: number, m: THREE.Matrix4): void {
    const geo = this.geo;
    if (!geo) return;
    const part = this.parts[i];
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const nor = geo.attributes.normal as THREE.BufferAttribute;
    this.n.getNormalMatrix(m);
    for (let k = 0; k < part.count; k++) {
      this.v.fromArray(part.pos, k * 3).applyMatrix4(m);
      pos.setXYZ(part.start + k, this.v.x, this.v.y, this.v.z);
      this.v.fromArray(part.nor, k * 3).applyMatrix3(this.n).normalize();
      nor.setXYZ(part.start + k, this.v.x, this.v.y, this.v.z);
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
  }

  /** Stand a part at a point, turned about the axis that points at the visitor, and scaled. A scale of 0 hides it. */
  place(i: number, x: number, y: number, z: number, turn = 0, scale = 1): void {
    this.q.setFromAxisAngle(Movers.Z, turn);
    this.matrix(i, this.m.compose(this.p.set(x, y, z), this.q, this.s.setScalar(Math.max(scale, 1e-4))));
  }

  setGlow(on: boolean): void {
    this.material?.emissive.setHex(on ? 0x0a0a0a : 0x000000);
  }

  dispose(): void {
    this.geo?.dispose();
    this.material?.dispose();
  }
}

/** A flat picture that can be painted again and again: one draw call. */
export function makeScreen(width: number, height: number, pxWide: number): { mesh: THREE.Mesh; g: CanvasRenderingContext2D; w: number; h: number; refresh(): void; dispose(): void } {
  const canvas = document.createElement('canvas');
  canvas.width = pxWide;
  canvas.height = Math.round((pxWide * height) / width);
  const g = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  const geo = new THREE.PlaneGeometry(width, height);
  const mesh = new THREE.Mesh(geo, material);
  return {
    mesh,
    g,
    w: canvas.width,
    h: canvas.height,
    refresh() {
      map.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      material.dispose();
      map.dispose();
    },
  };
}

/** An unseen box for the hand to find. */
export function grip(material: THREE.Material, w: number, h: number, d: number): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

const TOP = 0.99;
/** the plane the tubes and the dropper are carried in, and the plane the pieces are carried in */
export const CARRY_Z = -0.42;
export const PIECE_Z = -0.47;
const BOARD = { w: 2.96, h: 1.42, y: 1.72, z: -0.605 } as const;
const BATH_X: Record<Tube, number> = { cold: -1.26, warm: -0.8, hot: -0.34 };
const TUBE_Y = TOP + 0.2;
/** where each tube stands, and where the two that are moved stand in the 37 °C bath */
const HOME_X: Record<Tube, number> = { cold: BATH_X.cold, warm: BATH_X.warm - 0.13, hot: BATH_X.hot };
const MOVED_X: Record<'cold' | 'hot', number> = { cold: BATH_X.warm, hot: BATH_X.warm + 0.13 };
export const TUBE_COLOURS: Record<Tube, number> = { cold: 0x3d8fd9, warm: 0x2f9e62, hot: 0xd9483b };
const DROPPER = { x: -0.03, y: TOP + 0.09 } as const;
const PLUNGER = { x: 0.16, y: TOP + 0.07 } as const;
/** the two enzyme models on the board: the middle of each one's lower edge, where its active site opens */
export const SITE_X = { amylase: 0.62, heated: 1.16 } as const;
export const SITE_Y = 1.74;
const SHELF_Y = 1.14;
/** where each piece rests: its shaped edge is uppermost and its body hangs 0.11 m below */
const PIECE_HOME = { starch: { x: SITE_X.amylase, y: SHELF_Y + 0.11 }, protein: { x: SITE_X.heated, y: SHELF_Y + 0.11 } } as const;
const STARCH = 0xe3b93f;
const INK = '#14213a';
const css = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;
const IODINE: Record<Iodine, string> = { 'blue-black': '#1b1f3d', 'yellow-brown': '#c98d2b' };

export interface BoardView {
  started: boolean;
  /** whole minutes on the two clocks, and whether each has stopped */
  minute: number;
  stopped: boolean;
  minuteMoved: number;
  stoppedMoved: boolean;
  tile: Record<Tube, (Iodine | null)[]>;
  /** null until a tube has been moved */
  tileMoved: Record<'cold' | 'hot', (Iodine | null)[]> | null;
  /** what the lock-and-key model last showed, and how many starch pieces the one enzyme has digested */
  note: string;
  digested: number;
}

export interface EnzymeRig {
  root: THREE.Object3D;
  grips: Record<Tube | 'dropper' | 'plunger' | 'starch' | 'protein', THREE.Object3D>;
  /** places in the exhibit's own space */
  tubeHome(tube: Tube, moved: boolean, out: THREE.Vector3): THREE.Vector3;
  dropperHome(out: THREE.Vector3): THREE.Vector3;
  /** the well a drop goes into: the tile's row for a tube, before or after the tubes were moved */
  wellAt(tube: Tube, moved: boolean, minute: number, out: THREE.Vector3): THREE.Vector3;
  pieceHome(piece: 'starch' | 'protein', out: THREE.Vector3): THREE.Vector3;
  siteAt(site: 'amylase' | 'heated', out: THREE.Vector3): THREE.Vector3;
  /** is a point of the carrying plane over the tile, and is it in the 37 °C bath? */
  overTile(x: number, y: number): boolean;
  inWarmBath(x: number, y: number): boolean;
  /** the tube whose mouth a point of the carrying plane is at, or null */
  tubeUnder(x: number, y: number, at: Record<Tube, THREE.Vector3>): Tube | null;
  /** the site a piece let go at this point would be offered to, or null */
  siteNear(x: number, y: number): 'amylase' | 'heated' | null;
  setTube(tube: Tube, p: THREE.Vector3): void;
  /** the dropper's tip; `load` shows the sample in it */
  setDropper(p: THREE.Vector3, load: boolean): void;
  /** the starch piece: its two halves move `apart` metres each way and shrink as `fade` goes from 0 to 1 */
  setStarch(p: THREE.Vector3, tilt: number, apart: number, fade: number): void;
  setProtein(p: THREE.Vector3, tilt: number): void;
  setPlunger(down: number): void;
  draw(view: BoardView): void;
  /** everything back where it stands before anyone touches it */
  reset(): void;
  toWorld(local: THREE.Vector3, out: THREE.Vector3): THREE.Vector3;
  setLive(on: boolean): void;
}

/** A hexagon standing in the plane of the board: one glucose unit. */
const hex = (x: number, y: number): THREE.BufferGeometry => new THREE.CylinderGeometry(0.052, 0.052, 0.06, 6).rotateX(Math.PI / 2).translate(x, y, 0);
const disc = (x: number, y: number): THREE.BufferGeometry => new THREE.CylinderGeometry(0.05, 0.05, 0.06, 14).rotateX(Math.PI / 2).translate(x, y, 0);
const slab = (shape: THREE.Shape, depth: number): THREE.BufferGeometry => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -depth / 2);

/** The outline of an enzyme model, its lower edge along y = 0 with the active site cut into the middle of it. */
function enzymeShape(heated: boolean): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.23, 0);
  if (heated) {
    // the active site after heating: pinched and crooked, so the round end of the starch piece no longer goes in
    s.lineTo(-0.075, 0);
    s.lineTo(-0.045, 0.028);
    s.lineTo(-0.012, 0.088);
    s.lineTo(0.02, 0.034);
    s.lineTo(0.05, 0);
  } else {
    s.lineTo(-0.064, 0);
    s.absarc(0, 0, 0.064, Math.PI, 0, true);
  }
  s.lineTo(0.23, 0);
  s.lineTo(heated ? 0.25 : 0.23, 0.25);
  s.quadraticCurveTo(heated ? 0.2 : 0.23, 0.34, heated ? 0.1 : 0.14, 0.34);
  s.lineTo(heated ? -0.17 : -0.14, heated ? 0.31 : 0.34);
  s.quadraticCurveTo(-0.23, heated ? 0.3 : 0.34, -0.23, 0.25);
  s.closePath();
  return s;
}

export function build(kit: ExhibitKit): Exhibit<EnzymeRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.0, 0.95, 0.62, 0, 0.475, -0.54, 0x8f3d52);
  kit.steel.box(3.06, 0.04, 0.68, 0, 0.97, -0.54, 0x2a2f38);
  kit.paint.box(3.0, 1.46, 0.06, 0, BOARD.y, -0.64, 0xf4efe6);
  kit.colliders.push(boxCollider(0, 1.25, -0.54, 3.06, 2.5, 0.7));
  // the three water baths, each on a mat of its own colour
  for (const t of ['cold', 'warm', 'hot'] as Tube[]) {
    const w = t === 'warm' ? 0.48 : 0.3;
    kit.paint.box(w + 0.06, 0.012, 0.36, BATH_X[t], TOP + 0.006, CARRY_Z, TUBE_COLOURS[t]);
    kit.glass.box(w, 0.2, 0.3, BATH_X[t], TOP + 0.112, CARRY_Z, 0xcfe9f7);
    kit.plates.add(w, 0.09, [BATH_X[t], TOP + 0.062, CARRY_Z + 0.153], (c, cw, ch) => {
      c.fillStyle = css(TUBE_COLOURS[t]);
      c.beginPath();
      c.roundRect(0, 0, cw, ch, ch * 0.25);
      c.fill();
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${ch * 0.5}px ${FONT}`;
      fitText(c, t === 'cold' ? `ICE: ${ENZYME.cold} °C` : t === 'warm' ? `BODY TEMPERATURE: ${ENZYME.optimum} °C` : `HOT: ${ENZYME.hot} °C`, cw / 2, ch * 0.54, cw * 0.94);
    }, { px: 300 });
  }
  // ice in the cold bath
  for (const [dx, dz] of [[-0.09, 0.08], [0.08, 0.1], [0.1, -0.08], [-0.07, -0.09]]) kit.glass.box(0.05, 0.05, 0.05, BATH_X.cold + dx, TOP + 0.19, CARRY_Z + dz, 0xffffff, 0.5);
  // the dropper's rest, the plunger's base and its label
  kit.steel.box(0.1, 0.07, 0.1, DROPPER.x, TOP + 0.035, CARRY_Z, 0x59626e);
  kit.steel.cyl(0.075, 0.085, 0.05, PLUNGER.x, TOP + 0.025, CARRY_Z, 0x59626e, 14);
  // the lock-and-key model: two enzyme shapes on the board and a shelf for the pieces
  kit.paint.add(slab(enzymeShape(false), 0.07).translate(SITE_X.amylase, SITE_Y, -0.572), 0x2f9aa8, 'keep');
  kit.paint.add(slab(enzymeShape(true), 0.07).translate(SITE_X.heated, SITE_Y, -0.572), 0x9a7d70, 'keep');
  kit.steel.box(1.14, 0.03, 0.2, (SITE_X.amylase + SITE_X.heated) / 2, SHELF_Y - 0.015, -0.5, 0x59626e);

  /* ---- the board's picture: the spotting tile, the clock and the words round the lock-and-key model ---- */
  const screen = makeScreen(BOARD.w, BOARD.h, 1024);
  screen.mesh.position.set(0, BOARD.y, BOARD.z);
  object.add(screen.mesh);
  const g = screen.g;
  const W = screen.w;
  const H = screen.h;
  /** picture x and y for a point of the board, in metres in the exhibit's own space */
  const px = (x: number): number => ((x + BOARD.w / 2) / BOARD.w) * W;
  const py = (y: number): number => ((BOARD.y + BOARD.h / 2 - y) / BOARD.h) * H;
  const TILE = { x0: 118, dx: 35.5, rows: { cold: 88, warm: 122, hot: 156 } as Record<Tube, number> };
  const MOVED = { x0: 190, dx: 35.5, rows: { cold: 274, hot: 308 } as Record<'cold' | 'hot', number> };
  const well = (x: number, y: number, colour: Iodine | null) => {
    g.beginPath();
    g.arc(x, y, 12, 0, Math.PI * 2);
    g.fillStyle = '#e6e9ee';
    g.fill();
    g.beginPath();
    g.arc(x, y, 9.5, 0, Math.PI * 2);
    // every well already holds a drop of iodine solution, which is yellow-brown
    g.fillStyle = colour ? IODINE[colour] : '#ecd9a6';
    g.fill();
    if (colour) {
      g.lineWidth = 2;
      g.strokeStyle = colour === 'blue-black' ? '#0b0d1c' : '#8a5a12';
      g.stroke();
    }
  };
  const chip = (x: number, y: number, w: number, text: string, colour: number) => {
    g.fillStyle = css(colour);
    g.beginPath();
    g.roundRect(x, y - 13, w, 26, 8);
    g.fill();
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = `800 15px ${FONT}`;
    fitText(g, text, x + w / 2, y + 1, w - 8);
  };
  const draw = (view: BoardView) => {
    g.fillStyle = '#f4efe6';
    g.fillRect(0, 0, W, H);
    g.textBaseline = 'middle';
    // the spotting tile
    g.textAlign = 'left';
    g.fillStyle = INK;
    g.font = `800 22px ${FONT}`;
    g.fillText('SPOTTING TILE', 26, 24);
    g.font = `700 14.5px ${BODY}`;
    fitText(g, 'Iodine in every well. Blue-black: starch is there. Yellow-brown: no starch.', 26, 50, 486);
    // the clock
    g.fillStyle = '#14213a';
    g.beginPath();
    g.roundRect(352, 7, 158, 32, 8);
    g.fill();
    g.fillStyle = view.started ? '#7be0a0' : '#9fb3c8';
    g.textAlign = 'center';
    g.font = `800 17px ${FONT}`;
    fitText(g, view.started ? `CLOCK ${view.minute} min${view.stopped ? ' · stopped' : ''}` : 'CLOCK not started', 431, 24, 148);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.roundRect(20, 64, 494, 134, 12);
    g.fill();
    for (const t of ['cold', 'warm', 'hot'] as Tube[]) {
      const y = TILE.rows[t];
      chip(28, y, 64, `${t === 'cold' ? ENZYME.cold : t === 'warm' ? ENZYME.optimum : ENZYME.hot} °C`, TUBE_COLOURS[t]);
      view.tile[t].forEach((c, i) => well(TILE.x0 + TILE.dx * i, y, c));
    }
    g.fillStyle = INK;
    g.font = `700 14.5px ${BODY}`;
    g.textAlign = 'center';
    for (let i = 0; i <= ENZYME.end; i++) g.fillText(`${i}`, TILE.x0 + TILE.dx * i, 184);
    g.textAlign = 'left';
    g.fillText('min', 28, 184);
    g.fillStyle = '#5b6474';
    g.font = `700 14px ${BODY}`;
    fitText(g, `A model: 1 minute passes every ${ENZYME.secondsPerMinute} s, and the times are model values.`, 26, 213, 486);
    // the second tile, once a tube has been lifted across
    if (view.tileMoved) {
      g.fillStyle = INK;
      g.font = `800 16px ${FONT}`;
      g.fillText('AFTER LIFTING INTO THE 37 °C BATH', 26, 239);
      g.fillStyle = '#14213a';
      g.beginPath();
      g.roundRect(352, 225, 158, 28, 8);
      g.fill();
      g.fillStyle = '#7be0a0';
      g.textAlign = 'center';
      g.font = `800 15px ${FONT}`;
      fitText(g, `CLOCK ${view.minuteMoved} min${view.stoppedMoved ? ' · stopped' : ''}`, 431, 240, 148);
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.roundRect(20, 256, 494, 96, 12);
      g.fill();
      for (const t of ['cold', 'hot'] as const) {
        const y = MOVED.rows[t];
        chip(28, y, 134, `was at ${t === 'cold' ? ENZYME.cold : ENZYME.hot} °C`, TUBE_COLOURS[t]);
        view.tileMoved[t].forEach((c, i) => well(MOVED.x0 + MOVED.dx * i, y, c));
      }
      g.fillStyle = INK;
      g.font = `700 14.5px ${BODY}`;
      g.textAlign = 'center';
      for (let i = 0; i <= ENZYME.endMoved; i++) g.fillText(`${i}`, MOVED.x0 + MOVED.dx * i, 338);
      g.textAlign = 'left';
      g.fillText('min at 37 °C', 28, 338);
    }
    g.textAlign = 'left';
    // the lock-and-key model
    g.fillStyle = INK;
    g.font = `800 22px ${FONT}`;
    g.fillText('LOCK AND KEY', 548, 24);
    g.font = `700 14.5px ${BODY}`;
    g.fillText('Offer a piece to an active site.', 548, 50);
    // the red plunger's label, on the board above it
    g.textAlign = 'center';
    g.fillStyle = '#b5382d';
    g.font = `800 13px ${FONT}`;
    g.fillText('ADD', px(PLUNGER.x), py(1.4));
    g.fillText('AMYLASE', px(PLUNGER.x), py(1.355));
    g.fillText('▼', px(PLUNGER.x), py(1.3));
    g.textAlign = 'center';
    g.font = `800 17px ${FONT}`;
    g.fillStyle = '#1f6f7a';
    g.fillText('AMYLASE', px(SITE_X.amylase), py(SITE_Y + 0.42));
    g.fillStyle = '#6f5446';
    fitText(g, 'AMYLASE AFTER 80 °C', px(SITE_X.heated), py(SITE_Y + 0.46), 180);
    g.font = `800 15px ${BODY}`;
    g.fillText('denatured', px(SITE_X.heated), py(SITE_Y + 0.385));
    g.fillStyle = INK;
    g.font = `700 14px ${BODY}`;
    g.fillText('active site', px((SITE_X.amylase + SITE_X.heated) / 2), py(SITE_Y - 0.02));
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    for (const sx of [SITE_X.amylase, SITE_X.heated]) {
      g.beginPath();
      g.moveTo(px((SITE_X.amylase + SITE_X.heated) / 2) + (sx < 0.9 ? -34 : 34), py(SITE_Y - 0.02));
      g.lineTo(px(sx) + (sx < 0.9 ? 26 : -22), py(SITE_Y - 0.005));
      g.stroke();
    }
    g.font = `800 15px ${BODY}`;
    g.fillStyle = '#1f6f7a';
    fitText(g, view.note, px((SITE_X.amylase + SITE_X.heated) / 2), py(SITE_Y - 0.2), 440);
    g.fillStyle = INK;
    g.font = `700 14.5px ${BODY}`;
    fitText(g, `Starch molecules digested by the one amylase molecule: ${view.digested}`, px((SITE_X.amylase + SITE_X.heated) / 2), py(SITE_Y - 0.29), 440);
    g.font = `800 15px ${BODY}`;
    g.fillText('starch', px(PIECE_HOME.starch.x), py(SHELF_Y - 0.075));
    g.fillText('protein', px(PIECE_HOME.protein.x), py(SHELF_Y - 0.075));
    screen.refresh();
  };

  /* ---- everything that moves: one mesh ---- */
  const movers = new Movers();
  const GLASS = 0xdfe9ee;
  const tubePart = {} as Record<Tube, number>;
  for (const t of ['cold', 'warm', 'hot'] as Tube[]) {
    tubePart[t] = movers.add([
      [new THREE.CylinderGeometry(0.034, 0.034, 0.3, 12).translate(0, 0.02, 0), GLASS],
      [new THREE.SphereGeometry(0.034, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, -0.13, 0), GLASS],
      [new THREE.CylinderGeometry(0.038, 0.038, 0.05, 12).translate(0, 0.125, 0), TUBE_COLOURS[t]],
    ]);
  }
  // the dropper hangs from its tip
  const dropperPart = movers.add([
    [new THREE.CylinderGeometry(0.014, 0.006, 0.2, 8).translate(0, 0.1, 0), 0xcfe3ee],
    [new THREE.SphereGeometry(0.03, 10, 8).scale(1, 1.3, 1).translate(0, 0.235, 0), 0x2a2f38],
  ]);
  const loadPart = movers.add([[new THREE.CylinderGeometry(0.0155, 0.009, 0.09, 8).translate(0, 0.06, 0), 0xb9a06a]]);
  const plungerPart = movers.add([[new THREE.CylinderGeometry(0.05, 0.05, 0.07, 16), 0xd9483b]]);
  // the starch piece: a chain of four glucose units with a round end that fits the active site, in two halves
  const quarter = (left: boolean): THREE.Shape => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    if (left) {
      s.lineTo(0, 0.06);
      s.absarc(0, 0, 0.06, Math.PI / 2, Math.PI, false);
    } else {
      s.lineTo(0.06, 0);
      s.absarc(0, 0, 0.06, 0, Math.PI / 2, false);
    }
    s.closePath();
    return s;
  };
  const starchPart = [true, false].map((left) => {
    const k = left ? -1 : 1;
    return movers.add([
      [hex(k * 0.05, -0.056), STARCH],
      [hex(k * 0.155, -0.056), STARCH],
      [slab(quarter(left), 0.06), STARCH],
      [new THREE.BoxGeometry(0.1, 0.026, 0.03).translate(k * 0.102, -0.056, -0.02), 0x8a6a12],
    ]);
  });
  // the protein piece: a chain of amino acids with a pointed end, which the round active site does not take
  const point = new THREE.Shape();
  point.moveTo(-0.06, 0);
  point.lineTo(0.06, 0);
  point.lineTo(0, 0.085);
  point.closePath();
  const proteinPart = movers.add([
    [disc(-0.155, -0.054), 0x8e6bd1],
    [disc(-0.052, -0.054), 0xd16ba5],
    [disc(0.052, -0.054), 0x8e6bd1],
    [disc(0.155, -0.054), 0xd16ba5],
    [slab(point, 0.06), 0xd16ba5],
    [new THREE.BoxGeometry(0.32, 0.026, 0.03).translate(0, -0.054, -0.02), 0x5a3f8f],
  ]);
  const moving = movers.build();
  object.add(moving);

  /* ---- grips: unseen boxes for the hand to find ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grips = {
    cold: grip(unseen, 0.13, 0.4, 0.13),
    warm: grip(unseen, 0.13, 0.4, 0.13),
    hot: grip(unseen, 0.13, 0.4, 0.13),
    dropper: grip(unseen, 0.12, 0.3, 0.12),
    plunger: grip(unseen, 0.17, 0.14, 0.17),
    starch: grip(unseen, 0.44, 0.2, 0.12),
    protein: grip(unseen, 0.44, 0.2, 0.12),
  };
  for (const o of Object.values(grips)) object.add(o);
  grips.plunger.position.set(PLUNGER.x, PLUNGER.y, CARRY_Z);

  const rig: EnzymeRig = {
    root: object,
    grips,
    tubeHome: (tube, moved, out) => out.set(moved && tube !== 'warm' ? MOVED_X[tube] : HOME_X[tube], TUBE_Y, CARRY_Z),
    dropperHome: (out) => out.set(DROPPER.x, DROPPER.y, CARRY_Z),
    wellAt(tube, moved, minute, out) {
      const x = moved ? MOVED.x0 + MOVED.dx * minute : TILE.x0 + TILE.dx * minute;
      const y = moved && tube !== 'warm' ? MOVED.rows[tube] : TILE.rows[tube];
      return out.set((x / W) * BOARD.w - BOARD.w / 2, BOARD.y + BOARD.h / 2 - (y / H) * BOARD.h, CARRY_Z);
    },
    pieceHome: (piece, out) => out.set(PIECE_HOME[piece].x, PIECE_HOME[piece].y, PIECE_Z),
    siteAt: (site, out) => out.set(SITE_X[site], SITE_Y, PIECE_Z),
    overTile: (x, y) => x > -1.5 && x < 0.3 && y > 1.45,
    inWarmBath: (x, y) => Math.abs(x - BATH_X.warm) < 0.3 && y < 1.62,
    tubeUnder(x, y, at) {
      for (const t of ['cold', 'warm', 'hot'] as Tube[]) if (Math.abs(x - at[t].x) < 0.07 && y < at[t].y + 0.36 && y > at[t].y) return t;
      return null;
    },
    siteNear(x, y) {
      if (y < SITE_Y - 0.2) return null;
      if (Math.abs(x - SITE_X.amylase) < 0.27) return 'amylase';
      return Math.abs(x - SITE_X.heated) < 0.27 ? 'heated' : null;
    },
    setTube(tube, p) {
      movers.place(tubePart[tube], p.x, p.y, p.z);
      grips[tube].position.set(p.x, p.y + 0.02, p.z);
    },
    setDropper(p, load) {
      movers.place(dropperPart, p.x, p.y, p.z);
      movers.place(loadPart, p.x, p.y, p.z, 0, load ? 1 : 0);
      grips.dropper.position.set(p.x, p.y + 0.14, p.z);
    },
    setStarch(p, tilt, apart, fade) {
      const s = 1 - fade;
      movers.place(starchPart[0], p.x - apart, p.y - fade * 0.12, p.z, tilt, s);
      movers.place(starchPart[1], p.x + apart, p.y - fade * 0.12, p.z, tilt, s);
      grips.starch.position.set(p.x, p.y - 0.04, p.z);
    },
    setProtein(p, tilt) {
      movers.place(proteinPart, p.x, p.y, p.z, tilt);
      grips.protein.position.set(p.x, p.y - 0.04, p.z);
    },
    setPlunger: (down) => movers.place(plungerPart, PLUNGER.x, PLUNGER.y - down * 0.03, CARRY_Z),
    draw,
    toWorld(local, out) {
      object.updateWorldMatrix(true, false);
      return out.copy(local).applyMatrix4(object.matrixWorld);
    },
    reset: () => rest(),
    setLive: (on) => movers.setGlow(on),
  };

  // as it stands before anyone touches it
  const at = new THREE.Vector3();
  const blank = (n: number): (Iodine | null)[] => Array.from({ length: n + 1 }, () => null);
  function rest(): void {
    for (const t of ['cold', 'warm', 'hot'] as Tube[]) rig.setTube(t, rig.tubeHome(t, false, at));
    rig.setDropper(rig.dropperHome(at), false);
    rig.setStarch(rig.pieceHome('starch', at), 0, 0, 0);
    rig.setProtein(rig.pieceHome('protein', at), 0);
    rig.setPlunger(0);
    draw({ started: false, minute: 0, stopped: false, minuteMoved: 0, stoppedMoved: false, tile: { cold: blank(ENZYME.end), warm: blank(ENZYME.end), hot: blank(ENZYME.end) }, tileMoved: null, note: '', digested: 0 });
  }
  rest();

  return {
    object,
    rig,
    // the game slides the picture up so that the target sits in the middle of the space above the panel
    shot: { position: [0, 1.78, 3.0], target: [0, 1.78, -0.5], fov: 58 },
    dispose() {
      movers.dispose();
      screen.dispose();
      unseen.dispose();
      for (const o of Object.values(grips)) (o as THREE.Mesh).geometry.dispose();
    },
  };
}
