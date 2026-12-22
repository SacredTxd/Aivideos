// The museum: the campus and the three halls in one scene, with no doors to load behind. It builds the one
// collision mesh, decides each frame what is near enough to draw, and blends the light and air of wherever
// the student is standing.
import * as THREE from 'three';
import { damp } from '../core/math';
import type { Area, Atmosphere, CameraShot, Ctx, HallId, Host, Lamp, Quality, SeesawRig, ViewInfo, World, WorldPart, Zone } from '../core/types';
import { buildBase } from './campus/base';
import { makeMaterials } from './campus/base/materials';
import { OUTDOORS } from './campus/base/sky';
import { buildCampusExhibits } from './campus/exhibits';
import { buildGarden } from './campus/garden';
import { LAYOUT } from './campus/layout';
import { buildPlayground } from './campus/playground';
import { buildCollision } from './collision';
import type { HallCtx } from './hall';
import { buildOceanHall } from './ocean';
import { buildPlaneHall } from './plane';
import { buildRocketHall } from './rocket';

type Lod = 'full' | 'far' | 'hidden';

const inArea = (a: Area, p: THREE.Vector3): boolean =>
  p.x >= a.minX && p.x <= a.maxX && p.z >= a.minZ && p.z <= a.maxZ && (a.minY === undefined || p.y >= a.minY) && (a.maxY === undefined || p.y <= a.maxY);

/** Distance on the map from a point to the nearest of some boxes; 0 inside one. */
function distanceTo(areas: Area[], p: THREE.Vector3): number {
  let best = Infinity;
  for (const a of areas) best = Math.min(best, Math.hypot(Math.max(a.minX - p.x, 0, p.x - a.maxX), Math.max(a.minZ - p.z, 0, p.z - a.maxZ)));
  return best;
}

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
    n.sky = target.sky;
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
  const garden = buildGarden(ctx);
  const playground = buildPlayground(ctx);
  const outdoor = buildCampusExhibits(h);
  const campus: WorldPart[] = [base, garden, playground, outdoor];
  for (const p of campus) scene.add(p.object);
  // the campus's characters, rings and markers: hidden with the campus
  const campusLayer = new THREE.Group();
  campusLayer.name = 'campus-layer';
  scene.add(campusLayer);

  // the student's own character and anything else that must always be drawn
  const dynamic = new THREE.Group();
  dynamic.name = 'dynamic';
  scene.add(dynamic);

  // reflections: capture the sky and the lit campus once, from the middle of the forecourt, before the halls exist
  const env = ctx.envFromScene(scene, new THREE.Vector3(0, 2.2, 2));
  scene.environment = env;

  /* ---- the halls ---- */
  const zones: Zone[] = [buildPlaneHall(h), buildRocketHall(h), buildOceanHall(h)];
  const layers = new Map<HallId, THREE.Object3D>([['campus', campusLayer]]);
  for (const z of zones) {
    scene.add(z.object);
    z.interior.visible = false;
    const layer = new THREE.Group();
    layer.name = `${z.id}-layer`;
    z.interior.add(layer);
    layers.set(z.id, layer);
  }

  const collision = buildCollision([...campus.flatMap((p) => p.colliders ?? []), ...zones.flatMap((z) => z.colliders)]);
  scene.add(collision);

  let lod: Lod = 'full';
  const setLod = (next: Lod) => {
    lod = next;
    base.object.visible = next !== 'hidden';
    base.setLod(next === 'full' ? 'full' : 'far');
    garden.object.visible = playground.object.visible = outdoor.object.visible = campusLayer.visible = next === 'full';
  };

  const air = new Air();
  const target: Atmosphere = { ...OUTDOORS };
  const L = LAYOUT;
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
    spawn: { ...L.spawn },
    exposure: 1,
    bloom: { strength: 0.35, threshold: 1.1 },
    zones,
    current: null,
    rigs,
    shots,
    npcs: [...L.npcs.map((n) => ({ id: n.id, name: n.name, role: n.role, position: v(n.x, n.z), yaw: n.yaw, hall: 'campus' as const })), ...zones.flatMap((z) => z.npcs.map((n) => ({ ...n, hall: z.id })))],
    finds: [...L.herbs.map((f) => ({ id: f.id, name: f.name, position: v(f.x, f.z) })), ...zones.flatMap((z) => z.finds ?? [])],
    visits: zones.map((z) => ({ id: z.id, name: z.name, position: v(z.entrance.x, z.entrance.z) })),
    interactables: zones.flatMap((z) => z.interactables ?? []),
    dynamic,
    layer: (hall) => layers.get(hall) ?? dynamic,
    minigames: [{ id: L.challenge.id, position: v(L.challenge.x, L.challenge.z) }],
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
      world.current = cur;
      for (const z of zones) {
        const d = z === cur ? 0 : distanceTo(z.inside, p);
        const within = z.showWithin ?? 34;
        if (z.interior.visible ? d > within + 4 : d < within) z.interior.visible = !z.interior.visible;
      }
      const want: Lod = cur ? (typeof cur.campus === 'function' ? cur.campus(view) : cur.campus) : 'full';
      if (want !== lod) setLod(want);
      for (const z of zones) z.shell.visible = z === cur || lod !== 'hidden';

      // light and air
      Object.assign(target, OUTDOORS, cur?.atmosphere?.(view) ?? null);
      const now = air.step(target, dt);
      base.sky.apply(now);
      base.sky.follow(p);
      world.exposure = now.exposure;

      if (lod !== 'hidden') for (const part of campus) if (part.object.visible) part.update?.(dt, t, view);
      for (const z of zones) z.update?.(dt, t, view);
    },
    setQuality(q: Quality) {
      for (const part of campus) part.setQuality?.(q);
      for (const z of zones) z.setQuality?.(q);
    },
    dispose() {
      for (const part of campus) part.dispose?.();
      for (const z of zones) z.dispose?.();
      env.dispose();
      const seen = new Set<THREE.Material>();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh && !(o as THREE.Points).isPoints && !(o as THREE.Line).isLine) return;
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
