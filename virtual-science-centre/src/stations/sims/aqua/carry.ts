// Carrying things at the life-support benches: the pointer's ray in the exhibit's own space, and the hop a thing makes
// when it is let go or when its button is pressed.
import * as THREE from 'three';
import { smooth } from '../../../core/math';
import type { CameraShot } from '../../../core/types';
import { fitShot } from '../../arrows';
import { onPlane } from '../../hands';
import type { SimContext } from '../types';

/** something that is carried from place to place: where it is, and the hop it is on */
export interface Mover {
  at: THREE.Vector3;
  from: THREE.Vector3;
  t: number;
  held: boolean;
}
export const mover = (x: number, y: number, z: number): Mover => ({ at: new THREE.Vector3(x, y, z), from: new THREE.Vector3(x, y, z), t: 1, held: false });

/** Start a hop from where the thing is now. */
export function send(m: Mover): void {
  m.from.copy(m.at);
  m.t = 0;
}

/** Move a thing along its hop to `to` (it stays there once it has arrived); returns how far along it is, 0 to 1. */
export function hop(m: Mover, to: THREE.Vector3, dt: number, still: boolean, height = 0.2, seconds = 0.6): number {
  if (m.held) return 0;
  if (m.t < 1) {
    m.t = still ? 1 : Math.min(1, m.t + dt / seconds);
    const e = smooth(0, 1, m.t);
    m.at.lerpVectors(m.from, to, e);
    m.at.y += Math.sin(Math.PI * e) * height;
  } else m.at.copy(to);
  return m.t;
}

/** a phone, upright or on its side: there is room for the shortest names only */
export const small = (ctx: SimContext): boolean => ctx.camera.aspect < 0.9 || window.innerHeight < 560;

/** The view of a bench, which is wide and low: on an upright phone the lens opens until both ends are in the picture, and
 *  on a phone on its side the camera steps back, so that the bench stands above the panel. Follows the window's shape. */
export function benchShot(ctx: SimContext, halfWidth: number): { get(): CameraShot } {
  let key = '';
  let shot = ctx.shot;
  return {
    get() {
      const { aspect } = ctx.camera;
      const low = window.innerHeight < 560 && aspect > 1.2;
      const now = `${aspect}|${low}`;
      if (now === key) return shot;
      key = now;
      if (low) {
        const target = ctx.shot.target.clone().add(new THREE.Vector3(0, -0.1, 0));
        shot = { position: ctx.shot.position.clone().sub(target).multiplyScalar(1.4).add(target), target, fov: ctx.shot.fov };
        return shot;
      }
      shot = fitShot(ctx.shot, aspect, halfWidth);
      const need = halfWidth / (aspect * shot.position.distanceTo(shot.target));
      if (Math.tan(THREE.MathUtils.degToRad((shot.fov ?? 40) / 2)) < need - 1e-3) shot = { ...shot, fov: Math.min(78, THREE.MathUtils.radToDeg(Math.atan(need) * 2)) };
      return shot;
    },
  };
}

const FRONT = new THREE.Vector3(0, 0, 1);

/** Reads the pointer in the space of an exhibit, on an upright plane that faces the visitor. */
export class LocalRay {
  private readonly inverse = new THREE.Matrix4();
  private readonly ray = new THREE.Ray();
  private readonly plane = new THREE.Vector3();
  private readonly hit = new THREE.Vector3();

  constructor(private readonly root: THREE.Object3D) {}

  /** the pointer's ray in the exhibit's own space; the same object every time */
  local(ray: THREE.Ray): THREE.Ray {
    this.root.updateWorldMatrix(true, false);
    return this.ray.copy(ray).applyMatrix4(this.inverse.copy(this.root.matrixWorld).invert());
  }
  /** where the ray crosses the plane z = `z`, or null; the same vector every time */
  at(ray: THREE.Ray, z: number): THREE.Vector3 | null {
    return onPlane(this.local(ray), this.plane.set(0, 0, z), FRONT, this.hit);
  }
  /** a point of the exhibit in world space, written into `out` */
  world(out: THREE.Vector3, x: number, y: number, z: number): THREE.Vector3 {
    this.root.updateWorldMatrix(true, false);
    return out.set(x, y, z).applyMatrix4(this.root.matrixWorld);
  }
}
