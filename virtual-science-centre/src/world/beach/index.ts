// The beach: sand between the oceanarium and a granite headland, open to the sunset. By day the sea breeze blows; at dusk the
// campfire is lit, and after dark a weaker land breeze carries its smoke out over the water. The sand and the water of
// the bay are drawn with the campus (see ground.ts), since the lawn and the open sea run on into them.
import * as THREE from 'three';
import { smooth } from '../../core/math';
import { fbm, fieldTex } from '../../core/textures';
import type { Host, Quality, ViewInfo, Zone } from '../../core/types';
import { minigames as RULES } from '../../game/halls/beach';
import { Batch } from '../campus/base/kit';
import type { BreezeRig } from '../exhibits/beach/beach-breeze';
import { addBatches, makeBatches, placeExhibits, type HallCtx } from '../hall';
import { daylight, makeDaylight } from '../daylight';
import { buildNightLights, NearLamps } from '../lamplight';
import { NIGHT } from '../night';
import { BREEZE, setBreeze } from './breeze';
import { buildChimes, CHIMES_RIG } from './chimes';
import { buildCloth } from './cloth';
import { buildFlames, FIRE_LEVEL, fireAt } from './fire';
import { buildFireside } from './fireside';
import { DUSK, GLOW, SHEETS, WADER } from './ground';
import { ANCHORS, AREA, CHOIR, ENTRANCE, FIRE, GLASS_POST, inSight, KEEPER, NAME, SEA, SINGER, STAGE, TELLER, WALK } from './layout';
import { buildBuoys, buildCrabs, buildSmoke, depthAt } from './life';
import { buildPlants } from './plants';
import { buildRocks } from './rocks';
import { BeachSounds } from './sounds';
import { buildTales } from './tales';
import { groundY } from './terrain';
import { buildThings } from './things';
import { buildTrack } from './walk';

/** how far above the water the camera stays while the student wades */
const DRY = 0.3;
/** from this many metres away (with a few metres' slack) the plants and the boulders are drawn plainer */
const FAR = { from: 40, back: 36 };

