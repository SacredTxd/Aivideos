import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { DAY, LightsOnModel, clearness, cloudsFor, demandAt, sunAt } from '../../src/minigames/games/lights-on.model';

const game = MINIGAMES.find((g) => g.id === 'lights-on')!;

/**
 * A player: looks at the board every `look` seconds and moves the levers by whole steps of the buttons. The gas
 * is set for the demand a little while ahead less most of the sunshine, the battery fills the gap of the moment.
 */
function play(seed: number, look: number, sharp: boolean): LightsOnModel {
  const m = new LightsOnModel(seed);
  m.start();
  let next = 0;
  while (!m.over) {
    if (m.t >= next) {
      next = m.t + look;
      const soon = Math.min(24, m.hour + (sharp ? 1.2 : 0.3));
      const full = m.store > DAY.battery.holds * 0.9;
      const low = m.store < 25 && m.hour < 17;
      const bias = m.hour < 17 ? (low ? 8 : full ? -10 : 2) : m.hour < 21 ? (m.store > 45 ? -14 : -4) : m.store > 15 ? -8 : 2;
      const gas = demandAt(soon) - m.sunshine(soon) + bias;
      m.set('gas', Math.round(gas / DAY.gas.step) * DAY.gas.step);
      const gap = m.demand - m.gas - m.sunshine(m.hour);
      m.set('battery', Math.round(gap / DAY.battery.step) * DAY.battery.step);
      // too much even with the battery taking all it can: let some of the panels go
      const over = m.gas + m.sunshine(m.hour) - DAY.battery.max - m.demand;
      m.set('solar', over > 0 && m.sunshine(m.hour) > 0 ? Math.floor((1 - over / m.sunshine(m.hour)) * 10) / 10 : 1);
    }
    m.step(1 / 60);
  }
  return m;
}

describe('keep the lights on: the day', () => {
  it('demand is lowest before dawn and highest in the evening, more than the gas station alone can give', () => {
    const hours = Array.from({ length: 241 }, (_, i) => i / 10);
    const all = hours.map(demandAt);
    expect(hours[all.indexOf(Math.min(...all))]).toBe(4);
    expect(hours[all.indexOf(Math.max(...all))]).toBe(20);
    expect(Math.max(...all)).toBeGreaterThan(DAY.gas.max);
    expect(Math.max(...all)).toBeLessThan(DAY.gas.max + DAY.battery.max);
  });
  it('there is no sunshine at the evening peak, and most at one o’clock', () => {
    expect(sunAt(20)).toBe(0);
    expect(sunAt(6)).toBe(0);
    expect(sunAt(13)).toBeCloseTo(1, 10);
  });
  it('clouds pass one at a time and never put out all the light', () => {
    for (let s = 0; s < 200; s++) {
      const c = cloudsFor(s);
      for (let i = 1; i < c.length; i++) expect(c[i].from).toBeGreaterThan(c[i - 1].to - 0.001);
      for (let h = 0; h < 24; h += 0.1) expect(clearness(c, h)).toBeGreaterThanOrEqual(0.35);
    }
  });
});

describe('keep the lights on: the grid', () => {
  it('starts in balance at 50 Hz', () => {
    const m = new LightsOnModel(1);
    expect(m.supply).toBeCloseTo(m.demand, 9);
    expect(m.frequency).toBe(50);
  });
  it('the frequency falls when the supply is too small and rises when it is too large', () => {
    const low = new LightsOnModel(1);
    low.start();
    low.set('gas', 30);
    low.step(4);
    expect(low.supply).toBeLessThan(low.demand);
    expect(low.frequency).toBeLessThan(49.8);
    const high = new LightsOnModel(1);
    high.start();
    high.set('gas', 80);
    high.step(4);
    expect(high.frequency).toBeGreaterThan(50.2);
  });
  it('a supply 4 % short settles at 49.8 Hz', () => {
    expect(50 + DAY.swing * -0.04).toBeCloseTo(49.8, 9);
  });
  it('the gas station is slow, the battery answers at once', () => {
    const m = new LightsOnModel(1);
    m.start();
    m.set('gas', 90);
    m.set('battery', 25);
    m.step(1);
    expect(m.battery).toBe(25);
    expect(m.gas).toBeLessThan(62);
  });
  it('an empty battery gives nothing and a full one takes nothing', () => {
    const m = new LightsOnModel(1);
    m.start();
    m.set('battery', 25);
    m.step(20);
    expect(m.store).toBeCloseTo(0, 5);
    expect(m.battery).toBeLessThan(0.01);
    m.set('battery', -25);
    m.step(30);
    expect(m.store).toBeCloseTo(DAY.battery.holds, 5);
    expect(m.battery).toBeGreaterThan(-0.01);
  });
  it('energy is accounted for: gas + sunshine used + battery first charge − what is left = energy supplied', () => {
    const m = new LightsOnModel(3);
    m.start();
    let supplied = 0;
    let sun = 0;
    m.set('battery', -20);
    while (!m.over) {
      const h0 = m.hour;
      m.step(1 / 60);
      const dh = m.hour - h0;
      supplied += m.supply * dh;
      sun += m.solar * dh;
    }
    expect(m.gasUsed + sun + DAY.battery.start - m.store).toBeCloseTo(supplied, 0);
  });
});

describe('keep the lights on: the score', () => {
  it('is never more than 1000, and gold is within reach', () => {
    const best = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => play(s, 0.2, true).score);
    expect(Math.min(...best)).toBeGreaterThan(game.medals.gold);
    expect(Math.max(...best)).toBeLessThanOrEqual(game.maxScore);
  });
  it('a slower player who only answers what is on the board still wins bronze', () => {
    const slow = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => play(s, 1.6, false).score);
    expect(Math.min(...slow)).toBeGreaterThan(game.medals.bronze);
  });
  it('touching nothing does not win a medal', () => {
    for (let s = 1; s < 9; s++) {
      const m = new LightsOnModel(s);
      m.start();
      while (!m.over) m.step(1 / 30);
      expect(m.score).toBeLessThan(game.medals.bronze);
    }
  });
});
