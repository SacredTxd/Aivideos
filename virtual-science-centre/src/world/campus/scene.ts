// The campus: puts the parts together into one hall, builds the collision mesh and the reflection map,
// and passes each frame and each quality change on to the parts.
import * as THREE from 'three';
import type { CampusHall, Ctx, Quality, ViewInfo, WorldPart } from '../../core/types';
import { buildCollision } from '../collision';
import { buildBase } from './base';
import { buildGarden } from './garden';
import { LAYOUT } from './layout';
import { buildPlayground } from './playground';

export function buildCampus(ctx: Ctx): CampusHall {
  const scene = new THREE.Scene();
  const L = LAYOUT;
  const base = buildBase(ctx, scene);
  const garden = buildGarden(ctx);
  const playground = buildPlayground(ctx);
  const parts: WorldPart[] = [base, garden, playground];
  for (const p of parts) scene.add(p.object);

  // characters, rings and anything else that moves is added here by the game
  const dynamic = new THREE.Group();
  dynamic.name = 'dynamic';
  scene.add(dynamic);

  const collision = buildCollision(parts.flatMap((p) => p.colliders ?? []));
  scene.add(collision);

  // reflections: capture the sky and the lit scene once, from the middle of the forecourt
  let env: THREE.Texture | null = null;
  const refreshEnv = () => {
    env?.dispose();
    scene.environment = null;
    env = ctx.envFromScene(scene, new THREE.Vector3(0, 2.2, 2));
    scene.environment = env;
  };
  refreshEnv();

  const v = (x: number, z: number) => new THREE.Vector3(x, 0, z);
  return {
    id: 'campus',
    scene,
    collision,
    spawn: { ...L.spawn },
    exposure: 1,
    bloom: { strength: 0.35, threshold: 1.1 },
    seesaw: playground.seesaw,
    seesawShot: { position: new THREE.Vector3(...L.seesawShot.position), target: new THREE.Vector3(...L.seesawShot.target), fov: L.seesawShot.fov },
    npcs: L.npcs.map((n) => ({ id: n.id, name: n.name, role: n.role, position: v(n.x, n.z), yaw: n.yaw })),
    herbs: L.herbs.map((h) => ({ id: h.id, name: h.name, position: v(h.x, h.z) })),
    gateways: L.gateways.map((g) => ({ id: g.id, name: g.name, position: v(g.x, g.z) })),
    dynamic,
    minigames: [{ id: L.challenge.id, position: v(L.challenge.x, L.challenge.z) }],
    leaderboard: v(L.leaderboard.x, L.leaderboard.z),
    update(dt: number, t: number, view: ViewInfo) {
      for (const p of parts) p.update?.(dt, t, view);
    },
    setQuality(q: Quality) {
      for (const p of parts) p.setQuality?.(q);
    },
    dispose() {
      for (const p of parts) p.dispose?.();
      env?.dispose();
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
}
