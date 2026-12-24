// Tools every hall is built with: batches that share the museum's materials, printed plates on one texture,
// boundary walls, and the placing of exhibits at their anchors.
import * as THREE from 'three';
import { boxCollider, cylinderCollider } from '../core/geo';
import type { Anchor, Area, CameraShot, Ctx, Exhibit, HallId, Quality, ViewInfo } from '../core/types';
import { Batch } from './campus/base/kit';
import type { Materials } from './campus/base/materials';
import type { Lid } from './lid';

/** What a hall builder is handed: the shared services and the museum's one set of materials. */
export interface HallCtx {
  ctx: Ctx;
  mats: Materials;
  /** the roof of the Chinese medicine hall, which is drawn with the campus */
  tcmRoof?: Lid;
}

/**
 * Printed plates: labels, scales and dial faces, all on one texture and drawn as one mesh.
 * Leave pixels clear to cut a plate to a shape (a round dial).
 */
export class Plates {
  /** When set, every plate added is moved by this first (an exhibit being built at its anchor). */
  xf: THREE.Matrix4 | null = null;
  private canvas = document.createElement('canvas');
  private c: CanvasRenderingContext2D;
  private x = 0;
  private y = 0;
  private row = 0;
  /** how tall the texture is now: it grows when a hall has more plates than fit */
  private tall: number;
  private pos: number[] = [];
  private nor: number[] = [];
  private uvs: number[] = [];

  constructor(readonly name: string, private size = 2048) {
    this.canvas.width = this.canvas.height = this.tall = size;
    this.c = this.canvas.getContext('2d')!;
  }

  /**
   * Add a plate `width` x `height` metres, centred at `at`, facing +z before the turns (rx tips it back, then ry
   * turns it). `draw` paints it on a canvas w x h pixels, at about `px` pixels per metre (420 if left out).
   */
  add(width: number, height: number, at: [number, number, number], draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, o: { ry?: number; rx?: number; px?: number } = {}): void {
    const px = o.px ?? 420;
    const w = Math.min(this.size, Math.max(8, Math.ceil(width * px)));
    const h = Math.min(this.size, Math.max(8, Math.ceil(height * px)));
    if (this.x + w > this.size) {
      this.x = 0;
      this.y += this.row + 2;
      this.row = 0;
    }
    if (this.y + h > this.tall && !this.grow(this.y + h)) {
      console.warn(`The plate texture of ${this.name} is full; a plate was left blank`);
      return;
    }
    const c = this.c;
    c.save();
    c.translate(this.x, this.y);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    draw(c, w, h);
    c.restore();
    const e = 1;
    const u0 = (this.x + e) / this.size;
    const u1 = (this.x + w - e) / this.size;
    // up the texture in pixels for now: the plates' final v is worked out in build(), when its height is known
    const v0 = this.y + h - e;
    const v1 = this.y + e;
    this.x += w + 2;
    this.row = Math.max(this.row, h);

    const g = new THREE.PlaneGeometry(width, height).toNonIndexed();
    if (o.rx) g.rotateX(o.rx);
    if (o.ry) g.rotateY(o.ry);
    g.translate(...at);
    if (this.xf) g.applyMatrix4(this.xf);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      this.uvs.push(u0 + t.getX(i) * (u1 - u0), v0 + t.getY(i) * (v1 - v0));
    }
    g.dispose();
  }

  /** Make the texture taller, keeping what is painted on it. False when it is as tall as it may be. */
  private grow(needed: number): boolean {
    const tall = Math.ceil(needed / 512) * 512;
    if (tall > 4096) return false;
    const painted = document.createElement('canvas');
    painted.width = this.size;
    painted.height = this.tall;
    painted.getContext('2d')!.drawImage(this.canvas, 0, 0);
    this.canvas.height = this.tall = tall;
    this.c.drawImage(painted, 0, 0);
    return true;
  }

  build(): THREE.Mesh | null {
    if (!this.pos.length) return null;
    for (let i = 1; i < this.uvs.length; i += 2) this.uvs[i] = 1 - this.uvs[i] / this.tall;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    const map = new THREE.CanvasTexture(this.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.6, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    mesh.name = this.name;
    mesh.receiveShadow = true;
    this.pos = this.nor = this.uvs = [];
    return mesh;
  }
}

/** One batch per shared material, and the plates. Each becomes a single draw call. */
export interface Batches {
  stone: Batch;
  timber: Batch;
  steel: Batch;
  paint: Batch;
  glass: Batch;
  slabs: Batch;
  pavers: Batch;
  /** lamp glass and anything else that is plain by day and shines at night; casts no shadow */
  lamp: Batch;
  plates: Plates;
}

