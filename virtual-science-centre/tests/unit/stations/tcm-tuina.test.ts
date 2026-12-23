import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TUINA, station } from '../../../src/stations/data/tcm/tcm-tuina';
import { areaShown, pa } from '../../../src/stations/sims/tcm/tcm-tuina';
import { TuinaModel, dent, pressure, squareMetres, steady, type Press } from '../../../src/stations/sims/tcm/tcm-tuina.model';

const plain = (s: string) => s.replace(/\u00a0/g, ' ');
const run = (m: TuinaModel, seconds: number, dt = 1 / 60) => {
  const seen: string[] = [];
  for (let t = 0; t < seconds - 1e-9; t += dt) seen.push(...m.step(dt));
  return seen;
};
const holdAt = (m: TuinaModel, tool: Press, force: number, seconds = 1.5) => {
  m.fit(tool);
  m.push(force);
  return run(m, seconds);
};

describe('tuina: the figures', () => {
  it('areas: 1 m² is 10 000 cm², so 100, 10 and 4 cm² are 0.010, 0.0010 and 0.0004 m²', () => {
    expect(100 * 100).toBe(10_000);
    expect(squareMetres(TUINA.area.palm)).toBe(0.01);
    expect(squareMetres(TUINA.area.elbow)).toBe(0.001);
    expect(squareMetres(TUINA.area.thumb)).toBe(0.0004);
    for (const t of ['palm', 'elbow', 'thumb'] as Press[]) {
      const [text, area] = areaShown(t);
      expect(Number(text.replace(' m²', ''))).toBe(area);
    }
  });
  it('40 N gives 4000 Pa under the palm, 40 000 Pa under the elbow and 100 000 Pa under the thumb', () => {
    expect(pressure(40, TUINA.area.palm)).toBe(4000);
    expect(pressure(40, TUINA.area.elbow)).toBe(40_000);
    expect(pressure(40, TUINA.area.thumb)).toBe(100_000);
    expect(40 / 0.01).toBeCloseTo(4000, 9);
    expect(40 / 0.001).toBeCloseTo(40_000, 9);
    expect(40 / 0.0004).toBeCloseTo(100_000, 9);
    expect(station.explain[0]).toContain('40 N ÷ 0.010 m² = 4000 Pa');
    expect(station.explain[0]).toContain('40 N ÷ 0.0004 m² = 100 000 Pa');
    expect(station.explain[1]).toContain('40 N ÷ 0.0010 m² = 40 000 Pa');
  });
  it('the thumb has 1/25 of the area and 25 times the pressure', () => {
    expect(TUINA.area.palm / TUINA.area.thumb).toBe(25);
    expect(pressure(40, TUINA.area.thumb) / pressure(40, TUINA.area.palm)).toBe(25);
    expect(station.explain[1]).toContain('the area was 25 times smaller, so the pressure was 25 times greater');
  });
  it('the check: 60 N on 0.0004 m² is 150 000 Pa', () => {
    const check = station.checks[0];
    expect(60 / 0.0004).toBeCloseTo(150_000, 6);
    expect(pressure(60, TUINA.area.thumb)).toBe(150_000);
    expect(check.kind === 'number' && check.answer).toBe(150_000);
    expect(4 / 10_000).toBe(0.0004);
  });
  it('the diagram gives the same working, two equal arrows, and areas drawn 25 to 1', () => {
    const svg = readFileSync('src/stations/diagrams/tcm-tuina.svg', 'utf8');
    for (const s of ['40 N ÷ 0.010 m²', '40 N ÷ 0.0004 m²', '4000 Pa', '100 000 Pa', '25 times as great']) expect(svg).toContain(s);
    const arrows = [...svg.matchAll(/M(?:78|296) (\d+)V(\d+)" marker-end/g)].map((m) => Number(m[2]) - Number(m[1]));
    expect(arrows).toHaveLength(2);
    expect(arrows[0]).toBe(arrows[1]);
    const areas = [...svg.matchAll(/width="(\d+)" height="(\d+)" fill="#e79a80"/g)].map((m) => Number(m[1]) * Number(m[2]));
    expect(areas[0] / areas[1]).toBe(25);
  });
  it('the second check names the larger area and the smaller pressure', () => {
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toMatch(/larger area, so the pressure is smaller/);
  });
  it('pressures are written with a space between the thousands from five figures on', () => {
    expect(plain(pa(4000))).toBe('4000 Pa');
    expect(plain(pa(40_000))).toBe('40 000 Pa');
    expect(plain(pa(100_000))).toBe('100 000 Pa');
    expect(plain(pa(42_500))).toBe('42 500 Pa');
  });
  it('a greater pressure makes a deeper dent, and every dent stays inside the bag', () => {
    const at = (t: Press) => dent(t, 40);
    expect(at('palm')).toBeLessThan(at('elbow'));
    expect(at('elbow')).toBeLessThan(at('thumb'));
    expect(at('thumb')).toBeGreaterThan(4 * at('palm'));
    for (const t of ['palm', 'elbow', 'thumb', 'fist'] as const) {
      expect(dent(t, 0)).toBe(0);
      expect(dent(t, TUINA.full)).toBeLessThan(0.07);
      expect(dent(t, 30)).toBeLessThan(dent(t, 40));
    }
  });
});

describe('tuina: the push', () => {
  it('near the mark the hand is steadied to exactly 40 N, so a push that counts is always 40 N', () => {
    for (const raw of [33, 36, 40, 44, 47]) expect(steady(raw)).toBe(40);
    expect(steady(0)).toBe(0);
    expect(steady(-5)).toBe(0);
    expect(steady(16.5)).toBeCloseTo(17.5, 9);
    expect(steady(57)).toBe(55);
    expect(steady(500)).toBe(TUINA.full);
    for (let raw = 0; raw < 120; raw += 0.5) {
      expect(steady(raw + 0.5)).toBeGreaterThanOrEqual(steady(raw));
      const f = steady(raw);
      if (Math.abs(f - TUINA.target) <= TUINA.band) expect(f).toBe(40);
    }
  });
  it('the push has to stay on the mark for 1.2 s', () => {
    const m = new TuinaModel();
    expect(holdAt(m, 'palm', 40, 1.1)).toEqual(['mark']);
    m.push(20);
    run(m, 0.2);
    m.push(40);
    expect(run(m, 1.1)).toEqual(['mark']);
    expect(m.done.palm).toBe(false);
    expect(run(m, 0.2)).toEqual(['held']);
    expect(m.done.palm).toBe(true);
  });
  it('a push of 30 N or 50 N does not count', () => {
    for (const force of [30, 50]) {
      const m = new TuinaModel();
      expect(holdAt(m, 'palm', force)).toEqual([]);
      expect(m.done.palm).toBe(false);
    }
  });
  it('the pressure shown is worked from the reading', () => {
    const m = new TuinaModel();
    m.fit('thumb');
    m.push(17.2);
    expect(m.reading).toBe(17);
    expect(m.pressure).toBe(42_500);
    m.fit('fist');
    expect(m.pressure).toBe(0);
  });
});

describe('tuina: the rolling hand', () => {
  const ready = () => {
    const m = new TuinaModel();
    holdAt(m, 'palm', 40);
    expect(m.stage).toBe('thumb');
    holdAt(m, 'thumb', 40);
    expect(m.stage).toBe('roll');
    m.fit('fist');
    m.push(40);
    return m;
  };
  it('ten rolls there and back finish the station, and the pace is the student\'s own', () => {
    const m = ready();
    // a side every 0.3 s: a roll there and back every 0.6 s is 100 a minute
    for (let i = 0; i < 20; i++) {
      m.roll(i % 2 ? -1 : 1);
      run(m, 0.3, 0.1);
    }
    expect(m.rolls).toBe(TUINA.rolls);
    expect(m.pace).toBeCloseTo(100, 6);
    expect(m.solved).toBe(true);
  });
  it('the experts\' 120 to 160 rolls a minute are 0.5 s to 0.375 s for each roll', () => {
    expect(60 / TUINA.expert[0]).toBe(0.5);
    expect(60 / TUINA.expert[1]).toBe(0.375);
  });
  it('a side counts once, and only with the push in the band', () => {
    const m = ready();
    m.roll(1);
    m.roll(1);
    m.push(10);
    expect(m.roll(-1)).toBe('missed');
    m.push(40);
    expect(m.rolls).toBe(0);
    m.roll(1);
    expect(m.rolls).toBe(1);
  });
  it('a rest keeps the rolls and starts the timing again', () => {
    const m = ready();
    for (let i = 0; i < 6; i++) {
      m.roll(i % 2 ? -1 : 1);
      run(m, 0.3, 0.1);
    }
    run(m, 5, 0.1);
    m.roll(1);
    expect(m.rolls).toBe(3);
    expect(m.pace).toBe(null);
  });
  it('rolling is not finished before the palm and the thumb have been held', () => {
    const m = new TuinaModel();
    m.fit('fist');
    m.push(40);
    for (let i = 0; i < 20; i++) m.roll(i % 2 ? -1 : 1);
    expect(m.rolls).toBe(10);
    expect(m.solved).toBe(false);
    expect(m.stage).toBe('palm');
  });
});

describe('tuina: what is said', () => {
  it('the review and the pace are quoted as published', () => {
    const last = station.explain[3];
    expect(last).toContain('25 trials with 3096 people');
    expect(last).toContain('low or very low quality');
    expect(TUINA.expert).toEqual([120, 160]);
  });
  it('no em dash on screen', () => {
    expect(JSON.stringify(station)).not.toMatch(/—/);
  });
});
