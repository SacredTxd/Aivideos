import { describe, expect, it } from 'vitest';
import { STOP, station } from '../../../src/stations/data/fair/fair-stopping-track';
import { StopModel, alongFor, brakingDistance, brakingTime, deceleration, kinetic, potential, rampAcceleration, speedFrom } from '../../../src/stations/sims/fair/fair-stopping-track.model';

const run = (m: StopModel, seconds: number, dt = 1 / 60) => {
  const seen: string[] = [];
  for (let t = 0; t < seconds - 1e-9; t += dt) seen.push(...m.step(dt));
  return seen;
};
/** Pull the kart up to a height mark and let go; wait for it to stop. */
function go(m: StopModel, height: number) {
  m.hold(alongFor(height));
  const result = m.release();
  if (result === 'run') run(m, 6);
  return result;
}

describe('stopping track: the figures', () => {
  it('from 0.20, 0.45, 0.80 and 1.25 m the kart reaches 2.0, 3.0, 4.0 and 5.0 m/s: v = √(2gh)', () => {
    expect(STOP.heights.map((h) => speedFrom(h))).toEqual([2, 3, 4, 5]);
    // all the energy from the gravitational potential store is in the kinetic store at the bottom
    for (const h of STOP.heights) expect(kinetic(speedFrom(h))).toBeCloseTo(potential(h), 9);
    expect(station.explain[0]).toContain('From 0.20 m that is 2.0 m/s');
    expect(station.explain[0]).toContain('it is 4.0 m/s');
  });
  it('the 50 kg kart has 100, 225, 400 and 625 J in its kinetic store', () => {
    expect([2, 3, 4, 5].map((v) => kinetic(v))).toEqual([100, 225, 400, 625]);
    expect(station.explain[1]).toContain('½ × 50 × 2.0² = 100 J');
    expect(station.explain[1]).toContain('½ × 50 × 4.0² = 400 J');
  });
  it('a 100 N braking force stops it in 1.0, 2.25, 4.0 and 6.25 m: F × d = ½mv²', () => {
    expect([2, 3, 4, 5].map((v) => brakingDistance(v))).toEqual([1, 2.25, 4, 6.25]);
    for (const v of [2, 3, 4, 5]) expect(STOP.brake * brakingDistance(v)).toBe(kinetic(v));
    expect(station.explain[2]).toContain('100 J ÷ 100 N = 1.0 m');
    expect(station.explain[2]).toContain('400 J ÷ 100 N = 4.0 m');
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(brakingDistance(5));
  });
  it('the deceleration is a = F/m = 2.0 m/s², and v² = 2ad gives the same distances', () => {
    expect(deceleration()).toBe(2);
    for (const v of [2, 3, 4, 5]) expect((v * v) / (2 * deceleration())).toBe(brakingDistance(v));
    expect([2, 3, 4, 5].map((v) => brakingTime(v))).toEqual([1, 1.5, 2, 2.5]);
  });
  it('twice the speed is four times the distance, and three times the speed is nine times', () => {
    expect(brakingDistance(4) / brakingDistance(2)).toBe(4);
    expect(brakingDistance(3) / brakingDistance(1)).toBe(9);
    // the figures in the second check's feedback
    expect(brakingDistance(1)).toBe(0.25);
    expect(brakingDistance(3)).toBe(2.25);
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toBe('It is nine times as far');
  });
  it('the ramp rises 1 m in 2 m: the kart speeds up at 5 m/s² along it and arrives at √(2gh)', () => {
    expect(rampAcceleration).toBe(5);
    expect(alongFor(0.8)).toBe(1.6);
    // v² = 2 × a × distance along the ramp
    for (const h of STOP.heights) expect(Math.sqrt(2 * rampAcceleration * alongFor(h))).toBeCloseTo(speedFrom(h), 12);
  });
  it('the tape is long enough for the longest stop, and the flag can reach it', () => {
    expect(STOP.flagMax).toBeGreaterThanOrEqual(brakingDistance(5));
    for (const h of STOP.heights) expect((brakingDistance(speedFrom(h)) / STOP.flagStep) % 1).toBe(0);
  });
});

describe('stopping track: the experiment', () => {
  it('a run from 0.80 m passes the brake line at 4.0 m/s and stops 4.0 m after it', () => {
    const m = new StopModel();
    m.hold(1.63);
    expect(m.mark).toBe(0.8);
    expect(m.release()).toBe('run');
    // down the ramp in v/a = 0.8 s
    run(m, 0.5);
    expect(m.phase).toBe('ramp');
    expect(m.speed).toBeCloseTo(2.5, 1);
    const seen = run(m, 4);
    expect(seen).toEqual(['brakes', 'stopped']);
    expect(m.phase).toBe('stopped');
    expect(m.u - STOP.runIn).toBeCloseTo(4, 12);
    expect(m.last).toEqual({ height: 0.8, speed: 4, energy: 400, distance: 4 });
  });
  it('the speed falls steadily under the brakes: half the time, a quarter of the distance left', () => {
    const m = new StopModel();
    m.hold(alongFor(0.8));
    m.release();
    // ramp 0.8 s, run-in 0.15 s, then 1.0 s of the 2.0 s of braking
    run(m, 0.8 + 0.15 + 1.0, 1 / 600);
    expect(m.phase).toBe('braking');
    expect(m.speed).toBeCloseTo(2, 1);
    expect(m.u - STOP.runIn).toBeCloseTo(3, 1);
  });
  it('held too low to count, the kart just rolls back to the foot', () => {
    const m = new StopModel();
    m.hold(0.1);
    expect(m.mark).toBe(null);
    expect(m.release()).toBe('low');
    expect(m.phase).toBe('ready');
  });
  it('from the third new height the catch holds until the flag is placed', () => {
    const m = new StopModel();
    expect(go(m, 0.2)).toBe('run');
    expect(go(m, 0.8)).toBe('run');
    expect(m.compared).toBe(true);
    expect(go(m, 1.25)).toBe('flag');
    expect(m.phase).toBe('held');
    // a height already tried needs no flag
    expect(m.needsFlag(0.8)).toBe(false);
    expect(m.moveFlag(5.1)).toBe(true);
    expect(m.flag).toBe(5);
    expect(m.release()).toBe('run');
    run(m, 6);
    expect(m.prediction).toEqual({ height: 1.25, flag: 5, distance: 6.25 });
    expect(m.solved).toBe(true);
  });
  it('a flag placed before a repeat run is no prediction', () => {
    const m = new StopModel();
    go(m, 0.2);
    m.moveFlag(1);
    go(m, 0.2);
    expect(m.prediction).toBe(null);
    expect(m.flagFresh).toBe(false);
  });
  it('is not solved without the 0.20 m and 0.80 m pair', () => {
    const m = new StopModel();
    go(m, 0.45);
    go(m, 0.8);
    m.moveFlag(6);
    go(m, 1.25);
    expect(m.prediction).not.toBe(null);
    expect(m.runs.size).toBe(3);
    expect(m.solved).toBe(false);
    go(m, 0.2);
    expect(m.solved).toBe(true);
  });
});
