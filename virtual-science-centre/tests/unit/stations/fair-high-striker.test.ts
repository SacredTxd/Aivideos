import { describe, expect, it } from 'vitest';
import { STRIKER, station } from '../../../src/stations/data/fair/fair-high-striker';
import { Mallet, StrikerModel, comparedWithStandard, dropEnergy, energyFor, headEnergy, headSpeedFor, heightFor, hitOf, launchSpeed, reading } from '../../../src/stations/sims/fair/fair-high-striker.model';

const run = (m: StrikerModel, seconds: number, dt = 1 / 120) => {
  const seen: string[] = [];
  for (let t = 0; t < seconds - 1e-9; t += dt) seen.push(...m.step(dt));
  return seen;
};
const hit = (m: StrikerModel, energy: number) => {
  const result = m.strike(energy);
  if (result === 'hit') run(m, 3);
  return result;
};

describe('high striker: the figures', () => {
  it('ringing the bell with the 2.0 kg puck takes mgh = 2.0 × 10 × 5.0 = 100 J', () => {
    expect(energyFor(2, 5)).toBe(100);
    expect(heightFor(100, 2)).toBe(5);
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(energyFor(STRIKER.standard, STRIKER.bell));
    expect(station.explain[2]).toContain('2.0 kg × 10 N/kg × 5.0 m = 100 J');
  });
  it('with 100 J the 2.0 kg puck leaves at 10 m/s: ½ × 2.0 × 10² = 100 J', () => {
    expect(launchSpeed(100, 2)).toBe(10);
    expect(0.5 * 2 * 10 ** 2).toBe(100);
    expect(station.explain[2]).toContain('½ × 2.0 × 10² = 100 J');
  });
  it('60 J lifts the 2.0 kg puck 3.0 m: short of the bell', () => {
    expect(heightFor(60, 2)).toBe(3);
    expect(hitOf(60, 2)).toMatchObject({ height: 3, rang: false });
    expect(station.explain[2]).toContain('60 J ÷ (2.0 kg × 10 N/kg) = 3.0 m');
  });
  it('the same 100 J sends 1.0 kg to 10 m (stopped by the bell at 5.0 m), 2.0 kg to 5.0 m and 4.0 kg to 2.5 m', () => {
    expect(STRIKER.pucks.map((m) => heightFor(100, m))).toEqual([10, 5, 2.5]);
    expect(hitOf(100, 1)).toMatchObject({ free: 10, height: 5, rang: true });
    expect(hitOf(100, 2)).toMatchObject({ free: 5, height: 5, rang: true });
    expect(hitOf(100, 4)).toMatchObject({ free: 2.5, height: 2.5, rang: false });
    expect(station.explain[3]).toContain('100 J ÷ (4.0 kg × 10 N/kg) = 2.5 m');
    expect(station.explain[3]).toContain('100 J ÷ (1.0 kg × 10 N/kg) = 10 m');
  });
  it('for the same energy the height is inversely proportional to the mass', () => {
    expect(comparedWithStandard(1)).toBe('twice');
    expect(comparedWithStandard(2)).toBe('same');
    expect(comparedWithStandard(4)).toBe('half');
    for (const e of [40, 85, 120]) {
      expect(heightFor(e, 4) / heightFor(e, 2)).toBeCloseTo(0.5, 12);
      expect(heightFor(e, 1) / heightFor(e, 2)).toBeCloseTo(2, 12);
    }
  });
  it('the second check: 80 J sends 2.0 kg up 4.0 m and 4.0 kg up 2.0 m', () => {
    expect(energyFor(2, 4)).toBe(80);
    expect(heightFor(80, 4)).toBe(2);
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toBe('2.0 m');
  });
  it('the mallet: a 4.0 kg head needs 7.1 m/s for 100 J, and falling by itself from 83° gives about 40 J', () => {
    expect(headEnergy(headSpeedFor(100))).toBeCloseTo(100, 9);
    expect(headSpeedFor(100)).toBeCloseTo(7.07, 2);
    // mgh of the head: 4.0 × 10 × 1.0 × sin 83°
    expect(dropEnergy(STRIKER.maxAngle)).toBeCloseTo(39.7, 1);
    expect(dropEnergy(STRIKER.maxAngle)).toBeLessThan(energyFor(STRIKER.standard, STRIKER.bell));
  });
  it('the reading goes in steps of 5 J and stops at 160 J', () => {
    expect(reading(97.4)).toBe(95);
    expect(reading(97.6)).toBe(100);
    expect(reading(400)).toBe(160);
    for (const e of STRIKER.swings) expect(reading(e)).toBe(e);
  });
});

