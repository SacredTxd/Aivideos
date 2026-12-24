// Force arrows and the camera fit that the experiments share.
import * as THREE from 'three';
import type { CameraShot } from '../core/types';

/** Colours for arrows, the same in every station so students learn them once. */
export const ARROW = {
  weight: 0xffc21a,
  push: 0x35c8ec,
  lift: 0x58d68d,
  drag: 0xff7a59,
  pressure: 0xc792ff,
  plain: 0xffffff,
} as const;

const UP = new THREE.Vector3(0, 1, 0);
const _d = new THREE.Vector3();

/** An arrow drawn over the scene. Set where it starts, which way it points and how long it is, as often as needed. */
export class ForceArrow {
  readonly object = new THREE.Group();
  private shaft: THREE.Mesh;
  private tip: THREE.Mesh;
  private material: THREE.MeshBasicMaterial;

  constructor(colour: number, private thickness = 0.018) {
    this.material = new THREE.MeshBasicMaterial({ color: colour, depthTest: false, transparent: true, opacity: 0.95, toneMapped: false });
    this.shaft = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0), this.material);
    this.tip = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 14).translate(0, 0.5, 0), this.material);
    this.object.add(this.shaft, this.tip);
    this.object.traverse((o) => (o.renderOrder = 6));
    // nothing to show until it is given a length: at its raw size it would fill the picture
    this.object.visible = false;
  }

  /** from: the tail, in the space of the arrow's parent. direction need not be a unit vector. A length near zero hides it. */
  set(from: THREE.Vector3, direction: THREE.Vector3, length: number): void {
    this.object.visible = length > 0.01;
    if (!this.object.visible) return;
    this.object.position.copy(from);
    this.object.quaternion.setFromUnitVectors(UP, _d.copy(direction).normalize());
    const head = Math.min(0.16, length * 0.45);
    this.shaft.scale.set(this.thickness, length - head, this.thickness);
    this.tip.scale.set(head * 0.53, head, head * 0.53);
    this.tip.position.y = length - head;
  }

  dispose(): void {
    this.object.removeFromParent();
    this.shaft.geometry.dispose();
    this.tip.geometry.dispose();
    this.material.dispose();
  }
}

/**
 * A station's shot as it is on a wide screen; on a narrow one a wider lens from further back and a little
 * higher, so `halfWidth` metres either side of the target stay in view.
 * `top`: the height the camera must stay under, for an exhibit seen from above in a room with a ceiling or with
 * something hung over it. The camera then steps back only as far as that allows, and the lens does the rest.
 */
export function fitShot(base: CameraShot, aspect: number, halfWidth: number, top = Infinity): CameraShot {
  const fov = base.fov ?? 60;
  const toCam = base.position.clone().sub(base.target);
  const dist = toCam.length();
  const t0 = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  if (t0 * aspect * dist >= halfWidth) return base;
  if (top < Infinity) {
    const far = Math.max(1, Math.min(1.55, (top - base.target.y) / toCam.y));
    const d = Math.min(far, halfWidth / (t0 * aspect * dist));
    const t = Math.min(Math.tan(THREE.MathUtils.degToRad(47)), Math.max(t0, halfWidth / (aspect * dist * d)));
    return { position: toCam.multiplyScalar(d).add(base.target), target: base.target, fov: THREE.MathUtils.radToDeg(Math.atan(t) * 2) };
  }
  const t1 = Math.min(Math.tan(THREE.MathUtils.degToRad(31)), halfWidth / (aspect * dist));
  const d1 = Math.min(dist * 1.55, halfWidth / (t1 * aspect));
  const yaw = Math.atan2(toCam.x, toCam.z);
  const elev = Math.atan2(toCam.y, Math.hypot(toCam.x, toCam.z)) + (d1 / dist - 1) * 0.3;
  const position = new THREE.Vector3(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev)).multiplyScalar(d1).add(base.target);
  return { position, target: base.target, fov: THREE.MathUtils.radToDeg(Math.atan(t1) * 2) };
}

/** Keeps a fitted shot up to date as the window changes shape: `get shot() { return fitted.get(); }`. */
export function fittedShot(base: CameraShot, camera: THREE.PerspectiveCamera, halfWidth: number, top?: number): { get(): CameraShot } {
  let aspect = 0;
  let shot = base;
  return {
    get() {
      if (aspect !== camera.aspect) {
        aspect = camera.aspect;
        shot = fitShot(base, aspect, halfWidth, top);
      }
      return shot;
    },
  };
}
