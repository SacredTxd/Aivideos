// A bench for an experiment that is worked with the hands: a table with a board behind it, one mesh of parts that move,
// a second one of glass, unseen boxes for the hand to find, and a screen on the board on which a simulation can draw
// what is too small to be seen. The dental corner of the Body hall and the food stand at the fun fair are built with it;
// the hands' side of it is in src/stations/bench.ts.
import * as THREE from 'three';
import { boxCollider } from '../core/geo';
import { fitText } from '../core/lettering';
import type { Exhibit } from '../core/types';
import { grip, Puppet, type Piece } from './body/puppet';
import { BODY, FONT } from './campus/base/signs';
import type { ExhibitKit } from './hall';

export type { Piece };
type C2 = CanvasRenderingContext2D;
export type Paint = (c: C2, w: number, h: number) => void;

export interface Screen {
  /** its middle and its size, on the board */
  x: number;
  y: number;
  w: number;
  h: number;
  z?: number;
  /** pixels for each metre */
  px?: number;
}

export interface BenchSpec {
  name: string;
  width: number;
  depth: number;
  /** height of the table's top */
  top: number;
  colour: number;
  board: { high: number; colour: number; title: string; w?: number };
  /** the parts that move, each about its own origin */
  parts: Record<string, Piece[]>;
  /** the ones that are of glass or water */
  glass?: Record<string, Piece[]>;
  /** boxes that follow parts, for the hand: width, height, depth */
  grips?: Record<string, [number, number, number]>;
  /** where the board's screen is, and what it shows while nobody is at the bench */
  screen?: Screen & { idle: Paint };
  shot: Exhibit['shot'];
  roughness?: number;
}

export class BenchRig {
  readonly grips: Record<string, THREE.Mesh> = {};
  readonly up = new THREE.Vector3(0, 1, 0);
  readonly front = new THREE.Vector3(0, 0, 1);
  readonly right = new THREE.Vector3(1, 0, 0);
  private canvas: HTMLCanvasElement | null = null;
  private texture: THREE.CanvasTexture | null = null;
  private picture: THREE.Mesh | null = null;

  constructor(readonly root: THREE.Object3D, readonly works: Puppet, readonly glass: Puppet | null, private readonly material: THREE.MeshStandardMaterial, private readonly screen: Screen | null) {}

  toWorld(v: THREE.Vector3): THREE.Vector3 {
    this.root.updateWorldMatrix(true, false);
    return v.applyMatrix4(this.root.matrixWorld);
  }
  toLocal(v: THREE.Vector3): THREE.Vector3 {
    this.root.updateWorldMatrix(true, false);
    return this.root.worldToLocal(v);
  }
  /** the experiment begins or ends: the parts brighten a little, and the screen comes on */
  setLive(on: boolean): void {
    this.material.emissive.setHex(on ? 0x0c0a08 : 0x000000);
    this.root.updateWorldMatrix(true, false);
    this.up.set(0, 1, 0).transformDirection(this.root.matrixWorld);
    this.front.set(0, 0, 1).transformDirection(this.root.matrixWorld);
    this.right.set(1, 0, 0).transformDirection(this.root.matrixWorld);
    const s = this.screen;
    if (!s || on === !!this.picture) return;
    if (!on) {
      this.picture!.removeFromParent();
      this.picture!.geometry.dispose();
      (this.picture!.material as THREE.Material).dispose();
      this.texture!.dispose();
      this.picture = this.texture = this.canvas = null;
      return;
    }
    const px = s.px ?? 560;
    this.canvas = document.createElement('canvas');
    this.canvas.width = Math.round(s.w * px);
    this.canvas.height = Math.round(s.h * px);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.picture = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false }));
    this.picture.position.set(s.x, s.y, (s.z ?? 0) + 0.008);
    this.root.add(this.picture);
  }
  /** draw on the screen; nothing happens while the experiment is not running */
  draw(paint: Paint): void {
    if (!this.canvas || !this.texture) return;
    const c = this.canvas.getContext('2d')!;
    c.save();
    paint(c, this.canvas.width, this.canvas.height);
    c.restore();
    this.texture.needsUpdate = true;
  }
  /** move a hand's box to a place in the bench's own space */
  grip(id: string, x: number, y: number, z: number): void {
    this.grips[id].position.set(x, y, z);
  }
  dispose(): void {
    this.setLive(false);
    this.works.dispose();
    this.glass?.dispose();
    for (const g of Object.values(this.grips)) {
      g.geometry.dispose();
      (g.material as THREE.Material).dispose();
    }
  }
}

