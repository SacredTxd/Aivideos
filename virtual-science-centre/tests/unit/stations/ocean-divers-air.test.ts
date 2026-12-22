import { describe, expect, it } from 'vitest';
import { AIR, station } from '../../../src/stations/data/ocean/ocean-divers-air';
import { DiverModel, depthWhere, liquidKPa, litres, totalKPa, volumeAt } from '../../../src/stations/sims/ocean/ocean-divers-air.model';
import { StationSchema } from '../../../src/stations/types';

describe("diver's air", () => {
  it('keeps to the station schema and the project constants', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(AIR.g).toBe(10);
    expect(AIR.density).toBe(1025);
    expect(AIR.atmosphere).toBe(101);
    expect(station.number).toBe(4);
  });
  it('total pressure = atmospheric pressure + h x rho x g', () => {
    expect(liquidKPa(30)).toBeCloseTo((30 * 1025 * 10) / 1000, 10);
    expect(liquidKPa(30)).toBeCloseTo(307.5, 10);
    expect(totalKPa(0)).toBe(101);
    expect(totalKPa(10)).toBeCloseTo(203.5, 10);
    expect(totalKPa(30)).toBeCloseTo(408.5, 10);
    // "about four times the pressure at the surface"
    expect(totalKPa(30) / totalKPa(0)).toBeCloseTo(4.04, 2);
  });
  it('pressure x volume stays the same: 4 L at 30 m would be 16.2 L at the surface', () => {
    expect(volumeAt(4, 30, 0)).toBeCloseTo((4 * 408.5) / 101, 10);
    expect(litres(volumeAt(4, 30, 0))).toBe('16.2 L');
    // the diagram: 8.0 L at 10 m
    expect(litres(volumeAt(4, 30, 10))).toBe('8.0 L');
    // the last 10 m doubles the volume, near enough
    expect(volumeAt(1, 10, 0)).toBeCloseTo(203.5 / 101, 10);
    for (const d of [0, 7, 30]) expect(totalKPa(d) * volumeAt(4, 30, d)).toBeCloseTo(1634, 8);
  });
  it('the lungs fill at 16.7 m, 7.9 m and 2.0 m when the diver breathes out to 4 L each time', () => {
    const first = depthWhere(4, 30, 6);
    expect(first).toBeCloseTo((1634 / 6 - 101) / 10.25, 10);
    expect(first.toFixed(1)).toBe('16.7');
    const second = depthWhere(4, first, 6);
    expect(second.toFixed(1)).toBe('7.9');
    const third = depthWhere(4, second, 6);
    expect(third.toFixed(1)).toBe('2.0');
    // after the third breath out the lungs do not fill again before the surface
    expect(depthWhere(4, third, 6)).toBeLessThan(0);
    expect(volumeAt(4, third, 0)).toBeCloseTo(4.79, 2);
  });
  it('the winch stops when the lungs are full, and frees once the diver has breathed out', () => {
    const m = new DiverModel();
    expect(m.depth).toBe(30);
    expect(m.volume).toBeCloseTo(4, 10);
    expect(m.amount).toBeCloseTo(1634, 10);
    m.crank(1);
    expect(m.depth).toBeCloseTo(25, 10);
    expect(m.volume).toBeCloseTo((4 * 408.5) / totalKPa(25), 10);
    expect(m.warning).toBe(false);
    m.crank(3);
    expect(m.depth).toBeCloseTo(depthWhere(4, 30, 6), 8);
    expect(m.volume).toBeCloseTo(6, 8);
    expect(m.warning).toBe(true);
    expect(m.events).toContain('warn');
    // turning on against the catch does nothing
    m.crank(1);
    expect(m.depth).toBeCloseTo(depthWhere(4, 30, 6), 8);
    expect(m.events).toContain('blocked');
    expect(m.breatheOut()).toBe(true);
    for (let i = 0; i < 100 && m.exhaling; i++) m.update(0.05);
    expect(m.volume).toBeCloseTo(4, 8);
    expect(m.warning).toBe(false);
    expect(m.breaths).toBe(1);
    // nothing to breathe out now
    expect(m.breatheOut()).toBe(false);
    // lowering squeezes the air again
    m.crank(-1);
    expect(m.volume).toBeLessThan(4);
  });
  it('can be done with the buttons alone: three breaths out bring the diver to the surface', () => {
    const m = new DiverModel();
    const run = (seconds: number) => {
      for (let i = 0; i < seconds * 20; i++) m.update(0.05);
    };
    let presses = 0;
    while (!m.solved && presses < 40) {
      presses++;
      if (m.warning) m.breatheOut();
      else m.turn(1);
      run(3);
    }
    expect(m.solved).toBe(true);
    expect(m.depth).toBe(0);
    expect(m.breaths).toBe(3);
    expect(m.stops.map((s) => s.toFixed(1))).toEqual(['16.7', '7.9', '2.0']);
    expect(m.volume).toBeLessThan(AIR.full);
    expect(m.message).toContain('16.2 L');
    expect(m.message).toContain('3 times');
  });
  it('the checks have the right answers', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'mcq' && first.options[first.answer]).toContain('expands');
    expect(second.kind === 'mcq' && second.options[second.answer]).toContain('bigger volume');
    // the explanation's figures
    expect(station.explain[0]).toContain('408.5 kPa');
    expect(station.explain[3]).toContain('16.2 litres');
  });
});
