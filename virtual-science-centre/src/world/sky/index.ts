// The flying field: a small airfield behind the hangar, with a mini helicopter to jump from, a hot air balloon to fly,
// and a drag station on the helicopter. What flies is built here and stands on the ground until a game or the station
// takes it up; while the student is up, `aloft` tells the museum to draw itself as it looks from the air.
import * as THREE from 'three';
import { LAYERS } from '../../minigames/games/balloon.model';
import type { Host, Quality, ViewInfo, Zone } from '../../core/types';
import { boxCollider } from '../../core/geo';
import { addBatches, makeBatches, placeExhibits, type HallCtx } from '../hall';
import { BASKET, buildBalloon, type Balloon } from './balloon';
import { buildField } from './field';
import type { DragRig } from '../exhibits/sky/sky-drag';
import { buildHeli, type Heli } from './heli';
import { ANCHORS, AREA, BALLOON, ENTRANCE, HELI, NAME, PILOT, POSTS } from './layout';
import { airAt } from './air';

/** the key under which the flying things are handed to the games and to the drag station (see `World.rigs`) */
export const SKY_RIG = 'sky';

export interface SkyRig {
  host: Host | null;
  heli: Heli;
  balloon: Balloon;
  /** everything that is drawn in the air and belongs to nobody else: a game adds its own things here and takes them away */
  stage: THREE.Group;
  /** a flight is about to start: the view from the air is made ready */
  ready: boolean;
  /** how high the student is, in metres above the field, while something carries them; null on the ground */
  height: number | null;
}

export function buildFlyingField(h: HallCtx): Zone {
  const { ctx } = h;
  const object = new THREE.Group();
  object.name = 'sky';
  const shell = new THREE.Group();
  shell.name = 'sky-shell';
  const interior = new THREE.Group();
  interior.name = 'sky-interior';
  // what flies is part of neither: it is drawn wherever it is
  const movers = new THREE.Group();
  movers.name = 'sky-movers';
  object.add(shell, interior, movers);

  const colliders: THREE.BufferGeometry[] = [];
  const posts: THREE.Vector3[] = [];
  const outer = makeBatches(h.mats, 'sky');
  const near = makeBatches(h.mats, 'sky-near', { cast: false });
  const low = LAYERS[0];
  const field = buildField(h, outer, near, colliders, posts, -Math.atan2(low.z, low.x));
  const heli = buildHeli(h);
  const balloon = buildBalloon(h);
  // to walk round while they stand there: the cabin and its door sill, the skids, the tail; and the basket
  const [hx, hz] = [HELI.x, HELI.z];
  colliders.push(boxCollider(hx, 1.3, hz, 3.6, 2.1, 1.7), boxCollider(hx + 0.1, 0.2, hz, 3.6, 0.4, 2.2), boxCollider(hx + 3.6, 1.5, hz, 4.2, 1, 0.5));
  colliders.push(boxCollider(BALLOON.x, 0.65, BALLOON.z, BASKET.half * 2 + 0.1, 1.3, BASKET.half * 2 + 0.1));
  const stage = new THREE.Group();
  stage.name = 'sky-stage';
  movers.add(heli.object, balloon.object, stage);

  const placed = placeExhibits('sky', ANCHORS, h, near, colliders);
  // the drag station's gear is part of the helicopter and flies with it
  const gear = placed.rigs['sky-drag'] as DragRig | undefined;
  if (gear) heli.object.add(gear.mount);
  field.green.into(shell);
  shell.add(...field.outer, field.windsock.object);
  addBatches(outer, shell);
  addBatches(near, interior);
  interior.add(placed.object);

  const rig: SkyRig = { host: null, heli, balloon, stage, ready: false, height: null };
  let high = false;

  return {
    id: 'sky',
    name: NAME,
    object,
    shell,
    shellWithin: 160,
    interior,
    showWithin: 26,
    colliders,
    inside: [AREA],
    othersWithin: 8,
    campus: 'far',
    entrance: ENTRANCE,
    nameAt: { x: AREA.minX + 3.4, y: 2.5, z: ENTRANCE.z },
    rigs: { ...placed.rigs, [SKY_RIG]: rig },
    shots: placed.shots,
    posts,
    npcs: [
      {
        id: PILOT.id,
        name: 'Captain Suri',
        role: 'Pilot',
        position: new THREE.Vector3(PILOT.x, 0, PILOT.z),
        yaw: PILOT.yaw,
        look: { skin: 3, hair: 4, hairColour: 0, headwear: 1, glasses: 0, outfit: 1, topColour: 1, bottomColour: 2, adult: true, extras: ['lanyard'] },
      },
    ],
    minigames: Object.values(POSTS).map((p) => ({ id: p.id, position: new THREE.Vector3(p.x, 0, p.z) })),
    aloft: () => {
      // it takes a few metres to change from one way of drawing the museum to the other, so it does not flicker
      high = rig.height !== null && rig.height > (high ? 34 : 42);
      return high ? 'high' : rig.height !== null ? 'low' : rig.ready ? 'ready' : 'ground';
    },
    atmosphere: () => (rig.height === null ? null : airAt(rig.height)),
    attach(host) {
      rig.host = host;
    },
    update(dt: number, t: number, view: ViewInfo) {
      const flying = heli.flying || balloon.flying || rig.height !== null;
      movers.visible = flying || shell.visible;
      if (!movers.visible) return;
      heli.update(dt, ctx.reducedMotion);
      balloon.update(dt, t, ctx.reducedMotion);
      field.windsock.update(t, ctx.reducedMotion);
      if (interior.visible) placed.update(dt, t, view);
    },
    setQuality(q: Quality) {
      placed.setQuality(q);
      field.green.setQuality(q);
    },
    dispose() {
      placed.dispose();
      heli.dispose();
      balloon.dispose();
    },
  };
}

