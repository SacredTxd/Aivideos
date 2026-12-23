import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/chem/chem-ion-tests';
import {
  GOAL,
  ION_ORDER,
  IONS,
  type Ion,
  IonBench,
  KNOWN,
  LETTERS,
  LEVELS,
  OBSERVATIONS,
  REAGENT_ORDER,
  REAGENTS,
  SHADES,
  TUBES,
  candidates,
  excessWords,
  fewWords,
  ionIn,
  look,
  seen,
  titleOf,
  wording,
} from '../../../src/stations/sims/chem/chem-ion-tests.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

/** The syllabus's notes for qualitative analysis, written out by hand ("ppt." in full): [sodium hydroxide, ammonia]. */
const NOTES: Record<Ion, [string, string]> = {
  copper: ['light blue precipitate, insoluble in excess', 'light blue precipitate, soluble in excess giving a dark blue solution'],
  iron2: ['green precipitate, insoluble in excess', 'green precipitate, insoluble in excess'],
  iron3: ['red-brown precipitate, insoluble in excess', 'red-brown precipitate, insoluble in excess'],
  zinc: ['white precipitate, soluble in excess giving a colourless solution', 'white precipitate, soluble in excess giving a colourless solution'],
  aluminium: ['white precipitate, soluble in excess giving a colourless solution', 'white precipitate, insoluble in excess'],
  calcium: ['white precipitate, insoluble in excess', 'no precipitate (or a very slight white precipitate)'],
};

const DIGITS: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };

/** One term of an ionic equation, such as "2OH⁻(aq)" or "Cu(OH)₂(s)": its atoms, its charge and its state. */
function species(term: string): { atoms: Record<string, number>; charge: number; state: string } {
  const m = /^(\d*)(.+?)\((s|l|g|aq)\)$/.exec(term.trim())!;
  const n = Number(m[1] || 1);
  let body = m[2].replace(/[₀-₉]/g, (d) => DIGITS[d]);
  let charge = 0;
  const c = /([²³]?)([⁺⁻])$/.exec(body);
  if (c) {
    charge = (c[1] === '²' ? 2 : c[1] === '³' ? 3 : 1) * (c[2] === '⁺' ? 1 : -1) * n;
    body = body.slice(0, c.index);
  }
  body = body.replace(/\(([A-Za-z0-9]+)\)(\d*)/g, (_, inner: string, k: string) => inner.repeat(Number(k || 1)));
  const atoms: Record<string, number> = {};
  for (const [, element, count] of body.matchAll(/([A-Z][a-z]?)(\d*)/g)) atoms[element] = (atoms[element] ?? 0) + n * Number(count || 1);
  return { atoms, charge, state: m[3] };
}

/** One side of an equation: every atom and the total charge. */
function side(text: string): { atoms: Record<string, number>; charge: number; states: string[] } {
  const atoms: Record<string, number> = {};
  let charge = 0;
  const states: string[] = [];
  for (const term of text.split(' + ')) {
    const s = species(term);
    for (const [element, n] of Object.entries(s.atoms)) atoms[element] = (atoms[element] ?? 0) + n;
    charge += s.charge;
    states.push(s.state);
  }
  return { atoms, charge, states };
}

/** How bright a colour is, 0 to 1. */
const brightness = (hex: number): number => (0.2126 * ((hex >> 16) & 255) + 0.7152 * ((hex >> 8) & 255) + 0.0722 * (hex & 255)) / 255;

/** Take the picked tube's test with a reagent to excess. */
function toExcess(bench: IonBench, reagent: 'naoh' | 'ammonia'): void {
  bench.add(reagent);
  // the second squeeze goes into the same sample
  expect(bench.add(reagent)).toBe(false);
  expect(bench.samples[bench.picked]).toMatchObject({ reagent, stage: 2 });
}

