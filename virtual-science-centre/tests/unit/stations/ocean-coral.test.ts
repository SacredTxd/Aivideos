import { describe, expect, it } from 'vitest';
import { REEF, station } from '../../../src/stations/data/ocean/ocean-coral';
import { CoralModel, STATE_TEXT, foodRate, percentText, settleTemp, stepTemp, stressRate, tempText, tooWarm } from '../../../src/stations/sims/ocean/ocean-coral.model';
import { StationSchema } from '../../../src/stations/types';

/** a model held at one temperature: both valves shut, so the tank stays as it is */
const heldAt = (temp: number): CoralModel => {
  const m = new CoralModel();
  m.temp = temp;
  return m;
};
const run = (m: CoralModel, weeks: number, step = 0.01): void => {
  for (let i = 0; i < Math.round(weeks / step); i++) m.advance(step);
};

describe('coral reef tank', () => {
  it('keeps to the station schema and the brief', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.number).toBe(9);
    expect(station.explain[0]).toMatch(/algae living in its tissues/);
    expect(station.explain[3]).toMatch(/are a model/);
    // too warm means 1 °C or more above the usual summer maximum
    expect(REEF.usualMax + REEF.margin).toBe(30);
    expect(REEF.start).toBeLessThan(REEF.usualMax);
  });
  it('mixes the two supplies: the tank settles at their weighted mean', () => {
    expect(settleTemp(28, 1, 0)).toBe(32);
    expect(settleTemp(28, 0, 1)).toBe(26);
    expect(settleTemp(28, 1, 1)).toBe(29);
    expect(settleTemp(28, 0.5, 0.5)).toBe(29);
    expect(settleTemp(28, 0.75, 0.25)).toBeCloseTo(30.5, 10);
    // both valves shut: nothing flows, so the temperature stays
    expect(settleTemp(30.4, 0, 0)).toBe(30.4);
    expect(stepTemp(30.4, 0, 0, 5)).toBe(30.4);
  });
  it('warms towards the warm supply: 30.5 °C after 2 weeks, and too warm after 1.4 weeks', () => {
    expect(stepTemp(28, 1, 0, 2)).toBeCloseTo(32 - 4 / Math.E, 10);
    expect(stepTemp(28, 1, 0, 2)).toBeCloseTo(30.53, 2);
    expect(stepTemp(28, 1, 0, 2 * Math.log(2))).toBeCloseTo(30, 10);
    expect(2 * Math.log(2)).toBeCloseTo(1.39, 2);
    // a valve half open takes twice as long
    expect(stepTemp(28, 0.5, 0, 4)).toBeCloseTo(stepTemp(28, 1, 0, 2), 10);
    // and the tank never passes the supply's temperature
    expect(stepTemp(28, 1, 0, 100)).toBeCloseTo(32, 6);
    expect(stepTemp(32, 0, 1, 100)).toBeCloseTo(26, 6);
  });
  it('heat stress builds only when the water is 1 °C or more above the usual summer maximum', () => {
    expect(tooWarm(29.9)).toBe(false);
    expect(tooWarm(30)).toBe(true);
    expect(stressRate(28)).toBe(0);
    expect(stressRate(29.9)).toBe(0);
    expect(stressRate(30)).toBe(1);
    expect(stressRate(31)).toBe(2);
    expect(stressRate(32)).toBe(3);
  });
  it('at 31 °C the coral starts to bleach after 2 weeks and is bleached after 3.6 weeks', () => {
    const m = heldAt(31);
    run(m, 1.9);
    expect(m.stress).toBeCloseTo(3.8, 6);
    expect(m.algae).toBe(1);
    expect(m.state).toBe('warm');
    run(m, 0.2);
    expect(m.state).toBe('bleaching');
    // from 4 °C-weeks on it loses 0.25 x 2 = half its algae each week: down to 20% takes 1.6 weeks more
    run(m, 1.5);
    expect(m.weeks).toBeCloseTo(3.6, 6);
    expect(m.algae).toBeCloseTo(0.2, 1);
    expect(m.step).toBe(1);
    expect(m.message).toMatch(/has bleached/);
  });
  it('at 30 °C, just 1 °C above the usual maximum, bleaching takes weeks longer: it starts after 4 weeks', () => {
    const m = heldAt(30);
    run(m, 3.9);
    expect(m.algae).toBe(1);
    run(m, 1.2);
    expect(m.algae).toBeLessThan(1);
    expect(m.algae).toBeGreaterThan(0.6);
  });
  it('at 29.5 °C, above the usual maximum but not by 1 °C, the coral stays healthy', () => {
    const m = heldAt(29.5);
    run(m, 40);
    expect(m.stress).toBe(0);
    expect(m.algae).toBe(1);
    expect(m.food).toBe(1);
    expect(m.state).toBe('healthy');
  });
  it('the food store: a coral with no algae lasts 8 weeks, and one with half its algae holds steady', () => {
    expect(foodRate(0)).toBeCloseTo(-1 / 8, 10);
    expect(foodRate(1)).toBeCloseTo(1 / 8, 10);
    expect(foodRate(0.5)).toBe(0);
    expect(1 / -foodRate(0)).toBe(REEF.starveWeeks);
  });
  it('left too warm for too long, the coral starves, and a new one starts afresh', () => {
    const m = heldAt(32);
    run(m, 30);
    expect(m.dead).toBe(true);
    expect(m.state).toBe('dead');
    expect(m.lost).toBe(1);
    expect(m.solved).toBe(false);
    expect(m.message).toMatch(/starved/);
    // at 32 °C: 4 °C-weeks after 1.33 weeks, no algae 1.33 weeks later, and the store runs out about 8 weeks after that
    expect(m.weeks).toBeGreaterThan(9);
    expect(m.weeks).toBeLessThan(12);
    // cooling a dead coral does nothing
    m.temp = 27;
    run(m, 20);
    expect(m.algae).toBe(0);
    expect(m.dead).toBe(true);
    m.renew();
    expect(m.dead).toBe(false);
    expect(m.temp).toBe(REEF.start);
    expect(m.algae).toBe(1);
    expect(m.food).toBe(1);
    expect(m.step).toBe(0);
  });
  it('cooled in time, the algae return over weeks and the coral recovers', () => {
    const m = heldAt(31);
    run(m, 3.7);
    expect(m.step).toBe(1);
    const left = m.algae;
    m.temp = 28;
    run(m, 2);
    // the algae come back at one-eighth of the full amount each week
    expect(m.algae).toBeCloseTo(left + 2 / REEF.regrowWeeks, 6);
    expect(m.state).toBe('recovering');
    expect(m.solved).toBe(false);
    run(m, 4);
    expect(m.solved).toBe(true);
    expect(m.algae).toBeGreaterThanOrEqual(REEF.recovered);
    expect(m.dead).toBe(false);
    expect(m.message).toMatch(/cooled the water in time/);
  });
  it('by the wheels: one turn opens a valve fully, and it stops at shut and at fully open', () => {
    const m = new CoralModel();
    m.turnValve('warm', 0.25);
    expect(m.warm).toBe(0.25);
    m.turnValve('warm', 2);
    expect(m.warm).toBe(1);
    m.turnValve('warm', -5);
    expect(m.warm).toBe(0);
    m.turnValve('cool', 0.5);
    expect(m.cool).toBe(0.5);
  });
  it('by the buttons alone: warm until it bleaches, then shut the warm inlet and open the cool one', () => {
    for (const dt of [0.05, 1 / 15]) {
      const m = new CoralModel();
      const play = (seconds: number) => {
        for (let i = 0; i < seconds / dt; i++) m.update(dt);
      };
      m.toggle('warm');
      play(1.2);
      expect(m.warm).toBe(1);
      let waited = 0;
      while (m.step === 0 && waited < 60) {
        play(0.5);
        waited += 0.5;
      }
      expect(m.step).toBe(1);
      // about four and a half weeks, at 1.5 s a week
      expect(waited).toBeGreaterThan(4);
      expect(waited).toBeLessThan(9);
      m.toggle('warm');
      m.toggle('cool');
      play(1.2);
      expect(m.warm).toBe(0);
      expect(m.cool).toBe(1);
      play(16);
      expect(m.dead).toBe(false);
      expect(m.solved).toBe(true);
      expect(m.temp).toBeLessThan(27);
    }
  });
  it('a button pressed twice in a row changes its mind', () => {
    const m = new CoralModel();
    m.toggle('cool');
    m.toggle('cool');
    for (let i = 0; i < 40; i++) m.update(0.05);
    expect(m.cool).toBe(0);
  });
  it('keeps every message short enough for its tile, and writes figures the way the screen shows them', () => {
    const m = heldAt(32);
    const seen = new Set<string>();
    for (let i = 0; i < 3000; i++) {
      m.advance(0.01);
      if (m.step === 1 && !m.dead && m.algae < 0.05 && m.weeks < 5) m.temp = 32;
      seen.add(m.message);
    }
    m.renew();
    seen.add(m.message);
    for (const text of seen) expect(text.length).toBeLessThanOrEqual(100);
    for (const text of Object.values(STATE_TEXT)) expect(text.length).toBeLessThanOrEqual(46);
    expect(tempText(30.56)).toBe('30.6 °C');
    expect(percentText(0.637)).toBe('64%');
  });
});
