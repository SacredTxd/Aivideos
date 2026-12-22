// A helper for the stations inside the jet's cabin. The cabin is narrow, so on a tall, narrow screen the
// station's camera cannot step back to fit the exhibit in: it widens its lens instead.
import * as THREE from 'three';
import type { CameraShot } from '../../../core/types';

/** The shot with its lens widened, if need be, so `halfWidth` metres either side of the target stay in view. */
export function cabinShot(base: CameraShot, camera: THREE.PerspectiveCamera, halfWidth: number): { get(): CameraShot } {
  let aspect = 0;
  let shot = base;
  return {
    get() {
      if (aspect !== camera.aspect) {
        aspect = camera.aspect;
        const dist = base.position.distanceTo(base.target);
        const need = THREE.MathUtils.radToDeg(Math.atan(halfWidth / (dist * aspect)) * 2);
        const fov = Math.min(86, Math.max(base.fov ?? 50, need));
        shot = fov === base.fov ? base : { position: base.position, target: base.target, fov };
      }
      return shot;
    },
  };
}
