import { describe, expect, it } from 'vitest';
import { SWING, station } from '../../../src/stations/data/campus/campus-swing';
import { SwingModel, angleFor, heightAt, kinetic, potential, sidewaysAt, speedAt, speedAtLowest } from '../../../src/stations/sims/campus/campus-swing.model';

/** Pull the swing back to a height on the left and let go. */
function released(height: number = SWING.markHeight): SwingModel {
  const m = new SwingModel();
  m.hold(-angleFor(height));
  m.release();
  return m;
}
const run = (m: SwingModel, seconds: number, dt = 1 / 60) => {
  for (let t = 0; t < seconds - 1e-9; t += dt) m.step(dt);
};

describe('swing', () => {
  it('a 40 kg rider raised 0.80 m gains 40 x 10 x 0.80 = 320 J, as in the brief', () => {
    expect(potential(0.8)).toBe(320);
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(potential(SWING.markHeight));
    expect(station.explain[0]).toContain('320 J');
  });
  it('raising the rider 0.80 m turns the 2.0 m swing through about 53 degrees', () => {
    expect((angleFor(0.8) * 180) / Math.PI).toBeCloseTo(53.13, 2);
    expect(heightAt(angleFor(0.8))).toBeCloseTo(0.8, 12);
    expect(sidewaysAt(angleFor(0.8))).toBeCloseTo(1.6, 12);
    // the highest pull, 1.0 m, is 60 degrees
    expect((angleFor(SWING.maxHeight) * 180) / Math.PI).toBeCloseTo(60, 10);
  });
  it('with nothing lost, 320 J in the kinetic store means 4.0 m/s at the lowest point', () => {
    expect(speedAtLowest(0.8)).toBeCloseTo(4, 12);
    expect(kinetic(4)).toBe(320);
    // slower anywhere else: 1.2 m to the side the rider is still 0.40 m up
    expect(speedAt(0.8, 1.2)).toBeCloseTo(Math.sqrt(2 * 10 * (0.8 - 0.4)), 12);
    expect(speedAt(0.8, 1.2)).toBeCloseTo(2.83, 2);
    // 0.6 m to the side the rider is 2.0 - √(2.0² - 0.6²) = 0.092 m up
    expect(speedAt(0.8, 0.6)).toBeCloseTo(3.76, 2);
    expect(speedAt(0.8, 1.7)).toBe(0);
  });
  it('held at 0.80 m, all the energy is in the gravitational potential store', () => {
    const m = new SwingModel();
    m.hold(-angleFor(0.8));
    expect(m.height).toBeCloseTo(0.8, 12);
    expect(m.potential).toBeCloseTo(320, 9);
    expect(m.kinetic).toBe(0);
    expect(m.surroundings).toBe(0);
  });
  it('lets go on the nearest 0.05 m, so the mark is easy to hit', () => {
    const m = new SwingModel();
    m.hold(-angleFor(0.787));
    m.release();
    expect(m.height).toBeCloseTo(0.8, 9);
    expect(m.angle).toBeLessThan(0);
    expect(m.given).toBeCloseTo(320, 6);
  });
  it('let go at the lowest point, it just hangs there', () => {
    const m = new SwingModel();
    m.hold(0.01);
    m.release();
    expect(m.releases).toBe(0);
    expect(m.angle).toBe(0);
    m.step(1);
    expect(m.speed).toBe(0);
  });
  it('cannot be pulled higher than 1.0 m', () => {
    const m = new SwingModel();
    m.hold(-2);
    expect(m.height).toBeCloseTo(SWING.maxHeight, 9);
    expect(potential(m.height)).toBeCloseTo(400, 6);
  });
  it('is fastest at the lowest point, where the kinetic store is greatest', () => {
    const m = released();
    let fastest = 0;
    let heightThen = 1;
    for (let i = 0; i < 180; i++) {
      m.step(1 / 240);
      if (m.speed > fastest) {
        fastest = m.speed;
        heightThen = m.height;
      }
    }
    expect(heightThen).toBeLessThan(0.002);
    // a little under 4.0 m/s, because a little energy has gone to the surroundings on the way down
    expect(fastest).toBeGreaterThan(3.95);
    expect(fastest).toBeLessThan(4);
  });
  it('conserves energy: the two stores and the surroundings always add up to what the hand gave', () => {
    const m = released();
    for (let i = 0; i < 600; i++) {
      m.step(1 / 60);
      expect(m.potential + m.kinetic + m.surroundings).toBeCloseTo(320, 6);
      expect(m.potential + m.kinetic).toBeLessThanOrEqual(320 + 1e-6);
    }
    expect(m.surroundings).toBeGreaterThan(10);
  });
  it('each swing is a little lower than the one before', () => {
    const m = released();
    const tops: number[] = [];
    let before = m.omega;
    for (let i = 0; i < 240 * 12; i++) {
      m.step(1 / 240);
      // a top of the swing: the rider stops and turns back
      if (before !== 0 && Math.sign(m.omega) !== Math.sign(before)) tops.push(m.height);
      before = m.omega;
    }
    expect(tops.length).toBeGreaterThanOrEqual(6);
    expect(tops[0]).toBeLessThan(0.8);
    expect(tops[0]).toBeGreaterThan(0.76);
    for (let i = 1; i < tops.length; i++) expect(tops[i]).toBeLessThan(tops[i - 1]);
  });
  it('the speed gate reads the first pass after a release: slower at the side, about 4.0 m/s at the lowest point', () => {
    const m = released();
    expect(m.gate).toBe(SWING.gateStart);
    expect(m.armed).toBe(true);
    run(m, 1.5);
    expect(m.readings).toHaveLength(1);
    expect(m.readings[0].at).toBe(1.2);
    // a little under the 2.83 m/s of a swing that loses nothing: some energy has gone to the surroundings
    expect(m.readings[0].speed).toBeGreaterThan(2.7);
    expect(m.readings[0].speed).toBeLessThan(speedAt(0.8, 1.2));
    expect(m.armed).toBe(false);
    // later passes of the same release are not read: the swing is lower by then
    const first = m.readings[0].speed;
    run(m, 6);
    expect(m.readings).toHaveLength(1);
    expect(m.readings[0].speed).toBe(first);
    // a second release from the same height, with the gate at the lowest point
    m.moveGate(0);
    m.hold(-angleFor(0.8));
    m.release();
    run(m, 1.5);
    expect(m.readings).toHaveLength(2);
    expect(m.readingHere?.speed).toBeGreaterThan(3.95);
    expect(m.readingHere?.speed).toBeLessThan(4);
    expect(m.fastest?.at).toBe(0);
  });
  it('a gate moved after the first swing across takes no reading until the swing is let go again', () => {
    const m = released();
    run(m, 1.6);
    m.moveGate(0);
    run(m, 6);
    expect(m.readingHere).toBeNull();
    expect(m.solved).toBe(false);
  });
  it('first-pass readings from the same height are a fair test: the lowest point always reads fastest', () => {
    const m = new SwingModel();
    const speeds: Record<string, number> = {};
    for (const at of [-1.2, -0.6, -0.3, 0, 0.3, 0.6, 1.2]) {
      m.moveGate(at);
      m.hold(-angleFor(0.8));
      m.release();
      run(m, 1.5);
      speeds[at] = m.readingHere!.speed;
    }
    for (const at of [-1.2, -0.6, -0.3, 0.3, 0.6, 1.2]) expect(speeds[at]).toBeLessThan(speeds[0]);
    expect(speeds[0]).toBeCloseTo(3.98, 1);
    // just under the 3.76 m/s of a swing that loses nothing
    expect(speeds[0.6]).toBeGreaterThan(3.65);
    expect(speeds[0.6]).toBeLessThan(speedAt(0.8, 0.6));
    // even 0.3 m either side of the lowest point reads lower
    expect(speeds[0] - speeds[0.3]).toBeGreaterThan(0.04);
    expect(speeds[0] - speeds[-0.3]).toBeGreaterThan(0.04);
    expect(m.fastest?.at).toBe(0);
  });
  it('is solved by comparing two places from the same height and leaving the gate at the lowest point', () => {
    const m = released();
    run(m, 1.6);
    expect(m.solved).toBe(false);
    for (let i = 0; i < 4; i++) m.moveGate(m.gate - SWING.gateStep);
    expect(m.gate).toBeCloseTo(0, 9);
    expect(m.solved).toBe(false);
    m.hold(-angleFor(0.8));
    m.release();
    run(m, 1.5);
    expect(m.solved).toBe(true);
  });
  it('is not solved by a reading at the lowest point alone, nor by one at the side alone', () => {
    const centre = new SwingModel();
    centre.moveGate(0);
    centre.hold(-angleFor(0.8));
    centre.release();
    run(centre, 6);
    expect(centre.readingHere).not.toBeNull();
    expect(centre.solved).toBe(false);
    const side = released();
    run(side, 6);
    expect(side.solved).toBe(false);
  });
  it('readings from a different height are not compared: a new height starts a new set', () => {
    const m = released(0.8);
    run(m, 1.6);
    expect(m.readings).toHaveLength(1);
    m.moveGate(0);
    m.hold(-angleFor(0.4));
    m.release();
    expect(m.readings).toHaveLength(0);
    run(m, 1.6);
    // 0.40 m up gives about √(2 x 10 x 0.40) = 2.8 m/s at the lowest point: no faster than the gate at the side read from 0.80 m
    expect(m.readingHere!.speed).toBeCloseTo(speedAtLowest(0.4), 1);
    expect(m.solved).toBe(false);
  });
  it('a swing let go too low does not reach a gate far out, so there is no reading', () => {
    const m = released(0.2);
    expect(m.reach).toBeLessThan(SWING.gateStart);
    run(m, 4);
    expect(m.readings).toHaveLength(0);
  });
  it('the second check agrees with the model', () => {
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toMatch(/lowest point/);
  });
});
