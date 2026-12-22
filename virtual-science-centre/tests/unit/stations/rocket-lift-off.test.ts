import { describe, expect, it } from 'vitest';
import { LIFT_OFF, station } from '../../../src/stations/data/rocket/rocket-lift-off';
import { LiftOffModel, acceleration, burnRate, massAfter, resultant, timeToReach, weight } from '../../../src/stations/sims/rocket/rocket-lift-off.model';

const run = (m: LiftOffModel, seconds: number, dt = 0.05) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) m.step(dt);
};

describe('lift-off', () => {
  it("works the brief's check: 500 000 kg and 7 500 000 N give 5 000 000 N, 2 500 000 N and 5 m/s²", () => {
    expect(weight(500_000)).toBe(5_000_000);
    expect(resultant(7_500_000, 500_000)).toBe(2_500_000);
    expect(acceleration(7_500_000, 500_000)).toBe(5);
    expect(LIFT_OFF.mass).toBe(500_000);
    expect(LIFT_OFF.fullThrust).toBe(7_500_000);
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(acceleration(LIFT_OFF.fullThrust, LIFT_OFF.mass));
    expect(check.kind === 'number' && check.unit).toBe('m/s²');
  });

  it('burns 2500 kg of fuel each second at full thrust, and all 300 000 kg in 120 s', () => {
    expect(burnRate(LIFT_OFF.fullThrust)).toBe(2500);
    expect(LIFT_OFF.propellant / burnRate(LIFT_OFF.fullThrust)).toBe(120);
    expect(massAfter(LIFT_OFF.fullThrust, 12.5)).toBe(468_750);
    expect(massAfter(LIFT_OFF.fullThrust, 500)).toBe(200_000);
  });

  it('reaches 6 m/s² after 12.5 s of full thrust: the mass is then 468 750 kg', () => {
    expect(timeToReach(LIFT_OFF.fullThrust, LIFT_OFF.goal)).toBeCloseTo(12.5, 10);
    const m = massAfter(LIFT_OFF.fullThrust, 12.5);
    expect(weight(m)).toBe(4_687_500);
    expect(resultant(LIFT_OFF.fullThrust, m)).toBe(2_812_500);
    expect(acceleration(LIFT_OFF.fullThrust, m)).toBeCloseTo(6, 10);
  });

  it('as the mass falls, the weight falls and the resultant force and the acceleration both grow', () => {
    const early = massAfter(LIFT_OFF.fullThrust, 0);
    const late = massAfter(LIFT_OFF.fullThrust, 60);
    expect(late).toBe(350_000);
    expect(weight(late)).toBeLessThan(weight(early));
    expect(resultant(LIFT_OFF.fullThrust, late)).toBeGreaterThan(resultant(LIFT_OFF.fullThrust, early));
    expect(acceleration(LIFT_OFF.fullThrust, late)).toBeCloseTo(7_500_000 / 350_000 - 10, 10);
    expect(acceleration(LIFT_OFF.fullThrust, late)).toBeGreaterThan(acceleration(LIFT_OFF.fullThrust, early));
  });

  it('stays on its table while the thrust is less than the weight, with no resultant force', () => {
    const m = new LiftOffModel();
    m.setThrust(4_000_000);
    run(m, 2);
    expect(m.height).toBe(0);
    expect(m.lifted).toBe(false);
    expect(m.resultant).toBe(0);
    expect(m.acceleration).toBe(0);
    // the engines are burning all the same, so the rocket is getting lighter
    expect(m.mass).toBeCloseTo(500_000 - (4_000_000 / 3000) * 2, 3);
    expect(m.weight).toBeLessThan(5_000_000);
  });

  it('on the table the support force makes up what the thrust lacks: support = weight - thrust', () => {
    const m = new LiftOffModel();
    // engines off: the table carries the whole weight
    expect(m.support).toBe(5_000_000);
    expect(m.resultant).toBe(0);
    m.setThrust(4_500_000);
    // before any fuel has burnt: 5 000 000 N - 4 500 000 N
    expect(m.support).toBe(500_000);
    expect(m.push + m.support - m.weight).toBe(0);
    run(m, 1);
    // 4 500 000 N / 3000 m/s = 1500 kg of fuel each second: the weight is 15 000 N less, and so is the support
    expect(m.mass).toBeCloseTo(498_500, 6);
    expect(m.support).toBeCloseTo(485_000, 3);
    expect(m.resultant).toBe(0);
    // once the thrust exceeds the weight the table pushes no more, and in flight there is no table
    m.setThrust(7_500_000);
    expect(m.support).toBe(0);
    run(m, 2);
    expect(m.lifted).toBe(true);
    expect(m.support).toBe(0);
  });

  it('the lever moves in steps of 500 000 N between zero and full thrust', () => {
    const m = new LiftOffModel();
    m.setThrust(5_260_000);
    expect(m.thrust).toBe(5_500_000);
    m.setThrust(9_000_000);
    expect(m.thrust).toBe(7_500_000);
    m.setThrust(-1);
    expect(m.thrust).toBe(0);
  });

  it('climbs as the rocket equation says: speed = exhaust speed × ln(m0/m) − g t', () => {
    const m = new LiftOffModel();
    m.setThrust(LIFT_OFF.fullThrust);
    run(m, 10);
    const mass = massAfter(LIFT_OFF.fullThrust, 10);
    expect(m.mass).toBeCloseTo(mass, 3);
    const speed = LIFT_OFF.exhaustSpeed * Math.log(LIFT_OFF.mass / mass) - LIFT_OFF.g * 10;
    expect(m.speed).toBeCloseTo(speed, 0);
    expect(m.speed).toBeGreaterThan(50); // faster than the 50 m/s a steady 5 m/s² would give
    expect(m.height).toBeGreaterThan(250);
    expect(m.acceleration).toBeCloseTo(acceleration(LIFT_OFF.fullThrust, mass), 2);
  });

  it('is solved by the buttons alone: full thrust held until the acceleration reaches 6 m/s²', () => {
    const m = new LiftOffModel();
    for (let i = 0; i < 15; i++) m.setThrust(m.thrust + LIFT_OFF.thrustStep);
    expect(m.thrust).toBe(LIFT_OFF.fullThrust);
    run(m, 12);
    expect(m.solved).toBe(false);
    run(m, 1);
    expect(m.solved).toBe(true);
    expect(m.clock).toBeGreaterThan(12.4);
    // the graph starts at 5 m/s² and rises
    expect(m.samples[0].a).toBeCloseTo(5, 1);
    expect(m.samples[m.samples.length - 1].a).toBeGreaterThan(6);
    for (let i = 1; i < m.samples.length; i++) expect(m.samples[i].a).toBeGreaterThan(m.samples[i - 1].a);
  });

  it('is not solved on the table, however long the engines run below the weight', () => {
    const m = new LiftOffModel();
    m.setThrust(2_000_000);
    run(m, 30);
    expect(m.solved).toBe(false);
    expect(m.height).toBe(0);
  });

  it('at exactly 5 000 000 N the rocket only creeps up, as its weight falls below the thrust', () => {
    const m = new LiftOffModel();
    m.setThrust(5_000_000);
    run(m, 3);
    expect(m.lifted).toBe(true);
    expect(m.acceleration).toBeGreaterThan(0);
    expect(m.acceleration).toBeLessThan(0.2);
    expect(m.height).toBeLessThan(1);
  });

  it('stops its engines when the fuel is used up, 120 s after full thrust began', () => {
    const m = new LiftOffModel();
    m.setThrust(LIFT_OFF.fullThrust);
    run(m, 119);
    expect(m.spent).toBe(false);
    run(m, 1.5);
    expect(m.spent).toBe(true);
    expect(m.mass).toBe(200_000);
    expect(m.push).toBe(0);
  });

  it('a new rocket starts full, at rest and with an empty graph, but the stamp is kept', () => {
    const m = new LiftOffModel();
    m.setThrust(LIFT_OFF.fullThrust);
    run(m, 14);
    expect(m.solved).toBe(true);
    m.reset();
    expect(m.mass).toBe(500_000);
    expect(m.height).toBe(0);
    expect(m.thrust).toBe(0);
    expect(m.samples.length).toBe(0);
    expect(m.solved).toBe(true);
  });

  it('the second check says why the acceleration grows', () => {
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toMatch(/mass falls/);
  });
});