describe('the table of observations', () => {
  it('matches the syllabus notes for every cation with both reagents', () => {
    for (const ion of ION_ORDER) {
      expect(wording(ion, 'naoh'), ion).toBe(NOTES[ion][0]);
      expect(wording(ion, 'ammonia'), ion).toBe(NOTES[ion][1]);
    }
    expect(Object.keys(OBSERVATIONS).sort()).toEqual([...ION_ORDER].sort());
  });
  it('words a few drops and the excess separately', () => {
    expect(fewWords('copper', 'naoh')).toBe('light blue precipitate');
    expect(excessWords('copper', 'naoh')).toBe('insoluble in excess');
    expect(excessWords('copper', 'ammonia')).toBe('soluble in excess giving a dark blue solution');
    expect(fewWords('calcium', 'ammonia')).toBe('no precipitate');
    expect(seen('zinc', 'naoh', 1)).toBe('white precipitate');
    expect(seen('zinc', 'naoh', 2)).toBe(NOTES.zinc[0]);
  });
  it('names the cations, their formulae and their solutions as the syllabus does', () => {
    expect(ION_ORDER.map((i) => IONS[i].name)).toEqual(['copper(II)', 'iron(II)', 'iron(III)', 'zinc', 'aluminium', 'calcium']);
    expect(ION_ORDER.map((i) => IONS[i].formula)).toEqual(['Cu²⁺', 'Fe²⁺', 'Fe³⁺', 'Zn²⁺', 'Al³⁺', 'Ca²⁺']);
    expect(ION_ORDER.map((i) => SHADES[IONS[i].solution].word)).toEqual(['blue', 'pale green', 'yellow', 'colourless', 'colourless', 'colourless']);
    expect(REAGENTS.naoh.name).toBe('aqueous sodium hydroxide');
    expect(REAGENTS.ammonia.name).toBe('aqueous ammonia');
    // ammonium and lead(II) are left out on purpose
    expect(ION_ORDER).toHaveLength(6);
  });
  it('writes a balanced ionic equation, with charges and state symbols, for every precipitate', () => {
    const expected: Record<Ion, string> = {
      copper: 'Cu²⁺(aq) + 2OH⁻(aq) → Cu(OH)₂(s)',
      iron2: 'Fe²⁺(aq) + 2OH⁻(aq) → Fe(OH)₂(s)',
      iron3: 'Fe³⁺(aq) + 3OH⁻(aq) → Fe(OH)₃(s)',
      zinc: 'Zn²⁺(aq) + 2OH⁻(aq) → Zn(OH)₂(s)',
      aluminium: 'Al³⁺(aq) + 3OH⁻(aq) → Al(OH)₃(s)',
      calcium: 'Ca²⁺(aq) + 2OH⁻(aq) → Ca(OH)₂(s)',
    };
    for (const ion of ION_ORDER) {
      expect(IONS[ion].equation).toBe(expected[ion]);
      const [left, right] = IONS[ion].equation.split(' → ').map(side);
      expect(left.atoms, ion).toEqual(right.atoms);
      expect(left.charge, ion).toBe(0);
      expect(right.charge, ion).toBe(0);
      expect(left.states).toEqual(['aq', 'aq']);
      expect(right.states).toEqual(['s']);
      // the number of hydroxide ions is the charge on the cation
      expect(left.atoms.O, ion).toBe(IONS[ion].formula.includes('³') ? 3 : 2);
    }
  });
});

