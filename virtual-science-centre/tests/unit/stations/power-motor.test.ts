import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/power/power-motor';
import { MOTOR, MotorModel, cross, current, currentInSide, fieldDirection, forceDirection, forceOnSide, onGap, sideAt, spinDirection, steadySpeed, turningEffect, type Vec } from '../../../src/stations/sims/power/power-motor.model';

const TAU = Math.PI * 2;
const run = (m: MotorModel, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 120) m.step(1 / 120);
};

describe('open motor: directions', () => {
  it('the cross product is right-handed', () => {
    expect(cross([1, 0, 0], [0, 1, 0])).toEqual([0, 0, 1]);
    expect(cross([0, 0, 1], [1, 0, 0])).toEqual([0, 1, 0]);
  });
  // Fleming's left-hand rule, worked by hand for a viewer in front of the motor (x right, y up, z towards the
  // viewer). First finger = field, second finger = current, thumb = force.
  //   field to the right, current towards the viewer: thumb up
  //   field to the right, current away from the viewer: thumb down
  //   field to the left, current towards the viewer: thumb down
  //   field to the left, current away from the viewer: thumb up
  const LEFT_HAND: [string, Vec, Vec, Vec][] = [
    ['field right, current towards', [1, 0, 0], [0, 0, 1], [0, 1, 0]],
    ['field right, current away', [1, 0, 0], [0, 0, -1], [0, -1, 0]],
    ['field left, current towards', [-1, 0, 0], [0, 0, 1], [0, -1, 0]],
    ['field left, current away', [-1, 0, 0], [0, 0, -1], [0, 1, 0]],
  ];
  it.each(LEFT_HAND)('agrees with the left-hand rule: %s', (_name, field, flow, force) => {
    expect(forceDirection(flow, field)).toEqual(force);
  });
  it('the field points from the north pole to the south pole', () => {
    expect(fieldDirection(1)).toEqual([1, 0, 0]);
    expect(fieldDirection(-1)).toEqual([-1, 0, 0]);
    expect(fieldDirection(0)).toEqual([0, 0, 0]);
  });
  it('current runs away from the visitor in the side next to the positive brush and back in the other', () => {
    // coil flat, side A on the right; positive lead on the left terminal
    expect(sideAt('A', 0).x).toBe(1);
    expect(currentInSide('B', 0, 1)).toBe(-1);
    expect(currentInSide('A', 0, 1)).toBe(1);
    // leads swapped
    expect(currentInSide('B', 0, -1)).toBe(1);
    expect(currentInSide('A', 0, -1)).toBe(-1);
    // circuit open
    expect(currentInSide('A', 0, 0)).toBe(0);
  });
  it('the forces on the two sides are opposite, in all four arrangements, and match the left-hand rule', () => {
    for (const leads of [1, -1] as const)
      for (const magnet of [1, -1] as const) {
        const a = forceOnSide('A', 0, leads, magnet);
        const b = forceOnSide('B', 0, leads, magnet);
        expect(a).toBe(-b);
        // side A is on the right: it is pushed up when leads x magnet is +1, and that turns the coil anticlockwise
        expect(a).toBe(leads * magnet);
        expect(spinDirection(leads, magnet)).toBe(leads * magnet);
        expect(Math.sign(turningEffect(0, leads, magnet, 1))).toBe(leads * magnet);
      }
    // positive on the left, north on the left: left side down, right side up, anticlockwise
    expect(forceOnSide('B', 0, 1, 1)).toBe(-1);
    expect(forceOnSide('A', 0, 1, 1)).toBe(1);
    expect(spinDirection(1, 1)).toBe(1);
  });
  it('reversing the current or the field reverses the turning effect; reversing both does not', () => {
    const base = turningEffect(0.4, 1, 1, 1);
    expect(turningEffect(0.4, -1, 1, 1)).toBeCloseTo(-base, 10);
    expect(turningEffect(0.4, 1, -1, 1)).toBeCloseTo(-base, 10);
    expect(turningEffect(0.4, -1, -1, 1)).toBeCloseTo(base, 10);
  });
  it('the split ring reverses the current in each side every half turn, so the turning effect keeps its direction', () => {
    // side A on the right, then half a turn later on the left: its current has reversed
    expect(currentInSide('A', 0.3, 1)).toBe(1);
    expect(currentInSide('A', 0.3 + Math.PI, 1)).toBe(-1);
    for (let a = 0; a < TAU; a += 0.05) expect(turningEffect(a, 1, 1, 1)).toBeGreaterThanOrEqual(0);
    for (let a = 0; a < TAU; a += 0.05) expect(turningEffect(a, -1, 1, 1)).toBeLessThanOrEqual(0);
  });
  it('the turning effect is greatest with the coil flat along the field and zero with it upright, where the brushes are on the gaps', () => {
    expect(turningEffect(0, 1, 1, 1)).toBeCloseTo(1, 10);
    expect(turningEffect(Math.PI / 3, 1, 1, 1)).toBeCloseTo(0.5, 10);
    expect(onGap(Math.PI / 2)).toBe(true);
    expect(onGap(Math.PI / 2 + MOTOR.gap * 0.9)).toBe(true);
    expect(onGap(Math.PI / 2 + MOTOR.gap * 1.1)).toBe(false);
    expect(turningEffect(Math.PI / 2, 1, 1, 1)).toBe(0);
    expect(currentInSide('A', Math.PI / 2, 1)).toBe(0);
  });
});

