// A part of the museum that is still to be built: its level ground as a plain yard, the unseen walls round it
// with the one opening it is entered by, and its exhibits placed at their anchors. A part's builder replaces
// the call to this in the part's own index.ts with the real thing; what it returns is what a part must hand back.
import * as THREE from 'three';
import { boxCollider, place } from '../core/geo';
import type { Anchor, Area, Zone, ZoneId } from '../core/types';
import { addBatches, boundary, makeBatches, placeExhibits, type HallCtx } from './hall';

export interface StubSpec {
  id: ZoneId;
  name: string;
  /** the level ground the part stands on */
  area: Area;
  /** the opening in the boundary: the side of the area it is in and where along that side, in world metres */
  gap: { side: 'n' | 's' | 'e' | 'w'; from: number; to: number };
  /** where the path arrives, a few steps inside the opening */
  entrance: { x: number; z: number };
  anchors: Record<string, Anchor>;
  /** slabs: a paved yard. grass: the lawn as it is. deck: a timber floor of its own, for ground west of the quay where there is no land. */
  yard: 'slabs' | 'grass' | 'deck';
}

export function stubZone(h: HallCtx, spec: StubSpec): Zone {
  const A = spec.area;
  const object = new THREE.Group();
  object.name = spec.id;
  const shell = new THREE.Group();
  shell.name = `${spec.id}-shell`;
  const interior = new THREE.Group();
  interior.name = `${spec.id}-interior`;
  object.add(shell, interior);
  const colliders: THREE.BufferGeometry[] = [...boundary(A, [spec.gap])];
  const w = A.maxX - A.minX;
  const d = A.maxZ - A.minZ;
  const cx = (A.minX + A.maxX) / 2;
  const cz = (A.minZ + A.maxZ) / 2;

  // nothing here stands up, so nothing casts a shadow
  const out = makeBatches(h.mats, `${spec.id}-shell`, { cast: false });
  if (spec.yard !== 'grass') {
    const yard = new THREE.PlaneGeometry(w, d);
    yard.rotateX(-Math.PI / 2);
    if (spec.yard === 'slabs') out.slabs.add(place(yard, cx, 0.012, cz), 0xd8d4cb);
    else {
      out.timber.add(place(yard, cx, 0.012, cz), 0xb89a72);
      // the floor itself, and a strip that carries it over the quay wall to the land
      colliders.push(boxCollider(cx + 0.4, -0.25, cz, w + 0.8, 0.5, d));
    }
  }
  addBatches(out, shell);

  const inn = makeBatches(h.mats, spec.id, { cast: false });
  const placed = placeExhibits(spec.id, spec.anchors, h, inn, colliders);
  addBatches(inn, interior);
  interior.add(placed.object);

  return {
    id: spec.id,
    name: spec.name,
    object,
    shell,
    interior,
    colliders,
    inside: [A],
    // a flat yard is lost behind the hedges long before the default distance
    shellWithin: 60,
    campus: 'full',
    entrance: spec.entrance,
    rigs: placed.rigs,
    shots: placed.shots,
    npcs: [],
    update: placed.update,
    setQuality: placed.setQuality,
    dispose: placed.dispose,
  };
}
