import { describe, expect, it } from 'vitest';
import { WING as W, station } from '../../../src/stations/data/plane/plane-wing-fuel';
import { bodyFuelMass, fuelMoment, fuelShown, liftMoment, liftOnWing, momentShown, rootMoment, totalWeight, weight, wingFuelMass, wingMoment, WingModel } from '../../../src/stations/sims/plane/plane-wing-fuel.model';
import { StationSchema } from '../../../src/stations/types';

describe('fuel in the wings: the forces', () => {
  it('weights from W = mg with g = 10 N/kg', () => {
    expect(weight(W.bodyMass)).toBe(360);
    expect(weight(W.wingMass)).toBe(50);
    expect(weight(W.fuelMass)).toBe(240);
    expect(weight(W.fuelMass / 2)).toBe(120);
  });
  it('the total weight is 700 kN wherever the fuel is, so the lift on each wing is 350 kN', () => {
    expect(totalWeight()).toBe(360 + 2 * 50 + 240);
    expect(totalWeight()).toBe(700);
    expect(liftOnWing()).toBe(350);
    for (const f of [0, 0.25, 0.5, 1]) expect(bodyFuelMass(f) + 2 * wingFuelMass(f)).toBeCloseTo(W.fuelMass, 6);
  });
  it('the wing tank is centred where the weight of its fuel is taken to act, and inboard of the lift', () => {
    expect((W.tank[0] + W.tank[1]) / 2).toBe(W.fuelAt);
    expect(W.fuelAt).toBeLessThan(W.liftAt);
    expect(W.liftAt).toBeLessThan(W.span);
  });
});

describe('fuel in the wings: the moments about the root', () => {
  it('moment = force × perpendicular distance from the pivot', () => {
    expect(liftMoment()).toBe(350 * 6.0);
    expect(liftMoment()).toBe(2100);
    expect(wingMoment()).toBe(50 * 4.0);
    expect(fuelMoment(12000)).toBe(120 * 5.0);
    expect(fuelMoment(6000)).toBe(300);
    expect(fuelMoment(0)).toBe(0);
  });
  it('all the fuel in the body: 2100 − 200 = 1900 kN m', () => {
    expect(rootMoment(0)).toBe(1900);
    expect(momentShown(0)).toBe(1900);
  });
  it('all the fuel in the wings: 2100 − 200 − 600 = 1300 kN m, the smallest', () => {
    expect(rootMoment(12000)).toBe(1300);
    expect(momentShown(1)).toBe(1300);
    let last = momentShown(0);
    for (let f = 0.1; f <= 1.0001; f += 0.1) {
      expect(momentShown(f)).toBeLessThanOrEqual(last);
      last = momentShown(f);
    }
    expect(last).toBe(1300);
  });
  it('half and half: 2100 − 200 − 300 = 1600 kN m, and the working on the screen adds up', () => {
    expect(momentShown(0.5)).toBe(1600);
    for (const f of [0.123, 0.4567, 0.801]) {
      const shown = fuelShown(f);
      expect(shown.body + 2 * shown.wing).toBe(W.fuelMass);
      expect(shown.wing % 100).toBe(0);
      expect(momentShown(f)).toBeCloseTo(2100 - 200 - weight(shown.wing) * 5.0, 9);
    }
  });
  it('the moment stays positive: the lift always bends the wing upwards', () => {
    expect(momentShown(1)).toBeGreaterThan(0);
  });
});

describe('fuel in the wings: the experiment', () => {
  it('starts half and half with nothing found', () => {
    const m = new WingModel();
    expect(m.moment).toBe(1600);
    expect(m.solved).toBe(false);
  });
  it('by hand: pump everything to the body, then everything to the wings', () => {
    const m = new WingModel();
    m.pump(-0.3);
    expect(m.seenBody).toBe(false);
    m.pump(-1);
    expect(m.inWings).toBe(0);
    expect(m.moment).toBe(1900);
    expect(m.seenBody).toBe(true);
    expect(m.solved).toBe(false);
    m.pump(2);
    expect(m.inWings).toBe(1);
    expect(m.moment).toBe(1300);
    expect(m.solved).toBe(true);
  });
  it('by the buttons alone', () => {
    const m = new WingModel();
    m.setAuto(-1);
    for (let i = 0; i < 60 * 3; i++) m.step(1 / 60);
    expect(m.inWings).toBe(0);
    expect(m.pumping).toBe(0);
    expect(m.seenBody).toBe(true);
    m.setAuto(1);
    for (let i = 0; i < 60 * 5; i++) m.step(1 / 60);
    expect(m.inWings).toBe(1);
    expect(m.solved).toBe(true);
  });
});

describe('fuel in the wings: the station', () => {
  it('is a valid station and its checks agree with the model', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    const sum = station.checks[0];
    if (sum.kind !== 'number') throw new Error('the first check should be a number');
    expect(sum.answer).toBe(350 * 6.0 - 100 * 5.0);
    expect(sum.answer).toBe(liftMoment() - fuelMoment(10000));
    const why = station.checks[1];
    if (why.kind !== 'mcq') throw new Error('the second check should be multiple choice');
    expect(why.options[why.answer]).toContain('opposes the moment of the lift');
    // the figures quoted in the explanation are the model's
    expect(station.explain[2]).toContain(`${rootMoment(0)} kN m`);
    expect(station.explain[2]).toContain(`${rootMoment(W.fuelMass / 2)} kN m`);
  });
});
