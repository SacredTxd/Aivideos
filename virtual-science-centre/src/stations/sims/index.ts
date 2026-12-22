import { createSeesawSim } from './seesaw';
import type { SimFactory } from './types';

/** Simulation modules by the key a station names in its `sim` field. */
export const SIMS: Record<string, SimFactory> = {
  seesaw: createSeesawSim,
};
