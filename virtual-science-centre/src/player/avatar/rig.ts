// The skeleton every character shares, and where its joints sit for a student or an adult.
// Bind pose: standing, facing +z, arms hanging a little out from the body. All bones start unrotated.
import * as THREE from 'three';

export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'eyes', 'tail', 'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR', 'fingL', 'fingR', 'toeL', 'toeR'] as const;
export type BoneName = (typeof BONES)[number];
export const B = Object.fromEntries(BONES.map((n, i) => [n, i])) as Record<BoneName, number>;

const PARENT: Record<BoneName, BoneName | null> = {
  hips: null, spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', eyes: 'head', tail: 'head',
  clavL: 'chest', armL: 'clavL', foreL: 'armL', handL: 'foreL',
  clavR: 'chest', armR: 'clavR', foreR: 'armR', handR: 'foreR',
  legL: 'hips', shinL: 'legL', footL: 'shinL', legR: 'hips', shinR: 'legR', footR: 'shinR',
  fingL: 'handL', fingR: 'handR', toeL: 'footL', toeR: 'footR',
};

/** how far the arms hang out from straight down in the bind pose, in radians */
export const ARM_OUT = 0.21;
/** from under the ankle forward to the ball of the foot, where the toes bend: the sole turns about it as the heel rises */
export const BALL = 0.105;
/** from the wrist to the knuckles */
export const KNUCKLES = 0.08;

export interface Build {
  adult: boolean;
  /** scale of heights */
  k: number;
  /** scale of shoulder and hip widths */
  wide: number;
  /** scale of limb and torso thickness */
  thick: number;
  /** scale of the head */
  headK: number;
  /** joint positions in the bind pose, in metres from the feet */
  at: Record<BoneName, THREE.Vector3>;
  /** unit vector down each arm: [left, right] */
  armDir: [THREE.Vector3, THREE.Vector3];
  upperArm: number;
  foreArm: number;
  thigh: number;
  shin: number;
  /** height of the ankle joint above the sole */
  ankle: number;
  hipHeight: number;
  hipHalf: number;
}

export function makeBuild(adult: boolean): Build {
  const k = adult ? 1.075 : 1;
  const wide = adult ? 1.11 : 1;
  const thick = adult ? 1.13 : 1;
  const headK = adult ? 1.03 : 1;
  const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y * k, z);
  const shoulder = 0.156 * wide;
  const hipHalf = 0.084 * (adult ? 1.04 : 1);
  const upperArm = 0.262 * k;
  const foreArm = 0.232 * k;
  const armDir: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(Math.sin(ARM_OUT), -Math.cos(ARM_OUT), 0), new THREE.Vector3(-Math.sin(ARM_OUT), -Math.cos(ARM_OUT), 0)];
  const shoulderY = 1.29;
  const arm = (side: 0 | 1, d: number) => v(side ? -shoulder : shoulder, shoulderY, -0.01).addScaledVector(armDir[side], d);
  const head = v(0, 1.415, -0.004);
  const at: Record<BoneName, THREE.Vector3> = {
    hips: v(0, 0.9),
    spine: v(0, 1.02, -0.004),
    chest: v(0, 1.16, -0.008),
    neck: v(0, 1.362, -0.012),
    head,
    eyes: head.clone().add(new THREE.Vector3(0, 0.088 * headK, 0.09 * headK)),
    tail: head.clone().add(new THREE.Vector3(0, 0.13 * headK, -0.085 * headK)),
    clavL: v(0.03, 1.33, -0.008),
    armL: arm(0, 0),
    foreL: arm(0, upperArm),
    handL: arm(0, upperArm + foreArm),
    clavR: v(-0.03, 1.33, -0.008),
    armR: arm(1, 0),
    foreR: arm(1, upperArm),
    handR: arm(1, upperArm + foreArm),
    legL: v(hipHalf, 0.835),
    shinL: v(hipHalf, 0.455),
    footL: v(hipHalf, 0.085),
    legR: v(-hipHalf, 0.835),
    shinR: v(-hipHalf, 0.455),
    footR: v(-hipHalf, 0.085),
    fingL: arm(0, upperArm + foreArm + KNUCKLES * k),
    fingR: arm(1, upperArm + foreArm + KNUCKLES * k),
    toeL: v(hipHalf, 0.014, BALL * k),
    toeR: v(-hipHalf, 0.014, BALL * k),
  };
  return { adult, k, wide, thick, headK, at, armDir, upperArm, foreArm, thigh: 0.38 * k, shin: 0.37 * k, ankle: 0.085 * k, hipHeight: 0.835 * k, hipHalf };
}

export interface Rig {
  build: Build;
  root: THREE.Bone;
  bones: THREE.Bone[];
  bone: Record<BoneName, THREE.Bone>;
  skeleton: THREE.Skeleton;
  /** each bone's place under its parent in the bind pose */
  rest: THREE.Vector3[];
}

export function makeRig(build: Build): Rig {
  const bones = BONES.map((name) => {
    const b = new THREE.Bone();
    b.name = name;
    return b;
  });
  const bone = Object.fromEntries(BONES.map((n, i) => [n, bones[i]])) as Record<BoneName, THREE.Bone>;
  const rest: THREE.Vector3[] = [];
  BONES.forEach((name, i) => {
    const parent = PARENT[name];
    const p = build.at[name].clone();
    if (parent) {
      p.sub(build.at[parent]);
      bone[parent].add(bones[i]);
    }
    bones[i].position.copy(p);
    rest.push(p);
  });
  bone.hips.updateMatrixWorld(true);
  return { build, root: bone.hips, bones, bone, skeleton: new THREE.Skeleton(bones), rest };
}
