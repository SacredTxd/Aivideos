import { describe, expect, it } from 'vitest';
import { WINDOW_HOLE as W, station } from '../../../src/stations/data/plane/plane-window-hole';
import { cabinPressure, forceOnPane, forceShown, outsidePressure, WindowModel } from '../../../src/stations/sims/plane/plane-window-hole.model';
import { StationSchema } from '../../../src/stations/types';

describe('window hole: the pressures', () => {
  it('outside air: about 101 kPa on the ground and about 23 kPa at 11 000 m, falling all the way', () => {
    expect(outsidePressure(0)).toBeCloseTo(101.3, 6);
    expect(Math.round(outsidePressure(11000))).toBe(23);
    expect(outsidePressure(11000)).toBeCloseTo(22.63, 1);
    // half of sea-level pressure near 5500 m, as the tables give
    expect(outsidePressure(5500)).toBeGreaterThan(49);
    expect(outsidePressure(5500)).toBeLessThan(52);
    let last = outsidePressure(0);
    for (let h = 500; h <= 11000; h += 500) {
      expect(outsidePressure(h)).toBeLessThan(last);
      last = outsidePressure(h);
    }
  });
  it('cabin: equal to the outside air on the ground, never above it, and held at 75 kPa for the cruise', () => {
    expect(cabinPressure(0)).toBeCloseTo(outsidePressure(0), 9);
    expect(cabinPressure(1000)).toBeCloseTo(outsidePressure(1000), 9);
    for (const h of [3000, 5000, 8000, 11000]) expect(cabinPressure(h)).toBe(75);
    // the cabin stops following the outside air where the outside air falls to 75 kPa: about 2500 m
    expect(outsidePressure(2400)).toBeGreaterThan(75);
    expect(outsidePressure(2500)).toBeLessThan(75);
  });
  it('force = pressure difference x area: 52 kPa on 0.10 m2 is 5200 N', () => {
    expect(forceOnPane(52)).toBeCloseTo(52000 * 0.1, 6);
    expect(forceOnPane(52)).toBeCloseTo(5200, 6);
    expect(forceShown(cabinPressure(11000) - outsidePressure(11000))).toBe(5200);
    expect(forceShown(0.3)).toBe(0);
  });
});

describe('window hole: which pane takes the load', () => {
  const settle = (m: WindowModel, seconds = 3) => {
    for (let i = 0; i < seconds * 60; i++) m.step(1 / 60);
  };
  it('on the ground nothing pushes on either pane', () => {
    const m = new WindowModel();
    settle(m);
    expect(m.outerLoad).toBeCloseTo(0, 6);
    expect(m.middleLoad).toBeCloseTo(0, 6);
  });
  it('hole open at cruise: the gap is at cabin pressure, the outer pane takes all 52 kPa and the middle pane none', () => {
    const m = new WindowModel();
    m.climb(W.cruise);
    settle(m);
    expect(m.gap).toBeCloseTo(75, 6);
    expect(Math.round(m.outerLoad)).toBe(52);
    expect(m.outerLoad).toBeGreaterThan(0); // pushed outwards: more pressure in the gap than outside
    expect(m.middleLoad).toBeCloseTo(0, 6);
    expect(forceShown(m.outerLoad)).toBe(5200);
    expect(m.seenCruise).toBe(true);
    expect(m.solved).toBe(false);
  });
  it('hole plugged on the ground, then a climb: the trapped air stays at 101 kPa, so both panes are loaded', () => {
    const m = new WindowModel();
    m.setPlugged(true);
    m.climb(W.cruise);
    settle(m);
    expect(m.gap).toBeCloseTo(101.3, 6);
    // outer pane: 101.3 - 22.6 = 78.7 kPa outwards, more than with the hole open
    expect(m.outerLoad).toBeCloseTo(101.3 - outsidePressure(11000), 6);
    expect(Math.round(m.outerLoad)).toBe(79);
    // middle pane: cabin 75 kPa against 101.3 kPa in the gap, so it is pushed towards the cabin
    expect(m.middleLoad).toBeCloseTo(75 - 101.3, 6);
    expect(m.middleLoad).toBeLessThan(0);
    expect(forceShown(Math.abs(m.middleLoad))).toBe(2600);
    expect(m.seenMoved).toBe(true);
    expect(m.seenCruise).toBe(false); // the first find needs the hole open
  });
  it('hole plugged at cruise, then a descent: the gap stays at 75 kPa while cabin and outside air rise', () => {
    const m = new WindowModel();
    m.climb(W.cruise);
    settle(m);
    m.setPlugged(true);
    m.climb(-W.cruise);
    settle(m);
    expect(m.gap).toBeCloseTo(75, 6);
    expect(m.middleLoad).toBeCloseTo(101.3 - 75, 6); // pushed outwards, towards the gap
    expect(m.outerLoad).toBeCloseTo(75 - 101.3, 6); // pushed inwards
    expect(m.solved).toBe(true);
  });
  it('pulling the stopper out lets the gap match the cabin again', () => {
    const m = new WindowModel();
    m.setPlugged(true);
    m.climb(W.cruise);
    settle(m);
    m.setPlugged(false);
    settle(m);
    expect(m.gap).toBeCloseTo(75, 6);
    expect(m.middleLoad).toBeCloseTo(0, 6);
    expect(Math.round(m.outerLoad)).toBe(52);
  });
  it('can be done with the buttons alone: climb, plug, descend', () => {
    const m = new WindowModel();
    m.setAuto(1);
    settle(m, 6);
    expect(m.altitude).toBe(W.cruise);
    expect(m.climbing).toBe(0);
    expect(m.seenCruise).toBe(true);
    m.setPlugged(true);
    m.setAuto(-1);
    settle(m, 6);
    expect(m.altitude).toBe(0);
    expect(m.solved).toBe(true);
  });
});

describe('window hole: the station', () => {
  it('is a valid station and its checks agree with the model', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    const sum = station.checks[0];
    if (sum.kind !== 'number') throw new Error('the first check should be a number');
    expect(sum.answer).toBe((75 - 23) * 1000 * W.paneArea);
    expect(sum.answer).toBe(forceShown(cabinPressure(W.cruise) - outsidePressure(W.cruise)));
    const which = station.checks[1];
    if (which.kind !== 'mcq') throw new Error('the second check should be multiple choice');
    expect(which.options[which.answer]).toBe('The outer pane');
  });
});