describe('what a tube looks like', () => {
  it('starts as the solution, a little fuller with each addition', () => {
    for (const ion of ION_ORDER) expect(look(ion, null, 0)).toEqual({ liquid: IONS[ion].solution, solid: null, level: LEVELS[0] });
    expect(LEVELS[0]).toBeLessThan(LEVELS[1]);
    expect(LEVELS[1]).toBeLessThan(LEVELS[2]);
    expect(LEVELS[2]).toBeLessThan(1);
  });
  it('shows the precipitate after a few drops, and what the excess does to it', () => {
    expect(look('copper', 'naoh', 1)).toEqual({ liquid: 'blue', solid: 'lightBlue', level: LEVELS[1] });
    expect(look('copper', 'naoh', 2)).toEqual({ liquid: 'colourless', solid: 'lightBlue', level: LEVELS[2] });
    expect(look('copper', 'ammonia', 2)).toEqual({ liquid: 'darkBlue', solid: null, level: LEVELS[2] });
    expect(look('iron2', 'naoh', 2).solid).toBe('green');
    expect(look('iron3', 'ammonia', 2).solid).toBe('redBrown');
    expect(look('zinc', 'naoh', 1).solid).toBe('white');
    expect(look('zinc', 'naoh', 2)).toEqual({ liquid: 'colourless', solid: null, level: LEVELS[2] });
    expect(look('zinc', 'ammonia', 2).solid).toBeNull();
    expect(look('aluminium', 'naoh', 2).solid).toBeNull();
    expect(look('aluminium', 'ammonia', 2).solid).toBe('white');
    expect(look('calcium', 'naoh', 2).solid).toBe('white');
    expect(look('calcium', 'ammonia', 1).solid).toBeNull();
    expect(look('calcium', 'ammonia', 2).solid).toBeNull();
  });
  it('agrees with the table for every cation, reagent and stage', () => {
    for (const ion of ION_ORDER)
      for (const r of REAGENT_ORDER) {
        const o = OBSERVATIONS[ion][r];
        expect(look(ion, r, 1).solid).toBe(o.precipitate);
        expect(look(ion, r, 2).solid).toBe(o.precipitate && o.inExcess === 'insoluble' ? o.precipitate : null);
        if (o.inExcess === 'soluble') expect(look(ion, r, 2).liquid).toBe(o.gives);
      }
  });
  it('uses colours that match their words', () => {
    // light blue is lighter than the copper(II) solution, and the dark blue solution is clearly darker than it
    expect(brightness(SHADES.lightBlue.hex)).toBeGreaterThan(brightness(SHADES.blue.hex) + 0.15);
    expect(brightness(SHADES.darkBlue.hex)).toBeLessThan(brightness(SHADES.blue.hex) - 0.3);
    // a white precipitate stands out from a colourless solution
    expect(brightness(SHADES.white.hex)).toBeGreaterThan(brightness(SHADES.colourless.hex) + 0.08);
    const rgb = (hex: number) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
    const [r1, g1, b1] = rgb(SHADES.redBrown.hex);
    expect(r1).toBeGreaterThan(g1 * 2);
    expect(r1).toBeGreaterThan(b1 * 2);
    const [r2, g2, b2] = rgb(SHADES.green.hex);
    expect(g2).toBeGreaterThan(r2);
    expect(g2).toBeGreaterThan(b2);
    const [r3, g3, b3] = rgb(SHADES.darkBlue.hex);
    expect(b3).toBeGreaterThan(r3 * 3);
    expect(b3).toBeGreaterThan(g3 * 3);
    expect(new Set(Object.values(SHADES).map((s) => s.hex)).size).toBe(Object.keys(SHADES).length);
  });
});

describe('which cations fit the tests done', () => {
  it('narrows zinc down step by step: only aqueous ammonia in excess rules aluminium out', () => {
    expect(candidates('zinc', [0, 0])).toEqual([...ION_ORDER]);
    expect(candidates('zinc', [1, 0])).toEqual(['zinc', 'aluminium', 'calcium']);
    expect(candidates('zinc', [2, 0])).toEqual(['zinc', 'aluminium']);
    expect(candidates('zinc', [2, 1])).toEqual(['zinc', 'aluminium']);
    expect(candidates('zinc', [2, 2])).toEqual(['zinc']);
    expect(candidates('aluminium', [2, 1])).toEqual(['zinc', 'aluminium']);
    expect(candidates('aluminium', [2, 2])).toEqual(['aluminium']);
    for (const a of [0, 1, 2]) for (const b of [0, 1]) expect(candidates('zinc', [a, b])).toContain('aluminium');
  });
  it('tells the coloured precipitates apart at once', () => {
    expect(candidates('iron2', [1, 0])).toEqual(['iron2']);
    expect(candidates('iron3', [0, 1])).toEqual(['iron3']);
    expect(candidates('copper', [1, 0])).toEqual(['copper']);
    expect(candidates('calcium', [0, 1])).toEqual(['calcium']);
  });
  it('names every cation once both reagents have been taken to excess', () => {
    for (const ion of ION_ORDER) expect(candidates(ion, [2, 2])).toEqual([ion]);
  });
});

