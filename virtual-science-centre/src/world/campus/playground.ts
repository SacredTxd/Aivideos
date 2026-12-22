// Playground, east of the main path, with the seesaw the moments station uses.
// Placeholder version in plain blocks; the finished one keeps the same signature.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import type { Ctx, SeesawRig, WorldPart } from '../../core/types';
import { greySeesaw } from './greybox';
import { LAYOUT } from './layout';

const mat = (colour: number, roughness = 0.9) => new THREE.MeshStandardMaterial({ color: colour, roughness });

export function buildPlayground(_ctx: Ctx): WorldPart & { seesaw: SeesawRig } {
  const object = new THREE.Group();
  object.name = 'playground';
  const colliders: THREE.BufferGeometry[] = [];
  const L = LAYOUT;
  const p = L.playground;
  const add = (geo: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = mesh.receiveShadow = true;
    object.add(mesh);
  };
  const ground = new THREE.Mesh(place(new THREE.BoxGeometry(p.maxX - p.minX, 0.02, p.maxZ - p.minZ), (p.minX + p.maxX) / 2, 0.008, (p.minZ + p.maxZ) / 2), mat(0xb5654a));
  ground.receiveShadow = true;
  object.add(ground);

  const seesaw = greySeesaw();
  seesaw.root.position.set(L.seesaw.x, 0, L.seesaw.z);
  object.add(seesaw.root);
  // the beam moves, so the collider is one fixed box around the whole seesaw
  colliders.push(boxCollider(L.seesaw.x, 0.5, L.seesaw.z, 5.2, 1, 0.6));

  for (const sx of [-1.4, 1.4]) {
    add(place(new THREE.BoxGeometry(0.12, 2.4, 0.12), L.swing.x + sx, 1.2, L.swing.z), mat(0x55606e, 0.5));
    colliders.push(cylinderCollider(L.swing.x + sx, L.swing.z, 0.12, 2.4));
  }
  add(place(new THREE.BoxGeometry(3, 0.12, 0.12), L.swing.x, 2.4, L.swing.z), mat(0x55606e, 0.5));
  add(place(new THREE.BoxGeometry(1.8, 0.45, 0.5), L.hotBench.x, 0.225, L.hotBench.z), mat(0x4a4f57, 0.5));
  colliders.push(boxCollider(L.hotBench.x, 0.3, L.hotBench.z, 1.8, 0.6, 0.5));
  return { object, colliders, seesaw };
}
