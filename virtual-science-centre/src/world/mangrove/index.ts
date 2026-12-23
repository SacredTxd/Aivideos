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
import { buildForest, tideAt } from './forest';
import { NIGHT } from '../night';
import { ANCHORS, AREA, CHALLENGE, ENTRANCE, FLOODS, GAP, NAME, RANGER, TIDE } from './layout';
import { buildLife } from './life';
import { buildWalk } from './walk';

/** the air among the trees: a little hazier and greener than the open campus */
const AIR: Partial<Atmosphere> = {
  fog: new THREE.Color().setRGB(0.75, 0.85, 0.86).getHex(),
  fogDensity: 0.0068,
  fill: 0.62,
  fillGround: 0x6f7f58,
};

/** the spotting game after dark: the three floodlights of the hide, and a camera that takes in more light */
const spotting = (night: number): Partial<Atmosphere> => ({
  fogDensity: AIR.fogDensity,
  exposure: 1 + 1.1 * night,
  lamps: FLOODS.map(([x, y, z]) => ({ position: [x, y, z], colour: 0xfff0d2, intensity: 44 * night, distance: 20 })),
});

/**
 * The moving parts of an exhibit change their shape, so nothing works out how large they are and they would be drawn
 * even behind the student's back. All of them stay on their bench: within 3.2 m of a point just above its middle.
 * From across the mangrove they are only a few pixels: the function returned draws them only on the benches nearby.
 */
function bound(exhibits: THREE.Object3D): (at: THREE.Vector3) => void {
  exhibits.updateMatrixWorld(true);
  const list = exhibits.children.map((bench) => {
    const parts: THREE.Object3D[] = [];
    bench.traverse((o) => {
      const m = o as THREE.Mesh & { boundingSphere?: THREE.Sphere | null };
      if (!m.isMesh || m.frustumCulled) return;
      const ball = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 3.2).applyMatrix4(bench.matrixWorld).applyMatrix4(m.matrixWorld.clone().invert());
      if (m.boundingSphere !== undefined) m.boundingSphere = ball;
      else m.geometry.boundingSphere = ball;
      m.frustumCulled = true;
      parts.push(m);
    });
    return { parts, x: bench.matrixWorld.elements[12], z: bench.matrixWorld.elements[14], on: true };
  });
  return (at) => {
    for (const b of list) {
      const on = Math.hypot(b.x - at.x, b.z - at.z) < (b.on ? 28 : 25);
      if (on === b.on) continue;
      b.on = on;
      // by layers, since an exhibit may show and hide its parts itself
      for (const o of b.parts) o.layers.mask = on ? 1 : 0;
    }
  };
}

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
  const posts: THREE.Vector3[] = [];
  buildWalk({ far, near }, colliders, posts);
  const forest = buildForest(h);
  const life = buildLife(h, near, forest);
  const placed = placeExhibits('mangrove', ANCHORS, h, near, colliders);

  const nearby = bound(placed.object);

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
    // the trees, the quay and the works stand between this part and the insides of the others
    othersWithin: 10,
    posts,
    minigames: [{ id: CHALLENGE.id, position: new THREE.Vector3(CHALLENGE.x, 0, CHALLENGE.z) }],
    // a few steps in, the campus is far behind the quay and the trees
    campus: () => (deep ? 'far' : 'full'),
    entrance: ENTRANCE,
    // the spotting game works the animals themselves
    rigs: { ...placed.rigs, 'mangrove-life': life },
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
    atmosphere: () => (life.staged() && NIGHT.value > 0.02 ? spotting(NIGHT.value) : AIR),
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
        // the tide: the water rises and falls, and the animals go by it. In the spotting game it stays low.
        const level = tideAt(life.staged() ? TIDE.period * 0.12 : h.ctx.reducedMotion ? 0 : t);
        forest.setTide(level);
        life.update(dt, t, p, level);
        placed.update(dt, t, view);
        nearby(p);
      }
    },
    setQuality(q) {
      forest.setQuality(q);
      life.setQuality(q);
      placed.setQuality(q);
    },
    dispose() {
      placed.dispose();
      life.dispose();
    },
  };
}
