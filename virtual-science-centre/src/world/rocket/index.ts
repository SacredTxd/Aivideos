// The Launch pad. For now only its ground, its boundary and a paved yard: the hall itself is still to be built.
import * as THREE from 'three';
import { place } from '../../core/geo';
import type { Zone } from '../../core/types';
import { addBatches, boundary, makeBatches, placeExhibits, type HallCtx } from '../hall';
import { ANCHORS, AREA, ENTRANCE } from './layout';

export function buildRocketHall(h: HallCtx): Zone {
  const A = AREA;
  const object = new THREE.Group();
  object.name = 'rocket';
  const shell = new THREE.Group();
  const interior = new THREE.Group();
  object.add(shell, interior);
  const colliders: THREE.BufferGeometry[] = [...boundary({ ...A, minX: Math.min(A.minX, A.maxX), maxX: Math.max(A.minX, A.maxX) }, [{ side: 'n', from: -3.65, to: 3.65 }])];

  const out = makeBatches(h.mats, 'rocket-shell');
  const yard = new THREE.PlaneGeometry(Math.abs(Math.max(A.minX, A.maxX) - Math.min(A.minX, A.maxX)), A.maxZ - A.minZ);
  yard.rotateX(-Math.PI / 2);
  out.slabs.add(place(yard, (Math.min(A.minX, A.maxX) + Math.max(A.minX, A.maxX)) / 2, 0.012, (A.minZ + A.maxZ) / 2), 0xd8d4cb);
  addBatches(out, shell);

  const inn = makeBatches(h.mats, 'rocket', { cast: false });
  const placed = placeExhibits('rocket', ANCHORS, h, inn, colliders);
  addBatches(inn, interior);
  interior.add(placed.object);

  return {
    id: 'rocket',
    name: 'Launch pad',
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
