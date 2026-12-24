// The giant's tongue: the way in. While nobody is near, it stands humped up and fills the mouth. When the student
// comes up to it, from the path or out of the throat, it sinks and stretches until its tip lies on the path, and
// they step up on to it and walk in along its top.
//
// What the student walks on is a fixed part of the collision mesh with the very shape of the lowered tongue, sides
// and all (`tongueCollider`), so nothing that moves can ever push, drop or trap them. The raised tongue is only
// drawn, and `Lowering` sees to it that it is right down before anybody, even running, is at the edge of the ground
// it moves over, and before the camera is.
import * as THREE from 'three';
import { clamp, smooth } from '../../core/math';
import type { Host, ViewInfo } from '../../core/types';
import { through } from './face';
import { east, MIDDLE, north } from './layout';
import { rgb } from './mesher';

/** v of the tip on the path and of the root in the throat, when the tongue is down */
export const TIP = 44.6;
export const ROOT = 52.7;
/** the ground it moves over: half its width, and from the tip to the root */
const SWEEP = { half: 2.5, from: TIP, to: ROOT } as const;

/* ------------------------------------------------------------------------------------------------ its shape */

/** down: half its width at v… */
const halfDown = through([[44.6, 0.02], [44.68, 0.62], [44.85, 1.0], [45.15, 1.36], [45.6, 1.68], [46.2, 1.9], [46.9, 2.1], [47.6, 2.24], [48.3, 2.46], [49, 2.68], [50.1, 2.42], [51, 2.06], [51.8, 1.66], [52.4, 1.2], [52.7, 0.7]]);
/** …and the height of its middle. It rises and falls so gently that it is walked on like a ramp */
const highDown = through([[44.6, 0], [44.68, 0.05], [44.85, 0.085], [45.6, 0.155], [47.0, 0.29], [48.2, 0.385], [49.2, 0.42], [50.2, 0.385], [51.2, 0.27], [52.1, 0.13], [52.7, -0.01]]);
/** up: the line of its middle from the tip to the root, and half its width there, by the part of the way along */
const vUp = through([[0, 47.1], [0.05, 46.8], [0.12, 46.55], [0.2, 46.52], [0.3, 46.85], [0.4, 47.45], [0.53, 48.4], [0.68, 49.6], [0.82, 50.85], [0.92, 51.8], [1, 52.5]]);
const highUp = through([[0, 0.02], [0.05, 0.3], [0.12, 0.85], [0.2, 1.42], [0.3, 1.98], [0.4, 2.3], [0.53, 2.44], [0.68, 2.2], [0.82, 1.5], [0.92, 0.72], [1, -0.01]]);
const halfUp = through([[0, 0.35], [0.05, 1.1], [0.12, 1.62], [0.2, 1.95], [0.3, 2.14], [0.4, 2.28], [0.53, 2.46], [0.68, 2.36], [0.82, 1.95], [0.92, 1.5], [1, 0.8]]);

/** rows from the tip to the root, and points across a row */
const ROWS = 30;
const ACROSS = 22;
/** the rows lie closer together at the tip, where the outline is round */
const down = (t: number): number => TIP + (ROOT - TIP) * t ** 1.35;
/** the cross-section is a flat-topped arch: how square it is */
const SQUARE = 2 / 2.7;
/** the groove along the middle: half its width and its depth, as parts of the tongue's own */
const GROOVE = { half: 0.09, deep: 0.1 } as const;
const groove = (x: number): number => 1 - GROOVE.deep * Math.exp(-((x / GROOVE.half) ** 2));

/** The top of the lowered tongue at a place on the map, or −1 beside it. */
export function tongueTop(b: number, v: number): number {
  if (v < TIP || v > ROOT) return -1;
  const x = Math.abs(b) / halfDown(v);
  if (x >= 1) return -1;
  return highDown(v) * Math.cos(Math.asin(x ** (1 / SQUARE))) ** SQUARE * groove(x);
}

/** raised, the front draws in towards the ground, so that the tip is round */
const TUCK = { high: 1.15, in: 0.52, from: 0.3, to: 0.56 } as const;

/** the tip sets out a little after the root and comes to rest last */
const LAG = 0.3;

/** A point of the tongue: `t` from the tip (0) to the root (1), `a` from side to side (−1 to 1), `up` from down (0) to raised (1). */
export function tongueAt(t: number, a: number, up: number, out: { b: number; y: number; v: number }): void {
  const k = up >= 1 ? 1 : up <= 0 ? 0 : smooth(0, 1, clamp(up * (1 + LAG) - LAG * t, 0, 1));
  const v0 = down(t);
  const half = halfDown(v0) + (halfUp(t) - halfDown(v0)) * k;
  const high = highDown(v0) + (highUp(t) - highDown(v0)) * k;
  const s = Math.sin((a * Math.PI) / 2);
  const x = Math.sign(s) * Math.abs(s) ** SQUARE;
  const y = Math.max(0, high * Math.max(0, Math.cos((a * Math.PI) / 2)) ** SQUARE * groove(x));
  out.b = half * x * (1 - TUCK.in * k * (1 - smooth(TUCK.from, TUCK.to, t)) * Math.max(0, 1 - y / TUCK.high) ** 2);
  // (its edge reaches just into the ground, so that no light shows under it)
  out.y = y - (Math.abs(a) > 0.999 ? 0.015 : 0);
  out.v = v0 + (vUp(t) - v0) * k;
}

