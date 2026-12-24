import { describe, expect, it } from 'vitest';
import { LAB, ANCHORS } from '../../src/world/chem/layout';
import { PEOPLE, PORTRAIT } from '../../src/world/chem/people';
import { APPARATUS, AVOGADRO, CUBE, FRIEZE, HAZARDS, INDICATOR, IONS, MOLAR_VOLUME, MOLECULES, MOLES, PARTICLE, particles, PH, STATES, TALL, turned } from '../../src/world/chem/posters';
import { CARD, HUNG } from '../../src/world/chem/walls';
import { badges, quests } from '../../src/game/halls/chem';

const words = (): string[] => PEOPLE.flatMap((p) => [p.name, p.years, p.line, p.saying.text, p.saying.from ?? '', ...p.story, p.matters, ...p.sources, p.alt]);

describe('the chemists on the walls', () => {
  it('are eight, each with years, words and sources', () => {
    expect(PEOPLE.map((p) => p.id).sort()).toEqual(['ball', 'curie', 'franklin', 'hodgkin', 'hou', 'lavoisier', 'mendeleev', 'zewail']);
    for (const p of PEOPLE) {
      expect(p.sources.length, p.id).toBeGreaterThan(1);
      expect(p.story.length, p.id).toBe(2);
      expect(p.matters.length, p.id).toBeGreaterThan(40);
    }
  });

  it('lived as long as the words say', () => {
    const years = Object.fromEntries(PEOPLE.map((p) => [p.id, p.years.match(/\d{4}/g)!.map(Number)]));
    expect(years.lavoisier).toEqual([1743, 1794, 1758, 1836]);
    expect(years.mendeleev).toEqual([1834, 1907]);
    expect(years.curie).toEqual([1867, 1934]);
    expect(years.hou).toEqual([1890, 1974]);
    expect(years.hodgkin).toEqual([1910, 1994]);
    expect(years.zewail).toEqual([1946, 2016]);
    // Alice Ball: born 24 July 1892, died 31 December 1916, at 24. Rosalind Franklin: 25 July 1920 to 16 April 1958, at 37
    const age = (born: Date, died: Date): number => Math.floor((died.getTime() - born.getTime()) / (365.25 * 86400e3));
    expect(age(new Date('1892-07-24'), new Date('1916-12-31'))).toBe(24);
    expect(age(new Date('1920-07-25'), new Date('1958-04-16'))).toBe(37);
    // the last of the three elements was found within 17 years of the table
    expect(1886 - 1869).toBe(17);
    // insulin: begun in the 1930s and solved in 1969
    expect(1969 - 1935).toBeGreaterThan(30);
  });

  it('are quoted only with a source', () => {
    for (const p of PEOPLE) if (/\bI (am|was)\b|cannot and should not/.test(p.saying.text)) expect(p.saying.from, p.id).toBeTruthy();
    expect(PEOPLE.filter((p) => p.saying.from).map((p) => p.id)).toEqual(['curie', 'hodgkin', 'franklin']);
  });

  it('a femtosecond is written out rightly', () => {
    const text = PEOPLE.find((p) => p.id === 'zewail')!.saying.text;
    const n = text.match(/0\.[\d\u00a0]+/)![0].replace(/\u00a0/g, '');
    expect(Number(n)).toBe(1e-15);
  });

  it('are written plainly', () => {
    for (const t of [...words(), ...HAZARDS.map((h) => h.means), ...STATES.flatMap((s) => [s.arranged, s.move])]) {
      expect(t).not.toMatch(/[;—–]/);
      expect(t).not.toMatch(/sulph|color|center\b/i);
    }
  });

  it('hang where no station stands, inside the walls and under the high windows', () => {
    expect(new Set(HUNG.map((p) => p.id)).size).toBe(8);
    for (const p of HUNG) {
      const [a, b] = [p.z - CARD.w / 2, p.z + CARD.w / 2];
      expect(a).toBeGreaterThan(LAB.minZ);
      expect(b).toBeLessThan(LAB.maxZ);
      for (const [id, s] of Object.entries(ANCHORS)) {
        // stations on the same long wall
        if (Math.abs(s.x - (p.x < 0 ? LAB.minX : LAB.maxX)) > 1.5) continue;
        const half = id === 'chem-titration' ? 2 : 1.5;
        expect(b < s.z - half + 0.01 || a > s.z + half - 0.01, `${p.id} and ${id}`).toBe(true);
      }
      for (const q of HUNG) if (q !== p && q.x === p.x) expect(Math.abs(q.z - p.z)).toBeGreaterThan(CARD.w + 0.1);
    }
    expect(CARD.y + CARD.h / 2).toBeLessThan(3.05);
    expect(PORTRAIT).toBeCloseTo(0.909, 3);
  });
});

