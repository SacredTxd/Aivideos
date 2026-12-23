// The Mangrove boardwalk and water works: a timber boardwalk over a mud flat among mangrove trees, with a small
// water works where it leaves the land. The student walks in off the west end of the north concourse; nothing
// is loaded and nothing is swapped. They can walk on the decks only: rails stand on every open edge.
//
// How it is drawn:
//   shell     the mud, the water's tint, the trees, the decks, the works' shed and tanks, the shelter's roof
//   interior  rails, signs and fittings, pencil roots, the animals, the mist and the exhibits
import * as THREE from 'three';
import { boxCollider } from '../../core/geo';
import type { Atmosphere, Host, ViewInfo, Zone } from '../../core/types';
import { addBatches, boundary, makeBatches, placeExhibits, type HallCtx } from '../hall';
import { buildForest } from './forest';
import { ANCHORS, AREA, ENTRANCE, GAP, NAME, RANGER } from './layout';
import { buildLife } from './life';
import { buildWalk } from './walk';

/** the air among the trees: a little hazier and greener than the open campus */
const AIR: Partial<Atmosphere> = {
  fog: new THREE.Color().setRGB(0.75, 0.85, 0.86).getHex(),
  fogDensity: 0.0068,
  fill: 0.62,
  fillGround: 0x6f7f58,
};

export function buildMangroveHall(h: HallCtx): Zone {
  const A = AREA;
  const object = new THREE.Group();
  object.name = 'mangrove';
  const shell = new THREE.Group();
  shell.name = 'mangrove-shell';
  const interior = new THREE.Group();
  interior.name = 'mangrove-interior';
  object.add(shell, interior);

  // the part's edge, open only where the concourse arrives
  const colliders: THREE.BufferGeometry[] = [...boundary(A, [GAP])];
  // a floor under the water, so that nothing can fall for ever; anyone who lands on it is put back on the deck
  colliders.push(boxCollider((A.minX + A.maxX) / 2, -2.1, (A.minZ + A.maxZ) / 2, A.maxX - A.minX + 2, 1, A.maxZ - A.minZ + 2));

  const far = makeBatches(h.mats, 'mangrove');
  // of the small things only the rails cast shadows
  const near = makeBatches(h.mats, 'mangrove-detail', { cast: false });
  buildWalk({ far, near }, colliders);
  const forest = buildForest(h);
  const life = buildLife(h, near);
  const placed = placeExhibits('mangrove', ANCHORS, h, near, colliders);

  addBatches(far, shell);
  shell.add(forest.far);
  addBatches(near, interior);
  for (const o of shell.children) if (o.name === 'mangrove-stone' || o.name === 'mangrove-paint') o.castShadow = false;
  for (const o of interior.children) if (o.name === 'mangrove-detail-timber') o.castShadow = true;
  interior.add(forest.near, life.object, placed.object);

  let host: Host | null = null;
  let deep = false;

  return {
    id: 'mangrove',
    name: NAME,
    object,
    shell,
    interior,
    colliders,
    inside: [A],
    // the trees stand well above the hedges: they are drawn from most of the way along the concourse
    shellWithin: 60,
    // rails, animals and exhibits only from the west end of the concourse
    showWithin: 26,
    // a few steps in, the campus is far behind the quay and the trees
    campus: () => (deep ? 'far' : 'full'),
    entrance: ENTRANCE,
    rigs: placed.rigs,
    shots: placed.shots,
    npcs: [
      {
        id: RANGER.id,
        name: RANGER.name,
        role: RANGER.role,
        position: new THREE.Vector3(RANGER.x, 0, RANGER.z),
        yaw: RANGER.yaw,
        look: { skin: 3, hair: 2, hairColour: 0, headwear: 1, glasses: 0, outfit: 0, topColour: 4, bottomColour: 2, adult: true, extras: ['lanyard'] },
      },
    ],
    atmosphere: () => AIR,
    attach(next: Host) {
      host = next;
    },
    update(dt: number, t: number, view: ViewInfo) {
      const p = host ? host.player.position : view.player;
      if (deep ? p.x > -62 : p.x < -66) deep = !deep;
      // off the deck and in the water: back to the way in
      if (host && p.y < -0.8 && p.x > A.minX - 1 && p.x < A.maxX + 1 && p.z > A.minZ - 1 && p.z < A.maxZ + 1) {
        host.player.teleport(ENTRANCE.x, ENTRANCE.z, -Math.PI / 2, 0);
        host.note('Back on the boardwalk', 'The mud is soft and the tide comes in fast. Keep to the deck.');
      }
      if (interior.visible) {
        life.update(dt, t, p);
        placed.update(dt, t, view);
      }
    },
    setQuality(q) {
      forest.setQuality(q);
      life.setQuality(q);
      placed.setQuality(q);
    },
    dispose() {
      placed.dispose();
    },
  };
}
