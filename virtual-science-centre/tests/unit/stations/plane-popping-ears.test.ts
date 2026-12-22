import { describe, expect, it } from 'vitest';
import { EARS as E, station } from '../../../src/stations/data/plane/plane-popping-ears';
import { cabinAt, EarModel, forceOnEardrum, forceShown } from '../../../src/stations/sims/plane/plane-popping-ears.model';
import { cabinPressure } from '../../../src/stations/sims/plane/plane-window-hole.model';
import { StationSchema } from '../../../src/stations/types';

const run = (m: EarModel, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) m.step(1 / 60);
};

describe('popping ears: the pressures and the force', () => {
  it('the cabin is the window station’s cabin: about 101 kPa on the ground and 75 kPa at cruising height', () => {
    expect(cabinAt(0)).toBeCloseTo(cabinPressure(0), 9);
    expect(cabinAt(1)).toBeCloseTo(cabinPressure(11000), 9);
    expect(Math.round(cabinAt(0))).toBe(101);
    expect(cabinAt(1)).toBe(75);
    expect(cabinAt(0.5)).toBeCloseTo((101.3 + 75) / 2, 9);
    // the handle cannot take the cabin outside the two figures
    expect(cabinAt(-1)).toBe(cabinAt(0));
    expect(cabinAt(2)).toBe(cabinAt(1));
  });
  it('force = pressure difference x area: 26 kPa on 0.60 cm2 is 1.56 N', () => {
    // 0.60 cm2 = 0.000 060 m2
    expect(E.eardrumArea / 10000).toBeCloseTo(0.00006, 12);
    expect(forceOnEardrum(26)).toBeCloseTo(26000 * 0.00006, 9);
    expect(forceOnEardrum(26)).toBeCloseTo(1.56, 9);
    expect(forceOnEardrum(-26)).toBeCloseTo(1.56, 9);
    expect(forceShown(101.3 - 75)).toBe(1.56);
    expect(forceShown(8)).toBe(0.48);
    expect(forceShown(0.3)).toBe(0);
  });
});

describe('popping ears: the eardrum and the tube', () => {
  it('on the ground the pressures are equal and the eardrum is flat', () => {
    const m = new EarModel();
    run(m, 1);
    expect(m.difference).toBeCloseTo(0, 9);
    expect(m.bulge).toBeCloseTo(0, 9);
    expect(m.stretched).toBe(false);
  });
  it('a climb: the cabin falls to 75 kPa, the middle ear stays at 101 kPa, and the eardrum is pushed outwards', () => {
    const m = new EarModel();
    m.move(1);
    run(m, 2);
    expect(m.cabin).toBe(75);
    expect(m.middle).toBeCloseTo(101.3, 9);
    expect(m.difference).toBeCloseTo(26.3, 9);
    expect(m.difference).toBeGreaterThan(0); // more pressure inside: outwards
    expect(m.bulge).toBeCloseTo(1, 9);
    expect(m.stretched).toBe(true);
    expect(m.flow).toBe(0); // the tube is closed
  });
  it('a swallow after the climb lets air out of the middle ear until the pressures are equal', () => {
    const m = new EarModel();
    m.move(1);
    expect(m.swallow()).toBeCloseTo(26.3, 9);
    m.step(1 / 60);
    expect(m.tubeOpen).toBe(true);
    expect(m.flow).toBe(1); // from the higher pressure (middle ear) to the lower (throat)
    expect(m.middle).toBeLessThan(101.3);
    run(m, 1);
    expect(m.middle).toBe(75);
    expect(m.difference).toBe(0);
    expect(m.tubeOpen).toBe(false);
    expect(m.poppedOnClimb).toBe(true);
    expect(m.poppedOnDescent).toBe(false);
    expect(m.solved).toBe(false);
  });
  it('a descent after that: the cabin rises to 101 kPa, the middle ear stays at 75 kPa, and the eardrum is pushed inwards', () => {
    const m = new EarModel();
    m.move(1);
    m.swallow();
    run(m, 1);
    m.move(-1);
    run(m, 1);
    expect(m.cabin).toBeCloseTo(101.3, 9);
    expect(m.middle).toBe(75);
    expect(m.difference).toBeLessThan(0); // more pressure outside: inwards
    expect(m.bulge).toBeCloseTo(-1, 9);
    m.swallow();
    m.step(1 / 60);
    expect(m.flow).toBe(-1); // air enters the middle ear
    run(m, 1);
    expect(m.middle).toBeCloseTo(101.3, 9);
    expect(m.poppedOnDescent).toBe(true);
    expect(m.solved).toBe(true);
  });
  it('a swallow with almost no pressure difference is not a find', () => {
    const m = new EarModel();
    m.move(0.2); // 5.3 kPa, less than the 8 kPa a find needs
    expect(Math.abs(m.difference)).toBeLessThan(E.goalDifference);
    m.swallow();
    run(m, 1);
    expect(m.difference).toBe(0);
    expect(m.poppedOnClimb).toBe(false);
  });
  it('can be done with the buttons alone: climb, swallow, descend, swallow', () => {
    const m = new EarModel();
    m.setAuto(1);
    run(m, 4);
    expect(m.climb).toBe(1);
    expect(m.moving).toBe(0);
    m.swallow();
    run(m, 1);
    m.setAuto(-1);
    run(m, 4);
    expect(m.climb).toBe(0);
    m.swallow();
    run(m, 1);
    expect(m.solved).toBe(true);
  });
});

describe('popping ears: the station', () => {
  it('is a valid station and its checks agree with the model', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    expect(station.number).toBe(3);
    const which = station.checks[0];
    if (which.kind !== 'mcq') throw new Error('the first check should be multiple choice');
    expect(which.options[which.answer]).toMatch(/^Inwards, because the cabin air/);
    // the model agrees: after a descent without a swallow the difference is negative, which is inwards
    const m = new EarModel();
    m.move(1);
    m.swallow();
    run(m, 1);
    m.move(-1);
    expect(m.difference).toBeLessThan(0);
    const sum = station.checks[1];
    if (sum.kind !== 'number') throw new Error('the second check should be a number');
    expect(sum.answer).toBeCloseTo((101 - 75) * 1000 * 0.00006, 9);
    expect(sum.answer).toBe(forceShown(101 - 75));
  });
});
