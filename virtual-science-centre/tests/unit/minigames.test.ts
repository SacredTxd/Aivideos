import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { MINI_SIMS } from '../../src/minigames';
import { loadStations } from '../../src/stations/registry';
import { CHALLENGE as BODY } from '../../src/world/body/layout';
import { LAYOUT } from '../../src/world/campus/layout';
import { CHALLENGE as FAIR } from '../../src/world/fair/layout';
import { CHALLENGE as TCM } from '../../src/world/tcm/layout';

describe('every mini-game', () => {
  it('has its play code and one challenge post', () => {
    const ids = MINIGAMES.map((g) => g.id).sort();
    expect(Object.keys(MINI_SIMS).sort()).toEqual(ids);
    expect([LAYOUT.challenge.id, BODY.id, FAIR.id, TCM.id].sort()).toEqual(ids);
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
