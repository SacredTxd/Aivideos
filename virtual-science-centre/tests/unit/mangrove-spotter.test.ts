import { describe, expect, it } from 'vitest';
import { minigames } from '../../src/game/halls/mangrove';
import { AIM, CARDS, cardOf, deal, direction, hold, pointsFor, RULES, SpotterModel } from '../../src/minigames/games/mangrove-spotter.model';

const rules = minigames.find((g) => g.id === 'mangrove-spotter')!;

describe('mangrove spotter', () => {
  it('deals the same cards for the same seed, every animal once before any comes again', () => {
    const a = deal(7).map((c) => c.kind);
    expect(deal(7).map((c) => c.kind)).toEqual(a);
    expect(deal(8).map((c) => c.kind)).not.toEqual(a);
    for (let seed = 1; seed < 60; seed++) {
      const d = deal(seed).map((c) => c.kind);
      expect(new Set(d.slice(0, CARDS.length)).size).toBe(CARDS.length);
      expect(cardOf(d[0]).points).toBe(10);
      expect(d.indexOf('viper')).toBeGreaterThanOrEqual(4);
      d.forEach((k, i) => i && expect(k).not.toBe(d[i - 1]));
    }
  });

  it('gives points for the animal, the middle and quickness, as the rules on the start card say', () => {
    const heron = cardOf('heron');
    expect(pointsFor(heron, 0, 0)).toEqual({ base: 10, centred: 5, quick: 10, total: 25 });
    expect(pointsFor(heron, 1, 10).total).toBe(10);
    expect(pointsFor(cardOf('viper'), 0.5, 5).total).toBe(25 + 3 + 5);
    expect(Math.min(...CARDS.map((c) => c.points))).toBe(10);
    expect(Math.max(...CARDS.map((c) => c.points))).toBe(25);
    expect(rules.rules.join(' ')).toContain('10 to 25 points');
    expect(rules.rules.join(' ')).toContain(`up to ${RULES.centred} more`);
    expect(rules.rules.join(' ')).toContain(`up to ${RULES.quick} more`);
    expect(rules.rules.join(' ')).toContain(`costs ${RULES.wrong} points`);
    expect(rules.seconds).toBe(RULES.seconds);
  });

  it('plays a round: right, wrong, empty and late', () => {
    const m = new SpotterModel(3);
    expect(m.shoot([{ kind: m.card.kind, off: 0 }])).toBeNull();
    m.start();
    const first = m.card;
    const other = CARDS.find((c) => c.kind !== first.kind)!;
    // the wrong animal, with nothing to lose yet
    expect(m.shoot([{ kind: other.kind, off: 0 }])).toMatchObject({ result: 'wrong', lost: 0 });
    expect(m.shoot([])).toBeNull();
    m.step(RULES.again + 0.01);
    expect(m.shoot([])).toMatchObject({ result: 'empty' });
    m.step(RULES.again + 0.01);
    // the animal on the card counts even if another is nearer the middle
    const got = m.shoot([{ kind: other.kind, off: 0.1 }, { kind: first.kind, off: 0 }]);
    expect(got).toMatchObject({ result: 'right' });
    expect(m.score).toBeGreaterThanOrEqual(first.points + RULES.centred);
    expect(m.step(RULES.next + 0.01)).toBe(true);
    expect(m.card.kind).not.toBe(first.kind);
    const before = m.score;
    const wrong = CARDS.find((c) => c.kind !== m.card.kind)!;
    m.shoot([{ kind: wrong.kind, off: 0 }]);
    expect(m.score).toBe(before - RULES.wrong);
    // a card nobody finds is taken away
    const slow = m.card.kind;
    let changed = false;
    for (let t = 0; t < RULES.patience + 3; t += 0.1) changed = m.step(0.1) || changed;
    expect(changed).toBe(true);
    expect(m.card.kind).not.toBe(slow);
    for (let t = 0; t < 80; t += 0.1) m.step(0.1);
    expect(m.phase).toBe('over');
    expect(m.shoot([{ kind: m.card.kind, off: 0 }])).toBeNull();
  });

  it('nobody can score more than the most the game allows', () => {
    // an animal every 0.9 s, each in the middle and at once
    const best = Math.max(...Array.from({ length: 40 }, (_, seed) => {
      const m = new SpotterModel(seed);
      m.start();
      while (m.phase === 'play') {
        m.shoot([{ kind: m.card.kind, off: 0 }]);
        m.step(0.05);
      }
      return m.score;
    }));
    expect(best).toBeGreaterThan(rules.medals.gold);
    // the cap on a saved score: a card has 16 points on average and at most 15 more, so 900 is a perfect picture every 2.6 s
    const mean = CARDS.reduce((t, c) => t + c.points, 0) / CARDS.length;
    expect(mean).toBe(16);
    expect((rules.seconds! / (rules.maxScore / (mean + RULES.centred + RULES.quick))).toFixed(1)).toBe('2.6');
    // gold: a picture every 9 s or so with half of each bonus
    expect(rules.medals.gold / (mean + 2.5 + 5)).toBeLessThan(rules.seconds! / 9);
  });

  it('looks west, and turns right to the north', () => {
    const [x, y, z] = direction(0, 0);
    expect(x).toBeCloseTo(-1);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(0);
    expect(direction(90, 0)[2]).toBeCloseTo(-1);
    expect(direction(0, -30)[1]).toBeCloseTo(-0.5);
    expect(hold(200, -200)).toEqual([AIM.pan, AIM.down]);
  });
});
