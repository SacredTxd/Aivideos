import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/power/power-greenhouse';
import { CO2, GH, GreenhouseModel, absorbed, co2Rise, given, outgoing, returned, settles } from '../../../src/stations/sims/power/power-greenhouse.model';

const run = (m: GreenhouseModel, seconds: number, dt = 1 / 60) => {
  for (let t = 0; t < seconds; t += dt) m.step(dt);
};

describe('greenhouse: the energy balance', () => {
  it('with no greenhouse gases the ground settles at −18 °C', () => {
    expect(Math.round(settles(0))).toBe(-18);
    expect(outgoing(settles(0), 0)).toBeCloseTo(240, 6);
  });
  it('six molecules give about 15 °C and a seventh makes it warmer', () => {
    expect(Math.round(settles(6))).toBe(15);
    expect(Math.round(settles(7))).toBe(24);
    expect(settles(7)).toBeGreaterThan(settles(6) + 5);
    // of the numbers on the tray only six gives an answer in the wanted range
    for (let n = 0; n <= GH.most; n++) expect(settles(n) >= GH.want[0] && settles(n) <= GH.want[1]).toBe(n === 6);
  });
  it('energy is conserved: what the ground gives out goes to space or comes back', () => {
    for (let n = 0; n <= GH.most; n++) for (const t of [-18, 0, 15, 30]) expect(outgoing(t, n) + returned(t, n)).toBeCloseTo(given(t), 9);
  });
  it('the gases take in no more than all of the infrared', () => {
    expect(absorbed(GH.most)).toBeLessThan(1);
  });
  it('sunlight in is the same whatever the gases', () => {
    const m = new GreenhouseModel();
    m.put(7);
    expect(m.in).toBe(240);
  });
  it('one more molecule: less leaves than comes in, then the ground warms until they are equal again', () => {
    const m = new GreenhouseModel();
    m.put(6);
    run(m, 20);
    expect(m.balanced).toBe(true);
    const before = m.ground;
    m.put(7);
    expect(m.out).toBeLessThan(m.in);
    run(m, 20);
    expect(m.balanced).toBe(true);
    expect(m.ground).toBeGreaterThan(before);
    expect(m.ground).toBeCloseTo(settles(7), 0);
  });
  it('does not matter how long a frame is', () => {
    const a = new GreenhouseModel();
    const b = new GreenhouseModel();
    a.put(6);
    b.put(6);
    run(a, 3, 1 / 60);
    run(b, 3, 1 / 10);
    expect(a.ground).toBeCloseTo(b.ground, 0);
  });
  it('is finished by: bare Earth, molecules up to 15 °C, one more, balance again', () => {
    const m = new GreenhouseModel();
    run(m, 1.5);
    expect(m.bare).toBe(true);
    for (let n = 1; n <= 6; n++) {
      m.put(n);
      run(m, 1);
    }
    run(m, 12);
    expect(m.mild).toBe(true);
    expect(m.solved).toBe(false);
    m.put(7);
    run(m, 0.5);
    expect(m.tipped).toBe(true);
    expect(m.solved).toBe(false);
    run(m, 15);
    expect(m.solved).toBe(true);
  });
  it('is not finished by putting all seven in at once', () => {
    const m = new GreenhouseModel();
    run(m, 1.5);
    m.put(7);
    run(m, 30);
    expect(m.solved).toBe(false);
  });
});

describe('greenhouse: figures in the text', () => {
  it('carbon dioxide has gone up by about a half', () => {
    expect(CO2.before).toBe(280);
    expect(Math.round(co2Rise)).toBe(53);
  });
  it('15 °C with the greenhouse effect is 33 °C above −18 °C without it', () => {
    expect(15 - -18).toBe(33);
  });
  it('the number check: 240 J in and 230 J out is 10 J gained by each square metre each second, 600 J in a minute', () => {
    const c = station.checks[1];
    expect(c.kind === 'number' && c.answer).toBe((240 - 230) * 60);
  });
});
