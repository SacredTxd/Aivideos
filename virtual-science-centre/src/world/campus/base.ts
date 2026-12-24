// Campus base in the stylised realism look: sky and light, the lawn and what lies beyond it, the square
// and paths, the arch over the way north, trees, flowers, grass, street furniture and a
// little wildlife. Pieces that share a material are merged, so the whole base is about twenty draw calls.
import * as THREE from 'three';
import { rng } from '../../core/math';
import type { Ctx, Quality, WorldPart } from '../../core/types';
import { buildBeachPath, drawBeachName } from '../beach/path';
import { buildArch } from './base/arch';
import { BOARD_PICTURE, buildBoard, drawBoard } from './base/board';
import { buildTotem } from './base/totem';
import { buildFurniture } from './base/furniture';
import { buildGround, makeHeight } from './base/ground';
import { Batch, instanced, makeNoise, type Kit } from './base/kit';
import { buildLife } from './base/life';
import { NORTH_PARTS, buildNorth } from './base/north';
import type { Materials } from './base/materials';
import { buildPlants, frondGeometry, tuftGeometry } from './base/plants';
import { FONT, SignAtlas, drawBand, drawFinger, drawMap, type Patch } from './base/signs';
import { buildSky, type Sky } from './base/sky';
import { Plates } from '../hall';
import { Lid, type LidPiece } from '../lid';
import { glowAtNight } from '../night';
import { tiled } from '../tiles';
import { buildMedicineHall, buildMedicineRoof, roofShade } from '../tcm/building';
import { HALL as TCM } from '../tcm/layout';

export interface CampusBase extends WorldPart {
  sky: Sky;
  /** 'far' drops the grass, flowers and butterflies: what the campus looks like from inside a hall's grounds; 'bare' the trees' leaves and fronds as well */
  setLod(lod: 'full' | 'far' | 'bare'): void;
  /** the share of the lawn's tufts that is drawn, 0 to 1: they go one by one, from all over the lawn */
  setGrass(share: number): void;
  /** the roof of the Chinese medicine hall, which the hall takes off while the student is under it */
  tcmRoof: Lid;
  /** where each lamp-post's light hangs */
  posts: THREE.Vector3[];
}

