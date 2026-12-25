// The boards, signs and labels of the museum are painted in code, on large textures. All of them together would take
// more than a gigabyte as canvases, which a phone does not have. So a texture is painted only when it is about to be
// seen, handed to the graphics card, and its canvas is given back at once. One that has not been seen for a while makes
// room for others, and is painted again when the student comes back to it.
//
// A large one takes a phone up to a second to paint. So it is painted a little in each frame, before the student gets to
// it if there is time for that. A board that comes into view sooner stays plain for the few frames that are still needed.
import * as THREE from 'three';
import type { QualityName } from './types';

/** Paints one part of a picture. It runs again each time the picture is wanted anew, so it has to paint the same every time. */
export type Stroke = (c: CanvasRenderingContext2D) => void;

/**
 * How many megabytes of pictures the graphics card may hold at each quality. All of them together are several hundred, and
 * what is seen from the Arrival plaza in one turn of the head comes to about 190.
 */
export const PICTURES: Record<QualityName, number> = { low: 220, medium: 260, high: 500 };

const MB = 1024 * 1024;
/** a picture whose board stands within this distance of the student, in metres, is made ready before it is seen */
const AHEAD = 26;
/** a board nearer than this, in metres, is hurried along when it is in view without its picture */
const NEAR = 15;
/** how long painting may hold up one frame, in milliseconds: ahead of time, for a board in view, and for one in view close by */
const SLICE = { ahead: 3, seen: 8, near: 14 };
/** a picture seen in the last few seconds is never taken away */
const REST = 5;
/** whoever is this many metres away from where they were a frame ago, has been put down in another place */
const JUMP = 8;

const all = new Set<Painted>();
const of = new WeakMap<THREE.Texture, Painted>();
let clock = 0;

/** What a board shows while its picture is not there: nothing if its material cuts out what is clear, a pale plate if not. */
const plain = new THREE.DataTexture(new Uint8Array([206, 200, 188, 0]), 1, 1);
plain.colorSpace = THREE.SRGBColorSpace;
plain.needsUpdate = true;
const SLOTS = ['map', 'emissiveMap'] as const;
type Shown = Partial<Record<(typeof SLOTS)[number], THREE.Texture | null>>;

/** every picture is painted in full in the frame that draws it */
let whole = false;
/** For the tests and the tools, which look at single frames: no board is ever drawn without its picture. */
export function paintWhole(on: boolean): void {
  whole = on;
}

/** where the student is, and whether they were put down there in this very frame */
const here = new THREE.Vector3(Infinity, 0, 0);
let cut = true;
/** Before each drawn frame. After a jump to another place what stands close by is painted at once: the picture is changing anyway. */
export function aboutToDraw(at: THREE.Vector3): void {
  cut = !(here.distanceTo(at) < JUMP);
  here.copy(at);
}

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
  /** when a board of it was last drawn without it */
  missed = -Infinity;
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
    of.set(t, this);
  }

  /** no board is named for it: any number of meshes may show it, and once the graphics card has it, it stays there */
  get surface(): boolean {
    return !this.boards.length;
  }

  /** what it takes up on the graphics card, with its smaller copies */
  get bytes(): number {
    return (this.width * this.height * 4 * 4) / 3;
  }

  /** Name a mesh that shows this picture: it tells where the picture is, and when it is seen. */
  on(mesh: THREE.Object3D): void {
    this.boards.push(mesh);
    const [before, after, shade] = [mesh.onBeforeRender, mesh.onAfterRender, mesh.onBeforeShadow];
    let bare: Shown | null = null;
    mesh.onBeforeRender = (...a) => {
      // (some kinds of mesh work out in this call what they draw)
      before.apply(mesh, a);
      if (!this.look()) bare = this.strip(a[4] as Shown);
    };
    mesh.onAfterRender = (...a) => {
      if (bare) Object.assign(a[4], bare);
      bare = null;
      after.apply(mesh, a);
    };
    // The shadow of a board is drawn before the board, and the picture would be handed over for it. While it is still to be
    // painted the shadow does without (three puts the picture into this material anew each time).
    mesh.onBeforeShadow = (...a) => {
      shade.apply(mesh, a);
      if (this.held) return;
      if (whole) this.seen = clock;
      else this.strip(a[5] as Shown);
    };
  }

  /** One of its boards is about to be drawn. False if it is to be drawn without its picture, which is still to be painted. */
  private look(): boolean {
    this.seen = clock;
    if (this.held || whole || (cut && this.away(here) < NEAR)) return true;
    this.missed = clock;
    return false;
  }

  /** Put the plain picture in place of this one for one drawing, and give back what was there. */
  private strip(m: Shown): Shown {
    const was: Shown = {};
    for (const slot of SLOTS)
      if (m[slot] === this.texture) {
        was[slot] = m[slot];
        m[slot] = plain;
      }
    return was;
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
export function paintedTexture(name: string, width: number, height: number, draw: Stroke | Stroke[]): THREE.CanvasTexture {
  return new Painted(name, width, height, Array.isArray(draw) ? draw : [draw]).texture;
}

/** Name the meshes that show a painted texture (all of them), so that it can be painted ahead and taken away again. Large ones need this. */
export function shownOn(texture: THREE.Texture, ...meshes: THREE.Object3D[]): void {
  for (const m of meshes) of.get(texture)?.on(m);
}

let next = 0;
let work: Painted | null = null;
let sparing = false;
/** surfaces to paint while there is nothing more urgent */
const soon: Painted[] = [];

/**
 * The student is coming to this part of the museum: its surfaces (ground, stone, wood) are painted a little in each frame
 * from now on, so that they are not all wanted in the one frame in which it comes into view.
 */
export function paintSoon(part: THREE.Object3D): void {
  const known = new Set<THREE.Material>();
  part.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    for (const one of Array.isArray(m) ? m : m ? [m] : []) {
      if (known.has(one)) continue;
      known.add(one);
      for (const v of Object.values(one)) {
        const p = v instanceof THREE.Texture ? of.get(v) : undefined;
        if (p?.surface && !p.held && !soon.includes(p)) soon.push(p);
      }
    }
  });
}

