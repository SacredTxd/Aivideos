import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ringOf } from '../../../src/core/anchor';
import { MOXA, station } from '../../../src/stations/data/tcm/tcm-moxibustion';
import { MoxaModel, feeling, grade, shown, skinAt } from '../../../src/stations/sims/tcm/tcm-moxibustion.model';
import { ANCHORS, CHALLENGE, CLASS, GARDEN_GATE, STAGE } from '../../../src/world/tcm/layout';

const round = (m: MoxaModel) => {
  for (let i = 0; i < MOXA.strokes; i++) m.stroke();
  for (let i = 0; i < MOXA.shakes; i++) m.shake();
};
const made = (): MoxaModel => {
  const m = new MoxaModel();
  m.addLeaves();
  for (let i = 0; i < 3; i++) round(m);
  m.toPaper();
  m.spreadBy(1);
  m.rollTo(1);
  m.glue();
  return m;
};
const wait = (m: MoxaModel, seconds: number) => {
  const got = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    const r = m.step(1 / 60);
    if (r) got.push(r);
  }
  return got;
};

describe('moxibustion: the figures', () => {
  it('240 g of leaves becomes 96, 48 and 24 g: grades 2.5, 5 and 10 to 1', () => {
    expect(MOXA.left.map((g) => grade(MOXA.leaves, g))).toEqual([1, 2.5, 5, 10]);
    expect(240 / 24).toBe(10);
    expect(station.explain[0]).toContain('240 ÷ 24 = 10, so the grade is 10:1');
  });
  it('the check: 24 g of 15:1 floss takes 360 g of leaves, 120 g more than at 10:1', () => {
    const c = station.checks[0];
    expect(c.kind === 'number' && c.answer).toBe(24 * 15);
    expect(24 * 15 - 24 * 10).toBe(120);
    expect(c.feedback).toContain('24 × 15 = 360 g');
    expect(c.feedback).toContain('120 g more');
  });
  it('the model of the skin fits the measurements: about 46 to 48 °C at 3 cm, 40 to 45 °C at 4 cm', () => {
    expect(skinAt(3)).toBeGreaterThan(45.9);
    expect(skinAt(3)).toBeLessThan(47.8);
    expect(skinAt(4)).toBeGreaterThan(40);
    expect(skinAt(4)).toBeLessThan(44.9);
    expect([8, 6, 5, 4, 3, 2].map((d) => shown(skinAt(d)))).toEqual([37.3, 39.1, 40.5, 42.9, 46.9, 55.6]);
    for (const s of ['37.3 °C at 8 cm', '42.9 °C at 4 cm', '55.6 °C at 2 cm']) expect(station.explain[1].replace(/\u00a0/g, ' ')).toContain(s);
  });
  it('closer is always hotter, and the skin is never below its own 33 °C', () => {
    for (let d = MOXA.near; d < MOXA.far; d += 0.5) expect(skinAt(d)).toBeGreaterThan(skinAt(d + 0.5));
    expect(skinAt(MOXA.far)).toBeGreaterThan(MOXA.skin);
    expect(skinAt(4, true)).toBeLessThan(MOXA.skin + 1);
  });
  it('the warm band is 40 to 44 °C: 4, 4.5 and 5 cm are inside it, 3.5 and 5.5 cm are not', () => {
    expect([40, 42, 44].map(feeling)).toEqual(['warm', 'warm', 'warm']);
    expect(feeling(39.9)).toBe('cool');
    expect(feeling(44.1)).toBe('hot');
    expect([3.5, 4, 4.5, 5, 5.5].map((d) => feeling(skinAt(d)))).toEqual(['hot', 'warm', 'warm', 'warm', 'cool']);
  });
  it('the diagram shows the same numbers, in bars of the right height', () => {
    const svg = readFileSync('src/stations/diagrams/tcm-moxibustion.svg', 'utf8');
    expect(svg).toContain('240 ÷ 24 = 10, so the grade is 10:1');
    const bars = [...svg.matchAll(/<rect x="\d+" y="([\d.]+)" width="24" height="([\d.]+)"/g)].map((b) => [Number(b[1]), Number(b[2])]);
    expect(bars).toHaveLength(4);
    [8, 4, 3, 2].forEach((d, i) => {
      const t = shown(skinAt(d));
      expect(svg).toContain(`>${t}<`);
      expect(bars[i][1]).toBeCloseTo((t - 30) * 4, 1);
      expect(bars[i][0] + bars[i][1]).toBeCloseTo(176, 1);
    });
    // the warm band, 40 to 44 °C, on the same scale
    expect(svg).toContain('<rect x="180" y="120" width="172" height="16" fill="#bfe3c8"/>');
    expect([176 - (44 - 30) * 4, (44 - 40) * 4]).toEqual([120, 16]);
  });
});

