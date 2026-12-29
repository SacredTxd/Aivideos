import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/rocket/rocket-gravity';
import { EARTH, FAR, field, fieldAt, FINDS, GravityModel, GROUND, HEIGHT, MASS, NEAR, orbitSpeed, orbitTime, tellField, tellForce, tellKm } from '../../../src/stations/sims/rocket/rocket-gravity.model';

describe('gravity in space', () => {
  it('has a field of 9.8 N/kg on the ground and 8.7 N/kg at 400 km', () => {
    expect(GROUND).toBeCloseTo(9.82, 2);
    expect(tellField(GROUND)).toBe('9.8\u00a0N/kg');
    expect(HEIGHT).toBe(400);
    expect(fieldAt(6771)).toBeCloseTo(8.69, 2);
    expect(3.99e14 / 6.771e6 ** 2).toBeCloseTo(8.7, 1);
    expect(tellField(field(NEAR))).toBe('8.7\u00a0N/kg');
  });

  it('pulls on the student and the suit with 870 N, and on the ball with 1.7 N', () => {
    expect(MASS.you * 8.7).toBeCloseTo(870, 6);
    expect(tellForce(MASS.you * field(NEAR))).toBe('870\u00a0N');
    expect(tellForce(MASS.ball * field(NEAR))).toBe('1.7\u00a0N');
  });

  it('is a quarter as strong at two radii and a ninth at three', () => {
    expect(field(2) / GROUND).toBeCloseTo(1 / 4, 10);
    expect(field(3) / GROUND).toBeCloseTo(1 / 9, 10);
    expect(FINDS.map((f) => tellField(GROUND / f.share))).toEqual(['2.5\u00a0N/kg', '1.1\u00a0N/kg']);
    expect(tellKm(2 * EARTH.radius)).toBe('12\u00a0740\u00a0km');
  });

  it('goes round at 7.7 km/s in 92 minutes at 400 km, and in one day at 42 200 km', () => {
    expect(orbitSpeed(6771)).toBeCloseTo(7.67, 2);
    expect(orbitTime(6771) / 60).toBeCloseTo(92.4, 1);
    expect(orbitTime(42164) / 3600).toBeCloseTo(23.93, 2);
    // T² is proportional to r³
    expect((orbitTime(20000) / orbitTime(10000)) ** 2).toBeCloseTo(8, 6);
    // the centripetal acceleration is the field strength: the reason why nothing presses on anyone
    expect((orbitSpeed(6771) * 1000) ** 2 / 6.771e6).toBeCloseTo(fieldAt(6771), 6);
  });

  it('is solved with the ball let go and both places found, by the buttons alone', () => {
    const m = new GravityModel();
    expect(m.step(1)).toBe(false);
    expect(m.at).toBe(NEAR);
    m.ball = true;
    const found: number[] = [];
    for (let i = 0; i < 25 && !m.solved; i++) if (m.step(1)) found.push(Math.round(m.at * 100) / 100);
    expect(found).toEqual([2, 3]);
    expect(m.solved).toBe(true);
    for (let i = 0; i < 80; i++) m.step(1);
    expect(m.at).toBe(FAR);
    for (let i = 0; i < 80; i++) m.step(-1);
    expect(m.at).toBe(NEAR);
  });

  it('finds the ninth only after the quarter, and nothing far from either place', () => {
    const m = new GravityModel();
    m.ball = true;
    expect(m.go(3)).toBe(false);
    expect(m.go(2.05)).toBe(false);
    expect(m.go(1.98)).toBe(true);
    expect(m.go(3.02)).toBe(true);
  });

  it('asks for 200 × 6.0 = 1200 N', () => {
    const check = station.checks[1];
    expect(check.kind === 'number' && check.answer).toBe(200 * 6);
  });
});