/**
 * For as long as a camera is on, which takes much of a phone's memory: only what is in view stays on the graphics card, and
 * nothing is painted ahead.
 */
export function sparePaintings(on: boolean): void {
  if (on && !sparing) for (const p of all) if (p.seen < clock - 0.2) p.take();
  sparing = on;
}

/**
 * Once a drawn frame: paint a little of what is in view without its picture, or else of what the student is walking towards,
 * so that it is there when they arrive, and take what has not been seen for longest off the graphics card when the pictures
 * take up more than `room` megabytes.
 */
export function tendPainted(at: THREE.Vector3, renderer: Pick<THREE.WebGLRenderer, 'initTexture'>, room: number, dt: number): void {
  // what has just been drawn plain comes first, whatever the room: the nearest of them, and that one to its end
  let slice = SLICE.ahead;
  let least = Infinity;
  for (const p of all) {
    if (p.held || p.missed !== clock) continue;
    const d = p === work ? -1 : p.away(at);
    if (d >= least) continue;
    least = d;
    work = p;
  }
  if (least < Infinity) slice = work!.away(at) < NEAR ? SLICE.near : SLICE.seen;
  clock += dt;
  if (work) {
    if (work.held) work = null;
    else if (!work.paint(slice)) {
      const ready = work;
      work = null;
      // (a surface has no date: nobody can tell when it is seen, so it is never taken away again)
      if (ready === soon[0]) soon.shift();
      if (!ready.surface) ready.seen = clock;
      renderer.initTexture(ready.texture);
    }
    return;
  }
  while (soon.length && (soon[0].held || !all.has(soon[0]))) soon.shift();
  if (soon.length && !sparing) {
    work = soon[0];
    return;
  }
  if (clock < next) return;
  next = clock + 0.5;
  const most = sparing ? 0 : room * MB;
  let used = 0;
  for (const p of all) if (p.held) used += p.bytes;
  // (those round the student go last: they are seen again at the next turn)
  const far = (p: Painted): boolean => p.away(at) > AHEAD + 8;
  const old = [...all]
    .filter((p) => p.held && clock - p.seen > REST)
    .map((p) => ({ p, far: far(p) }))
    .sort((a, b) => Number(b.far) - Number(a.far) || a.p.seen - b.p.seen);
  for (const { p } of old) {
    if (used <= most) break;
    if (p.take()) used -= p.bytes;
  }
  // the nearest one that is not ready, if there is room or room can be made at the cost of what lies far behind
  let near: Painted | null = null;
  least = AHEAD;
  for (const p of all) {
    const d = p.held ? Infinity : p.away(at);
    // painted for a question that is long answered (the mean colour of a surface, say), or for a board that was left behind
    if (p.waiting && clock - p.seen > REST && d > AHEAD) p.drop();
    if (d < least) [least, near] = [d, p];
  }
  if (!near) return;
  for (const o of old) {
    if (used + near.bytes <= most) break;
    if (o.far && o.p.held && o.p.take()) used -= o.p.bytes;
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
  soon.length = 0;
  work = null;
  sparing = false;
  here.x = Infinity;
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
