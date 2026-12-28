// The tanks and what lives in them: the reef, the seahorses, the ocean tank round the tunnel, the open sea outside
// the whale hall, and the jellyfish. Each is a `Tank`: a group to show or hide, a step that is only run while it is
// shown, and a way to find the animal under a finger.
import * as THREE from 'three';
import { NIGHT } from '../night';
import { clamp, damp, lerp, rng, smooth, TAU } from '../../core/math';
import type { Quality } from '../../core/types';
import { Batch } from '../campus/base/kit';
import { coarse } from '../coarse';
import { blacktip, blueWhale, hammerhead, humpback, manta, turtle, whaleShark } from './big';
import { anemoneStrands, dome, eelSpots, grassStrands, leafy, liner, reefScenery, sand, strands, table, type Strand } from './coral';
import { blueTang, chromis, clownfish, emperorAngelfish, gardenEel, moray, parrotfish, seahorse, trevally } from './fish';
import { crystalJelly, jellyMaterial, moonJelly } from './jelly';
import { AREA, BACK_WINDOWS, CATWALK, COLUMNS, JELLY_TANK, OCEAN, OCEAN_WINDOW, REEF, SEA, SEAHORSES, TUNNEL, WHALE } from './layout';
import { ANEMONE, MORAY, OCEAN_PATHS, REEF_PATHS, SEA_PATHS, Track } from './paths.model';
import { CALF, DRAWN, type SpeciesId } from './species';
import { hitKind, Kind, Shoal } from './swimmers';
import { farWaterMaterial, glassMaterial, makeWater, shaftMaterial, surfaceMaterial, topMaterial, waterMaterial, type Water } from './water';

export interface Tank {
  object: THREE.Group;
  step(dt: number, t: number, player: THREE.Vector3): void;
  /** the animal the ray meets first, and how far off it is */
  pick(ray: THREE.Ray): { id: SpeciesId; d: number } | null;
  setQuality(q: Quality): void;
  dispose(): void;
}

/** A rectangle with rectangular holes, cut into plain rectangles: [u0, u1, v0, v1]. The holes must not overlap along u. */
export function cut(u0: number, u1: number, v0: number, v1: number, holes: { from: number; to: number; bottom: number; top: number }[]): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  let at = u0;
  for (const h of [...holes].sort((a, b) => a.from - b.from)) {
    if (h.from > at + 1e-4) out.push([at, h.from, v0, v1]);
    if (h.bottom > v0 + 1e-4) out.push([h.from, h.to, v0, h.bottom]);
    if (h.top < v1 - 1e-4) out.push([h.from, h.to, h.top, v1]);
    at = h.to;
  }
  if (at < u1 - 1e-4) out.push([at, u1, v0, v1]);
  return out;
}

/** An upright pane between two points on the map. */
export function pane(ax: number, az: number, bx: number, bz: number, y0: number, y1: number): THREE.BufferGeometry {
  const len = Math.hypot(bx - ax, bz - az);
  const g = new THREE.PlaneGeometry(len, y1 - y0);
  g.rotateY(-Math.atan2(bz - az, bx - ax));
  g.translate((ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2);
  return g;
}

export function mergePlain(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    uv.push(...g.attributes.uv.array);
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export function mesh(name: string, g: THREE.BufferGeometry, m: THREE.Material, order = 0): THREE.Mesh {
  const o = new THREE.Mesh(g, m);
  o.name = `aqua-${name}`;
  o.renderOrder = order;
  return o;
}

/** Slanting sheets of light under a surface. */
function shafts(water: Water, x0: number, x1: number, z0: number, z1: number, top: number, bottom: number, count: number, wide: number, strength: number, seed: number): THREE.Mesh {
  const r = rng(seed);
  const list: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const g = new THREE.PlaneGeometry(wide * (0.6 + 0.8 * r()), 1);
    const p = g.attributes.position;
    const [x, z, yaw] = [lerp(x0, x1, r()), lerp(z0, z1, (i + r()) / count), r() * Math.PI];
    const drop = (top - bottom) * (0.65 + 0.35 * r());
    for (let k = 0; k < p.count; k++) {
      const down = 0.5 - p.getY(k);
      const u = p.getX(k) * (1 + 0.5 * down);
      p.setXYZ(k, x + u * Math.cos(yaw) + down * 1.1, top - down * drop, z + u * Math.sin(yaw) + down * 0.7);
    }
    list.push(g);
  }
  const m = mesh('shafts', mergePlain(list), shaftMaterial(water, strength), 2);
  return m;
}

/** Give a mesh that is much larger than the part's ground a small box, so that the museum's sight lines take the part for its own size. It is drawn whenever its tank is. */
function keepSmall(o: THREE.Mesh): void {
  const box = new THREE.Box3(new THREE.Vector3(WHALE.minX, WHALE.floor, WHALE.minZ), new THREE.Vector3(WHALE.maxX, WHALE.ceiling, WHALE.maxZ));
  if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).boundingBox = box;
  else o.geometry.boundingBox = box;
  o.frustumCulled = false;
}

export const nearest = (list: [SpeciesId, number | null][]): { id: SpeciesId; d: number } | null => {
  let best: { id: SpeciesId; d: number } | null = null;
  for (const [id, d] of list) if (d !== null && (!best || d < best.d)) best = { id, d };
  return best;
};

/* ================================================================ the reef */

