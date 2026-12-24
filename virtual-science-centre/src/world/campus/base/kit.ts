// Shared tools for the campus base: batches that merge many pieces into one mesh, world-scale UVs,
// scatter noise, cut-out textures and the foliage material.
import * as THREE from 'three';
import { place } from '../../../core/geo';
import type { Ctx } from '../../../core/types';
import { swayMaterial, type SwayOptions } from '../../wind';

export type Colour = THREE.ColorRepresentation;

const _c = new THREE.Color();
const _v = new THREE.Vector3();

/** World-scale UVs chosen by the face normal (box mapping). scale = metres per texture tile. */
export function boxUV(g: THREE.BufferGeometry, scale = 1, turn = false): void {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    let u: number;
    let v: number;
    if (ay >= ax && ay >= az) {
      u = p.getX(i);
      v = p.getZ(i);
    } else if (ax >= az) {
      u = p.getZ(i);
      v = p.getY(i);
    } else {
      u = p.getX(i);
      v = p.getY(i);
    }
    uv[i * 2] = (turn ? v : u) / scale;
    uv[i * 2 + 1] = (turn ? u : v) / scale;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Stretch a geometry's own UVs. */
export function scaleUV<T extends THREE.BufferGeometry>(g: T, su: number, sv: number, ou = 0, ov = 0): T {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su + ou, uv.getY(i) * sv + ov);
  return g;
}

export type Shade = (p: THREE.Vector3, c: THREE.Color) => void;

/** Collects placed pieces that share one material and merges them into a single mesh (one draw call). */
export class Batch {
  private pos: number[] = [];
  private nor: number[] = [];
  private uvs: number[] = [];
  private col: number[] = [];
  /** When set, every piece added is moved by this first (to build a group at an angle). */
  xf: THREE.Matrix4 | null = null;

  constructor(readonly name: string, readonly material: THREE.Material, private o: { cast?: boolean; receive?: boolean; uvScale?: number } = {}) {}

  /**
   * Add a geometry that is already in its world position. colour tints every vertex; shade can vary it per vertex.
   * uv: 'box' maps by world position, 'turn' is the same turned a quarter (for grain), 'keep' uses the geometry's own.
   */
  add(geo: THREE.BufferGeometry, colour: Colour = 0xffffff, uv: 'box' | 'turn' | 'keep' = 'box', shade?: Shade): this {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (uv !== 'keep' || !g.attributes.uv) boxUV(g, this.o.uvScale ?? 1, uv === 'turn');
    if (this.xf) g.applyMatrix4(this.xf);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      this.uvs.push(t.getX(i), t.getY(i));
      _c.set(colour);
      if (shade) shade(_v.fromBufferAttribute(p, i), _c);
      this.col.push(_c.r, _c.g, _c.b);
    }
    return this;
  }

  box(w: number, h: number, d: number, x: number, y: number, z: number, colour: Colour = 0xffffff, ry = 0, uv: 'box' | 'turn' | 'keep' = 'box'): this {
    return this.add(place(new THREE.BoxGeometry(w, h, d), x, y, z, 0, ry, 0), colour, uv);
  }

  /** Upright cylinder with its base at y. */
  cyl(rTop: number, rBottom: number, h: number, x: number, y: number, z: number, colour: Colour = 0xffffff, sides = 10): this {
    return this.add(place(new THREE.CylinderGeometry(rTop, rBottom, h, sides, 1), x, y + h / 2, z), colour);
  }

  /** Square bar from one point to another. */
  beam(a: [number, number, number], b: [number, number, number], thick: number, colour: Colour = 0xffffff): this {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    const g = new THREE.BoxGeometry(thick, len, thick);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return this.add(g, colour);
  }

  get triangles(): number {
    return this.pos.length / 9;
  }

  /** how many vertices have been added so far: where the next piece will start */
  get vertices(): number {
    return this.pos.length / 3;
  }

  build(): THREE.Mesh | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const mesh = new THREE.Mesh(g, this.material);
    mesh.name = this.name;
    mesh.castShadow = this.o.cast ?? true;
    mesh.receiveShadow = this.o.receive ?? true;
    this.pos = this.nor = this.uvs = this.col = [];
    return mesh;
  }
}

