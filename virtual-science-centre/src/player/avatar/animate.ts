// Procedural animation: no clips, just a few rules. The legs are solved from where each foot should be
// (planted on the ground while it bears weight, so feet do not slide), and the rest of the body follows.
import { Quaternion, Vector3 } from 'three';
import { clamp, damp, lerp, smooth } from '../../core/math';
import type { AvatarState } from '../avatarTypes';
import type { BodyPose } from '../../pose/body';
import { holdPose } from './hold';
import { ARM_OUT, type Rig } from './rig';

/** gait figures at a few speeds; values in between are interpolated. Speeds in m/s. */
const GAIT: { v: number; cadence: number; stance: number; front: number; lift: number; lean: number; arm: number; elbow: number; toeOff: number; bob: number }[] = [
  // cadence = full cycles (two steps) a second; stance = share of the cycle a foot is down;
  // front = share of the planted distance that lies ahead of the hip
  { v: 0.3, cadence: 0.75, stance: 0.66, front: 0.46, lift: 0.035, lean: 0.01, arm: 0.1, elbow: 0.15, toeOff: 0.3, bob: 0.006 },
  { v: 1.4, cadence: 1.1, stance: 0.6, front: 0.42, lift: 0.06, lean: 0.03, arm: 0.36, elbow: 0.28, toeOff: 0.6, bob: 0.012 },
  { v: 2.2, cadence: 1.3, stance: 0.42, front: 0.42, lift: 0.11, lean: 0.07, arm: 0.5, elbow: 0.75, toeOff: 0.75, bob: 0.02 },
  { v: 3.2, cadence: 1.5, stance: 0.3, front: 0.4, lift: 0.17, lean: 0.11, arm: 0.55, elbow: 1.32, toeOff: 0.9, bob: 0.022 },
  { v: 5.6, cadence: 1.85, stance: 0.215, front: 0.36, lift: 0.27, lean: 0.2, arm: 0.95, elbow: 1.5, toeOff: 1.05, bob: 0.03 },
];

type Gait = (typeof GAIT)[number];

const GAIT_KEYS = Object.keys(GAIT[0]) as (keyof Gait)[];

function gaitAt(v: number, out: Gait): Gait {
  let i = 1;
  while (i < GAIT.length - 1 && v > GAIT[i].v) i++;
  const a = GAIT[i - 1];
  const b = GAIT[i];
  const t = clamp((v - a.v) / (b.v - a.v), 0, 1);
  for (const key of GAIT_KEYS) out[key] = lerp(a[key], b[key], t);
  return out;
}

interface FootTarget {
  /** ankle, relative to the point on the ground under the hip joint: z forward, y up */
  z: number;
  y: number;
  /** foot pitch in radians, toes down positive */
  pitch: number;
}

const LONG = new Vector3(0, 0, 1);
/** turn of the raised hand so the palm faces forwards in a wave */
const WAVE_TWIST = 1.35;
/** how far each thigh turns out from straight ahead when sitting astride: the feet then hang 0.26 m to either side, 0.335 m ahead */
const ASTRIDE = 0.489;
const HEEL = 0.05;
const BALL = 0.125;

/** Where one ankle should be at a point p (0..1) in its cycle. The foot lands at p = 0. */
function footAt(p: number, g: Gait, stride: number, ankle: number, k: number): FootTarget {
  const planted = g.stance * stride;
  const zFront = planted * g.front;
  const zBack = zFront - planted;
  const heel = HEEL * k;
  const ball = BALL * k;
  // ankle position for a contact point at z (the spot under the ankle when the foot is flat) and a pitch
  const pose = (z: number, pitch: number): FootTarget => {
    if (pitch >= 0) {
      // heel lifting: the foot turns about the ball
      return { z: z + ball + ankle * Math.sin(pitch) - ball * Math.cos(pitch), y: ankle * Math.cos(pitch) + ball * Math.sin(pitch), pitch };
    }
    // toes up: the foot turns about the heel
    return { z: z - heel + ankle * Math.sin(pitch) + heel * Math.cos(pitch), y: ankle * Math.cos(pitch) - heel * Math.sin(pitch), pitch };
  };
  const strike = -0.22 * smooth(0.3, 1.4, stride);
  if (p < g.stance) {
    const u = p / g.stance;
    const pitch = u < 0.16 ? strike * (1 - u / 0.16) : g.toeOff * smooth(0.5, 1, u) ** 1.4;
    return pose(lerp(zFront, zBack, u), pitch);
  }
  // swing: carry the foot forward from where it left the ground to where it lands. It leaves and arrives
  // moving back with the ground, so it neither drags at take-off nor skids at landing.
  const u = (p - g.stance) / (1 - g.stance);
  const from = pose(zBack, g.toeOff);
  const to = pose(zFront, strike);
  const ground = -stride * (1 - g.stance); // speed of the ground under the body, per unit of swing
  const u2 = u * u;
  const u3 = u2 * u;
  const z = from.z + (to.z - from.z) * (3 * u2 - 2 * u3) + ground * (0.5 * (u3 - 2 * u2 + u) + (u3 - u2));
  const hump = Math.sin(Math.PI * u) ** 0.9 * (1 - u * 0.25);
  const e = 3 * u2 - 2 * u3;
  return { z, y: lerp(from.y, to.y, e) + g.lift * k * hump, pitch: lerp(g.toeOff, strike, smooth(0.1, 0.8, u)) + 0.25 * Math.sin(Math.PI * u) * smooth(2.5, 4.5, g.v) };
}

