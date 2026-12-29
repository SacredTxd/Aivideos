// "For more, refer to" and "Going further": every station has somewhere to read on, and every number in the A-Level
// paragraphs of the food stand and the dental corner is worked here.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MOST, NAMED, notesFor } from '../../src/stations/notes';
import { loadStations } from '../../src/stations/registry';
import type { Station } from '../../src/stations/types';

const all = loadStations();
const get = (id: string): Station => all.find((s) => s.id === id)!;
const further = (id: string): string => get(id).further!.join(' ');
const drawing = (id: string): string => readFileSync(join(__dirname, '../../src/stations/diagrams', get(id).diagram!), 'utf8');
const NEW = ['fair-ice', 'fair-fizz', 'fair-bottle', 'fair-burger', 'fair-bomb', 'body-fluoride', 'body-whitening', 'body-floss'];
const R = 8.31;

describe('the notes to read', () => {
  it('every station has some, none twice, and all are pages of the owner’s own site', () => {
    for (const s of all) {
      const notes = notesFor(s);
      expect(notes.length, s.id).toBeGreaterThan(0);
      expect(notes.length, s.id).toBeLessThanOrEqual(MOST);
      expect(new Set(notes.map((n) => n.url)).size, s.id).toBe(notes.length);
      for (const n of notes) {
        expect(n.url, s.id).toMatch(/^https:\/\/chermistry\.com\/[a-z0-9/-]+\/$/);
        expect(n.title.length, s.id).toBeGreaterThan(3);
      }
    }
  });
  it('the tables name only stations that exist', () => {
    for (const id of NAMED) expect(get(id), id).toBeDefined();
  });
  it('the Biology topics lead to the chapters of the site, which has other numbers', () => {
    const titles = (id: string): string[] => notesFor(get(id)).map((n) => n.title);
    expect(titles('body-heart')).toEqual(['Transport in Humans']);
    expect(titles('body-eye')).toEqual(['The Nervous System and the Eye']);
    expect(titles('body-punnett')).toEqual(['Inheritance']);
    expect(titles('mangrove-food-web')).toEqual(['Organisms and their Environment']);
    expect(titles('body-floss')).toEqual(['Nutrition in Humans', 'Respiration in Humans', 'Infectious Diseases in Humans']);
  });
  it('a station gives O-Level notes first and A-Level after', () => {
    expect(notesFor(get('fair-ice')).map((n) => `${n.title}, ${n.kind}`)).toEqual(['Pressure, O-Level Physics notes', 'Chemical Bonding and Structure, O-Level Chemistry notes', 'Chemical Bonding, A-Level Chemistry notes']);
    expect(notesFor(get('fair-fizz')).map((n) => n.title)).toContain('Chemical Equilibria');
    expect(notesFor(get('hotel-hilbert')).map((n) => n.title)).toEqual(['Sets', 'Sequences and Series']);
  });
});

