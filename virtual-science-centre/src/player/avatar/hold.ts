// Puts a character into a given body pose: the exercise class's movements, or what the camera sees of the student.
// The feet are planted where the stance says, the hips come down by the sink, and the knees follow from that.
import * as THREE from 'three';
import type { BodyPose } from '../../pose/body';
import { ARM_OUT, BALL, type Rig } from './rig';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const TOES = 0.62;

const q = () => new THREE.Quaternion();
const v = () => new THREE.Vector3();
const about = (out: THREE.Quaternion, axis: THREE.Vector3, a: number) => out.setFromAxisAngle(axis, a);
const T = { a: q(), b: q(), hips: q(), trunk: q(), clav: q(), arm: q(), fore: q(), inv: q(), leg: q(), shin: q(), foot: q() };
const V = { hips: v(), joint: v(), ankle: v(), line: v(), pole: v(), knee: v(), up: v(), low: v(), side: v(), y: v(), z: v(), from: v(), to: v() };
const M = new THREE.Matrix4();

/** One share of the trunk's lean, bend and turn. */
function share(out: THREE.Quaternion, side: number, bend: number, twist: number): THREE.Quaternion {
  return about(out, Z, -side).multiply(about(T.b, X, bend)).multiply(about(T.b, Y, twist));
}

/** An orientation whose -y runs along `dir` and whose x axis is as near as can be to `hinge`. */
function along(out: THREE.Quaternion, dir: THREE.Vector3, hinge: THREE.Vector3): THREE.Quaternion {
  V.y.copy(dir).negate().normalize();
  V.side.copy(hinge).addScaledVector(V.y, -hinge.dot(V.y)).normalize();
  V.z.crossVectors(V.side, V.y);
  return out.setFromRotationMatrix(M.makeBasis(V.side, V.y, V.z));
}

/** Blend every bone from where it is towards the pose: 0 leaves it, 1 is the pose itself. */
export function holdPose(rig: Rig, p: BodyPose, mix: number): void {
  const { bone, build } = rig;
  const k = build.k;
  const turn = (b: THREE.Bone, to: THREE.Quaternion) => void b.quaternion.slerp(to, mix);

  /* ---- trunk ---- */
  const pitch = p.heels * TOES;
  const ankleY = build.ankle * Math.cos(pitch) + BALL * k * Math.sin(pitch);
  // bending forward sends the hips back, and leaning takes them over the foot on that side
  V.hips.set(p.side * 0.22 * Math.min(1, p.stance) * k, build.at.hips.y - 0.0025 * k - p.sink * k + (ankleY - build.ankle), -0.15 * k * Math.sin(Math.max(0, p.bend)));
  bone.hips.position.lerp(V.hips, mix);
  const hips = share(T.hips, p.side * 0.25, p.bend * 0.56, p.twist * 0.1);
  const trunk = T.trunk.copy(hips);
  turn(bone.hips, hips);
  const spine = share(T.a, p.side * 0.42, p.bend * 0.26, p.twist * 0.4);
  trunk.multiply(spine);
  turn(bone.spine, spine);
  const chest = share(T.a, p.side * 0.33, p.bend * 0.18, p.twist * 0.5);
  trunk.multiply(chest);
  turn(bone.chest, chest);

  /* ---- head ---- */
  turn(bone.neck, about(T.a, Y, p.headYaw * 0.4).multiply(about(T.b, X, p.headPitch * 0.4)));
  turn(bone.head, about(T.a, Y, p.headYaw * 0.6).multiply(about(T.b, X, p.headPitch * 0.6)));

  /* ---- arms: each points where the pose says, whatever the trunk is doing ---- */
  for (const side of [0, 1] as const) {
    const s = side === 0 ? 1 : -1;
    const [clav, arm, fore, hand] = side === 0 ? [bone.clavL, bone.armL, bone.foreL, bone.handL] : [bone.clavR, bone.armR, bone.foreR, bone.handR];
    const u = p.upper[side];
    const f = p.fore[side];
    // the shoulder rises with a lifted arm
    const lift = Math.max(0, u[1]);
    const c = about(T.clav, Z, s * 0.32 * lift);
    turn(clav, c);
    const base = T.inv.copy(trunk).multiply(c).invert();
    // from hanging straight, forward to level, and from there the shortest way to the direction wanted
    const a = T.arm.setFromUnitVectors(Z, V.to.set(...(u as [number, number, number])));
    a.multiply(about(T.b, X, -Math.PI / 2)).multiply(about(T.b, Z, -s * ARM_OUT));
    const e = T.fore.setFromUnitVectors(V.from.set(...(u as [number, number, number])), V.to.set(...(f as [number, number, number]))).multiply(a);
    turn(arm, base.multiply(a));
    turn(fore, a.invert().multiply(e));
    // hands lie flat in line with the arm, bent back when they push up at the sky
    turn(hand, about(T.a, X, -0.9 * Math.max(0, f[1] - 0.8) * 5 * Math.max(0, u[1])));
    turn(side === 0 ? bone.fingL : bone.fingR, T.a.identity());
  }

  /* ---- legs: hip and ankle are fixed, so the knee is where the two lengths meet, pointing out over the toes ---- */
  const out = 0.12 + 0.55 * Math.min(1, Math.max(0, (p.stance - 0.3) / 0.6));
  for (const side of [0, 1] as const) {
    const s = side === 0 ? 1 : -1;
    const [leg, shin, foot, at] = side === 0 ? [bone.legL, bone.shinL, bone.footL, build.at.legL] : [bone.legR, bone.shinR, bone.footR, build.at.legR];
    V.joint.copy(at).sub(build.at.hips).applyQuaternion(hips).add(V.hips);
    const ball = BALL * k;
    // the foot turns out with the stance; its heel swings up about the ball
    const back = build.ankle * Math.sin(pitch) - ball * Math.cos(pitch) + ball;
    V.ankle.set(s * (p.stance / 2) * k + Math.sin(s * out) * back, ankleY, -0.028 * k + Math.cos(out) * back);
    V.line.subVectors(V.ankle, V.joint);
    const l1 = build.thigh;
    const l2 = build.shin;
    const d = Math.min(V.line.length(), (l1 + l2) * 0.9985);
    V.line.normalize();
    V.pole.set(s * Math.sin(out), 0, Math.cos(out));
    V.pole.addScaledVector(V.line, -V.pole.dot(V.line)).normalize();
    const bent = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    V.up.copy(V.line).multiplyScalar(Math.cos(bent)).addScaledVector(V.pole, Math.sin(bent));
    V.knee.copy(V.joint).addScaledVector(V.up, l1);
    V.low.copy(V.joint).addScaledVector(V.line, d).sub(V.knee).normalize();
    // knees and toes point the same way, so all three share a hinge
    const hinge = V.from.set(Math.cos(out), 0, -s * Math.sin(out));
    const ql = along(T.leg, V.up, hinge);
    const qs = along(T.shin, V.low, hinge);
    const qf = about(T.foot, Y, s * out).multiply(about(T.b, X, pitch));
    turn(foot, T.inv.copy(qs).invert().multiply(qf));
    // the toes stay flat on the ground as the heel comes up
    turn(side === 0 ? bone.toeL : bone.toeR, about(T.a, X, -pitch));
    turn(shin, T.inv.copy(ql).invert().multiply(qs));
    turn(leg, T.inv.copy(hips).invert().multiply(ql));
  }
}