export interface ReefTank extends Tank {
  /** 0: cloudy and green-brown; 1: clear and blue */
  setHealth(v: number, now?: boolean): void;
  /** a handful of feed has landed */
  feed(t: number): void;
  readonly feeding: number;
  /** seen from far off, through the door: coarser rocks, and the smallest animals left out */
  setAfar(on: boolean): void;
}

const DIRTY = { deep: new THREE.Color(0x1d2410), shallow: new THREE.Color(0x5b5f22), density: 0.62 };
const CLEAN = { deep: new THREE.Color(0x06406a), shallow: new THREE.Color(0x2a9fc8), density: 0.05 };

export function buildReef(): ReefTank {
  const R = REEF;
  const object = new THREE.Group();
  object.name = 'aqua-reef';
  const water = makeWater({ min: [R.minX, 0, R.minZ], max: [R.maxX, R.water, R.maxZ], deep: 0x06406a, shallow: 0x2a9fc8, density: CLEAN.density, sun: 0xfff3dc, sunStrength: 1.7, ambient: 0x8cc4dc, ambientStrength: 0.62, ripple: 1.1, fade: 0.05 });
  const rock = waterMaterial(water, { colours: true, gloss: 0.12 });
  const b = new Batch('aqua-reef-rock', rock, { cast: false, receive: false });
  sand(b, R.minX, R.maxX, R.minZ, R.maxZ, R.sand, 0.4, 0xa89a7c, 0.05, 'wn');
  const fine = new Batch('aqua-reef-corals', rock, { cast: false, receive: false });
  reefScenery(b, fine, R.sand);
  // the back: the wall towards the life-support room with its two windows, and the south end
  const [lo, hi] = [0x4a4030, 0x1a5f84];
  liner(b, cut(R.minZ, R.maxZ, 0.2, R.water, BACK_WINDOWS.map((w) => ({ from: w.from, to: w.to, bottom: 1.05, top: 3.0 }))), (u, y) => [R.maxX, y, u], [-1, 0, 0], lo, hi, 0.6, 3.4, 0.6);
  liner(b, [[R.minX, R.maxX, 0.2, R.water]], (u, y) => [u, y, R.maxZ], [0, 0, -1], lo, hi, 0.6, 3.4, 0.6);
  const corals = fine.build()!;
  const rocks = b.build()!;
  /** the rocks as they look from the quay: made when they are first wanted */
  let coarser: THREE.Mesh | null = null;
  object.add(rocks, corals);

  const top = new THREE.PlaneGeometry(R.maxX - R.minX, R.maxZ - R.minZ, 1, 1).rotateX(-Math.PI / 2).translate((R.minX + R.maxX) / 2, R.water, (R.minZ + R.maxZ) / 2);
  const under = mesh('reef-surface', top, surfaceMaterial(water, 1.1));
  const over = mesh('reef-top', top.clone(), topMaterial(water), 3);
  const e = 0.004;
  // the glass: the long front, the end by the lobby, and the two windows at the back
  const glass = mesh('reef-glass', mergePlain([
    pane(R.minX - e, R.minZ, R.minX - e, R.maxZ, 0.3, R.glassTop),
    pane(R.minX, R.minZ - e, R.maxX, R.minZ - e, 0.3, R.glassTop),
    ...BACK_WINDOWS.map((w) => pane(R.maxX + e, w.from, R.maxX + e, w.to, 1.05, 3.0)),
  ]), glassMaterial(water), 4);
  object.add(under, over, glass, shafts(water, R.minX + 0.8, R.maxX - 1, R.minZ + 1, R.maxZ - 1, R.water, 0.6, 9, 1.1, 0.16, 3));

  const an = strands('anemone', water, anemoneStrands(), { base: 0xa8743c, tip: 0xf3c9d8, knob: 0.72, sway: 0.22 });
  // soft corals on the rocks' shoulders
  const r = rng(17);
  const soft: Strand[] = [];
  for (const [x, y, z] of [[-53.6, 1.55, 59.1], [-52.0, 1.42, 62.3], [-53.2, 2.0, 66.0], [-52.2, 2.3, 67.8], [-52.2, 1.5, 71.0], [-53.95, 1.05, 65.0], [-51.1, 1.55, 72.0]]) for (let i = 0; i < 26; i++) {
    const u = r() * TAU;
    const d = Math.sqrt(r());
    soft.push({ at: [x + Math.cos(u) * d * 0.17, y - 0.03, z + Math.sin(u) * d * 0.17], length: 0.12 + 0.1 * r(), lean: d * 0.9, yaw: Math.PI / 2 - u, thick: 0.011, bright: 0.8 + 0.4 * r() });
  }
  const sc = strands('soft-coral', water, soft, { base: 0x6a4a86, tip: 0xd9b8ff, knob: 0.4, sway: 0.2 });
  object.add(an.mesh, sc.mesh);

  const tang = new Shoal('blue-tang', blueTang(), water, 9, REEF_PATHS.tang, { length: DRAWN['blue-tang'], vary: 0.14, along: 3.2, beat: 2.2, strength: 0.7, seed: 11 });
  const parrot = new Shoal('parrotfish', parrotfish(), water, 4, REEF_PATHS.parrot, { length: DRAWN.parrotfish, vary: 0.12, beat: 1.4, strength: 0.6, from: 0.3, seed: 12 });
  const angel = new Shoal('angelfish', emperorAngelfish(), water, 3, REEF_PATHS.angel, { length: DRAWN.angelfish, vary: 0.1, beat: 1.2, strength: 0.5, from: 0.1, seed: 13 });
  const small = new Shoal('chromis', chromis(), water, 46, REEF_PATHS.chromis, { length: 0.08, vary: 0.2, along: 2.6, beat: 3.2, strength: 0.7, seed: 14 });
  const turt = new Shoal('turtle', turtle(), water, 1, REEF_PATHS.turtle, { length: DRAWN.turtle, beat: 0.28, strength: 1, lean: 0.7, seed: 15 });
  const shoals = [tang, parrot, angel, small, turt];
  for (const s of shoals) object.add(s.kind.mesh);

  /* the clownfish never leave their anemone */
  const clown = new Kind('clownfish', clownfish(), water, 5);
  const eels = new Kind('garden-eels', gardenEel(), water, eelSpots.length);
  const mor = new Kind('moray', moray(), water, 1);
  object.add(clown.mesh, eels.mesh, mor.mesh);
  const v = new THREE.Vector3();
  const d = new THREE.Vector3();
  const heads = Array.from({ length: 5 }, () => new THREE.Vector3(1, 0, 0));
  mor.place(0, v.set(MORAY.x + 0.12, MORAY.y - 0.02, MORAY.z), d.set(Math.sin(MORAY.yaw), 0.06, Math.cos(MORAY.yaw)), DRAWN.moray);
  const shy = new Float32Array(eelSpots.length);

  let health = 1;
  let wanted = 1;
  const tint = (): void => {
    const k = smooth(0, 1, health);
    water.uDeep.value.copy(DIRTY.deep).lerp(CLEAN.deep, k);
    water.uShallow.value.copy(DIRTY.shallow).lerp(CLEAN.shallow, k);
    // clearing is even to the eye when the density falls by equal factors
    water.uDensity.value = DIRTY.density * Math.pow(CLEAN.density / DIRTY.density, health);
  };
  tint();
  let fedAt = -99;
  let now = 0;
  const call = { x: CATWALK.feed.x - 2.6, y: R.water, z: CATWALK.feed.z - 1.3, k: 0 };
  const was = new THREE.Vector3();
  let rush = 0;

  return {
    object,
    setHealth(h, at = false) {
      wanted = h;
      if (at) health = h;
      tint();
    },
    feed(t) {
      fedAt = t;
      (over.material as THREE.ShaderMaterial).uniforms.uSplash.value.set(call.x, call.z, t);
    },
    get feeding() {
      return clamp(1 - (now - fedAt) / 14, 0, 1);
    },
    setAfar(on) {
      if (on && !coarser) {
        coarser = mesh('reef-rock-afar', coarse(rocks.geometry, 0.24), rock);
        object.add(coarser);
      }
      if (coarser) coarser.visible = on;
      rocks.visible = an.mesh.visible = small.kind.mesh.visible = clown.mesh.visible = eels.mesh.visible = mor.mesh.visible = !on;
    },
    step(dt, t, player) {
      now = t;
      if (health !== wanted) {
        health += (wanted - health) * damp(0.5, dt);
        if (Math.abs(health - wanted) < 0.002) health = wanted;
        tint();
      }
      call.k = t - fedAt < 13 ? 1 : 0;
      for (const s of shoals) s.step(dt, t, s === turt ? null : call);
      // clownfish: small loops over the arms, facing the way they go
      for (let i = 0; i < 5; i++) {
        const a = t * (0.55 + 0.09 * i) + i * 1.9;
        const [w, h] = [0.2 + 0.05 * (i % 3), 0.1 + 0.045 * i];
        v.set(ANEMONE.x + Math.sin(a) * w * 0.7, ANEMONE.y + 0.09 + h + 0.03 * Math.sin(a * 1.7), ANEMONE.z + Math.cos(a * 0.83 + i) * w * 1.25);
        d.subVectors(v, clown.at[i]);
        if (dt > 0 && d.lengthSq() > 1e-9) heads[i].lerp(d.normalize(), damp(3, dt)).normalize();
        clown.place(i, v, heads[i], DRAWN.clownfish * (1 - 0.09 * i));
        clown.beat(i, t * 13 + i * 2, 0.85, 0, 1.05);
      }
      clown.sent();
      // the eels slip into the sand when the turtle passes over, or when somebody runs past the glass
      rush = Math.max(rush - dt * 0.35, 0);
      if (dt > 0) {
        const pace = Math.hypot(player.x - was.x, player.z - was.z) / dt;
        if (pace > 4.2 && pace < 9 && Math.hypot(player.x + 57.4, player.z - 72.3) < 3.4) rush = 1;
        was.copy(player);
      }
      const tu = turt.kind.at[0];
      eelSpots.forEach(([x, z, tall], i) => {
        const fright = Math.max(smooth(2.1, 1.1, Math.hypot(tu.x - x, tu.z - z)), smooth(0.1, 0.6, rush));
        shy[i] += (fright - shy[i]) * damp(fright > shy[i] ? 5 : 0.5, dt);
        const len = DRAWN['garden-eel'] * tall;
        // they all face the current, which runs along the tank
        eels.place(i, v.set(x, R.sand + 0.02 - len * 1.02 * shy[i], z), d.set(0.35 * Math.sin(i * 2.4), 0, 1), len);
        eels.beat(i, t * 1.5 + x * 2.2 + z * 1.3, 0.09, 0, 1);
      });
      eels.sent();
      mor.beat(0, t * 2.4, 1, 0, 1);
      mor.sent();
      for (const k of [an, sc]) for (let i = 0; i < k.swim.count; i++) k.swim.setX(i, t * 1.3 + i * 1.7);
      an.swim.needsUpdate = sc.swim.needsUpdate = true;
    },
    pick: (ray) => nearest([['clownfish', hitKind(clown, ray, 14)], ['blue-tang', tang.hit(ray, 14)], ['parrotfish', parrot.hit(ray, 14)], ['angelfish', angel.hit(ray, 14)], ['turtle', turt.hit(ray, 18)], ['moray', hitKind(mor, ray, 14)], ['garden-eel', hitKind(eels, ray, 10)]]),
    setQuality(q) {
      const low = q.name === 'low';
      small.kind.mesh.count = low ? 18 : 46;
      eels.mesh.count = low ? 14 : eelSpots.length;
      sc.mesh.visible = corals.visible = !low;
    },
    dispose() {
      for (const s of shoals) s.dispose();
      clown.dispose();
      eels.dispose();
      mor.dispose();
    },
  };
}