describe('high striker: the mallet', () => {
  it('let go from rest it meets the pad with the energy its head lost in falling', () => {
    const mallet = new Mallet();
    mallet.hold(STRIKER.maxAngle, 0);
    mallet.release();
    let speed: number | null = null;
    for (let i = 0; i < 600 && speed === null; i++) speed = mallet.step(1 / 60);
    expect(speed).not.toBe(null);
    expect(headEnergy(speed!)).toBeCloseTo(dropEnergy(STRIKER.maxAngle), 0);
    expect(mallet.angle).toBe(0);
  });
  it('a swing by button arrives with the energy asked for', () => {
    for (const energy of STRIKER.swings) {
      const mallet = new Mallet();
      mallet.hold(STRIKER.maxAngle, 0);
      mallet.swing(energy);
      let speed: number | null = null;
      for (let i = 0; i < 600 && speed === null; i++) speed = mallet.step(1 / 60);
      expect(reading(headEnergy(speed!))).toBe(energy);
    }
  });
  it('a hand that brings it down faster gives more energy', () => {
    const blow = (seconds: number) => {
      const mallet = new Mallet();
      const steps = Math.round(seconds * 60);
      for (let i = 0; i <= steps; i++) mallet.hold(STRIKER.maxAngle * (1 - i / steps), i / 60);
      return headEnergy(mallet.step(1 / 60)!);
    };
    expect(blow(0.2)).toBeGreaterThan(blow(0.4));
    // 1.45 rad in 0.2 s is 7.25 rad/s: ½ × 4.0 × 7.25² = 105 J
    expect(blow(0.2)).toBeCloseTo(105, -1);
  });
  it('resting on the pad is not a blow', () => {
    const mallet = new Mallet();
    mallet.hold(0.01, 0);
    mallet.hold(0, 0.1);
    expect(mallet.step(1 / 60)).toBe(null);
  });
});

describe('high striker: the experiment', () => {
  it('a 60 J hit rises 3.0 m in 0.77 s and falls back; a 100 J hit rings the bell after 1.0 s', () => {
    const m = new StrikerModel();
    expect(m.strike(60)).toBe('hit');
    let seen = run(m, 0.7);
    expect(seen).toEqual([]);
    seen = run(m, 0.2);
    expect(seen).toEqual(['top']);
    expect(m.last).toMatchObject({ energy: 60, height: 3, rang: false });
    expect(run(m, 2)).toEqual(['back']);
    expect(m.y).toBe(0);
    m.strike(100);
    seen = run(m, 1.05);
    expect(seen).toEqual(['bell']);
    expect(m.leastRing).toBe(100);
    expect(m.mostShort).toBe(60);
    expect(m.found).toBe(true);
  });
  it('a harder hit still stops at the bell', () => {
    const m = new StrikerModel();
    m.strike(140);
    let top = 0;
    for (let i = 0; i < 400; i++) {
      m.step(1 / 120);
      top = Math.max(top, m.y);
    }
    expect(top).toBeLessThanOrEqual(STRIKER.bell + 1e-9);
    expect(top).toBeGreaterThan(STRIKER.bell - 0.2);
  });
  it('another puck must be predicted before it is hit, and the hit tests the prediction', () => {
    const m = new StrikerModel();
    hit(m, 60);
    hit(m, 100);
    expect(m.solved).toBe(false);
    expect(m.fit(4)).toBe(true);
    expect(hit(m, 100)).toBe('predict');
    expect(m.predict('half')).toBe(true);
    expect(hit(m, 80)).toBe('hit');
    expect(m.prediction?.hit).toMatchObject({ mass: 4, energy: 80, height: 2 });
    expect(comparedWithStandard(4)).toBe(m.prediction?.guess);
    expect(m.solved).toBe(true);
  });
  it('too light a tap does nothing', () => {
    const m = new StrikerModel();
    expect(m.strike(0)).toBe('weak');
    expect(m.flying).toBe(false);
  });
});