/** The still parts go into the hall's batches, the moving ones into the exhibit's own mesh. Its origin is on the floor under the table's middle; the visitor stands on the +z side. */
export function buildBench(kit: ExhibitKit, s: BenchSpec): { object: THREE.Group; rig: BenchRig; board: number; exhibit(): Exhibit<BenchRig> } {
  const { width: w, depth: d, top } = s;
  const back = -d / 2 - 0.03;
  const bw = s.board.w ?? w;
  // the table: a plinth set back a little, a band in the bench's colour, and the top
  kit.paint.box(w - 0.12, 0.08, d - 0.12, 0, 0.04, 0, 0x2f3944);
  kit.paint.box(w - 0.06, top - 0.13, d - 0.06, 0, 0.08 + (top - 0.13) / 2, 0, 0xf1f3f2);
  kit.paint.box(w - 0.04, 0.1, d - 0.04, 0, top - 0.12, 0, s.colour);
  kit.paint.box(w, 0.05, d, 0, top - 0.025, 0, 0xdfe5e6);
  // the board behind it, on two posts, with the bench's name along the top
  kit.paint.box(bw, s.board.high - top + 0.06, 0.05, 0, (top + s.board.high) / 2 - 0.03, back - 0.03, s.board.colour);
  kit.paint.box(bw + 0.04, 0.03, 0.07, 0, s.board.high + 0.015, back - 0.03, s.colour);
  for (const x of [-1, 1]) kit.steel.box(0.05, top, 0.05, x * (bw / 2 - 0.08), top / 2, back - 0.03, 0x8c949e);
  plate(kit, s.board.title, 0, s.board.high - 0.05, back, bw - 0.1, 0.075);
  kit.colliders.push(boxCollider(0, s.board.high / 2, -0.02, Math.max(w, bw), s.board.high, d + 0.08));

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: s.roughness ?? 0.42, envMapIntensity: 0.8, side: THREE.DoubleSide });
  const works = new Puppet(`${s.name}-works`, s.parts, material);
  works.mesh.castShadow = true;
  const object = new THREE.Group();
  object.add(works.mesh);
  let glass: Puppet | null = null;
  if (s.glass) {
    glass = new Puppet(`${s.name}-glass`, s.glass, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, envMapIntensity: 1.2, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
    glass.mesh.renderOrder = 2;
    object.add(glass.mesh);
  }
  if (s.screen) {
    const v = s.screen;
    kit.paint.box(v.w + 0.03, v.h + 0.03, 0.02, v.x, v.y, back + 0.002, 0x26323c);
    v.z = back + 0.014;
    kit.plates.add(v.w, v.h, [v.x, v.y, v.z], v.idle, { px: v.px ? Math.min(v.px, 480) : 480 });
  }
  const rig = new BenchRig(object, works, glass, material, s.screen ?? null);
  for (const [id, size] of Object.entries(s.grips ?? {})) {
    const g = grip(...size);
    rig.grips[id] = g;
    object.add(g);
  }
  return { object, rig, board: back, exhibit: () => ({ object, rig, shot: s.shot, dispose: () => rig.dispose() }) };
}

/** A line of lettering on the board, or anywhere that faces the visitor. */
export function plate(kit: ExhibitKit, text: string, x: number, y: number, z: number, w: number, h: number, colour = '#ffffff', o: { px?: number; ground?: string; font?: string } = {}): void {
  kit.plates.add(w, h, [x, y, z + 0.006], (c, W, H) => {
    if (o.ground) {
      c.fillStyle = o.ground;
      c.fillRect(0, 0, W, H);
    }
    c.fillStyle = colour;
    c.font = `700 ${H * 0.74}px ${o.font ?? FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    fitText(c, text, W / 2, H * 0.54, W * 0.96);
  }, { px: o.px ?? 420 });
}

/* ---- drawing on a screen ---- */

export const INK = '#14213a';
export function sheet(c: C2, w: number, h: number, colour = '#fbfaf5'): void {
  c.fillStyle = colour;
  c.fillRect(0, 0, w, h);
}
/** text of `size` pixels; the middle of the line at y */
export function write(c: C2, text: string, x: number, y: number, size: number, o: { colour?: string; align?: CanvasTextAlign; bold?: boolean; max?: number } = {}): void {
  c.fillStyle = o.colour ?? INK;
  c.font = `${o.bold === false ? 500 : 700} ${size}px ${BODY}`;
  c.textAlign = o.align ?? 'left';
  c.textBaseline = 'middle';
  fitText(c, text, x, y, o.max);
}
export function ball(c: C2, x: number, y: number, r: number, colour: string, edge = 'rgba(20,33,58,0.35)'): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = colour;
  c.fill();
  c.lineWidth = Math.max(1, r * 0.12);
  c.strokeStyle = edge;
  c.stroke();
}
