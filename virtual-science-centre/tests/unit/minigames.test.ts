import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { closedNote, closedTag } from '../../src/game/rules';
import { MINI_SIMS } from '../../src/minigames';
import { loadStations } from '../../src/stations/registry';
import { LAYOUT } from '../../src/world/campus/layout';
import { placeOf } from '../../src/world/campus/order';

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

  it('names the station that opens it while it is closed, not "the station beside it"', () => {
    const stations = loadStations();
    // the star game's post is at the foot of the hill beside the star signs, and its own station is on top
    const stars = stations.find((s) => s.id === MINIGAMES.find((g) => g.id === 'star-names')!.requires)!;
    expect(stars.id).toBe('camp-stargazing');
    expect(closedTag(stars)).toBe('Stamp station 2 first');
    expect(closedNote(stars, placeOf(stars.hall).name, true)).toBe('First get the stamp at station 2, “Which stars are up tonight?” (Stargazers\' camp). Its ring is shining gold now.');
    expect(closedNote(stars, placeOf(stars.hall).name, false)).toBe('First get the stamp at station 2, “Which stars are up tonight?” (Stargazers\' camp). That station opens at 7 pm.');
    for (const g of MINIGAMES.filter((x) => !x.open)) {
      const s = stations.find((x) => x.id === g.requires)!;
      const note = closedNote(s, placeOf(s.hall).name, true);
      // its number, its question and its part of the museum are all there, in a note short enough for the corner of the screen
      expect(note).toContain(`station ${s.number},`);
      expect(note).toContain(`“${s.title}”`);
      expect(note).toContain(`(${placeOf(s.hall).name})`);
      expect(note.length, g.id).toBeLessThan(190);
      expect(closedTag(s).length).toBeLessThan(26);
    }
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
