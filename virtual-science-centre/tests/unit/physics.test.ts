import { describe, expect, it } from 'vitest';
import { G, balanceDistance, moment, netMoment, weight } from '../../src/stations/physics';
import { SEESAW } from '../../src/stations/data/campus';
import { SeesawModel } from '../../src/stations/sims/seesawModel';

describe('formulas', () => {
  it('uses g = 10 N/kg', () => {
    expect(G).toBe(10);
    expect(weight(30)).toBe(300);
  });
  it('moment = force x perpendicular distance from the pivot', () => {
    expect(moment(150, 2.0)).toBe(300);
    expect(moment(200, 1.5)).toBe(300);
  });
  it('matches the worked seesaw numbers in the brief: 300 N x 1.0 m = 150 N x 2.0 m = 300 N m', () => {
    expect(moment(SEESAW.heavyN, 1.0)).toBe(moment(SEESAW.lightN, SEESAW.lightDistance));
    expect(netMoment([{ force: SEESAW.lightN, distance: SEESAW.lightDistance }, { force: SEESAW.heavyN, distance: -1.0 }])).toBe(0);
    expect(balanceDistance(moment(SEESAW.lightN, SEESAW.lightDistance), SEESAW.heavyN)).toBe(1.0);
  });
  it('gives a clockwise resultant when the clockwise moment is larger', () => {
    expect(netMoment([{ force: 150, distance: 2 }, { force: 300, distance: -0.5 }])).toBe(150);
    expect(netMoment([{ force: 150, distance: 2 }, { force: 300, distance: -2 }])).toBe(-300);
  });
});

describe('seesaw model', () => {
  const run = (m: SeesawModel, seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) m.step(1 / 60);
  };
  it('starts with the heavy crate far out and its end on the ground', () => {
    const m = new SeesawModel(0.2);
    expect(m.heavyDistance).toBe(SEESAW.heavyStart);
    expect(m.resultant).toBe(-300);
    run(m, 2);
    expect(m.tilt).toBeCloseTo(-0.2);
    expect(m.solved).toBe(false);
  });
  it('balances only with the 300 N crate at 1.0 m', () => {
    const m = new SeesawModel(0.2);
    for (let d = SEESAW.heavyMin; d <= SEESAW.heavyMax + 1e-9; d += SEESAW.step) {
      m.setHeavy(d);
      expect(m.balanced).toBe(Math.abs(m.heavyDistance - 1.0) < 1e-9);
    }
  });
  it('levels and is solved a moment after it balances', () => {
    const m = new SeesawModel(0.2);
    m.setHeavy(1.0);
    expect(m.anticlockwise).toBe(300);
    expect(m.clockwise).toBe(300);
    run(m, 6);
    expect(Math.abs(m.tilt)).toBeLessThan(0.02);
    expect(m.solved).toBe(true);
  });
  it('tips clockwise when the heavy crate is too near the pivot', () => {
    const m = new SeesawModel(0.2);
    m.setHeavy(0.5);
    run(m, 4);
    expect(m.tilt).toBeCloseTo(0.2);
    expect(m.solved).toBe(false);
  });
  it('snaps to 0.1 m marks and stays within the beam', () => {
    const m = new SeesawModel(0.2);
    m.setHeavy(1.04);
    expect(m.heavyDistance).toBe(1.0);
    m.setHeavy(9);
    expect(m.heavyDistance).toBe(SEESAW.heavyMax);
    m.setHeavy(-3);
    expect(m.heavyDistance).toBe(SEESAW.heavyMin);
    m.setHeavy(1.2);
    m.nudge(-2);
    expect(m.heavyDistance).toBe(1.0);
  });
});
