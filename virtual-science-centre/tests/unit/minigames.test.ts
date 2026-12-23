import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { MINI_SIMS } from '../../src/minigames';
import { loadStations } from '../../src/stations/registry';
import { LAYOUT } from '../../src/world/campus/layout';

/** a challenge post stands wherever a layout exports a spot (or a list of spots) that carries a mini-game's id */
const LAYOUTS = import.meta.glob<Record<string, unknown>>('../../src/world/*/layout.ts', { eager: true });
const games = new Set(MINIGAMES.map((g) => g.id));
function posts(value: unknown, depth = 0): string[] {
  if (!value || typeof value !== 'object' || depth > 2) return [];
  const spot = value as { id?: unknown; x?: unknown; z?: unknown };
  if (typeof spot.id === 'string' && typeof spot.x === 'number' && typeof spot.z === 'number') return games.has(spot.id) ? [spot.id] : [];
  return Object.values(value).flatMap((v) => posts(v, depth + 1));
}

describe('every mini-game', () => {
  it('has its play code and one challenge post', () => {
    const ids = MINIGAMES.map((g) => g.id).sort();
    // a game on a page has its code in src/pages instead
    expect([...Object.keys(MINI_SIMS), ...MINIGAMES.filter((g) => g.page).map((g) => g.id)].sort()).toEqual(ids);
    const standing = [...posts(LAYOUT), ...Object.entries(LAYOUTS).filter(([path]) => !path.includes('/campus/')).flatMap(([, layout]) => posts(layout))];
    expect(standing.sort()).toEqual(ids);
  });

  it('opens with a station that exists', () => {
    const stations = new Set(loadStations().map((s) => s.id));
    for (const g of MINIGAMES) expect(stations.has(g.requires), g.requires).toBe(true);
  });

  it('says how it is played, and its medals can be reached', () => {
    for (const g of MINIGAMES) {
      expect(g.rules.length).toBeGreaterThan(1);
      expect(g.medals.bronze).toBeLessThan(g.medals.silver);
      expect(g.medals.silver).toBeLessThan(g.medals.gold);
      expect(g.medals.gold).toBeLessThan(g.maxScore);
      // a clock or a set number of rounds, never neither
      expect(g.seconds !== null || !!g.rounds).toBe(true);
    }
  });
});
