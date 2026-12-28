import { describe, expect, it } from 'vitest';
import { FLUORIDE, station as fluoride } from '../../../src/stations/data/body/body-fluoride';
import { station as floss } from '../../../src/stations/data/body/body-floss';
import { station as whitening } from '../../../src/stations/data/body/body-whitening';
import { CRITICAL, FluorideModel, LEAST, PH, timesTheIons } from '../../../src/stations/sims/body/body-fluoride.model';
import { FlossModel } from '../../../src/stations/sims/body/body-floss.model';
import { NIGHTS, SHADE, STROKES, WhiteningModel, YEARS } from '../../../src/stations/sims/body/body-whitening.model';

const run = (m: { update(dt: number): void }, seconds: number): void => {
  for (let t = 0; t < seconds; t += 0.05) m.update(0.05);
};
const text = (s: typeof floss): string => [s.tryIt, ...s.explain, ...s.checks.flatMap((c) => [c.prompt, c.feedback])].join(' ');

describe('fluoride', () => {
  it('plain enamel dissolves below pH 5.5 and enamel with fluoride only below 4.5', () => {
    const m = new FluorideModel();
    m.brush();
    m.setPh(5.5);
    run(m, 1);
    expect(m.found).toEqual([null, null]);
    m.setPh(5.0);
    run(m, 1);
    expect(m.found).toEqual([CRITICAL.plain, null]);
    expect(m.mineral[0]).toBeLessThan(100);
    expect(m.mineral[1]).toBe(100);
    m.setPh(4.25);
    run(m, 1);
    expect(m.found).toEqual([CRITICAL.plain, CRITICAL.fluoride]);
    expect(m.mineral[0]).toBeLessThan(m.mineral[1]);
  });
  it('without fluoride both teeth dissolve alike', () => {
    const m = new FluorideModel();
    m.setPh(5);
    run(m, 2);
    expect(m.mineral[0]).toBe(m.mineral[1]);
    expect(m.solved).toBe(false);
  });
  it('the minerals come back near neutral, and faster with fluoride; no tooth is dissolved away', () => {
    const m = new FluorideModel();
    m.brush();
    m.setPh(PH.lowest);
    run(m, 60);
    expect(m.mineral).toEqual([LEAST, LEAST]);
    expect(m.solved).toBe(false);
    m.setPh(7);
    run(m, 5.5);
    expect(m.mineral[1]).toBeGreaterThan(m.mineral[0]);
    expect(m.solved).toBe(true);
  });
  it('the buttons go through the whole scale and stop at its ends', () => {
    const m = new FluorideModel();
    for (let i = 0; i < 30; i++) m.turn(-1);
    expect(m.ph).toBe(PH.lowest);
    for (let i = 0; i < 30; i++) m.turn(1);
    expect(m.ph).toBe(PH.neutral);
  });
  it('the numbers in the text are worked', () => {
    // one unit of pH is ten times the hydrogen ions
    expect(timesTheIons(4.5, 5.5)).toBeCloseTo(10, 9);
    const c = fluoride.checks[1];
    expect(c.kind === 'number' && c.answer).toBeCloseTo(FLUORIDE.paste * FLUORIDE.brushing * FLUORIDE.times, 9);
    expect(text(fluoride)).toContain(`${FLUORIDE.water} mg in each litre`);
    // pH 5.0, the drink in the first question, lies between the two critical values
    expect(5.0).toBeLessThan(CRITICAL.plain);
    expect(5.0).toBeGreaterThan(CRITICAL.fluoride);
  });
});

describe('whitening', () => {
  const yellow = (): WhiteningModel => {
    const m = new WhiteningModel();
    expect(m.shade).toBe(SHADE.best);
    m.tea();
    m.age(YEARS);
    return m;
  };
  it('tea and the years make a tooth darker, each by itself', () => {
    const m = new WhiteningModel();
    m.tea();
    const tea = m.shade;
    expect(tea).toBeGreaterThan(SHADE.best + 3);
    m.age(YEARS);
    expect(m.shade).toBeGreaterThan(tea + 3);
    expect(m.shade).toBeLessThanOrEqual(16);
    expect(m.stage).toBe('ways');
  });
  it('polishing takes off the film and leaves the inside', () => {
    const m = yellow();
    const before = m.shade;
    for (let i = 0; i < STROKES; i++) m.use('polish');
    expect(m.film).toBe(0);
    expect(before - m.shade).toBeCloseTo(SHADE.film, 9);
    expect(m.inside).toBe(1);
    const clean = m.shade;
    m.use('polish');
    expect(m.shade).toBe(clean);
    expect(m.nudge).toContain('inside');
  });
  it('peroxide bleaches the inside, night after night, and leaves the film and the porcelain', () => {
    const m = yellow();
    const crown = m.crown;
    m.use('gel');
    expect(m.can('polish')).toBe(false);
    run(m, NIGHTS / 5 + 0.2);
    expect(m.bleached).toBe(1);
    expect(m.film).toBe(1);
    expect(m.crown).toBe(crown);
    expect(m.solved).toBe(false);
  });
  it('is solved by all three ways, in any order, and by nothing less', () => {
    for (const order of [['polish', 'polish', 'polish', 'gel', 'cover'], ['cover', 'gel', 'polish', 'polish', 'polish'], ['gel', 'polish', 'cover', 'polish', 'polish']] as const) {
      const m = yellow();
      order.forEach((way, i) => {
        expect(m.solved, `${order.join()} at ${i}`).toBe(false);
        m.use(way);
        run(m, NIGHTS / 5 + 0.2);
      });
      expect(m.solved, order.join()).toBe(true);
      expect(Math.round(m.shade)).toBeLessThanOrEqual(3);
      expect(m.crown).toBe(SHADE.porcelain);
    }
  });
  it('the text names Singapore’s limit for peroxide', () => expect(text(whitening)).toContain('0.1%'));
});

describe('flossing', () => {
  it('a brush reaches three of the five surfaces: 60%, and 40% is left', () => {
    const m = new FlossModel();
    while (m.canBrush) m.brush();
    expect(m.percent).toBeCloseTo(60, 9);
    const c = floss.checks[0];
    expect(c.kind === 'number' && c.answer).toBeCloseTo(100 - m.percent, 9);
  });
  it('the gum suffers where plaque stays, and recovers a week after the floss', () => {
    const m = new FlossModel();
    expect(m.canWait).toBe(false);
    while (m.canBrush) m.brush();
    expect(m.floss(0)).toBe(false);
    m.wait();
    run(m, 2);
    expect(m.gum).toEqual([1, 1]);
    expect(m.suffered).toBe(true);
    expect(m.floss(0)).toBe(true);
    expect(m.bled).toBe(true);
    expect(m.canWait).toBe(false);
    m.floss(1);
    expect(m.percent).toBe(100);
    expect(m.solved).toBe(false);
    m.wait();
    run(m, 2);
    expect(m.solved).toBe(true);
    expect(m.canWait).toBe(false);
  });
});