/** cast: false for anything under a roof, where the sun's shadow map never reaches. */
export function makeBatches(mats: Materials, name: string, o: { cast?: boolean } = {}): Batches {
  const cast = o.cast ?? true;
  return {
    stone: new Batch(`${name}-stone`, mats.stone, { uvScale: 2, cast }),
    timber: new Batch(`${name}-timber`, mats.timber, { uvScale: 1.2, cast }),
    steel: new Batch(`${name}-steel`, mats.steel, { uvScale: 2, cast }),
    paint: new Batch(`${name}-paint`, mats.paint, { uvScale: 2.6, cast }),
    glass: new Batch(`${name}-glass`, mats.glass, { cast: false }),
    slabs: new Batch(`${name}-slabs`, mats.slabs, { cast: false, uvScale: 2.4 }),
    pavers: new Batch(`${name}-pavers`, mats.pavers, { cast: false, uvScale: 1.92 }),
    lamp: new Batch(`${name}-lamp`, mats.lamp, { cast: false }),
    plates: new Plates(`${name}-plates`),
  };
}

/** Merge each batch into its mesh and add the meshes to a group. Call once, after everything has been added. */
export function addBatches(b: Batches, into: THREE.Object3D): void {
  for (const batch of [b.slabs, b.pavers, b.stone, b.timber, b.steel, b.paint, b.glass, b.lamp, b.plates]) {
    const mesh = batch.build();
    if (mesh) into.add(mesh);
  }
}

/** A lamp-post like those on the campus, for a part's open ground. It leans the way `yaw` faces, and its light is added to `posts` (see Zone.posts). */
export function lampPost(b: Batches, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[], x: number, z: number, yaw: number, y = 0): void {
  const dark = 0x262a30;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  b.steel.cyl(0.09, 0.11, 0.35, x, y, z, dark, 10);
  b.steel.cyl(0.045, 0.06, 4.3, x, y + 0.3, z, dark, 8);
  b.steel.beam([x, y + 4.55, z], [x + sin * 0.85, y + 4.72, z + cos * 0.85], 0.05, dark);
  b.steel.box(0.2, 0.07, 0.56, x + sin * 0.95, y + 4.7, z + cos * 0.95, dark, yaw);
  b.lamp.box(0.15, 0.02, 0.44, x + sin * 0.95, y + 4.66, z + cos * 0.95, 0xf2efe6, yaw);
  colliders.push(cylinderCollider(x, z, 0.1, 3));
  posts.push(new THREE.Vector3(x + sin * 0.95, y + 4.4, z + cos * 0.95));
}

/**
 * Unseen walls round an area, 4 m high, so the student cannot leave the museum. `gaps` leaves a side open
 * between two coordinates (z for the east and west sides, x for the north and south sides).
 */
export function boundary(area: Area, gaps: { side: 'n' | 's' | 'e' | 'w'; from: number; to: number }[] = []): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const run = (side: 'n' | 's' | 'e' | 'w', a: number, b: number) => {
    if (b - a < 0.05) return;
    if (side === 'n' || side === 's') out.push(boxCollider((a + b) / 2, 2, side === 'n' ? area.minZ - 0.5 : area.maxZ + 0.5, b - a, 4, 1));
    else out.push(boxCollider(side === 'w' ? area.minX - 0.5 : area.maxX + 0.5, 2, (a + b) / 2, 1, 4, b - a));
  };
  for (const side of ['n', 's', 'e', 'w'] as const) {
    const [lo, hi] = side === 'n' || side === 's' ? [area.minX - 1, area.maxX + 1] : [area.minZ - 1, area.maxZ + 1];
    let at = lo;
    for (const g of gaps.filter((x) => x.side === side).sort((p, q) => p.from - q.from)) {
      run(side, at, g.from);
      at = g.to;
    }
    run(side, at, hi);
  }
  return out;
}

/** What an exhibit is built with. The batches move each piece to the exhibit's anchor by themselves. */
export interface ExhibitKit extends Batches {
  ctx: Ctx;
  mats: Materials;
  /** collision shapes in the exhibit's own space; keep them simple */
  colliders: THREE.BufferGeometry[];
}

/**
 * An exhibit is one file, `src/world/exhibits/<hall>/<station id>.ts`, that exports `build`. It builds around
 * its own origin: floor at y = 0, the visitor stands on the +z side.
 */
export type ExhibitBuilder<R = unknown> = (kit: ExhibitKit) => Exhibit<R>;

