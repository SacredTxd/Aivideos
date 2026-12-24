// A part of the museum seen from far off, drawn as one mesh. Close to, a hall's shell is a handful of
// batches, one for each material (stone, paint, steel, glass, slabs …), and each batch is one draw call.
// With nine parts in one connected place those calls add up while most of the parts are small in the
// picture. So when the student is well away from a part, its plain surfaces are baked into a single mesh
// that carries each surface's colour, roughness and metalness in its vertices, and the batches themselves
// are left out. Nothing is loaded or swapped: the same walls stand in the same place.
//
// Only what can be baked faithfully is: lit, opaque surfaces whose texture (if any) is a tiling one, which
// is replaced by its mean colour. Anything with a picture on it (name plates, painted signs), anything that
// glows, sways, moves or lets light through stays as it is and is drawn beside the baked mesh.
import * as THREE from 'three';
import { coarse } from './coarse';
import { tiled } from './tiles';

/** A layer no camera draws: where the batches wait while the baked mesh stands in for them. */
const UNSEEN = 31;

/** The mean colour of a texture in linear light. */
export interface Tone {
  r: number;
  g: number;
  b: number;
}

const WHITE: Tone = { r: 1, g: 1, b: 1 };
const tones = new WeakMap<THREE.Texture, Tone | null>();
const _c = new THREE.Color();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _nm = new THREE.Matrix3();

/**
 * The mean colour of a tiling surface texture, or null for one that does not tile (a picture, a sheet of
 * name plates) or cannot be read.
 */
export function meanOf(tex: THREE.Texture): Tone | null {
  if (tones.has(tex)) return tones.get(tex)!;
  let tone: Tone | null = null;
  const tiles = tex.wrapS === THREE.RepeatWrapping && tex.wrapT === THREE.RepeatWrapping;
  // (asking a painted texture for its picture has it painted, so only one that tiles is asked)
  const img = tiles ? (tex.image as (CanvasImageSource & { width: number; height: number }) | { data: ArrayLike<number>; width: number; height: number } | null) : null;
  if (img && typeof document !== 'undefined') {
    try {
      let data: ArrayLike<number> | null = null;
      if ('data' in img && img.data) {
        if (img.data instanceof Uint8Array || img.data instanceof Uint8ClampedArray) data = img.data;
      } else {
        const N = 32;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = N;
        const c = canvas.getContext('2d', { willReadFrequently: true });
        if (c) {
          c.drawImage(img as CanvasImageSource, 0, 0, N, N);
          data = c.getImageData(0, 0, N, N).data;
        }
      }
      if (data && data.length >= 4) {
        const srgb = tex.colorSpace === THREE.SRGBColorSpace;
        let r = 0;
        let g = 0;
        let b = 0;
        const n = Math.floor(data.length / 4);
        for (let i = 0; i < n; i++) {
          _c.setRGB(data[i * 4] / 255, data[i * 4 + 1] / 255, data[i * 4 + 2] / 255, srgb ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace);
          r += _c.r;
          g += _c.g;
          b += _c.b;
        }
        tone = { r: r / n, g: g / n, b: b / n };
      }
    } catch {
      tone = null;
    }
  }
  tones.set(tex, tone);
  return tone;
}

const custom = (m: THREE.Material): boolean => Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') || Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey');

/** Can this mesh be baked as it is? If so, the mean colour of its texture (white for none). */
export function bakeable(o: THREE.Object3D, toneOf: (t: THREE.Texture) => Tone | null = meanOf): Tone | null {
  const m = o as THREE.Mesh;
  if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || (m as unknown as THREE.BatchedMesh).isBatchedMesh) return null;
  if (m.userData.live || m.userData.farShell || m.layers.mask !== 1) return null;
  const mat = m.material as THREE.MeshStandardMaterial;
  if (Array.isArray(mat) || !mat.isMeshStandardMaterial || custom(mat)) return null;
  if (mat.transparent || mat.alphaTest > 0 || mat.wireframe || mat.alphaMap || mat.displacementMap || !mat.depthWrite) return null;
  if ((mat as unknown as THREE.MeshPhysicalMaterial).transmission > 0) return null;
  // a lamp that comes on at night keeps its own surface (lit windows are let go, like any faint glow)
  if (mat.userData.glows && !mat.emissiveMap) return null;
  // a surface that glows of itself would go dark (a faint glow behind glass is let go)
  if (mat.emissiveIntensity * Math.max(mat.emissive.r, mat.emissive.g, mat.emissive.b) > 0.3) return null;
  const g = m.geometry;
  if (!g.attributes.position || !g.attributes.normal || g.morphAttributes.position) return null;
  return mat.map ? toneOf(mat.map) : WHITE;
}