/* ================================================================ the seahorses */

export function buildSeahorses(): Tank {
  const T = SEAHORSES;
  const object = new THREE.Group();
  object.name = 'aqua-seahorses';
  const water = makeWater({ min: [T.minX, T.bottom, T.minZ], max: [T.maxX, T.top, T.maxZ], deep: 0x0c4a58, shallow: 0x4fb8b4, density: 0.12, sun: 0xfff3dc, sunStrength: 1.9, ambient: 0xa4d4d4, ambientStrength: 0.7, ripple: 0.7, fade: 0.1 });
  const b = new Batch('aqua-seahorse-bed', waterMaterial(water, { colours: true, gloss: 0.1 }), { cast: false, receive: false });
  const floor = T.bottom + 0.08;
  sand(b, T.minX, T.maxX, T.minZ, T.maxZ, floor, 0.12, 0x9c8c68, 0.02, 'w', 0.12);
  for (const [u0, u1, at, n] of [[T.minZ, T.maxZ, (u: number, y: number) => [T.maxX, y, u], [-1, 0, 0]], [T.minX, T.maxX, (u: number, y: number) => [u, y, T.minZ], [0, 0, 1]], [T.minX, T.maxX, (u: number, y: number) => [u, y, T.maxZ], [0, 0, -1]]] as [number, number, (u: number, y: number) => [number, number, number], [number, number, number]][]) liner(b, [[u0, u1, T.bottom, T.top]], at, n, 0x3a5a44, 0x2b8f96, T.bottom, T.top, 0.3);
  dome(b, -55.95, floor - 0.02, 76.75, 0.24, 0.22, { detail: 9 });
  dome(b, -56.0, floor - 0.02, 78.35, 0.2, 0.16, { detail: 9 });
  leafy(b, -56.0, floor + 0.12, 78.35, 0.13, 0xa0522e, 0xffb070, 4);
  object.add(b.build()!);
  const spots: [number, number, number][] = [[-56.34, 76.95, 0.9], [-56.38, 77.24, -0.8], [-56.3, 77.52, 1.1], [-56.36, 77.8, -0.9], [-56.28, 78.12, 1.3], [-56.33, 76.62, 1.4], [-56.12, 77.38, 0.4], [-56.08, 77.95, -1.1]];
  // each holds on to a blade of seagrass that stands just behind its tail
  const hold: Strand[] = spots.map(([x, z]) => ({ at: [x, floor, z], length: 0.4, lean: 0, yaw: 0, thick: 0.007, bright: 1 }));
  const gr = strands('seagrass', water, [...hold, ...grassStrands(T.minX + 0.3, T.maxX - 0.05, T.minZ + 0.1, T.maxZ - 0.1, floor, 120, [0.3, 0.8], 5, 0.008)], { blade: true, base: 0x2f5a24, tip: 0x9cc45a, sway: 0.1 });
  const horse = new Kind('seahorse', seahorse(), water, spots.length);
  const [v, d] = [new THREE.Vector3(), new THREE.Vector3()];
  const lamp = mesh('seahorse-surface', new THREE.PlaneGeometry(T.maxX - T.minX, T.maxZ - T.minZ).rotateX(-Math.PI / 2).translate((T.minX + T.maxX) / 2, T.top, (T.minZ + T.maxZ) / 2), surfaceMaterial(water, 1.3));
  object.add(gr.mesh, horse.mesh, lamp, mesh('seahorse-glass', pane(T.minX - 0.004, T.minZ, T.minX - 0.004, T.maxZ, T.bottom, T.top), glassMaterial(water), 4));
  return {
    object,
    step(_dt, t) {
      spots.forEach(([x, z, turn], i) => {
        const size = DRAWN.seahorse * (0.88 + 0.06 * (i % 3));
        const yaw = -Math.PI / 2 + turn + 0.35 * Math.sin(t * 0.23 + i * 2);
        d.set(Math.sin(yaw), 0, Math.cos(yaw));
        horse.place(i, v.set(x + 0.006, floor + 0.1 + 0.05 * (i % 3) + 0.006 * Math.sin(t * 0.7 + i), z), d, size, 0.08 * Math.sin(t * 0.5 + i));
        horse.beat(i, t * 1.1 + i, 0.05, 0, 0.9 + 0.08 * (i % 3));
      });
      horse.sent();
      for (let i = 0; i < gr.swim.count; i++) gr.swim.setX(i, t * 0.8 + i * 1.7);
      gr.swim.needsUpdate = true;
    },
    pick: (ray) => nearest([['seahorse', hitKind(horse, ray, 7)]]),
    setQuality(q) {
      // (the first blades are the ones that the seahorses hold on to)
      gr.mesh.count = q.name === 'low' ? hold.length + 45 : gr.swim.count;
    },
    dispose() {
      horse.dispose();
    },
  };
}

