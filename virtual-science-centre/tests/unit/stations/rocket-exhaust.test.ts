import { describe, expect, it } from 'vitest';
import { EXHAUST, station } from '../../../src/stations/data/rocket/rocket-exhaust';
import { ExhaustModel, acceleration, airAfter, forceOfFlow, forceOnModel, fromGates, timeOver } from '../../../src/stations/sims/rocket/rocket-exhaust.model';

/** Run the model's clock until the rocket is back at the start, in steps of a given size. */
function runToReady(m: ExhaustModel, dt = 1 / 60): void {
  for (let i = 0; i < 4000 && m.phase !== 'ready'; i++) m.step(dt);
}

describe('exhaust', () => {
  it("Newton's third law: the gas pushes the model with a force the same size as the model's push on the gas", () => {
    expect(forceOnModel(EXHAUST.force)).toBe(0.2);
    expect(forceOnModel(7_500_000)).toBe(7_500_000);
  });

  it('the 0.2 N is what the gas flow gives: 0.001 kg/s leaving at 200 m/s', () => {
    expect(forceOfFlow(EXHAUST.gasRate, EXHAUST.gasSpeed)).toBeCloseTo(EXHAUST.force, 12);
    // in the 2 s run 2 g of gas leaves: 0.5% of the model's 0.4 kg, so its mass is taken to stay the same
    expect((EXHAUST.gasRate * 2) / EXHAUST.mass).toBeCloseTo(0.005, 12);
  });

  it('a = F ÷ m = 0.2 N ÷ 0.4 kg = 0.5 m/s²', () => {
    expect(acceleration()).toBeCloseTo(0.5, 12);
  });

  it('from rest the model covers the 1.0 m between the gates in 2.0 s, and the gates give 0.5 m/s² back', () => {
    const t = timeOver(EXHAUST.gates, acceleration());
    expect(t).toBeCloseTo(2, 12);
    expect(0.5 * acceleration() * t * t).toBeCloseTo(1, 12); // s = ½at²
    expect(fromGates(EXHAUST.gates, t)).toBeCloseTo(0.5, 12);
    expect(acceleration() * t).toBeCloseTo(1, 12); // 1.0 m/s at the second gate
  });

  it('each turn of the pump leaves two-thirds of the air; eight turns leave 3.9 kPa, which counts as pumped out', () => {
    expect(airAfter(0)).toBe(1);
    expect(airAfter(1)).toBeCloseTo(0.6667, 4);
    expect(EXHAUST.atmosphere * airAfter(8)).toBeCloseTo(3.9, 1);
    expect(airAfter(7)).toBeGreaterThan(EXHAUST.pumpedOut);
    expect(airAfter(8)).toBeLessThan(EXHAUST.pumpedOut);
    expect(airAfter(100)).toBe(EXHAUST.floor);
    const m = new ExhaustModel();
    for (let i = 0; i < 80; i++) m.crank(0.1);
    expect(m.air).toBeCloseTo(airAfter(8), 10);
    expect(m.pressure).toBeCloseTo(3.9, 1);
    expect(m.pumpedOut).toBe(true);
  });

  it('a run in air is timed at 2.00 s and 0.50 m/s²', () => {
    const m = new ExhaustModel();
    expect(m.fire()).toBe(true);
    expect(m.thrusting).toBe(true);
    expect(m.fire()).toBe(false); // not again until it is back at the start
    runToReady(m);
    expect(m.withAir).not.toBeNull();
    expect(m.withAir!.pressure).toBe(100);
    expect(m.withAir!.time).toBeCloseTo(2, 10);
    expect(m.withAir!.acceleration).toBeCloseTo(0.5, 10);
    expect(m.withoutAir).toBeNull();
    expect(m.solved).toBe(false);
    expect(m.x).toBe(0);
  });

  it('with the air pumped out the run is the same: the air is not part of the pair of forces', () => {
    const m = new ExhaustModel();
    m.fire();
    runToReady(m);
    m.crank(8);
    m.fire();
    runToReady(m);
    expect(m.withoutAir).not.toBeNull();
    expect(m.withoutAir!.pressure).toBeCloseTo(3.9, 1);
    expect(m.withoutAir!.time).toBeCloseTo(m.withAir!.time, 12);
    expect(m.withoutAir!.acceleration).toBeCloseTo(m.withAir!.acceleration, 12);
    expect(m.solved).toBe(true);
  });

  it('the timing does not depend on the size of the steps the clock takes', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 30, 0.0667, 0.11]) {
      const m = new ExhaustModel();
      m.fire();
      runToReady(m, dt);
      expect(m.withAir!.time, String(dt)).toBeCloseTo(2, 10);
      expect(m.withAir!.acceleration, String(dt)).toBeCloseTo(0.5, 10);
    }
  });

  it('the model speeds up between the gates, then the brake strip stops it within 0.25 m and it is drawn back', () => {
    const m = new ExhaustModel();
    m.fire();
    let last = 0;
    let top = 0;
    let furthest = 0;
    for (let i = 0; i < 4000 && m.phase !== 'ready'; i++) {
      m.step(1 / 120);
      if (m.phase === 'burn') {
        expect(m.v).toBeGreaterThan(last);
        last = m.v;
      }
      top = Math.max(top, m.v);
      furthest = Math.max(furthest, m.x);
    }
    expect(top).toBeLessThanOrEqual(1 + 1e-9);
    expect(top).toBeGreaterThan(0.98);
    expect(furthest).toBeCloseTo(1.25, 2);
    expect(m.phase).toBe('ready');
  });

  it('a run with the chamber half pumped out is timed but is neither of the two runs to compare', () => {
    const m = new ExhaustModel();
    m.crank(2);
    m.fire();
    runToReady(m);
    expect(m.last!.pressure).toBeCloseTo(44.4, 1);
    expect(m.last!.acceleration).toBeCloseTo(0.5, 10);
    expect(m.withAir).toBeNull();
    expect(m.withoutAir).toBeNull();
  });

  it('opening the valve lets the air back in', () => {
    const m = new ExhaustModel();
    m.crank(8);
    m.valve = 1;
    for (let i = 0; i < 100; i++) m.step(0.05);
    expect(m.air).toBe(1);
    expect(m.pumpedOut).toBe(false);
  });

  it('is solved by the buttons alone, in either order', () => {
    const m = new ExhaustModel();
    for (let i = 0; i < 8; i++) m.crank(1);
    m.fire();
    runToReady(m);
    expect(m.solved).toBe(false);
    m.valve = 1;
    for (let i = 0; i < 100; i++) m.step(0.05);
    m.fire();
    runToReady(m);
    expect(m.solved).toBe(true);
  });

  it('the checks: the pair is between the rocket and the gas, and 0.2 N on 0.4 kg gives 0.5 m/s²', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'mcq' && first.options[first.answer]).toMatch(/rocket on the gas.*gas on the rocket/);
    expect(second.kind === 'number' && second.answer).toBeCloseTo(forceOnModel(EXHAUST.force) / EXHAUST.mass, 12);
    expect(second.kind === 'number' && second.unit).toBe('m/s²');
    expect(station.explain.join(' ')).toContain(`${EXHAUST.force} N`);
    expect(station.explain.join(' ')).toContain('0.5 m/s²');
  });
});
