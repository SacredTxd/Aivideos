// The animals in motion. All of one kind are one instanced mesh, so one draw call; where each is and which way it
// points is worked out here every frame, from the curves in paths.model.ts, and its body is bent by the water
// material's vertex shader. Nothing here runs while the tank is not on show.
import * as THREE from 'three';
import { clamp, damp, rng, smooth, TAU } from '../../core/math';
import type { Creature } from './fish';
import { Track, type SwimPath } from './paths.model';
import { waterMaterial, type Water } from './water';

const Y = new THREE.Vector3(0, 1, 0);
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const fwd = new THREE.Vector3();
const M = new THREE.Matrix4();
const S = new THREE.Vector3();

/** One kind of animal, drawn together. The figures of each go in `aSwim`: phase of the beat, strength, turn, brightness. */
export class Kind {
  readonly mesh: THREE.InstancedMesh;
  readonly swim: THREE.InstancedBufferAttribute;
  readonly at: THREE.Vector3[] = [];
  readonly size: number[] = [];

  constructor(name: string, readonly creature: Creature, water: Water, readonly count: number, material?: THREE.Material) {
    const g = creature.geometry;
    this.swim = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
    this.swim.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aSwim', this.swim);
    this.mesh = new THREE.InstancedMesh(g, material ?? waterMaterial(water, { map: creature.map, swim: creature.swim, size: creature.size, gloss: creature.gloss }), count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.name = `aqua-${name}`;
    // they move, so a box worked out once would be wrong: the room they are in decides whether they are drawn
    this.mesh.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      this.at.push(new THREE.Vector3());
      this.size.push(1);
    }
  }

  /** Stand animal i at a point, its nose along `dir`, tipped over sideways by `bank`. */
  place(i: number, p: THREE.Vector3, dir: THREE.Vector3, size: number, bank = 0): void {
    fwd.copy(dir).normalize();
    right.crossVectors(Y, fwd).normalize();
    up.crossVectors(fwd, right);
    if (bank) {
      const [c, s] = [Math.cos(bank), Math.sin(bank)];
      const ux = up.x * c + right.x * s;
      const uy = up.y * c + right.y * s;
      const uz = up.z * c + right.z * s;
      right.set(right.x * c - up.x * s, right.y * c - up.y * s, right.z * c - up.z * s);
      up.set(ux, uy, uz);
    }
    M.makeBasis(right, up, fwd).scale(S.set(size, size, size)).setPosition(p);
    this.mesh.setMatrixAt(i, M);
    this.at[i].copy(p);
    this.size[i] = size;
  }

  beat(i: number, phase: number, strength: number, turn: number, bright: number): void {
    this.swim.setXYZW(i, phase, strength, turn, bright);
  }

  /** The matrices and beats have changed. */
  sent(): void {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.swim.needsUpdate = true;
  }

  dispose(): void {
    this.creature.geometry.dispose();
    this.creature.map.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}

export interface ShoalOptions {
  /** length of the animals in metres, and how much it varies (0.1 = 10 % either way) */
  length: number;
  vary?: number;
  /** metres of the curve the shoal takes up; the whole curve if left out */
  along?: number;
  /** where on the curve it starts, 0..1 */
  from?: number;
  /** beats of the tail per second */
  beat: number;
  /** how hard it beats, 0..1 */
  strength: number;
  /** how far it leans into a turn */
  lean?: number;
  seed: number;
}

const at = new THREE.Vector3();
const ahead = new THREE.Vector3();
const side = new THREE.Vector3();
const goal = new THREE.Vector3();
const vel = new THREE.Vector3();

/**
 * Animals that go round and round a curve, each keeping its own place beside it, so that a shoal turns as one.
 * `gather` calls them to a point (the feed) and lets them go again.
 */
export class Shoal {
  readonly kind: Kind;
  readonly track: Track;
  private readonly offs: { s: number; u: number; v: number; w: number; phase: number; size: number; bright: number }[] = [];
  private readonly dirs: THREE.Vector3[] = [];
  private readonly last: THREE.Vector3[] = [];
  private s: number;
  private started = false;
  /** 0: on their way as usual; 1: all at the feed */
  private called = 0;