describe('open motor: figures', () => {
  it('one cell drives 1.0 A and two cells in series drive 2.0 A: I = V / R', () => {
    expect(current(1)).toBeCloseTo(1.5 / 1.5, 10);
    expect(current(1)).toBe(1);
    expect(current(2)).toBeCloseTo(3.0 / 1.5, 10);
    expect(current(2)).toBe(2);
    const check = station.checks[1];
    expect(check.kind === 'number' && check.answer).toBe(current(2));
  });
  it('twice the current gives twice the turning effect', () => {
    expect(turningEffect(0.2, 1, 1, 2) / turningEffect(0.2, 1, 1, 1)).toBeCloseTo(2, 10);
  });
  it('the model settles at 1.0 turn each second with one cell and 2.0 with two', () => {
    expect(steadySpeed(1)).toBe(1);
    expect(steadySpeed(2)).toBe(2);
    for (const cells of [1, 2] as const) {
      const m = new MotorModel();
      m.leads = 1;
      m.cells = cells;
      run(m, 8);
      const from = m.angle;
      run(m, 10);
      expect((m.angle - from) / TAU / 10).toBeGreaterThan(steadySpeed(cells) * 0.93);
      expect((m.angle - from) / TAU / 10).toBeLessThan(steadySpeed(cells) * 1.07);
      expect(m.shown).toBeGreaterThan(steadySpeed(cells) * 0.85);
      expect(m.shown).toBeLessThan(steadySpeed(cells) * 1.15);
    }
  });
  it('spins anticlockwise with positive on the left and north on the left, and the other way after either change', () => {
    const m = new MotorModel();
    m.leads = 1;
    run(m, 4);
    expect(m.speed).toBeGreaterThan(0);
    m.leads = -1;
    run(m, 6);
    expect(m.speed).toBeLessThan(0);
    m.magnet = -1;
    run(m, 6);
    expect(m.speed).toBeGreaterThan(0);
  });
  it('does not turn with the circuit open or the magnet lifted away', () => {
    const open = new MotorModel();
    run(open, 3);
    expect(open.speed).toBe(0);
    expect(open.amps).toBe(0);
    const lifted = new MotorModel();
    lifted.leads = 1;
    lifted.magnet = 0;
    run(lifted, 3);
    expect(lifted.speed).toBe(0);
    expect(lifted.amps).toBe(1);
  });
  it('cannot start from the upright position, where the brushes are on the gaps, until it is nudged', () => {
    const m = new MotorModel();
    m.hold(Math.PI / 2);
    m.release();
    m.leads = 1;
    run(m, 2);
    expect(m.speed).toBe(0);
    expect(m.stuck).toBe(true);
    m.nudge();
    run(m, 4);
    expect(m.speed).toBeGreaterThan(0);
  });
  it('is solved by spinning it both ways by the leads and by the magnet, running two cells and saying it turns faster', () => {
    const m = new MotorModel();
    m.leads = 1;
    run(m, 5);
    expect([...m.seen]).toEqual(['1,1']);
    m.leads = -1;
    run(m, 7);
    expect(m.byLeads).toBe(true);
    expect(m.byMagnet).toBe(false);
    expect(m.spunBothWays).toBe(true);
    m.magnet = -1;
    run(m, 7);
    expect(m.byMagnet).toBe(true);
    expect(m.twoCellsRun).toBe(false);
    m.cells = 2;
    run(m, 4);
    expect(m.twoCellsRun).toBe(true);
    expect(m.solved).toBe(false);
    m.answer = 'reverse';
    expect(m.solved).toBe(false);
    m.answer = 'faster';
    expect(m.solved).toBe(true);
  });
  it('turning the coil by hand does not count as the motor spinning', () => {
    const m = new MotorModel();
    m.leads = 1;
    for (let i = 0; i < 600; i++) {
      m.hold(m.angle + 0.05);
      m.step(1 / 60);
    }
    expect(m.seen.size).toBe(0);
  });
  it('the first check agrees with the model', () => {
    const check = station.checks[0];
    expect(check.kind === 'mcq' && check.options[check.answer]).toBe('Swapping the battery leads only');
    expect(spinDirection(-1, 1)).toBe(-spinDirection(1, 1));
    expect(spinDirection(-1, -1)).toBe(spinDirection(1, 1));
  });
});
