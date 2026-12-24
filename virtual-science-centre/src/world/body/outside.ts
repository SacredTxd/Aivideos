// Keeps the camera of a student who walks round the giant outside the skin. The collision mesh stops the student at a
// low fence round the body, so that the camera can look in over the rims while they are inside; from outside it
// would swing in under the back.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { CameraLimit } from '../../core/types';
import { MIDDLE } from './layout';

/** the camera keeps this far off the skin, measured straight out from it */
const CLEAR = 0.35;
/** nothing of the giant is further than this from the middle line, or outside these two z */
const REACH = { b: 14.5, minZ: -104, maxZ: -41 } as const;

/** @param skin the giant's skin, as drawn; @param free is the camera free to go under it? */
export function outsideSkin(skin: THREE.BufferGeometry, free: (head: THREE.Vector3) => boolean): CameraLimit {
  // (its own geometry: the draw range of the skin itself changes as the lid comes off)
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', skin.getAttribute('position'));
  shape.setIndex(skin.index);
  let tree: MeshBVH | null = null;
  const ray = new THREE.Ray();
  return (head, dir, far) => {
    if (Math.abs(head.x - MIDDLE) > REACH.b + far || head.z < REACH.minZ - far || head.z > REACH.maxZ + far || free(head)) return far;
    tree ??= new MeshBVH(shape, { indirect: true });
    ray.origin.copy(head);
    ray.direction.copy(dir);
    const hit = tree.raycastFirst(ray, THREE.DoubleSide);
    if (!hit) return far;
    const straight = Math.abs(hit.face?.normal.dot(dir) ?? 1);
    return Math.min(far, hit.distance - CLEAR / Math.max(0.15, straight));
  };
}
