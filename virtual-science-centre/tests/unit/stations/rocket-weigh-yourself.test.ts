import { describe, expect, it } from 'vitest';
import { WEIGH, station } from '../../../src/stations/data/rocket/rocket-weigh-yourself';
import { BEAM, SPRING, WeighModel, extensionFor, weightOf } from '../../../src/stations/sims/rocket/rocket-weigh-yourself.model';

const run = (m: WeighModel, seconds: number, dt = 0.05) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) m.step(dt);
};

describe('weigh yourself', () => {
  it("uses the brief's gravitational field strengths: 10, 1.6 and 3.7 N/kg", () => {
    expect(WEIGH.worlds.map((w) => w.name)).toEqual(['Earth', 'Moon', 'Mars']);
    expect(WEIGH.worlds.map((w) => w.g)).toEqual([10, 1.6, 3.7]);
  });

  it('W = mg: the 5 kg mass weighs 50 N on Earth, 8 N on the Moon and 18.5 N on Mars', () => {
    expect(WEIGH.mass).toBe(5);
    expect(weightOf(5, 10)).toBe(50);
    expect(weightOf(5, 1.6)).toBeCloseTo(8, 10);
    expect(weightOf(5, 3.7)).toBeCloseTo(18.5, 10);
  });

  it('a 50 kg student weighs 500 N on Earth and 80 N on the Moon', () => {
    expect(weightOf(50, 10)).toBe(500);
    expect(weightOf(50, 1.6)).toBeCloseTo(80, 10);
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(80);
    expect(check.kind === 'number' && check.unit).toBe('N');
  });

  it('the newton meter spring stretches in proportion to the force: 0.9 m at 60 N', () => {
    expect(SPRING).toBeCloseTo(66.667, 2);
    expect(extensionFor(60)).toBeCloseTo(0.9, 10);
    expect(extensionFor(50)).toBeCloseTo(0.75, 10);
    expect(extensionFor(8)).toBeCloseTo(0.12, 10);
    expect(extensionFor(18.5)).toBeCloseTo(0.2775, 10);
  });

  it('the newton meter reads the weight in each bay once the mass hangs still', () => {
    const want = [50, 8, 18.5];
    for (let bay = 0; bay < 3; bay++) {
      const m = new WeighModel();
      m.put(bay, 'hook');
      run(m, 6);
      expect(m.meterSteady(bay)).toBe(true);
      expect(m.meterReading(bay)).toBeCloseTo(want[bay], 1);
      expect(m.weights[bay]).toBe(want[bay]);
      // the other newton meters carry nothing and read zero
      for (let other = 0; other < 3; other++) if (other !== bay) expect(m.meterReading(other)).toBeCloseTo(0, 3);
    }
  });

  it('the beam balance is level at 5 kg of standard masses in every bay', () => {
    for (let bay = 0; bay < 3; bay++) {
      const m = new WeighModel();
      expect(m.tilt[bay]).toBe(-BEAM.stop); // empty pan: the standard masses hold their side down
      m.put(bay, 'pan');
      run(m, 12);
      expect(m.balanced(bay)).toBe(true);
      expect(m.tilt[bay]).toBeCloseTo(0, 2);
      expect(m.masses[bay]).toBe(5);
    }
  });

  it('with nothing on its pan the beam stays down on the side of the standard masses, in every bay', () => {
    const m = new WeighModel();
    run(m, 5);
    expect(m.tilt).toEqual([-BEAM.stop, -BEAM.stop, -BEAM.stop]);
    expect(m.masses).toEqual([null, null, null]);
  });

  it('the beam rises towards level more slowly where g is smaller, and comes to rest in every bay', () => {
    const times = (bay: number) => {
      const m = new WeighModel();
      m.put(bay, 'pan');
      let t = 0;
      let rise = 0;
      while (!m.balanced(bay) && t < 30) {
        m.step(0.02);
        t += 0.02;
        if (!rise && m.tilt[bay] > -BEAM.stop / 2) rise = t;
      }
      return { rise, rest: t };
    };
    const earth = times(0);
    const moon = times(1);
    const mars = times(2);
    expect(earth.rise).toBeLessThan(mars.rise);
    expect(mars.rise).toBeLessThan(moon.rise);
    for (const world of [earth, moon, mars]) expect(world.rest).toBeLessThan(8);
  });

  it('taking the mass away lets the spring go back and the beam tip back', () => {
    const m = new WeighModel();
    m.put(0, 'hook');
    run(m, 6);
    m.put(0, null);
    run(m, 4);
    expect(m.meterReading(0)).toBeCloseTo(0, 2);
    m.put(1, 'pan');
    run(m, 10);
    m.put(1, 'shelf');
    run(m, 6);
    expect(m.tilt[1]).toBe(-BEAM.stop);
    // readings already on the board stay there
    expect(m.weights[0]).toBe(50);
    expect(m.masses[1]).toBe(5);
  });

  it('is solved by six measurements: the buttons alone can make them all', () => {
    const m = new WeighModel();
    for (let bay = 0; bay < 3; bay++) {
      m.put(bay, 'shelf');
      run(m, 0.5);
      m.put(bay, 'hook');
      run(m, 6);
      expect(m.solved).toBe(false);
      m.put(bay, 'pan');
      run(m, 12);
    }
    expect(m.weights).toEqual([50, 8, 18.5]);
    expect(m.masses).toEqual([5, 5, 5]);
    expect(m.measurements).toBe(6);
    expect(m.solved).toBe(true);
  });

  it('nothing is recorded while the mass rests on a shelf or is being carried', () => {
    const m = new WeighModel();
    run(m, 3);
    m.put(2, null);
    run(m, 3);
    expect(m.measurements).toBe(0);
  });

  it('the second check keeps the mass and changes the weight', () => {
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toMatch(/mass stays 5 kg/);
    expect(check.kind === 'mcq' && check.options[check.answer]).toMatch(/18\.5 N/);
  });
});
