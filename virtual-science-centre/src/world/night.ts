// What changes in the museum when it gets dark: lamp heads, lit windows and signs come on, and the lamp-posts nearest
// the student light the ground. (Where the Sun, the Moon and the stars stand is worked out in daylight.ts.)
import * as THREE from 'three';
import type { Lamp } from '../core/types';
import { clamp } from '../core/math';

/** 0 by day, 1 at night: a shared uniform for shaders that need it, and a number for anything else */
export const NIGHT = { value: 0 };

interface Glow {
  material: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
  day: number;
  night: number;
}
let glows: Glow[] = [];

/**
 * A material that is lit from within at night: a lamp head, a window, a sign. For a standard material the strengths
 * are its emissive intensity, by day and at night (give it an emissive colour); for a basic one, its brightness.
 */
export function glowAtNight<T extends THREE.MeshStandardMaterial | THREE.MeshBasicMaterial>(material: T, day: number, night: number): T {
  glows.push({ material, day, night });
  // such a surface must not be baked into a part's far-off stand-in, which has no light of its own (see far.ts)
  material.userData.glows = true;
  set(glows[glows.length - 1], NIGHT.value);
  return material;
}
const set = (g: Glow, night: number): void => {
  const v = g.day + (g.night - g.day) * night;
  if ('emissiveIntensity' in g.material) g.material.emissiveIntensity = v;
  else g.material.color.setScalar(v);
};

export function setNight(night: number): void {
  if (night === NIGHT.value) return;
  NIGHT.value = night;
  for (const g of glows) set(g, night);
}
/** The world has been taken down: its materials are gone. */
export function forgetGlows(): void {
  glows = [];
}

/** a lamp-post's light on the ground */
const POST = { colour: 0xffd9a0, intensity: 26, distance: 17 };
/** the light of the next lamp over fades out across this many metres, so none appears or goes with a jump */
const EASE = 5;

/**
 * There are three lamps to lend, and many lamp-posts: the three nearest the student get them. Each keeps its place
 * among the three while it is one of them, and its light has faded to nothing by the time another post takes over.
 */
export class LampPosts {
  private readonly slots: (THREE.Vector3 | null)[] = [null, null, null];
  constructor(private readonly posts: THREE.Vector3[]) {}

  /** The lamps for a student at `at`: none by day. */
  near(at: THREE.Vector3, night: number, out: Lamp[]): Lamp[] {
    if (night <= 0.01 || !this.posts.length) return out;
    const by = this.posts.map((p) => ({ p, d: Math.hypot(p.x - at.x, p.z - at.z) })).sort((a, b) => a.d - b.d);
    const chosen = by.slice(0, 3);
    const next = by[3]?.d ?? Infinity;
    for (let i = 0; i < 3; i++) if (this.slots[i] && !chosen.some((c) => c.p === this.slots[i])) this.slots[i] = null;
    for (const c of chosen) if (!this.slots.includes(c.p)) this.slots[this.slots.indexOf(null)] = c.p;
    for (const slot of this.slots) {
      const c = chosen.find((x) => x.p === slot);
      if (!c) continue;
      const k = night * clamp((next - c.d) / EASE, 0, 1) * clamp((44 - c.d) / 12, 0, 1);
      out.push({ position: [c.p.x, c.p.y, c.p.z], colour: POST.colour, intensity: POST.intensity * k, distance: POST.distance });
    }
    return out;
  }
}
