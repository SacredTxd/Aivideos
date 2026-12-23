import { createBalanceRush } from './balanceRush';
import { createLampStriker } from './lampStriker';
import { createQuickCatch } from './quickCatch';
import { createMorningClass } from './morningClass';
import type { MiniFactory } from './types';

/** Mini-game modules by the id in MINIGAMES (src/game/data.ts). */
export const MINI_SIMS: Record<string, MiniFactory> = {
  'balance-rush': createBalanceRush,
  'lamp-striker': createLampStriker,
  'quick-catch': createQuickCatch,
  baduanjin: createMorningClass,
};
