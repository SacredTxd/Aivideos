// The prism bench: every number the station shows, worked from Snell's law, and what the two prisms do.
import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/light/light-prism';
import { COLOURS, PRISM, PrismModel, RAD, RED, VIOLET, YELLOW, angleOf, deviation, drawnIndexOf, indexAt, indexOf, leastDeviation, snell, symmetrical } from '../../../src/stations/sims/light/light-prism.model';

const all = COLOURS.map((_, k) => k);

describe('the glass', () => {
  it('has a larger refractive index for violet than for red, near 1.51 and 1.53', () => {
    expect(indexOf(RED)).toBeCloseTo(1.513, 6);
    expect(indexOf(VIOLET)).toBeCloseTo(1.531, 6);
    for (let k = 1; k < COLOURS.length; k++) expect(indexOf(k)).toBeGreaterThan(indexOf(k - 1));
  });
  it('is close to real crown glass (N-BK7, SCHOTT data sheet) over the visible spectrum', () => {
    for (const [nm, n] of [[656.3, 1.5143], [587.6, 1.5168], [486.1, 1.5224], [404.7, 1.5302]]) expect(Math.abs(indexAt(nm) - n)).toBeLessThan(0.0005);
  });
  it('lists the colours in order, red first', () => {
    expect(COLOURS.map((c) => c.name)).toEqual(['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet']);
    for (let k = 1; k < COLOURS.length; k++) expect(COLOURS[k].wavelength).toBeLessThan(COLOURS[k - 1].wavelength);
  });
  it('turns red through 38.3° and violet through 39.9° at the least', () => {
    expect(leastDeviation(indexOf(RED))).toBeCloseTo(38.3, 1);
    expect(leastDeviation(indexOf(VIOLET))).toBeCloseTo(39.9, 1);
    // the closed formula agrees with following the ray through both faces, and any other angle turns the light more
    for (const k of all) {
      const i = symmetrical(indexOf(k));
      expect(deviation(i, indexOf(k))!).toBeCloseTo(leastDeviation(indexOf(k)), 6);
      expect(deviation(i + 4, indexOf(k))!).toBeGreaterThan(leastDeviation(indexOf(k)));
      expect(deviation(i - 4, indexOf(k))!).toBeGreaterThan(leastDeviation(indexOf(k)));
    }
  });
  it('spreads white light over no more than about 2°, which is why the picture is widened', () => {
    const real = leastDeviation(indexOf(VIOLET)) - leastDeviation(indexOf(RED));
    expect(real).toBeGreaterThan(1.4);
    expect(real).toBeLessThan(2);
    expect(PRISM.spread).toBe(6);
    expect(drawnIndexOf(YELLOW)).toBe(indexOf(YELLOW));
    expect(drawnIndexOf(VIOLET) - drawnIndexOf(YELLOW)).toBeCloseTo(6 * (indexOf(VIOLET) - indexOf(YELLOW)), 9);
  });
});

describe('the check', () => {
  it('sin 50° ÷ 1.53 gives 30.0°, and red with 1.51 gives 30.5°', () => {
    expect(Math.sin(50 * RAD)).toBeCloseTo(0.766, 3);
    expect(0.766 / 1.53).toBeCloseTo(0.501, 3);
    expect(snell(50, 1, 1.53)!).toBeCloseTo(30.05, 1);
    expect(snell(50, 1, 1.51)!).toBeCloseTo(30.5, 1);
    const check = station.checks[1];
    if (check.kind !== 'number') throw new Error('the second check is a number');
    expect(Math.abs(check.answer - snell(50, 1, 1.53)!)).toBeLessThan(check.tolerance);
    // the angle for red is a wrong answer
    expect(Math.abs(check.answer - snell(50, 1, 1.51)!)).toBeGreaterThan(check.tolerance);
  });
});

