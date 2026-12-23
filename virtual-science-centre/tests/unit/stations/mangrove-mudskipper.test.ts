import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/mangrove/mangrove-mudskipper';
import { CARDS, KINDS, mouthfulsFor, NEST, oxygenIn, SKIN, SkipperBench, STEPS, type Kind } from '../../../src/stations/sims/mangrove/mangrove-mudskipper.model';

const stroke = (m: SkipperBench): void => {
  for (let i = 1; i <= 10; i++) m.fins(i / 10);
  for (let i = 9; i >= 0; i--) m.fins(i / 10);
};
const findAll = (m: SkipperBench): void => {
  for (let i = 0; i < STEPS; i++) stroke(m);
  m.blink();
  m.gill();
  m.roll();
  for (let i = 0; i < NEST.trips; i++) {
    m.gulp();
    m.give();
  }
};

describe('moving on the fins', () => {
  it('goes forward only while the fins swing back, and reaches the puddle in four strokes', () => {
    const m = new SkipperBench();
    m.fins(1);
    expect(m.along).toBeCloseTo(1 / STEPS);
    m.fins(0);
    expect(m.along).toBeCloseTo(1 / STEPS);
    expect(m.found.has('fins')).toBe(true);
    expect(m.roll()).toBe(false);
    for (let i = 0; i < STEPS - 1; i++) stroke(m);
    expect(m.along).toBe(1);
    expect(m.atPuddle).toBe(true);
  });
});

describe('the skin', () => {
  it('dries on land and is wet again after a roll', () => {
    const m = new SkipperBench();
    m.tick(10);
    expect(m.wet).toBeCloseTo(SKIN.start - 10 / 45);
    m.tick(1000);
    expect(m.wet).toBe(SKIN.least);
    m.along = 1;
    expect(m.roll()).toBe(true);
    expect(m.wet).toBe(1);
    expect(m.found.has('skin') && m.found.has('roll')).toBe(true);
  });
});

describe('air for the eggs', () => {
  it('three mouthfuls bring the 6.3 cm³ of oxygen of the check', () => {
    expect(oxygenIn(1)).toBeCloseTo(2.1);
    expect(oxygenIn(3)).toBeCloseTo(NEST.use);
    expect(mouthfulsFor(6.3)).toBeCloseTo(3);
    const c = station.checks[1];
    expect(c.kind === 'number' && c.answer).toBeCloseTo(mouthfulsFor(NEST.use));
    expect(NEST.trips).toBe(3);
  });
  it('counts a trip only when there is a mouthful to give', () => {
    const m = new SkipperBench();
    expect(m.give()).toBe(false);
    expect(m.gulp()).toBe(true);
    expect(m.gulp()).toBe(false);
    expect(m.give()).toBe(true);
    expect(m.trips).toBe(1);
    expect(m.found.has('air')).toBe(false);
    const before = m.pocket;
    m.gulp();
    m.give();
    m.gulp();
    m.give();
    expect(m.pocket).toBeGreaterThan(before);
    expect(m.pocket).toBeCloseTo(1);
    expect(m.found.has('air')).toBe(true);
  });
});

describe('the cards', () => {
  it('sort into parts of the body, things it does and processes inside it', () => {
    const of = (k: Kind): string[] => CARDS.filter((c) => c.kind === k).map((c) => c.id);
    expect(of('structure')).toEqual(['fins', 'eyes', 'gills']);
    expect(of('behaviour')).toEqual(['roll', 'air']);
    expect(of('process')).toEqual(['skin']);
  });
  it('a card must be found first, a wrong column is explained, and all six solve the bench', () => {
    const m = new SkipperBench();
    expect(m.place('fins', 'structure')).toBe(false);
    findAll(m);
    expect(m.allFound).toBe(true);
    expect(m.place('fins', 'behaviour')).toBe(false);
    expect(m.wrong).toEqual({ id: 'fins', kind: 'behaviour' });
    for (const c of CARDS) {
      expect(m.next?.id).toBe(c.id);
      expect(m.solved).toBe(false);
      expect(m.place(c.id, c.kind)).toBe(true);
    }
    expect(m.wrong).toBeNull();
    expect(m.solved).toBe(true);
    expect(KINDS.length).toBe(3);
  });
});