describe('the bench', () => {
  it('has six labelled tubes and a sample from each of three bottles with no label', () => {
    expect(KNOWN).toBe(6);
    expect(TUBES).toBe(9);
    expect(Array.from({ length: TUBES }, (_, i) => titleOf(i))).toEqual(['copper(II)', 'iron(II)', 'iron(III)', 'zinc', 'aluminium', 'calcium', 'X', 'Y', 'Z']);
    // what the bottles hold: X is zinc, Y is aluminium, Z is iron(II)
    expect([6, 7, 8].map(ionIn)).toEqual(['zinc', 'aluminium', 'iron2']);
    expect(LETTERS).toEqual(['X', 'Y', 'Z']);
  });
  it('adds a few drops first, then the reagent in excess, and repeats the test on a fresh sample', () => {
    const b = new IonBench();
    b.pick(3);
    expect(b.observation(3)).toBe('colourless solution; nothing added yet');
    expect(b.add('naoh')).toBe(false);
    expect(b.samples[3]).toMatchObject({ reagent: 'naoh', stage: 1 });
    expect(b.message).toBe('Zinc, a few drops of aqueous sodium hydroxide: white precipitate. Add more: does it dissolve in excess?');
    expect(b.notice).toBe(true);
    expect(b.observation(3)).toBe('white precipitate');
    expect(b.lookOf(3).solid).toBe('white');
    expect(b.add('naoh')).toBe(false);
    expect(b.samples[3].stage).toBe(2);
    expect(b.message).toBe('Zinc with aqueous sodium hydroxide: white precipitate, soluble in excess giving a colourless solution.');
    expect(b.notice).toBe(false);
    expect(b.observation(3)).toBe('white precipitate, soluble in excess giving a colourless solution');
    expect(b.lookOf(3).solid).toBeNull();
    // a third squeeze starts the test again on a fresh sample
    expect(b.add('naoh')).toBe(true);
    expect(b.samples[3]).toMatchObject({ reagent: 'naoh', stage: 1 });
    expect(b.message).toContain('A fresh sample, to repeat the test. Zinc, a few drops of aqueous sodium hydroxide: white precipitate.');
    expect(b.done[3]).toEqual([2, 0]);
  });
  it('takes a fresh sample before the other reagent, so the two never mix, and keeps the chart', () => {
    const b = new IonBench();
    b.pick(0);
    toExcess(b, 'naoh');
    expect(b.add('ammonia')).toBe(true);
    expect(b.samples[0]).toMatchObject({ reagent: 'ammonia', stage: 1 });
    expect(b.lookOf(0)).toEqual({ liquid: 'blue', solid: 'lightBlue', level: LEVELS[1] });
    expect(b.message).toContain('A fresh sample first');
    expect(b.message).toContain('Copper(II), a few drops of aqueous ammonia: light blue precipitate.');
    expect(b.add('ammonia')).toBe(false);
    expect(b.lookOf(0)).toEqual({ liquid: 'darkBlue', solid: null, level: LEVELS[2] });
    expect(b.done[0]).toEqual([2, 2]);
    b.fresh();
    expect(b.samples[0]).toMatchObject({ reagent: null, stage: 0 });
    expect(b.lookOf(0).liquid).toBe('blue');
    expect(b.done[0]).toEqual([2, 2]);
    expect(b.charted).toBe(1);
  });
  it('says so when there is no precipitate', () => {
    const b = new IonBench();
    b.pick(5);
    b.add('ammonia');
    expect(b.message).toBe('Calcium, a few drops of aqueous ammonia: no precipitate. Add more, to be sure.');
    b.add('ammonia');
    expect(b.message).toBe('Calcium with aqueous ammonia: no precipitate (or a very slight white precipitate).');
  });
  it('steps round the tubes and the name cards', () => {
    const b = new IonBench();
    for (let i = 0; i < TUBES; i++) b.next();
    expect(b.picked).toBe(0);
    b.pick(7);
    expect(b.unknown).toBe(1);
    b.pick(2);
    expect(b.unknown).toBe(1);
    for (let i = 0; i < ION_ORDER.length; i++) b.nextCard();
    expect(b.card).toBe(0);
  });
});

