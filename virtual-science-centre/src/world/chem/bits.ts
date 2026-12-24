// Small apparatus for the reactions in the laboratory and the yard: boiling tubes, strips of metal, wooden splints
// with their flames, strips of litmus paper, bottles, and the leads and clips of a circuit. The vessels, liquids and
// flames they are used with are in glassware.ts, and sizes are the same: a little over twice life size.
import * as THREE from 'three';
import { place, tint } from '../../core/geo';
import { glowTex } from '../../core/textures';
import { BODY, FONT } from '../campus/base/signs';
import { Hose, type Shape, type Vessel, glassy, lathe, rod } from './glassware';

/** A tube with a round bottom: its inside, for a `Fill`, and its shape. */
export function tubeOf(r: number, height: number): Vessel & { height: number; r: number } {
  return { r, height, floor: 0.004, rim: height - 0.01, radius: (y) => (y >= r ? r * 0.93 : 0.93 * Math.sqrt(Math.max(0.00001, r * r - (r - y) ** 2))) };
}
/** A boiling tube. */
export const BOILING = tubeOf(0.046, 0.4);
export function glassTube(v: { r: number; height: number }): Shape {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 6; i++) {
    const a = -Math.PI / 2 + ((Math.PI / 2) * i) / 6;
    pts.push([Math.max(0, Math.cos(a)) * v.r, v.r + Math.sin(a) * v.r]);
  }
  pts.push([v.r, v.height - 0.008], [v.r + 0.006, v.height]);
  return { clear: [glassy(lathe(pts, 20))] };
}

/** A flat strip that stands on its lower end. */
export const strip = (w: number, h: number, d: number, colour: number): Shape => ({ solid: [tint(place(new THREE.BoxGeometry(w, h, d), 0, h / 2, 0), colour)] });

/** A wooden splint, 0.3 m long and charred at its end. Its origin is the burning end; the stick runs up from it, to be tilted. */
export const splint = (tip = 0x17130f): Shape => ({
  solid: [tint(rod([0, 0.026, 0], [0, 0.3, 0], 0.0065, 6), 0xd9b77a), tint(rod([0, 0.004, 0], [0, 0.03, 0], 0.0068, 6), 0x3a2a1c), tint(new THREE.SphereGeometry(0.0085, 8, 6), tip)],
});

/** A bottle with a cap, `h` tall to its shoulder. */
export const bottle = (r: number, h: number, colour: number, cap: number, alpha = 0.55): Shape => ({
  solid: [tint(place(new THREE.CylinderGeometry(r * 0.46, r * 0.46, h * 0.16, 14), 0, h * 1.27, 0), cap)],
  clear: [glassy(lathe([[0, 0.002], [r, 0], [r, h], [r * 0.4, h * 1.14], [r * 0.4, h * 1.24]], 18), 0x9cc0d0, 0.18), glassy(lathe([[0, 0.006], [r * 0.93, 0.006], [r * 0.93, h * 0.86], [0, h * 0.86]], 16), colour, alpha)],
});

/** A loop of nichrome wire in a glass handle, for a flame test. Its origin is the loop; the handle runs up from it, leaning to the right. */
export const flameWire = (lean = 0.95): Shape => {
  const loop = new THREE.TorusGeometry(0.012, 0.0022, 6, 18);
  return {
    solid: [loop, rod([0, 0.012, 0], [0, 0.13, 0], 0.0022, 5), rod([0, 0.115, 0], [0, 0.32, 0], 0.0085, 10), rod([0, 0.32, 0], [0, 0.332, 0], 0.011, 10)].map((g, i) => tint(place(g, 0, 0, 0, 0, 0, -lean), i < 2 ? 0x59606a : 0x5fa8d8)),
  };
};
/** A small porcelain crucible with a heap of powder in it, `CRUCIBLE.powder` up. Its origin is the middle of its base. */
export const CRUCIBLE = { r: 0.05, h: 0.052, powder: 0.05 } as const;
export const crucible = (powder: number): Shape => ({
  solid: [tint(lathe([[0, 0], [0.03, 0], [CRUCIBLE.r, CRUCIBLE.h], [CRUCIBLE.r - 0.006, CRUCIBLE.h], [0.028, 0.008], [0, 0.008]], 20), 0xf4f3ee), tint(lathe([[0.041, 0.04], [0.03, 0.048], [0.014, 0.054], [0, 0.056]], 16), powder)],
});

/** Flames of one salt after another: a tall flame whose colour can be set, with the light it throws round it. */
export class Plume {
  readonly object = new THREE.Group();
  private readonly outer: THREE.MeshBasicMaterial;
  private readonly inner: THREE.MeshBasicMaterial;
  private readonly glow: THREE.SpriteMaterial;
  private readonly shell: THREE.Mesh;
  private readonly core: THREE.Mesh;
  private readonly white = new THREE.Color(0xffffff);
  private t = 0;

