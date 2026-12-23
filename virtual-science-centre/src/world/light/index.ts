// The Light and sound hall: one flat-roofed building with three rooms. The gallery of light is bright, with a
// wall of mirrors, a prism and the optical bench. The laser room behind it is dark and is entered through a
// light-lock. The sound gallery has the wave machine, a rack of strings and a row of chimes.
//
// How it is drawn without anything popping:
//   shell     the ground, the path, the building's outer walls and roof and its front. Always drawn while the
//             student is near: the campus looks at them.
//   interior  the rooms and everything in them. The building has no windows to see in through, so from outside
//             its inside is seen only through the door: it is drawn while the camera is indoors or the door is
//             on the screen.
//   campus    its garden, playground and exhibits are left out while the camera is indoors. The only way to see
//             out is the door in the south wall, which looks down the path to the opening and the concourse; the
//             campus's own things are more than 40 m off to the south, behind its north hedge.
//
// The dark room. Nothing is swapped and nothing fades on a timer: the light and air the hall asks for depend
// on where the student stands. Walking through the light-lock (a doorway, then a passage that doubles back
// behind a screen wall) turns the daylight and the room lamps down step by step, and walking out turns them up
// again. The screen wall keeps any straight line of sight from the bright gallery out of the dark room.
import * as THREE from 'three';
import type { Atmosphere, Lamp, Quality, ViewInfo, Zone } from '../../core/types';
import { Batch } from '../campus/base/kit';
import { hallChallengePost } from '../campus/playground/challenge';
import { addBatches, boundary, makeBatches, placeExhibits, type HallCtx } from '../hall';
import { buildOutside } from './building';
import { ANCHORS, AREA, CHALLENGE, ENTRANCE, GAP, HALL, KEEPER, NAME, ROOMS } from './layout';
import { buildMaze } from './maze';
import { buildInside } from './rooms';

type Box = { minX: number; maxX: number; minZ: number; maxZ: number };
const within = (b: Box, p: THREE.Vector3, grow = 0): boolean => p.x > b.minX - grow && p.x < b.maxX + grow && p.z > b.minZ - grow && p.z < b.maxZ + grow;
const sat = (v: number): number => Math.max(0, Math.min(1, v));

/** How dark it is where the student stands: 0 in the galleries, 1 well inside the laser room. */
export function darkness(p: THREE.Vector3): number {
  if (within(ROOMS.laser, p, 0.2)) return 0.72 + 0.28 * sat((ROOMS.laser.maxZ - p.z) / 2.5);
  if (within(ROOMS.lock, p, 0.25)) return 0.12 + 0.6 * sat((p.x - 38.2) / 7);
  return 0;
}