describe('naming a bottle with no label', () => {
  it('refuses a name before any test', () => {
    const b = new IonBench();
    expect(b.name(0, 'zinc')).toBe(false);
    expect(b.message).toContain('Test X before you label it');
    expect(b.named).toEqual([null, null, null]);
    expect(b.refused).toBe(1);
  });
  it('refuses a name the tests rule out, and says what was seen', () => {
    const b = new IonBench();
    b.pick(6);
    b.add('naoh');
    expect(b.name(0, 'iron3')).toBe(false);
    expect(b.message).toBe('X cannot be iron(III). With aqueous sodium hydroxide, X gave: white precipitate. Iron(III) gives: red-brown precipitate.');
  });
  it('refuses even the right name while another cation still fits, and says which', () => {
    const b = new IonBench();
    b.pick(6);
    b.add('naoh');
    expect(b.fits(0)).toEqual(['zinc', 'aluminium', 'calcium']);
    expect(b.name(0, 'zinc')).toBe(false);
    expect(b.message).toContain('they also fit aluminium and calcium');
    b.add('naoh');
    expect(b.name(0, 'zinc')).toBe(false);
    expect(b.message).toContain('they also fit aluminium.');
    expect(b.message).toContain('only aqueous ammonia, added in excess, tells them apart');
    b.add('ammonia');
    expect(b.name(0, 'zinc')).toBe(false);
    b.add('ammonia');
    expect(b.fits(0)).toEqual(['zinc']);
    expect(b.name(0, 'aluminium')).toBe(false);
    expect(b.message).toContain('X cannot be aluminium. With aqueous ammonia, X gave: white precipitate, soluble in excess giving a colourless solution. Aluminium gives: white precipitate, insoluble in excess.');
    expect(b.name(0, 'zinc')).toBe(true);
    expect(b.message).toBe('Yes: X contains zinc ions, Zn²⁺. Of the six cations, only zinc fits every test you did on X.');
    expect(b.named[0]).toBe('zinc');
    expect(b.name(0, 'zinc')).toBe(false);
    expect(b.message).toContain('already has its label');
  });
  it('accepts iron(II) for Z from its green precipitate', () => {
    const b = new IonBench();
    b.pick(8);
    b.add('naoh');
    expect(b.name(2, 'iron2')).toBe(true);
    expect(b.named[2]).toBe('iron2');
  });
});

