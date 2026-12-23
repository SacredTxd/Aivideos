// The stargazers' camp: a grassy hollow with tents, a campfire with benches round it, the choir's stage, and a low
// star hill away from the lamps. By day the fire is cold ash and stacked wood; it is lit at dusk, and the stations
// open at 7 pm.
import * as THREE from 'three';
import { fbm, fieldTex } from '../../core/textures';
import type { Host, Quality, ViewInfo, Zone } from '../../core/types';
import { minigames as RULES } from '../../game/halls/camp';
import type { StargazingRig } from '../exhibits/camp/camp-stargazing';
import { NIGHT } from '../night';
import { addBatches, boundary, makeBatches, placeExhibits, type HallCtx } from '../hall';
import { buildChimes, CHIMES_RIG } from './chimes';
import { buildNightLights, CampLamps, NightSounds } from './dark';
import { buildFlames, FIRE_LEVEL, fireAt } from './fire';
import { buildSigns, makeSigns, type HillBatches } from './glow';
import { buildLand } from './land';
import { ANCHORS, AREA, ASTRONOMER, ENTRANCE, FIRE, GAP, LEADER, NAME, POSTS, SINGER, STAGE } from './layout';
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
  colliders.push(...boundary(AREA, [GAP]));

  const chimes = buildChimes(outer, near, colliders);
  // the exhibits on the star hill print on plates of their own, which glow at night
  const kit: HillBatches = { ...near, signs: makeSigns() };
  const placed = placeExhibits('camp', ANCHORS, h, kit, colliders);
  const signs = buildSigns(kit.signs);
  if (signs) interior.add(signs);
  addBatches(outer, shell);
  addBatches(near, interior);
  interior.add(placed.object, chimes.object, ...trees.low, site.red, site.rock);

  const N = 128;
  const noise = fieldTex(fbm(N, 31, { oct: 4, fx: 5, fy: 5 }), N, (v) => {
    const k = Math.max(0, Math.min(1, (v - 0.2) / 0.6)) * 255;
    return [k, k, k];
  }, { data: true });
  const flames = buildFlames(noise, -FIRE.bed, ctx.reducedMotion);
  flames.mesh.position.set(FIRE.x, 0, FIRE.z);
  const lights = buildNightLights(site.pools, ctx.reducedMotion);
  interior.add(lights.mesh);
  shell.add(flames.mesh);

  const lamps = new CampLamps(site.lamps);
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
    rigs: { ...placed.rigs, [CHIMES_RIG]: chimes.rig },
    shots: placed.shots,
    npcs: [
      {
        id: LEADER.id,
        name: LEADER.name,
        role: LEADER.role,
        position: new THREE.Vector3(LEADER.x, 0, LEADER.z),
        yaw: LEADER.yaw,
        look: { skin: 3, hair: 0, hairColour: 0, headwear: 1, glasses: 0, outfit: 1, topColour: 4, bottomColour: 2, adult: true, extras: ['lanyard'] },
      },
      {
        id: ASTRONOMER.id,
        name: ASTRONOMER.name,
        role: ASTRONOMER.role,
        position: new THREE.Vector3(ASTRONOMER.x, 0, ASTRONOMER.z),
        yaw: ASTRONOMER.yaw,
        look: { skin: 1, hair: 5, hairColour: 0, headwear: 0, glasses: 1, outfit: 3, topColour: 2, bottomColour: 1, adult: true, extras: ['lanyard'] },
      },
      {
        id: SINGER.id,
        name: SINGER.name,
        role: SINGER.role,
        position: new THREE.Vector3(SINGER.x, STAGE.y, SINGER.z),
        yaw: SINGER.yaw,
        look: { skin: 2, hair: 0, hairColour: 0, headwear: 2, glasses: 0, outfit: 0, topColour: 5, bottomColour: 0 },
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
      if (clock) FIRE_LEVEL.value = clock.minutes < 6 * 60 ? 1 : fireAt(clock.minutes);
      const here = inside(view.player);
      if (host) overhead(host.camera.position);
      if (host && clock?.night && here) host.did('camp-night');
      flames.update(dt);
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
      chimes.dispose();
      trees.dispose();
      flames.dispose();
      lights.dispose();
      site.dispose();
      noise.dispose();
      FIRE_LEVEL.value = 0;
    },
  };
}
