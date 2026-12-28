// The hands' side of a bench (src/world/bench.ts): things that are carried from their place to where they are used, and
// wheels that are turned. A button that does the same sends a thing on its way by itself.
import * as THREE from 'three';
import type { BenchRig } from '../world/bench';
import { alongLine, type Hands, onPlane, Turner } from './hands';

const CARRY = 0.6;
const [_p, _q] = [new THREE.Vector3(), new THREE.Vector3()];

export interface CarryOptions {
  /** the box the hand finds: one of the rig's grips */
  grip: string;
  /** the grip's middle over the thing's own origin */
  lift?: number;
  rest: [number, number, number];
  goal: [number, number, number];
  /** how near the goal is near enough, in metres */
  near?: number;
  enabled(): boolean;
  /** it has arrived */
  done(): void;
}

/** A thing that is taken from its place and used where it belongs. After that it goes back by itself. */
export class Carried {
  readonly at = new THREE.Vector3();
  private readonly rest: THREE.Vector3;
  private readonly goal: THREE.Vector3;
  private held = false;
  private sent: number | null = null;
  private readonly from = new THREE.Vector3();
  private readonly offset = new THREE.Vector3();
  /** seconds for which it stays where it is used before it goes back */
  private stays = 0;

  constructor(private readonly rig: BenchRig, hands: Hands, private readonly o: CarryOptions) {
    this.rest = new THREE.Vector3(...o.rest);
    this.goal = new THREE.Vector3(...o.goal);
    this.at.copy(this.rest);
    const point = (ray: THREE.Ray, z: number): THREE.Vector3 | null => {
      const hit = onPlane(ray, rig.toWorld(_p.set(0, 1, z)), rig.front, _q);
      return hit ? rig.toLocal(hit) : null;
    };
    hands.add({
      object: rig.grips[o.grip],
      hint: true,
      enabled: () => o.enabled() && !this.busy,
      onGrab: (ray) => {
        this.held = true;
        const hit = point(ray, this.at.z);
        this.offset.copy(hit ?? this.at).sub(this.at);
      },
      onDrag: (ray) => {
        if (!this.held) return;
        const hit = point(ray, this.goal.z);
        if (!hit) return;
        this.at.set(hit.x - this.offset.x, Math.max(this.rest.y - 0.02, hit.y - this.offset.y), this.goal.z);
        if (Math.hypot(this.at.x - this.goal.x, this.at.y - this.goal.y) < (o.near ?? 0.13)) this.arrive();
      },
      onRelease: () => (this.held = false),
      onTap: () => this.send(),
    });
  }

  /** on its way, or at work where it is used */
  get busy(): boolean {
    return this.sent !== null || this.stays > 0;
  }
  /** how far it is from its place: 0 there, 1 at the goal */
  get out(): number {
    return Math.min(1, this.at.distanceTo(this.rest) / Math.max(0.01, this.goal.distanceTo(this.rest)));
  }
  private arrive(): void {
    this.held = false;
    this.sent = null;
    this.at.copy(this.goal);
    this.o.done();
  }
  /** what a button does */
  send(): void {
    if (!this.o.enabled() || this.busy || this.held) return;
    this.sent = 0;
    this.from.copy(this.at);
  }
  /** keep it where it is used for some seconds */
  stay(seconds: number): void {
    this.stays = seconds;
  }
  update(dt: number): void {
    if (this.sent !== null) {
      this.sent += dt / CARRY;
      const k = THREE.MathUtils.smoothstep(this.sent, 0, 1);
      this.at.lerpVectors(this.from, this.goal, k);
      this.at.y += Math.sin(Math.PI * k) * 0.06;
      if (this.sent >= 1) this.arrive();
    } else if (this.stays > 0) this.stays -= dt;
    else if (!this.held) this.at.lerp(this.rest, 1 - Math.exp(-8 * dt));
    this.rig.grip(this.o.grip, this.at.x, this.at.y + (this.o.lift ?? 0), this.at.z);
  }
}

/** A wheel or a crank that faces the visitor. `turned` gets how far it turned, in radians, clockwise counted positive. */
export function wheel(rig: BenchRig, hands: Hands, o: { grip: string; enabled(): boolean; turned(by: number): void; tap?(): void }): void {
  let turner: Turner | null = null;
  hands.add({
    object: rig.grips[o.grip],
    hint: true,
    enabled: () => o.enabled(),
    onGrab(ray) {
      const centre = rig.grips[o.grip].getWorldPosition(new THREE.Vector3());
      turner = new Turner(centre, rig.front.clone(), rig.up.clone());
      turner.grab(ray);
    },
    onDrag(ray) {
      if (turner && o.enabled()) o.turned(-turner.drag(ray));
    },
    onRelease: () => (turner = null),
    onTap: () => o.tap?.(),
  });
}

/** A handle that slides along a line. `get` and `set` go from 0 to 1 over `length` metres in the direction given (the bench's own). */
export function slider(rig: BenchRig, hands: Hands, o: { grip: string; along: 'x' | 'y'; length: number; get(): number; set(v: number): void; enabled(): boolean; released?(): void }): void {
  let from = 0;
  const origin = new THREE.Vector3();
  const dir = (): THREE.Vector3 => (o.along === 'x' ? rig.right : rig.up);
  hands.add({
    object: rig.grips[o.grip],
    hint: true,
    enabled: () => o.enabled(),
    onGrab(ray) {
      rig.grips[o.grip].getWorldPosition(origin);
      from = alongLine(ray, origin, dir()) - o.get() * o.length;
    },
    onDrag(ray) {
      if (o.enabled()) o.set(THREE.MathUtils.clamp((alongLine(ray, origin, dir()) - from) / o.length, 0, 1));
    },
    onRelease: () => o.released?.(),
  });
}

/** moves a number towards another by at most `by` */
export const towards = (now: number, to: number, by: number): number => now + THREE.MathUtils.clamp(to - now, -by, by);
