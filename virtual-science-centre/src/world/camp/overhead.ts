// The sky dome of the centre stands over the middle of the campus and is 520 m across its half. The star hill is 139 m
// from there, which would shift the stars it sees by up to 15 degrees and stretch the constellations. In the camp the
// dome is therefore carried along with the eye, so that every star stands where the telescope's numbers say. On the
// way in and out it slides over, slowly enough not to be noticed.
import type * as THREE from 'three';
import type { Area } from '../../core/types';
import { smooth } from '../../core/math';

/** metres outside the camp over which the dome slides to its place */
const EASE = 30;

export function skyOverhead(from: THREE.Object3D, area: Area): (eye: THREE.Vector3) => void {
  let domes: THREE.Object3D[] | null = null;
  return (eye) => {
    if (!domes) {
      let root = from;
      while (root.parent) root = root.parent;
      const stars = root.getObjectByName('stars');
      if (!stars) return;
      // the dome hangs beside the stars, in a group of the same name with the hills and the Sun's light, which stay put
      domes = [stars, ...(stars.parent?.children.filter((o) => o.name === 'sky') ?? [])];
    }
    const away = Math.hypot(Math.max(area.minX - eye.x, 0, eye.x - area.maxX), Math.max(area.minZ - eye.z, 0, eye.z - area.maxZ));
    const k = 1 - smooth(0, EASE, away);
    for (const d of domes) d.position.copy(eye).multiplyScalar(k);
  };
}
