// What the laboratory's bench experiments share: carrying a part of the apparatus to its place by hand, or sending
// it there with a button, and the line the bench says for a moment (why a place is wrong, what just happened).
// Everything is worked in the exhibit's own space: x along the bench, y up, z towards the visitor.
import * as THREE from 'three';
import type { CameraShot } from '../../../core/types';
import { fittedShot } from '../../arrows';
import { Hands, onPlane, type Handle } from '../../hands';
import { panelTakesHalf } from '../../panel';
import type { SimContext } from '../types';

/**
 * The view of a bench. A narrow screen stands back until `halfWidth` metres either side are in view. In a
 * wide but low window the panel takes the lower half: there the view stands back until the whole bench fits between
 * the question and the panel.
 */
export function benchShot(ctx: SimContext, halfWidth: number): { get(): CameraShot } {
  const fitted = fittedShot(ctx.shot, ctx.camera, halfWidth);
  const { position, target, fov } = ctx.shot;
  const low: CameraShot = { position: position.clone().sub(target).multiplyScalar(1.4).add(target), target, fov };
  return { get: () => (ctx.camera.aspect > 1.9 && panelTakesHalf() ? low : fitted.get()) };
}

const Z = new THREE.Vector3(0, 0, 1);
const _p = new THREE.Vector3();

/** Something that is carried from place to place: where it is, and the hop it is on. */
export class Mover {
  readonly at = new THREE.Vector3();
  private readonly from = new THREE.Vector3();
  private readonly to = new THREE.Vector3();
  private t = 1;
  private time = 0.5;
  held = false;

  constructor(at: THREE.Vector3, private readonly hop = 0.08) {
    this.at.copy(at);
    this.to.copy(at);
  }

  get still(): boolean {
    return this.t >= 1 && !this.held;
  }

  send(to: THREE.Vector3, seconds = 0.5): void {
    this.from.copy(this.at);
    this.to.copy(to);
    this.t = 0;
    this.time = seconds;
  }

  put(at: THREE.Vector3): void {
    this.at.copy(at);
    this.to.copy(at);
    this.t = 1;
  }

  step(dt: number): void {
    if (this.held || this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / this.time);
    const e = this.t * this.t * (3 - 2 * this.t);
    this.at.lerpVectors(this.from, this.to, e);
    this.at.y += Math.sin(Math.PI * e) * this.hop;
  }
}

/** A place a part can be let go at. */
export interface Spot<S extends string> {
  id: S;
  at: THREE.Vector3;
  /** how near the part has to be, in metres */
  r: number;
}

export interface PartOptions<S extends string> {
  object: THREE.Object3D;
  /** where it is now */
  mover: Mover;
  /** a ring over it until it is first used: always, or only while this says so */
  hint?: boolean | (() => boolean);
  enabled?: () => boolean;
  /** the point of the part that is brought to a spot, from its own origin */
  tip?: THREE.Vector3;
  spots: () => Spot<S>[];
  /** let go: at a spot, or (null) nowhere in particular. Send the mover where it should go. */
  drop(spot: S | null): void;
  /** pressed without moving: does what its button does */
  tap?(): void;
  /** called while it is carried */
  carry?(at: THREE.Vector3): void;
}

export class Bench {
  readonly hands: Hands;
  note = '';
  private noteT = 0;
  private readonly inverse = new THREE.Matrix4();
  private readonly ray = new THREE.Ray();
  private readonly hit = new THREE.Vector3();
  private readonly movers: { mover: Mover; object: THREE.Object3D }[] = [];

  constructor(private readonly ctx: SimContext, private readonly root: THREE.Object3D) {
    this.hands = new Hands(ctx, ctx.world.dynamic);
  }

  /** The pointer's ray in the exhibit's own space. The same object each time. */
  local(ray: THREE.Ray): THREE.Ray {
    this.root.updateWorldMatrix(true, false);
    return this.ray.copy(ray).applyMatrix4(this.inverse.copy(this.root.matrixWorld).invert());
  }

  /** Where the pointer is in the upright plane that stands at z, facing the visitor. The same vector each time. */
  at(ray: THREE.Ray, z = 0): THREE.Vector3 | null {
    return onPlane(this.local(ray), _p.set(0, 0, z), Z, this.hit);
  }

  world(x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 {
    this.root.updateWorldMatrix(true, false);
    return out.set(x, y, z).applyMatrix4(this.root.matrixWorld);
  }

  say(text: string, seconds = 6): void {
    this.note = text;
    this.noteT = seconds;
  }

  refuse(why: string): false {
    if (why) this.say(why);
    this.ctx.sound('wrong');
    return false;
  }

  /** A part that hops from place to place by its mover, but is handled in a way of its own. */
  follow(mover: Mover, object: THREE.Object3D): void {
    this.movers.push({ mover, object });
  }

  /** A handle whose ring shows only while `hint` says so: at other times it can still be tried, without a ring. */
  handle(h: Omit<Handle, 'hint'>, hint: boolean | (() => boolean) = false): void {
    if (typeof hint === 'boolean') {
      this.hands.add({ ...h, hint });
      return;
    }
    this.hands.add({ ...h, hint: true, enabled: () => (!h.enabled || h.enabled()) && hint() });
    this.hands.add({ ...h, enabled: () => (!h.enabled || h.enabled()) && !hint() });
  }

  /** A part to pick up and carry: it follows the pointer in the upright plane it stands in. */
  part<S extends string>(o: PartOptions<S>): void {
    // the point of the part that was taken hold of, in the part's own turning frame: it stays under the pointer
    const grip = new THREE.Vector3();
    const p = new THREE.Vector3();
    let z = 0;
    let moved = false;
    this.follow(o.mover, o.object);
    this.handle({
      object: o.object,
      enabled: o.enabled,
      onGrab: (ray) => {
        z = o.mover.at.z;
        moved = false;
        const h = this.at(ray, z);
        if (h) grip.copy(h).sub(o.mover.at).applyAxisAngle(Z, -o.object.rotation.z);
      },
      onDrag: (ray) => {
        const h = this.at(ray, z);
        if (!h) return;
        moved = true;
        o.mover.held = true;
        p.copy(grip).applyAxisAngle(Z, o.object.rotation.z);
        o.mover.at.set(Math.min(1.08, Math.max(-1.08, h.x - p.x)), Math.min(2.1, Math.max(0.925, h.y - p.y)), z);
        o.carry?.(o.mover.at);
      },
      onRelease: () => {
        if (!moved) return;
        moved = false;
        o.mover.held = false;
        p.copy(o.mover.at);
        if (o.tip) p.add(o.tip);
        let best: S | null = null;
        let near = Infinity;
        for (const s of o.spots()) {
          // judged on the screen's plane: the student cannot see how far forward a part is
          const d = Math.hypot(p.x - s.at.x, p.y - s.at.y) / s.r;
          if (d < 1 && d < near) {
            near = d;
            best = s.id;
          }
        }
        o.drop(best);
      },
      onTap: () => o.tap?.(),
    }, o.hint ?? false);
  }

  step(dt: number): void {
    if (this.noteT > 0) {
      this.noteT -= dt;
      if (this.noteT <= 0) this.note = '';
    }
    for (const { mover, object } of this.movers) {
      mover.step(dt);
      object.position.copy(mover.at);
    }
    this.hands.update(dt);
  }

  dispose(): void {
    this.hands.dispose();
  }
}
