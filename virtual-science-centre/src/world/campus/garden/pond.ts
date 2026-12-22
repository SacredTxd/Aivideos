// The raised pond in the west of the herb garden: a low wall of stones round still water, reeds behind it
// and a dead branch for a kingfisher to perch on. The pond's living things (algae, tadpoles, small fish and
// the kingfishers) belong to the pond station's exhibit, which moves them; this file builds what stays put.
import * as THREE from 'three';
import { cylinderCollider } from '../../../core/geo';
import { rng } from '../../../core/math';
import type { Parts } from './furniture';
import { bar, solid } from './kit';
import { LeafBatch, lemongrass } from './plants';

/** Where the pond is, in world space (metres). The pond station reads this to place its animals. */
export const POND = {
  x: -24.45,
  z: 13.9,
  /** half-widths of the wall's outer edge, east-west and north-south */
  rx: 1.75,
  rz: 1.25,
  /** thickness of the wall and height of its top */
  wall: 0.24,
  rim: 0.44,
  /** height of the water's surface, and of the pond's bed */
  water: 0.37,
  bed: 0.12,
  /** the perch: foot of the branch, its height, and where the twig for the birds ends */
  perch: { x: -25.85, z: 13.0, h: 1.2, tipX: -25.0, tipZ: 13.35, tipY: 1.12 },
} as const;

/** Builds the pond's wall, bed, perch and reeds into the garden's batches and returns the water to add to the scene. */
export function buildPond(parts: Parts, plants: LeafBatch): THREE.Mesh {
  const r = rng(4242);
  const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const P = POND;

  /* wall: two courses of rough stones round the ellipse */
  const ring = (count: number, y0: number, h: number, out: number, phase: number) => {
    for (let i = 0; i < count; i++) {
      const a = ((i + phase) / count) * Math.PI * 2;
      const rx = P.rx - P.wall / 2 + out;
      const rz = P.rz - P.wall / 2 + out;
      const x = P.x + Math.cos(a) * rx;
      const z = P.z + Math.sin(a) * rz;
      // the stone lies along the wall
      const along = Math.atan2(Math.cos(a) * rz, -Math.sin(a) * rx);
      const len = ((Math.PI * 2) / count) * Math.hypot(Math.sin(a) * rx, Math.cos(a) * rz);
      const g = new THREE.IcosahedronGeometry(0.5, 1);
      g.scale(len * (0.98 + r() * 0.12), h * (0.95 + r() * 0.2), (P.wall + 0.05) * (0.95 + r() * 0.2));
      g.rotateY(-along);
      g.translate(x, y0 + h / 2, z);
      const grey = new THREE.Color([0x9a958a, 0x8c8a82, 0xa39c8d, 0x86837c][i % 4]).multiplyScalar(0.86 + r() * 0.26);
      parts.solid.push(solid(g, grey, 0.95));
    }
  };
  ring(22, 0, 0.27, 0, 0);
  ring(19, 0.24, 0.2, -0.015, 0.5);

  /* bed: dark silt with a few pale pebbles, seen through the water */
  const bed = new THREE.CircleGeometry(1, 36);
  bed.rotateX(-Math.PI / 2);
  bed.scale(P.rx - P.wall + 0.04, 1, P.rz - P.wall + 0.04);
  bed.translate(P.x, P.bed, P.z);
  parts.solid.push(solid(bed, 0x4d5340, 1));
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2;
    const k = Math.sqrt(r()) * 0.86;
    const g = new THREE.DodecahedronGeometry(0.05 + r() * 0.04, 0);
    g.scale(1, 0.5, 1);
    g.translate(P.x + Math.cos(a) * (P.rx - P.wall) * k, P.bed + 0.015, P.z + Math.sin(a) * (P.rz - P.wall) * k);
    parts.solid.push(solid(g, [0x8d8a78, 0x747a66, 0x9a947e][i % 3], 0.9));
  }

  /* perch: a dead branch stuck in the ground behind the pond, with a twig over the water */
  const K = P.perch;
  const wood = 0x6d5a45;
  const top = v3(K.x + 0.08, K.h, K.z + 0.03);
  parts.solid.push(solid(bar(v3(K.x, 0, K.z), v3(K.x + 0.03, K.h * 0.55, K.z - 0.02), 0.04, 7), wood, 0.9));
  parts.solid.push(solid(bar(v3(K.x + 0.03, K.h * 0.55, K.z - 0.02), top, 0.032, 7), wood, 0.9));
  parts.solid.push(solid(bar(v3(K.x + 0.05, K.h * 0.8, K.z), v3(K.tipX, K.tipY, K.tipZ), 0.02, 6), wood, 0.9));
  parts.solid.push(solid(bar(top, v3(K.x - 0.2, K.h + 0.22, K.z + 0.1), 0.016, 5), wood, 0.9));

  /* reeds behind the pond and at its west end */
  for (const [dx, dz, size] of [[-0.9, -1.45, 1.0], [-0.2, -1.55, 0.85], [0.75, -1.5, 0.95], [-2.0, -0.35, 0.8]] as const) {
    lemongrass(plants, v3(P.x + dx, 0.02, P.z + dz), r, size);
  }

  /* nobody walks through it: three posts' worth of cylinder cover the ellipse */
  for (const dx of [-0.62, 0, 0.62]) parts.colliders.push(cylinderCollider(P.x + dx, P.z, P.rz + 0.02, P.rim + 0.3));

  /* the water: one still, see-through surface */
  const surface = new THREE.CircleGeometry(1, 40);
  surface.rotateX(-Math.PI / 2);
  surface.scale(P.rx - P.wall + 0.05, 1, P.rz - P.wall + 0.05);
  surface.translate(P.x, P.water, P.z);
  const water = new THREE.Mesh(surface, new THREE.MeshStandardMaterial({ color: 0x3f8f8a, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.5, depthWrite: false }));
  water.name = 'pond-water';
  water.receiveShadow = true;
  water.renderOrder = 1;
  return water;
}
