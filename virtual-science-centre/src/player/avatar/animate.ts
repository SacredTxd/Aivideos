// Procedural animation: no clips, just rules. The legs are solved from where each foot should be (planted on the
// ground while it bears weight, so feet do not slide; the figures of each gait are in gait.ts), and the rest of the
// body follows: hips and shoulders turn against each other, arms and hands swing on springs, so they lag a little
// behind and overshoot when a movement stops, and the trunk leans into a start, a turn, a slope and a landing.
import { Euler, Quaternion, Vector3 } from 'three';
import { clamp, damp, lerp, smooth, TAU } from '../../core/math';
import type { AvatarState } from '../avatarTypes';
import type { BodyPose } from '../../pose/body';
import { gaitAt, landing, leaving, newGait, roll, stand, strideOf, swing, type FootPose, type Gait } from './gait';
import { holdPose } from './hold';
import { ARM_OUT, type Rig } from './rig';

const LONG = new Vector3(0, 0, 1);
/** turn of the raised hand so the palm faces forwards in a wave */
const WAVE_TWIST = 1.35;
/** how far each thigh turns out from straight ahead when sitting astride: the feet then hang 0.26 m to either side, 0.335 m ahead */
const ASTRIDE = 0.489;
/** the quickest that a knee or a hip turns, in radians a second */
const JOINT_SPEED = 19;
/** the toes point out a little */
const TOE_OUT = 0.11;
/** standing at ease, the ankles are a little behind the hips, so the weight is over the middle of the feet; one foot is slightly ahead */
const AT_EASE = [-0.01, -0.044] as const;

/** What the avatar measures of its own movement: how fast it turns (radians a second, to the left is positive) and climbs (m/s). */
export interface Motion {
  turn: number;
  climb: number;
}
const STILL: Motion = { turn: 0, climb: 0 };

