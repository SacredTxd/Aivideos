import { createBalanceRush } from './balanceRush';
import type { MiniFactory } from './types';

/** Mini-game modules by the id in MINIGAMES (src/game/data.ts). */
export const MINI_SIMS: Record<string, MiniFactory> = {
  'balance-rush': createBalanceRush,
};