/* ================================================================ the ocean tank, with the tunnel through it */

/** `wetParts` adds what the tunnel has in the water (its ribs and footing) to the tank's own batch, so that the water tints them. */
export function buildOcean(tunnelGlass: THREE.BufferGeometry, wetParts: (b: Batch) => void): Tank {
  const O = OCEAN;
  const T = TUNNEL;
  const object = new THREE.Group();
  object.name = 'aqua-ocean';
  const water = makeWater({ min: [O.minX, O.floor, O.minZ], max: [O.maxX, O.water, O.maxZ], deep: 0x021c38, shallow: 0x1483b8, density: 0.052, sun: 0xe9f6ff, sunStrength: 1.75, ambient: 0x5fa6cc, ambientStrength: 0.62, ripple: 1.3, fade: 0.075 });
  const b = new Batch('aqua-ocean-bed', waterMaterial(water, { colours: true, gloss: 0.08 }), { cast: false, receive: false });
  sand(b, O.minX, O.maxX, O.minZ, O.maxZ, O.floor, 1.1, 0xb9b08e, 0.22);
  const r = rng(303);
  for (let i = 0; i < 15; i++) {
    // boulders and table corals along the foot of the walls, low, clear of every path
    const west = i % 2 === 0;
    const [x, z] = [west ? O.minX + 0.9 + r() * 1.3 : O.maxX - 0.9 - r() * 1.3, O.minZ + 2 + ((O.maxZ - O.minZ - 4) * (i + r() * 0.6)) / 15];
    const s = 0.8 + 0.9 * r();
    dome(b, x, O.floor - 0.1, z, s, s * (0.7 + 0.5 * r()), { detail: 9, rough: 0.3, dark: 0x2e3432, light: 0x7d8478, crust: 0x7a5a78 });
    if (i % 3 === 0) table(b, x + s * 0.7, O.floor + 0.25, z + s * 0.8, 0.6 + 0.4 * r(), 0x6d6248, 0xc9c09a);
  }
  const [lo, hi] = [0x39474a, 0x2f7f9f];
  const ends = (from: number, to: number, bottom: number, top: number) => ({ from, to, bottom, top });
  liner(b, cut(O.minZ, O.maxZ, O.floor, O.water, [ends(OCEAN_WINDOW.from, OCEAN_WINDOW.to, OCEAN_WINDOW.bottom, OCEAN_WINDOW.top), ends(T.startZ - T.half - 0.12, T.startZ + T.half + 0.12, O.floor, T.crown + 0.12)]), (u, y) => [O.maxX, y, u], [-1, 0, 0], lo, hi, O.floor, 2, 2.2);
  liner(b, cut(O.minZ, O.maxZ, O.floor, O.water, [ends(T.endZ - T.half - 0.12, T.endZ + T.half + 0.12, O.floor, WHALE.floor + T.crown + 0.12)]), (u, y) => [O.minX, y, u], [1, 0, 0], lo, hi, O.floor, 2, 2.2);
  liner(b, [[O.minX, O.maxX, O.floor, O.water]], (u, y) => [u, y, O.minZ], [0, 0, 1], lo, hi, O.floor, 2, 2.2);
  liner(b, [[O.minX, O.maxX, O.floor, O.water]], (u, y) => [u, y, O.maxZ], [0, 0, -1], lo, hi, O.floor, 2, 2.2);
  wetParts(b);
  object.add(b.build()!);
  const e = 0.004;
  const W = OCEAN_WINDOW;
  object.add(
    mesh('ocean-surface', new THREE.PlaneGeometry(O.maxX - O.minX, O.maxZ - O.minZ).rotateX(-Math.PI / 2).translate((O.minX + O.maxX) / 2, O.water, (O.minZ + O.maxZ) / 2), surfaceMaterial(water, 1.15)),
    mesh('ocean-glass', pane(O.maxX + e, W.from, O.maxX + e, W.to, W.bottom, W.top), glassMaterial(water), 4),
    mesh('tunnel-glass', tunnelGlass, glassMaterial(water, { dry: true, strength: 0.8 }), 5),
    shafts(water, O.minX + 2, O.maxX - 3, O.minZ + 2, O.maxZ - 2, O.water, O.floor + 1, 16, 2.6, 0.13, 9),
  );

  const shark = new Shoal('whale-shark', whaleShark(), water, 1, OCEAN_PATHS.whaleShark, { length: DRAWN['whale-shark'], beat: 0.24, strength: 0.75, from: 0.86, lean: 0.12, seed: 1 });
  const ray = new Shoal('manta', manta(), water, 2, OCEAN_PATHS.manta, { length: DRAWN.manta, vary: 0.06, beat: 0.26, strength: 1, from: 0.35, lean: 0.55, seed: 2 });
  const black = new Shoal('blacktip', blacktip(), water, 5, OCEAN_PATHS.blacktip, { length: DRAWN.blacktip, vary: 0.12, beat: 0.75, strength: 0.7, from: 0.1, lean: 0.3, seed: 3 });
  const ham = new Shoal('hammerhead', hammerhead(), water, 3, OCEAN_PATHS.hammer, { length: DRAWN.hammerhead, vary: 0.1, along: 9, beat: 0.55, strength: 0.7, from: 0.72, lean: 0.25, seed: 5 });
  const jack = new Shoal('trevally', trevally(), water, 150, OCEAN_PATHS.jacks, { length: DRAWN.trevally, vary: 0.1, along: 6.5, beat: 1.6, strength: 0.6, from: 0.05, lean: 0.2, seed: 6 });
  const all = [shark, ray, black, ham, jack];
  for (const s of all) object.add(s.kind.mesh);
  return {
    object,
    step(dt, t) {
      for (const s of all) s.step(dt, t);
    },
    pick: (q) => nearest([['whale-shark', shark.hit(q, 34)], ['manta', ray.hit(q, 34)], ['blacktip', black.hit(q, 30)], ['hammerhead', ham.hit(q, 30)], ['trevally', jack.hit(q, 26)]]),
    setQuality(q) {
      jack.kind.mesh.count = q.name === 'low' ? 45 : q.name === 'medium' ? 120 : 150;
    },
    dispose() {
      for (const s of all) s.dispose();
    },
  };
}

