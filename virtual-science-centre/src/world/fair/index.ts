// The Fun fair: a lawn at the head of the avenue with a roller coaster, a drop tower and three hands-on stalls, and west of
// it the carnival: a square with a food stand, prize stalls and a big wheel (carnival.ts).
//
// The two rides are not stations. The student gets on, is carried, and watches their own character go up and
// come down; a chip on screen shows the height and the speed, and a board beside each ride shows the figures
// afterwards. The three stations between them are where the student handles things.
//
// What is drawn when:
// - The shell is the roller coaster's track and its supports and the drop tower's mast (one mesh), and the
//   hedge and trees round the edge (two more). It is drawn from the avenue and the concourse, so the rides
//   stand over the hedges, and not from the campus beyond.
// - The interior is everything on the lawn: the platform, fences, stalls, strings of lamps, the exhibits, the
//   car and the gondola.
// - Stone, timber and steel all go into the painted batch here (wood and metal keep their colours and lose
//   their grain), so the lawn is four meshes and the shell two. The fair is looked at across the whole museum,
//   with the Light hall and the Power station close behind it, and every draw call counts.
import * as THREE from 'three';
import type { Host, ViewInfo, Zone } from '../../core/types';
import { Batch } from '../campus/base/kit';
import { addBatches, makeBatches, placeExhibits, type Batches, type HallCtx } from '../hall';
import { buildCoaster, COASTER_RIG } from './coaster';
import { buildBigWheel } from './bigwheel';
import { buildCarnival, buildGrove } from './carnival';
import { buildEdge, buildGround, RideBoards } from './ground';
import { hallChallengePost } from '../campus/playground/challenge';
import { ANCHORS, AREA, CHALLENGE, COOK, ENTRANCE, KEEPER, NAME, RIGGED, SCREAM } from './layout';
import { buildStalls, STALLS_RIG } from './stalls';
import { buildTower } from './tower';

export function buildFairHall(h: HallCtx): Zone {
  const object = new THREE.Group();
  object.name = 'fair';
  const shell = new THREE.Group();
  shell.name = 'fair-shell';
  const interior = new THREE.Group();
  interior.name = 'fair-interior';
  object.add(shell, interior);
  const colliders: THREE.BufferGeometry[] = [];

  const made = { out: makeBatches(h.mats, 'fair-shell'), inn: makeBatches(h.mats, 'fair') };
  const out: Batches = { ...made.out, stone: made.out.paint, timber: made.out.paint, steel: made.out.paint };
  const inn: Batches = { ...made.inn, stone: made.inn.paint, timber: made.inn.paint, steel: made.inn.paint };
  const coaster = buildCoaster(h, out, inn, colliders);
  const tower = buildTower(h, out, inn, colliders);
  const wheel = buildBigWheel(h, out, inn, colliders);
  buildGround(inn, colliders);
  buildCarnival(inn, colliders);
  const stalls = buildStalls(inn, colliders);
  hallChallengePost(inn.paint, colliders, CHALLENGE);
  hallChallengePost(inn.paint, colliders, SCREAM);
  hallChallengePost(inn.paint, colliders, RIGGED);
  // the hedge and the trees round the edge: one more mesh of the shell
  const green = new Batch('fair-green', h.mats.leafSolid, { uvScale: 1.3, cast: false });
  buildEdge(green, out.paint, colliders);
  buildGrove(green, out.paint, colliders);
  const edge = green.build();
  if (edge) shell.add(edge);
  // (the big wheel stands over the hedges like the other rides)
  shell.add(wheel.object);
  const boards = new RideBoards();
  const placed = placeExhibits('fair', ANCHORS, h, inn, colliders);
  addBatches(made.out, shell);
  addBatches(made.inn, interior);
  // What casts a shadow on the lawn: the batches' meshes and the coaster's car. From high on the drop tower the
  // ground is out of reach of the sun's shadow map, so they are switched off while the student is up there:
  // that view takes in the whole museum, and is the dearest frame in the fair.
  const casters: THREE.Object3D[] = [...shell.children, ...interior.children].filter((o) => o.castShadow);
  coaster.object.traverse((o) => {
    if (o.castShadow) casters.push(o);
  });
  let aloft = false;
  interior.add(placed.object, coaster.object, tower.object, boards.object, stalls.object);

  let host: Host | null = null;

  return {
    id: 'fair',
    name: NAME,
    object,
    shell,
    interior,
    colliders,
    inside: [AREA],
    // the rides are seen over the hedges from the avenue and the concourse; the campus is too far for them to matter
    shellWithin: 82,
    showWithin: 44,
    // from the lawn the campus is 75 m and more away: its buildings and trees are drawn, its exhibits and people are not
    campus: 'far',
    entrance: ENTRANCE,
    rigs: { ...placed.rigs, [COASTER_RIG]: coaster.rig, [STALLS_RIG]: stalls.rig },
    shots: placed.shots,
    npcs: [
      {
        id: 'fair-keeper',
        name: 'Uncle Lim',
        role: 'Ride operator',
        position: new THREE.Vector3(KEEPER.x, KEEPER.y, KEEPER.z),
        yaw: KEEPER.yaw,
        look: { skin: 1, hair: 0, hairColour: 5, headwear: 1, glasses: 0, outfit: 0, topColour: 5, bottomColour: 1, adult: true, extras: ['lanyard'] },
      },
      {
        id: 'fair-cook',
        name: 'Uncle Osman',
        role: 'Food stand',
        position: new THREE.Vector3(COOK.x, 0, COOK.z),
        yaw: COOK.yaw,
        look: { skin: 3, hair: 1, hairColour: 0, headwear: 1, glasses: 0, outfit: 0, topColour: 0, bottomColour: 1, adult: true, extras: [] },
      },
    ],
    interactables: [...coaster.interactables, ...tower.interactables, ...wheel.interactables],
    minigames: [CHALLENGE, SCREAM, RIGGED].map((c) => ({ id: c.id, position: new THREE.Vector3(c.x, 0, c.z) })),
    gauge() {
      return coaster.gauge() ?? tower.gauge() ?? wheel.gauge();
    },
    attach(next) {
      host = next;
      coaster.attach(next);
      tower.attach(next);
      wheel.attach(next);
    },
    update(dt: number, t: number, view: ViewInfo) {
      placed.update(dt, t, view);
      coaster.update(dt, view);
      tower.update(dt, view);
      wheel.update(dt, view);
      const up = tower.height();
      if (aloft ? up < 28 : up > 32) {
        aloft = !aloft;
        for (const o of casters) o.castShadow = !aloft;
      }
      const rode = coaster.finished();
      if (rode) {
        boards.coaster(rode);
        // (in the Scream meter the card with the score says how it went)
        if (!coaster.playing) host?.note('Roller coaster', `Greatest height ${rode.maxHeight.toFixed(0)} m, greatest speed ${rode.maxSpeed.toFixed(1)} m/s. The board by the ramp has the figures.`);
      }
      const fell = tower.finished();
      if (fell) {
        boards.tower(fell);
        host?.note('Drop tower', `You fell freely for 2.0 s and reached ${fell.maxSpeed.toFixed(0)} m/s. The board by the gate has the figures.`);
      }
    },
    setQuality(q) {
      placed.setQuality(q);
    },
    dispose() {
      placed.dispose();
      coaster.dispose();
      tower.dispose();
      wheel.dispose();
      stalls.dispose();
      boards.dispose();
    },
  };
}