/** Something that follows its target like a weight on a spring: `w` is how quick it is, `z` how well damped (1: no overshoot). */
class Spring {
  v = 0;
  constructor(public x = 0) {}
  to(target: number, w: number, z: number, dt: number): number {
    const n = Math.max(1, Math.ceil(dt * 80));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += ((target - this.x) * w * w - 2 * z * w * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

/** the springs of one arm */
interface ArmSprings {
  swing: Spring;
  out: Spring;
  elbow: Spring;
  hand: Spring;
}
const armSprings = (): ArmSprings => ({ swing: new Spring(), out: new Spring(), elbow: new Spring(0.2), hand: new Spring() });
const ARM_W = 21;
const ARM_Z = 0.72;

const foot = (): FootPose => ({ z: 0, y: 0, pitch: 0, toe: 0 });
const from = foot();
const to = foot();

/** Where one foot should be at a point p (0..1) in its cycle. It lands at p = 0. */
export function footAt(p: number, g: Gait, stride: number, ankle: number, k: number, out: FootPose): FootPose {
  if (p < g.stance) {
    const u = p / g.stance;
    return stand(lerp(landing(g, stride), leaving(g, stride), u), roll(u, g), ankle, k, out);
  }
  stand(leaving(g, stride), g.toeOff, ankle, k, from);
  stand(landing(g, stride), g.strike, ankle, k, to);
  return swing((p - g.stance) / (1 - g.stance), from, to, stride * (1 - g.stance), g, ankle, k, out);
}

const joint = new Vector3();
const line = new Vector3();
const turned = new Quaternion();
const flat = new Euler();

export class Animator {
  /** walk cycle, 0..1; the left foot lands at 0 */
  phase = 0;
  /** how far the whole body leans over into a turn, in radians: the avatar tilts its mesh by this */
  bank = 0;
  private time = 0;
  private move = 0;
  private speed = 0;
  /** the speed whose way of walking is shown */
  private style = 0;
  private lastV = 0;
  private air = 0;
  private talk = 0;
  private wave = 0;
  private sit = 0;
  private spread = 0;
  private thrill = 0;
  /** in the air: lying on the wind, hanging in a harness, standing and reaching up; and where the hands are */
  private flat = 0;
  private hung = 0;
  private stood = 0;
  private drift = 0;
  private pulls = [0, 0];
  private swimMix = 0;
  private swimPhase = 0;
  private hold = 0;
  private held: BodyPose | null = null;
  private blink = 0;
  private nextBlink = 1.5;
  private hipY = 0;
  private gait: Gait = newGait();
  private hipLag = 0;
  private seed: number;
  private tail = 0;
  private tailV = 0;
  private slope = 0;
  private pivot = 0;
  /** the last speed upwards while off the ground: what a landing has to take up */
  private rise = 0;
  private wasDown = true;
  private readonly push = new Spring();
  private readonly land = new Spring();
  private readonly tilt = new Spring();
  private readonly look = new Spring();
  private readonly nod = new Spring();
  private glance = { yaw: 0, pitch: 0, next: 2, n: 0 };
  private readonly arms = [armSprings(), armSprings()] as const;
  private readonly feet = [foot(), foot()] as const;
  /** the thigh and the knee of each leg a moment ago, and whether there was one */
  private readonly joints: [number, number, number][] = [[0, 0, 0], [0, 0, 0]];
  private readonly turnOut = new Quaternion();

  constructor(private rig: Rig, seed = 0) {
    this.seed = seed;
    this.time = seed * 7.3;
    this.nextBlink = 1 + (seed % 3);
  }

  /** a steady stream of numbers from 0 to 1, different for each character */
  private chance(n: number): number {
    const x = Math.sin((n + this.seed * 17.17) * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  /** Put every bone back in the bind pose. */
  private reset(): void {
    const { bones, rest } = this.rig;
    for (let i = 0; i < bones.length; i++) {
      bones[i].position.copy(rest[i]);
      bones[i].rotation.set(0, 0, 0);
      bones[i].scale.set(1, 1, 1);
    }
  }

  /**
   * Turn the thigh, the shin and the foot so that the ankle comes to (x, y, z), measured from the point on the ground
   * under the character's middle, with the sole at that pitch, whatever the pelvis is doing.
   */
  private solveLeg(side: 0 | 1, x: number, f: FootPose, dt: number): void {
    const { bone, build } = this.rig;
    const [leg, shin, ft, toe, at] = side === 0 ? [bone.legL, bone.shinL, bone.footL, bone.toeL, build.at.legL] : [bone.legR, bone.shinR, bone.footR, bone.toeR, build.at.legR];
    const hips = bone.hips;
    const l1 = build.thigh;
    const l2 = build.shin;
    joint.copy(at).sub(build.at.hips).applyQuaternion(hips.quaternion).add(hips.position);
    turned.copy(hips.quaternion).invert();
    line.set(x, f.y, f.z).sub(joint).applyQuaternion(turned);
    const d = clamp(line.length(), 0.12, (l1 + l2) * 0.9992);
    const knee = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
    // the ankle as the bent knee leaves it, down and back from the hip, before the thigh turns
    const down = l1 + l2 * Math.cos(knee);
    const back = l2 * Math.sin(knee);
    const out = Math.asin(clamp(line.x / down, -0.6, 0.6));
    // as one kind of step goes over into another a joint may be asked for more than it can do: it takes a moment longer
    const last = this.joints[side];
    const most = JOINT_SPEED * dt;
    const ease = (to: number, i: 0 | 1): number => (last[i] = dt > 0 && last[2] ? clamp(to, last[i] - most, last[i] + most) : to);
    leg.rotation.set(ease(Math.atan2(-back, down * Math.cos(out)) - Math.atan2(line.z, -line.y), 0), 0, out);
    shin.rotation.x = ease(knee, 1);
    last[2] = 1;
    turned.copy(hips.quaternion).multiply(leg.quaternion).multiply(shin.quaternion).invert();
    ft.quaternion.setFromEuler(flat.set(f.pitch, (side === 0 ? 1 : -1) * TOE_OUT, 0, 'YXZ')).premultiply(turned);
    toe.rotation.x = f.toe;
  }

  update(dt: number, state: AvatarState, motion: Motion = STILL): void {
    const { bone, build } = this.rig;
    const k = build.k;
    this.time += dt;
    const t = this.time;
    const v = Math.max(0, state.speed);
    const free = !state.seated && !state.pose && state.swim === undefined && !state.flight;
    this.speed += (v - this.speed) * damp(16, dt);
    this.move += ((v > 0.25 ? 1 : 0) - this.move) * damp(v > 0.25 ? 11 : 8, dt);
    this.air += ((state.grounded ? 0 : 1) - this.air) * damp(state.grounded ? 16 : 10, dt);
    this.talk += ((state.talking ? 1 : 0) - this.talk) * damp(6, dt);
    this.wave += ((state.waving ? 1 : 0) - this.wave) * damp(5, dt);
    this.sit += ((state.seated ? 1 : 0) - this.sit) * damp(8, dt);
    this.thrill += ((state.armsUp ? 1 : 0) - this.thrill) * damp(6, dt);
    const move = this.move;
    const air = this.air;
    const turning = free ? clamp(motion.turn, -9, 9) : 0;

    // ---- how the ground and the movement push on the body
    // starting off, the trunk leans forward; stopping, it leans back
    const push = this.push.to(state.grounded && dt > 0 ? clamp(((v - this.lastV) / dt) * 0.016, -0.13, 0.16) : 0, 9, 0.8, dt);
    this.lastV = v;
    this.slope += ((state.grounded && v > 0.6 && free ? clamp(motion.climb / v, -0.7, 0.7) : 0) - this.slope) * damp(7, dt);
    this.pivot += (smooth(0.7, 2.4, Math.abs(turning)) * (1 - move) * (state.grounded ? 1 : 0) - this.pivot) * damp(12, dt);
    // a landing bends the knees by as much as the fall was hard
    if (!state.grounded) this.rise = motion.climb;
    else if (!this.wasDown && this.rise < -1.5) this.land.v = Math.max(-8, this.rise) * 0.4 * (1 - 0.35 * move);
    this.wasDown = state.grounded;
    const land = clamp(this.land.to(0, 13, 0.6, dt), -0.2, 0.03);
    const going = smooth(-2.5, 3, this.rise);
    this.bank = this.tilt.to(-clamp(turning * v * 0.013, -0.12, 0.12) * (state.grounded ? 1 : 0.4), 9, 1, dt);

    // an adult takes longer steps at the same speed
    // the kind of step changes a little after the speed does: a walk goes over into a run within a step or two
    this.style += (this.speed - this.style) * damp(move < 0.3 ? 30 : 6.5, dt);
    const g = gaitAt(this.style / Math.sqrt(k), this.gait);
    const stride = strideOf(this.speed, g);
    if (v > 0.05) this.phase = (this.phase + (v * dt) / stride) % 1;
    else if (this.pivot > 0.02) this.phase = (this.phase + dt * 1.7) % 1;
    else if (move < 0.02) this.phase = 0.12; // come to rest ready to step off
    const ph = this.phase;
    const swinging = Math.sin(ph * TAU);
    const lead = Math.cos(ph * TAU); // +1 as the left foot lands in front
    const running = smooth(2.0, 2.7, this.style / Math.sqrt(k));

    this.reset();

    // ---- feet: the gait's targets, blended with standing at ease, steps on the spot and a jump
    const breath = Math.sin(t * 1.5 + this.seed);
    // standing, the weight rests on one leg for a while, then on the other
    const ease = Math.tanh(2.6 * Math.sin(t * 0.37 + this.seed * 2)) * (1 - move) * (1 - this.pivot) * (1 - air);
    const reach = (build.thigh + build.shin) * 0.996;
    // walking is highest over the standing leg; running is lowest there and highest in the air between steps
    const bob = g.bob * k * move * -(Math.cos((ph - 0.05) * TAU * 2) * (1 - running) + Math.cos((ph - g.stance * 0.46) * TAU * 2) * running);
    let hipY = build.hipHeight - (0.0025 + g.drop * move + 0.006 * this.pivot) * k + bob;
    const soft = 0.014 * k;
    for (const side of [0, 1] as const) {
      const p = (ph + side * 0.5) % 1;
      const f = footAt(p, g, stride, build.ankle, k, this.feet[side]);
      const rest = AT_EASE[side] * k;
      // where the two differ, the foot steps from one place to the other: it does not glide
      f.y = lerp(build.ankle, f.y, move) + 0.7 * move * (1 - move) * Math.abs(f.z - rest);
      f.z = lerp(rest, f.z, move);
      f.pitch *= move;
      f.toe *= move;
      const step = Math.max(0, (side === 0 ? -1 : 1) * swinging) * this.pivot;
      f.y += 0.055 * k * step;
      f.pitch += 0.3 * step;
      // it bears weight from the moment it lands
      const planted = p < g.stance ? 1 : smooth(0.9, 1, p);
      // on a slope the foot in front is higher, or lower, than the one behind, and the soles lie along the ground
      f.y += f.z * this.slope;
      f.pitch -= Math.atan(this.slope) * move;
      if (planted > 0) {
        // the hips stay low enough for a planted leg to reach: a smooth minimum that is exact away from the limit
        const at = p < g.stance ? f.z : landing(g, stride) * move;
        const most = f.y + Math.sqrt(Math.max(0.01, reach * reach - at * at));
        const h = Math.max(soft - Math.abs(hipY - most), 0) / soft;
        hipY += (Math.min(hipY, most) - h * h * soft * 0.25 - hipY) * planted * move;
      }
      // off the ground: on the way up one knee drives up and the other leg trails, on the way down both reach for the ground
      const far = 1 + 0.7 * running;
      const jz = side === 0 ? lerp(0.13, 0.2, going) * far : lerp(-0.1, -0.2, going) * far;
      const jy = side === 0 ? lerp(0.13, 0.34, going) : lerp(0.15, 0.2, going);
      const jp = side === 0 ? lerp(0.1, 0.3, going) : lerp(0.45, 1.0, going);
      f.z = lerp(f.z, jz * k, air);
      f.y = lerp(f.y, jy * k, air);
      f.pitch = lerp(f.pitch, jp, air);
      f.toe *= 1 - air;
    }

    // ---- hips
    hipY += air * 0.012 * k - 0.007 * k * Math.abs(ease);
    // only sudden changes are smoothed, so the steps stay exact
    this.hipLag += (0 - this.hipLag) * damp(14, dt);
    if (this.hipY !== 0 && Math.abs(hipY + this.hipLag - this.hipY) > 0.03 * k) this.hipLag = this.hipY - hipY;
    hipY += this.hipLag;
    this.hipY = hipY;
    hipY += land * k;
    const hips = bone.hips;
    const lean = (g.lean + this.slope * 0.35) * move;
    const pitching = lean + push - land * 1.5;
    hips.position.y = build.at.hips.y + (hipY - build.hipHeight);
    // over the standing foot at each step
    hips.position.x = (ease * 0.024 + swinging * g.sway * move) * k;
    hips.position.z = land * -0.1 * k;
    // the hip of the leading leg comes forward, and the side whose foot is in the air drops a little
    hips.rotation.y = -lead * g.turn * move * (1 - air) + ease * 0.05;
    hips.rotation.z = ease * 0.05 + Math.sin((ph + 0.05) * TAU) * g.tip * move * (1 - air);
    hips.rotation.x = pitching * 0.28;
    // feet land nearer the middle than the hips
    const apart = build.hipHalf + 0.006 * k * (1 - move) - g.narrow * k * move * (1 - air * 0.7);
    this.solveLeg(0, apart, this.feet[0], dt);
    this.solveLeg(1, -apart, this.feet[1], dt);

    // ---- spine, chest and head: the shoulders turn against the hips, and the head stays level and looks ahead
    const shoulders = Math.cos(ph * TAU - 0.18) * g.chest * move * (1 - air * 0.7);
    const twist = shoulders - hips.rotation.y;
    bone.spine.rotation.x = pitching * 0.5 + breath * 0.006 * (1 - move) + air * lerp(0.1, -0.06, going);
    bone.spine.rotation.y = twist * 0.42;
    bone.spine.rotation.z = -hips.rotation.z * 0.8;
    bone.chest.rotation.x = pitching * 0.36 - breath * 0.014 * (1 - move * 0.7) + Math.cos((ph - 0.05) * TAU * 2) * 0.016 * move;
    bone.chest.rotation.y = twist * 0.58;
    bone.chest.rotation.z = -hips.rotation.z * 0.55;

    // now and then the eyes and the head go to something else, stay there, and come back
    if (t > this.glance.next) {
      const n = (this.glance.n += 1);
      const back = n % 2 === 0;
      this.glance.yaw = back ? 0 : (this.chance(n) - 0.5) * 0.9;
      this.glance.pitch = back ? 0 : (this.chance(n + 0.37) - 0.6) * 0.22;
      this.glance.next = t + (back ? 2.2 : 1.1) + this.chance(n + 0.71) * 2.8;
    }
    const idle = (1 - move) * (1 - this.talk) * (1 - this.wave * 0.7) * (free ? 1 : 0);
    // the head goes round first in a turn, and the body follows
    const look = this.look.to(this.glance.yaw * idle + clamp(turning * 0.085, -0.45, 0.45), 9, 0.85, dt);
    const nod = this.nod.to(this.glance.pitch * idle, 7, 0.9, dt);
    const forward = hips.rotation.x + bone.spine.rotation.x + bone.chest.rotation.x;
    const tipped = hips.rotation.z + bone.spine.rotation.z + bone.chest.rotation.z;
    bone.neck.rotation.x = -forward * 0.42 + nod * 0.4;
    bone.neck.rotation.y = -shoulders * 0.4 + look * 0.4;
    bone.head.rotation.x = -forward * 0.5 + nod * 0.6 + breath * 0.008 * (1 - move) - air * 0.07;
    bone.head.rotation.y = -shoulders * 0.52 + look * 0.6;
    bone.head.rotation.z = -tipped * 0.8 + ease * 0.03 + clamp(-turning * v * 0.004, -0.05, 0.05);

    // ---- arms: they swing against the legs, on springs, and hang loosely when standing
    const w = this.speed > 0.05 ? TAU * (v / stride) : 0;
    const r = w / ARM_W;
    // the springs answer a little late: aim that much ahead
    const ahead = Math.atan2(2 * ARM_Z * r, 1 - r * r);
    for (const side of [0, 1] as const) {
      const s = side === 0 ? 1 : -1;
      const [clav, arm, fore, hand, fing] = side === 0 ? [bone.clavL, bone.armL, bone.foreL, bone.handL, bone.fingL] : [bone.clavR, bone.armR, bone.foreR, bone.handR, bone.fingR];
      const own = this.arms[side];
      // +1 in front. The left arm is back when the left foot lands (phase 0)
      const sw = -s * Math.cos(ph * TAU - 0.12 + ahead);
      const swing = own.swing.to((-sw * g.arm - lean * 0.45 + 0.1 * running) * move * (1 - air) + air * lerp(-0.25, -0.75 + s * 0.3 * running, going) + land * 1.4 - push * 0.5 + (1 - move) * (0.03 + s * 0.02), ARM_W, ARM_Z, dt);
      const out = own.out.to(air * lerp(0.75, 0.4, going) - land * 1.6 + 0.02 * breath * (1 - move) + (0.05 + 0.15 * running) * move + Math.abs(this.bank) * 0.5, 13, 0.6, dt);
      const elbow = own.elbow.to(lerp(0.2 + s * 0.04, g.elbow + g.fold * (0.5 + 0.5 * sw), move) * (1 - air) + air * 0.7 - land * 2, 19, 0.6, dt);
      const drag = own.hand.to(-0.08 + own.elbow.v * 0.035 - own.swing.v * 0.03, 15, 0.45, dt);
      clav.rotation.z = s * (breath * 0.014 * (1 - move) + out * 0.12);
      clav.rotation.y = s * swing * 0.16 * move;
      arm.rotation.x = swing;
      arm.rotation.z = -s * (ARM_OUT - 0.085) + s * out;
      arm.rotation.y = -s * g.inward * 0.62 * move * (1 - air);
      fore.rotation.x = -elbow;
      fore.rotation.y = -s * g.inward * 0.38 * move * (1 - air);
      fore.rotation.z = s * -0.05 * (1 - move);
      hand.rotation.x = clamp(drag, -0.45, 0.4);
      fing.rotation.z = -s * lerp(0.42 + s * 0.05, g.curl, move) * (1 - air * 0.6);

      // talking: forearms lift and the hands beat gently; the right hand does most of the work
      const tk = this.talk * (1 - move) * (1 - air);
      if (tk > 0.001) {
        const main = side === 1;
        const beat = Math.sin(t * (main ? 4.6 : 3.7) + side);
        arm.rotation.x = lerp(arm.rotation.x, main ? -0.42 + beat * 0.05 : -0.16, tk);
        arm.rotation.z = lerp(arm.rotation.z, -s * (ARM_OUT - 0.175), tk);
        fore.rotation.x = lerp(fore.rotation.x, main ? -1.25 + beat * 0.16 : -0.55 + beat * 0.07, tk);
        fore.rotation.y = lerp(fore.rotation.y, -s * (main ? 0.32 + Math.cos(t * 2.3) * 0.1 : 0.22), tk);
        hand.rotation.y = lerp(hand.rotation.y, s * (main ? 0.9 : 0.3), tk);
        hand.rotation.x = lerp(hand.rotation.x, main ? -0.2 + beat * 0.2 : 0, tk);
        fing.rotation.z = lerp(fing.rotation.z, -s * 0.22, tk);
      }
    }
    const tk = this.talk * (1 - move);
    bone.head.rotation.x += Math.sin(t * 4.6) * 0.03 * tk;
    bone.head.rotation.z += Math.sin(t * 1.9) * 0.035 * tk;
    bone.chest.rotation.y += Math.sin(t * 1.3) * 0.03 * tk;

    // waving: right arm up, forearm swinging from the elbow
    const wv = this.wave * (1 - air);
    if (wv > 0.001) {
      const beat = Math.sin(t * 7.2);
      bone.clavR.rotation.z = lerp(bone.clavR.rotation.z, -0.22, wv);
      bone.armR.rotation.x = lerp(bone.armR.rotation.x, 0.08, wv);
      bone.armR.rotation.y = lerp(bone.armR.rotation.y, 0, wv);
      bone.armR.rotation.z = lerp(bone.armR.rotation.z, -(1.5 - ARM_OUT), wv);
      bone.foreR.rotation.x = lerp(bone.foreR.rotation.x, -0.15, wv);
      bone.foreR.rotation.y = lerp(bone.foreR.rotation.y, 0, wv);
      bone.handR.rotation.y = lerp(bone.handR.rotation.y, WAVE_TWIST, wv);
      bone.foreR.rotation.z = lerp(bone.foreR.rotation.z, -(1.2 + beat * 0.36), wv);
      bone.handR.rotation.x = lerp(bone.handR.rotation.x, 0, wv);
      bone.handR.rotation.z = lerp(bone.handR.rotation.z, -beat * 0.2, wv);
      bone.fingR.rotation.z = lerp(bone.fingR.rotation.z, 0, wv);
      bone.head.rotation.z += 0.05 * wv;
      bone.chest.rotation.z += 0.03 * wv;
    }

    // ---- seated on a ride: the pelvis comes down to the seat, thighs forward, shins down, feet flat on the floor
    const st = this.sit;
    if (st > 0.001) {
      const hips = bone.hips;
      const seatHip = build.shin + build.ankle;
      hips.position.y = lerp(hips.position.y, build.at.hips.y + (seatHip - build.hipHeight), st);
      hips.position.x = lerp(hips.position.x, 0, st);
      hips.position.z = lerp(hips.position.z, 0, st);
      hips.rotation.set(lerp(hips.rotation.x, 0, st), lerp(hips.rotation.y, 0, st), lerp(hips.rotation.z, 0, st));
      for (const [leg, shin, foot] of [[bone.legL, bone.shinL, bone.footL], [bone.legR, bone.shinR, bone.footR]] as const) {
        leg.rotation.x = lerp(leg.rotation.x, -Math.PI / 2, st);
        leg.rotation.z = lerp(leg.rotation.z, 0, st);
        shin.rotation.x = lerp(shin.rotation.x, Math.PI / 2, st);
        foot.rotation.set(lerp(foot.rotation.x, 0, st), lerp(foot.rotation.y, 0, st), lerp(foot.rotation.z, 0, st));
      }
      // astride: the thighs turn out, and each knee takes that turn back so that the shins hang straight down
      this.spread += ((state.astride ? 1 : 0) - this.spread) * damp(10, dt);
      if (this.spread > 0.001) {
        const out = ASTRIDE * this.spread * st;
        for (const [s, leg, shin] of [[1, bone.legL, bone.shinL], [-1, bone.legR, bone.shinR]] as const) {
          leg.rotation.z += s * out;
          shin.quaternion.premultiply(this.turnOut.setFromAxisAngle(LONG, -s * out));
        }
      }
      // hands rest on the lap bar unless they are in the air
      for (const side of [0, 1] as const) {
        const [arm, fore] = side === 0 ? [bone.armL, bone.foreL] : [bone.armR, bone.foreR];
        arm.rotation.x = lerp(arm.rotation.x, -0.55, st);
        fore.rotation.x = lerp(fore.rotation.x, -0.75, st);
      }
    }

    // ---- both arms in the air
    const up = this.thrill;
    if (up > 0.001) {
      for (const side of [0, 1] as const) {
        const s = side === 0 ? 1 : -1;
        const [arm, fore, hand] = side === 0 ? [bone.armL, bone.foreL, bone.handL] : [bone.armR, bone.foreR, bone.handR];
        const shake = Math.sin(t * 11 + side * 1.7) * 0.05;
        arm.rotation.x = lerp(arm.rotation.x, 0.08, up);
        arm.rotation.y = lerp(arm.rotation.y, 0, up);
        // 2.7 rad from hanging straight down: nearly overhead and a little apart
        arm.rotation.z = lerp(arm.rotation.z, s * (2.7 - ARM_OUT) + shake, up);
        fore.rotation.x = lerp(fore.rotation.x, -0.15, up);
        fore.rotation.y = lerp(fore.rotation.y, 0, up);
        fore.rotation.z = lerp(fore.rotation.z, s * 0.2, up);
        hand.rotation.x = lerp(hand.rotation.x, 0, up);
      }
    }

    // ---- swimming: a flutter kick, arms trailing when under way and sculling when still, the head lifted to look ahead
    this.swimMix += ((state.swim === undefined ? 0 : 1) - this.swimMix) * damp(5, dt);
    const sw = this.swimMix;
    if (sw > 0.001) {
      // 0 = treading water, 1 = kicking along at full speed
      const go = clamp(state.swim ?? 0, 0, 1);
      this.swimPhase += dt * (2.2 + 5.2 * go);
      const kick = Math.sin(this.swimPhase);
      const reach = 0.16 + 0.2 * go;
      for (const side of [0, 1] as const) {
        const s = side === 0 ? 1 : -1;
        const [leg, shin, foot] = side === 0 ? [bone.legL, bone.shinL, bone.footL] : [bone.legR, bone.shinR, bone.footR];
        leg.rotation.x = lerp(leg.rotation.x, 0.06 + s * kick * reach, sw);
        leg.rotation.z = lerp(leg.rotation.z, 0, sw);
        // the knee gives a little on the down stroke, and the toes point back like a fin
        shin.rotation.x = lerp(shin.rotation.x, 0.1 + Math.max(0, -s * kick) * 0.3 * (0.5 + 0.5 * go), sw);
        foot.rotation.set(lerp(foot.rotation.x, 0.9, sw), lerp(foot.rotation.y, 0, sw), lerp(foot.rotation.z, 0, sw));
        const [arm, fore, hand] = side === 0 ? [bone.armL, bone.foreL, bone.handL] : [bone.armR, bone.foreR, bone.handR];
        const scull = Math.sin(t * 2.4 + side * 0.8);
        arm.rotation.x = lerp(arm.rotation.x, lerp(-0.25 + 0.05 * scull, 0.3, go), sw);
        arm.rotation.y = lerp(arm.rotation.y, 0, sw);
        // a little out to the sides when still (0.6 rad from hanging), close along the body when under way
        arm.rotation.z = lerp(arm.rotation.z, s * (lerp(0.6 + 0.12 * scull, 0.12, go) - ARM_OUT), sw);
        fore.rotation.x = lerp(fore.rotation.x, lerp(-0.9 + 0.2 * scull, -0.1, go), sw);
        fore.rotation.y = lerp(fore.rotation.y, 0, sw);
        hand.rotation.x = lerp(hand.rotation.x, 0, sw);
      }
      bone.spine.rotation.x = lerp(bone.spine.rotation.x, -0.08 * go, sw);
      bone.neck.rotation.x = lerp(bone.neck.rotation.x, -0.35 * go, sw);
      bone.head.rotation.x = lerp(bone.head.rotation.x, -0.55 * go, sw);
    }

    // ---- in the air, under a parachute or in a balloon's basket
    this.inFlight(dt, state.flight ?? null, t);

    // ---- a pose to hold: eased into and out of, and followed exactly while it lasts
    this.hold += ((state.pose ? 1 : 0) - this.hold) * damp(7, dt);
    if (state.pose) this.held = state.pose;
    if (this.held && this.hold > 0.004) holdPose(this.rig, this.held, this.hold > 0.985 ? 1 : this.hold);
    else if (!state.pose) this.held = null;

    // ---- blink
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) {
      this.blink = 0.13;
      this.nextBlink = 2.2 + ((Math.sin(t * 12.9898 + this.seed) * 43758.5453) % 1 + 1) % 1 * 3.2;
    }
    if (this.blink > 0) {
      this.blink -= dt;
      // draw the eyes back into the head, leaving the closed-eye line on the skin
      bone.eyes.position.z -= 0.03;
    }

    // ---- a ponytail or long hair trails a little behind the movement
    const pull = move * (0.1 + running * 0.25) + Math.cos(ph * TAU * 2) * 0.05 * move * (1 + running) + air * lerp(-0.25, 0.4, going);
    this.tailV += ((pull - this.tail) * 60 - this.tailV * 9) * dt;
    this.tail = clamp(this.tail + this.tailV * dt, -0.3, 0.7);
    bone.tail.rotation.x = this.tail;
    bone.tail.rotation.z = -swinging * 0.07 * move * (1 + 0.6 * running) - this.bank * 0.6;
  }

  private inFlight(dt: number, flight: AvatarState['flight'] | null, t: number): void {
    const { bone } = this.rig;
    const pose = flight?.pose;
    this.flat += ((pose === 'fall' ? 1 : 0) - this.flat) * damp(5, dt);
    this.hung += ((pose === 'hang' ? 1 : 0) - this.hung) * damp(4, dt);
    this.stood += ((pose === 'stand' ? 1 : 0) - this.stood) * damp(8, dt);
    this.drift += ((pose === 'float' ? 1 : 0) - this.drift) * damp(4, dt);
    this.pulls[0] += ((flight?.left ?? 0) - this.pulls[0]) * damp(12, dt);
    this.pulls[1] += ((flight?.right ?? 0) - this.pulls[1]) * damp(12, dt);
    const [fall, hang, stand, float] = [this.flat, this.hung, this.stood, this.drift];
    if (fall + hang + stand + float < 0.002) return;
    for (const side of [0, 1] as const) {
      const s = side === 0 ? 1 : -1;
      const pull = this.pulls[side];
      const [arm, fore, hand] = side === 0 ? [bone.armL, bone.foreL, bone.handL] : [bone.armR, bone.foreR, bone.handR];
      const [leg, shin, foot] = side === 0 ? [bone.legL, bone.shinL, bone.footL] : [bone.legR, bone.shinR, bone.footR];
      // the wind shakes what it can get hold of
      const flap = Math.sin(t * 13 + side * 2.1) * 0.025 + Math.sin(t * 7.7 + side) * 0.02;
      const turn = (o: { rotation: { x: number; y: number; z: number } }, x: number, y: number, z: number, k: number): void => {
        o.rotation.x = lerp(o.rotation.x, x, k);
        o.rotation.y = lerp(o.rotation.y, y, k);
        o.rotation.z = lerp(o.rotation.z, z, k);
      };
      if (fall > 0.001) {
        // flat on the wind: upper arms out to the sides, forearms towards the head, knees bent, all pushed a little up by the air
        turn(arm, 0.32 + flap, 0, s * (1.62 - ARM_OUT + flap), fall);
        turn(fore, 0.1, 0, s * (1.05 + flap), fall);
        turn(hand, 0, 0, s * 0.1, fall);
        turn(leg, 0.2 + flap * 0.5, 0, s * 0.24, fall);
        turn(shin, 0.85 + flap, 0, 0, fall);
        turn(foot, 0.7, 0, 0, fall);
      }
      if (hang > 0.001) {
        // both hands up at the steering handles; a pulled handle comes down beside the shoulder, then to the waist
        turn(arm, lerp(-0.12, 0.15, pull), 0, s * (lerp(2.75, 0.75, pull) - ARM_OUT), hang);
        turn(fore, lerp(-0.25, -0.5, pull), 0, s * lerp(0.28, 1.15, pull), hang);
        turn(hand, 0, 0, 0, hang);
        const sway = Math.sin(t * 1.3 + side * 0.9) * 0.05;
        turn(leg, -0.16 + sway + s * 0.05, 0, s * 0.05, hang);
        turn(shin, 0.24 - sway * 0.6, 0, 0, hang);
        turn(foot, 0.35, 0, 0, hang);
      }
      if (float > 0.001) {
        // nothing pulls the limbs down: arms up in front, hips and knees a little bent, as astronauts float when they rest
        const slow = Math.sin(t * 0.7 + side * 1.9) * 0.09;
        turn(arm, lerp(-0.75, -1.35, pull) + slow, 0, s * (lerp(0.95, 0.5, pull) - ARM_OUT + slow * 0.6), float);
        turn(fore, -0.85 - slow, 0, s * 0.1, float);
        turn(hand, 0.15, 0, 0, float);
        turn(leg, -0.85 - slow * 0.7 + s * 0.16, 0, s * 0.16, float);
        turn(shin, 1.3 + slow - s * 0.12, 0, 0, float);
        turn(foot, 0.5, 0, 0, float);
      }
      const reach = stand * pull;
      if (reach > 0.001) {
        turn(arm, -0.35, 0, s * (2.72 - ARM_OUT), reach);
        turn(fore, -0.2, 0, s * 0.22, reach);
        turn(hand, 0, 0, 0, reach);
      }
    }
    if (fall > 0.001) {
      // the back is arched, and the head is up to look ahead
      bone.hips.rotation.x = lerp(bone.hips.rotation.x, 0, fall);
      bone.spine.rotation.x = lerp(bone.spine.rotation.x, -0.16, fall);
      bone.chest.rotation.x = lerp(bone.chest.rotation.x, -0.14, fall);
      bone.neck.rotation.x = lerp(bone.neck.rotation.x, -0.3, fall);
      bone.head.rotation.x = lerp(bone.head.rotation.x, -0.42, fall);
    }
    if (hang > 0.001) bone.head.rotation.x = lerp(bone.head.rotation.x, 0.1, hang);
  }
}
