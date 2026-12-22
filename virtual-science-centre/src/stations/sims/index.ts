// Simulation modules by the key a station names in its `sim` field. A station's simulation is one file,
// `src/stations/sims/<hall>/<station id>.ts`, that exports `createSim`; its key is the file's name. Other files
// in those folders (models, helpers) are left alone.
import { createSeesawSim } from './seesaw';
import type { SimFactory } from './types';

const FILES = import.meta.glob('./*/*.ts', { eager: true }) as Record<string, { createSim?: SimFactory }>;

export const SIMS: Record<string, SimFactory> = { seesaw: createSeesawSim };
for (const [path, mod] of Object.entries(FILES)) {
  if (!mod.createSim) continue;
  const key = path.slice(path.lastIndexOf('/') + 1, -3);
  if (SIMS[key]) throw new Error(`Two simulations are called ${key}`);
  SIMS[key] = mod.createSim;
}
