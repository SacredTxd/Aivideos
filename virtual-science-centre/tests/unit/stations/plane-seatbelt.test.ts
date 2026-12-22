import { describe, expect, it } from 'vitest';
import { BELT as B, station } from '../../../src/stations/data/plane/plane-seatbelt';
import { beltForce, launchTime, rollTime, SledModel, slideAhead, stoppingDistance, stoppingTime, timeToHit } from '../../../src/stations/sims/plane/plane-seatbelt.model';
import { StationSchema } from '../../../src/stations/types';

/** Run the model until the sled is back at the start; returns the largest belt force and the largest slide seen. */
function run(m: SledModel): { force: number; ahead: number; seconds: number; far: number } {
  expect(m.go()).toBe(true);
  let force = 0;
  let ahead = 0;
  let seconds = 0;
  let far = 0;
  while (m.running && seconds < 20) {
    m.step(1 / 240);
    seconds += 1 / 240;
    force = Math.max(force, m.force);
    ahead = Math.max(ahead, m.ahead);
    far = Math.max(far, m.x);
  }
  return { force, ahead, seconds, far };
}

describe('seatbelt: F = ma', () => {
  it('the brief’s check: 60 kg slowing at 3 m/s² needs 180 N', () => {
    expect(beltForce(60, 3)).toBe(180);
  });
  it('the force is proportional to the mass and to the deceleration', () => {
    expect(beltForce(40, 2)).toBe(80);
    expect(beltForce(80, 2)).toBe(2 * beltForce(40, 2));
    expect(beltForce(60, 4)).toBe(2 * beltForce(60, 2));
    expect(beltForce(80, 5)).toBe(400);
  });
  it('every force the rig can show: mass × deceleration for three dummies and five notches', () => {
    const all = B.masses.flatMap((m) => B.brakes.map((a) => beltForce(m, a)));
    expect(all).toEqual([40, 80, 120, 160, 200, 60, 120, 180, 240, 300, 80, 160, 240, 320, 400]);
    // every target can be made on the rig
    for (const f of B.targets) expect(all).toContain(f);
  });
});

describe('seatbelt: the run down the rail', () => {
  it('stops in v/a seconds over v²/2a metres', () => {
    expect(stoppingTime(1)).toBeCloseTo(1.6, 9);
    expect(stoppingDistance(1)).toBeCloseTo(1.28, 9);
    expect(stoppingTime(5)).toBeCloseTo(0.32, 9);
    expect(stoppingDistance(5)).toBeCloseTo(0.256, 9);
    expect(launchTime()).toBeCloseTo(0.3125, 9);
    expect(rollTime()).toBeCloseTo(0.15625, 9);
  });
  it('the stepped sled covers launch + roll + stopping distance and no more', () => {
    for (const notch of [0, 1, 2, 3, 4]) {
      const m = new SledModel();
      m.seat(1);
      m.setBelt(true);
      m.setNotch(notch);
      const r = run(m);
      expect(r.far).toBeCloseTo(B.launch + B.roll + stoppingDistance(B.brakes[notch]), 3);
      expect(r.far).toBeLessThan(1.8);
      expect(m.x).toBe(0);
      expect(m.phase).toBe('ready');
    }
  });
  it('belt fastened: the dummy stays on the seat and the belt force is ma while the brakes are on', () => {
    const m = new SledModel();
    m.seat(1);
    m.setBelt(true);
    m.setNotch(2);
    const r = run(m);
    expect(r.force).toBe(180);
    expect(r.ahead).toBe(0);
    expect(m.runs).toEqual([{ mass: 60, decel: 3, belted: true, force: 180 }]);
    expect(m.force).toBe(0); // no force once the sled has stopped
  });
  it('belt undone: the dummy keeps 1.6 m/s while the seat slows, and slides ½at² over the seat', () => {
    const m = new SledModel();
    m.seat(1);
    m.setNotch(1);
    m.go();
    let sawGap = false;
    for (let i = 0; i < 2000 && m.phase !== 'held'; i++) {
      m.step(1 / 240);
      if (m.phase === 'brake' && !m.hit) {
        expect(m.dummySpeed).toBe(B.speed);
        expect(m.speed).toBeLessThanOrEqual(B.speed);
        expect(m.ahead).toBeCloseTo(slideAhead(2, m.clock), 9);
        expect(m.force).toBe(0);
        if (m.ahead > 0.1) sawGap = true;
      }
    }
    expect(sawGap).toBe(true);
    expect(m.hit).toBe(true);
    expect(m.ahead).toBe(B.gap);
    expect(m.runs).toEqual([{ mass: 60, decel: 2, belted: false, force: 0 }]);
  });
  it('an unbelted dummy always reaches the seat in front before the sled has stopped', () => {
    for (const a of B.brakes) {
      expect(timeToHit(a)).toBeLessThan(stoppingTime(a));
      expect(slideAhead(a, timeToHit(a))).toBeCloseTo(B.gap, 9);
    }
    expect(timeToHit(2)).toBeCloseTo(0.469, 3);
  });
});

