import { describe, expect, it } from 'vitest';
import { COLUMN_RUN, FRACTIONS, NEED, USE_ORDER, boils, station } from '../../../src/stations/data/chem/chem-fractions';
import { ColumnModel, HEAT_RATE, comesOffAt, fractionAt, furnaceTemp, levelOf, trayTemp } from '../../../src/stations/sims/chem/chem-fractions.model';
import { StationSchema } from '../../../src/stations/types';

/** Run the model for some seconds in small steps. */
function run(m: ColumnModel, seconds: number): void {
  for (let i = 0; i < Math.round(seconds * 20); i++) m.update(0.05);
}

/** Open the fuel valve fully and wait until the column is running. */
function heatUp(m: ColumnModel): void {
  m.setValve(1);
  run(m, 1 / HEAT_RATE + 0.5);
  expect(m.running).toBe(true);
}

/** Fill the flask of fraction `f`. */
function collect(m: ColumnModel, f: number): void {
  m.go(levelOf(f));
  expect(m.openTap(f)).toBe(true);
  run(m, FRACTIONS[f].seconds + 0.2);
  expect(m.collected(f)).toBe(true);
  expect(m.tap).toBe(-1);
}

describe('fractional distillation of crude oil', () => {
  it('keeps to the station schema and the brief', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.number).toBe(2);
    expect(station.hall).toBe('chem');
    expect(station.title).toBe('Why does petrol come out higher up the tower than bitumen?');
    expect(station.syllabus.map((s) => s.topic)).toEqual([11, 1]);
    expect(station.explain[0]).toMatch(/mixture of hydrocarbons/);
    expect(station.explain[0]).toMatch(/Fractional distillation separates it into fractions/);
    expect(station.explain[1]).toMatch(/hottest at the bottom and coolest at the top/);
    expect(station.explain[1]).toMatch(/each fraction condenses where the temperature falls below its boiling point/);
    expect(station.explain[2]).toMatch(/lower boiling points have smaller molecules and are collected higher up/);
    expect(station.explain[3]).toMatch(/typical values/);
    expect(JSON.stringify(station)).not.toMatch(/sulph|color[^a-z]|center/i);
  });

  it('lists the seven fractions from the top of the column down, each with the use in the brief', () => {
    expect(FRACTIONS.map((f) => [f.name, f.use])).toEqual([
      ['petroleum gas', 'fuel for cooking'],
      ['petrol', 'fuel for cars'],
      ['naphtha', 'feedstock for the chemical industry'],
      ['kerosene', 'fuel for aircraft engines'],
      ['diesel', 'fuel for diesel engines, such as buses and lorries'],
      ['lubricating oil', 'lubricants, waxes and polishes'],
      ['bitumen', 'road surfaces'],
    ]);
    expect(FRACTIONS[3].also).toBe('paraffin');
    // the last paragraph of the explanation names every fraction with its use
    for (const f of FRACTIONS) expect(station.explain[3]).toContain(f.name);
    expect(station.explain[3]).toMatch(/kerosene a fuel for aircraft engines/);
    expect(station.explain[3]).toMatch(/bitumen makes road surfaces/);
  });

  it('boiling ranges join up and rise down the column, and so do the draw-off temperatures', () => {
    expect(FRACTIONS.map(boils)).toEqual(['below 40 °C', '40 to 75 °C', '75 to 150 °C', '150 to 240 °C', '240 to 350 °C', '350 to 400 °C', 'above 400 °C']);
    for (let f = 1; f < FRACTIONS.length; f++) {
      // each range starts where the one above it ends
      expect(FRACTIONS[f].low).toBe(FRACTIONS[f - 1].high);
      expect(FRACTIONS[f].tray).toBeGreaterThan(FRACTIONS[f - 1].tray);
      // the flasks get slower to fill, which is how the exhibit shows that they are less runny
      expect(FRACTIONS[f].seconds).toBeGreaterThan(FRACTIONS[f - 1].seconds);
    }
    expect(FRACTIONS.map((f) => f.tray)).toEqual([30, 40, 75, 150, 240, 350, 400]);
    expect(FRACTIONS.map((f) => f.carbons)).toEqual(['1 to 4', '5 to 10', '7 to 14', '11 to 16', '16 to 20', '20 to 35', 'more than 35']);
    // the bottom of the column is as hot as the crude oil from the furnace
    expect(FRACTIONS[6].tray).toBe(COLUMN_RUN.furnace);
  });

  it('each fraction condenses at the first level, going up, that is no hotter than its boiling points', () => {
    FRACTIONS.forEach((f, i) => {
      if (f.low !== null) expect(comesOffAt(f.low)).toBe(i);
    });
    // petroleum gas is still a gas at the top
    expect(comesOffAt(-10)).toBe(0);
    // a vapour that boils from 200 °C passes the 240 °C level and condenses at the 150 °C one
    expect(comesOffAt(200)).toBe(3);
    expect(levelOf(0)).toBe(7);
    expect(levelOf(6)).toBe(1);
    for (let f = 0; f < 7; f++) expect(fractionAt(levelOf(f))).toBe(f);
  });

  it('the furnace warms the crude oil from 25 °C to 400 °C, and the column is always coolest at the top', () => {
    expect(furnaceTemp(0)).toBe(25);
    expect(furnaceTemp(1)).toBe(400);
    expect(furnaceTemp(0.5)).toBeCloseTo(212.5, 9);
    for (const heat of [0.25, 0.5, 1]) for (let f = 1; f < 7; f++) expect(trayTemp(f, heat)).toBeGreaterThan(trayTemp(f - 1, heat));
    expect(FRACTIONS.map((_, f) => trayTemp(f, 1))).toEqual([30, 40, 75, 150, 240, 350, 400]);
    expect(FRACTIONS.map((_, f) => trayTemp(f, 0))).toEqual([25, 25, 25, 25, 25, 25, 25]);
  });

  it('nothing comes off until the valve is fully open and the crude oil is at 400 °C', () => {
    const m = new ColumnModel();
    m.go(levelOf(1));
    expect(m.openTap(1)).toBe(false);
    expect(m.message).toMatch(/only at 25 °C/);
    m.setValve(0.5);
    run(m, 10);
    expect(m.heat).toBeCloseTo(0.5, 9);
    expect(m.crude).toBe(215);
    expect(m.running).toBe(false);
    expect(m.openTap(1)).toBe(false);
    expect(m.message).toMatch(/only at 215 °C/);
    expect(m.refused).toBe(2);
    heatUp(m);
    expect(m.crude).toBe(400);
    expect(m.openTap(1)).toBe(true);
    // shutting the valve lets the furnace cool, and the flow stops
    m.setValve(0);
    run(m, 1);
    expect(m.running).toBe(false);
    const partly = m.fill[1];
    run(m, 1);
    expect(m.fill[1]).toBe(partly);
  });

  it('runny fractions fill their flasks quickly and bitumen slowly; a full flask shuts its tap', () => {
    const m = new ColumnModel();
    heatUp(m);
    collect(m, 1);
    expect(m.message).toBe('Petrol: pale yellow and very runny. It comes off where the column is at about 40 °C.');
    expect(m.openTap(1)).toBe(false);
    expect(m.message).toMatch(/already full of petrol/);
    m.go(levelOf(6));
    expect(m.openTap(6)).toBe(true);
    run(m, 4);
    expect(m.collected(6)).toBe(false);
    expect(m.fill[6]).toBeCloseTo(4 / 9, 1);
    run(m, 5.5);
    expect(m.collected(6)).toBe(true);
    expect(m.message).toMatch(/^Bitumen: black, thick and sticky/);
    expect(m.count).toBe(2);
  });

  it('each flask goes on its own use, and the board mixes the uses up', () => {
    expect([...USE_ORDER].sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(USE_ORDER).not.toEqual([0, 1, 2, 3, 4, 5, 6]);
    const m = new ColumnModel();
    heatUp(m);
    for (const f of [0, 1, 4, 6]) collect(m, f);
    expect(m.count).toBe(NEED);
    expect(m.message).toMatch(/That is 4 flasks/);
    expect(m.waiting).toEqual([0, 1, 4, 6]);
    // a flask that was never filled cannot be placed
    expect(m.match(3, USE_ORDER.indexOf(3))).toBe(false);
    // petrol on the tile for road surfaces
    expect(m.match(1, USE_ORDER.indexOf(6))).toBe(false);
    expect(m.message).toBe('Not that one: on this board that use belongs to another fraction. Try another use for petrol.');
    expect(m.match(1, USE_ORDER.indexOf(1))).toBe(true);
    expect(m.message).toBe('Yes. Petrol: fuel for cars.');
    expect(m.stage).toBe('collect');
    for (const f of [0, 4, 6]) expect(m.match(f, USE_ORDER.indexOf(f))).toBe(true);
    expect(m.message).toBe('Yes. Bitumen: road surfaces. Every flask is on its use: now one more question, back at the column.');
    expect(m.matched).toEqual([true, true, false, false, true, false, true]);
    // the last question is about a fraction that was not collected: kerosene first
    expect(m.stage).toBe('ask');
    expect(m.asked).toBe(3);
  });

  it('the last question is answered by choosing the level, with a reason for a wrong level', () => {
    const m = new ColumnModel();
    heatUp(m);
    for (const f of [1, 2, 5, 6]) {
      collect(m, f);
      expect(m.match(f, USE_ORDER.indexOf(f))).toBe(true);
    }
    expect(m.stage).toBe('ask');
    expect(m.asked).toBe(3);
    // taps no longer fill flasks
    expect(m.openTap(0)).toBe(false);
    expect(m.answer(1)).toBe(false);
    expect(m.message).toMatch(/^Too high\. On its way up, the vapour of kerosene first meets a level cool enough for it to condense lower down, at about 150 °C\./);
    expect(m.answer(4)).toBe(false);
    expect(m.message).toBe('Too low. This level is at about 240 °C, too hot for kerosene to condense (it boils at 150 to 240 °C), so here it is still a vapour and keeps rising.');
    expect(m.solved).toBe(false);
    expect(m.answer(3)).toBe(true);
    expect(m.message).toMatch(/^Yes\. Kerosene boils at 150 to 240 °C, so it condenses at the first level, going up, that is cool enough: about 150 °C\./);
    expect(m.solved).toBe(true);
    expect(m.stage).toBe('done');
  });

  it('with all seven collected and matched, the question is still asked', () => {
    const m = new ColumnModel();
    heatUp(m);
    for (let f = 0; f < 7; f++) collect(m, f);
    for (let f = 0; f < 7; f++) expect(m.match(f, USE_ORDER.indexOf(f))).toBe(true);
    expect(m.stage).toBe('ask');
    expect(m.asked).toBe(3);
    expect(m.answer(3)).toBe(true);
  });

  it('the checks have the right answers', () => {
    const [why, use] = station.checks;
    if (why.kind !== 'mcq' || use.kind !== 'mcq') throw new Error('both checks should be multiple choice');
    expect(why.options[why.answer]).toMatch(/^Petrol has lower boiling points/);
    expect(why.feedback).toMatch(/hottest at the bottom and coolest at the top/);
    expect(use.options[use.answer]).toBe('Kerosene (paraffin)');
    expect(FRACTIONS.find((f) => f.use === 'fuel for aircraft engines')?.name).toBe('kerosene');
  });
});
