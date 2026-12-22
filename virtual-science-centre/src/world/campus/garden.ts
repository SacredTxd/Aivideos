// Herb garden, west of the main path. Placeholder version in plain blocks; the finished one keeps the same signature.
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import type { Ctx, WorldPart } from '../../core/types';
import { LAYOUT } from './layout';

const mat = (colour: number, roughness = 0.9) => new THREE.MeshStandardMaterial({ color: colour, roughness });

export function buildGarden(_ctx: Ctx): WorldPart {
  const object = new THREE.Group();
  object.name = 'garden';
  const colliders: THREE.BufferGeometry[] = [];
  const g = LAYOUT.garden;
  const ground = new THREE.Mesh(place(new THREE.BoxGeometry(g.maxX - g.minX, 0.02, g.maxZ - g.minZ), (g.minX + g.maxX) / 2, 0.008, (g.minZ + g.maxZ) / 2), mat(0x8f7d5c));
  ground.receiveShadow = true;
  object.add(ground);
  for (const h of LAYOUT.herbs) {
    const bed = new THREE.Mesh(place(new THREE.BoxGeometry(2.6, 0.45, 1.4), h.x, 0.225, h.z), mat(0x7a5a3a));
    const plants = new THREE.Mesh(place(new THREE.BoxGeometry(2.3, 0.5, 1.1), h.x, 0.6, h.z), mat(0x4f8f45));
    bed.castShadow = bed.receiveShadow = plants.castShadow = plants.receiveShadow = true;
    object.add(bed, plants);
    colliders.push(boxCollider(h.x, 0.4, h.z, 2.6, 0.8, 1.4));
  }
  return { object, colliders };
}