interface Piece {
  mesh: THREE.Mesh;
  tone: Tone;
}

/**
 * Bake meshes into one geometry in the space of `space` (an object whose world matrix is up to date):
 * position, normal, a colour that is the vertex colour times the material's colour times the tone of its
 * texture, and `pbr` = (roughness, metalness). Sources are left untouched.
 */
export function bake(pieces: Piece[], space: THREE.Object3D): THREE.BufferGeometry {
  let count = 0;
  let indices = 0;
  for (const { mesh } of pieces) {
    const g = mesh.geometry;
    count += g.attributes.position.count;
    indices += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(count * 3);
  const nor = new Int8Array(count * 3);
  const col = new Uint16Array(count * 3);
  const pbr = new Uint8Array(count * 2);
  const idx = new Uint32Array(indices);
  const inv = new THREE.Matrix4().copy(space.matrixWorld).invert();
  let v = 0;
  let k = 0;
  for (const { mesh, tone } of pieces) {
    const g = mesh.geometry;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const c = mat.vertexColors ? g.attributes.color : undefined;
    _m.multiplyMatrices(inv, mesh.matrixWorld);
    _nm.getNormalMatrix(_m);
    const flip = _m.determinant() < 0;
    const rough = Math.round(THREE.MathUtils.clamp(mat.roughness, 0, 1) * 255);
    const metal = Math.round(THREE.MathUtils.clamp(mat.metalness, 0, 1) * 255);
    const r = mat.color.r * tone.r;
    const gr = mat.color.g * tone.g;
    const b = mat.color.b * tone.b;
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(_m);
      pos[(v + i) * 3] = _v.x;
      pos[(v + i) * 3 + 1] = _v.y;
      pos[(v + i) * 3 + 2] = _v.z;
      _n.fromBufferAttribute(n, i).applyMatrix3(_nm).normalize();
      nor[(v + i) * 3] = Math.round(_n.x * 127);
      nor[(v + i) * 3 + 1] = Math.round(_n.y * 127);
      nor[(v + i) * 3 + 2] = Math.round(_n.z * 127);
      col[(v + i) * 3] = Math.round(THREE.MathUtils.clamp(r * (c ? c.getX(i) : 1), 0, 1) * 65535);
      col[(v + i) * 3 + 1] = Math.round(THREE.MathUtils.clamp(gr * (c ? c.getY(i) : 1), 0, 1) * 65535);
      col[(v + i) * 3 + 2] = Math.round(THREE.MathUtils.clamp(b * (c ? c.getZ(i) : 1), 0, 1) * 65535);
      pbr[(v + i) * 2] = rough;
      pbr[(v + i) * 2 + 1] = metal;
    }
    const n3 = g.index ? g.index.count : p.count;
    for (let i = 0; i + 2 < n3; i += 3) {
      const a = v + (g.index ? g.index.getX(i) : i);
      const b2 = v + (g.index ? g.index.getX(i + 1) : i + 1);
      const c2 = v + (g.index ? g.index.getX(i + 2) : i + 2);
      idx[k++] = a;
      idx[k++] = flip ? c2 : b2;
      idx[k++] = flip ? b2 : c2;
    }
    v += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
  out.setAttribute('pbr', new THREE.BufferAttribute(pbr, 2, true));
  out.setIndex(new THREE.BufferAttribute(k === idx.length ? idx : idx.slice(0, k), 1));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

/** The one material every baked mesh is drawn with: roughness and metalness come from the vertices. */
function farMaterial(side: THREE.Side): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 pbr;\nvarying vec2 vPbr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = pbr;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPbr;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vPbr.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vPbr.y;');
  };
  m.customProgramCacheKey = () => 'far-shell';
  return m;
}

const materials = new Map<THREE.Side, THREE.MeshStandardMaterial>();
const materialFor = (side: THREE.Side): THREE.MeshStandardMaterial => {
  let m = materials.get(side);
  if (!m) materials.set(side, (m = farMaterial(side)));
  return m;
};