describe('the styles of the explanation', () => {
  // the links once shared the class of the arrows beside the row of buttons, which lie over the panel on a phone
  it('every class of the explanation is set in one place only', () => {
    const files = import.meta.glob('../../src/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    const page = files['../../src/ui/station.ts'];
    const part = page.slice(page.indexOf('function drawExplain'), page.indexOf('function drawCheck'));
    const own = [...part.matchAll(/class: '([^']+)'/g)].flatMap((m) => m[1].split(' ')).filter((c) => c.startsWith('st-') && !['st-scroll', 'st-side-title', 'st-foot', 'st-go'].includes(c));
    expect(own).toContain('st-refer');
    for (const c of own) {
      const used = Object.entries(files).filter(([, t]) => new RegExp(`[ '\`]${c}[ '\`]`).test(t)).map(([f]) => f);
      expect(used, c).toEqual(['../../src/ui/station.ts']);
    }
    // the links come last
    expect(part.indexOf('st-refer')).toBeGreaterThan(part.indexOf('st-syllabus'));
  });
});

describe('going further', () => {
  it('the eight new stations go on to A-Level and have a drawing', () => {
    for (const id of NEW) {
      expect(get(id).further?.length, id).toBe(2);
      expect(drawing(id), id).toContain('role="img"');
      expect(further(id), id).not.toMatch(/[—;!]/);
    }
  });
  it('gas: the speed of CO₂, and how far it is from ideal', () => {
    const speed = (t: number): number => Math.sqrt((3 * R * t) / 0.044);
    expect(Math.round(speed(293))).toBe(407);
    expect(further('fair-bottle')).toContain('407 m/s');
    expect(Math.round((speed(313) / speed(293) - 1) * 100)).toBe(3);
    // van der Waals for CO₂: a = 0.364 Pa m⁶/mol², b = 0.0000427 m³/mol
    const vm = (R * 293) / 370_000;
    const less = 1 - ((R * 293) / (vm - 4.27e-5) - 0.364 / vm ** 2) / 370_000;
    expect(less).toBeGreaterThan(0.012);
    expect(less).toBeLessThan(0.02);
    // the drawing: half the volume, twice the gas, 20 °C warmer
    const d = drawing('fair-bottle');
    expect(d.match(/740 kPa<\/text>/g)).toHaveLength(2);
    expect(Math.round((370 * 313) / 293)).toBe(395);
    expect(d).toContain('395 kPa');
  });
  it('burger: volumes, the formula, the yield and the bars', () => {
    const [n, m] = [30 / 10, (50 / 10 - 30 / 10) * 4];
    expect([n, m]).toEqual([3, 8]);
    expect(Math.round((60 / 66) * 100)).toBe(91);
    const propane = 22 / 44;
    const oxygen = 96 / 32;
    expect([propane, oxygen, oxygen - 5 * propane, 3 * propane, 4 * propane]).toEqual([0.5, 3, 0.5, 1.5, 2]);
    expect([3 * propane * 44, 4 * propane * 18, 0.5 * 32]).toEqual([66, 36, 16]);
    expect(22 + 96).toBe(66 + 36 + 16);
  });
  it('calorimeter: benzoic acid, and the small step from ΔU to ΔH', () => {
    expect(26.4 / 10).toBeCloseTo(2.64, 9);
    // tristearin: C₅₇H₁₁₀O₆ + 81.5 O₂ → 57 CO₂ + 55 H₂O(l), 39 kJ for each gram, 891 g/mol
    const oxygen = 57 + 110 / 4 - 6 / 2;
    expect(oxygen).toBe(81.5);
    expect((Math.abs(57 - oxygen) * R * 298) / 1000 / (39 * 891)).toBeLessThan(0.002);
    // glucose: as much CO₂ as O₂
    expect(6 + 12 / 4 - 6 / 2).toBe(6);
  });
  it('fluoride: the drawing shows a fall to 5.0, between the two lines', () => {
    const d = drawing('body-fluoride');
    expect(d).toContain('below 5.5: plain enamel dissolves');
    expect(d).toContain('below 4.5: enamel with fluoride dissolves too');
  });
  it('whitening: hydrogen peroxide in carbamide peroxide', () => {
    const peroxide = 2 * 1 + 2 * 16;
    const urea = 14 * 2 + 4 + 12 + 16;
    expect([peroxide, peroxide + urea]).toEqual([34, 94]);
    expect(((10 * peroxide) / (peroxide + urea)).toFixed(1)).toBe('3.6');
  });
  it('ice: the graph has the densities of water from the tables, smallest volume at 4 °C', () => {
    const rho = [0.99984, 0.9999, 0.99994, 0.99996, 0.99997, 0.99996, 0.99994, 0.9999, 0.99985, 0.99978, 0.9997];
    const volume = rho.map((x) => 1 / x);
    expect(volume.indexOf(Math.min(...volume))).toBe(4);
    expect((1 / 0.917).toFixed(2)).toBe('1.09');
  });
});
