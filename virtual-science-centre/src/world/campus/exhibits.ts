// The outdoor exhibits: every station on the campus after the seesaw. Each is one file in
// src/world/exhibits/campus, stood at its anchor from the layout.
import * as THREE from 'three';
import type { CameraShot, WorldPart } from '../../core/types';
import { addBatches, makeBatches, placeExhibits, type HallCtx } from '../hall';
import { CAMPUS_ANCHORS, LAYOUT } from './layout';
import { hallChallengePost } from './playground/challenge';

export function buildCampusExhibits(h: HallCtx): WorldPart & { rigs: Record<string, unknown>; shots: Record<string, CameraShot>; setLean(on: boolean): void } {
  const object = new THREE.Group();
  object.name = 'campus-exhibits';
  const batches = makeBatches(h.mats, 'campus-exhibits');
  const colliders: THREE.BufferGeometry[] = [];
  hallChallengePost(batches.paint, colliders, LAYOUT.dash);
  const placed = placeExhibits('campus', CAMPUS_ANCHORS, h, batches, colliders);
  addBatches(batches, object);
  object.add(placed.object);
  // from a court beside the campus only the nearest moving parts can be made out
  const setLean = (on: boolean): void => {
    placed.reach = on ? 13 : Infinity;
  };
  return { object, colliders, setLean, rigs: placed.rigs, shots: placed.shots, update: placed.update, setQuality: placed.setQuality, dispose: placed.dispose };
}