  /** `h` is the height of the flame in metres */
  constructor(private readonly h = 0.26) {
    const shape = lathe([[0.004, 0], [0.024, 0.1], [0.036, 0.28], [0.031, 0.5], [0.018, 0.76], [0.006, 0.94], [0, 1]], 16);
    // it fades towards its tip
    const p = shape.attributes.position;
    const a = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) a.set([1, 1, 1, Math.min(1, 1.25 - p.getY(i))], i * 4);
    shape.setAttribute('color', new THREE.BufferAttribute(a, 4));
    const mat = (o: number) => new THREE.MeshBasicMaterial({ transparent: true, opacity: o, vertexColors: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    this.outer = mat(0.62);
    this.inner = mat(0.8);
    this.glow = new THREE.SpriteMaterial({ map: glowTex(64), transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    this.shell = new THREE.Mesh(shape, this.outer);
    this.core = new THREE.Mesh(shape, this.inner);
    const halo = new THREE.Sprite(this.glow);
    halo.position.y = h * 0.45;
    halo.scale.setScalar(h * 2.4);
    halo.renderOrder = 6;
    this.shell.renderOrder = 7;
    this.core.renderOrder = 8;
    this.object.add(halo, this.shell, this.core);
    this.object.visible = false;
  }

  /** strength: 0 (none) to 1 */
  set(colour: THREE.Color, strength: number, dt: number, still = false): void {
    this.object.visible = strength > 0.01;
    if (!this.object.visible) return;
    this.t += dt;
    const wave = still ? 0 : Math.sin(this.t * 19) * 0.05 + Math.sin(this.t * 31) * 0.035;
    const s = 0.4 + 0.6 * strength;
    this.shell.scale.set(1 + wave * 0.6, this.h * s * (1 + wave), 1 + wave * 0.6);
    this.core.scale.set(0.55, this.h * s * 0.7 * (1 - wave), 0.55);
    this.outer.color.copy(colour);
    this.inner.color.copy(colour).lerp(this.white, 0.35);
    this.glow.color.copy(colour);
    this.outer.opacity = 0.75 * strength;
    this.inner.opacity = 0.8 * strength;
    this.glow.opacity = 0.5 * strength;
  }

  dispose(): void {
    this.object.removeFromParent();
    this.shell.geometry.dispose();
    this.outer.dispose();
    this.inner.dispose();
    this.glow.map?.dispose();
    this.glow.dispose();
  }
}

/** A crocodile clip that points up: its jaws are at its origin and the lead leaves it below. */
export const crocodile = (colour: number): Shape => ({
  solid: [
    tint(place(new THREE.BoxGeometry(0.008, 0.034, 0.012), -0.0065, -0.012, 0, 0, 0, 0.16), 0xb8bfc6),
    tint(place(new THREE.BoxGeometry(0.008, 0.034, 0.012), 0.0065, -0.012, 0, 0, 0, -0.16), 0xb8bfc6),
    tint(place(new THREE.CylinderGeometry(0.014, 0.009, 0.055, 10), 0, -0.054, 0), colour),
  ],
});

/** A lead: an insulated wire that hangs between a fixed end and a clip that is moved about. */
export class Lead {
  readonly wire: Hose;
  private readonly p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

  constructor(colour: number, private readonly from: THREE.Vector3, private readonly out: THREE.Vector3) {
    this.wire = new Hose(0.0075, colour, 26);
  }

  /** The clip's lower end, and the way the wire leaves it. */
  set(to: THREE.Vector3, leave: THREE.Vector3): void {
    const [a, a2, b2, b] = this.p;
    a.copy(this.from);
    a2.copy(this.from).add(this.out);
    b.copy(to);
    b2.copy(to).add(leave);
    this.wire.set(a, a2, b2, b);
  }

  dispose(): void {
    this.wire.dispose();
  }
}

/** Lines of text on a small plate: the first in the display face, the others in the text face. */
export const words =
  (lines: string[], o: { ink?: string; back?: string | null; bar?: string } = {}) =>
  (c: CanvasRenderingContext2D, w: number, h: number): void => {
    if (o.back !== null) {
      c.fillStyle = o.back ?? '#ffffff';
      c.fillRect(0, 0, w, h);
    }
    if (o.bar) {
      c.fillStyle = o.bar;
      c.fillRect(0, 0, w, Math.max(3, h * 0.08));
    }
    c.fillStyle = o.ink ?? '#1c2233';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    lines.forEach((t, i) => {
      c.font = `${i ? 700 : 800} ${(h / lines.length) * 0.66}px ${i ? BODY : FONT}`;
      c.fillText(t, w / 2, ((i + 0.55) / lines.length) * h, w * 0.93);
    });
  };
