// Drawn on the real sky for the star hill: the lines of a constellation, the path a star has taken, and the ring of a
// telescope. The lines are thin ribbons, because a plain line is only one pixel wide on any screen.
import * as THREE from 'three';
import { LINES } from '../stars.data';
import { celestial } from '../daylight';

/** just inside the dome of the stars */
const FAR = 498;

/** ribbons along the great circles between pairs of unit vectors, `width` degrees wide; `gap` degrees are left free round each star */
export function ribbons(pairs: [THREE.Vector3, THREE.Vector3][], width: number, gap = 0): THREE.BufferGeometry {
  const pos: number[] = [];
  const side = new THREE.Vector3();
  const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
  const half = (width * Math.PI) / 360;
  for (const [p, q] of pairs) {
    const angle = p.angleTo(q);
    if (angle < 1e-5) continue;
    const cut = Math.min(0.35, (gap * Math.PI) / 180 / angle);
    // a point on the way from one star to the other
    const at = (k: number, out: THREE.Vector3) => out.copy(p).multiplyScalar(Math.sin((1 - k) * angle)).addScaledVector(q, Math.sin(k * angle)).divideScalar(Math.sin(angle));
    side.crossVectors(p, q).normalize().multiplyScalar(half);
    const N = Math.max(1, Math.ceil(angle / 0.09));
    for (let i = 0; i < N; i++) {
      at(cut + ((1 - 2 * cut) * i) / N, a);
      at(cut + ((1 - 2 * cut) * (i + 1)) / N, b);
      const v = [a.clone().add(side), a.clone().sub(side), b.clone().add(side), b.clone().sub(side)];
      for (const k of [0, 1, 2, 1, 3, 2]) pos.push(v[k].x, v[k].y, v[k].z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

const inkOf = (colour: THREE.ColorRepresentation, opacity: number): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });

export interface SkyMesh {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  dispose(): void;
}
function skyMesh(g: THREE.BufferGeometry, colour: THREE.ColorRepresentation, opacity: number): SkyMesh {
  const mesh = new THREE.Mesh(g, inkOf(colour, opacity));
  mesh.frustumCulled = false;
  mesh.renderOrder = -9.4;
  mesh.matrixAutoUpdate = false;
  mesh.scale.setScalar(FAR);
  mesh.updateMatrix();
  return {
    mesh,
    dispose() {
      mesh.removeFromParent();
      g.dispose();
      mesh.material.dispose();
    },
  };
}

/** The lines of some constellations in the sky's own frame: set `mesh.matrix` with `turned` so that they lie on their stars. */
export function constellationLines(abbr: readonly string[], colour: THREE.ColorRepresentation = 0x7fc4ff, opacity = 0.55): SkyMesh {
  const pairs: [THREE.Vector3, THREE.Vector3][] = [];
  for (const k of abbr)
    for (const run of LINES[k] ?? []) for (let i = 0; i + 3 < run.length; i += 2) pairs.push([celestial(run[i] / 10, run[i + 1] / 10), celestial(run[i + 2] / 10, run[i + 3] / 10)]);
  return skyMesh(ribbons(pairs, 0.16, 0.7), colour, opacity);
}
/** the matrix for lines on the sky turned to a time (see `skyTurn`) */
export const turned = (turn: THREE.Matrix4, out: THREE.Matrix4): THREE.Matrix4 => out.makeScale(FAR, FAR, FAR).multiply(turn);

/** a path across the sky through unit vectors that already are in the world's frame; draw only a part of it with `show` (0 to 1) */
export function skyPath(points: THREE.Vector3[], colour: THREE.ColorRepresentation): SkyMesh & { show(part: number): void } {
  const g = ribbons(points.slice(1).map((p, i) => [points[i], p]), 0.3);
  const s = skyMesh(g, colour, 0.75);
  const n = g.attributes.position.count / 6;
  return { ...s, show: (part) => g.setDrawRange(0, Math.round(Math.min(1, Math.max(0, part)) * n) * 6) };
}

/** a ring of `degrees` radius that marks a direction: place it with `mesh.position` and `lookAt`, at the distance given */
export function skyRing(degrees: number, distance: number, colour: THREE.ColorRepresentation): SkyMesh {
  const r = Math.tan((degrees * Math.PI) / 180) * distance;
  const s = skyMesh(new THREE.RingGeometry(r * 0.955, r, 64), colour, 0.9);
  s.mesh.scale.setScalar(1);
  s.mesh.matrixAutoUpdate = true;
  s.mesh.material.depthTest = false;
  s.mesh.renderOrder = 5;
  return s;
}
