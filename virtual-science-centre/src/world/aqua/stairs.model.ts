// The stairs to the feeding platform, as numbers: how high the treads are, and the solid blocks under them.
import { CATWALK } from './layout';

/** height of the stairs over the floor at z */
export const treadAt = (z: number): number => {
  const { from, to } = CATWALK.stairs;
  return Math.min(1, Math.max(0, (z - from) / (to - from))) * CATWALK.y;
};

/** Solid blocks that keep the student out from among the pumps: each stays below the lowest tread above it. */
export const UNDER: { z0: number; z1: number; height: number }[] = ((): { z0: number; z1: number; height: number }[] => {
  const { from, to } = CATWALK.stairs;
  const out = [];
  for (let z = from + 1.6; z < to - 0.1; z += 1.25) out.push({ z0: z, z1: Math.min(z + 1.25, to), height: treadAt(z) - 0.35 });
  return out;
})();