/** Smooth 2D value noise in 0..1, a few octaves. For scattering plants and tinting large surfaces. */
export function makeNoise(seed: number): (x: number, y: number, oct?: number) => number {
  const hash = (ix: number, iy: number): number => {
    let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const one = (x: number, y: number): number => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const tx = x - x0;
    const ty = y - y0;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const a = hash(x0, y0);
    const b = hash(x0 + 1, y0);
    const c = hash(x0, y0 + 1);
    const d = hash(x0 + 1, y0 + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  return (x, y, oct = 3) => {
    let sum = 0;
    let amp = 1;
    let tot = 0;
    let f = 1;
    for (let o = 0; o < oct; o++) {
      sum += one(x * f + o * 17.3, y * f - o * 9.1) * amp;
      tot += amp;
      amp *= 0.5;
      f *= 2;
    }
    return sum / tot;
  };
}

/**
 * A texture with see-through parts for leaves and blades. Empty texels keep a leaf colour (bleed) under
 * zero alpha, so filtered edges do not go dark.
 */
export function cutoutTex(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, bleed: [number, number, number]): THREE.DataTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d')!;
  draw(c, w, h);
  const src = c.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const si = (y * w + x) * 4;
      const di = ((h - 1 - y) * w + x) * 4; // flipped, to match canvas textures
      const a = src[si + 3];
      if (a < 24) {
        out[di] = bleed[0];
        out[di + 1] = bleed[1];
        out[di + 2] = bleed[2];
        out[di + 3] = 0;
      } else {
        out[di] = src[si];
        out[di + 1] = src[si + 1];
        out[di + 2] = src[si + 2];
        out[di + 3] = a;
      }
    }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/**
 * Material for leaf and grass cards: cut-out, two-sided, lit as one soft volume instead of as flat cards.
 * normal 'up' lights every card like the ground; 'attr' reads a per-instance direction from the aN attribute.
 */
export function foliageMaterial(ctx: Ctx, map: THREE.Texture, o: { normal: 'up' | 'attr'; sway?: SwayOptions; roughness?: number; alphaTest?: number }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: o.alphaTest ?? 0.4, side: THREE.DoubleSide, roughness: o.roughness ?? 0.85, metalness: 0 });
  const attr = o.normal === 'attr';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${attr ? 'attribute vec3 aN;' : ''}`)
      .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>\ntransformedNormal = normalMatrix * ${attr ? 'aN' : 'vec3(0.0, 1.0, 0.0)'};`);
    // both faces of a card take the same light
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  m.customProgramCacheKey = () => `foliage:${o.normal}`;
  if (o.sway) swayMaterial(m, ctx, o.sway);
  return m;
}

/** One placed copy for an instanced mesh. */
export interface Inst {
  m: THREE.Matrix4;
  c: THREE.Color;
  /** lighting direction for canopy cards */
  n?: THREE.Vector3;
}

/** Build an instanced mesh from a list of copies, in a shuffled order so a lower count thins it evenly. */
export function instanced(name: string, geo: THREE.BufferGeometry, mat: THREE.Material, list: Inst[], rnd: () => number, o: { cast?: boolean; receive?: boolean; normals?: boolean } = {}): THREE.InstancedMesh {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
  mesh.name = name;
  mesh.count = list.length;
  if (o.normals) {
    const a = new Float32Array(Math.max(1, list.length) * 3);
    list.forEach((it, i) => {
      const n = it.n ?? _v.set(0, 1, 0);
      a[i * 3] = n.x;
      a[i * 3 + 1] = n.y;
      a[i * 3 + 2] = n.z;
    });
    geo.setAttribute('aN', new THREE.InstancedBufferAttribute(a, 3));
  }
  list.forEach((it, i) => {
    mesh.setMatrixAt(i, it.m);
    mesh.setColorAt(i, it.c);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = o.cast ?? false;
  mesh.receiveShadow = o.receive ?? true;
  mesh.frustumCulled = false;
  mesh.userData.full = list.length;
  return mesh;
}

/** Everything the base builders share. */
export interface Kit {
  ctx: Ctx;
  rnd: () => number;
  noise: (x: number, z: number, oct?: number) => number;
  /** ground height outside the walkable area (0 inside it) */
  heightAt: (x: number, z: number) => number;
  colliders: THREE.BufferGeometry[];
  stone: Batch;
  timber: Batch;
  steel: Batch;
  paint: Batch;
  glass: Batch;
  signs: Batch;
  leaf: Batch;
  /** the same leaves with fewer, larger faces, drawn in their place at low quality; left out by a kit that has only the one set */
  leafLow?: Batch;
  bark: Batch;
  slabs: Batch;
  pavers: Batch;
  water: Batch;
  /** lamp glass: plain by day, lit at night */
  lamp: Batch;
  /** where each lamp-post's light hangs (see LampPosts in world/night.ts) */
  posts: THREE.Vector3[];
  cards: Inst[];
  fronds: Inst[];
  grass: Inst[];
  flowers: Inst[];
}
