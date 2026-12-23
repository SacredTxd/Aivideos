// The exercise class on the court: the regulars, who follow their leader through the eight movements of the
// Baduanjin (八段锦) all day long. When the student joins in, the class game sets the pace instead.
import * as THREE from 'three';
import { QUALITY } from '../../core/quality';
import type { Quality, ViewInfo } from '../../core/types';
import { createAvatar } from '../../player/avatar';
import type { Avatar, NpcLook } from '../../player/avatarTypes';
import { mirrored, type BodyPose } from '../../pose/body';
import { routineAt, TOTAL } from '../../pose/routine';
import { CLASS, LEADER } from './layout';

/** where the class game finds the class among the world's rigs */
export const CLASS_RIG = 'tcm-class';

export interface ClassRig {
  /** the class game's clock, in seconds since the class began; null hands the class back to its everyday practice */
  lead(seconds: number | null): void;
  /** what the leader is doing. They face the class, so they move like a mirror: their right for the class's left. */
  leaderPose(): BodyPose;
}

const LOOKS: NpcLook[] = [
  { skin: 2, hair: 0, hairColour: 5, headwear: 0, glasses: 2, outfit: 0, topColour: 6, bottomColour: 0, adult: true },
  { skin: 1, hair: 7, hairColour: 1, headwear: 0, glasses: 0, outfit: 0, topColour: 4, bottomColour: 1, adult: true },
  { skin: 4, hair: 5, hairColour: 0, headwear: 0, glasses: 0, outfit: 0, topColour: 3, bottomColour: 0, adult: true },
  { skin: 3, hair: 2, hairColour: 0, headwear: 2, glasses: 0, outfit: 0, topColour: 5, bottomColour: 1, adult: true },
];
/** seconds each regular follows behind the leader */
const LAG = [0.25, 0.45, 0.15, 0.6];
const SHOWN = 28;
/** from this many metres their shadows are left out */
const SHADED = 14;

export interface ClassPart extends ClassRig {
  object: THREE.Group;
  update(dt: number, view: ViewInfo): void;
  setQuality(q: Quality): void;
  dispose(): void;
}

export function buildClass(): ClassPart {
  const object = new THREE.Group();
  object.name = 'tcm-class';
  const people: Avatar[] = CLASS.regulars.map((p, i) => {
    const a = createAvatar(LOOKS[i]);
    a.object.position.set(p.x, 0, p.z);
    a.object.rotation.y = -Math.PI / 2;
    object.add(a.object);
    return a;
  });
  let clock = 0;
  let led: number | null = null;
  let come = people.length;
  // a character is never culled by the renderer, because it moves away from its resting shape: it is done here,
  // with a sphere wide enough to take in its shadow
  const frustum = new THREE.Frustum();
  const matrix = new THREE.Matrix4();
  const round = new THREE.Sphere(new THREE.Vector3(), 2.4);
  let shaded = true;
  const now = () => led ?? clock % TOTAL;
  const setQuality = (q: Quality): void => {
    come = q.name === QUALITY.low.name ? 2 : people.length;
    round.radius = q.shadows ? 2.4 : 1.3;
  };
  return {
    object,
    lead(seconds) {
      led = seconds;
    },
    leaderPose: () => mirrored(routineAt(now())),
    update(dt, view) {
      clock += dt;
      const p = view.player;
      const away = Math.hypot(p.x - LEADER.x, p.z - LEADER.z);
      object.visible = away < (come < people.length ? 18 : SHOWN);
      if (!object.visible) return;
      if (shaded !== away < SHADED) {
        shaded = !shaded;
        object.traverse((o) => {
          if ((o as THREE.SkinnedMesh).isSkinnedMesh) o.castShadow = shaded;
        });
      }
      view.camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(matrix.copy(view.camera.matrixWorld).invert().premultiply(view.camera.projectionMatrix));
      people.forEach((a, i) => {
        round.center.copy(a.object.position).setY(0.9);
        a.object.visible = i < come && frustum.intersectsSphere(round);
        if (a.object.visible) a.update(dt, { speed: 0, grounded: true, pose: routineAt(Math.max(0, now() - LAG[i])) });
      });
    },
    setQuality,
    dispose() {
      for (const a of people) a.dispose();
    },
  };
}
