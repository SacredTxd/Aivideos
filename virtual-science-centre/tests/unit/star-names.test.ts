import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { brightest, chartAt, chartOf, FIRST, keyOf, linesOf, makeRounds, MOST, NAMES, PATCHES, PATCH_REACH, PLAN, SECOND, StarGame } from '../../src/pages/star-names/sky.model';
import { CONSTELLATIONS, STARS } from '../../src/world/stars.data';

const RAD = Math.PI / 180;

describe('the charts', () => {
  it('has the right Latin name for every constellation', () => {
    for (const [abbr, [name]] of Object.entries(NAMES)) expect(name).toBe(CONSTELLATIONS[abbr][0]);
  });
  it('shows a whole figure inside the circle, whichever way it is turned', () => {
    for (const abbr of Object.keys(NAMES))
      for (const turn of [0, 130]) {
        const { stars, lines } = chartOf(abbr, turn);
        const at = new Map(stars.map((s) => [s.id, s]));
        for (const id of lines.flat()) expect(Math.hypot(at.get(id)!.x, at.get(id)!.y), abbr).toBeLessThan(0.8);
        expect(stars.length).toBeGreaterThan(12);
      }
  });
  it('keeps shapes and has north up and east to the left', () => {
    const stars = chartAt(84, 0, 20);
    const find = (ra: number, dec: number) => stars.reduce((a, b) => (Math.hypot(STARS[a.id * 4] / 100 - ra, STARS[a.id * 4 + 1] / 100 - dec) < Math.hypot(STARS[b.id * 4] / 100 - ra, STARS[b.id * 4 + 1] / 100 - dec) ? a : b));
    const betelgeuse = find(88.79, 7.41);
    const rigel = find(78.63, -8.2);
    expect(betelgeuse.y).toBeLessThan(rigel.y);
    expect(betelgeuse.x).toBeLessThan(rigel.x);
    // the true angle between them is 18.6 degrees: on the chart the same to 2 %
    const angle = Math.acos(Math.sin(7.41 * RAD) * Math.sin(-8.2 * RAD) + Math.cos(7.41 * RAD) * Math.cos(-8.2 * RAD) * Math.cos((88.79 - 78.63) * RAD)) / RAD;
    expect(angle).toBeCloseTo(18.6, 1);
    expect(Math.hypot(betelgeuse.x - rigel.x, betelgeuse.y - rigel.y) * 20).toBeGreaterThan(angle * 0.97);
    expect(Math.hypot(betelgeuse.x - rigel.x, betelgeuse.y - rigel.y) * 20).toBeLessThan(angle * 1.03);
  });
  it('names the brightest star', () => {
    expect(brightest('Ori')).toBe('Rigel');
    expect(brightest('Cru')).toBe('Acrux');
    expect(brightest('Sco')).toBe('Antares');
    expect(brightest('Leo')).toBe('Regulus');
    expect(brightest('Lyr')).toBe('Vega');
    // Alpheratz, a corner of the Square of Pegasus, belongs to Andromeda; the other two have no one star that is always the brightest
    expect(brightest('Peg')).toBe('Enif');
    expect(brightest('Ara')).toBeNull();
    expect(brightest('Cas')).toBeNull();
  });
  it('can all be seen from Singapore', () => {
    // a star rises at 1.35 degrees north if it lies less than 88.65 degrees from the equator of the sky
    for (const abbr of Object.keys(NAMES)) for (const id of linesOf(abbr).flat()) expect(Math.abs(STARS[id * 4 + 1] / 100)).toBeLessThan(88.65);
  });
  it('has enough stars to draw with in every piece of sky', () => {
    for (const [ra, dec] of PATCHES) expect(chartAt(ra, dec, PATCH_REACH).filter((s) => Math.hypot(s.x, s.y) < 1).length).toBeGreaterThan(25);
  });
});

describe('the game', () => {
  it('has eight rounds with eight different constellations and four different names', () => {
    for (let seed = 0; seed < 60; seed++) {
      const rounds = makeRounds(seed);
      expect(rounds.map((r) => r.kind)).toEqual(PLAN.map((p) => p.kind));
      expect(new Set(rounds.map((r) => r.abbr)).size).toBe(8);
      for (const r of rounds) {
        expect(NAMES[r.abbr]).toBeDefined();
        if (r.kind === 'name') {
          expect(new Set(r.choices).size).toBe(4);
          expect(r.choices).toContain(r.abbr);
        }
        // never more than a handful of lines to draw
        else expect(linesOf(r.abbr).length).toBeLessThan(10);
      }
    }
  });
  it('gives 160 points for a clean game', () => {
    const g = new StarGame(5);
    while (!g.over) {
      const r = g.round;
      if (r.kind === 'name') expect(g.name(r.abbr)).toBe(20);
      else for (const [a, b] of g.lines) g.join(b, a);
      expect(g.done).toBe(true);
      g.next();
    }
    expect(g.score).toBe(MOST);
    expect(MOST).toBe(160);
    expect(g.clean).toBe(8);
    const def = MINIGAMES.find((m) => m.id === 'star-names')!;
    expect(def.maxScore).toBe(MOST);
    expect(def.rounds).toBe(PLAN.length);
    expect(def.page).toBe('star-names');
  });
  it('takes 5 points for a wrong line but always leaves 5, halves the answer after help, and gives one try at a name', () => {
    const g = new StarGame(9);
    g.help();
    expect(g.name(g.round.abbr)).toBe(10);
    g.next();
    const [[a, b], [c]] = g.lines;
    expect(g.round.abbr).toBe('Cru');
    for (let i = 0; i < 6; i++) expect(g.join(a, c).result).toBe('wrong');
    expect(g.join(a, b).result).toBe('right');
    expect(g.join(b, a).result).toBe('again');
    expect(g.join(...(g.lines[1] as [number, number])).points).toBe(5);
    g.next();
    const wrong = g.round.choices.find((x) => x !== g.round.abbr)!;
    expect(g.name(wrong)).toBe(0);
    expect(g.name(g.round.abbr)).toBeNull();
    expect(g.score).toBe(15);
  });
  it('makes 120 names from two lists', () => {
    expect(new Set(FIRST).size * new Set(SECOND).size).toBe(120);
    expect(keyOf(7, 3)).toBe(keyOf(3, 7));
  });
});
