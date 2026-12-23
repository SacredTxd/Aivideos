import { describe, expect, it } from 'vitest';
import { FILTER } from '../../../src/stations/data/mangrove/mangrove-filter';
import { STILL, station } from '../../../src/stations/data/mangrove/mangrove-still';
import { DRY_SECONDS, StillModel, boilingPoint, concentration, condensed, degrees, saltMass } from '../../../src/stations/sims/mangrove/mangrove-still.model';
import { StationSchema } from '../../../src/stations/types';

const STEP = 0.05;
/** Move a model on by a number of seconds in small steps. */
function run(m: StillModel, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / STEP); i++) m.run(STEP);
}
/** Run until the flask holds no more than `left` cm³ (or the gas goes out). */
function boilTo(m: StillModel, left: number): void {
  for (let i = 0; i < 2000 && m.gas && m.left > left + 1e-9; i++) m.run(STEP);
}
/** A model with the thermometer and the hoses put the given way and the burner alight. */
function lit(bulb: 'arm' | 'liquid' = 'arm', inAt: 'lower' | 'upper' = 'lower'): StillModel {
  const m = new StillModel();
  m.setBulb(bulb);
  expect(m.connect('in', inAt)).toBe(true);
  expect(m.connect('out', inAt === 'lower' ? 'upper' : 'lower')).toBe(true);
  expect(m.turnGas()).toBe(true);
  return m;
}

describe('distillation set: the station', () => {
  it('passes the schema and is station 5 of the mangrove, Chemistry topic 1', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.id).toBe('mangrove-still');
    expect(station.hall).toBe('mangrove');
    expect(station.number).toBe(5);
    expect(station.syllabus).toEqual([expect.objectContaining({ subject: 'Chemistry', code: 'K324', topic: 1 })]);
    expect(station.sim).toBe('mangrove-still');
    expect(station.diagram).toBe('mangrove-still.svg');
  });
  it('uses the same seawater as the filter bench', () => {
    expect(STILL.salt).toBe(FILTER.salt);
    expect(STILL.salt).toBe(35);
  });
});

describe('distillation set: the salt', () => {
  it('100 cm³ of seawater at 35 g/dm³ holds 3.5 g of salt', () => {
    expect(saltMass()).toBeCloseTo(3.5, 10);
    expect(saltMass(100, 35)).toBeCloseTo(35 * 0.1, 10);
  });
  it('the same salt in less water is more concentrated: 70 g/dm³ in 50 cm³', () => {
    expect(concentration(100)).toBeCloseTo(35, 10);
    expect(concentration(50)).toBeCloseTo(70, 10);
    expect(concentration(50)).toBeCloseTo(3.5 / 0.05, 10);
    expect(concentration(STILL.cutOut)).toBeCloseTo(175, 10);
  });
  it('the explanation gives the same working', () => {
    const text = station.explain.join(' ');
    expect(text).toContain('35 g/dm³ × 0.100 dm³ = 3.5 g');
    expect(text).toContain('3.5 g ÷ 0.050 dm³ = 70 g/dm³');
  });
});

describe('distillation set: boiling points', () => {
  it('pure water boils at 100 °C and dissolved salt raises the boiling point', () => {
    expect(boilingPoint(0)).toBe(100);
    expect(boilingPoint(35)).toBeCloseTo(100.6, 10);
    expect(boilingPoint(70)).toBeCloseTo(101.2, 10);
    expect(boilingPoint(175)).toBeCloseTo(103, 10);
    expect(boilingPoint(70)).toBeGreaterThan(boilingPoint(35));
  });
  it('shows a temperature to one decimal place', () => {
    expect(degrees(100)).toBe('100.0 °C');
    expect(degrees(100.6)).toBe('100.6 °C');
    expect(degrees(30)).toBe('30.0 °C');
  });
});

