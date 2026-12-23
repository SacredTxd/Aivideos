import { describe, expect, it } from 'vitest';
import { FILTER, station } from '../../../src/stations/data/mangrove/mangrove-filter';
import { FilterModel, LAYERS, RESTS_ON, clearWord, clearnessOf, finest, isClear, saltOf, settle, whyCloudy, whyLost, type Layer } from '../../../src/stations/sims/mangrove/mangrove-filter.model';

const ORDERS: Layer[][] = [
  ['gravel', 'coarse', 'fine'],
  ['gravel', 'fine', 'coarse'],
  ['coarse', 'gravel', 'fine'],
  ['coarse', 'fine', 'gravel'],
  ['fine', 'gravel', 'coarse'],
  ['fine', 'coarse', 'gravel'],
];

/** A model with the three layers lowered in the given order and one jug run through. */
function ran(order: Layer[], water: 'muddy' | 'salty' = 'muddy'): FilterModel {
  const m = new FilterModel();
  for (const l of order) expect(m.lower(l)).toBe(true);
  expect(m.pour(water)).toBe(true);
  expect(m.run(FILTER.pourSeconds)).toBe(true);
  return m;
}

describe('filter column: which layers stay in place', () => {
  it('gravel rests on the grid, coarse sand on gravel, fine sand on coarse sand', () => {
    expect(RESTS_ON).toEqual({ gravel: null, coarse: 'gravel', fine: 'coarse' });
  });
  it('only one order of the three layers keeps them all', () => {
    const kept = ORDERS.map((o) => settle(o).kept);
    expect(kept).toEqual([['gravel', 'coarse', 'fine'], ['gravel', 'coarse'], ['gravel'], ['gravel'], ['gravel', 'coarse'], ['gravel']]);
    expect(ORDERS.filter((o) => settle(o).lost.length === 0)).toEqual([['gravel', 'coarse', 'fine']]);
  });
  it('sand with no gravel under it washes through the grid', () => {
    expect(settle(['fine']).kept).toEqual([]);
    expect(settle(['coarse', 'fine']).kept).toEqual([]);
    expect(settle(['coarse']).lost).toEqual([{ layer: 'coarse', on: null }]);
    expect(whyLost({ layer: 'coarse', on: null })).toMatch(/Coarse sand lay on the grid.*smaller than the holes in the grid/);
  });
  it('fine sand straight on gravel washes down through it', () => {
    expect(settle(['gravel', 'fine'])).toEqual({ kept: ['gravel'], lost: [{ layer: 'fine', on: 'gravel' }] });
    expect(whyLost({ layer: 'fine', on: 'gravel' })).toBe('Fine sand lay on the gravel. Its grains are smaller than the gaps in the gravel, so it washed down through them.');
  });
});

describe('filter column: the filtrate', () => {
  it('is as clear as the finest layer it passed through can make it', () => {
    expect(clearnessOf('muddy', [])).toBe(5);
    expect(clearnessOf('muddy', ['gravel'])).toBe(20);
    expect(clearnessOf('muddy', ['gravel', 'coarse'])).toBe(55);
    expect(clearnessOf('muddy', ['gravel', 'coarse', 'fine'])).toBe(98);
    expect(finest(['gravel', 'coarse'])).toBe('coarse');
    expect(finest([])).toBe(null);
  });
  it('each finer layer gives clearer water, and only fine sand gives clear water', () => {
    const c = FILTER.clearness;
    expect(c.muddy).toBeLessThan(c.gravel);
    expect(c.gravel).toBeLessThan(c.coarse);
    expect(c.coarse).toBeLessThan(c.fine);
    expect([c.muddy, c.gravel, c.coarse, c.fine].map(isClear)).toEqual([false, false, false, true]);
    expect([c.muddy, c.gravel, c.coarse, c.fine].map(clearWord)).toEqual(['muddy', 'very cloudy', 'cloudy', 'clear']);
  });
  it('says what each filter lets through', () => {
    expect(whyCloudy([])).toMatch(/runs straight through/);
    expect(whyCloudy(['gravel'])).toMatch(/stops only the biggest bits/);
    expect(whyCloudy(['gravel', 'coarse'])).toMatch(/still let the smallest mud particles through/);
    expect(whyCloudy(['gravel', 'coarse', 'fine'])).toMatch(/residue/);
  });
  it('dissolved salt passes through every filter unchanged', () => {
    expect(saltOf('salty')).toBe(35);
    expect(saltOf('muddy')).toBe(0);
    for (const o of ORDERS) {
      const m = ran(o, 'salty');
      expect(m.filtrate?.salt, o.join()).toBe(FILTER.salt);
      expect(m.filtrate?.clearness).toBe(FILTER.saltyClearness);
    }
    expect(ran([], 'salty').filtrate?.salt).toBe(35);
  });
});

