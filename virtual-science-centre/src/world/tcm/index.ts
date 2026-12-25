// The Chinese medicine hall: a separate building beside the herb garden, with a court where the exercise class
// (Baduanjin, 八段锦) meets. The building and the paving are drawn with the campus they stand on; this part adds
// what is painted (the signs), what is inside, and the class. It also takes the roof off while the student is under it.
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import type { Atmosphere, Quality, ViewInfo, Zone } from '../../core/types';
import { hallChallengePost } from '../campus/playground/challenge';
import { FarShell } from '../far';
import { addBatches, makeBatches, placeExhibits, Plates, type HallCtx } from '../hall';
import { buildClass, CLASS_RIG } from './class';
import { buildInterior } from './interior';
import { ANCHORS, AREA, BOARD, CHALLENGE, ENTRANCE, HALL, LEADER, NAME, PHYSICIAN, STAGE, TONGUE_STAND } from './layout';
import { thingsToRead } from './reading';
import { underRoof } from './roof';
import { buildSigns, NAME_BOARD } from './signs';
import { buildTongueStand } from './tongue';

/** this many metres out from the middle of the open front, the inside of the hall is drawn as one mesh */
const GLIMPSE = 5.5;
/** and the size of the cubes that mesh is simplified on, in metres (see far.ts): from out there nobody sees the difference */
const CELL = { low: 0.17, other: 0.06 } as const;

