// What lies under someone who flies: how high the ground or the roof below is, what is in the way, and whose ground it is.
import * as THREE from 'three';
import type { MeshBVH } from 'three-mesh-bvh';
import type { World } from '../../core/types';
import { GROUNDS } from '../../world/campus/layout';
import { coastAt } from '../../world/sky/country';
import { AREA } from '../../world/sky/layout';

const ray = new THREE.Ray();
const meshOf = (world: World): MeshBVH => (world.collision.geometry as THREE.BufferGeometry & { boundsTree: MeshBVH }).boundsTree;

/** Height of whatever is under a point: a roof, a deck, the ground (0). `from` is how high the feet are. */
export function floorBelow(world: World, x: number, z: number, from: number): number {
  ray.origin.set(x, from + 1.2, z);
  ray.direction.set(0, -1, 0);
  const hit = meshOf(world).raycastFirst(ray, THREE.DoubleSide);
  return hit ? Math.max(0, hit.point.y) : 0;
}

/** Is there a wall within `reach` metres, going this way (a unit direction on the map) at this height? */
export function wallAhead(world: World, x: number, y: number, z: number, dx: number, dz: number, reach: number): boolean {
  ray.origin.set(x, y, z);
  ray.direction.set(dx, 0, dz);
  const hit = meshOf(world).raycastFirst(ray, THREE.DoubleSide);
  return !!hit && hit.distance < reach;
}

/** Whose ground a landing is on. */
export type Place = 'field' | 'museum' | 'sea' | 'country';
export function placeOf(x: number, z: number): Place {
  const within = (a: { minX: number; maxX: number; minZ: number; maxZ: number }): boolean => x >= a.minX && x <= a.maxX && z >= a.minZ && z <= a.maxZ;
  if (within(AREA)) return 'field';
  if (GROUNDS.some(within)) return 'museum';
  return x < coastAt(z) ? 'sea' : 'country';
}

/** how someone who has come down away from the field gets back to it */
export const FETCHED: Record<Place, string> = {
  field: '',
  museum: 'The buggy has brought you back to the flying field.',
  country: 'The recovery truck has brought you back to the flying field.',
  sea: 'The rescue boat has fished you out and brought you back to the flying field.',
};
