import { describe, expect, it } from 'vitest';
import { SHIELD, station } from '../../../src/stations/data/rocket/rocket-heat-shield';
import { BEST, MATERIAL_IDS, ShieldModel, TILE_AREA, WALL_CAPACITY, conductionRate, materialOf, resultOf, timeConstant, wallAfter } from '../../../src/stations/sims/rocket/rocket-heat-shield.model';

const k = (id: Parameters<typeof materialOf>[0]) => materialOf(id).k;

describe('heat shield', () => {
  it('every tile has the same face area, 0.2 m x 0.2 m = 0.04 m², and the wall holds 0.4 kg x 900 J/(kg °C) = 360 J/°C', () => {
    expect(TILE_AREA).toBeCloseTo(0.04, 12);
    expect(WALL_CAPACITY).toBeCloseTo(360, 10);
  });

  it('the rate of conduction is k A (T hot - T cold) / d', () => {
    // copper at the start of a test: 400 x 0.04 x (600 - 30) / 0.05 = 182 400 W
    expect(conductionRate(400, 600, 30)).toBeCloseTo(182_400, 6);
    expect(conductionRate(50, 600, 30)).toBeCloseTo(22_800, 6);
    expect(conductionRate(1, 600, 30)).toBeCloseTo(456, 8);
    expect(conductionRate(0.05, 600, 30)).toBeCloseTo(22.8, 8);
  });

  it('the rate is proportional to the thermal conductivity and to the temperature difference', () => {
    expect(conductionRate(400, 600, 30) / conductionRate(0.05, 600, 30)).toBeCloseTo(400 / 0.05, 6);
    expect(conductionRate(50, 600, 315)).toBeCloseTo(conductionRate(50, 600, 30) / 2, 6);
    expect(conductionRate(50, 600, 600)).toBe(0);
  });

  it('the wall closes on the hot block with time constant C d / (k A): 1.125 s, 9 s, 450 s and 9000 s', () => {
    expect(timeConstant(k('copper'))).toBeCloseTo(1.125, 10);
    expect(timeConstant(k('steel'))).toBeCloseTo(9, 10);
    expect(timeConstant(k('glass'))).toBeCloseTo(450, 8);
    expect(timeConstant(k('ceramic'))).toBeCloseTo(9000, 6);
  });

  it('the wall temperature follows from the conduction rate, step by step', () => {
    // add up P x dt / C in small steps and compare with the formula
    for (const id of MATERIAL_IDS) {
      let wall: number = SHIELD.start;
      const dt = 0.0005;
      for (let t = 0; t < SHIELD.seconds - 1e-9; t += dt) wall += (conductionRate(k(id), SHIELD.hot, wall) * dt) / WALL_CAPACITY;
      expect(wall, id).toBeCloseTo(resultOf(id), 1);
    }
  });

  it('after 15 s the wall reads 600.0 °C behind copper, 492.3 °C behind steel, 48.7 °C behind glass and 30.9 °C behind the ceramic fibre tile', () => {
    expect(resultOf('copper').toFixed(1)).toBe('600.0');
    expect(resultOf('steel').toFixed(1)).toBe('492.3');
    expect(resultOf('glass').toFixed(1)).toBe('48.7');
    expect(resultOf('ceramic').toFixed(1)).toBe('30.9');
    // by hand: 600 - 570 x e^(-15/9) = 600 - 570 x 0.18888 = 492.34
    expect(resultOf('steel')).toBeCloseTo(600 - 570 * Math.exp(-15 / 9), 10);
    // the explanation says the wall behind the ceramic fibre tile warmed by "about 1 °C"
    expect(resultOf('ceramic') - SHIELD.start).toBeCloseTo(0.95, 2);
  });

  it('the wall starts at 30 °C and never passes the hot block', () => {
    for (const id of MATERIAL_IDS) {
      expect(wallAfter(k(id), 0)).toBe(SHIELD.start);
      expect(wallAfter(k(id), 1e6)).toBeLessThanOrEqual(SHIELD.hot);
    }
  });

  it('the poorer the conductor, the cooler the wall: the ceramic fibre tile is the one for the capsule', () => {
    const order = [...MATERIAL_IDS].sort((a, b) => resultOf(a) - resultOf(b));
    expect(order).toEqual(['ceramic', 'glass', 'steel', 'copper']);
    expect(BEST).toBe('ceramic');
  });

  it('a test needs a tile in the slot, runs for 15 s and records the reading', () => {
    const m = new ShieldModel();
    expect(m.press()).toBe(false);
    m.place('steel');
    expect(m.press()).toBe(true);
    expect(m.place('copper')).toBe(false); // not while the hot block is on
    for (let i = 0; i < 149; i++) m.step(0.1);
    expect(m.heating).toBe(true);
    expect(m.rate).toBeGreaterThan(0);
    m.step(0.1);
    m.step(0.1);
    expect(m.heating).toBe(false);
    expect(m.results.get('steel')).toBeCloseTo(resultOf('steel'), 10);
    expect(m.rate).toBe(0);
  });

  it('the wall is cooled back to 30 °C before the next test can start', () => {
    const m = new ShieldModel();
    m.place('copper');
    m.press();
    for (let i = 0; i < 200 && m.heating; i++) m.step(0.1);
    expect(m.wall).toBeGreaterThan(500);
    expect(m.ready).toBe(false);
    m.place('glass');
    expect(m.press()).toBe(false);
    for (let i = 0; i < 40; i++) m.step(0.05);
    expect(m.wall).toBe(SHIELD.start);
    expect(m.press()).toBe(true);
  });

  it('is solved only when three tiles have been tested and the tested ceramic fibre tile is fitted to the capsule', () => {
    const m = new ShieldModel();
    const test = (id: Parameters<typeof materialOf>[0]) => {
      m.place(id);
      for (let i = 0; i < 60 && !m.ready; i++) m.step(0.05);
      expect(m.press()).toBe(true);
      for (let i = 0; i < 310; i++) m.step(0.05);
      expect(m.results.has(id)).toBe(true);
    };
    test('copper');
    test('steel');
    m.fit('ceramic');
    expect(m.solved).toBe(false); // only two tested, and not this one
    test('glass');
    expect(m.results.size).toBe(3);
    expect(m.coolest).toBe('glass');
    m.fit('glass');
    expect(m.solved).toBe(false); // the best of those tested, but one tile is still untested
    m.fit('ceramic');
    expect(m.solved).toBe(false); // fitted without having been tested
    test('ceramic');
    expect(m.fitted).toBe(null); // testing it took it off the capsule
    m.fit('ceramic');
    expect(m.slot).toBe(null);
    expect(m.coolest).toBe('ceramic');
    expect(m.solved).toBe(true);
  });

  it('the checks name the poor conductor and the free electrons', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'mcq' && first.options[first.answer]).toMatch(/poor thermal conductor/);
    expect(second.kind === 'mcq' && second.options[second.answer]).toMatch(/free electrons/);
    expect(station.explain.join(' ')).toMatch(/600 °C/);
    expect(station.tryIt).toMatch(/15 seconds/);
    expect(SHIELD.seconds).toBe(15);
    expect(SHIELD.need).toBe(3);
  });
});