export function buildTcmHall(h: HallCtx): Zone {
  const object = new THREE.Group();
  object.name = 'tcm';
  const shell = new THREE.Group();
  shell.name = 'tcm-shell';
  const interior = new THREE.Group();
  interior.name = 'tcm-interior';
  // what stands inside the building, drawn only while the open front can be looked into
  const indoor = new THREE.Group();
  indoor.name = 'tcm-indoor';
  object.add(shell, interior);
  interior.add(indoor);
  const colliders: THREE.BufferGeometry[] = [];

  const signs = new Plates('tcm-signs');
  buildSigns(signs);
  const court = makeBatches(h.mats, 'tcm-court');
  const inn = makeBatches(h.mats, 'tcm', { cast: false });
  buildInterior(inn, colliders);

  /* ---- the picture board's stand, the challenge post of the class, and the stand for tongue diagnosis ---- */
  const m = new THREE.Matrix4().makeRotationY(BOARD.yaw).setPosition(BOARD.x, 0, BOARD.z);
  court.paint.add(place(new THREE.BoxGeometry(BOARD.w + 0.1, BOARD.h + 0.1, 0.05), 0, 1.55, 0).applyMatrix4(m), 0x5b3423);
  for (const s of [-1, 1]) court.paint.add(place(new THREE.BoxGeometry(0.08, 2.4, 0.08), s * (BOARD.w / 2 + 0.06), 1.2, -0.02).applyMatrix4(m), 0x5b3423);
  colliders.push(boxCollider(BOARD.x, 1.2, BOARD.z, BOARD.w + 0.2, 2.4, 0.12, BOARD.yaw));
  hallChallengePost(court.paint, colliders, CHALLENGE);
  buildTongueStand(court, signs, colliders);

  // four exhibits stand indoors, and the tilting board and the moxa bench out in the court
  const outside = (id: string): boolean => id === 'tcm-baduanjin' || id === 'tcm-moxibustion';
  const placed = placeExhibits('tcm', ANCHORS, h, inn, colliders, (id) => !outside(id));
  const outdoors = placeExhibits('tcm', ANCHORS, h, court, colliders, outside);
  const mesh = signs.build();
  if (mesh) shell.add(mesh);
  addBatches(court, interior);
  addBatches(inn, indoor);
  indoor.add(placed.object);
  interior.add(outdoors.object);
  // from out in the court, the inside of the hall is one baked mesh behind the lattice
  const glimpse = new FarShell(indoor, 'tcm-indoor');
  /** the small things on the exhibits that cannot be baked (labels, beads, herbs): too small to see from out there */
  let small: THREE.Object3D[] = [];
  const showSmall = (on: boolean): void => {
    if (on === !small.length) return;
    if (on) {
      for (const o of small) o.layers.set(0);
      small = [];
    } else {
      placed.object.traverse((o) => {
        if ((o as THREE.Mesh).isMesh && o.layers.mask === 1) small.push(o);
      });
      for (const o of small) o.layers.set(31);
    }
  };
  // someone who stands in the doorway and looks out over the court sees nothing of what is behind them
  const contents = new THREE.Box3().setFromObject(indoor).expandByScalar(0.2);
  const frustum = new THREE.Frustum();
  const matrix = new THREE.Matrix4();
  const inPicture = (camera: THREE.PerspectiveCamera): boolean => {
    camera.updateMatrixWorld();
    return frustum.setFromProjectionMatrix(matrix.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix)).intersectsBox(contents);
  };
  const klass = buildClass();
  const reading = thingsToRead();
  interior.add(klass.object);

  /* ---- what is drawn when ---- */
  const indoors = (p: THREE.Vector3): boolean => p.x > HALL.minX && p.x < HALL.maxX && p.z > HALL.minZ && p.z < HALL.maxZ;
  const front = new THREE.Vector3(HALL.maxX, 1.5, (HALL.minZ + HALL.maxZ) / 2);
  let shadows = h.ctx.quality.shadows;
  let low = h.ctx.quality.name === 'low';
  glimpse.cell = low ? CELL.low : CELL.other;
  const roof = h.tcmRoof;
  let off = false;
  // with the roof off, the walls hide nothing from a camera that looks down over them
  const solid = { minX: HALL.minX, maxX: HALL.maxX, minZ: HALL.minZ, maxZ: HALL.maxZ, height: HALL.height as number, doors: [{ ax: HALL.maxX, az: HALL.minZ, bx: HALL.maxX, bz: HALL.maxZ }] };
  const air: Partial<Atmosphere> = {};

  return {
    id: 'tcm',
    name: NAME,
    object,
    shell,
    shellWithin: 60,
    interior,
    showWithin: 18,
    colliders,
    inside: [AREA],
    // walls and plants stand between this part and the insides of the others
    // (from indoors nothing of them shows over the walls, not even with the roof off)
    get othersWithin() {
      return off ? 1 : 5;
    },
    // three walls are closed; the whole front, behind its lattice, can be seen through
    solids: [solid],
    // from indoors only the hall itself, the trees and the garden's outlines matter
    campus: (view) => (indoors(view.player) ? 'far' : 'lean'),
    entrance: ENTRANCE,
    rigs: { ...placed.rigs, ...outdoors.rigs, [CLASS_RIG]: klass },
    shots: { ...placed.shots, ...outdoors.shots },
    npcs: [
      {
        id: PHYSICIAN.id,
        name: PHYSICIAN.name,
        role: PHYSICIAN.role,
        position: new THREE.Vector3(PHYSICIAN.x, 0, PHYSICIAN.z),
        yaw: PHYSICIAN.yaw,
        look: { skin: 1, hair: 1, hairColour: 5, headwear: 0, glasses: 1, outfit: 0, topColour: 6, bottomColour: 0, adult: true, extras: ['lanyard'] },
      },
      {
        id: LEADER.id,
        name: LEADER.name,
        role: LEADER.role,
        position: new THREE.Vector3(LEADER.x, STAGE.y, LEADER.z),
        yaw: LEADER.yaw,
        look: { skin: 1, hair: 5, hairColour: 5, headwear: 0, glasses: 0, outfit: 0, topColour: 0, bottomColour: 1, adult: true },
        pose: () => klass.leaderPose(),
      },
    ],
    interactables: reading.interactables,
    attach: reading.attach,
    minigames: [
      { id: CHALLENGE.id, position: new THREE.Vector3(CHALLENGE.x, 0, CHALLENGE.z) },
      { id: TONGUE_STAND.id, position: new THREE.Vector3(TONGUE_STAND.x, 0, TONGUE_STAND.z), ring: [TONGUE_STAND.x + TONGUE_STAND.ring, 0, TONGUE_STAND.z] },
    ],
    // at night the paper lamps over the moxa bench light the court
    posts: [new THREE.Vector3(ANCHORS['tcm-moxibustion'].x, 4.2, ANCHORS['tcm-moxibustion'].z + 1.2)],
    atmosphere(view: ViewInfo) {
      const p = view.player;
      if (!indoors(p)) return null;
      // under the roof: warm lamps, and with no shadows to stop it the sun is turned down
      air.sun = shadows ? undefined : 1.1;
      if (air.sun === undefined) delete air.sun;
      air.fill = shadows ? 1.0 : 0.95;
      air.fillSky = 0xfff3e0;
      air.fillGround = 0xc9a98a;
      air.lamps = [
        { position: [HALL.roofs[0].ridge, 3.1, 29.2], colour: 0xffe2b8, intensity: 16, distance: 14 },
        { position: [HALL.roofs[1].ridge, 3.1, 29.2], colour: 0xffe2b8, intensity: 16, distance: 14 },
      ];
      return air;
    },
    update(dt: number, t: number, view: ViewInfo) {
      off = underRoof(view.player, view.camera.position, off, !!view.fixed);
      roof?.update(off, dt);
      const open = !!roof?.open;
      mesh?.geometry.setDrawRange(open ? NAME_BOARD : 0, Infinity);
      solid.height = open ? 0 : HALL.height;
      if (!interior.visible) return;
      const eye = view.camera.position;
      const away = Math.hypot(view.player.x - front.x, view.player.z - front.z);
      const within = open || indoors(view.player) || indoors(eye);
      indoor.visible = (within || eye.x > HALL.maxX) && inPicture(view.camera);
      // through the lattice only what stands just behind it can be made out
      placed.reach = within ? Infinity : 6;
      if (indoor.visible) placed.update(dt, t, view);
      if (indoor.visible) {
        const outThere = !within && away > GLIMPSE;
        // at low quality only the hall's own furniture is drawn from out there
        placed.object.visible = !(low && outThere);
        if (!outThere) showSmall(true);
        glimpse.set(outThere, t);
        if (outThere) showSmall(false);
      }
      outdoors.update(dt, t, view);
      klass.update(dt, view);
    },
    setQuality(q: Quality) {
      shadows = q.shadows;
      low = q.name === 'low';
      showSmall(true);
      glimpse.cell = low ? CELL.low : CELL.other;
      glimpse.reset();
      placed.setQuality(q);
      outdoors.setQuality(q);
      klass.setQuality(q);
    },
    dispose() {
      glimpse.dispose();
      placed.dispose();
      outdoors.dispose();
      klass.dispose();
    },
  };
}
