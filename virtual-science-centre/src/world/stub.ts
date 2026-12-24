// A part of the museum that is still to be built: its level ground as a lawn with the path that comes in, and its exhibits
// placed at their anchors. A part's builder replaces the call to this in the part's own index.ts with the real thing; what
// it returns is what a part must hand back.
import * as THREE from 'three';
import type { Anchor, Area, Zone, ZoneId } from '../core/types';
import { addBatches, makeBatches, placeExhibits, type HallCtx } from './hall';

export interface StubSpec {
  id: ZoneId;
  name: string;
  area: Area;
  entrance: { x: number; z: number };
  anchors: Record<string, Anchor>;
}

export function stubZone(h: HallCtx, spec: StubSpec): Zone {
  const object = new THREE.Group();
  object.name = spec.id;
  const shell = new THREE.Group();
  shell.name = `${spec.id}-shell`;
  const interior = new THREE.Group();
  interior.name = `${spec.id}-interior`;
  object.add(shell, interior);
  const colliders: THREE.BufferGeometry[] = [];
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
    inside: [spec.area],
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