describe('seatbelt: the goal', () => {
  it('needs an unbelted run, a comparison across mass, a comparison across braking, then a predicted force', () => {
    const m = new SledModel();
    expect(m.go()).toBe(false); // no dummy on the seat
    m.seat(0);
    run(m); // 40 kg, 2 m/s², no belt
    expect(m.seenInertia).toBe(true);
    m.setBelt(true);
    run(m); // 40 × 2 = 80 N
    expect(m.massCompared).toBe(false);
    m.seat(1);
    expect(m.belted).toBe(false); // changing dummies undoes the belt
    m.setBelt(true);
    run(m); // 60 × 2 = 120 N
    expect(m.massCompared).toBe(true);
    expect(m.brakeCompared).toBe(false);
    expect(m.target).toBe(null);
    m.setNotch(3);
    run(m); // 60 × 4 = 240 N
    expect(m.brakeCompared).toBe(true);
    // 240, 120 and 80 have been measured, so the rig asks for 160 N
    expect(m.target).toBe(160);
    expect(m.solved).toBe(false);
    m.setNotch(4);
    run(m); // 60 × 5 = 300 N: not the target
    expect(m.solved).toBe(false);
    m.seat(2);
    m.setBelt(true);
    m.setNotch(1);
    run(m); // 80 × 2 = 160 N
    expect(m.solved).toBe(true);
  });
  it('a target run does not count before the comparisons are done', () => {
    const m = new SledModel();
    m.seat(2);
    m.setBelt(true);
    m.setNotch(2);
    run(m); // 80 × 3 = 240 N, but nothing has been compared yet
    expect(m.target).toBe(null);
    expect(m.solved).toBe(false);
  });
  it('nothing can be changed while the sled is moving', () => {
    const m = new SledModel();
    m.seat(1);
    m.go();
    m.step(0.1);
    expect(m.seat(2)).toBe(false);
    expect(m.setBelt(true)).toBe(false);
    expect(m.setNotch(4)).toBe(false);
    expect(m.go()).toBe(false);
  });
});

describe('seatbelt: the station', () => {
  it('is a valid station and its checks agree with the model', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    expect(station.number).toBe(6);
    const first = station.checks[0];
    if (first.kind !== 'number') throw new Error('the first check should be a number');
    expect(first.answer).toBe(beltForce(60, 3));
    expect(first.unit).toBe('N');
    const second = station.checks[1];
    if (second.kind !== 'mcq') throw new Error('the second check should be multiple choice');
    expect(second.options[second.answer]).toMatch(/inertia/);
    // the worked example in the explanation
    expect(station.explain[3]).toContain('40 × 2 = 80 N');
    expect(beltForce(40, 2)).toBe(80);
  });
});