/* ================================================================ the open sea, from the whale hall */

export interface SeaView extends Tank {
  /** how near the blue whale is to the window, 0..1 */
  readonly near: number;
}

export function buildSea(): SeaView {
  const H = WHALE;
  const object = new THREE.Group();
  object.name = 'aqua-sea';
  const out = H.minX - 0.3;
  const water = makeWater({ min: [-600, -46, -400], max: [out, SEA, 500], deep: 0x01101f, shallow: 0x1279a8, density: 0.027, sun: 0xe2f4ff, sunStrength: 1.6, ambient: 0x4a92ba, ambientStrength: 0.7, ripple: 1.2, fade: 0.05 });
  const far = mesh('sea-far', pane(out + 0.02, H.window.from - 0.4, out + 0.02, H.window.to + 0.4, H.window.bottom - 0.3, H.window.top + 0.3), farWaterMaterial(water), -20);
  const top = mesh('sea-surface', new THREE.PlaneGeometry(170, 260, 1, 1).rotateX(-Math.PI / 2).translate(out - 85, SEA, 67), surfaceMaterial(water, 1.2));
  keepSmall(top);
  // the bottom falls away from the hall: sand with a few rocks close by, lost in the blue further out
  const b = new Batch('aqua-sea-bed', waterMaterial(water, { colours: true, gloss: 0.05 }), { cast: false, receive: false });
  const drop = (x: number): number => -7.3 - Math.max(0, out - x) * 0.36;
  sand(b, out - 78, out, 0, 134, 0, 3.4, 0xa9a584, 0.35);
  const bed = b.build()!;
  const p = bed.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + drop(p.getX(i)));
  const rocks = new Batch('aqua-sea-rocks', bed.material as THREE.Material, { cast: false, receive: false });
  const r = rng(515);
  for (let i = 0; i < 16; i++) {
    const [x, z] = [out - 1.6 - r() * 13, 44 + (46 * (i + r())) / 16];
    const s = 0.6 + r() * 1.3;
    dome(rocks, x, drop(x) - 0.2, z, s, s * 0.8, { detail: 9, rough: 0.35, dark: 0x2a3230, light: 0x76806c, crust: 0x6a5470 });
  }
  const stones = rocks.build()!;
  for (const m of [bed, stones]) keepSmall(m);
  const beams = shafts(water, out - 34, out - 4, 40, 95, SEA, -16, 14, 4.5, 0.12, 21);
  keepSmall(beams);
  object.add(far, top, bed, stones, beams);

  const hump = new Kind('humpback', humpback(), water, 2);
  const blue = new Kind('blue-whale', blueWhale(), water, 1);
  for (const k of [hump, blue]) {
    keepSmall(k.mesh);
    object.add(k.mesh);
  }
  const [way, wide] = [new Track(SEA_PATHS.humpback.points), new Track(SEA_PATHS.blue.points)];
  // the humpbacks are in front of the window as the student comes in; the blue whale follows
  let s = way.length * 0.015;
  let sb = wide.length * 0.86;
  const [at, ahead, side] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const Y = new THREE.Vector3(0, 1, 0);
  let near = 0;
  // this is the real sea: it goes dark with the sky, down to moonlight and the glow of the hall's own lamps
  const day = [water.uSun, water.uAmbient, water.uDeep, water.uShallow].map((u) => u.value.clone());
  const night = [new THREE.Color(0.24, 0.33, 0.5), new THREE.Color(0.05, 0.11, 0.19), day[2].clone().multiplyScalar(0.3), day[3].clone().multiplyScalar(0.13)];
  let dark = -1;
  const dusk = (): void => {
    if (NIGHT.value === dark) return;
    dark = NIGHT.value;
    [water.uSun, water.uAmbient, water.uDeep, water.uShallow].forEach((u, i) => u.value.copy(day[i]).lerp(night[i], dark));
  };
  return {
    object,
    get near() {
      return near;
    },
    step(dt, t) {
      dusk();
      s += SEA_PATHS.humpback.speed * dt;
      sb += SEA_PATHS.blue.speed * dt;
      // a slow up and down through the water with each beat of the tail
      const beat = t * TAU * 0.11;
      way.point(s, at);
      way.point(s + 4, ahead);
      ahead.sub(at).normalize();
      at.y += 0.35 * Math.sin(beat - 1.2);
      ahead.y += 0.05 * Math.cos(beat - 1.2);
      hump.place(0, at, ahead, DRAWN.humpback, 0.05 * Math.sin(t * 0.19));
      hump.beat(0, beat, 0.75, 0, 1);
      side.crossVectors(Y, ahead).normalize();
      // the calf keeps beside its mother's back, on the side of the window going past it
      at.addScaledVector(side, side.x > 0 ? 3.3 : -3.3).addScaledVector(ahead, 0.6 + 0.8 * Math.sin(t * 0.13));
      at.y += 1.7 + 0.25 * Math.sin(t * 0.31);
      hump.place(1, at, ahead, CALF, 0.08 * Math.sin(t * 0.27));
      hump.beat(1, t * TAU * 0.24, 0.9, 0, 1.08);
      hump.sent();
      wide.point(sb, at);
      wide.point(sb + 7, ahead);
      ahead.sub(at).normalize();
      const slow = t * TAU * 0.075;
      at.y += 0.4 * Math.sin(slow - 1.2);
      blue.place(0, at, ahead, DRAWN['blue-whale'], 0.03 * Math.sin(t * 0.11));
      blue.beat(0, slow, 0.7, 0, 1);
      blue.sent();
      near = smooth(75, 32, Math.hypot(at.x - H.minX, at.z - 67));
    },
    pick: (q) => nearest([['humpback', hitKind(hump, q, 80)], ['blue-whale', hitKind(blue, q, 90)]]),
    setQuality() {},
    dispose() {
      hump.dispose();
      blue.dispose();
    },
  };
}

