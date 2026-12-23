import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/camp/camp-zodiac';
import { agree, CARDS, dateOf, dayOf, DAYS, FIT, OLDEST, PER_YEAR, signAt, SIGNS, SKY, skyAt, sunAt, SWING, THIRTEENTH, ZodiacModel } from '../../../src/stations/sims/camp/camp-zodiac.model';

const text = station.explain.join(' ');
const enters = (of: (d: number) => number): Record<number, string> => {
  const out: Record<number, string> = {};
  for (let d = 0; d < DAYS; d++) if (of(d) !== of((d + DAYS - 1) % DAYS)) out[of(d)] = dateOf(d).text;
  return out;
};

describe('the Sun in 2026', () => {
  it('enters each constellation on the day that the exact positions and the IAU borders give', () => {
    // worked beforehand with astropy (JPL positions, IAU borders), in Singapore time
    const exact = { Capricornus: '20 January', Aquarius: '16 February', Pisces: '12 March', Aries: '19 April', Taurus: '14 May', Gemini: '22 June', Cancer: '21 July', Leo: '11 August', Virgo: '17 September', Libra: '31 October', Scorpius: '24 November', Ophiuchus: '30 November', Sagittarius: '18 December' };
    const got = enters((d) => skyAt(sunAt(d)));
    SKY.forEach((p, i) => expect(got[i], p.name).toBe(exact[p.name as keyof typeof exact]));
  });
  it('enters each sign on the usual day', () => {
    const got = enters((d) => signAt(sunAt(d)));
    expect(SIGNS.map((_, i) => got[i])).toEqual(['20 March', '20 April', '21 May', '21 June', '23 July', '23 August', '23 September', '23 October', '22 November', '22 December', '20 January', '18 February']);
  });
  it('has thirteen constellations of very different width that fill the circle', () => {
    expect(SKY).toHaveLength(13);
    expect(SKY.reduce((a, p) => a + p.width, 0)).toBeCloseTo(360, 6);
    expect(SKY[THIRTEENTH].name).toBe('Ophiuchus');
    const days = SKY.map((_, i) => [...Array(DAYS).keys()].filter((d) => skyAt(sunAt(d)) === i).length);
    expect(days.reduce((a, b) => a + b, 0)).toBe(DAYS);
    expect(days[5]).toBe(44);
    expect(days[7]).toBe(6);
    expect(days[THIRTEENTH]).toBe(18);
  });
});

describe('the slow swing of the axis', () => {
  it('moves the stars by one sign in about 2150 years', () => {
    expect(PER_YEAR * SWING).toBeCloseTo(360, 9);
    expect(30 / PER_YEAR).toBeCloseTo(2148, 0);
    expect(26000 / 12).toBeCloseTo(2166.7, 1);
    // 50.29 seconds of arc a year
    expect(PER_YEAR * 3600).toBeCloseTo(50.29, 2);
  });
  it('made the names fit best about 2000 years ago', () => {
    expect(agree(0)).toBe(42);
    const all = Array.from({ length: OLDEST / 50 + 1 }, (_, i) => agree(i * 50));
    const best = Math.max(...all);
    expect(best).toBeGreaterThan(290);
    expect(agree(FIT.best)).toBeGreaterThan(best - 5);
    for (const y of [FIT.from, FIT.to]) expect(agree(y)).toBeGreaterThan(best - 25);
    // most days
    expect(agree(FIT.best) / DAYS).toBeGreaterThan(0.8);
  });
});

describe('the station', () => {
  it('goes from the birthday to the cards', () => {
    const m = new ZodiacModel();
    m.turn(dayOf(9, 8) - m.day);
    expect(dateOf(m.day).text).toBe('9 August');
    expect(SIGNS[m.sign]).toBe('Leo');
    expect(SKY[m.sky].name).toBe('Cancer');
    expect(m.mark()).toBe(true);
    m.turn(5);
    expect(m.day).toBe(dayOf(9, 8));
    m.back(900);
    expect(m.fit()).toBe(false);
    m.back(2100);
    expect(SKY[m.sky].name).toBe('Leo');
    expect(m.fit()).toBe(true);
    m.ago = 0;
    m.turn(dayOf(5, 12) - m.day);
    m.settle();
    expect(m.step).toBe('cards');
    expect(m.choose(1)).toBe(true);
    expect(m.solved).toBe(true);
  });
  it('reaches the thirteenth constellation by months from every birthday', () => {
    for (let d = 0; d < DAYS; d++) {
      const m = new ZodiacModel();
      m.day = d;
      m.mark();
      m.back(FIT.best);
      m.fit();
      m.ago = 0;
      let presses = 0;
      while (m.step === 'thirteenth' && presses < 20) {
        m.turn(m.monthOn());
        m.settle();
        presses++;
      }
      expect(m.step).toBe('cards');
      expect(presses).toBeLessThanOrEqual(12);
    }
    const m = new ZodiacModel();
    m.day = dayOf(31, 1);
    expect(dateOf(m.day + m.monthOn()).text).toBe('28 February');
  });
  it('writes the dates of a year', () => {
    expect(dateOf(0).text).toBe('1 January');
    expect(dateOf(364).text).toBe('31 December');
    expect(dateOf(-1).text).toBe('31 December');
    for (let d = 0; d < DAYS; d++) expect(dayOf(dateOf(d).day, dateOf(d).month)).toBe(d);
  });
  it('gives the numbers of the text, and three cards of the same kind', () => {
    for (const s of ['13 constellations', '44 days for Virgo and only 6 for Scorpius', '26 000 years', '42 days a year', '30 November and 18 December', '28 mansions', '39 students', 'one time in three']) expect(text).toContain(s);
    expect(CARDS).toHaveLength(3);
    for (const c of CARDS) expect(c.lines).toHaveLength(2);
  });
});