/** Builds the base into its own group and sets the scene's sky, fog and lights. */
export function buildBase(ctx: Ctx, scene: THREE.Scene, mats: Materials): CampusBase {
  const object = new THREE.Group();
  object.name = 'base';
  const noise = makeNoise(77);
  const rnd = rng(20261222);

  /* ---- signs: one texture for all of them ---- */
  const atlas = new SignAtlas();
  const mapNorth = atlas.patch(0, 870, 512, 720, drawMap(false));
  const mapSouth = atlas.patch(516, 870, 512, 720, drawMap(true));
  const labels: Record<string, Patch> = {};
  const names: [string, string][] = [
    ['plane', 'Aviation hangar'],
    ['ocean', 'Deep sea dock'],
    ['rocket', 'Launch pad'],
    ['garden', 'Herb garden'],
    ['playground', 'Playground'],
    ['main', 'Main building'],
  ];
  names.forEach(([key, text], i) => (labels[key] = atlas.patch(1040 + (i % 2) * 500, 870 + Math.floor(i / 2) * 100, 496, 93, drawFinger(text))));
  // the way north: finger labels and the name band of each gateway, in the free band above the maps
  const more: [string, string][] = [['campus', 'Campus'], ['concourse', 'North concourse'], ...NORTH_PARTS.map((g): [string, string] => [g.id, g.short]), ['tcm', 'Chinese medicine'], ['dome', 'Dome theatre'], ['beach', 'Beach']];
  more.forEach(([key, text], i) => (labels[key] = atlas.patch(10 + (i % 4) * 508, 500 + Math.floor(i / 4) * 100, 496, 93, drawFinger(text))));
  // the places south of the promenade, in the band along the top
  const south: [string, string][] = [['gate', 'Arrival plaza'], ['aqua', 'Oceanarium'], ['hotel', 'Hotel'], ['camp', 'Night camp']];
  south.forEach(([key, text], i) => (labels[key] = atlas.patch(10 + i * 508, 10, 496, 93, drawFinger(text))));
  // (six bands fit above the finger labels, any more go under the maps)
  const bands: Record<string, Patch> = {};
  NORTH_PARTS.forEach((g, i) => (bands[g.id] = atlas.patch(10 + (i % 2) * 1012, i < 6 ? 172 + Math.floor(i / 2) * 104 : 1610 + Math.floor((i - 6) / 2) * 104, 1000, 84, drawBand(g.id, g.name))));
  // the beach's name, for the gate at the head of its boardwalk
  const beachName = atlas.patch(1022, 1700, 1000, 153, drawBeachName(FONT));
  // the leaderboard screen's picture, in the free space under the finger labels
  const board = atlas.patch(1040, 1180, Math.round((400 * BOARD_PICTURE.w) / BOARD_PICTURE.h), 400, drawBoard);
  const signs = atlas.picture();
  const signMat = new THREE.MeshStandardMaterial({ map: signs.texture, alphaTest: 0.5, roughness: 0.55, metalness: 0, vertexColors: true });

  const k: Kit = {
    ctx,
    rnd,
    noise,
    heightAt: makeHeight(noise),
    colliders: [],
    stone: new Batch('stone', mats.stone, { uvScale: 2 }),
    timber: new Batch('timber', mats.timber, { uvScale: 1.2 }),
    steel: new Batch('steel', mats.steel, { uvScale: 2 }),
    paint: new Batch('paint', mats.paint, { uvScale: 2.6 }),
    glass: new Batch('glass', mats.glass, { cast: false }),
    signs: new Batch('signs', signMat, { cast: false }),
    leaf: new Batch('leaves', mats.leafSolid, { uvScale: 1.3 }),
    leafLow: new Batch('leaves-low', mats.leafSolid, { uvScale: 1.3, cast: false }),
    bark: new Batch('bark', mats.bark),
    slabs: new Batch('slabs', mats.slabs, { cast: false, uvScale: 2.4 }),
    pavers: new Batch('pavers', mats.pavers, { cast: false, uvScale: 1.92 }),
    water: new Batch('water', mats.water, { cast: false, receive: false, uvScale: 3 }),
    lamp: new Batch('lamps', mats.lamp, { cast: false }),
    posts: [],
    cards: [],
    fronds: [],
    grass: [],
    flowers: [],
  };

  // the sky, the sun and the lamps are not part of the campus: they stay when the campus is hidden
  const skyGroup = new THREE.Group();
  skyGroup.name = 'sky';
  scene.add(skyGroup);
  const sky = buildSky(ctx, scene, skyGroup, mats);
  buildGround(k, mats, object);
  buildTotem(k, { mapNorth, mapSouth });
  buildPlants(k);
  buildFurniture(k, labels);
  buildNorth(k, labels, bands);
  buildBeachPath(k, beachName);
  buildBoard(k, board);
  const name = new Plates('arch-letters', 2048);
  buildArch(k, name);
  const letters = name.build();
  if (letters) {
    const m = letters.material as THREE.MeshStandardMaterial;
    m.emissive.set(0xfff2d0);
    m.emissiveMap = m.map;
    glowAtNight(m, 0, 1.5);
    object.add(letters);
  }
  // the Chinese medicine hall stands on the campus's own lawn, so its building is drawn with the campus
  buildMedicineHall(k);
  // its roof goes in last of all, so that it can be left out of the drawing on its own
  const roofed = [k.stone, k.timber, k.paint, k.glass].map((batch) => ({ batch, from: batch.vertices }));
  buildMedicineRoof(k);

  // the batches with the most triangles are drawn tile by tile, so that what is behind the camera costs nothing
  const wide = new Set([k.stone, k.timber, k.steel, k.paint, k.leaf, k.leafLow!, k.bark]);
  const roof: LidPiece[] = [];
  /** the crowns and hedges, in full and with fewer faces: one of the two is drawn */
  const leaves: Partial<Record<string, THREE.Object3D>> = {};
  for (const b of [k.slabs, k.pavers, k.stone, k.timber, k.steel, k.paint, k.glass, k.signs, k.leaf, k.leafLow!, k.bark, k.water, k.lamp]) {
    const mesh = b.build();
    if (!mesh) continue;
    if (b === k.signs) signs.on(mesh);
    const part = roofed.find((r) => r.batch === b);
    if (!wide.has(b)) {
      object.add(mesh);
      if (part) roof.push({ mesh, from: part.from });
      continue;
    }
    const { mesh: tiles, tail } = tiled(mesh, 20, part?.from);
    // (a material of its own: one that is drawn both ways has its shader looked up again at every draw)
    tiles.material = (mesh.material as THREE.Material).clone();
    object.add(tiles);
    if (b === k.leaf || b === k.leafLow) leaves[b.name] = tiles;
    tiles.visible = b !== k.leafLow;
    if (part) roof.push({ mesh, from: part.from, show: (on) => tail.forEach((id) => tiles.setVisibleAt(id, on)) });
  }
  const over = new THREE.Box3(new THREE.Vector3(TCM.roofs[1].back, 2, TCM.minZ - 1), new THREE.Vector3(TCM.roofs[0].front, 6, TCM.maxZ + 1));
  const tcmRoof = new Lid('tcm-roof', roof, over, roofShade(), ctx.reducedMotion);
  object.add(tcmRoof.object);

  /* ---- instanced plants ---- */
  const card = new THREE.PlaneGeometry(1, 1);
  const cards = instanced('leaf-cards', card, mats.cards, k.cards, rnd, { normals: true });
  const fronds = instanced('fronds', frondGeometry(), mats.fronds, k.fronds, rnd, { cast: true });
  fronds.customDepthMaterial = mats.frondDepth;
  const grass = instanced('grass', tuftGeometry(), mats.grass, k.grass, rnd);
  const flowers = instanced('flowers', new THREE.PlaneGeometry(1, 1), mats.flowers, k.flowers, rnd);
  object.add(cards, fronds, grass, flowers);

  /* ---- wildlife: butterflies hover where the flowers are ---- */
  const spots: [number, number, number][] = [
    [10.4, 0.9, -9.6],
    [-10.4, 0.9, -3.9],
    [10.4, 0.9, -3.9],
    [-16, 0.5, 4.2],
    [16.5, 0.5, 4.2],
    [-7.5, 0.5, 4.2],
    [8, 0.5, 4.3],
    [-10.4, 1.0, -16.4],
    [-26, 0.5, 4.2],
    [26, 0.5, 4.2],
  ];
  const life = buildLife(ctx, rnd, object, spots);

  let ripple = 0;
  let tufts = grass.count;
  let share = 1;
  return {
    object,
    sky,
    tcmRoof,
    posts: k.posts,
    setLod(lod) {
      grass.visible = flowers.visible = lod === 'full';
      life.mesh.visible = lod === 'full';
      cards.visible = fronds.visible = lod !== 'bare';
    },
    setGrass(to) {
      share = to;
      grass.count = Math.floor(tufts * share);
    },
    colliders: k.colliders,
    update(dt: number) {
      life.update(dt);
      if (!ctx.reducedMotion) {
        ripple += dt;
        mats.waterNormal.offset.set(ripple * 0.012, ripple * 0.02);
      }
    },
    setQuality(q: Quality) {
      sky.setQuality(q);
      tcmRoof.setShadows(q.shadows);
      // at low the plants give up the most: triangles run out there before anything else does
      const low = q.name === 'low';
      const less = low ? 0.7 : 1;
      leaves.leaves!.visible = !low;
      leaves['leaves-low']!.visible = low;
      tufts = Math.floor(grass.userData.full * q.density * less);
      grass.count = Math.floor(tufts * share);
      flowers.count = Math.floor(flowers.userData.full * (0.4 + 0.6 * q.density) * less);
      cards.count = Math.floor(cards.userData.full * (0.55 + 0.45 * q.density) * less);
      fronds.count = Math.floor(fronds.userData.full * (0.7 + 0.3 * q.density) * less);
      life.setDensity(q.density);
    },
    dispose() {
      // the scene's own dispose pass frees geometry, materials and their maps; these are the leftovers
      mats.frondDepth.dispose();
      mats.cloudNoise.dispose();
    },
  };
}
