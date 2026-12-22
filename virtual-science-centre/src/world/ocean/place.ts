// Stands some of the Deep sea dock's exhibits at their anchors. It does what `placeExhibits` in ../hall.ts does,
// for a chosen list of stations, so that the exhibits on the quay, on the pier and in the cabin can go into
// different batches and be hidden apart from one another.
import * as THREE from 'three';
import type { Anchor, CameraShot, Exhibit } from '../../core/types';
import type { Batches, ExhibitBuilder, HallCtx, PlacedExhibits } from '../hall';

const MODULES = import.meta.glob('../exhibits/ocean/*.ts', { eager: true }) as Record<string, { build?: ExhibitBuilder }>;

const idOf = (path: string): string => path.slice(path.lastIndexOf('/') + 1, -3);

/** The ids of the exhibit files that have no anchor, so the hall can say so once. */
export function withoutAnchor(anchors: Record<string, Anchor>): string[] {
  return Object.entries(MODULES)
    .filter(([path, mod]) => mod.build && !anchors[idOf(path)])
    .map(([path]) => idOf(path));
}

/** Build the exhibits in `ids` that have a file and an anchor, and stand each at its anchor. */
export function placeSome(ids: string[], anchors: Record<string, Anchor>, h: HallCtx, batches: Batches, colliders: THREE.BufferGeometry[]): PlacedExhibits {
  const object = new THREE.Group();
  const rigs: Record<string, unknown> = {};
  const shots: Record<string, CameraShot> = {};
  const built: Exhibit[] = [];
  const all = [batches.stone, batches.timber, batches.steel, batches.paint, batches.glass, batches.slabs, batches.pavers, batches.plates];
  for (const [path, mod] of Object.entries(MODULES)) {
    const id = idOf(path);
    const a = anchors[id];
    if (!mod.build || !a || !ids.includes(id)) continue;
    const m = new THREE.Matrix4().makeRotationY(a.yaw).setPosition(a.x, a.y, a.z);
    const local: THREE.BufferGeometry[] = [];
    for (const b of all) b.xf = m;
    const ex = mod.build({ ...batches, ctx: h.ctx, mats: h.mats, colliders: local });
    for (const b of all) b.xf = null;
    for (const g of local) colliders.push(g.applyMatrix4(m));
    ex.object.position.set(a.x, a.y, a.z);
    ex.object.rotation.y = a.yaw;
    ex.object.name = id;
    object.add(ex.object);
    rigs[id] = ex.rig;
    shots[id] = { position: new THREE.Vector3(...ex.shot.position).applyMatrix4(m), target: new THREE.Vector3(...ex.shot.target).applyMatrix4(m), fov: ex.shot.fov };
    built.push(ex);
  }
  return {
    object,
    rigs,
    shots,
    update(dt, t, view) {
      for (const e of built) e.update?.(dt, t, view);
    },
    setQuality(q) {
      for (const e of built) e.setQuality?.(q);
    },
    dispose() {
      for (const e of built) e.dispose?.();
    },
  };
}
