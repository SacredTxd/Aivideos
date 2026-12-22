// Campus base: sky, light, ground, forecourt, paths, entrance building, hall gateways, boundary and trees.
// Placeholder version in plain blocks; the finished one keeps the same signature.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import type { Ctx, Quality, WorldPart } from '../../core/types';
import { LAYOUT } from './layout';

const mat = (colour: number, roughness = 0.9) => new THREE.MeshStandardMaterial({ color: colour, roughness });

/** Builds the base into its own group and sets the scene's sky, fog and lights. */
export function buildBase(ctx: Ctx, scene: THREE.Scene): WorldPart {
  const object = new THREE.Group();
  object.name = 'base';
  const colliders: THREE.BufferGeometry[] = [];
  const L = LAYOUT;
  const B = L.bounds;
  scene.background = new THREE.Color(0x9cc4e8);
  scene.fog = new THREE.Fog(0xb9d3ea, 60, 220);

  const add = (geo: THREE.BufferGeometry, m: THREE.Material, shadow = true) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    object.add(mesh);
    return mesh;
  };
  const slab = (r: { minX: number; maxX: number; minZ: number; maxZ: number }, colour: number, y = 0.01) =>
    add(place(new THREE.BoxGeometry(r.maxX - r.minX, 0.02, r.maxZ - r.minZ), (r.minX + r.maxX) / 2, y, (r.minZ + r.maxZ) / 2), mat(colour), false);

  add(place(new THREE.BoxGeometry(140, 1, 120), 0, -0.5, 8), mat(0x6f9a55), false);
  colliders.push(boxCollider(0, -0.5, 8, 140, 1, 120));
  slab(L.plaza, 0xcfc8ba);
  slab(L.promenade, 0xc2b9a8, 0.012);
  slab(L.mainPath, 0xc2b9a8, 0.012);
  slab({ minX: L.garden.maxX, maxX: L.playground.minX, minZ: L.linkZ - 1.2, maxZ: L.linkZ + 1.2 }, 0xc2b9a8, 0.013);

  const bd = L.building;
  add(place(new THREE.BoxGeometry(bd.width, bd.height, bd.depth), bd.x, bd.height / 2, bd.front - bd.depth / 2), mat(0xdedad2));
  colliders.push(boxCollider(bd.x, bd.height / 2, bd.front - bd.depth / 2, bd.width, bd.height, bd.depth));
  add(place(new THREE.BoxGeometry(8, 0.3, 4), bd.x, 3.6, bd.front + 2), mat(0x8a6a44));
  add(place(new THREE.BoxGeometry(4, 3, 0.1), bd.x, 1.5, bd.front + 0.06), mat(0x2f4f6a, 0.3));

  const wall = (x: number, z: number, w: number, d: number) => {
    add(place(new THREE.BoxGeometry(w, 1.3, d), x, 0.65, z), mat(0x3f6b3a));
    colliders.push(boxCollider(x, 2, z, w, 4, d));
  };
  wall(B.minX - 0.5, (B.minZ + B.maxZ) / 2, 1, B.maxZ - B.minZ + 2);
  wall(B.maxX + 0.5, (B.minZ + B.maxZ) / 2, 1, B.maxZ - B.minZ + 2);
  wall(0, B.maxZ + 0.5, B.maxX - B.minX + 2, 1);
  wall(-26.5, B.minZ - 0.5, 23, 1);
  wall(26.5, B.minZ - 0.5, 23, 1);

  add(place(new THREE.BoxGeometry(1.4, 2.4, 0.3), L.totem.x, 1.2, L.totem.z), mat(0x2b3a55, 0.5));
  colliders.push(boxCollider(L.totem.x, 1.2, L.totem.z, 1.4, 2.4, 0.3));

  for (const g of L.gateways) {
    const arch = new THREE.Group();
    arch.position.set(g.x, 0, g.z);
    arch.rotation.y = g.yaw;
    for (const sx of [-2.4, 2.4]) arch.add(new THREE.Mesh(place(new THREE.BoxGeometry(0.6, 4.2, 0.6), sx, 2.1, 0), mat(0x55606e, 0.6)));
    arch.add(new THREE.Mesh(place(new THREE.BoxGeometry(5.4, 0.8, 0.6), 0, 4.2, 0), mat(g.id === 'plane' ? 0x1f8aa8 : g.id === 'rocket' ? 0xc4553b : 0x23507a, 0.6)));
    arch.add(new THREE.Mesh(place(new THREE.BoxGeometry(4.2, 2.6, 0.12), 0, 1.3, 0), mat(0x8c8f94, 0.7)));
    arch.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
    });
    object.add(arch);
    const side = Math.abs(Math.sin(g.yaw)) > 0.5;
    colliders.push(boxCollider(g.x, 2, g.z, side ? 0.8 : 5.6, 4, side ? 5.6 : 0.8));
  }

  for (const [x, z] of [[-9, 4.5], [9, 4.5], [-31, 12], [31, 12], [-6, 28], [6, 28], [-20, -8], [20, -8], [-31, 28], [31, 28]] as const) {
    add(place(new THREE.CylinderGeometry(0.18, 0.26, 2.6, 8), x, 1.3, z), mat(0x6b4f3a));
    add(place(new THREE.IcosahedronGeometry(1.9, 1), x, 3.9, z), mat(0x3f7a3c));
    colliders.push(cylinderCollider(x, z, 0.3, 3));
  }

  const sun = new THREE.DirectionalLight(0xfff1dc, 3.2);
  sun.position.set(30, 44, 22);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 140 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  object.add(sun, sun.target, new THREE.HemisphereLight(0xcfe3ff, 0x6f7f5a, 1.4));

  return {
    object,
    colliders,
    setQuality(q: Quality) {
      sun.castShadow = q.shadows;
      sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      ctx.renderer.shadowMap.needsUpdate = true;
    },
  };
}