describe('filter column: the bench', () => {
  it('layers go in one on another and only the top one lifts out', () => {
    const m = new FilterModel();
    expect(m.step('gravel')).toBe('lower');
    m.lower('gravel');
    m.lower('coarse');
    expect(m.lower('coarse')).toBe(false);
    expect(m.step('gravel')).toBe(null);
    expect(m.lift('gravel')).toBe(false);
    expect(m.step('coarse')).toBe('lift');
    expect(m.lift('coarse')).toBe(true);
    expect(m.stack).toEqual(['gravel']);
  });
  it('a jug takes five seconds to run through and nothing can be changed meanwhile', () => {
    const m = new FilterModel();
    m.lower('gravel');
    m.pour('muddy');
    expect(m.run(FILTER.pourSeconds / 2)).toBe(false);
    expect(m.filtrate).toBe(null);
    expect(m.pour('salty')).toBe(false);
    expect(m.step('coarse')).toBe(null);
    expect(m.run(FILTER.pourSeconds / 2)).toBe(true);
    expect(m.filtrate).toMatchObject({ water: 'muddy', clearness: 20, salt: 0, microbes: true });
  });
  it('layers that wash away go back to their tubs, and the bench remembers why', () => {
    const m = ran(['gravel', 'fine', 'coarse']);
    expect(m.stack).toEqual(['gravel', 'coarse']);
    expect(m.lost).toEqual([{ layer: 'fine', on: 'gravel' }]);
    expect(m.filtrate?.clearness).toBe(55);
    expect(m.clearDone).toBe(false);
    expect(m.step('fine')).toBe('lower');
    m.lower('fine');
    expect(m.full).toBe(true);
    // what is in the beaker still came through two layers only
    expect(m.filtrate?.through).toEqual(['gravel', 'coarse']);
  });
  it('muddy water through all three layers is clear, with the mud left as residue', () => {
    const m = ran(['gravel', 'coarse', 'fine']);
    expect(m.filtrate).toMatchObject({ clearness: 98, microbes: true, chlorinated: false });
    expect(m.residue).toBe(true);
    expect(m.clearDone).toBe(true);
    m.lift('fine');
    expect(m.residue).toBe(false);
  });
  it('clear water is not yet safe: chlorine kills the microorganisms', () => {
    const m = ran(['gravel', 'coarse', 'fine']);
    expect(m.safeDone).toBe(false);
    expect(m.chlorinate()).toBe(true);
    expect(m.filtrate).toMatchObject({ microbes: false, chlorinated: true, clearness: 98 });
    expect(m.safeDone).toBe(true);
    expect(m.chlorinate()).toBe(false);
  });
  it('chlorine goes into clear filtered water only', () => {
    expect(new FilterModel().canChlorinate()).toBe(false);
    expect(ran(['gravel', 'coarse']).canChlorinate()).toBe(false);
    expect(ran(['gravel', 'coarse', 'fine'], 'salty').canChlorinate()).toBe(false);
  });
  it('the probe reads the salt in whatever is in the beaker', () => {
    const m = ran(['gravel', 'coarse', 'fine']);
    expect(m.probe()).toBe(true);
    expect(m.probed).toBe(0);
    expect(m.saltDone).toBe(false);
    m.pour('salty');
    expect(m.probed).toBe(null);
    expect(m.probe()).toBe(false);
    m.run(FILTER.pourSeconds);
    expect(m.probe()).toBe(true);
    expect(m.probed).toBe(35);
    expect(m.saltDone).toBe(true);
  });
  it('the salt finding counts only with the whole filter in place', () => {
    const m = ran(['gravel'], 'salty');
    m.probe();
    expect(m.probed).toBe(35);
    expect(m.saltDone).toBe(false);
  });
  it('is solved by clear water, made safe, and the salt finding', () => {
    const m = ran(['gravel', 'coarse', 'fine']);
    expect(m.solved).toBe(false);
    m.chlorinate();
    expect(m.solved).toBe(false);
    m.pour('salty');
    m.run(FILTER.pourSeconds);
    expect(m.solved).toBe(false);
    m.probe();
    expect(m.solved).toBe(true);
    expect(LAYERS).toEqual(['gravel', 'coarse', 'fine']);
  });
});

describe('filter column: the station', () => {
  it('is station 4 of the mangrove, for Chemistry topic 1', () => {
    expect(station.id).toBe('mangrove-filter');
    expect(station.hall).toBe('mangrove');
    expect(station.number).toBe(4);
    expect(station.syllabus[0]).toMatchObject({ subject: 'Chemistry', code: 'K324', topic: 1 });
  });
  it('the checks agree with the model', () => {
    const [salt, chlorine] = station.checks;
    expect(salt.kind === 'mcq' && salt.options[salt.answer]).toMatch(/dissolved.*insoluble solid from a liquid/);
    expect(salt.feedback).toContain(`${saltOf('salty')} g/dm³`);
    expect(chlorine.kind === 'mcq' && chlorine.options[chlorine.answer]).toBe('To kill harmful microorganisms');
  });
  it('the explanation uses the syllabus words and says the readings are model values', () => {
    const text = station.explain.join(' ');
    for (const word of ['insoluble solid', 'residue', 'filtrate', 'Chlorine is added to kill', 'does not remove dissolved substances', 'settle', 'distillation', 'model values']) expect(text).toContain(word);
  });
});