describe('moxibustion: making and using a stick', () => {
  it('goes from leaf to stick in order, and no step can be skipped', () => {
    const m = new MoxaModel();
    expect(m.stroke()).toBe(false);
    m.light();
    expect(m.stage).toBe('leaves');
    m.addLeaves();
    expect(m.shake()).toBe(false);
    round(m);
    expect([m.stage, m.mass]).toEqual(['pound', 96]);
    round(m);
    expect([m.stage, m.mass]).toEqual(['pound', 48]);
    round(m);
    expect([m.stage, m.mass, m.grade]).toEqual(['carry', 24, 10]);
    m.spreadBy(1);
    expect(m.spread).toBe(0);
    m.toPaper();
    m.spreadBy(0.6);
    m.rollTo(1);
    expect(m.rolled).toBe(0);
    m.spreadBy(0.6);
    m.rollTo(0.7);
    m.rollTo(0.2);
    expect(m.rolled).toBe(0.7);
    m.rollTo(1);
    m.glue();
    expect(m.stage).toBe('light');
    m.light();
    expect(m.lit).toBe(true);
  });
  it('the tip moves in half centimetres and can never touch the skin', () => {
    const m = made();
    m.light();
    m.hold(4.3);
    expect(m.distance).toBe(4.5);
    m.hold(-3);
    expect(m.distance).toBe(2);
    m.hold(99);
    expect(m.distance).toBe(10);
  });
  it('three readings, the last in the warm band, then the foil: the skin cools and the station is solved', () => {
    const m = made();
    m.light();
    expect(wait(m, 6)).toEqual([{ distance: 10, temperature: 36.3 }]);
    m.hold(9.5);
    expect(wait(m, 6)).toEqual([]);
    m.hold(6);
    expect(wait(m, 6)).toEqual([{ distance: 6, temperature: 39.1 }]);
    m.hold(3);
    expect(wait(m, 6)).toEqual([{ distance: 3, temperature: 46.9 }]);
    expect(m.stage).toBe('heat');
    m.slideFoil(true);
    expect(m.foil).toBe(false);
    m.hold(4);
    expect(wait(m, 6)).toEqual([{ distance: 4, temperature: 42.9 }]);
    expect(m.stage).toBe('foil');
    expect(m.solved).toBe(false);
    m.slideFoil(true);
    wait(m, 6);
    expect(m.temperature).toBeLessThan(MOXA.skin + 1);
    expect(m.solved).toBe(true);
    m.slideFoil(false);
    wait(m, 6);
    expect(m.temperature).toBeCloseTo(skinAt(4), 0);
    expect(m.solved).toBe(true);
  });
  it('going back to the warm place found earlier is enough when all readings are there', () => {
    const m = made();
    m.light();
    for (const d of [8, 4.5, 2]) {
      m.hold(d);
      wait(m, 6);
    }
    expect(m.readings).toHaveLength(3);
    expect(m.stage).toBe('heat');
    m.hold(4.5);
    wait(m, 6);
    expect(m.stage).toBe('foil');
  });
});

describe('the moxa bench in the court', () => {
  it('stands clear of the gate, the stage, the class and every other ring', () => {
    const a = ANCHORS['tcm-moxibustion'];
    const [x, , z] = ringOf(a);
    expect(a.x + 1.22).toBeLessThan(GARDEN_GATE.from - 0.6);
    expect(z + 0.9).toBeLessThan(STAGE.z - STAGE.d / 2);
    for (const p of [CLASS.you, ...CLASS.regulars, CHALLENGE]) expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(2);
    for (const [id, b] of Object.entries(ANCHORS)) {
      if (id === 'tcm-moxibustion') continue;
      const [x2, , z2] = ringOf(b);
      expect(Math.hypot(x - x2, z - z2), id).toBeGreaterThan(2.4);
    }
  });
  it('warns that it is only for trained people, and says nothing with a semicolon or a long dash', () => {
    expect(station.explain.join(' ')).toContain('Only trained people should do this, so never try it at home');
    const text = [station.title, station.tryIt, ...station.explain, ...station.checks.flatMap((c) => [c.prompt, c.feedback, ...(c.kind === 'mcq' ? c.options : [])])].join(' ');
    expect(text).not.toMatch(/[;—]/);
  });
});
