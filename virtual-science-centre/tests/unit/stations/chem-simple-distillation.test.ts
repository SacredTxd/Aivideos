import { describe, expect, it } from 'vitest';
import { DISTIL as D, station } from '../../../src/stations/data/chem/chem-simple-distillation';
import { DistillationModel, boilingPoint, strength } from '../../../src/stations/sims/chem/chem-simple-distillation.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

const run = (m: DistillationModel, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds * 20); i++) m.update(0.05);
};
/** Everything in its place and the water running the right way. */
const ready = (): DistillationModel => {
  const m = new DistillationModel();
  expect(m.put('chips', 'mouth')).toBeNull();
  expect(m.put('thermometer', 'mouth')).toBeNull();
  expect(m.put('condenser', 'arm')).toBeNull();
  expect(m.put('receiver', 'under')).toBeNull();
  expect(m.connectBoth('low')).toBeNull();
  return m;
};

describe('simple distillation', () => {
  it('keeps to the station schema, the brief and the house style', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.title).toBe('How do you get pure water from salt water?');
    expect(station.syllabus.map((s) => [s.code, s.topic])).toEqual([['K324', 1]]);
    expect(JSON.stringify(station)).not.toMatch(/sulph|color[^a-z]|center|[;—]/i);
  });

  it('works the number check: 12 g of salt left in 100 cm³ is 120 g/dm³', () => {
    const c = station.checks[1];
    if (c.kind !== 'number') throw new Error('the second check should be a number');
    expect(400 - 300).toBe(100);
    expect(strength(12, 100)).toBeCloseTo(c.answer, 10);
    expect(strength(12, 400)).toBeCloseTo(30, 10);
    expect(c.feedback).toContain('12 ÷ 0.100 = 120 g/dm³');
    expect(c.feedback).toContain('12 ÷ 0.400 = 30 g/dm³');
    expect(markCheck(c, '120')).toBe(true);
    expect(markCheck(c, '40')).toBe(false);
  });

  it('answers what a bulb in the liquid shows', () => {
    const c = station.checks[0];
    if (c.kind !== 'mcq') throw new Error('the first check should be multiple choice');
    expect(c.options[c.answer]).toMatch(/^Above 100 °C/);
  });

  it('works the boiling point of the salt water: 101.8 °C at first, higher as it gets stronger', () => {
    // 10 g ÷ 58.5 g/mol = 0.171 mol of salt, so 0.342 mol of ions in 0.100 kg of water: 3.42 × 0.512 = 1.75 °C
    expect(boilingPoint(0, 100)).toBe(100);
    expect(boilingPoint(D.salt, D.water)).toBeCloseTo(101.75, 2);
    expect(boilingPoint(D.salt, 50)).toBeCloseTo(103.5, 1);
    expect(boilingPoint(D.salt, 30)).toBeCloseTo(105.83, 1);
    // the salt stays dissolved to the end: 39 g dissolves in 100 g of water at 100 °C
    expect(D.salt / (D.water - D.stop)).toBeLessThan(0.39);
  });

  it('refuses a wrong place and says why', () => {
    const m = new DistillationModel();
    expect(m.put('thermometer', 'mouth')).toMatch(/boiling chips first/);
    expect(m.put('condenser', 'mouth')).toMatch(/side arm/);
    expect(m.put('receiver', 'gauze')).toMatch(/lower end of the condenser/);
    expect(m.connect('tap', 'low')).toMatch(/condenser first/);
    expect(m.light()).toMatch(/boiling chips/);
    m.put('chips', 'mouth');
    expect(m.light()).toMatch(/still open/);
    m.put('thermometer', 'mouth');
    expect(m.put('chips', 'mouth')).toMatch(/have to go in first/);
    expect(m.light()).toMatch(/no condenser/);
    m.put('condenser', 'arm');
    expect(m.light()).toMatch(/catch the drops/);
    m.put('receiver', 'under');
    expect(m.light()).toMatch(/No water is running/);
  });

  it('fills the jacket only when the tap water goes in at the lower end', () => {
    const m = ready();
    expect(m.cooled).toBe(true);
    m.connect('tap', 'high');
    expect(m.hose).toEqual({ tap: 'high', drain: 'low' });
    expect([m.running, m.cooled]).toEqual([true, false]);
    expect(m.light()).toMatch(/lower end/);
    m.connect('drain', 'high');
    expect(m.hose).toEqual({ tap: 'low', drain: 'high' });
    expect(m.light()).toBeNull();
    expect(m.connect('tap', 'high')).toMatch(/hot/);
  });

  it('reads the salt water with the bulb in it, a steady 100 °C beside the side arm, and too little above it', () => {
    const m = ready();
    expect(m.zone).toBe('liquid');
    m.light();
    run(m, 8);
    const first = m.reading;
    expect(first).toBeGreaterThan(101.5);
    run(m, 2);
    expect(m.reading).toBeGreaterThan(first);
    expect(m.good).toBe(0);
    m.shift(1);
    expect(m.zone).toBe('splash');
    m.shift(1);
    expect(m.zone).toBe('arm');
    run(m, 3);
    expect(m.reading).toBeCloseTo(100, 1);
    m.shift(1);
    expect(m.zone).toBe('above');
    expect(m.shift(1)).toBe(false);
    run(m, 1.5);
    expect(m.reading).toBeLessThan(90);
  });

  it('is solved by 50 cm³ of distillate at a steady 100 °C, with all the salt still in the flask', () => {
    const m = ready();
    m.setBulb(1);
    m.light();
    run(m, 25);
    expect(m.solved).toBe(true);
    expect(m.distilled).toBeCloseTo(D.goal, 0);
    expect(m.water + m.distilled).toBeCloseTo(D.water, 6);
    expect(m.reading).toBeCloseTo(100, 1);
    expect(m.lit).toBe(false);
  });

  it('stops before the flask boils dry, and can be filled again', () => {
    const m = ready();
    m.light();
    run(m, 40);
    expect([m.solved, m.lit, m.step]).toEqual([false, false, 'low']);
    expect(m.water).toBeCloseTo(30, 6);
    expect(m.light()).toMatch(/too little left/);
    expect(m.refill()).toBe(true);
    expect([m.water, m.distilled, m.step]).toEqual([D.water, 0, 'heat']);
  });
});
