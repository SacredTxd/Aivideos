// The museum: the campus and every hall and outdoor part in one scene, with no doors to load behind. It builds the one
// collision mesh, decides each frame what is near enough to draw, and blends the light and air of wherever
// the student is standing.
import * as THREE from 'three';
import { boxCollider } from '../core/geo';
import { damp, smooth } from '../core/math';
import { forgetPainted, paintSoon } from '../core/painted';
import type { CampusView, Area, Atmosphere, CameraShot, Ctx, HallId, Host, Lamp, Quality, SeesawRig, ViewInfo, World, WorldPart, Zone } from '../core/types';
import { buildOceanarium } from './aqua';
import { buildBeach } from './beach';
import { buildBodyHall } from './body';
import { buildCamp } from './camp';
import { buildBase } from './campus/base';
import { makeMaterials } from './campus/base/materials';
import { buildRim } from './campus/base/rim';
import { OUTDOORS } from './campus/base/sky';
import { byTheClock } from './daylight';
import { buildCampusExhibits } from './campus/exhibits';
import { buildGarden } from './campus/garden';
import { LAYOUT } from './campus/layout';
import { buildPlayground } from './campus/playground';
import { buildChemHall } from './chem';
import { buildCollision } from './collision';
import { buildDome } from './dome';
import { buildFairHall } from './fair';
import { buildGatePlaza } from './gate';
import type { HallCtx } from './hall';
import { buildHotel } from './hotel';
import { buildLightHall } from './light';
import { buildMainHall } from './main';
import { buildMangroveHall } from './mangrove';
import { LampPosts } from './night';
import { buildOceanHall } from './ocean';
import { buildPlaneHall } from './plane';
import { buildPowerHall } from './power';
import { buildRocketHall } from './rocket';
import { buildTcmHall } from './tcm';
import { buildFlyingField } from './sky';
import { FromTheAir } from './aloft';
import { outline, SHORE } from './edges';
import { FarShell } from './far';
import { NearShadows } from './shadows';
import { opensTo, outOfSight, type Extent } from './sight';

/** Every hall and outdoor part joined to the campus, in the order of `LAYOUT.halls`. A new part is one more line here. */
const PARTS: ((h: HallCtx) => Zone)[] = [buildPlaneHall, buildRocketHall, buildOceanHall, buildBodyHall, buildChemHall, buildLightHall, buildPowerHall, buildFairHall, buildMangroveHall, buildTcmHall, buildMainHall, buildGatePlaza, buildOceanarium, buildHotel, buildCamp, buildDome, buildFlyingField, buildBeach];
/** how far from a part's ground its shell is still drawn, unless the part says otherwise */
const SHELL_WITHIN = 150;
/** The surfaces of a part are made ready when the student comes this close to it, in metres. */
const SURFACES_WITHIN = 50;

/** From how far what lies behind an open doorway can still be made out, in metres, and how high a doorway is taken to be. */
const SEE_IN = 60;
const DOOR_HIGH = 3;

/** how high the unseen walls along the outer edge stand: over anything the student can climb or jump from */
const EDGE_HEIGHT = 16;
const SITE_OF_BEACH = LAYOUT.halls.find((h) => h.id === 'beach')!.area;


const inArea = (a: Area, p: THREE.Vector3): boolean =>
  p.x >= a.minX && p.x <= a.maxX && p.z >= a.minZ && p.z <= a.maxZ && (a.minY === undefined || p.y >= a.minY) && (a.maxY === undefined || p.y <= a.maxY);

/** Distance on the map from a point to the nearest of some boxes; 0 inside one. */
function distanceTo(areas: Area[], p: THREE.Vector3): number {
  let best = Infinity;
  for (const a of areas) best = Math.min(best, Math.hypot(Math.max(a.minX - p.x, 0, p.x - a.maxX), Math.max(a.minZ - p.z, 0, p.z - a.maxZ)));
  return best;
}

