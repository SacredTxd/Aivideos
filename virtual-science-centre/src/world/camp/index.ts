// The stargazers' camp: a grassy hollow with tents, a ring of loungers round a red lantern for looking up at the
// stars, and a low star hill away from the lamps. The stations open at 7 pm. (The campfire and the choir that were
// here have moved to the beach: src/world/beach.)
import * as THREE from 'three';
import type { Host, Quality, ViewInfo, Zone } from '../../core/types';
import { minigames as RULES } from '../../game/halls/camp';
import type { StargazingRig } from '../exhibits/camp/camp-stargazing';
import { NIGHT } from '../night';
import { addBatches, makeBatches, placeExhibits, type HallCtx } from '../hall';
import { buildNightLights, NearLamps } from '../lamplight';
import { fireflies, NightSounds } from './dark';
import { buildSigns, makeSigns, type HillBatches } from './glow';
import { buildLand } from './land';
import { ANCHORS, AREA, ASTRONOMER, ENTRANCE, NAME, POSTS } from './layout';
import { skyOverhead } from './overhead';
import { buildSite } from './site';
import { buildTrees } from './trees';

export function buildCamp(h: HallCtx): Zone {
  const { ctx } = h;
  const object = new THREE.Group();
  object.name = 'camp';
  const shell = new THREE.Group();
  shell.name = 'camp-shell';
  const interior = new THREE.Group();
  interior.name = 'camp-interior';
  object.add(shell, interior);
  const colliders: THREE.BufferGeometry[] = [];
  const games: string[] = RULES.map((g) => g.id);

  // what is seen from outside the camp, and what is too small to be
  const outer = makeBatches(h.mats, 'camp');
  const near = makeBatches(h.mats, 'camp-near', { cast: false });
  shell.add(buildLand(h, outer, colliders));
  const site = buildSite(outer, near, colliders, games);
  const trees = buildTrees(h, colliders);
  shell.add(site.tents, trees.object);

  // the exhibits on the star hill print on plates of their own, which glow at night
  const kit: HillBatches = { ...near, signs: makeSigns() };
  const placed = placeExhibits('camp', ANCHORS, h, kit, colliders);
  const signs = buildSigns(kit.signs);
  if (signs) interior.add(signs);
  addBatches(outer, shell);
  addBatches(near, interior);
  interior.add(placed.object, ...trees.low, site.red, site.rock);

  const lights = buildNightLights('camp', site.pools, fireflies(), ctx.reducedMotion);
  interior.add(lights.mesh);

  const lamps = new NearLamps(site.lamps);
  const sounds = new NightSounds();
  const overhead = skyOverhead(object, AREA);
  let host: Host | null = null;
  let time = 0;
  const inside = (p: THREE.Vector3): boolean => p.x > AREA.minX && p.x < AREA.maxX && p.z > AREA.minZ && p.z < AREA.maxZ;

  return {
    id: 'camp',
    name: NAME,
    object,
    shell,
    shellWithin: 70,
    interior,
    showWithin: 14,
    colliders,
    inside: [AREA],
    othersWithin: 8,
    campus: 'far',
    entrance: ENTRANCE,
    // from the beach walk
    alsoFrom: [{ x: 45.5, z: 113 }],
    rigs: placed.rigs,
    shots: placed.shots,
    npcs: [
      {
        id: ASTRONOMER.id,
        name: ASTRONOMER.name,
        role: ASTRONOMER.role,
        position: new THREE.Vector3(ASTRONOMER.x, 0, ASTRONOMER.z),
        yaw: ASTRONOMER.yaw,
        look: { skin: 1, hair: 5, hairColour: 0, headwear: 0, glasses: 1, outfit: 3, topColour: 2, bottomColour: 1, adult: true, extras: ['lanyard'] },
      },
    ],
    minigames: Object.values(POSTS)
      .filter((p) => games.includes(p.id))
      .map((p) => ({ id: p.id, position: new THREE.Vector3(p.x, 0, p.z) })),
    atmosphere(view) {
      const list = lamps.near(view.player, time, ctx.reducedMotion);
      return list.length ? { lamps: list } : null;
    },
    attach(game) {
      host = game;
      // the telescope points at the sky of the hour
      (placed.rigs['camp-stargazing'] as StargazingRig).clock = () => game.clock().minutes;
    },
    update(dt: number, t: number, view: ViewInfo) {
      time = t;
      const clock = host?.clock();
      const here = inside(view.player);
      if (host) overhead(host.camera.position);
      if (host && clock?.night && here) host.did('camp-night');
      if (host) sounds.update(dt, host, view.player, here);
      if (!interior.visible) return;
      lights.update(dt);
      site.rock.visible = NIGHT.value > 0.02;
      placed.update(dt, t, view);
    },
    setQuality(q: Quality) {
      placed.setQuality(q);
      trees.setQuality(q);
    },
    dispose() {
      sounds.stop();
      placed.dispose();
      trees.dispose();
      lights.dispose();
      site.dispose();
    },
  };
}