/** True if the object and everything above it, up to but not including `root`, is set to be drawn. */
function shownUnder(o: THREE.Object3D, root: THREE.Object3D): boolean {
  for (let x: THREE.Object3D | null = o; x && x !== root; x = x.parent) if (!x.visible) return false;
  return true;
}

interface Source {
  mesh: THREE.Mesh;
  tone: Tone;
  /** was baked into the mesh that stands now */
  baked: boolean;
  /** where it stood when it was baked */
  at: Float32Array;
}

/** The far view of one shell. `set(true)` each frame the part is far off and drawn, `set(false)` otherwise. */
export class FarShell {
  private sources: Source[] | null = null;
  private stand: THREE.BatchedMesh[] = [];
  private far = false;
  private done = false;
  private since = 0;

  /** the side in metres of the small cubes the baked mesh is simplified on (see coarse.ts); 0 keeps every point */
  cell = 0;

  constructor(private shell: THREE.Object3D, private name: string) {}

  set(far: boolean, now = 0): void {
    if (!far) {
      if (this.far) this.show(false);
      return;
    }
    if (!this.sources) this.collect();
    const sources = this.sources!;
    // has anything been shown, hidden or moved since the bake? (a part may thin itself out with distance, and a thing that moves cannot be baked)
    let stale = !this.done;
    if (!stale && (!this.far || now - this.since > 0.5)) {
      this.since = now;
      for (const s of sources) {
        const on = shownUnder(s.mesh, this.shell);
        if (on !== s.baked) stale = true;
        else if (on && moved(s)) {
          s.mesh.userData.live = true;
          stale = true;
        }
      }
      if (stale) {
        this.sources = sources.filter((s) => {
          if (!s.mesh.userData.live) return true;
          s.mesh.layers.set(0);
          return false;
        });
      }
    }
    if (stale) {
      this.rebake();
      this.done = true;
      this.since = now;
    }
    if (!this.far) this.show(true);
  }

  /** Forget the bake: after a change of quality, or anything else that may rebuild the shell. */
  reset(): void {
    this.show(false);
    this.clear();
    this.sources = null;
    this.done = false;
  }

  dispose(): void {
    this.reset();
  }

  private collect(): void {
    const list: Source[] = [];
    this.shell.updateWorldMatrix(true, true);
    this.shell.traverse((o) => {
      const tone = bakeable(o);
      if (tone) list.push({ mesh: o as THREE.Mesh, tone, baked: false, at: new Float32Array(16) });
    });
    this.sources = list;
  }

  private clear(): void {
    for (const m of this.stand) {
      m.removeFromParent();
      m.dispose();
    }
    this.stand = [];
  }

  private rebake(): void {
    this.clear();
    this.shell.updateWorldMatrix(true, true);
    const bySide = new Map<THREE.Side, Piece[]>();
    for (const s of this.sources!) {
      s.baked = shownUnder(s.mesh, this.shell);
      if (!s.baked) continue;
      s.mesh.matrixWorld.toArray(s.at);
      const side = (s.mesh.material as THREE.Material).side;
      let list = bySide.get(side);
      if (!list) bySide.set(side, (list = []));
      list.push({ mesh: s.mesh, tone: s.tone });
    }
    for (const [side, pieces] of bySide) {
      // one draw call still, but only for the tiles of it that are in view
      const baked = bake(pieces, this.shell);
      const whole = new THREE.Mesh(this.cell ? coarse(baked, this.cell) : baked, materialFor(side));
      baked.dispose();
      const { mesh } = tiled(whole);
      whole.geometry.dispose();
      mesh.name = `${this.name}-far-shell`;
      mesh.userData.farShell = true;
      mesh.visible = this.far;
      this.shell.add(mesh);
      mesh.updateMatrixWorld(true);
      this.stand.push(mesh);
    }
  }

  private show(far: boolean): void {
    this.far = far;
    for (const s of this.sources ?? []) s.mesh.layers.set(far ? UNSEEN : 0);
    for (const m of this.stand) m.visible = far;
  }
}

function moved(s: Source): boolean {
  const e = s.mesh.matrixWorld.elements;
  for (let i = 0; i < 16; i++) if (Math.abs(e[i] - s.at[i]) > 1e-4) return true;
  return false;
}
