import { describe, expect, it } from 'vitest';
import { minigames, quests, visits } from '../../src/game/halls/chem';
import { EndPointModel, RULES, acidFor, endPoints, flowOf, pointsFor, reading, timePoints } from '../../src/minigames/games/end-point.model';
import { TITRATION } from '../../src/stations/data/chem/chem-titration';

const RULE = minigames.find((g) => g.id === 'end-point')!;
const DT = 1 / 30;
const run = (m: EndPointModel, seconds: number) => {
  for (let t = 0; t < seconds; t += DT) m.step(DT);
};

/** A player who opens the tap wide, slows down `slow` cm³ before the end-point, goes on by drops, and swirls all the time. */
function play(seed: number, slow: number, late = 0): EndPointModel {
  const m = new EndPointModel(seed, RULE.seconds!);
  m.start();
  for (let i = 0; i < RULE.seconds! / DT + 900 && !m.over; i++) {
    if (m.playing) {
      m.swirlFor(0.3);
      const left = m.end - m.added;
      if (left > slow) m.setTap(1);
      else if (left > 0.6 && !m.pink) m.setTap(0.4);
      else if (left > 1e-6) m.setTap(0.34);
      else m.setTap(0);
      if (m.pink && m.unmixed < 0.02 && m.added >= m.end + late - 1e-6) m.press();
      else if (m.pink && late) m.setTap(1);
    }
    m.step(DT);
  }
  return m;
}

describe('End point: the flasks', () => {
  it('gives the same three flasks for the same seed, and others for another', () => {
    expect(endPoints(5)).toEqual(endPoints(5));
    expect(endPoints(5)).not.toEqual(endPoints(6));
  });
  it('each needs a volume of its own that a burette can be read to and can hold', () => {
    for (let seed = 1; seed < 200; seed++) {
      const v = endPoints(seed);
      expect(v).toHaveLength(RULES.flasks);
      for (const x of v) {
        expect(x).toBeGreaterThanOrEqual(RULES.least);
        expect(x).toBeLessThanOrEqual(RULES.most);
        expect(reading(x)).toBeCloseTo(x, 9);
      }
      for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) expect(Math.abs(v[i] - v[j])).toBeGreaterThanOrEqual(RULES.apart - 1e-9);
    }
  });
  it('is the chemistry of the titration station: 1 mol of HCl to 1 mol of NaOH', () => {
    // the station: 20.00 cm³ of 0.100 mol/dm³ NaOH for 25.0 cm³ of 0.0800 mol/dm³ HCl
    expect(TITRATION.alkaliConc).toBeCloseTo(0.1, 9);
    expect(TITRATION.acidVolume).toBeCloseTo(25, 9);
    expect(acidFor(20)).toBeCloseTo(TITRATION.acidConc, 9);
    // the weakest and the strongest acid of the game, in mol/dm³
    expect(acidFor(RULES.least)).toBeCloseTo(0.048, 9);
    expect(acidFor(RULES.most)).toBeCloseTo(0.112, 9);
    expect(RULES.burette).toBe(TITRATION.burette);
  });
});

describe('End point: tap, flask and score', () => {
  it('runs faster the further the tap is open', () => {
    expect(flowOf(0)).toEqual({ stream: 0, every: 0 });
    expect(flowOf(0.1).every).toBeGreaterThan(flowOf(0.3).every);
    expect(flowOf(1).stream).toBeCloseTo(RULES.stream, 9);
    expect(flowOf(1).stream).toBeGreaterThan(flowOf(0.5).stream);
    const m = new EndPointModel(3, 120);
    m.start();
    m.setTap(1);
    run(m, 2);
    expect(m.added).toBeGreaterThan(5.8);
    expect(m.added).toBeLessThan(6.3);
  });
  it('turns pink at the end-point and not before, and a flick of the shut tap is one drop', () => {
    const m = new EndPointModel(3, 120);
    m.start();
    m.oneDrop();
    m.step(DT);
    expect(m.added).toBeCloseTo(RULES.drop, 9);
    m.added = m.mixed = m.end - 0.05;
    expect(m.pinkness).toBe(0);
    expect(m.press()).toContain('colourless');
    m.oneDrop();
    m.swirlFor(3);
    run(m, 3);
    expect(m.pink).toBe(true);
    expect(m.pinkness).toBeCloseTo(0.3, 2);
    expect(m.press()).toBeNull();
    expect(m.results[0]).toMatchObject({ over: 0, points: RULES.best });
  });
  it('asks for a swirl when the drops have not been mixed in', () => {
    const m = new EndPointModel(3, 120);
    m.start();
    m.added = m.end + 0.1;
    m.mixed = m.end - 0.2;
    expect(m.press()).toContain('Swirl');
  });
  it('gives points for closeness first, and time only when all three flasks score', () => {
    expect(pointsFor(0)).toBe(250);
    expect(pointsFor(0.1)).toBe(250);
    expect(pointsFor(0.5)).toBe(200);
    expect(pointsFor(1.1)).toBe(125);
    expect(pointsFor(2.1)).toBe(0);
    expect(timePoints(50)).toBe(150);
    expect(timePoints(119)).toBe(RULES.mostTime);
    const m = new EndPointModel(3, 120);
    m.start();
    for (let i = 0; i < 3; i++) {
      m.added = m.mixed = m.end + (i === 1 ? 5 : 0);
      m.press();
      run(m, RULES.between + 0.2);
    }
    expect(m.over).toBe(true);
    expect(m.score).toBe(500);
  });
  it('stands the clock still while a result is read', () => {
    const m = new EndPointModel(3, 120);
    m.start();
    run(m, 1);
    m.added = m.mixed = m.end;
    m.press();
    const left = m.timeLeft;
    run(m, RULES.between - 0.2);
    expect(m.timeLeft).toBe(left);
    run(m, 0.4);
    expect(m.playing).toBe(true);
    expect(m.added).toBe(0);
  });
  it('ends when the clock runs out, and keeps what was scored', () => {
    const m = new EndPointModel(3, 120);
    m.start();
    m.added = m.mixed = m.end;
    m.press();
    run(m, RULES.between + 121);
    expect(m.over).toBe(true);
    expect(m.score).toBe(250);
  });
});

describe('End point: the rules on the start card', () => {
  it('say the numbers the model uses', () => {
    const text = RULE.rules.join(' ');
    expect(text).toContain(`up to ${RULES.best} for each flask`);
    expect(text).toContain(`adds ${RULES.perSecond} points, up to ${RULES.mostTime}`);
    expect(RULE.requires).toBe('chem-titration');
    expect(RULE.maxScore).toBe(RULES.best * RULES.flasks + RULES.mostTime);
    expect(RULE.medals).toEqual({ bronze: 400, silver: 650, gold: 850 });
  });
  it('a careful player can win gold, a slow one silver, a careless one falls short of gold', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const good = play(seed, 2);
      expect(good.score, `seed ${seed}`).toBeGreaterThanOrEqual(RULE.medals.gold);
      expect(good.score).toBeLessThanOrEqual(RULE.maxScore);
      const slow = play(seed, 12);
      expect(slow.score, `slow ${seed}`).toBeGreaterThanOrEqual(RULE.medals.silver);
      const careless = play(seed, 0.5, 1);
      expect(careless.score, `careless ${seed}`).toBeLessThan(RULE.medals.gold);
    }
  });
  it('is the step of a quest', () => {
    expect(visits).toContain('mini-end-point');
    expect(quests.some((q) => q.steps.some((s) => s.targets.includes('mini-end-point')))).toBe(true);
  });
});
