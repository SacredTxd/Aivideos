// The storyteller's corner at the campfire: the Chinese years and their animals, the twelve signs, the tarot deck and
// what it says about itself.
import { describe, expect, it } from 'vitest';
import { QUESTS, VISITS } from '../../src/game/data';
import { ART } from '../../src/pages/fireside/tarot.art';
import { DECK, HEDGES, marked, PLACES, Reading, RENAMED, shuffled, WAYS, WHY } from '../../src/pages/fireside/tarot.model';
import { ANIMALS, animalOf, dayOf, daysOf, elementOf, FACTS, lastDay, newYear, pairOf, ROUND, SAME_DAYS, signOn, starsOn, YEARS, ZODIAC } from '../../src/pages/fireside/zodiacs.model';
import { ANCHORS, ANIMAL_WHEEL, AREA, FIRE, HUT, KEEPER, PALMS, SIGN_WHEEL, TELLER, TENT } from '../../src/world/beach/layout';

const MONTHS = ['January', 'February'];
const text = [...ANIMALS.map((a) => a.race), ...FACTS.flatMap((f) => [f.head, f.text]), ...ZODIAC.flatMap((z) => [z.meaning, z.tale]), ...DECK.flatMap((c) => [c.name, c.word, ...c.says]), ...Object.values(WHY)];

describe('the twelve animals', () => {
  it('begins every year of the wheel on the first day of the Chinese calendar', () => {
    const f = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
    const isFirst = (y: number, m: number, d: number): boolean => {
      const p = f.formatToParts(new Date(Date.UTC(y, m, d)));
      return p.find((x) => x.type === 'month')!.value === '1' && p.find((x) => x.type === 'day')!.value === '1';
    };
    // in three years the new moon comes within ten minutes of midnight in China, and the library, which works with rounded
    // figures, is a day out: these are the dates of the Hong Kong Observatory and of the public holidays
    const close: Record<number, string> = { 1954: '3 February', 2027: '6 February', 2030: '3 February' };
    for (let y = YEARS.from; y <= YEARS.to + 1; y++) {
      const [d, m] = newYear(y).split(' ');
      if (close[y]) expect(newYear(y)).toBe(close[y]);
      else expect(isFirst(y, MONTHS.indexOf(m), Number(d)), `${y}: ${newYear(y)}`).toBe(true);
      // and the last day of a year is the one before the next year
      if (y === YEARS.from) continue;
      const [ld, lm] = lastDay(y - 1).split(' ');
      expect(Date.UTC(y, MONTHS.indexOf(m), Number(d)) - Date.UTC(y, MONTHS.indexOf(lm), Number(ld)), `${y - 1}: to ${lastDay(y - 1)}`).toBe(86_400_000);
    }
    // three that everybody can look up
    expect([newYear(2012), newYear(2024), newYear(2026)]).toEqual(['23 January', '10 February', '17 February']);
  });

  it('gives each year its animal, its element and its two characters', () => {
    expect([2020, 2024, 2025, 2026, 2012].map((y) => ANIMALS[animalOf(y)].name)).toEqual(['Rat', 'Dragon', 'Snake', 'Horse', 'Dragon']);
    expect([2024, 2025, 2026, 2020, 2022, 2028].map((y) => elementOf(y)[0])).toEqual(['Wood', 'Wood', 'Fire', 'Metal', 'Water', 'Earth']);
    expect([1984, 2024, 2026, 1911].map(pairOf)).toEqual(['甲子', '甲辰', '丙午', '辛亥']);
    // sixty pairs, then the first again
    expect(new Set(Array.from({ length: ROUND }, (_, i) => pairOf(1984 + i))).size).toBe(60);
    expect(pairOf(1984 + ROUND)).toBe('甲子');
  });
});

describe('the twelve signs', () => {
  it('has the days that horoscopes give, to within a day', () => {
    expect(daysOf(0)).toMatch(/^(20|21) March to (19|20) April$/);
    expect(daysOf(9)).toMatch(/^(21|22) December to (19|20) January$/);
    expect(ZODIAC[signOn(dayOf(1, 8))].name).toBe('Leo');
    let days = 0;
    for (let d = 0; d < 365; d++) days += signOn(d) >= 0 && signOn(d) < 12 ? 1 : 0;
    expect(days).toBe(365);
  });
  it('shows where the Sun really stands, which is seldom in front of the stars of the sign', () => {
    expect(starsOn(dayOf(1, 8))).toBe('Cancer');
    expect(starsOn(dayOf(5, 12))).toBe('Ophiuchus');
    expect(SAME_DAYS).toBeGreaterThan(20);
    expect(SAME_DAYS).toBeLessThan(80);
  });
});