export class Animator {
  /** walk cycle, 0..1; the left foot lands at 0 */
  phase = 0;
  private time = 0;
  private move = 0;
  private speed = 0;
  private air = 0;
  private talk = 0;
  private wave = 0;
  private sit = 0;
  private spread = 0;
  private thrill = 0;
  private swimMix = 0;
  private swimPhase = 0;
  private hold = 0;
  private held: BodyPose | null = null;
  private blink = 0;
  private nextBlink = 1.5;
  private hipY = 0;
  private gait: Gait = { ...GAIT[0] };
  private hipLag = 0;
  private seed: number;
  private tail = 0;
  private tailV = 0;
  private readonly turnOut = new Quaternion();

  constructor(private rig: Rig, seed = 0) {
    this.seed = seed;
    this.time = seed * 7.3;
    this.nextBlink = 1 + (seed % 3);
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

  /** Two-bone leg: turn the thigh and shin so the ankle reaches (z, y) measured from the hip joint. */
  private solveLeg(side: 0 | 1, dz: number, dy: number, pitch: number, roll: number, lateral: number, tilt: number): void {
    const { bone, build } = this.rig;
    const [leg, shin, foot] = side === 0 ? [bone.legL, bone.shinL, bone.footL] : [bone.legR, bone.shinR, bone.footR];
    const l1 = build.thigh;
    const l2 = build.shin;
    const d = clamp(Math.hypot(dz, dy), 0.12, (l1 + l2) * 0.9985);
    const along = Math.atan2(dz, -dy); // forward of straight down
    const atHip = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const knee = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
    // the pelvis tilts forward with the lean; take that back out so the foot lands where it should
    leg.rotation.x = -(along + atHip) - tilt;
    // the pelvis rolls and sways over the feet; the legs lean the other way so the soles stay put and flat
    leg.rotation.z = lateral - roll;
    shin.rotation.x = knee;
    foot.rotation.x = pitch - (leg.rotation.x + shin.rotation.x) - tilt;
    foot.rotation.z = -lateral;
  }

  update(dt: number, state: AvatarState): void {
    const { bone, build } = this.rig;
    const k = build.k;
    this.time += dt;
    const t = this.time;
    const v = Math.max(0, state.speed);
    this.speed += (v - this.speed) * damp(10, dt);
    this.move += ((v > 0.25 ? 1 : 0) - this.move) * damp(9, dt);
    this.air += ((state.grounded ? 0 : 1) - this.air) * damp(state.grounded ? 14 : 9, dt);
    this.talk += ((state.talking ? 1 : 0) - this.talk) * damp(6, dt);
    this.wave += ((state.waving ? 1 : 0) - this.wave) * damp(5, dt);
    this.sit += ((state.seated ? 1 : 0) - this.sit) * damp(8, dt);
    this.thrill += ((state.armsUp ? 1 : 0) - this.thrill) * damp(6, dt);
    const move = this.move;
    const air = this.air;

    // an adult takes longer steps at the same speed
    const g = gaitAt(this.speed / Math.sqrt(k), this.gait);
    const stride = Math.max(0.3, this.speed / g.cadence);
    if (v > 0.05) this.phase = (this.phase + (v * dt) / stride) % 1;
    else if (move < 0.02) this.phase = 0.12; // come to rest ready to step off
    const ph = this.phase;
    const swing = Math.sin(ph * Math.PI * 2);
    const lead = Math.cos(ph * Math.PI * 2); // +1 as the left foot lands in front

    this.reset();

    // ---- feet: gait targets blended with a quiet standing pose
    const breath = Math.sin(t * 1.5 + this.seed);
    const shift = Math.sin(t * 0.43 + this.seed * 2) * (1 - move);
    // standing, the ankles sit a little behind the hips, so the weight is over the middle of the feet
    const stand: FootTarget = { z: -0.028 * k, y: build.ankle, pitch: 0 };
    const feet: FootTarget[] = [0, 1].map((side) => {
      const f = footAt((ph + side * 0.5) % 1, g, stride, build.ankle, k);
      const jump: FootTarget = side === 0 ? { z: 0.16 * k, y: 0.3 * k, pitch: 0.5 } : { z: -0.14 * k, y: 0.2 * k, pitch: 0.7 };
      const grounded = { z: lerp(stand.z, f.z, move), y: lerp(stand.y, f.y, move), pitch: lerp(stand.pitch, f.pitch, move) };
      return { z: lerp(grounded.z, jump.z, air), y: lerp(grounded.y, jump.y, air), pitch: lerp(grounded.pitch, jump.pitch, air) };
    });

    // ---- hips: a bob with each step, and never higher than both planted legs can reach
    const reach = (build.thigh + build.shin) * 0.992;
    const running = smooth(1.9, 3.0, this.speed);
    // walking is highest over the standing leg; running is lowest there and highest in the air between steps
    const bob = g.bob * k * move * -Math.cos((ph - running * g.stance * 0.5) * Math.PI * 4);
    let hipY = build.hipHeight - (0.006 + (0.01 + 0.012 * running) * move) * k + bob;
    // ease the hips down as a planted leg nears full stretch; a smooth minimum that is exact away from the limit
    const soft = 0.02 * k;
    for (const f of feet) {
      if (f.y > build.ankle * 2.4) continue;
      const most = f.y + Math.sqrt(Math.max(0.01, reach * reach - f.z * f.z));
      const h = Math.max(soft - Math.abs(hipY - most), 0) / soft;
      hipY = Math.min(hipY, most) - h * h * soft * 0.25;
    }
    // standing still, the legs are all but straight
    hipY = lerp(build.hipHeight - 0.0025 * k, hipY, Math.max(move, air)) + air * 0.02 * k;
    // only sudden changes (landing from a jump) are smoothed, so the steps stay exact
    this.hipLag += (0 - this.hipLag) * damp(14, dt);
    if (this.hipY !== 0 && Math.abs(hipY + this.hipLag - this.hipY) > 0.03 * k) this.hipLag = this.hipY - hipY;
    hipY += this.hipLag;
    this.hipY = hipY;
    const hips = bone.hips;
    hips.position.y = build.at.hips.y + (hipY - build.hipHeight);
    // over the standing foot at each step
    hips.position.x = shift * 0.014 * k + swing * 0.012 * k * move * (1 - running);
    // the hip of the leading leg comes forward, and the chest turns the other way
    hips.rotation.y = lead * -0.1 * move * (0.6 + running * 0.5);
    hips.rotation.z = shift * 0.02 + swing * 0.03 * move * (1 - running * 0.5);
    hips.rotation.x = g.lean * 0.3 * move;

    for (const side of [0, 1] as const) {
      const f = feet[side];
      const hipX = (side === 0 ? 1 : -1) * build.hipHalf;
      // the pelvis turns and sways, so measure from where the hip joint really is
      const off = hips.rotation.y * hipX + Math.sin(hips.rotation.x) * (build.at.hips.y - build.hipHeight);
      this.solveLeg(side, f.z + off, f.y - hipY, f.pitch, hips.rotation.z, -hips.position.x / (hipY - f.y + 0.001), hips.rotation.x);
    }

    // ---- spine, chest and head
    const lean = g.lean * move;
    bone.spine.rotation.x = lean * 0.7 + breath * 0.006 * (1 - move) + air * -0.05;
    bone.spine.rotation.y = lead * 0.07 * move;
    bone.spine.rotation.z = -hips.rotation.z * 0.6;
    bone.chest.rotation.x = lean * 0.5 - breath * 0.012 * (1 - move * 0.7);
    bone.chest.rotation.y = lead * 0.12 * move * (0.7 + running * 0.4);
    bone.chest.rotation.z = -hips.rotation.z * 0.4;
    bone.neck.rotation.x = -lean * 0.5;
    bone.head.rotation.x = -lean * 0.55 + breath * 0.008 * (1 - move) + air * -0.08;
    bone.head.rotation.y = -(hips.rotation.y + bone.spine.rotation.y + bone.chest.rotation.y) * 0.85 + Math.sin(t * 0.31 + this.seed) * 0.07 * (1 - move) * (1 - this.talk);
    bone.head.rotation.z = Math.sin(t * 0.23 + this.seed * 3) * 0.02 * (1 - move);

    // ---- arms: swing against the legs; hang close when standing
    for (const side of [0, 1] as const) {
      const s = side === 0 ? 1 : -1;
      const [clav, arm, fore, hand] = side === 0 ? [bone.clavL, bone.armL, bone.foreL, bone.handL] : [bone.clavR, bone.armR, bone.foreR, bone.handR];
      // left arm is back when the left foot lands (phase 0)
      const sw = (side === 0 ? -1 : 1) * Math.cos(ph * Math.PI * 2 + 0.25);
      const idleZ = -s * (ARM_OUT - 0.075);
      clav.rotation.z = s * breath * 0.012 * (1 - move);
      arm.rotation.x = -sw * g.arm * move - lean * 0.4 + air * -0.5;
      arm.rotation.z = idleZ * (1 - running * 0.3) + s * air * 0.55 + s * breath * 0.004;
      arm.rotation.y = -s * 0.12 * move * running;
      fore.rotation.x = -(0.12 + g.elbow * move * (1 + sw * 0.3)) - air * 0.5;
      fore.rotation.z = s * -0.05 * (1 - move);
      hand.rotation.x = -0.1 * (1 - move);

      // talking: forearms lift and the hands beat gently; the right hand does most of the work
      const tk = this.talk * (1 - move) * (1 - air);
      if (tk > 0.001) {
        const main = side === 1;
        const beat = Math.sin(t * (main ? 4.6 : 3.7) + side);
        arm.rotation.x = lerp(arm.rotation.x, main ? -0.42 + beat * 0.05 : -0.16, tk);
        arm.rotation.z = lerp(arm.rotation.z, idleZ + s * 0.1, tk);
        fore.rotation.x = lerp(fore.rotation.x, main ? -1.25 + beat * 0.16 : -0.55 + beat * 0.07, tk);
        fore.rotation.y = lerp(fore.rotation.y, -s * (main ? 0.32 + Math.cos(t * 2.3) * 0.1 : 0.22), tk);
        hand.rotation.y = lerp(hand.rotation.y, s * (main ? 0.9 : 0.3), tk);
        hand.rotation.x = lerp(hand.rotation.x, main ? -0.2 + beat * 0.2 : 0, tk);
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
      hips.rotation.set(lerp(hips.rotation.x, 0, st), lerp(hips.rotation.y, 0, st), lerp(hips.rotation.z, 0, st));
      for (const [leg, shin, foot] of [[bone.legL, bone.shinL, bone.footL], [bone.legR, bone.shinR, bone.footR]] as const) {
        leg.rotation.x = lerp(leg.rotation.x, -Math.PI / 2, st);
        leg.rotation.z = lerp(leg.rotation.z, 0, st);
        shin.rotation.x = lerp(shin.rotation.x, Math.PI / 2, st);
        foot.rotation.x = lerp(foot.rotation.x, 0, st);
        foot.rotation.z = lerp(foot.rotation.z, 0, st);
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
        foot.rotation.x = lerp(foot.rotation.x, 0.9, sw);
        foot.rotation.z = lerp(foot.rotation.z, 0, sw);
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
    const pull = move * (0.12 + running * 0.25) + swing * 0.05 * move + air * 0.3;
    this.tailV += ((pull - this.tail) * 60 - this.tailV * 9) * dt;
    this.tail = clamp(this.tail + this.tailV * dt, -0.3, 0.7);
    bone.tail.rotation.x = this.tail;
    bone.tail.rotation.z = -swing * 0.06 * move;
  }
}