/* ================================================================ the jellyfish */

export interface Jellies extends Tank {
  /** a gentle current through the crystal jellies' tank: they flash */
  stir(t: number): void;
}

export function buildJellies(): Jellies {
  const object = new THREE.Group();
  object.name = 'aqua-jellies';
  const C = COLUMNS;
  const J = JELLY_TANK;
  // the water of the columns: a back wall of deep blue, lighter where the lamps are, top and bottom
  const cols: THREE.BufferGeometry[] = [];
  const paint = (g: THREE.BufferGeometry, f: (p: THREE.Vector3, c: THREE.Color) => void): THREE.BufferGeometry => {
    const p = g.attributes.position;
    const a = new Float32Array(p.count * 3);
    const [q, c] = [new THREE.Vector3(), new THREE.Color()];
    for (let i = 0; i < p.count; i++) {
      f(q.fromBufferAttribute(p, i), c);
      a.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g.index ? g.toNonIndexed() : g;
  };
  const glow = (y: number, lo: number, hi: number): number => 0.22 + 0.5 * Math.pow(smooth(lo + 1.5, lo, y), 1.5) + 0.75 * Math.pow(smooth(hi - 1.7, hi, y), 1.5);
  for (const [x, z] of C.at) {
    const g = new THREE.CylinderGeometry(C.r - 0.03, C.r - 0.03, C.top - C.bottom, 28, 10, true).translate(x, (C.top + C.bottom) / 2, z);
    cols.push(paint(g, (p, c) => c.setRGB(0.05, 0.22, 0.62).multiplyScalar(glow(p.y, C.bottom, C.top))));
    for (const y of [C.bottom + 0.005, C.top - 0.005]) cols.push(paint(new THREE.CircleGeometry(C.r - 0.03, 24).rotateX(y > 2 ? -Math.PI / 2 : Math.PI / 2).translate(x, y, z), (_p, c) => c.setRGB(0.1, 0.34, 0.7).multiplyScalar(0.55)));
  }
  const backMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
  const join = (list: THREE.BufferGeometry[]): THREE.BufferGeometry => {
    const g = mergePlain(list.map((x) => x.clone()));
    g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap((x) => [...x.attributes.color.array]), 3));
    for (const x of list) x.dispose();
    return g;
  };
  object.add(mesh('jelly-water', join(cols), backMat));
  // the wall tank: nearly black, a breath of blue from the lamp above
  const box = new THREE.BoxGeometry(J.maxX - J.minX, J.top - J.bottom, J.maxZ - J.minZ, 4, 6, 1).translate((J.minX + J.maxX) / 2, (J.top + J.bottom) / 2, (J.minZ + J.maxZ) / 2 + 0.01);
  const wall = mesh('jelly-wall', join([paint(box, (p, c) => c.setRGB(0.008, 0.03, 0.11).multiplyScalar(0.5 + 1.7 * Math.pow(smooth(J.bottom, J.top, p.y), 2)))]), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
  object.add(wall);

  const lamp = { value: new THREE.Color(0.4, 0.65, 1.3) };
  const dark = { value: new THREE.Color(0, 0, 0) };
  const mj = moonJelly();
  const moon = new Kind('moon-jelly', { geometry: mj.geometry, map: mj.map, swim: 'jelly', size: [1, 0, 1] }, null as unknown as Water, 24, jellyMaterial(mj.map, lamp, dark));
  const dim = { value: new THREE.Color(0.1, 0.16, 0.42) };
  const own = { value: new THREE.Color(0, 0, 0) };
  const cj = crystalJelly();
  const crystal = new Kind('crystal-jelly', { geometry: cj.geometry, map: cj.map, swim: 'jelly', size: [1, 0, 1] }, null as unknown as Water, 22, jellyMaterial(cj.map, dim, own));
  moon.mesh.renderOrder = crystal.mesh.renderOrder = 3;
  const glass = [...C.at.map(([x, z]) => new THREE.CylinderGeometry(C.r, C.r, C.top - C.bottom, 36, 1, true).translate(x, (C.top + C.bottom) / 2, z)), pane(J.minX, J.minZ, J.maxX, J.minZ, J.bottom, J.top)];
  const front = glassMaterial(null, { tint: 0x86b8ff, strength: 0.9 });
  front.side = THREE.FrontSide;
  // (the wall tank's pane looks north, into the room)
  glass[3].rotateY(Math.PI).translate(J.minX + J.maxX, 0, 2 * J.minZ);
  object.add(moon.mesh, crystal.mesh, mesh('jelly-glass', mergePlain(glass), front, 5));

  const r = rng(71);
  const m = Array.from({ length: 24 }, (_, i) => ({ c: i % 3, a: r() * TAU, d: 0.16 + 0.42 * r(), y: r(), rate: 0.5 + 0.2 * r(), size: DRAWN['moon-jelly'] * (0.62 + 0.75 * r()), ph: r() * TAU }));
  const k = Array.from({ length: 22 }, () => ({ x: r(), z: r(), y: r(), rate: 0.75 + 0.3 * r(), size: DRAWN['crystal-jelly'] * (0.85 + 0.6 * r()), ph: r() * TAU }));
  const [v, d] = [new THREE.Vector3(), new THREE.Vector3()];
  let stirred = -99;
  return {
    object,
    stir(t) {
      stirred = t;
    },
    step(_dt, t) {
      // the lamps go slowly from blue through violet to rose and back
      const w = 0.5 + 0.5 * Math.sin(t * 0.12);
      lamp.value.setRGB(lerp(0.3, 1.15, w), lerp(0.72, 0.4, w), 1.3);
      backMat.color.setRGB(lerp(0.75, 2.4, w), lerp(1.15, 0.5, w), 1.05);
      m.forEach((j, i) => {
        const beat = t * TAU * 0.22 * (j.rate + 0.5) + j.ph;
        const hang = C.bottom + 0.75 + (C.top - C.bottom - 1.15) * (0.5 + 0.5 * Math.sin(t * 0.07 * j.rate + j.y * TAU));
        const a = j.a + t * 0.05;
        const [x, z] = C.at[j.c];
        v.set(x + Math.cos(a) * j.d, hang + 0.04 * Math.sin(beat), z + Math.sin(a) * j.d);
        d.set(Math.cos(a + j.ph), 0.25 * Math.sin(t * 0.17 + j.ph), Math.sin(a + j.ph));
        moon.place(i, v, d, j.size, 0.3 * Math.sin(t * 0.21 + j.ph));
        moon.beat(i, beat, 1, 0, 0.8 + 0.2 * Math.sin(j.ph));
      });
      moon.sent();
      const since = t - stirred;
      const push = since < 9 ? smooth(0, 0.6, since) * smooth(9, 2.5, since) : 0;
      // under the blue lamp the rim shines a dull green; stirred, it flashes with a light of its own
      const flash = 0.16 + (since < 9 ? smooth(0, 0.35, since) * Math.exp(-since * 0.55) * (1.5 + 0.35 * Math.sin(since * 9)) : 0);
      own.value.setRGB(0.12 * flash, 1.6 * flash, 0.55 * flash);
      k.forEach((j, i) => {
        const beat = t * TAU * 0.4 * j.rate + j.ph;
        const drift = Math.sin(t * 0.09 * j.rate + j.x * TAU) * 0.5 + 0.5;
        v.set(lerp(J.minX + 0.3, J.maxX - 0.3, clamp(0.06 + 0.88 * (0.7 * j.x + 0.3 * drift) + 0.05 * push * Math.sin(since * 1.7 + j.ph), 0, 1)), lerp(J.bottom + 0.35, J.top - 0.25, 0.5 + 0.5 * Math.sin(t * 0.1 * j.rate + j.y * TAU)) + 0.12 * push * Math.sin(since * 2.3 + j.ph), J.minZ + 0.2 + 0.75 * j.z);
        d.set(Math.cos(j.ph + t * 0.1), 0.35 * Math.sin(t * 0.3 + j.ph) + 0.5 * push * Math.sin(since * 2 + j.ph), Math.sin(j.ph + t * 0.1));
        crystal.place(i, v, d, j.size, 0.5 * Math.sin(t * 0.25 + j.ph));
        crystal.beat(i, beat, 1, 0, 1);
      });
      crystal.sent();
    },
    pick: (q) => nearest([['moon-jelly', hitKind(moon, q, 14)], ['crystal-jelly', hitKind(crystal, q, 9)]]),
    setQuality(q) {
      moon.mesh.count = q.name === 'low' ? 15 : 24;
      crystal.mesh.count = q.name === 'low' ? 12 : 22;
    },
    dispose() {
      moon.dispose();
      crystal.dispose();
    },
  };
}

/** the part's own ground, for whoever needs to know whether a point is in it */
export const onGround = (p: THREE.Vector3): boolean => p.x > AREA.minX && p.x < AREA.maxX && p.z > AREA.minZ && p.z < AREA.maxZ;
