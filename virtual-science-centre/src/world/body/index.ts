// The Body hall: one bright gallery of giant organs to walk into, with the genes gallery at its north end.
//
// How it is drawn without anything popping:
//   shell     the building (walls, roof, floor), the forecourt and the name over the door. Drawn while the
//             student is within 90 m of the grounds; the campus looks across the concourse at it.
//   interior  the organs, the gut, the DNA ramp, the mezzanine, the exhibits and the nurse. The world draws
//             it while the student is in the grounds or within 34 m of them. The building has no windows:
//             from outside, the hall's own part of the interior (`indoor`) is drawn only while the doorway
//             is on screen, and never from behind the building.
//   campus    its garden, playground, exhibits and flowers are thinned out while the camera is indoors: the
//             doorway looks south, out across the concourse.
import * as THREE from 'three';
import { merge } from '../../core/geo';
import type { Atmosphere, Quality, ViewInfo, Zone } from '../../core/types';
import { Batch } from '../campus/base/kit';
import { addBatches, boundary, makeBatches, placeExhibits, Plates, type HallCtx } from '../hall';
import { buildBuilding } from './building';
import { buildGenes } from './genes';
import { buildGut } from './gut';
import { ANCHORS, AREA, ENTRANCE, GAP, HALL, HEART, HELIX, NAME, NURSE } from './layout';
import { buildOrgans } from './organs';

export function buildBodyHall(h: HallCtx): Zone {
  const A = AREA;
  const object = new THREE.Group();
  object.name = 'body';
  const shell = new THREE.Group();
  shell.name = 'body-shell';
  const interior = new THREE.Group();
  interior.name = 'body-interior';
  // everything of the interior that is the hall's own (the world adds the student, the nurse and the rings beside it)
  const indoor = new THREE.Group();
  indoor.name = 'body-indoor';
  object.add(shell, interior);
  interior.add(indoor);
  const colliders: THREE.BufferGeometry[] = [...boundary(A, [GAP])];

  // two materials of the hall's own: the smooth, clean colours of the models, and ceiling panels that glow
  const smooth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, envMapIntensity: 0.5 });
  const lit = new THREE.MeshBasicMaterial({ color: 0xfffaf2, toneMapped: false });

  const out = makeBatches(h.mats, 'body-shell');
  const inn = makeBatches(h.mats, 'body', { cast: false });
  const signs = new Plates('body-signs');
  const model = new Batch('body-models', smooth, { cast: false, uvScale: 2 });

  const building = buildBuilding(out, inn, signs, colliders);
  buildOrgans(model, inn, signs, colliders);
  buildGut(model, inn, signs, colliders);
  buildGenes(model, inn, signs, colliders);
  const placed = placeExhibits('body', ANCHORS, h, inn, colliders);

  addBatches(out, shell);
  addBatches(inn, indoor);
  for (const mesh of [model.build(), signs.build()]) if (mesh) indoor.add(mesh);
  const lamps = new THREE.Mesh(merge(building.glow), lit);
  lamps.name = 'body-lamps';
  indoor.add(lamps, placed.object);

  /* ---- what is drawn when ---- */
  const H = HALL;
  const frustum = new THREE.Frustum();
  const m = new THREE.Matrix4();
  const door = new THREE.Box3(new THREE.Vector3(H.door.from, 0, H.maxZ - 0.4), new THREE.Vector3(H.door.to, H.door.height, H.maxZ + 0.4));
  /** Is this point inside the building's walls? */
  const indoors = (p: THREE.Vector3): boolean => p.x > H.minX && p.x < H.maxX && p.z > H.minZ && p.z < H.maxZ - 0.2;
  /** Can the camera see the doorway from in front of the building? */
  const wayInOnScreen = (cam: THREE.PerspectiveCamera): boolean => {
    if (cam.position.z < H.maxZ) return false;
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(m.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix));
    return frustum.intersectsBox(door);
  };

  let shadows = h.ctx.quality.shadows;
  const air: Partial<Atmosphere> = {};

  return {
    id: 'body',
    name: NAME,
    object,
    shell,
    shellWithin: 90,
    interior,
    colliders,
    inside: [A],
    campus(view: ViewInfo) {
      return indoors(view.camera.position) ? 'far' : 'full';
    },
    entrance: ENTRANCE,
    rigs: placed.rigs,
    shots: placed.shots,
    npcs: [
      {
        id: NURSE.id,
        name: NURSE.name,
        role: NURSE.role,
        position: new THREE.Vector3(NURSE.x, 0, NURSE.z),
        yaw: NURSE.yaw,
        look: { skin: 1, hair: 3, hairColour: 0, headwear: 0, glasses: 0, outfit: 0, topColour: 3, bottomColour: 1, adult: true, extras: ['lanyard'] },
      },
    ],
    atmosphere(view: ViewInfo) {
      const p = view.player;
      if (!indoors(p)) return null;
      air.fog = 0xf3ebe8;
      air.background = 0xece2e2;
      air.fogDensity = 0.0016;
      // with no shadows the sun would shine straight through the roof, so it is turned down instead
      air.sun = shadows ? 1.7 : 0.55;
      air.fill = shadows ? 0.82 : 0.95;
      air.fillSky = 0xfff7f3;
      air.fillGround = 0xd2c6c2;
      air.exposure = 0.96;
      // one lamp stays over the student; one hangs before the heart and one over the genes gallery
      air.lamps = [
        { position: [p.x, Math.min(H.height - 1.2, p.y + 6.5), p.z], colour: 0xfff4ea, intensity: 20, distance: 26 },
        { position: [HEART.x, 8.8, HEART.face + 6], colour: 0xfff4ea, intensity: 46, distance: 44 },
        { position: [HELIX.x, 9, HELIX.z + 2], colour: 0xfff4ea, intensity: 46, distance: 44 },
      ];
      return air;
    },
    update(dt: number, t: number, view: ViewInfo) {
      if (interior.visible) indoor.visible = indoors(view.camera.position) || indoors(view.player) || wayInOnScreen(view.camera);
      if (indoor.visible && interior.visible) placed.update(dt, t, view);
    },
    setQuality(q: Quality) {
      shadows = q.shadows;
      placed.setQuality(q);
    },
    dispose() {
      placed.dispose();
      smooth.dispose();
      lit.dispose();
    },
  };
}