  constructor(name: string, creature: Creature, water: Water, count: number, private readonly path: SwimPath, private readonly o: ShoalOptions) {
    this.kind = new Kind(name, creature, water, count);
    this.track = new Track(path.points);
    const r = rng(o.seed);
    const along = o.along ?? this.track.length;
    for (let i = 0; i < count; i++) {
      // places inside a ball squashed to the shoal's shape, so that its edge is round
      let [u, v, w] = [0, 0, 0];
      if (path.spread[0] || path.spread[1]) do [u, v, w] = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]; while (u * u + v * v + (o.along ? w * w : 0) > 1);
      this.offs.push({ s: o.along ? (w * along) / 2 : (along * (i + r() * 0.5)) / count, u, v, w: r() * TAU, phase: r() * TAU, size: o.length * (1 + (r() * 2 - 1) * (o.vary ?? 0)), bright: 0.88 + r() * 0.24 });
      this.dirs.push(new THREE.Vector3(0, 0, 1));
      this.last.push(new THREE.Vector3());
    }
    this.s = (o.from ?? 0) * this.track.length;
    this.step(0, 0);
  }

  /** How far along its curve the shoal is, in metres. */
  get distance(): number {
    return this.s;
  }

  step(dt: number, t: number, call?: { x: number; y: number; z: number; k: number } | null): void {
    this.s = (this.s + this.path.speed * dt) % this.track.length;
    this.called += ((call?.k ?? 0) - this.called) * damp(0.9, dt);
    if (this.called < 0.001) this.called = 0;
    const [du, dv] = this.path.spread;
    const k = this.kind;
    for (let i = 0; i < k.count; i++) {
      const f = this.offs[i];
      const s = this.s + f.s + Math.sin(t * 0.21 + f.w) * 0.12 * f.size;
      this.track.point(s, at);
      this.track.point(s + Math.max(0.35, f.size * 0.6), ahead);
      ahead.sub(at).normalize();
      side.crossVectors(Y, ahead).normalize();
      const sway = Math.sin(t * 0.35 + f.w * 3);
      goal.copy(at).addScaledVector(side, du * (f.u * 0.92 + 0.08 * sway));
      goal.y += dv * (f.v * 0.92 + 0.08 * Math.sin(t * 0.29 + f.w));
      if (this.called && call) {
        // up first, then across, so that nobody cuts through the reef; there they circle under the feed
        const c = clamp(this.called * 1.15 - (i / k.count) * 0.15, 0, 1);
        const a = t * (0.9 + 0.35 * f.bright) + f.w;
        const r = 0.35 + 0.65 * Math.abs(f.u || Math.sin(f.w));
        goal.y += (Math.max(call.y - 0.18 - 0.5 * Math.abs(f.v) - 0.1 * Math.sin(a * 2.1), 3.05) - goal.y) * smooth(0, 0.4, c);
        const across = smooth(0.3, 0.95, c);
        goal.x += (call.x + Math.cos(a) * r - goal.x) * across;
        goal.z += (call.z + Math.sin(a) * r - goal.z) * across;
      }
      const d = this.dirs[i];
      let turn = 0;
      let speed = this.path.speed;
      if (this.started && dt > 0) {
        vel.subVectors(goal, this.last[i]).divideScalar(dt);
        speed = vel.length();
        if (speed > 0.02) {
          vel.divideScalar(speed);
          const was = Math.atan2(d.x, d.z);
          d.lerp(vel, damp(4.5, dt)).normalize();
          const now = Math.atan2(d.x, d.z);
          turn = (Math.atan2(Math.sin(now - was), Math.cos(now - was)) / dt) * 0.35;
        }
      } else d.copy(ahead);
      this.last[i].copy(goal);
      // (never head straight up or down)
      if (Math.abs(d.y) > 0.75) d.setY(Math.sign(d.y) * 0.75).normalize();
      f.phase += dt * TAU * this.o.beat * clamp(0.5 + (0.5 * speed) / this.path.speed, 0.6, 2);
      k.place(i, goal, d, f.size, clamp(turn * (this.o.lean ?? 0), -0.5, 0.5));
      k.beat(i, f.phase, this.o.strength * clamp(speed / this.path.speed, 0.7, 1.5), clamp(-turn * 0.4, -0.22, 0.22), f.bright);
    }
    this.started = true;
    k.sent();
  }

  /** The animal nearest to a ray, and how far along the ray it is; null if the ray passes them all by. */
  hit(ray: THREE.Ray, reach: number): number | null {
    return hitKind(this.kind, ray, reach);
  }

  dispose(): void {
    this.kind.dispose();
  }
}

const near = new THREE.Vector3();
/** Does the ray pass within an animal's own size (and never less than a fingertip on the screen) of any of a kind? */
export function hitKind(k: Kind, ray: THREE.Ray, reach: number): number | null {
  let best: number | null = null;
  for (let i = 0; i < k.mesh.count; i++) {
    ray.closestPointToPoint(k.at[i], near);
    const along = near.distanceTo(ray.origin);
    if (along > reach) continue;
    if (near.distanceTo(k.at[i]) < Math.max(k.size[i] * 0.32, along * 0.022) && (best === null || along < best)) best = along;
  }
  return best;
}