describe('the posters', () => {
  it('pH: the values that can be worked out', () => {
    const of = (what: string): number => PH.find((p) => p.what === what)!.pH;
    // 0.1 mol/dm³ of a strong acid or alkali, with Kw = 1e-14
    expect(Math.round(-Math.log10(0.1))).toBe(of('dilute hydrochloric acid'));
    expect(Math.round(14 + Math.log10(0.1))).toBe(of('dilute sodium hydroxide'));
    // 0.1 mol/dm³ ammonia, Kb = 1.8e-5
    const kb = 1.8e-5;
    const oh = (-kb + Math.sqrt(kb * kb + 4 * kb * 0.1)) / 2;
    expect(Math.round(14 + Math.log10(oh))).toBe(of('dilute aqueous ammonia'));
    // limewater: 1.5 g/dm³ of Ca(OH)₂ (74 g/mol), two OH⁻ each: 12.6 before ion pairing, 12.4 measured
    const lime = 14 + Math.log10((2 * 1.5) / 74);
    expect(lime).toBeGreaterThan(12.4);
    expect(lime).toBeLessThan(12.7);
    expect(of('limewater')).toBe(12);
    // inside the ranges that are usually measured
    for (const [what, lo, hi] of [['lemon juice', 2, 2.6], ['vinegar', 2.4, 3.4], ['black coffee', 4.8, 5.2], ['sea water', 7.9, 8.3], ['pure water', 7, 7]] as const) {
      expect(of(what)).toBeGreaterThanOrEqual(Math.round(lo));
      expect(of(what)).toBeLessThanOrEqual(Math.round(hi));
    }
    expect(INDICATOR.length).toBe(15);
  });

  it('the mole: masses, volume and the size of the cube', () => {
    const Ar = { H: 1, C: 12, O: 16, Na: 23, Cl: 35.5 };
    const mass = { C: Ar.C, 'H₂O': 2 * Ar.H + Ar.O, 'O₂': 2 * Ar.O, NaCl: Ar.Na + Ar.Cl } as Record<string, number>;
    for (const m of MOLES) expect(m.mass, m.what).toBe(`${mass[m.formula]} g`);
    expect(AVOGADRO).toBe(6.02e23);
    expect(MOLAR_VOLUME).toBe(24);
    // 24 dm³ is 24 000 cm³
    expect(Math.round(Math.cbrt(MOLAR_VOLUME * 1000))).toBe(CUBE);
    // the ideal gas at 20 °C and 1 atm takes up about 24 dm³
    expect(((8.314 * 293) / 101325) * 1000).toBeCloseTo(24, 0);
  });

  it('molecules: every angle between two bonds is the one that is written', () => {
    for (const m of MOLECULES)
      for (let i = 0; i < m.dirs.length; i++)
        for (let j = i + 1; j < m.dirs.length; j++) {
          const [a, b] = [m.dirs[i], m.dirs[j]];
          expect(Math.hypot(...a)).toBeCloseTo(1, 6);
          const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
          expect((Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI, m.name).toBeCloseTo(m.angle, 1);
          // turning it for the picture does not bend it
          const [c, d] = [turned(a, 0.4, 0.3), turned(b, 0.4, 0.3)];
          expect(c[0] * d[0] + c[1] * d[1] + c[2] * d[2]).toBeCloseTo(dot, 6);
        }
    // shared pairs: O shares 2, N 3, C 4
    expect(MOLECULES.map((m) => m.dirs.length * m.order)).toEqual([2, 3, 4, 4]);
  });

  it('particles: a solid in a pattern, a liquid as close but without one, a gas far apart', () => {
    const near = (pts: [number, number][]): number[] => pts.map((p, i) => Math.min(...pts.filter((_, j) => j !== i).map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));
    const d = 2 * PARTICLE;
    for (const s of ['solid', 'liquid', 'gas'] as const) {
      const pts = particles(s);
      // none overlap, and all are in the jar
      expect(Math.min(...near(pts))).toBeGreaterThan(d * 0.999);
      for (const [x, y] of pts) {
        expect(x).toBeGreaterThanOrEqual(PARTICLE - 1e-9);
        expect(x).toBeLessThanOrEqual(10 - PARTICLE + 1e-9);
        expect(y).toBeGreaterThanOrEqual(PARTICLE - 1e-9);
        expect(y).toBeLessThanOrEqual(10 - PARTICLE + 1e-9);
      }
    }
    for (const n of near(particles('solid'))) expect(n).toBeCloseTo(d, 6);
    expect(Math.max(...near(particles('liquid')))).toBeLessThan(d * 1.1);
    expect(Math.min(...near(particles('gas')))).toBeGreaterThan(d * 2);
  });

  it('nine hazard symbols, six ions, and every piece of apparatus once', () => {
    expect(new Set(HAZARDS.map((h) => h.id)).size).toBe(9);
    expect(new Set(IONS.map((i) => i.ion)).size).toBe(6);
    expect(FRIEZE.flat().sort()).toEqual([...APPARATUS].sort());
    expect(APPARATUS.length).toBe(11);
    // the two sorts of drawing do not share a panel
    for (const p of FRIEZE) expect(new Set(p.map((x) => TALL.includes(x))).size).toBe(1);
  });
});

describe('the second separation quest and the badge', () => {
  it('ask for the three stations after the first four, and for all seven', () => {
    const [one, two] = ['chem-apart', 'chem-apart-2'].map((id) => quests.find((q) => q.id === id)!);
    const stations = (q: typeof one): string[] => q.steps.filter((s) => s.kind === 'station').flatMap((s) => s.targets);
    expect(two.requires).toBe('chem-apart');
    expect(stations(two)).toEqual(['chem-paper-chromatography', 'chem-tlc', 'chem-sublimation']);
    const badge = badges.find((b) => b.id === 'separator')!;
    expect([...badge.stations!].sort()).toEqual([...stations(one), ...stations(two)].sort());
    for (const id of badge.stations!) expect(ANCHORS[id], id).toBeDefined();
  });

  it('the directions match where the benches stand', () => {
    const at = (id: string) => ANCHORS[id];
    const middle = 3;
    // the student walks in from the south (large z), so east is on the right and a smaller z is further in
    expect(at('chem-paper-chromatography').x).toBeGreaterThan(middle);
    expect(at('chem-tlc').x).toBe(at('chem-paper-chromatography').x);
    expect(at('chem-tlc').z).toBeLessThan(at('chem-paper-chromatography').z);
    expect(at('chem-sublimation').x).toBeLessThan(middle);
    const [first, second] = LAB.islands;
    for (const id of ['chem-paper-chromatography', 'chem-tlc']) expect(at(id).z > first[0] && at(id).z < first[1], id).toBe(true);
    expect(at('chem-sublimation').z > second[0] && at('chem-sublimation').z < (second[0] + second[1]) / 2).toBe(true);
  });
});
