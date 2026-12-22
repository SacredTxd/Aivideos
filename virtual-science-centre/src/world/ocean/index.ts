// The Deep sea dock. For now only its ground, its boundary and a paved yard: the hall itself is still to be built.
import * as THREE from 'three';
import { place } from '../../core/geo';
import type { Zone } from '../../core/types';
import { addBatches, boundary, makeBatches, placeExhibits, type HallCtx } from '../hall';
import { ANCHORS, AREA, ENTRANCE } from './layout';

export function buildOceanHall(h: HallCtx): Zone {
  const A = AREA;
  const object = new THREE.Group();
  object.name = 'ocean';
  const shell = new THREE.Group();
  const interior = new THREE.Group();
  object.add(shell, interior);
  const colliders: THREE.BufferGeometry[] = [...boundary({ ...A, minX: Math.min(-57, A.maxX), maxX: Math.max(-57, A.maxX) }, [{ side: 'e', from: -2.65, to: 4.65 }])];

  const out = makeBatches(h.mats, 'ocean-shell');
  const yard = new THREE.PlaneGeometry(Math.abs(Math.max(-57, A.maxX) - Math.min(-57, A.maxX)), A.maxZ - A.minZ);
  yard.rotateX(-Math.PI / 2);
  out.slabs.add(place(yard, (Math.min(-57, A.maxX) + Math.max(-57, A.maxX)) / 2, 0.012, (A.minZ + A.maxZ) / 2), 0xd8d4cb);
  addBatches(out, shell);

  const inn = makeBatches(h.mats, 'ocean', { cast: false });
  const placed = placeExhibits('ocean', ANCHORS, h, inn, colliders);
  addBatches(inn, interior);
  interior.add(placed.object);

  return {
    id: 'ocean',
    name: 'Deep sea dock',
    object,
    shell,
    interior,
    colliders,
    inside: [A],
    campus: 'full',
    entrance: ENTRANCE,
    rigs: placed.rigs,
    shots: placed.shots,
    npcs: [],
    update: placed.update,
    setQuality: placed.setQuality,
    dispose: placed.dispose,
  };
}
