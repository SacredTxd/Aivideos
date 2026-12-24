import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/beach/beach-campfire';
import { AIR, BEADS, CARDS, CARD_SETTLED, cardFinal, cardTemp, CampfireModel, erfc, LAPSE, MELT, meltTime, RODS, rodTemp, ROD_STOP, spin, steadyTemp, TAGS, WAX, waterEnergy } from '../../../src/stations/sims/beach/beach-campfire.model';

const run = (m: CampfireModel, seconds: number) => {
  for (let i = 0; i < seconds * 20; i++) m.step(0.05);
};

describe('the rods in the embers', () => {
  it('uses a correct error function', () => {
    // table values
    expect(erfc(0)).toBeCloseTo(1, 6);
    expect(erfc(0.5)).toBeCloseTo(0.4795, 4);
    expect(erfc(1)).toBeCloseTo(0.1573, 4);
    expect(erfc(-1)).toBeCloseTo(1.8427, 4);
  });

  it('melts the wax on the steel poker one after another, nearest the embers first', () => {
    const t = MELT.steel;
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1]);
    // about 25 s, 1 min 41 s, 4 min, 7 min 30 s and 13 min
    expect(t[0]).toBeCloseTo(25, 0);
    expect(t[1] / 60).toBeCloseTo(1.7, 1);
    expect(t[2] / 60).toBeCloseTo(4.0, 1);
    expect(t[3] / 60).toBeCloseTo(7.5, 1);
    expect(t[4] / 60).toBeCloseTo(13.2, 1);
    t.forEach((s, i) => expect(rodTemp('steel', BEADS[i], s)).toBeCloseTo(WAX, 1));
  });

  it('never melts the wax on the wooden stick, even 5 cm from the embers', () => {
    expect(steadyTemp('wood', 0.05)).toBeLessThan(35);
    expect(meltTime('wood', 0.05)).toBe(Infinity);
    expect(MELT.wood.every((t) => t === Infinity)).toBe(true);
  });

  it('agrees with a step by step sum of the same rod', () => {
    // explicit finite differences for the steel rod: 5 mm slices
    const { k, a } = RODS.steel;
    const dx = 0.005;
    const dt = 0.4;
    const side = (2 * 15 * a) / (k * 0.008);
    let T = new Array(200).fill(AIR);
    T[0] = 700;
    for (let s = 0; s < 240 / dt; s++) {
      const n = T.slice();
      for (let i = 1; i < T.length - 1; i++) n[i] = T[i] + dt * ((a * (T[i - 1] - 2 * T[i] + T[i + 1])) / (dx * dx) - side * (T[i] - AIR));
      T = n;
    }
    expect(Math.abs(T[30] - rodTemp('steel', 0.15, 240))).toBeLessThan(1);
    expect(Math.abs(T[10] - rodTemp('steel', 0.05, 240))).toBeLessThan(2);
  });

  it('leaves the far end of the poker cool enough to hold', () => {
    expect(rodTemp('steel', 0.8, ROD_STOP)).toBeLessThan(30);
  });
});

describe('the cards beside the fire', () => {
  it('warms the dull black card most and the shiny foil least', () => {
    // rise = absorbed / loss: 475/20, 300/20 and 50/20
    expect(cardFinal('black')).toBeCloseTo(28 + 23.75, 6);
    expect(cardFinal('white')).toBeCloseTo(43, 6);
    expect(cardFinal('foil')).toBeCloseTo(30.5, 6);
    expect(cardTemp('black', 0)).toBe(28);
    expect(cardTemp('black', CARD_SETTLED)).toBeCloseTo(51.5, 1);
  });
});

describe('the spiral', () => {
  it('turns above the fire and hangs still beside it', () => {
    expect(spin(0)).toBeCloseTo(0.9, 6);
    expect(spin(0.42)).toBeGreaterThan(0.3);
    expect(spin(1.5)).toBe(0);
  });
});

describe('the station', () => {
  it('is solved by seeing all three and hanging the four tags', () => {
    const m = new CampfireModel();
    expect(m.allSeen).toBe(false);
    m.push('steel', true);
    m.push('wood', true);
    run(m, ROD_STOP / LAPSE + 0.2);
    expect(m.down('steel')).toBe(5);
    expect(m.down('wood')).toBe(0);
    expect(m.seen('beads')).toBe(true);
    // pulled out again, the poker cools, but what was seen stays seen
    m.push('steel', false);
    expect(m.down('steel')).toBe(0);
    expect(m.seen('beads')).toBe(true);
    m.away = 0;
    run(m, 2.2);
    expect(m.seen('spiral')).toBe(true);
    for (const c of CARDS) m.hang(c, m.freeStand());
    expect(m.freeStand()).toBeNull();
    run(m, CARD_SETTLED / LAPSE + 0.2);
    expect(m.allSeen).toBe(true);
    expect(m.tag('conduction', 'spiral')).toBe(false);
    expect(m.next).toBe('conduction');
    expect(m.tag('conduction', 'beads')).toBe(true);
    expect(m.tag('convection', 'spiral')).toBe(true);
    expect(m.tag('radiation', 'cards')).toBe(true);
    expect(m.solved).toBe(false);
    // the face beside the fire is warmed by radiation, not by the hot air
    expect(m.tag('face', 'spiral')).toBe(false);
    expect(m.tag('face', 'cards')).toBe(true);
    expect(m.solved).toBe(true);
    expect(TAGS).toHaveLength(4);
  });

  it('swaps two cards that want the same stand', () => {
    const m = new CampfireModel();
    m.hang('black', 0);
    m.hang('white', 1);
    m.hang('white', 0);
    expect(m.cards.white.stand).toBe(0);
    expect(m.cards.black.stand).toBe(1);
  });
});

describe('the checks', () => {
  it('works out the energy for the pot of water', () => {
    // 1.0 kg x 4200 J/(kg °C) x (100 - 28) °C
    expect(waterEnergy(1.0, 28, 100)).toBe(302400);
    const c = station.checks[1];
    if (c.kind !== 'number') throw new Error('the second check should be a number');
    expect(Math.abs(c.answer * 1000 - 302400)).toBeLessThan(1000);
  });
  it('opens only at night', () => {
    expect(station.hours).toBe('night');
  });
});
