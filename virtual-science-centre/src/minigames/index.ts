import { createBalanceRush } from './balanceRush';
import { createLampStriker } from './lampStriker';
import { createQuickCatch } from './quickCatch';
import { createMorningClass } from './morningClass';
import type { MiniFactory } from './types';

/** A hall's own game is one file, `src/minigames/games/<id>.ts`, that exports `create`; its rules are in the hall's file in src/game/halls. */
const FILES = import.meta.glob('./games/*.ts', { eager: true }) as Record<string, { create?: MiniFactory }>;
const own = Object.entries(FILES).flatMap(([path, m]): [string, MiniFactory][] => (m.create && !path.endsWith('.model.ts') ? [[path.replace(/^.*\/|\.ts$/g, ''), m.create]] : []));

/** Mini-game modules by the id in MINIGAMES (src/game/data.ts). A game with a `page` has none here: see src/pages. */
export const MINI_SIMS: Record<string, MiniFactory> = {
  'balance-rush': createBalanceRush,
  'lamp-striker': createLampStriker,
  'quick-catch': createQuickCatch,
  baduanjin: createMorningClass,
  ...Object.fromEntries(own),
};