export function buildLightHall(h: HallCtx): Zone {
  const object = new THREE.Group();
  object.name = 'light';
  const shell = new THREE.Group();
  shell.name = 'light-shell';
  const interior = new THREE.Group();
  interior.name = 'light-interior';
  // everything of the interior that is the hall's own (the world adds the characters and the rings beside it)
  const indoor = new THREE.Group();
  indoor.name = 'light-indoor';
  object.add(shell, interior);
  interior.add(indoor);
  const colliders: THREE.BufferGeometry[] = [...boundary(AREA, [GAP])];
  const detail = h.ctx.quality.name !== 'low';

  /* ---- shell ---- */
  const out = makeBatches(h.mats, 'light-shell');
  colliders.push(...buildOutside(out, detail).colliders);
  addBatches(out, shell);

  /* ---- interior: the rooms and the exhibits ---- */
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  glowMat.color.setScalar(1.5);
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.03, envMapIntensity: 1.25, side: THREE.DoubleSide });
  const clearMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.38, roughness: 0.04, metalness: 0.3, envMapIntensity: 1.4, depthWrite: false });
  const beamMat = new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
  beamMat.color.setScalar(1.7);
  const extras = {
    glow: new Batch('light-glow', glowMat, { cast: false, receive: false }),
    mirror: new Batch('light-mirror', mirrorMat, { cast: false }),
    clear: new Batch('light-clear', clearMat, { cast: false, receive: false }),
    beams: new Batch('light-beams', beamMat, { cast: false, receive: false }),
  };
  const inn = makeBatches(h.mats, 'light', { cast: false });
  colliders.push(...buildInside(inn, extras, detail).colliders);
  const maze = buildMaze(inn, extras.glow);
  hallChallengePost(inn.paint, colliders, CHALLENGE);
  const placed = placeExhibits('light', ANCHORS, h, inn, colliders);
  addBatches(inn, indoor);
  for (const batch of [extras.glow, extras.mirror, extras.clear, extras.beams]) {
    const mesh = batch.build();
    if (!mesh) continue;
    if (batch === extras.beams || batch === extras.clear) mesh.renderOrder = 3;
    indoor.add(mesh);
  }
  indoor.add(placed.object, maze.object);

  /* ---- what is drawn when ---- */
  const frustum = new THREE.Frustum();
  const m = new THREE.Matrix4();
  const doorBox = new THREE.Box3(new THREE.Vector3(HALL.door.from, 0, HALL.maxZ - 0.3), new THREE.Vector3(HALL.door.to, HALL.door.height, HALL.maxZ + 0.3));
  const indoors = (c: THREE.Vector3): boolean => c.x > HALL.minX && c.x < HALL.maxX && c.z > HALL.minZ && c.z < HALL.maxZ + 0.2;

  /* ---- light and air ---- */
  let shadows = h.ctx.quality.shadows;
  const air: Partial<Atmosphere> = {};
  const a = new THREE.Color();
  const b = new THREE.Color();
  const mix = (from: number, to: number, k: number): number => a.setHex(from).lerp(b.setHex(to), k).getHex();
  const own: Lamp = { position: [0, 4.3, 0], colour: 0xffffff, intensity: 0, distance: 16 };
  const second: Lamp = { position: [0, 0, 0], colour: 0xffffff, intensity: 0, distance: 1 };
  const third: Lamp = { position: [0, 0, 0], colour: 0xffffff, intensity: 0, distance: 1 };
  const lamps = [own, second, third];
  const bench = ANCHORS['light-mirrors'];

  return {
    id: 'light',
    name: NAME,
    object,
    shell,
    interior,
    colliders,
    inside: [AREA],
    // no window shows the other side: one doorway, in the south wall
    solids: [{ minX: HALL.minX, maxX: HALL.maxX, minZ: HALL.minZ, maxZ: HALL.maxZ, height: HALL.ceiling, doors: [{ ax: HALL.door.from, az: HALL.maxZ, bx: HALL.door.to, bz: HALL.maxZ }] }],
    shellWithin: 120,
    showWithin: 30,
    campus(view: ViewInfo) {
      return indoors(view.camera.position) ? 'far' : 'full';
    },
    entrance: ENTRANCE,
    rigs: { ...placed.rigs, [CHALLENGE.id]: maze.rig },
    shots: placed.shots,
    minigames: [{ id: CHALLENGE.id, position: new THREE.Vector3(CHALLENGE.x, 0, CHALLENGE.z) }],
    npcs: [
      {
        id: KEEPER.id,
        name: KEEPER.name,
        role: KEEPER.role,
        position: new THREE.Vector3(KEEPER.x, 0, KEEPER.z),
        yaw: KEEPER.yaw,
        look: { skin: 2, hair: 1, hairColour: 1, headwear: 0, glasses: 1, outfit: 0, topColour: 2, bottomColour: 0, adult: true, extras: ['lanyard'] },
      },
    ],
    atmosphere(view: ViewInfo) {
      const p = view.player;
      // in the yard the light is the campus's own
      if (!indoors(p)) return null;
      const k = darkness(p);
      air.fog = mix(0xdfe6ea, 0x05060b, k);
      air.background = mix(0xcfd8de, 0x020205, k);
      air.fogDensity = 0.004 + 0.026 * k;
      // with no shadows the sun would shine straight through the roof, so it is turned down instead
      air.sun = (shadows ? 3.4 : 0.8) * (1 - k);
      air.fill = 1.05 + (0.06 - 1.05) * k;
      air.fillSky = mix(0xfff8ee, 0x40508c, k);
      air.fillGround = mix(0xa8a296, 0x0a0a12, k);
      air.exposure = 1.02;
      air.sky = k < 0.5;
      // One lamp stays over the student: a room lamp in the galleries, a dim blue glow in the dark. The other
      // two are the galleries' lamps until half-way through the light-lock, where they have faded to nothing,
      // and from there the working lamps over the laser benches, which fade up.
      own.position = [p.x, 4.3 - 1.3 * k, p.z];
      own.colour = mix(0xfff3e0, 0x8fa6ff, k);
      own.intensity = 20 + (1.6 - 20) * k;
      own.distance = 16 - 9 * k;
      if (k < 0.5) {
        const f = 1 - k * 2;
        second.position = [49, 4.4, -57];
        second.colour = 0xfff3e0;
        second.intensity = 46 * f;
        second.distance = 30;
        third.position = [55.5, 4.4, -77];
        third.colour = 0xfff0d6;
        third.intensity = 40 * f;
        third.distance = 26;
      } else {
        const f = k * 2 - 1;
        second.position = [bench.x + 1.3, 3.1, bench.z];
        second.colour = 0xffe6c4;
        second.intensity = 5 * f;
        second.distance = 7.5;
        third.position = [44.5, 3.4, -83.5];
        third.colour = 0xcfd8ff;
        third.intensity = 3.2 * f;
        third.distance = 9;
      }
      air.lamps = lamps;
      return air;
    },
    update(dt: number, t: number, view: ViewInfo) {
      if (interior.visible) {
        const cam = view.camera;
        cam.updateMatrixWorld();
        frustum.setFromProjectionMatrix(m.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix));
        // from outside the building its inside can be seen only through the door
        // (and the door is in the south wall, so only from south of it)
        indoor.visible = indoors(cam.position) || indoors(view.player) || (cam.position.z > HALL.maxZ - 0.5 && frustum.intersectsBox(doorBox));
      }
      placed.update(dt, t, view);
    },
    setQuality(q: Quality) {
      shadows = q.shadows;
      placed.setQuality(q);
    },
    dispose() {
      placed.dispose();
      maze.dispose();
      glowMat.dispose();
      mirrorMat.dispose();
      clearMat.dispose();
      beamMat.dispose();
    },
  };
}
