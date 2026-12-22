import { describe, expect, it } from 'vitest';
import { HULL, station } from '../../../src/stations/data/ocean/ocean-hull';
import { CLICKS, HullModel, depthFor, forceOn, group, kPa, newtons, pressureAt } from '../../../src/stations/sims/ocean/ocean-hull.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

/** the model writes long numbers with a no-break space; here they are compared with plain spaces */
const plain = (s: string): string => s.replace(/\u00a0/g, ' ');

describe('submarine hull', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.number).toBe(2);
    expect(station.hall).toBe('ocean');
  });

  it('works the pressure the water adds at 1000 m: p = hρg', () => {
    // 1000 m × 1025 kg/m³ × 10 N/kg = 10 250 000 Pa = 10 250 kPa: the brief's "about 10 000 kPa"
    expect(pressureAt(1000)).toBe(10_250_000);
    expect(plain(kPa(pressureAt(1000)))).toBe('10 250 kPa');
    expect(Math.abs(pressureAt(1000) / 1000 - HULL.about) / HULL.about).toBeLessThan(0.03);
    expect(depthFor(10_250_000)).toBe(1000);
    // one click of the pump is the pressure of 20 m of seawater
    expect(pressureAt(HULL.click)).toBe(205_000);
    expect(station.explain[0]).toContain('10 250 kPa');
  });

  it('works the force on the porthole both ways: F = pA', () => {
    // the brief's round figure: 10 000 kPa = 10 000 000 Pa; × 0.03 m² = 300 000 N
    expect(forceOn(HULL.about * 1000, HULL.porthole)).toBeCloseTo(300_000, 6);
    // the fuller figure: 10 250 000 Pa × 0.03 m² = 307 500 N
    expect(forceOn(pressureAt(HULL.depth), HULL.porthole)).toBeCloseTo(307_500, 6);
    expect(plain(newtons(forceOn(pressureAt(HULL.depth), HULL.porthole)))).toBe('307 500 N');
    const check = station.checks[1];
    expect(check.kind).toBe('number');
    if (check.kind !== 'number') return;
    expect(check.answer).toBe(300_000);
    expect(check.unit).toBe('N');
    expect(markCheck(check, 300_000)).toBe(true);
    expect(markCheck(check, 307_500)).toBe(true);
    // forgetting to change kPa to Pa, or dividing instead of multiplying, is marked wrong
    expect(markCheck(check, 300)).toBe(false);
    expect(markCheck(check, 10_000_000 / 0.03)).toBe(false);
    expect(check.feedback).toContain('300 000 N');
    expect(check.feedback).toContain('307 500 N');
  });

  it('writes whole numbers as the brief does', () => {
    expect(group(2460)).toBe('2460');
    expect(plain(group(10250))).toBe('10 250');
    expect(plain(group(307500))).toBe('307 500');
    // the gap cannot be broken over two lines
    expect(group(10250)).toBe('10\u00a0250');
    expect(group(0)).toBe('0');
  });

  it('dents the box first, then the thin round hull, and the thick round hull holds', () => {
    expect(HULL.boxDents).toBeLessThan(HULL.thinDents);
    expect(HULL.thinDents).toBeLessThan(HULL.depth);
    // both thresholds fall on a click of the pump
    expect(HULL.boxDents % HULL.click).toBe(0);
    expect(HULL.thinDents % HULL.click).toBe(0);
    const m = new HullModel();
    expect(m.step).toBe(0);
    expect(m.pump(11)).toEqual([]);
    expect(m.depth).toBe(220);
    expect(m.pump(1)).toEqual(['box']);
    expect(m.boxAt).toBe(240);
    // the figures the screen and the task line show at the first dent
    expect(kPa(pressureAt(240))).toBe('2460 kPa');
    expect(plain(newtons(forceOn(pressureAt(240), HULL.porthole)))).toBe('73 800 N');
    expect(m.dented).toBe(1);
    expect(m.pump(19)).toEqual([]);
    expect(m.pump(1)).toEqual(['thin']);
    expect(m.thinAt).toBe(640);
    expect(kPa(pressureAt(640))).toBe('6560 kPa');
    expect(plain(newtons(forceOn(pressureAt(640), HULL.porthole)))).toBe('196 800 N');
    expect(m.solved).toBe(false);
    expect(m.pump(100)).toEqual(['full']);
    // the safety valve stops the pump at the pressure of 1000 m
    expect(m.clicks).toBe(CLICKS);
    expect(m.depth).toBe(1000);
    expect(m.pressure).toBe(10_250_000);
    expect(m.force).toBeCloseTo(307_500, 6);
    expect(m.solved).toBe(true);
    expect(m.step).toBe(3);
  });

  it('is solved by the buttons alone: ten full strokes', () => {
    const m = new HullModel();
    const seen: string[] = [];
    for (let i = 0; i < 10; i++) seen.push(...m.pump(HULL.strokeClicks));
    expect(seen).toEqual(['box', 'thin', 'full']);
    expect(m.solved).toBe(true);
    // letting the pressure out fits new hulls and keeps the station done
    m.release();
    expect(m.pressure).toBe(0);
    expect(m.dented).toBe(0);
    expect(m.solved).toBe(true);
    // short strokes get there too
    const n = new HullModel();
    for (let i = 0; i < CLICKS; i++) n.pump(HULL.shortClicks);
    expect(n.solved).toBe(true);
  });

  it('the first check says the box dents first', () => {
    const check = station.checks[0];
    expect(check.kind === 'mcq' && check.options[check.answer]).toContain('box hull');
    expect(check.feedback.length).toBeGreaterThan(20);
  });
});
