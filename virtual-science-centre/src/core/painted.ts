// The boards, signs and labels of the museum are painted in code, on large textures. All of them together come to most
// of a gigabyte, which a phone does not have. So a painted texture is painted only when it is about to be seen, handed
// to the graphics card, and its canvas is given back at once. One that has not been seen for a while makes room for
// others, and is painted again when the student comes back to it.
import * as THREE from 'three';
import type { QualityName } from './types';

/** Paints one part of a picture. It runs again each time the picture is wanted anew, so it has to paint the same every time. */
export type Stroke = (c: CanvasRenderingContext2D) => void;

/** How many megabytes of pictures the graphics card may hold at each quality. All of them together are about 420. */
export const PICTURES: Record<QualityName, number> = { low: 120, medium: 260, high: 500 };

const MB = 1024 * 1024;
/** a picture whose board stands within this distance of the student, in metres, is made ready before it is seen */
const AHEAD = 26;
/** how long the painting ahead may hold up one frame, in milliseconds */
const SLICE = 3;
/** a picture seen in the last few seconds is never taken away */
const REST = 5;

const all = new Set<Painted>();
let clock = 0;

export class Painted {
  readonly texture: THREE.CanvasTexture;
  private canvas: HTMLCanvasElement | null = null;
  private done = 0;
  private readonly boards: THREE.Object3D[] = [];
  private box: THREE.Box3 | null = null;
  /** the graphics card has it */
  held = false;
  /** when it was last drawn, or made ready to be */
  seen = -Infinity;
  /** something draws it without saying so: it stays */
  private stays = false;

  constructor(readonly name: string, readonly width: number, readonly height: number, private readonly strokes: Stroke[]) {
    const t = new THREE.CanvasTexture(null as unknown as HTMLCanvasElement);
    t.name = name;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    // whoever asks for the picture, above all the renderer when it is about to hand it over, gets it painted
    Object.defineProperty(t.source, 'data', { get: () => this.finished(), set: () => {}, configurable: true });
    t.onUpdate = () => {
      this.held = true;
      if (this.seen !== clock) this.stays = true;
      this.drop();
    };
    t.addEventListener('dispose', () => {
      this.held = false;
      // one that is nobody's board has been thrown away by whoever made it
      if (!this.boards.length) all.delete(this);
    });
    this.texture = t;
    all.add(this);
  }

  /** what it takes up on the graphics card, with its smaller copies */
  get bytes(): number {
    return (this.width * this.height * 4 * 4) / 3;
  }

  /** Name a mesh that shows this picture: it tells where the picture is, and when it is seen. */
  on(mesh: THREE.Object3D): void {
    this.boards.push(mesh);
    mesh.onBeforeRender = () => void (this.seen = clock);
  }

  /** Paint for about this many milliseconds, one stroke at least. True while there is more to paint. */
  paint(ms: number): boolean {
    all.add(this);
    this.canvas ??= Object.assign(document.createElement('canvas'), { width: this.width, height: this.height });
    const c = this.done < this.strokes.length ? this.canvas.getContext('2d') : null;
    if (!c) {
      // painted already, or a browser that has no canvas left to give
      this.done = this.strokes.length;
      return false;
    }
    const until = performance.now() + ms;
    do {
      try {
        this.strokes[this.done](c);
      } catch (e) {
        console.error(`A picture of ${this.name} could not be painted`, e);
      }
      this.done += 1;
    } while (this.done < this.strokes.length && performance.now() < until);
    return this.done < this.strokes.length;
  }

  private finished(): HTMLCanvasElement {
    this.paint(Infinity);
    return this.canvas!;
  }

  /** Give the canvas back. A canvas without a size takes up nothing, however long the browser keeps it. */
  drop(): void {
    if (this.canvas) this.canvas.width = this.canvas.height = 0;
    this.canvas = null;
    this.done = 0;
  }
  get waiting(): boolean {
    return this.canvas !== null;
  }

  /** Off the graphics card. It is painted again when it is next drawn. */
  take(): boolean {
    if (this.stays || !this.held) return false;
    this.texture.dispose();
    return true;
  }

  /** how far away the nearest of its boards is, in metres along the ground */
  away(at: THREE.Vector3): number {
    if (!this.box) {
      this.box = new THREE.Box3();
      for (const b of this.boards) this.box.expandByObject(b);
    }
    const b = this.box;
    return b.isEmpty() ? Infinity : Math.hypot(Math.max(b.min.x - at.x, 0, at.x - b.max.x), Math.max(b.min.z - at.z, 0, at.z - b.max.z));
  }

  forget(): void {
    this.drop();
    this.texture.dispose();
    all.delete(this);
  }
}

/**
 * A picture for a surface: painted when it is first drawn, after which the graphics card has it and the canvas is given
 * back. `needsUpdate = true` has it painted anew.
 */