describe('the bench', () => {
  it('the first prism turns every colour the same way, red least and violet most, at every setting that splits the light', () => {
    const m = new PrismModel();
    let split = 0;
    for (let a = 0; a < 120; a += 1) {
      m.turnTo(a);
      if (!m.split) {
        expect(m.turned).toBeNull();
        continue;
      }
      split++;
      const by = m.rays().map((r) => Math.abs(angleOf(r.path.out)));
      for (let k = 1; k < by.length; k++) expect(by[k]).toBeGreaterThan(by[k - 1]);
      expect(Math.abs(m.turned!.violet)).toBeGreaterThan(Math.abs(m.turned!.red));
    }
    expect(split).toBeGreaterThan(30);
  });
  it('at the angle of least deviation the bench turns light by what the formula says', () => {
    const m = new PrismModel();
    m.turnTo(symmetrical(indexOf(RED)) - 30);
    expect(m.turned!.red).toBeCloseTo(leastDeviation(indexOf(RED)), 6);
  });
  it('the second prism the other way round sends every colour on along the beam, back together as white', () => {
    const m = new PrismModel();
    m.put('beside');
    for (const a of [13, 18, 23, 28]) {
      m.turnTo(a);
      for (const r of m.rays()) {
        expect(r.path.events).toEqual(['in', 'out', 'in', 'out']);
        expect(angleOf(r.path.out)).toBeCloseTo(0, 6);
      }
      // the colours leave side by side, less than the width of the beam apart
      const y = m.rays().map((r) => r.path.points[r.path.points.length - 1].y);
      expect(Math.max(...y) - Math.min(...y)).toBeLessThan(PRISM.beam);
      // on the card the same: white
      m.slideTo(6);
      expect(m.look().kind).toBe('white');
      expect(m.through).toBe(true);
    }
  });
  it('knows when some of the widened colours slip past the second prism', () => {
    const m = new PrismModel();
    m.put('beside');
    // the first angle at which the buttons bring colours out: violet misses the second prism
    m.turnTo(8);
    expect(m.split).toBe(true);
    expect(m.through).toBe(false);
  });
  it('a single colour is bent again by the second prism, and stays one colour', () => {
    const m = new PrismModel();
    m.turnTo(20);
    m.put('behind');
    const seen = new Set<number>();
    for (let c = 30; c <= 54; c += 0.5) {
      m.slideTo(c);
      const through = m.rays().filter((r) => r.beyond);
      expect(through.length).toBeLessThanOrEqual(1);
      if (!through.length) continue;
      const r = through[0];
      seen.add(r.colour);
      expect(r.beyond!.path.events).toEqual(['in', 'out']);
      // turned further the same way, by about as much as the first prism turned it
      const more = angleOf(r.beyond!.path.out) - angleOf(r.path.out);
      expect(more).toBeGreaterThan(30);
      expect(more).toBeLessThan(60);
      expect(r.beyond!.card, `${COLOURS[r.colour].name} at ${c}`).not.toBeNull();
    }
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });
  it('starts with the light reflected inside the glass, and no colours on the card', () => {
    const m = new PrismModel();
    expect(m.split).toBe(false);
    expect(m.look().kind).toBe('none');
    expect(m.solved).toBe(false);
  });
});

describe('the buttons', () => {
  it('reach the goal in whole presses', () => {
    const m = new PrismModel();
    let presses = 0;
    while (!m.split && presses++ < 20) m.turnTo(m.angle + PRISM.turnStep);
    m.turnTo(m.angle + PRISM.turnStep);
    while (!m.band && presses++ < 40) {
      m.slideTo(m.card + PRISM.cardStep);
      m.note();
    }
    expect(m.band).toBe(true);
    m.put('beside');
    while (!m.white && presses++ < 60) {
      m.slideTo(m.card - PRISM.cardStep);
      m.note();
    }
    expect(m.white).toBe(true);
    m.put('behind');
    while (!m.solved && presses++ < 90) {
      m.slideTo(m.card + PRISM.cardStep);
      m.note();
    }
    expect(m.solved).toBe(true);
    expect(presses).toBeLessThan(45);
  });
});