export function buildBeach(h: HallCtx): Zone {
  const { ctx } = h;
  const object = new THREE.Group();
  object.name = 'beach';
  const shell = new THREE.Group();
  shell.name = 'beach-shell';
  const interior = new THREE.Group();
  interior.name = 'beach-interior';
  object.add(shell, interior);
  const colliders: THREE.BufferGeometry[] = [];
  const games: string[] = RULES.map((g) => g.id);

  // what is seen from outside the beach, and what is too small to be
  const outer = makeBatches(h.mats, 'beach');
  const near = makeBatches(h.mats, 'beach-near', { cast: false });
  const linen = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const cloth = new Batch('beach-linen', linen);
  const things = buildThings(outer, near, cloth, colliders);
  const fireside = buildFireside(outer, near, colliders, games);
  const tales = buildTales(outer, near, cloth, colliders);
  // (the track takes on the evening's glow like the sand it runs into, so it has a material of its own)
  const trodden = h.mats.stone.clone();
  const track = new Batch('beach-track', trodden, { uvScale: 2, cast: false });
  buildTrack(track);
  const chimes = buildChimes(outer, near, colliders);
  const buoys = buildBuoys(ctx, near);
  const crabs = buildCrabs(ctx, near);
  const flags = buildCloth(ctx, near, colliders, things.flags, things.parasols);
  const placed = placeExhibits('beach', ANCHORS, h, near, colliders);
  addBatches(outer, shell);
  addBatches(near, interior);
  const canvas = cloth.build();
  if (canvas) shell.add(canvas);
  shell.add(track.build()!);
  const rocks = buildRocks(h, colliders);
  const plants = buildPlants(h, colliders);
  shell.add(rocks.mesh, plants.tall, flags.object, buoys.mesh);
  interior.add(plants.low, crabs.mesh, placed.object, chimes.object);

  const N = 128;
  const noise = fieldTex(fbm(N, 31, { oct: 4, fx: 5, fy: 5 }), N, (v) => {
    const k = Math.max(0, Math.min(1, (v - 0.2) / 0.6)) * 255;
    return [k, k, k];
  }, { data: true });
  const flames = buildFlames(noise, FIRE.bed, ctx.reducedMotion);
  flames.mesh.position.set(FIRE.x, groundY(FIRE.x, FIRE.z), FIRE.z);
  flames.mesh.rotation.y = FIRE.yaw;
  const smoke = buildSmoke(ctx, noise);
  shell.add(flames.mesh, smoke.mesh);
  const lights = buildNightLights('beach', [...things.pools, ...fireside.pools, ...tales.pools], [], ctx.reducedMotion);
  interior.add(lights.mesh);

  const lamps = new NearLamps([...things.lamps, ...fireside.lamps, ...tales.lamps], { at: [FIRE.x, 1.6, FIRE.z], level: FIRE_LEVEL });
  const sounds = new BeachSounds();
  let host: Host | null = null;
  let time = 0;
  const light = makeDaylight();
  let first = true;
  const was = new THREE.Vector3();
  let wading = false;
  let far = false;
  const inside = (p: THREE.Vector3): boolean => p.x > AREA.minX && p.x < AREA.maxX && p.z > AREA.minZ && p.z < AREA.maxZ;

  // while the student wades, the camera stays over the water
  let before: Host['player']['cameraLimit'] = null;
  const overWater: NonNullable<Host['player']['cameraLimit']> = (head, dir, free) => {
    const open = before ? before(head, dir, free) : free;
    if (dir.y >= 0 || head.x > AREA.maxX || head.z < AREA.minZ || head.z > AREA.maxZ) return open;
    // (only where the line of sight comes down on water rather than on sand)
    const down = (head.y - (SEA + DRY)) / -dir.y;
    return depthAt(head.x + dir.x * down, head.z + dir.z * down) > 0 || depthAt(head.x, head.z) > 0 ? Math.min(open, Math.max(0.6, down)) : open;
  };

  return {
    id: 'beach',
    name: NAME,
    object,
    shell,
    shellWithin: 95,
    interior,
    showWithin: 22,
    colliders,
    inside: [AREA],
    othersWithin: 12,
    // the oceanarium and the launch pad's banks stand before the campus's trees, but for a glimpse along the boardwalk
    campus: (view) => (view.camera.position.x < -44 && view.camera.position.y < 6 ? 'bare' : 'far'),
    entrance: ENTRANCE,
    // from the beach walk
    alsoFrom: [{ x: -41.5, z: 113 }],
    rigs: { ...placed.rigs, [CHIMES_RIG]: chimes.rig },
    shots: placed.shots,
    npcs: [
      {
        id: KEEPER.id,
        name: KEEPER.name,
        role: KEEPER.role,
        position: new THREE.Vector3(KEEPER.x, groundY(KEEPER.x, KEEPER.z), KEEPER.z),
        yaw: KEEPER.yaw,
        look: { skin: 3, hair: 0, hairColour: 0, headwear: 1, glasses: 0, outfit: 1, topColour: 4, bottomColour: 2, adult: true, extras: ['lanyard'] },
      },
      {
        id: SINGER.id,
        name: SINGER.name,
        role: SINGER.role,
        position: new THREE.Vector3(SINGER.x, STAGE.y, SINGER.z),
        yaw: SINGER.yaw,
        look: { skin: 2, hair: 0, hairColour: 0, headwear: 2, glasses: 0, outfit: 0, topColour: 5, bottomColour: 0 },
      },
      {
        id: TELLER.id,
        name: TELLER.name,
        role: TELLER.role,
        position: new THREE.Vector3(TELLER.x, groundY(TELLER.x, TELLER.z), TELLER.z),
        yaw: TELLER.yaw,
        look: { skin: 1, hair: 4, hairColour: 0, headwear: 0, glasses: 0, outfit: 3, topColour: 3, bottomColour: 1, adult: true },
      },
    ],
    interactables: tales.interactables(() => host),
    minigames: [CHOIR, GLASS_POST].filter((p) => games.includes(p.id)).map((p) => ({ id: p.id, position: new THREE.Vector3(p.x, 0, p.z) })),
    atmosphere(view) {
      const list = lamps.near(view.player, time, ctx.reducedMotion);
      return list.length ? { lamps: list } : null;
    },
    attach(game) {
      host = game;
      before = game.player.cameraLimit ?? null;
      game.player.cameraLimit = overWater;
      // the breeze tank stands at the hour of the day while nobody works it
      (placed.rigs['beach-breeze'] as BreezeRig).clock = () => game.clock().minutes;
    },
    update(dt: number, t: number, view: ViewInfo) {
      time = t;
      const clock = host?.clock();
      if (clock) {
        FIRE_LEVEL.value = clock.minutes < 6 * 60 ? 1 : fireAt(clock.minutes);
        setBreeze(clock.minutes, first ? 0 : dt);
        DUSK.value = daylight(clock.minutes, light).dusk;
        trodden.color.setRGB(...(GLOW.map((v) => 1 + (v - 1) * DUSK.value) as [number, number, number]));
        first = false;
      }
      const p = view.player;
      const here = inside(p);
      if (host) {
        const near = p.x < WALK.minX + 26 && p.z > 78 && p.z < 160;
        sounds.update(dt, ctx.reducedMotion ? t * 0.12 : t, host, p, near);
        if (clock && here) host.did(clock.night ? 'beach-night' : 'beach-day');
        // wading is slower the deeper it gets, and stirs up the water
        const deep = here ? depthAt(p.x, p.z) : 0;
        const moved = Math.hypot(p.x - was.x, p.z - was.z) / Math.max(dt, 1e-3);
        WADER.value.set(p.x, p.z, deep > 0.02 ? Math.min(1, 0.35 + moved * 0.4) : 0);
        was.copy(p);
        const slow = 1 - 0.55 * smooth(0.15, 0.95, deep);
        if (deep > 0.02 || wading) host.player.speedScale = slow;
        wading = deep > 0.02;
      }
      flames.update(dt);
      smoke.update();
      const sight = inSight(view.camera.position);
      if (sight === 'none') shell.visible = false;
      for (const sheet of SHEETS) sheet.visible = sight !== 'none';
      if (!shell.visible) return;
      rocks.mesh.visible = buoys.mesh.visible = sight === 'all';
      const away = Math.hypot(Math.max(AREA.minX - p.x, 0, p.x - AREA.maxX), Math.max(AREA.minZ - p.z, 0, p.z - AREA.maxZ));
      if (far ? away < FAR.back : away > FAR.from) {
        far = !far;
        plants.setFar(far);
        rocks.setFar(far);
      }
      flags.setDay(1 - NIGHT.value);
      flags.update(dt, t);
      buoys.update(t);
      if (!interior.visible) return;
      lights.update(dt);
      crabs.update(dt, t, p);
      placed.update(dt, t, view);
    },
    setQuality(q: Quality) {
      placed.setQuality(q);
      plants.setQuality(q);
      rocks.setQuality(q);
    },
    dispose() {
      if (host?.player.cameraLimit === overWater) host.player.cameraLimit = before;
      sounds.stop();
      placed.dispose();
      chimes.dispose();
      plants.dispose();
      rocks.dispose();
      buoys.dispose();
      crabs.dispose();
      flags.dispose();
      flames.dispose();
      smoke.dispose();
      lights.dispose();
      linen.dispose();
      trodden.dispose();
      noise.dispose();
      FIRE_LEVEL.value = 0;
      BREEZE.value = 0;
    },
  };
}
