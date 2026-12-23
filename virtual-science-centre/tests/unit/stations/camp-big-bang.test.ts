import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/camp/camp-big-bang';
import { ageAt, between, BigBangModel, colourName, DIAL, END, frequencyAt, GALAXIES, glow, HUBBLE, NAMED, PEAK, placeOf, speed, START, SWEEP, temperatureOf, TODAY, wavelength } from '../../../src/stations/sims/camp/camp-big-bang.model';
import { HALF, SCALE } from '../../../src/world/exhibits/camp/camp-big-bang';

const text = station.explain.join(' ');

describe('the expansion', () => {
  it('began 13.8 billion years ago', () => {
    expect(TODAY).toBeCloseTo(13.8, 1);
    expect(ageAt(START)).toBeCloseTo(7.5, 1);
    expect(ageAt(0.5)).toBeCloseTo(5.85, 1);
    expect(ageAt(END)).toBeLessThan(0.1);
    // the growth of the sheet at any time is the Hubble rate of that time: check today's against v = H d
    const rate = 1 / ((ageAt(1.0005) - ageAt(0.9995)) / 0.001);
    expect(rate * 977.79).toBeCloseTo(HUBBLE, 1);
  });
  it('follows Hubble’s law', () => {
    const round = (d: number) => Math.round(speed(d) / 100) * 100;
    expect([100, 200, 300].map(round)).toEqual([2100, 4100, 6200]);
    expect(speed(200) / speed(100)).toBeCloseTo(2, 9);
    // 1 Mpc is 3.26 million light years
    expect(speed(3.26156)).toBeCloseTo(67.4, 6);
    expect(3 * 4100).toBe(12300);
    expect(Math.abs(speed(600) - 12300)).toBeLessThan(150);
  });
  it('looks the same from every galaxy', () => {
    const v = (i: number) => GALAXIES[i].map((x) => speed(x));
    for (const home of [2, 7, 13])
      GALAXIES.forEach((g, i) => {
        const away = [v(i)[0] - v(home)[0], v(i)[1] - v(home)[1]];
        // straight away from home, and in proportion to the distance
        expect(Math.hypot(...away)).toBeCloseTo(speed(between(i, home)), 6);
        expect(away[0] * (g[0] - GALAXIES[home][0]) + away[1] * (g[1] - GALAXIES[home][1])).toBeGreaterThanOrEqual(0);
      });
  });
  it('has A, B and C at 100, 200 and 300 million light years, and every galaxy on the sheet', () => {
    expect(Object.keys(NAMED).map((i) => Math.round(between(0, Number(i))))).toEqual([100, 200, 300]);
    for (const [x, y] of GALAXIES) {
      expect(Math.abs(x) * SCALE).toBeLessThan(HALF.x);
      expect(Math.abs(y) * SCALE).toBeLessThan(HALF.y);
    }
  });
  it('stretches light from violet to red', () => {
    expect(wavelength(START)).toBe(420);
    expect(wavelength(1)).toBeCloseTo(700, 9);
    expect(colourName(420)).toBe('violet');
    expect(colourName(700)).toBe('red');
  });
});

describe('the leftover glow', () => {
  it('is strongest at 160 GHz and belongs to 2.7 K', () => {
    expect(PEAK).toBeCloseTo(160.2, 1);
    expect(temperatureOf(PEAK)).toBeCloseTo(2.7255, 4);
    expect(glow(PEAK)).toBeCloseTo(1, 4);
    for (const f of [20, 80, 140, 185, 300, 500]) expect(glow(f)).toBeLessThan(0.99);
  });
  it('lies on the dial', () => {
    expect(frequencyAt(0)).toBe(DIAL.from);
    expect(frequencyAt(1)).toBeCloseTo(DIAL.to, 9);
    expect(frequencyAt(placeOf(PEAK))).toBeCloseTo(PEAK, 9);
  });
});

describe('the station', () => {
  it('goes from the sheet to the horn', () => {
    const m = new BigBangModel();
    expect(m.lookFrom(3)).toBe(false);
    m.stretch(0.8);
    expect(m.step).toBe('stretch');
    m.stretch(1.1);
    expect(m.step).toBe('home');
    expect(m.lookFrom(0)).toBe(false);
    expect(m.lookFrom(5)).toBe(true);
    m.stretch(0.5);
    m.stretch(0);
    expect(m.step).toBe('tune');
    expect(m.lock()).toBe(false);
    m.tune(placeOf(153));
    expect(m.lock()).toBe(true);
    expect(m.frequency).toBeCloseTo(PEAK, 9);
    m.swing(-80);
    expect(m.solved).toBe(false);
    m.swing(80);
    m.swing(SWEEP - 80);
    expect(m.solved).toBe(true);
  });
  it('gives the numbers of the text', () => {
    for (const s of ['13.8 billion years', '2.7 K', '420 nm', '700 nm', '67.4 km/s', '3.26 million light years', 'three quarters hydrogen']) expect(text).toContain(s);
  });
});
