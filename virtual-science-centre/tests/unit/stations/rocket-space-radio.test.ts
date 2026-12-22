import { describe, expect, it } from 'vitest';
import { RADIO, station } from '../../../src/stations/data/rocket/rocket-space-radio';
import { RadioModel, STROKE, airAfter, travelTime, turnsToReach } from '../../../src/stations/sims/rocket/rocket-space-radio.model';

describe('space radio', () => {
  it('each stroke of the pump leaves two-thirds of the air: 12 litres out of 12 + 6', () => {
    expect(STROKE).toBeCloseTo(2 / 3, 12);
    expect(airAfter(0)).toBe(1);
    expect(airAfter(1)).toBeCloseTo(0.6667, 4);
    expect(airAfter(2)).toBeCloseTo(0.4444, 4);
    expect(airAfter(4)).toBeCloseTo(0.1975, 4);
  });

  it('eight turns bring the pressure from 101 kPa down to 3.9 kPa, where the bell can hardly be heard', () => {
    expect(RADIO.atmosphere * airAfter(8)).toBeCloseTo(3.9, 1);
    expect(airAfter(7)).toBeGreaterThan(RADIO.quiet);
    expect(airAfter(8)).toBeLessThan(RADIO.quiet);
    expect(turnsToReach(RADIO.quiet)).toBeCloseTo(7.39, 2);
  });

  it('a hand pump never empties the jar completely', () => {
    expect(airAfter(100)).toBe(RADIO.floor);
    const m = new RadioModel();
    m.crank(100);
    expect(m.air).toBe(RADIO.floor);
    // 1% of 101 kPa
    expect(m.pressure).toBeCloseTo(1.01, 10);
  });

  it('the sound is as loud as the air that is left, and the pressure falls with it', () => {
    const m = new RadioModel();
    expect(m.loudness).toBe(1);
    expect(m.pressure).toBe(RADIO.atmosphere);
    let last = m.loudness;
    for (let turn = 1; turn <= 8; turn++) {
      m.crank(1);
      expect(m.loudness).toBeLessThan(last);
      expect(m.loudness).toBeCloseTo(airAfter(turn), 10);
      expect(m.pressure).toBeCloseTo(RADIO.atmosphere * airAfter(turn), 8);
      last = m.loudness;
    }
    expect(m.quiet).toBe(true);
  });

  it('cranking in small parts of a turn comes to the same as whole turns', () => {
    const m = new RadioModel();
    for (let i = 0; i < 80; i++) m.crank(0.1);
    expect(m.air).toBeCloseTo(airAfter(8), 10);
    m.crank(-3); // turning backwards is ignored here: the hand gives the size of each movement
    expect(m.air).toBeCloseTo(airAfter(8), 10);
  });

  it('opening the valve lets the air back in and the sound returns', () => {
    const m = new RadioModel();
    m.crank(8);
    m.valve = 1;
    for (let i = 0; i < 100; i++) m.step(0.05);
    expect(m.air).toBe(1);
    expect(m.loudness).toBe(1);
    expect(m.quiet).toBe(false);
  });

  it('with the valve shut the jar holds its vacuum', () => {
    const m = new RadioModel();
    m.crank(8);
    for (let i = 0; i < 100; i++) m.step(0.05);
    expect(m.air).toBeCloseTo(airAfter(8), 10);
  });

  it('the radio signal lights the lamp with air in the jar and with the air pumped out', () => {
    const m = new RadioModel();
    m.key(true);
    expect(m.lamp).toBe(true);
    m.key(false);
    expect(m.lamp).toBe(false);
    expect(m.solved).toBe(false); // sent through air: nothing found out yet
    m.crank(8);
    m.key(true);
    expect(m.lamp).toBe(true);
    expect(m.signals).toBe(2);
    expect(m.signalsInVacuum).toBe(1);
    expect(m.solved).toBe(true);
  });

  it('is solved by the buttons alone: eight turns of the crank, then the key', () => {
    const m = new RadioModel();
    for (let i = 0; i < 7; i++) m.crank(1);
    m.key(true);
    m.key(false);
    expect(m.solved).toBe(false);
    m.crank(1);
    m.key(true);
    expect(m.solved).toBe(true);
  });

  it('radio waves travel at 3 × 10⁸ m/s: 1.28 s from the Moon, a few billionths of a second across the jar', () => {
    expect(RADIO.lightSpeed).toBe(300_000_000);
    expect(travelTime(RADIO.moonDistance * 1000)).toBeCloseTo(1.28, 10);
    expect(travelTime(RADIO.gap)).toBeCloseTo(3.33e-9, 11);
    const check = station.checks[1];
    expect(check.kind === 'number' && check.answer).toBe(1.28);
    expect(check.kind === 'number' && check.unit).toBe('s');
  });

  it('the first check gives the particle explanation', () => {
    const check = station.checks[0];
    expect(check.kind === 'mcq' && check.options[check.answer]).toMatch(/particles/);
  });
});
