import { describe, expect, it } from 'vitest';
import { FOGGY as F, station } from '../../../src/stations/data/plane/plane-foggy-windows';
import { FogModel, saturation, stillVapour } from '../../../src/stations/sims/plane/plane-foggy-windows.model';
import { StationSchema } from '../../../src/stations/types';

const run = (m: FogModel, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) m.step(1 / 60);
};

describe('foggy windows: how much vapour the air can hold', () => {
  it('matches the tables for saturated air: 0.61 kPa at 0 °C, 1.23 kPa at 10 °C, 2.3 kPa at 20 °C', () => {
    expect(saturation(0)).toBeCloseTo(0.611, 3);
    expect(saturation(10)).toBeCloseTo(1.228, 2);
    expect(saturation(20)).toBeCloseTo(2.34, 1);
    expect(saturation(-50)).toBeLessThan(0.01);
  });
  it('colder air holds less: nothing condenses at the dew point or above, half by 0 °C, nearly all by -50 °C', () => {
    expect(stillVapour(F.cabin)).toBe(1);
    expect(stillVapour(F.dewPoint)).toBe(1);
    expect(stillVapour(0)).toBeCloseTo(0.5, 1);
    expect(stillVapour(-20)).toBeCloseTo(0.1, 1);
    expect(stillVapour(-50)).toBeLessThan(0.01);
    let last = 1;
    for (let t = 9; t >= -50; t--) {
      expect(stillVapour(t)).toBeLessThan(last);
      last = stillVapour(t);
    }
  });
});

describe('foggy windows: the window', () => {
  it('starts clear, with moist air trapped at cabin temperature', () => {
    const m = new FogModel();
    run(m, 2);
    expect(m.plugged).toBe(true);
    expect(m.pane).toBe(22);
    expect(m.mist).toBe(0);
    expect(m.weather).toBe('clear');
  });
  it('stays clear down to the dew point and mists up below it', () => {
    const m = new FogModel();
    m.chill(F.dewPoint + 1 - F.cabin); // to 11 °C
    run(m, 3);
    expect(m.mist).toBe(0);
    expect(m.onset).toBeNull();
    m.chill(-3); // to 8 °C
    run(m, 3);
    expect(m.mist).toBeGreaterThan(0.05);
    expect(m.onset).toBe(8);
    expect(m.weather).toBe('misting');
  });
  it('the colder the pane, the more of the vapour condenses; water is neither made nor lost while the hole is plugged', () => {
    const m = new FogModel();
    let last = 0;
    for (const t of [5, 0, -10, -25, -50]) {
      m.chill(t - m.pane);
      run(m, 4);
      expect(m.mist).toBeGreaterThan(last);
      expect(m.mist).toBeCloseTo(1 - stillVapour(t), 2);
      expect(m.mist + m.vapour).toBeCloseTo(1, 6);
      last = m.mist;
    }
    expect(m.mist).toBeGreaterThan(0.99);
    expect(m.weather).toBe('misted');
    expect(m.seenMist).toBe(true);
    expect(m.solved).toBe(false);
  });
  it('warming the pane again clears it without the hole, but that is not what the station asks for', () => {
    const m = new FogModel();
    m.chill(-72);
    run(m, 4);
    m.chill(72);
    run(m, 6);
    expect(m.mist).toBe(0);
    expect(m.solved).toBe(false);
  });
  it('pulling the stopper out clears the mist while the pane is still at -50 °C', () => {
    const m = new FogModel();
    m.chill(-72);
    run(m, 4);
    expect(m.pane).toBe(-50);
    m.setPlugged(false);
    expect(m.weather).toBe('clearing');
    run(m, 10);
    expect(m.mist).toBeLessThan(F.goalClear);
    expect(m.pane).toBe(-50);
    expect(m.solved).toBe(true);
    // and once the gap is dry, putting the stopper back does not bring the mist back
    m.setPlugged(true);
    run(m, 5);
    expect(m.mist).toBe(0);
  });
  it('trapping moist air again mists a cold pane again', () => {
    const m = new FogModel();
    m.chill(-72);
    m.setPlugged(false);
    run(m, 12);
    m.trapMoistAir();
    run(m, 4);
    expect(m.plugged).toBe(true);
    expect(m.mist).toBeGreaterThan(0.99);
  });
  it('can be done with the buttons alone: colder, then the stopper', () => {
    const m = new FogModel();
    m.setAuto(-1);
    run(m, 7);
    expect(m.pane).toBe(F.coldest);
    expect(m.changing).toBe(0);
    expect(m.seenMist).toBe(true);
    // mist is first seen a little below the dew point: the pane is still cooling while the first droplets gather
    expect(m.onset).not.toBeNull();
    expect(m.onset!).toBeLessThan(F.dewPoint);
    expect(m.onset!).toBeGreaterThan(F.dewPoint - 4);
    m.setPlugged(false);
    run(m, 10);
    expect(m.solved).toBe(true);
  });
});

describe('foggy windows: the station', () => {
  it('is a valid station with the brief\'s figures', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    expect(F.coldest).toBe(-50);
    expect(station.explain[0]).toContain('−50 °C');
    const [state, why] = station.checks;
    if (state.kind !== 'mcq' || why.kind !== 'mcq') throw new Error('both checks should be multiple choice');
    expect(state.options[state.answer]).toMatch(/^Condensation/);
    expect(why.options[why.answer]).toMatch(/exchanged with cabin air/);
  });
});