describe('distillation set: setting up', () => {
  it('starts cold, with the bulb in the liquid and no hoses on', () => {
    const m = new StillModel();
    expect(m.bulb).toBe('liquid');
    expect(m.flow).toBe('none');
    expect(m.gas).toBe(false);
    expect(m.reading).toBe(STILL.room);
    expect(m.left).toBe(100);
    expect(m.solved).toBe(false);
  });
  it('will not light the burner without cooling water, and says why', () => {
    const m = new StillModel();
    expect(m.turnGas()).toBe(false);
    expect(m.whyNoGas()).toMatch(/both hoses/);
    m.connect('in', 'lower');
    expect(m.flow).toBe('none');
    expect(m.turnGas()).toBe(false);
    m.connect('out', 'upper');
    expect(m.whyNoGas()).toBe('');
    expect(m.turnGas()).toBe(true);
  });
  it('cold water in at the lower end is the right way round; at the upper end it is reversed', () => {
    const m = new StillModel();
    m.connect('in', 'lower');
    m.connect('out', 'upper');
    expect(m.flow).toBe('right');
    // pushing a hose onto the other's end makes them change places
    expect(m.connect('in', 'upper')).toBe(true);
    expect(m.hoses).toEqual({ in: 'upper', out: 'lower' });
    expect(m.flow).toBe('reversed');
  });
  it('a tap on a hose sends it to the free end, then to the other end', () => {
    const m = new StillModel();
    expect(m.nextPort('in')).toBe('upper');
    m.connect('in', m.nextPort('in'));
    expect(m.nextPort('out')).toBe('lower');
    m.connect('out', m.nextPort('out'));
    expect(m.flow).toBe('reversed');
    m.connect('in', m.nextPort('in'));
    expect(m.flow).toBe('right');
  });
  it('the hoses cannot be moved while the burner is alight', () => {
    const m = lit();
    expect(m.connect('in', 'upper')).toBe(false);
    expect(m.flow).toBe('right');
  });
  it('condenses all the vapour the right way round and 60% of it reversed', () => {
    expect(condensed('right')).toBe(1);
    expect(condensed('reversed')).toBeCloseTo(0.6, 10);
    expect(condensed('none')).toBe(0);
  });
});

describe('distillation set: distilling', () => {
  it('comes to the boil in about 4 seconds, then loses 8 cm³ a second', () => {
    const m = lit();
    run(m, 3.5);
    expect(m.boiling).toBe(false);
    expect(m.left).toBe(100);
    run(m, 1);
    expect(m.boiling).toBe(true);
    const before = m.left;
    run(m, 1);
    expect(before - m.left).toBeCloseTo(STILL.rate, 6);
  });
  it('with the bulb at the side arm the thermometer reads a steady 100 °C while water distils', () => {
    const m = lit();
    boilTo(m, 90);
    expect(degrees(m.reading)).toBe('100.0 °C');
    boilTo(m, 40);
    expect(degrees(m.reading)).toBe('100.0 °C');
    expect(m.setRight).toBe(true);
    expect(m.sawLiquid).toBe(false);
  });
  it('with the bulb in the liquid it reads the boiling seawater: above 100 °C and rising', () => {
    const m = lit('liquid');
    boilTo(m, 99);
    const early = m.reading;
    expect(early).toBeGreaterThan(100.5);
    boilTo(m, 50);
    expect(m.reading).toBeCloseTo(boilingPoint(70), 6);
    expect(degrees(m.reading)).toBe('101.2 °C');
    expect(m.reading).toBeGreaterThan(early);
    expect(m.sawLiquid).toBe(true);
    // water still distils, but the reading that counts was not taken
    expect(m.distillate).toBeCloseTo(50, 6);
    expect(m.setRight).toBe(false);
  });
  it('all the water that boils away collects as distillate when the cold water goes in at the lower end', () => {
    const m = lit();
    boilTo(m, 50);
    expect(m.left).toBeCloseTo(50, 6);
    expect(m.distillate).toBeCloseTo(50, 6);
    expect(m.steam).toBeCloseTo(0, 10);
  });
  it('reversed, 40% of the vapour escapes as steam and less distillate collects', () => {
    const m = lit('arm', 'upper');
    boilTo(m, 50);
    expect(m.distillate).toBeCloseTo(30, 6);
    expect(m.steam).toBeCloseTo(20, 6);
    expect(m.sawSteam).toBe(true);
    expect(m.setRight).toBe(false);
  });
  it('no water is made or lost: flask + distillate + steam is always 100 cm³', () => {
    for (const inAt of ['lower', 'upper'] as const) {
      const m = lit('arm', inAt);
      for (let i = 0; i < 400; i++) {
        m.run(STEP);
        expect(m.left + m.distillate + m.steam).toBeCloseTo(STILL.volume, 6);
      }
    }
  });
  it('the bench shuts off the gas with 20 cm³ left, so the flask is never boiled dry', () => {
    const m = lit();
    let shut = 0;
    for (let i = 0; i < 600; i++) if (m.run(STEP)) shut++;
    expect(shut).toBe(1);
    expect(m.gas).toBe(false);
    expect(m.cutOut).toBe(true);
    expect(m.left).toBeCloseTo(STILL.cutOut, 6);
    expect(m.distillate).toBeCloseTo(80, 6);
    expect(m.spent).toBe(true);
    // lighting it again starts with fresh seawater and an empty beaker
    expect(m.turnGas()).toBe(true);
    expect(m.left).toBe(100);
    expect(m.distillate).toBe(0);
  });
  it('the thermometer at the side arm cools when the boiling stops', () => {
    const m = lit();
    boilTo(m, 80);
    m.turnGas();
    run(m, 3);
    expect(m.reading).toBeLessThan(100);
    expect(m.reading).toBeGreaterThanOrEqual(STILL.room);
  });
});

