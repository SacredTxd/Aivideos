import { describe, expect, it } from 'vitest';
import { JET as J, station } from '../../../src/stations/data/plane/plane-jet-engine';
import { acceleration, drag, JetModel, steadySpeed } from '../../../src/stations/sims/plane/plane-jet-engine.model';
import { StationSchema } from '../../../src/stations/types';

const run = (m: JetModel, seconds: number) => {
  for (let i = 0; i < seconds * 30; i++) m.step(1 / 30);
};

describe('jet engine: the forces', () => {
  it('drag grows with speed: 10 kN at 125 m/s and 40 kN at 250 m/s', () => {
    expect(drag(0)).toBe(0);
    expect(drag(125)).toBeCloseTo(10000, 6);
    expect(drag(250)).toBeCloseTo(40000, 6);
    expect(drag(250)).toBeCloseTo(J.cruiseThrust * 1000, 6);
    let last = 0;
    for (let v = 10; v <= 300; v += 10) {
      expect(drag(v)).toBeGreaterThan(last);
      last = drag(v);
    }
  });
  it('acceleration = resultant force ÷ mass', () => {
    // 50 kN of thrust against 40 kN of drag: 10 000 N ÷ 60 000 kg
    expect(acceleration(50000, 250)).toBeCloseTo(10000 / 60000, 9);
    expect(acceleration(50000, 250)).toBeCloseTo(0.167, 3);
    // balanced forces: no acceleration
    expect(acceleration(40000, 250)).toBeCloseTo(0, 9);
    expect(acceleration(10000, 125)).toBeCloseTo(0, 9);
    // less thrust than drag: the jet slows down
    expect(acceleration(30000, 250)).toBeCloseTo(-10000 / 60000, 9);
    expect(acceleration(0, 250)).toBeCloseTo(-40000 / 60000, 9);
  });
  it('the steady speed is where drag equals thrust', () => {
    expect(steadySpeed(40000)).toBeCloseTo(250, 6);
    expect(steadySpeed(10000)).toBeCloseTo(125, 6);
    expect(steadySpeed(50000)).toBeCloseTo(279.5, 1);
    for (const kN of [5, 20, 35, 50]) expect(drag(steadySpeed(kN * 1000))).toBeCloseTo(kN * 1000, 6);
  });
  it('Newton\'s third law: the engine pushes the air as hard as the air pushes the engine, at every setting', () => {
    const m = new JetModel();
    for (let kN = 0; kN <= J.maxThrust; kN += 5) {
      m.setThrust(kN);
      expect(m.onAir).toBe(m.thrust);
      expect(m.thrust).toBe(kN * 1000);
    }
  });
});

describe('jet engine: the flight', () => {
  it('starts in steady flight: thrust 10 kN, drag 10 kN, no resultant force, constant speed', () => {
    const m = new JetModel();
    expect(m.thrust).toBe(10000);
    expect(m.drag).toBeCloseTo(10000, 6);
    expect(m.resultant).toBeCloseTo(0, 6);
    run(m, 5);
    expect(m.speed).toBeCloseTo(125, 6);
    expect(m.steady).toBe(true);
    expect(m.solved).toBe(false);
  });
  it('more thrust than drag: the jet speeds up, the drag grows, and the speed levels off when they balance', () => {
    const m = new JetModel();
    m.setThrust(40);
    expect(m.resultant).toBeCloseTo(30000, 6); // forwards
    expect(m.acceleration).toBeCloseTo(0.5, 9);
    let last = m.speed;
    let lastGain = Infinity;
    for (let i = 0; i < 12; i++) {
      run(m, 1);
      const gain = m.speed - last;
      expect(gain).toBeGreaterThan(0);
      expect(gain).toBeLessThan(lastGain); // it gains less each minute: the resultant force is shrinking
      last = m.speed;
      lastGain = gain;
    }
    run(m, 30);
    expect(m.speed).toBeCloseTo(250, 1);
    expect(m.drag).toBeCloseTo(40000, -1);
    expect(Math.abs(m.resultant)).toBeLessThan(50);
  });
  it('follows the exact solution for a steady thrust from rest: v = v_steady × tanh(t ÷ tau)', () => {
    const m = new JetModel();
    m.speed = 0;
    m.setThrust(50);
    const vs = steadySpeed(50000);
    const tau = J.mass / (J.dragFactor * vs);
    expect(tau).toBeCloseTo(335.4, 1);
    for (let i = 0; i < 8; i++) {
      run(m, 1);
      expect(m.time).toBeCloseTo((i + 1) * 60, 6);
      expect(m.speed).toBeCloseTo(vs * Math.tanh(m.time / tau), 2);
    }
  });
  it('less thrust than drag: the jet slows down to a lower steady speed, and never goes backwards', () => {
    const m = new JetModel();
    m.speed = 250;
    m.setThrust(10);
    expect(m.resultant).toBeCloseTo(-30000, 6); // backwards
    run(m, 60);
    expect(m.speed).toBeCloseTo(125, 0);
    m.setThrust(0);
    run(m, 120);
    expect(m.speed).toBeGreaterThanOrEqual(0);
    expect(m.speed).toBeLessThan(20);
  });
  it('the cruise is found only with 40 kN: passing through 250 m/s at full thrust does not count', () => {
    const m = new JetModel();
    m.setThrust(50);
    let passed = false;
    for (let i = 0; i < 30 * 30; i++) {
      m.step(1 / 30);
      if (m.speed > 250) passed = true;
    }
    expect(passed).toBe(true);
    expect(m.speed).toBeCloseTo(279.5, 0);
    expect(m.solved).toBe(false);
    // 39 kN and 41 kN settle near 247 m/s and 253 m/s: steady, but not the cruise asked for
    for (const kN of [39, 41]) {
      m.setThrust(kN);
      run(m, 60);
      expect(m.steady).toBe(true);
      expect(Math.abs(m.speed - 250)).toBeGreaterThan(3);
      expect(m.solved).toBe(false);
    }
    m.setThrust(40);
    run(m, 30);
    expect(m.speed).toBeCloseTo(250, 0);
    expect(m.solved).toBe(true);
  });
  it('can be done with the buttons alone: 5 kN steps up to full thrust, then back to 40 kN', () => {
    const m = new JetModel();
    for (let i = 0; i < 8; i++) m.setThrust(m.thrustKN + J.step);
    expect(m.thrustKN).toBe(50);
    run(m, 6);
    m.setThrust(m.thrustKN - J.step);
    m.setThrust(m.thrustKN - J.step);
    expect(m.thrustKN).toBe(40);
    run(m, 25);
    expect(m.solved).toBe(true);
  });
});

describe('jet engine: the station', () => {
  it('is a valid station and its checks agree with the model', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    const [pair, cruise] = station.checks;
    if (pair.kind !== 'mcq' || cruise.kind !== 'mcq') throw new Error('both checks should be multiple choice');
    expect(pair.options[pair.answer]).toMatch(/engine on the air.*air on the engine/);
    expect(cruise.options[cruise.answer]).toBe('40 kN');
    expect(drag(J.cruise)).toBe(40000);
    expect(station.explain.join(' ')).toContain('40 kN');
  });
});
