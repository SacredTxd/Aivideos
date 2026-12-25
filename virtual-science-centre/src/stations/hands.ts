// Hands-on tools for the experiments. A station's "Try it" step is done by handling the exhibit itself:
// grabbing a part and sliding it, turning a crank or a valve wheel, pulling a lever, picking a thing up and
// putting it somewhere. This file turns the mouse or a finger into those actions. Every action also needs a
// button (SimControl) that does the same, for keyboards and for anyone who cannot drag.
import * as THREE from 'three';
import type { Input } from '../core/input';
import { glowTex } from '../core/textures';
import type { CameraShot } from '../core/types';

const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const _box = new THREE.Box3();
const _plane = new THREE.Plane();

/** Where the pointer's ray passes closest to a line (a point and a unit direction): the distance along the line. */
export function alongLine(ray: THREE.Ray, origin: THREE.Vector3, dir: THREE.Vector3): number {
  // closest points of two lines: solve for the parameter on the second
  const w0 = _v.copy(ray.origin).sub(origin);
  const b = ray.direction.dot(dir);
  const d = ray.direction.dot(w0);
  const e = dir.dot(w0);
  const den = 1 - b * b;
  return den < 1e-6 ? e : (e - b * d) / den;
}

/** Where the pointer's ray crosses a plane (a point on it and its normal), or null if it runs alongside. */
export function onPlane(ray: THREE.Ray, point: THREE.Vector3, normal: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 | null {
  _plane.setFromNormalAndCoplanarPoint(_w.copy(normal).normalize(), point);
  return ray.intersectPlane(_plane, out);
}

/**
 * Angle of the pointer round an axis, in radians, counted anticlockwise as seen from the tip of the axis and
 * measured from the `zero` direction (a unit vector square to the axis). Null if the ray misses the wheel's plane.
 */
export function angleAbout(ray: THREE.Ray, centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): number | null {
  const hit = onPlane(ray, centre, axis, _v);
  if (!hit) return null;
  hit.sub(centre);
  const side = _w.copy(axis).cross(zero);
  return Math.atan2(hit.dot(side), hit.dot(zero));
}

/**
 * A crank, a valve wheel or a dial: follows the pointer round its axis and adds the turns up, so it can go
 * round many times. Give the axis and zero direction in world space.
 */
export class Turner {
  /** total angle turned since it was made, in radians; positive is anticlockwise seen from the tip of the axis */
  total = 0;
  private last: number | null = null;

  constructor(readonly centre: THREE.Vector3, readonly axis: THREE.Vector3, readonly zero: THREE.Vector3) {}

  grab(ray: THREE.Ray): void {
    this.last = angleAbout(ray, this.centre, this.axis, this.zero);
  }

  /** Follow the pointer; returns how far it turned since the last call, in radians. */
  drag(ray: THREE.Ray): number {
    const a = angleAbout(ray, this.centre, this.axis, this.zero);
    if (a === null || this.last === null) {
      this.last = a;
      return 0;
    }
    let d = a - this.last;
    if (d > Math.PI) d -= Math.PI * 2;
    else if (d < -Math.PI) d += Math.PI * 2;
    this.last = a;
    this.total += d;
    return d;
  }
}

/** Something on the exhibit the student can take hold of. */
export interface Handle {
  /** the part to grab; its outline on the screen, with a margin for fingers, is where a press takes hold */
  object: THREE.Object3D;
  /** false while it cannot be grabbed */
  enabled?: () => boolean;
  /** a glowing ring over the handle, or over the part of it given here, until it has been used once, so the student sees what to take hold of */
  hint?: boolean | THREE.Object3D;
  onGrab?(ray: THREE.Ray): void;
  /** called as the pointer moves while the handle is held */
  onDrag?(ray: THREE.Ray): void;
  /**
   * Called when the handle is let go. `meant` is false if the student turned out to want something else, as when a second
   * finger comes down to look closer: a handle where a release alone sets something off then does nothing.
   */
  onRelease?(meant: boolean): void;
  /** a press and release without moving, with the ray of the press: for buttons, switches and things to pick */
  onTap?(ray: THREE.Ray): void;
}

interface Held {
  handle: Handle;
  x: number;
  y: number;
  moved: boolean;
  /** it had not been taken hold of before */
  first: boolean;
}

/** Turns presses and drags on the canvas into grabs of the handles an experiment registers. */
export class Hands {
  /** the hands at work, or null: only one experiment is on the screen at a time */
  static working: Hands | null = null;
  /** the handle being held, or null */
  held: Handle | null = null;
  private handles: Handle[] = [];
  private hints = new Map<Handle, THREE.Sprite>();
  private used = new Set<Handle>();
  private grip: Held | null = null;
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  private running = false;
  private hintMap: THREE.Texture | null = null;
  private clock = 0;

  constructor(private ctx: { camera: THREE.PerspectiveCamera; canvas: HTMLCanvasElement; input: Input; reducedMotion: boolean; done?: () => boolean }, private layer: THREE.Object3D) {}

  add(handle: Handle): Handle {
    this.handles.push(handle);
    if (handle.hint) {
      this.hintMap ??= glowTex(128, [[0, 'rgba(255,236,170,0)'], [0.55, 'rgba(255,236,170,0)'], [0.72, 'rgba(255,226,120,0.95)'], [0.86, 'rgba(255,226,120,0.25)'], [1, 'rgba(255,226,120,0)']]);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.hintMap, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
      s.renderOrder = 7;
      s.visible = this.running;
      this.layer.add(s);
      this.hints.set(handle, s);
    }
    return handle;
  }

  remove(handle: Handle): void {
    this.handles = this.handles.filter((x) => x !== handle);
    const s = this.hints.get(handle);
    if (s) {
      s.removeFromParent();
      s.material.dispose();
      this.hints.delete(handle);
    }
    if (this.held === handle) this.letGo();
  }

  /** The pointer's ray into the scene, for a position on the page. The same object is reused on every call. */
  ray(x: number, y: number): THREE.Ray {
    const r = this.ctx.canvas.getBoundingClientRect();
    this.ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.ctx.camera);
    return this.raycaster.ray;
  }

  /** The handle under a point on the page: the one whose outline is smallest, so small parts win over big ones behind them. */
  private pick(x: number, y: number): Handle | null {
    const r = this.ctx.canvas.getBoundingClientRect();
    const m = this.coarse ? 26 : 8;
    let best: Handle | null = null;
    let bestArea = Infinity;
    for (const hd of this.handles) {
      if (hd.enabled && !hd.enabled()) continue;
      if (!visibleInScene(hd.object)) continue;
      hd.object.updateWorldMatrix(true, true);
      _box.setFromObject(hd.object);
      if (_box.isEmpty()) continue;
      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      let behind = false;
      for (let i = 0; i < 8; i++) {
        _v.set(i & 1 ? _box.max.x : _box.min.x, i & 2 ? _box.max.y : _box.min.y, i & 4 ? _box.max.z : _box.min.z).project(this.ctx.camera);
        if (_v.z > 1) behind = true;
        const sx = r.left + (_v.x * 0.5 + 0.5) * r.width;
        const sy = r.top + (-_v.y * 0.5 + 0.5) * r.height;
        x0 = Math.min(x0, sx);
        x1 = Math.max(x1, sx);
        y0 = Math.min(y0, sy);
        y1 = Math.max(y1, sy);
      }
      if (behind || x < x0 - m || x > x1 + m || y < y0 - m || y > y1 + m) continue;
      const area = (x1 - x0) * (y1 - y0);
      if (area < bestArea) {
        best = hd;
        bestArea = area;
      }
    }
    return best;
  }

  private release(): void {
    const g = this.open(true);
    if (g && !g.moved) g.handle.onTap?.(this.ray(g.x, g.y));
  }

  /** Let go of what is held, as if the student had not meant to touch it: it is not a tap, and its hint ring stays. */
  letGo(): void {
    this.open(false);
  }

  /** The hand opens. What it held, or null. */
  private open(meant: boolean): Held | null {
    const g = this.grip;
    this.grip = null;
    this.held = null;
    this.ctx.canvas.style.cursor = '';
    if (!meant && g?.first && !g.moved) this.used.delete(g.handle);
    g?.handle.onRelease?.(meant);
    return g;
  }

  private onHover = (e: PointerEvent): void => {
    if (!this.grip) this.ctx.canvas.style.cursor = this.pick(e.clientX, e.clientY) ? 'grab' : '';
  };

  /**
   * How far across the picture the outermost thing to take hold of is, seen from this shot: 0 is the middle, 1 the edge.
   * Counted are those no higher or lower than `tall` (1 is the top edge), and none further out than `most`: those belong to
   * another view of the exhibit. For whoever frames the exhibit on a narrow screen (ui/station.ts).
   */
  span(shot: CameraShot, aspect: number, tall: number, most = 1.9): number {
    const eye = new THREE.PerspectiveCamera(shot.fov ?? 60, aspect, 0.05, 500);
    eye.position.copy(shot.position);
    eye.lookAt(shot.target);
    eye.updateMatrixWorld();
    let out = 0;
    for (const hd of this.handles) {
      if (hd === this.held || (hd.enabled && !hd.enabled()) || !visibleInScene(hd.object)) continue;
      const part = typeof hd.hint === 'object' ? hd.hint : hd.object;
      part.updateWorldMatrix(true, true);
      _box.setFromObject(part);
      if (_box.isEmpty()) continue;
      _box.getCenter(_v).project(eye);
      if (_v.z < 1 && Math.abs(_v.y) <= tall && Math.abs(_v.x) <= most) out = Math.max(out, Math.abs(_v.x));
    }
    return out;
  }

  /** Begin listening. Call from the simulation's start(). */
  start(): void {
    this.running = true;
    Hands.working = this;
    for (const s of this.hints.values()) s.visible = true;
    this.ctx.input.grips = (x, y) => !!this.pick(x, y);
    this.ctx.input.grab = (type, x, y) => {
      if (type === 'down') {
        const hd = this.pick(x, y);
        if (!hd) return false;
        this.grip = { handle: hd, x, y, moved: false, first: !this.used.has(hd) };
        this.held = hd;
        this.used.add(hd);
        this.ctx.canvas.style.cursor = 'grabbing';
        hd.onGrab?.(this.ray(x, y));
        return true;
      }
      const g = this.grip;
      if (!g) return false;
      if (type === 'move') {
        if (!g.moved && Math.hypot(x - g.x, y - g.y) > (this.coarse ? 9 : 4)) g.moved = true;
        if (g.moved) g.handle.onDrag?.(this.ray(x, y));
      } else this.release();
      return true;
    };
    this.ctx.canvas.addEventListener('pointermove', this.onHover);
  }

  /** Call every frame from the simulation's update(): keeps the hint rings over their handles. */
  update(dt: number): void {
    this.clock += dt;
    // the rings show what to take hold of: once the goal is met there is nothing left to point at
    const done = this.ctx.done?.() ?? false;
    for (const [hd, s] of this.hints) {
      const on = this.running && !done && !this.used.has(hd) && (!hd.enabled || hd.enabled()) && visibleInScene(hd.object);
      s.visible = on;
      if (!on) continue;
      const part = typeof hd.hint === 'object' ? hd.hint : hd.object;
      part.updateWorldMatrix(true, true);
      _box.setFromObject(part);
      _box.getCenter(s.position);
      this.layer.worldToLocal(s.position);
      const size = Math.max(0.28, _box.getSize(_v).length() * 0.75);
      s.scale.setScalar(size * (this.ctx.reducedMotion ? 1 : 1 + Math.sin(this.clock * 4) * 0.08));
    }
  }

  /** Stop listening and let go. Call from the simulation's stop(). */
  stop(): void {
    this.running = false;
    if (Hands.working === this) Hands.working = null;
    this.letGo();
    this.ctx.input.grab = null;
    this.ctx.input.grips = null;
    this.ctx.canvas.removeEventListener('pointermove', this.onHover);
    this.ctx.canvas.style.cursor = '';
    for (const s of this.hints.values()) s.visible = false;
  }

  /** Free the hint rings. Call when the simulation is thrown away. */
  dispose(): void {
    this.stop();
    for (const s of this.hints.values()) {
      s.removeFromParent();
      s.material.dispose();
    }
    this.hints.clear();
    this.hintMap?.dispose();
    this.hintMap = null;
    this.handles = [];
  }
}

function visibleInScene(o: THREE.Object3D): boolean {
  for (let x: THREE.Object3D | null = o; x; x = x.parent) if (!x.visible) return false;
  return true;
}