describe('the tarot table', () => {
  it('has 22 cards, each with a picture and three different lines, and none that frightens', () => {
    expect(DECK).toHaveLength(22);
    expect(new Set(DECK.map((c) => c.id)).size).toBe(22);
    expect(Object.keys(ART).sort()).toEqual(DECK.map((c) => c.id).sort());
    expect(new Set(DECK.flatMap((c) => c.says)).size).toBe(66);
    for (const id of Object.keys(RENAMED)) expect(DECK.some((c) => c.id === id)).toBe(true);
    for (const t of DECK.flatMap((c) => [c.name, c.word, ...c.says])) {
      expect(t, t).not.toMatch(/\b(die|dies|death|dead|devil|hang(ed)?|ill|illness|doom|curse)\b/i);
      expect(t.length, t).toBeLessThanOrEqual(90);
    }
  });

  it('draws three different cards by chance, every card as often as another', () => {
    const count = new Map<string, number>();
    const rounds = 4000;
    for (let s = 0; s < rounds; s++) {
      const g = new Reading(s * 7919 + 13);
      expect(g.draw(0) && g.draw(7) && g.draw(21)).toBe(true);
      expect(g.draw(3)).toBe(false);
      for (const { card } of g.lines) count.set(card.id, (count.get(card.id) ?? 0) + 1);
    }
    const even = (rounds * 3) / 22;
    for (const c of DECK) expect(Math.abs((count.get(c.id) ?? 0) - even) / even, c.id).toBeLessThan(0.15);
    expect([...shuffled(5)].map((c) => c.id).sort()).toEqual(DECK.map((c) => c.id).sort());
    const g = new Reading(1);
    expect([g.draw(4), g.draw(4)]).toEqual([true, false]);
    expect(g.lines[0].place).toBe(PLACES[0]);
  });

  it('tells how the trick works, with figures that are right', () => {
    expect(WAYS).toBe(9240);
    expect(WHY.chance).toContain('9,240');
    expect(WHY.study).toContain('1948');
    expect(WHY.study).toContain('39 students');
    // most lines hold a word that the page can mark, and marking loses nothing
    const lines = DECK.flatMap((c) => c.says);
    for (const l of lines) expect(marked(l).map((p) => p.text).join('')).toBe(l);
    expect(lines.filter((l) => marked(l).some((p) => p.mark)).length / lines.length).toBeGreaterThan(0.6);
    for (const w of HEDGES) expect(lines.some((l) => l.toLowerCase().includes(w)), w).toBe(true);
  });
});

describe('the storyteller’s corner', () => {
  it('keeps to the house style', () => {
    for (const t of text) {
      expect(t, t).not.toMatch(/[;—–!]/);
      expect(t, t).not.toMatch(/color\b|center\b|behavior|program\b/i);
    }
  });

  it('has its visits in the lists, and a quest that asks for all of them', () => {
    const q = QUESTS.find((x) => x.id === 'beach-fireside-tales')!;
    const asked = q.steps.filter((s) => s.kind === 'visit').flatMap((s) => s.targets);
    expect(asked).toEqual(['beach-animals', 'beach-signs', 'beach-tarot', 'beach-tarot-why']);
    for (const id of asked) expect(VISITS, id).toContain(id);
  });

  it('stands clear of the fire’s ring, the hut, the palms and the keeper', () => {
    const spots = [[TENT.x, TENT.z, TENT.half + 0.2], [ANIMAL_WHEEL.x, ANIMAL_WHEEL.z, 0.8], [SIGN_WHEEL.x, SIGN_WHEEL.z, 0.8], [TELLER.x, TELLER.z, 0.3]] as const;
    for (const [x, z, r] of spots) {
      expect(x + r).toBeLessThan(AREA.maxX - 0.5);
      expect(Math.hypot(x - FIRE.x, z - FIRE.z) - r).toBeGreaterThan(FIRE.circle + 0.2);
      expect(Math.hypot(x - KEEPER.x, z - KEEPER.z) - r).toBeGreaterThan(1.2);
      expect(Math.max(Math.abs(x - HUT.x) - 1.6, Math.abs(z - HUT.z) - 2.1) - r).toBeGreaterThan(0.3);
      for (const [px, pz] of PALMS) expect(Math.hypot(x - px, z - pz) - r).toBeGreaterThan(0.5);
      for (const a of Object.values(ANCHORS)) expect(Math.hypot(x - a.x, z - a.z) - r).toBeGreaterThan(6);
    }
  });
});