export function paintedTexture(name: string, width: number, height: number, draw: Stroke): THREE.CanvasTexture {
  return new Painted(name, width, height, [draw]).texture;
}

let next = 0;
let work: Painted | null = null;

/**
 * Once a frame: paint a little of what the student is walking towards, so that it is there when they arrive, and take
 * what has not been seen for longest off the graphics card when the pictures take up more than `room` megabytes.
 */
export function tendPainted(at: THREE.Vector3, renderer: Pick<THREE.WebGLRenderer, 'initTexture'>, room: number, dt: number): void {
  clock += dt;
  if (work) {
    if (work.held) work = null;
    else if (!work.paint(SLICE)) {
      const ready = work;
      work = null;
      ready.seen = clock;
      renderer.initTexture(ready.texture);
    }
    return;
  }
  if (clock < next) return;
  next = clock + 0.5;
  const most = room * MB;
  let used = 0;
  for (const p of all) if (p.held) used += p.bytes;
  const old = [...all].filter((p) => p.held && clock - p.seen > REST).sort((a, b) => a.seen - b.seen);
  for (const p of old) {
    if (used <= most) break;
    if (p.take()) used -= p.bytes;
  }
  // the nearest one that is not ready, if there is room or room can be made at the cost of what lies far behind
  let near: Painted | null = null;
  let least = AHEAD;
  for (const p of all) {
    // painted for a question that is long answered (the mean colour of a surface, say)
    if (p.waiting && clock - p.seen > REST && !p.held) p.drop();
    if (p.held) continue;
    const d = p.away(at);
    if (d < least) [least, near] = [d, p];
  }
  if (!near) return;
  for (const p of old) {
    if (used + near.bytes <= most) break;
    if (p.held && p.away(at) > AHEAD + 8 && p.take()) used -= p.bytes;
  }
  if (used + near.bytes <= most) work = near;
}

/** How much the pictures take up now, in megabytes: on the graphics card, on canvases, and all of them together if they were painted. */
export function paintedNow(): { held: number; canvas: number; all: number; count: number } {
  const sum = (l: Painted[]): number => Math.round(l.reduce((s, p) => s + p.bytes, 0) / MB);
  const list = [...all];
  return { held: sum(list.filter((p) => p.held)), canvas: Math.round((sum(list.filter((p) => p.waiting)) * 3) / 4), all: sum(list), count: list.length };
}

/** For the tools in dev/ that look at every board: paint each picture once, and hand its canvas over before it is dropped. */
export function paintEvery(look?: (name: string, canvas: HTMLCanvasElement) => void): number {
  for (const p of all) {
    const canvas = p.texture.image as HTMLCanvasElement;
    look?.(p.name, canvas);
    p.drop();
  }
  return all.size;
}

/** The graphics card has lost everything it held (a phone does this to a game in the background). It asks again for what it draws. */
export function paintingsLost(): void {
  for (const p of all) p.held = false;
  work = null;
}

/** The world has been taken down: its pictures are gone. */
export function forgetPainted(): void {
  for (const p of [...all]) p.forget();
  work = null;
}

/** the tallest a sheet may be: every device can hold this */
const TALLEST = 4096;
const GAP = 2;

/**
 * Where to put pictures of these sizes on one sheet that is at most `most` wide, leaving little of it empty: the tall
 * ones first, each on the first shelf with room for it. A picture for which there is no room gets no place.
 */
export function pack(sizes: { w: number; h: number }[], most: number): { width: number; height: number; at: ([number, number] | null)[] } {
  const order = sizes.map((_, i) => i).sort((a, b) => sizes[b].h - sizes[a].h || sizes[b].w - sizes[a].w || a - b);
  const wide = Math.max(8, ...sizes.map((s) => s.w));
  let best: { width: number; height: number; at: ([number, number] | null)[]; lost: number } | null = null;
  for (const width of new Set([most, Math.ceil((most * 0.75) / 4) * 4, most / 2, most / 4, Math.ceil(wide / 4) * 4])) {
    if (width < wide) continue;
    const shelves: { y: number; h: number; x: number }[] = [];
    let y = 0;
    let lost = 0;
    const at: ([number, number] | null)[] = sizes.map(() => null);
    for (const i of order) {
      const { w, h } = sizes[i];
      let s = shelves.find((q) => q.h >= h && q.x + w <= width);
      if (!s && y + h <= TALLEST) {
        shelves.push((s = { y, h, x: 0 }));
        y += h + GAP;
      }
      if (!s) {
        lost += 1;
        continue;
      }
      at[i] = [s.x, s.y];
      s.x += w + GAP;
    }
    const height = Math.min(TALLEST, Math.max(4, Math.ceil((y - GAP) / 4) * 4));
    if (!best || lost < best.lost || (lost === best.lost && width * height < best.width * best.height)) best = { width, height, at, lost };
  }
  return best!;
}