describe('distillation set: the tests on the two liquids', () => {
  it('the probe reads 0 g/dm³ in the distillate and 70 g/dm³ in the flask when half has boiled away', () => {
    const m = lit();
    expect(m.probe('distillate')).toBe(false);
    expect(m.whyNoProbe('distillate')).toMatch(/not yet enough distillate/);
    boilTo(m, 50);
    expect(m.probe('flask')).toBe(false);
    expect(m.whyNoProbe('flask')).toMatch(/gas off/);
    m.turnGas();
    expect(m.probe('distillate')).toBe(true);
    expect(m.probed.distillate).toBe(0);
    expect(m.probe('flask')).toBe(true);
    expect(m.probed.flask).toBe(70);
    expect(m.flaskRose).toBe(true);
  });
  it('the flask reads 35 g/dm³ before any water has boiled away, which does not yet count', () => {
    const m = new StillModel();
    expect(m.probe('flask')).toBe(true);
    expect(m.probed.flask).toBe(35);
    expect(m.flaskRose).toBe(false);
  });
  it('at the cut-out the flask reads 175 g/dm³: 3.5 g in 20 cm³', () => {
    const m = lit();
    run(m, 30);
    expect(m.probe('flask')).toBe(true);
    expect(m.probed.flask).toBe(175);
    expect(m.probed.flask).toBeCloseTo(3.5 / 0.02, 6);
  });
  it('a drop dries on the warm plate in 2 seconds; the distillate needs some in the beaker first', () => {
    const m = lit();
    expect(m.drop('distillate')).toBe(false);
    expect(m.drop('sea')).toBe(true);
    expect(m.drop('sea')).toBe(false);
    run(m, DRY_SECONDS - 0.5);
    expect(m.dried('sea')).toBe(false);
    run(m, 0.6);
    expect(m.dried('sea')).toBe(true);
    boilTo(m, 90);
    expect(m.drop('distillate')).toBe(true);
    run(m, DRY_SECONDS + 0.1);
    expect(m.dried('distillate')).toBe(true);
  });
  it('is solved only with the set right, both readings taken and both drops dried', () => {
    const m = lit();
    boilTo(m, 50);
    expect(m.setRight).toBe(true);
    m.turnGas();
    m.probe('distillate');
    expect(m.solved).toBe(false);
    m.probe('flask');
    expect(m.solved).toBe(false);
    m.drop('sea');
    m.drop('distillate');
    run(m, DRY_SECONDS + 0.1);
    expect(m.solved).toBe(true);
  });
  it('is not solved with the hoses the wrong way round, whatever else is done', () => {
    const m = lit('arm', 'upper');
    boilTo(m, 50);
    m.turnGas();
    m.probe('distillate');
    m.probe('flask');
    m.drop('sea');
    m.drop('distillate');
    run(m, DRY_SECONDS + 0.1);
    expect(m.solved).toBe(false);
  });
});

describe('distillation set: the checks', () => {
  it('the mass of salt in 200 cm³ of seawater is 7.0 g', () => {
    const [number] = station.checks;
    expect(number.kind).toBe('number');
    if (number.kind !== 'number') return;
    expect(number.answer).toBeCloseTo(saltMass(200, 35), 10);
    expect(number.answer).toBeCloseTo(35 * 0.2, 10);
    expect(number.unit).toBe('g');
    expect(number.feedback).toContain('35 g/dm³ × 0.200 dm³ = 7.0 g');
  });
  it('the cold water goes in at the lower end so that the jacket stays full', () => {
    const mcq = station.checks[1];
    expect(mcq.kind).toBe('mcq');
    if (mcq.kind !== 'mcq') return;
    expect(mcq.options[mcq.answer]).toMatch(/lower end.*jacket stays full/);
    expect(mcq.options.filter((o) => /lower end/.test(o))).toHaveLength(1);
  });
});
