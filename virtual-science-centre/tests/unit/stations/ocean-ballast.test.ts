import { describe, expect, it } from 'vitest';
import { BALLAST, station } from '../../../src/stations/data/ocean/ocean-ballast';
import { BallastModel, HOVER_BALLAST, UPTHRUST, kN, weightOf } from '../../../src/stations/sims/ocean/ocean-ballast.model';
import { StationSchema } from '../../../src/stations/types';

const run = (m: BallastModel, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / 0.05); i++) m.update(0.05);
};

describe('ballast tanks', () => {
  it('keeps to the station schema and the project constants', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.enrichment).toBe(true);
    expect(BALLAST.g).toBe(10);
    expect(BALLAST.density).toBe(1025);
  });
  it('weight = mass x g: 31 kN with empty tanks, 51 kN with full tanks', () => {
    expect(weightOf(0)).toBe(3100 * 10);
    expect(weightOf(0)).toBe(31000);
    expect(weightOf(BALLAST.tankMass)).toBe(51000);
    expect(weightOf(250) - weightOf(0)).toBe(2500);
  });
  it('the upward force of the water is 41 kN: density x volume x g (enrichment)', () => {
    expect(UPTHRUST).toBe(1025 * 4 * 10);
    expect(UPTHRUST).toBe(41000);
  });
  it('the forces balance with 1000 kg of seawater in the tanks, as the second check says', () => {
    expect(HOVER_BALLAST).toBe(1000);
    expect(weightOf(HOVER_BALLAST)).toBe(UPTHRUST);
    const check = station.checks[1];
    expect(check.kind === 'number' && check.answer).toBe((UPTHRUST - weightOf(0)) / 1000);
    expect(check.kind === 'number' && check.answer).toBe(10);
    expect(1000 * BALLAST.g).toBe(10000);
  });
  it('writes forces in kilonewtons', () => {
    expect(kN(31000)).toBe('31.0 kN');
    expect(kN(-2500)).toBe('2.5 kN');
    expect(kN(43500)).toBe('43.5 kN');
    expect(kN(0)).toBe('0.0 kN');
  });
  it('the diagram: 1500, 1000 and 500 kg of water give 46, 41 and 36 kN against an upward force of 41 kN', () => {
    expect(weightOf(1500)).toBe(46000);
    expect(weightOf(1000)).toBe(41000);
    expect(weightOf(500)).toBe(36000);
    expect(weightOf(1500) - UPTHRUST).toBe(5000);
    expect(weightOf(1000) - UPTHRUST).toBe(0);
    expect(UPTHRUST - weightOf(500)).toBe(5000);
  });
  it('floats at the surface with light tanks: the water pushes up only as hard as it weighs', () => {
    const m = new BallastModel();
    run(m, 5);
    expect(m.depth).toBe(0);
    expect(m.state).toBe('floating');
    expect(m.upward).toBe(m.weight);
    expect(m.resultant).toBe(0);
    m.flood(1000);
    run(m, 5);
    // exactly balanced at the surface: it stays where it is
    expect(m.depth).toBe(0);
    expect(m.resultant).toBe(0);
  });
  it('sinks when the weight is greater than the upward force: the resultant force is downwards', () => {
    const m = new BallastModel();
    m.flood(1500);
    expect(m.weight).toBe(46000);
    expect(m.excess).toBe(5000);
    m.update(0.05);
    expect(m.resultant).toBeGreaterThan(0);
    expect(m.speed).toBeGreaterThan(0);
    run(m, 15);
    expect(m.state).toBe('sinking');
    // it settles to a steady speed, where the resistance of the water balances the extra weight
    expect(m.speed).toBeCloseTo(5000 / BALLAST.resistance, 2);
    expect(m.speed).toBeCloseTo(1.25, 2);
    expect(m.resistance).toBeCloseTo(-5000, -1);
    expect(Math.abs(m.resultant)).toBeLessThan(50);
  });
  it('hovers when the forces are balanced: the resistance of the water brings it to rest', () => {
    const m = new BallastModel();
    m.flood(1500);
    run(m, 20);
    const before = m.depth;
    m.blow(500);
    expect(m.excess).toBe(0);
    run(m, 20);
    expect(m.state).toBe('hovering');
    expect(Math.abs(m.speed)).toBeLessThan(0.001);
    expect(m.resultant).toBeCloseTo(0, 0);
    // it coasts a little before it stops: speed x mass / resistance
    const coast = (1.25 * (BALLAST.emptyMass + 1000)) / BALLAST.resistance;
    expect(coast).toBeCloseTo(1.28, 2);
    expect(Math.abs(m.depth - before - coast)).toBeLessThan(0.1);
    const held = m.depth;
    run(m, 10);
    expect(m.depth).toBeCloseTo(held, 3);
  });
  it('rises when the weight is less than the upward force: the resultant force is upwards', () => {
    const m = new BallastModel();
    m.flood(2000);
    run(m, 10);
    m.blow(2000);
    expect(m.excess).toBe(-10000);
    m.update(0.05);
    expect(m.resultant).toBeLessThan(0);
    run(m, 4);
    expect(m.speed).toBeLessThan(0);
    expect(m.state).toBe('rising');
    run(m, 40);
    expect(m.depth).toBe(0);
    expect(m.state).toBe('floating');
  });
  it('rests on the bottom if the tanks stay heavy, held up by the sea bed', () => {
    const m = new BallastModel();
    m.flood(2000);
    run(m, 60);
    expect(m.depth).toBe(BALLAST.floor);
    expect(m.state).toBe('bottom');
    expect(m.support).toBe(10000);
    expect(m.resultant).toBe(0);
  });
  it('the tanks stop at full and at empty', () => {
    const m = new BallastModel();
    m.flood(9000);
    expect(m.ballast).toBe(BALLAST.tankMass);
    expect(m.fill).toBe(1);
    m.blow(9000);
    expect(m.ballast).toBe(0);
    m.blow(-50);
    m.flood(-50);
    expect(m.ballast).toBe(0);
  });
  it('is solved by sinking, hovering between the marks for three seconds, then rising, with the buttons', () => {
    const m = new BallastModel();
    for (let i = 0; i < 8; i++) m.flood(BALLAST.step); // 2000 kg: 10 kN too heavy
    let t = 0;
    while (m.depth < 28 && t < 60) {
      m.update(0.05);
      t += 0.05;
    }
    expect(m.step).toBe(1);
    for (let i = 0; i < 4; i++) m.blow(BALLAST.step); // back to 1000 kg: balanced
    run(m, 10);
    expect(m.depth).toBeGreaterThan(BALLAST.band[0]);
    expect(m.depth).toBeLessThan(BALLAST.band[1]);
    expect(m.step).toBe(2);
    for (let i = 0; i < 4; i++) m.blow(BALLAST.step);
    run(m, 30);
    expect(m.solved).toBe(true);
  });
  it('passing through the marks without stopping is not hovering', () => {
    const m = new BallastModel();
    m.flood(2000);
    run(m, 40);
    expect(m.onBottom).toBe(true);
    expect(m.step).toBe(1);
  });
});