const corners = (() => {
  const index: number[] = [];
  const n = ACROSS + 1;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < ACROSS; c++) {
    const at = r * n + c;
    // seen from above
    index.push(at, at + 1, at + n + 1, at, at + n + 1, at + n);
  }
  return index;
})();

function spread(up: number, into: Float32Array): void {
  const p = { b: 0, y: 0, v: 0 };
  let i = 0;
  for (let r = 0; r <= ROWS; r++)
    for (let c = 0; c <= ACROSS; c++) {
      tongueAt(r / ROWS, (2 * c) / ACROSS - 1, up, p);
      into[i++] = east(p.b);
      into[i++] = p.y;
      into[i++] = north(p.v);
    }
}

/** What the student walks on, for good: the lowered tongue, the same triangles as are drawn. */
export function tongueCollider(): THREE.BufferGeometry {
  const pos = new Float32Array((ROWS + 1) * (ACROSS + 1) * 3);
  spread(0, pos);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(corners);
  return g;
}

/* --------------------------------------------------------------------------------------------- how it moves */

/** seconds to sink, and to rise again */
export const SINK = 1.5;
export const RISE = 2.4;
/** it sinks for somebody this near the ground it moves over, in metres, and sooner for somebody who comes on fast */
export const NEAR = 5.4;
/** it rises when nobody has been this near for a moment */
const GONE = 6.8;
const PAUSE = 0.8;
/** out of sight: no need to move, it simply is up */
const OUT = 22;
/** whatever happens, it is right down for a student this near, and for a camera */
export const CLEAR = { student: 0.45, camera: 0.6 } as const;

/** When the tongue goes down and up, on plain numbers (tests/unit/body.test.ts). */
export class Lowering {
  /** 1 raised, 0 down */
  up = 1;
  private lowered = false;
  private alone = 0;
  private last = Infinity;
  private speed = 0;

  /**
   * @param student metres from the student to the ground the tongue moves over, 0 on it
   * @param camera  the same from the camera
   * @param still   true if movement is to be spared: it goes down and up at once
   */
  step(dt: number, student: number, camera: number, still = false): void {
    // how fast they come on (a student who was put here from elsewhere has no speed)
    const closing = dt > 0 && this.last - student < 1.5 ? (this.last - student) / dt : 0;
    this.speed += (clamp(closing, 0, 7) - this.speed) * Math.min(1, dt * 12);
    this.last = student;
    if (student < Math.max(NEAR, CLEAR.student + 0.7 + this.speed * SINK)) {
      this.lowered = true;
      this.alone = 0;
    } else if (student > GONE && camera > CLEAR.camera + 1) {
      this.alone += dt;
      if (this.alone > PAUSE || student > OUT) this.lowered = false;
    }
    if (still || student > OUT) this.up = this.lowered ? 0 : 1;
    else this.up = clamp(this.up + (this.lowered ? -dt / SINK : dt / RISE), 0, 1);
    this.up = Math.min(this.up, clamp((student - CLEAR.student) / 3, 0, 1), clamp((camera - CLEAR.camera) / 1, 0, 1));
  }
}

/** Metres on the map from a place to the ground the tongue moves over. */
export function toTongue(x: number, z: number): number {
  return Math.hypot(Math.max(0, Math.abs(x - MIDDLE) - SWEEP.half), Math.max(0, SWEEP.from + z, -z - SWEEP.to));
}

export class Tongue {
  readonly mesh: THREE.Mesh;
  readonly moves = new Lowering();
  host: Host | null = null;
  private drawn = -1;

  constructor(material: THREE.Material) {
    const n = (ROWS + 1) * (ACROSS + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const [colour, uv]: number[][] = [[], []];
    const pink = rgb(0xe0697b);
    for (let r = 0; r <= ROWS; r++)
      for (let c = 0; c <= ACROSS; c++) {
        const [t, a] = [r / ROWS, (2 * c) / ACROSS - 1];
        // darker in the groove, along the edges and towards the root
        const k = (0.94 + 0.05 * Math.sin(r * 2.1 + c * 1.3) * Math.sin(c * 2.4) - 0.16 * Math.exp(-((a / 0.09) ** 2))) * (1 - 0.3 * a ** 6) * (1 - 0.32 * smooth(0.55, 1, t));
        colour.push(pink[0] * k, pink[1] * k * (1 - 0.12 * t), pink[2] * k * (1 - 0.08 * t));
        uv.push(a * 1.6, t * 5);
      }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(corners);
    // (room for every shape it takes)
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(east(0), 1, north((TIP + ROOT) / 2)), 5.2);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.name = 'body-tongue';
    this.mesh.receiveShadow = true;
    this.draw();
  }

  private draw(): void {
    if (this.moves.up === this.drawn) return;
    this.drawn = this.moves.up;
    const g = this.mesh.geometry;
    spread(this.drawn, g.attributes.position.array as Float32Array);
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
  }

  update(dt: number, view: ViewInfo, still: boolean): void {
    const was = this.moves.up;
    const [p, eye] = [view.player, view.camera.position];
    this.moves.step(dt, toTongue(p.x, p.z), toTongue(eye.x, eye.z), still);
    if (was === 1 && this.moves.up < 1) this.host?.sound('whoosh');
    if (was > 0 && this.moves.up === 0 && !still) this.host?.sound('thud');
    this.draw();
    // whoever is put down here from elsewhere, at the height of the ground, stands on the tongue and not in it
    const top = tongueTop(p.x - MIDDLE, -p.z);
    const body = this.host?.player;
    if (body && !body.kinematic && p.y > -0.5 && p.y < top - 0.06) body.position.y = top;
  }
}