/**
 * The shadow casters under one part of the world, switched together. Small things far from the student are not
 * worth a place in the sun's shadow map: each is a draw call and its triangles a second time.
 */
class Casters {
  private list: THREE.Object3D[] = [];
  private on = true;
  constructor(private root: THREE.Object3D) {}
  set(on: boolean): void {
    if (on === this.on) return;
    this.on = on;
    // whatever casts now is what comes back, so a part that changes its own shadows in between is not overruled
    if (!on) {
      this.list = [];
      this.root.traverse((o) => {
        if (o.castShadow) this.list.push(o);
      });
    }
    for (const o of this.list) o.castShadow = on;
  }
}

/** True within `within` metres of some boxes; once true it stays so for `slack` metres more, so nothing flickers at the edge. */
const reach = (was: boolean, d: number, within: number, slack = 4): boolean => d < (was ? within + slack : within);

/** how far from a part's ground anything in it still casts a shadow while the student is outside it */
const SHELL_SHADOWS = 32;
/** the garden and the playground: how far away each is still drawn, and how far away its plants and frames still cast shadows */
const YARD_SHOWN = 46;
/** …and at low quality, where the picture is small and the budget of triangles is tight */
const YARD_SHOWN_LOW = 34;
const YARD_SHADOWS = 16;
/** beyond this distance from the campus its grass, flowers and butterflies are not drawn, and beyond CAMPUS_SHOWN nor are its exhibits and characters */
const GRASS_SHOWN = 45;
/** …and at low quality */
const GRASS_SHOWN_LOW = 30;
/** beyond this distance from a part's ground its shell is drawn as one baked mesh (see `far.ts`) */
const FAR_SHELL = 34;
/** at low quality triangles run out before draw calls do, so the one mesh is simplified on cubes of this size */
const FAR_CELL_LOW = 0.17;
/** at low quality every part's shell goes at this fraction of its usual distance (never nearer than SHELL_LEAST) */
const SHELL_LOW = 0.45;
const SHELL_LEAST = 40;
const CAMPUS_SHOWN = 90;
/**
 * 'lean': the campus as seen from a court beside it or on it. Everything is there, but from so far some
 * of it cannot be made out: the shadows inside the yards more than a few metres off, those of the other parts,
 * and the further exhibits' moving parts; and the other parts' shells become one mesh sooner. At low quality the grass and the further yard go too.
 */
const LEAN = { shadows: 1.5, slack: 0.5, shell: 20, shellShadows: 14, yard: 12 } as const;

/** Blends the light and air towards a target; colours and strengths glide, the rest follows at once. */
class Air {
  readonly now: Atmosphere = { ...OUTDOORS, lamps: [] };
  private a = new THREE.Color();
  private b = new THREE.Color();
  private first = true;

  private mix(from: number, to: number, k: number): number {
    return this.a.setHex(from).lerp(this.b.setHex(to), k).getHex();
  }

  step(target: Atmosphere, dt: number): Atmosphere {
    const k = this.first ? 1 : damp(2.6, dt);
    this.first = false;
    const n = this.now;
    n.fog = this.mix(n.fog, target.fog, k);
    n.background = this.mix(n.background, target.background, k);
    n.fillSky = this.mix(n.fillSky, target.fillSky, k);
    n.fillGround = this.mix(n.fillGround, target.fillGround, k);
    n.fogDensity += (target.fogDensity - n.fogDensity) * k;
    n.exposure += (target.exposure - n.exposure) * k;
    n.sun += (target.sun - n.sun) * k;
    n.fill += (target.fill - n.fill) * k;
    n.env += (target.env - n.env) * k;
    n.sky = target.sky;
    n.door = target.door;
    // lamps keep their slots: a lamp that is no longer wanted fades out where it stands
    for (let i = 0; i < 3; i++) {
      const want: Lamp | undefined = target.lamps[i];
      const have: Lamp | undefined = n.lamps[i];
      if (want) n.lamps[i] = { position: want.position, colour: want.colour, distance: want.distance, intensity: (have?.intensity ?? 0) + (want.intensity - (have?.intensity ?? 0)) * k };
      else if (have) have.intensity *= 1 - k;
    }
    return n;
  }
}

