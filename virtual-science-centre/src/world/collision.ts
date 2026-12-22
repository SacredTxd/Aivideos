// Builds a hall's collision mesh: every static collider merged into one geometry with a bounds tree.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { collisionOnly, merge } from '../core/geo';

export function buildCollision(parts: THREE.BufferGeometry[]): THREE.Mesh {
  const geo = merge(parts.map(collisionOnly));
  (geo as THREE.BufferGeometry & { boundsTree: MeshBVH }).boundsTree = new MeshBVH(geo);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ wireframe: true, color: 0xff00ff }));
  mesh.visible = false;
  mesh.name = 'collision';
  return mesh;
}