describe('the goal', () => {
  it('is reached by the buttons: four cations charted with both reagents, then X, Y and Z named', () => {
    const b = new IonBench();
    expect(b.solved).toBe(false);
    for (let i = 0; i < GOAL.known; i++) {
      toExcess(b, 'naoh');
      toExcess(b, 'ammonia');
      expect(b.charted).toBe(i + 1);
      b.next();
    }
    expect(b.solved).toBe(false);
    expect(b.task).toBe('Chart: 4 of 4 known cations done. Bottles named: 0 of 3.');
    // on to X: ammonia in excess tells zinc from aluminium
    b.next();
    b.next();
    expect(titleOf(b.picked)).toBe('X');
    toExcess(b, 'ammonia');
    for (let k = 0; k < 3; k++) b.nextCard();
    expect(ION_ORDER[b.card]).toBe('zinc');
    expect(b.name(b.picked - KNOWN, ION_ORDER[b.card])).toBe(true);
    b.next();
    toExcess(b, 'ammonia');
    b.nextCard();
    expect(b.name(b.picked - KNOWN, ION_ORDER[b.card])).toBe(true);
    expect(b.named[1]).toBe('aluminium');
    b.next();
    b.add('naoh');
    for (let k = 0; k < 3; k++) b.nextCard();
    expect(ION_ORDER[b.card]).toBe('iron2');
    expect(b.solved).toBe(false);
    expect(b.name(b.picked - KNOWN, ION_ORDER[b.card])).toBe(true);
    expect(b.solved).toBe(true);
    expect(b.accepted).toBe(3);
    expect(b.task).toBe('The chart is filled and X, Y and Z are named from your own tests.');
  });
  it('is not reached by naming alone, or by the chart alone', () => {
    const b = new IonBench();
    for (const [tube, reagent, name] of [
      [6, 'ammonia', 'zinc'],
      [7, 'ammonia', 'aluminium'],
      [8, 'naoh', 'iron2'],
    ] as const) {
      b.pick(tube);
      toExcess(b, reagent);
      expect(b.name(tube - KNOWN, name)).toBe(true);
    }
    expect(b.namedCount).toBe(3);
    expect(b.solved).toBe(false);
    const c = new IonBench();
    for (let i = 0; i < KNOWN; i++) {
      c.pick(i);
      toExcess(c, 'naoh');
      toExcess(c, 'ammonia');
    }
    expect(c.charted).toBe(6);
    expect(c.solved).toBe(false);
  });
});

describe('the station', () => {
  it('passes the schema and sits at its anchor in the Chemistry works', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.id).toBe('chem-ion-tests');
    expect(station.hall).toBe('chem');
    expect(station.number).toBe(3);
    expect(station.sim).toBe('chem-ion-tests');
    expect(station.syllabus[0]).toMatchObject({ subject: 'Chemistry', code: 'K324', topic: 6 });
  });
  it('explains with the same equations and wording as the table', () => {
    const text = station.explain.join(' ');
    expect(text).toContain(IONS.copper.equation);
    expect(text).toContain(IONS.iron3.equation);
    expect(text).toContain(`zinc gives a ${NOTES.zinc[1]}`);
    expect(text).toContain(`aluminium gives a ${NOTES.aluminium[1]}`);
    expect(text).toContain(`copper(II) gives a ${NOTES.copper[1]}`);
    expect(text).toContain(`calcium gives ${NOTES.calcium[1]}`);
    expect(text).toContain('A precipitate is an insoluble solid');
    expect(`${text} ${station.tryIt}`).not.toMatch(/sulph|color|center|ppt\./i);
  });
  it('checks: aluminium from a pair of observations, and the ionic equation for iron(III) hydroxide', () => {
    const [pair, equation] = station.checks;
    if (pair.kind !== 'mcq' || equation.kind !== 'mcq') throw new Error('both checks are multiple choice');
    // the pair of observations in the question is aluminium's row of the table, and no other cation's
    expect(pair.prompt).toContain(NOTES.aluminium[0].replace('white precipitate, ', ''));
    expect(pair.prompt).toContain('insoluble in excess');
    expect(ION_ORDER.filter((ion) => wording(ion, 'naoh') === NOTES.aluminium[0] && wording(ion, 'ammonia') === NOTES.aluminium[1])).toEqual(['aluminium']);
    expect(pair.options[pair.answer]).toBe('aluminium ion, Al³⁺');
    expect(markCheck(pair, 2)).toBe(true);
    expect(markCheck(pair, 0)).toBe(false);
    expect(equation.options[equation.answer]).toBe(IONS.iron3.equation);
    expect(markCheck(equation, 1)).toBe(true);
    // of the four equations offered, only the answer is balanced in atoms and charge with a solid product
    const sound = equation.options.filter((text) => {
      const [left, right] = text.split(' → ').map(side);
      return JSON.stringify(left.atoms) === JSON.stringify(right.atoms) && left.charge === right.charge && right.states[0] === 's' && text.startsWith('Fe³⁺');
    });
    expect(sound).toEqual([IONS.iron3.equation]);
  });
});