export function buildWorld(ctx: Ctx): World {
  const scene = new THREE.Scene();
  const mats = makeMaterials(ctx);
  const h: HallCtx = { ctx, mats };

  /* ---- the campus ---- */
  const base = buildBase(ctx, scene, mats);
  h.tcmRoof = base.tcmRoof;
  const garden = buildGarden(ctx);
  const playground = buildPlayground(ctx);
  const outdoor = buildCampusExhibits(h);
  const campus: WorldPart[] = [base, garden, playground, outdoor];
  for (const p of campus) {
    scene.add(p.object);
    paintSoon(p.object);
  }
  /** the parts whose surfaces are ready, or soon will be */
  const surfaced = new Set<Zone>();
  // the campus's characters, rings and markers: hidden with the campus
  const campusLayer = new THREE.Group();
  campusLayer.name = 'campus-layer';
  scene.add(campusLayer);

  // the student's own character and anything else that must always be drawn
  const dynamic = new THREE.Group();
  dynamic.name = 'dynamic';
  scene.add(dynamic);

  // reflections: capture the sky and the lit campus once, from the middle of the campus, before the halls exist
  const env = ctx.envFromScene(scene, new THREE.Vector3(0, 2.2, 2));
  scene.environment = env;

  /* ---- the halls ---- */
  const zones: Zone[] = PARTS.map((build) => build(h));
  /** by zone: whether the student is near enough for its shell to be drawn */
  const near = new Map<Zone, boolean>(zones.map((z) => [z, true]));
  // (of the whole part, not only its shell: its characters and its yard furniture cast shadows too)
  const shadows = new Map<Zone, { cast: boolean; near: NearShadows }>(zones.map((z) => [z, { cast: true, near: new NearShadows(z.object) }]));
  const campusShadows = new NearShadows(campusLayer);
  const outdoorShadows = new NearShadows(outdoor.object);
  /** by zone: the one-mesh stand-in for its shell, and whether the student is far enough off for it to be used */
  const farShells = new Map<Zone, FarShell>(zones.map((z) => [z, new FarShell(z.shell, z.id)]));
  const distant = new Map<Zone, boolean>(zones.map((z) => [z, false]));
  /** …and for the campus's own exhibits, seen from a court beside it */
  const outdoorShell = new FarShell(outdoor.object, 'campus-exhibits');
  /** by zone: whether the student is near enough for its inside to be drawn */
  const shown = new Map<Zone, boolean>(zones.map((z) => [z, false]));
  // sight lines: every closed building, and the box each part takes up (measured once, when first needed)
  const solids = zones.flatMap((z) => z.solids ?? []);
  const extents = new Map<Zone, Extent>();
  const box = new THREE.Box3();
  const extent = (z: Zone): Extent => {
    let e = extents.get(z);
    if (!e) {
      z.object.updateWorldMatrix(true, true);
      box.setFromObject(z.object);
      // (a part with nothing in it yet has an empty box: its ground stands in)
      if (box.isEmpty()) for (const a of z.inside) box.expandByPoint(new THREE.Vector3(a.minX, 0, a.minZ)).expandByPoint(new THREE.Vector3(a.maxX, 12, a.maxZ));
      e = { minX: box.min.x - 1, maxX: box.max.x + 1, minZ: box.min.z - 1, maxZ: box.max.z + 1, maxY: box.max.y + 1 };
      extents.set(z, e);
    }
    return e;
  };
  // an open doorway never shows an empty hall: wherever one is on the screen, what lies behind it is drawn
  const frustum = new THREE.Frustum();
  const lens = new THREE.Matrix4();
  const doorway: Extent = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, maxY: DOOR_HIGH };
  const looksIn = (z: Zone, eye: THREE.Vector3): boolean =>
    (z.solids ?? []).some((s) =>
      opensTo(s, eye, SEE_IN).some((d) => {
        doorway.minX = Math.min(d.ax, d.bx) - 0.1;
        doorway.maxX = Math.max(d.ax, d.bx) + 0.1;
        doorway.minZ = Math.min(d.az, d.bz) - 0.1;
        doorway.maxZ = Math.max(d.az, d.bz) + 0.1;
        box.min.set(doorway.minX, 0, doorway.minZ);
        box.max.set(doorway.maxX, DOOR_HIGH, doorway.maxZ);
        return frustum.intersectsBox(box) && !outOfSight(solids, z.solids ?? [], eye, doorway);
      }),
    );
  const layers = new Map<HallId, THREE.Object3D>([['campus', campusLayer]]);
  for (const z of zones) {
    scene.add(z.object);
    z.interior.visible = false;
    const layer = new THREE.Group();
    layer.name = `${z.id}-layer`;
    z.interior.add(layer);
    layers.set(z.id, layer);
  }

  // the parts are open to one another; only the outer edge of the whole museum and the water's edge are closed
  const edge = [...outline(), ...SHORE].map((w) => {
    // (off the beach a student stands on the seabed, so there it reaches down to that)
    const foot = w.minX < LAYOUT.quayX && w.maxZ > SITE_OF_BEACH.minZ - 1.5 ? -4 : 0;
    return boxCollider((w.minX + w.maxX) / 2, (EDGE_HEIGHT + foot) / 2, (w.minZ + w.maxZ) / 2, w.maxX - w.minX, EDGE_HEIGHT - foot, w.maxZ - w.minZ);
  });
  const collision = buildCollision([...edge, ...campus.flatMap((p) => p.colliders ?? []), ...zones.flatMap((z) => z.colliders)]);
  scene.add(collision);
  const rim = buildRim(mats);
  if (rim) scene.add(rim);

  // the museum as it looks from the air: made when a flight is about to start
  const above = new FromTheAir(ctx, mats, scene, base.sky, () => [
    ...[base, garden, playground, outdoor].map((p) => p.object),
    ...(rim ? [rim] : []),
    // (the insides of the open parts show from above, those of the closed buildings do not)
    ...zones.flatMap((z) => (z.solids?.length ? [z.shell] : [z.shell, z.interior])),
  ], [...base.posts, ...zones.flatMap((z) => z.posts ?? [])]);

  const L = LAYOUT;
  let lod: CampusView = 'full';
  // the campus by distance: the two yards each on their own, the rest by how far the student is from the campus as a whole
  const yards = [
    { part: garden, area: L.garden as Area, shown: true, cast: true, casters: new Casters(garden.object) },
    { part: playground, area: L.playground as Area, shown: true, cast: true, casters: new Casters(playground.object) },
  ];
  /** the campus, with the court round the main building and the green beside it */
  const grounds: Area[] = [L.bounds, L.court, L.green];
  let grassy = true;
  let lively = true;
  let yardShown = YARD_SHOWN;
  let grassShown = GRASS_SHOWN;
  let shellScale = 1;
  let low = false;
  const showCampus = () => {
    base.object.visible = lod !== 'hidden';
    if (rim) rim.visible = lod !== 'hidden';
    const whole = lod === 'full' || lod === 'lean';
    base.setLod(whole && grassy ? 'full' : lod === 'bare' ? 'bare' : 'far');
    for (const y of yards) y.part.object.visible = whole && y.shown;
    outdoor.object.visible = campusLayer.visible = whole && lively;
  };

  const air = new Air();
  const target: Atmosphere = { ...OUTDOORS };
  const posts = new LampPosts([...base.posts, ...zones.flatMap((z) => z.posts ?? [])]);
  const v = (x: number, z: number) => new THREE.Vector3(x, 0, z);
  const seesawShot: CameraShot = { position: new THREE.Vector3(...L.seesawShot.position), target: new THREE.Vector3(...L.seesawShot.target), fov: L.seesawShot.fov };
  const rigs: Record<string, unknown> = { 'campus-seesaw': playground.seesaw satisfies SeesawRig, ...outdoor.rigs };
  const shots: Record<string, CameraShot> = { 'campus-seesaw': seesawShot, ...outdoor.shots };
  for (const z of zones) {
    Object.assign(rigs, z.rigs);
    Object.assign(shots, z.shots);
  }

  const world: World = {
    scene,
    collision,
    solids,
    spawn: { ...L.spawn },
    exposure: 1,
    bloom: { strength: 0.35, threshold: 1.1 },
    zones,
    current: null,
    rigs,
    shots,
    npcs: [...L.npcs.map((n) => ({ id: n.id, name: n.name, role: n.role, position: v(n.x, n.z), yaw: n.yaw, hall: 'campus' as const })), ...zones.flatMap((z) => z.npcs.map((n) => ({ ...n, hall: z.id })))],
    finds: [...[...L.herbs, ...L.kitchen].map((f) => ({ id: f.id, name: f.name, position: v(f.x, f.z) })), ...zones.flatMap((z) => z.finds ?? [])],
    visits: zones.map((z) => ({ id: z.id, name: z.name, position: v(z.entrance.x, z.entrance.z), nameAt: z.nameAt && new THREE.Vector3(z.nameAt.x, z.nameAt.y, z.nameAt.z), alsoFrom: z.alsoFrom?.map((p) => v(p.x, p.z)) })),
    interactables: zones.flatMap((z) => z.interactables ?? []),
    bed: zones.find((z) => z.bed)?.bed ?? null,
    setTime: (minutes) => base.sky.setTime(minutes),
    dynamic,
    layer: (hall) => layers.get(hall) ?? dynamic,
    minigames: [...[L.challenge, L.dash].map((c) => ({ id: c.id, position: v(c.x, c.z) })), ...zones.flatMap((z) => z.minigames ?? [])],
    leaderboard: v(L.leaderboard.x, L.leaderboard.z),
    gauge: () => world.current?.gauge?.() ?? null,
    attach(host: Host) {
      for (const z of zones) z.attach?.(host);
    },
    update(dt: number, t: number, view: ViewInfo) {
      const p = view.player;
      // which hall the student is in, and which halls are near enough to draw inside
      let cur: Zone | null = null;
      for (const z of zones) if (z.inside.some((a) => inArea(a, p))) cur = z;
      // in the air the student is with the part that carries them, whatever they fly over
      const flier = zones.find((z) => z.aloft && z.aloft() !== 'ground');
      const flight = flier?.aloft?.() ?? 'ground';
      if (flight === 'low' || flight === 'high') cur = flier!;
      const high = above.step(flight, view);
      world.current = cur;
      lod = high ? 'hidden' : cur ? (typeof cur.campus === 'function' ? cur.campus(view) : cur.campus) : 'full';
      const lean = lod === 'lean';
      for (const z of zones) {
        const d = z === cur ? 0 : distanceTo(z.inside, p);
        if (d < SURFACES_WITHIN && !surfaced.has(z)) {
          surfaced.add(z);
          paintSoon(z.object);
        }
        shown.set(z, reach(!!shown.get(z), d, Math.min(z.showWithin ?? 34, cur?.othersWithin ?? Infinity), cur?.othersWithin ? 1 : 4));
        distant.set(z, !reach(!distant.get(z), d, lean || low ? LEAN.shell : FAR_SHELL, 2));
        // the shell goes when the part is too far away to matter (with a few metres' slack, so it does not flicker at the edge)
        near.set(z, reach(!!near.get(z), d, Math.max(SHELL_LEAST, (z.shellWithin ?? SHELL_WITHIN) * shellScale), 6));
        // and its shadows go sooner (the sun's shadow map only reaches some 45 m from the student anyway), the small ones soonest
        const sh = shadows.get(z)!;
        const cast = reach(sh.cast, d, lean ? LEAN.shellShadows : SHELL_SHADOWS);
        if (cast) sh.near.update(p);
        else if (sh.cast) sh.near.none();
        sh.cast = cast;
      }
      campusShadows.update(p);
      outdoorShadows.update(p);
      for (const y of yards) {
        const d = distanceTo([y.area], p);
        y.shown = reach(y.shown, d, lean && low ? LEAN.yard : yardShown);
        y.cast = reach(y.cast, d, lean ? LEAN.shadows : YARD_SHADOWS, lean ? LEAN.slack : 3);
        y.casters.set(y.cast);
      }
      const away = distanceTo(grounds, p);
      grassy = reach(grassy, away, grassShown) && !(lean && low);
      base.setGrass(1 - 0.5 * smooth(3, 20, away));
      lively = reach(lively, away, CAMPUS_SHOWN);
      showCampus();
      if (rim) rim.visible = !high;
      outdoor.setLean(lean);
      if (outdoor.object.visible) outdoorShell.set(lean, t);
      // what a wall hides is not drawn: from inside a closed building only what its doorways show, from
      // outside nothing that stands wholly behind one (never the part the student is in)
      const eye = view.camera.position;
      view.camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(lens.copy(view.camera.matrixWorld).invert().premultiply(view.camera.projectionMatrix));
      for (const z of zones) {
        const seen = !high && (z === cur || !solids.length || !outOfSight(solids, z.solids ?? [], eye, extent(z)));
        z.shell.visible = !high && (z === cur || (seen && lod !== 'hidden' && !!near.get(z)));
        z.interior.visible = seen && (!!shown.get(z) || (lod !== 'hidden' && looksIn(z, eye)));
        // far off, the shell's plain surfaces are drawn as one mesh (only worked out for a shell that is on show)
        if (z.shell.visible) farShells.get(z)!.set(z !== cur && !!distant.get(z), t);
      }

      // light and air
      byTheClock(base.sky.light, cur?.atmosphere?.(view) ?? null, target);
      if (!target.lamps.length && !high) target.lamps = posts.near(p, base.sky.light.night, []);
      const now = air.step(target, dt);
      base.sky.apply(now);
      base.sky.follow(p);
      world.exposure = now.exposure;

      if (lod !== 'hidden') for (const part of campus) if (part.object.visible) part.update?.(dt, t, view);
      for (const z of zones) z.update?.(dt, t, view);
    },
    setQuality(q: Quality) {
      yardShown = q.name === 'low' ? YARD_SHOWN_LOW : YARD_SHOWN;
      grassShown = q.name === 'low' ? GRASS_SHOWN_LOW : GRASS_SHOWN;
      low = q.name === 'low';
      above.setQuality(q);
      shellScale = low ? SHELL_LOW : 1;
      // a part may rebuild its shell for the new quality: the baked meshes are made afresh when next needed
      for (const f of [...farShells.values(), outdoorShell]) {
        f.reset();
        f.cell = low ? FAR_CELL_LOW : 0;
      }
      for (const part of campus) part.setQuality?.(q);
      for (const z of zones) z.setQuality?.(q);
    },
    dispose() {
      for (const part of campus) part.dispose?.();
      for (const f of farShells.values()) f.dispose();
      outdoorShell.dispose();
      above.dispose();
      for (const z of zones) z.dispose?.();
      forgetPainted();
      env.dispose();
      const seen = new Set<THREE.Material>();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh && !(o as THREE.Points).isPoints && !(o as THREE.Line).isLine) return;
        // (a tiled mesh has textures of its own for its tiles: see tiles.ts)
        if ((o as unknown as THREE.BatchedMesh).isBatchedMesh) (o as unknown as THREE.BatchedMesh).dispose();
        m.geometry?.dispose();
        for (const x of Array.isArray(m.material) ? m.material : [m.material]) {
          if (!x || seen.has(x)) continue;
          seen.add(x);
          for (const val of Object.values(x)) if ((val as THREE.Texture | null)?.isTexture) (val as THREE.Texture).dispose();
          x.dispose();
        }
      });
    },
  };
  return world;
}