/** beyond this many metres from the student an exhibit's moving parts are not drawn, and beyond SHADOWS they cast no shadow */
const FAR = 38;
/** …and nearer still at low quality, where triangles are scarce */
const FAR_LOW = 26;
const SHADOWS = 18;

const MODULES = import.meta.glob('./exhibits/*/*.ts', { eager: true }) as Record<string, { build?: ExhibitBuilder }>;

export interface PlacedExhibits {
  /** how near the student must be for an exhibit's moving parts to be drawn, in metres; a hall may shorten it when walls stand between */
  reach?: number;
  /** the moving parts of every exhibit; the parts that never move are in the batches */
  object: THREE.Group;
  rigs: Record<string, unknown>;
  shots: Record<string, CameraShot>;
  update(dt: number, t: number, view: ViewInfo): void;
  setQuality(q: Quality): void;
  dispose(): void;
}

/** Build every exhibit of a hall that has an anchor, and stand each at its anchor. */
export function placeExhibits(hall: HallId, anchors: Record<string, Anchor>, h: HallCtx, batches: Batches, colliders: THREE.BufferGeometry[], only: (id: string) => boolean = () => true): PlacedExhibits {
  const object = new THREE.Group();
  object.name = `${hall}-exhibits`;
  const rigs: Record<string, unknown> = {};
  const shots: Record<string, CameraShot> = {};
  const built: Exhibit[] = [];
  /** by exhibit: the moving parts whose shadows are switched off while the student is far away */
  const unlit = new Map<Exhibit, THREE.Object3D[]>();
  const all = [batches.stone, batches.timber, batches.steel, batches.paint, batches.glass, batches.slabs, batches.pavers, batches.lamp, batches.plates];
  for (const [path, mod] of Object.entries(MODULES)) {
    const match = /^\.\/exhibits\/([a-z]+)\/([a-z0-9-]+)\.ts$/.exec(path);
    if (!match || match[1] !== hall || !mod.build) continue;
    const id = match[2];
    if (!only(id)) continue;
    const a = anchors[id];
    if (!a) {
      console.warn(`The exhibit ${id} has no anchor in the layout of ${hall}, so it was not built`);
      continue;
    }
    const m = new THREE.Matrix4().makeRotationY(a.yaw).setPosition(a.x, a.y, a.z);
    const local: THREE.BufferGeometry[] = [];
    for (const b of all) b.xf = m;
    const ex = mod.build({ ...batches, ctx: h.ctx, mats: h.mats, colliders: local });
    for (const b of all) b.xf = null;
    for (const g of local) colliders.push(g.applyMatrix4(m));
    ex.object.position.set(a.x, a.y, a.z);
    ex.object.rotation.y = a.yaw;
    ex.object.name = id;
    object.add(ex.object);
    rigs[id] = ex.rig;
    shots[id] = { position: new THREE.Vector3(...ex.shot.position).applyMatrix4(m), target: new THREE.Vector3(...ex.shot.target).applyMatrix4(m), fov: ex.shot.fov };
    built.push(ex);
  }
  let usual = h.ctx.quality.name === 'low' ? FAR_LOW : FAR;
  const out: PlacedExhibits = {
    object,
    rigs,
    shots,
    reach: Infinity,
    update(dt, t, view) {
      const far = Math.min(out.reach ?? Infinity, usual) ** 2;
      for (const e of built) {
        // an exhibit's moving parts are small: from far away they are not worth their draw calls
        const dx = e.object.position.x - view.player.x;
        const dz = e.object.position.z - view.player.z;
        const d2 = dx * dx + dz * dz;
        e.object.visible = d2 < far;
        if (e.object.visible) e.update?.(dt, t, view);
        // their shadows are smaller still: each caster is one more draw call in the sun's shadow map
        const off = unlit.get(e);
        if (!off && d2 > (SHADOWS + 3) * (SHADOWS + 3)) {
          const list: THREE.Object3D[] = [];
          e.object.traverse((o) => {
            if (o.castShadow) list.push(o);
          });
          for (const o of list) o.castShadow = false;
          unlit.set(e, list);
        } else if (off && d2 < SHADOWS * SHADOWS) {
          for (const o of off) o.castShadow = true;
          unlit.delete(e);
        }
      }
    },
    setQuality(q) {
      usual = q.name === 'low' ? FAR_LOW : FAR;
      for (const e of built) e.setQuality?.(q);
    },
    dispose() {
      for (const e of built) e.dispose?.();
    },
  };
  return out;
}
