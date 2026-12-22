import { describe, expect, it } from 'vitest';
import { GAUGE, station } from '../../../src/stations/data/ocean/ocean-depth-gauge';
import { GaugeModel, depthFor, depthText, kPaText, liquidKPa, liquidPressure, totalKPa } from '../../../src/stations/sims/ocean/ocean-depth-gauge.model';
import { StationSchema } from '../../../src/stations/types';

describe('depth gauge', () => {
  it('keeps to the station schema and the project constants', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(GAUGE.g).toBe(10);
    expect(GAUGE.density).toBe(1025);
    expect(GAUGE.atmosphere).toBe(101);
  });
  it('liquid pressure = h x rho x g: 10 m of seawater gives 102 500 Pa, which is 102.5 kPa', () => {
    expect(liquidPressure(10)).toBe(10 * 1025 * 10);
    expect(liquidPressure(10)).toBe(102500);
    expect(liquidKPa(10)).toBeCloseTo(102.5, 10);
    expect(liquidKPa(0)).toBe(0);
    // roughly one atmosphere
    expect(liquidKPa(10) / GAUGE.atmosphere).toBeCloseTo(1.015, 3);
  });
  it('is directly proportional to depth', () => {
    expect(liquidKPa(20)).toBeCloseTo(205, 10);
    expect(liquidKPa(20) / liquidKPa(10)).toBeCloseTo(2, 10);
    expect(liquidKPa(100)).toBeCloseTo(1025, 10);
    expect(liquidKPa(2000)).toBeCloseTo(20500, 8);
    for (const d of [3, 47, 950]) expect(liquidKPa(d + 10) - liquidKPa(d)).toBeCloseTo(102.5, 8);
  });
  it('total pressure is atmospheric pressure plus liquid pressure', () => {
    expect(totalKPa(0)).toBe(101);
    expect(totalKPa(10)).toBeCloseTo(203.5, 10);
    expect(totalKPa(20)).toBeCloseTo(306, 10);
    expect(totalKPa(100)).toBeCloseTo(1126, 10);
    // the diagram's table
    expect(liquidKPa(30)).toBeCloseTo(307.5, 10);
    expect(totalKPa(30)).toBeCloseTo(408.5, 10);
  });
  it('the checks give the answers the model gives', () => {
    const first = station.checks[0];
    expect(first.kind === 'number' && first.answer).toBeCloseTo(liquidKPa(30), 10);
    expect(liquidPressure(30)).toBe(307500);
    const second = station.checks[1];
    expect(second.kind === 'mcq' && second.options[second.answer]).toBe(kPaText(totalKPa(10)));
  });
  it('finds the depth for a pressure: h = p / (rho g)', () => {
    expect(depthFor(GAUGE.findPressure)).toBeCloseTo(100, 10);
    expect(depthFor(102.5)).toBeCloseTo(10, 10);
    expect(depthFor(liquidKPa(37))).toBeCloseTo(37, 10);
    expect((1025 * 1000) / (1025 * 10)).toBe(100);
  });
  it('writes pressures and depths as the screen shows them', () => {
    expect(kPaText(102.5)).toBe('102.5 kPa');
    expect(kPaText(205)).toBe('205.0 kPa');
    expect(kPaText(1025)).toBe('1025 kPa');
    expect(kPaText(10250)).toBe('10 250 kPa');
    expect(kPaText(20500)).toBe('20 500 kPa');
    expect(depthText(10)).toBe('10.0 m');
  });
  it('the winch pays out the gear\'s length of cable for each turn and stops at the ends of the cable', () => {
    const m = new GaugeModel();
    expect(m.perTurn).toBe(10);
    m.crank(1.5);
    expect(m.depth).toBeCloseTo(15, 10);
    m.nextGear();
    expect(m.perTurn).toBe(100);
    m.crank(1);
    expect(m.depth).toBeCloseTo(115, 10);
    m.nextGear();
    expect(m.perTurn).toBe(1);
    m.crank(-2);
    expect(m.depth).toBeCloseTo(113, 10);
    m.crank(-500);
    expect(m.depth).toBe(0);
    m.nextGear();
    m.nextGear();
    m.crank(50);
    expect(m.depth).toBe(GAUGE.cable);
  });
  it('a button runs the winch one turn and the handle turns with it', () => {
    const m = new GaugeModel();
    m.turn(1);
    expect(m.running).toBe(true);
    for (let i = 0; i < 40; i++) m.update(0.05);
    expect(m.running).toBe(false);
    expect(m.depth).toBe(10);
    expect(m.turns).toBeCloseTo(1, 10);
    m.turn(1);
    m.turn(1);
    for (let i = 0; i < 80; i++) m.update(0.05);
    expect(m.depth).toBe(30);
    m.turn(-1);
    for (let i = 0; i < 40; i++) m.update(0.05);
    expect(m.depth).toBe(20);
  });
  it('is solved by logging at 10 m and 20 m, then finding 100 m for 1025 kPa with the gauge covered', () => {
    const m = new GaugeModel();
    m.crank(0.7);
    expect(m.log()).toBe('off');
    expect(m.step).toBe(0);
    m.crank(0.3);
    expect(m.log()).toBe('ok');
    expect(m.logs[0]).toEqual({ depth: 10, liquid: 102.5, total: 203.5 });
    expect(m.message).toMatch(/102\.5 kPa/);
    expect(m.message).toMatch(/203\.5 kPa/);
    expect(m.covered).toBe(false);
    m.crank(1);
    expect(m.log()).toBe('ok');
    expect(m.logs[1]).toEqual({ depth: 20, liquid: 205, total: 306 });
    expect(m.covered).toBe(true);
    m.crank(6);
    expect(m.depth).toBeCloseTo(80, 10);
    expect(m.log()).toBe('low');
    expect(m.message).toMatch(/820\.0 kPa: too low/);
    m.crank(4);
    expect(m.log()).toBe('high');
    expect(m.message).toMatch(/1230 kPa: too high/);
    expect(m.solved).toBe(false);
    m.crank(-2);
    expect(m.log()).toBe('ok');
    expect(m.solved).toBe(true);
    expect(m.covered).toBe(false);
    expect(m.message).toMatch(/= 100 m/);
    expect(m.log()).toBe('done');
  });
});
