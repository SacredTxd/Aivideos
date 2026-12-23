import { describe, expect, it } from 'vitest';
import { VOLUME_CHECK, station } from '../../../src/stations/data/chem/chem-gas-tests';
import {
  DEMONSTRATION,
  GAS_ORDER,
  GASES,
  type Gas,
  GasBench,
  JARS,
  LIMEWATER_EQUATION,
  RESULTS,
  SOURCES,
  TOOL_ORDER,
  TOOLS,
  TUBES,
  type Tool,
  candidates,
  gasIn,
  sentence,
  titleOf,
} from '../../../src/stations/sims/chem/chem-gas-tests.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

/** The syllabus's tests for gases and what else each test really shows, written out by hand: [lighted splint, glowing splint, limewater, damp red litmus paper]. */
const NOTES: Record<Gas, [string, string, string, string]> = {
  hydrogen: ['burns with a "pop"', 'does not relight', 'no precipitate', 'stays red'],
  carbonDioxide: ['flame goes out', 'does not relight', 'white precipitate', 'stays red'],
  oxygen: ['burns more brightly', 'relights', 'no precipitate', 'stays red'],
  ammonia: ['flame goes out', 'does not relight', 'no precipitate', 'turns blue'],
};
/** The one test that identifies each gas. */
const TEST: Record<Gas, Tool> = { hydrogen: 'lighted', carbonDioxide: 'limewater', oxygen: 'glowing', ammonia: 'litmus' };

const DIGITS: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };

/** The atoms in one term of an equation, such as "2HCl(aq)" or "Ca(OH)₂(aq)", and its state symbol. */
function term(text: string): { atoms: Record<string, number>; state: string } {
  const state = /\((aq|s|l|g)\)$/.exec(text);
  if (!state) throw new Error(`no state symbol in ${text}`);
  let body = text.slice(0, state.index).replace(/[₀-₉]/g, (d) => DIGITS[d]);
  const lead = /^\d+/.exec(body);
  const times = lead ? Number(lead[0]) : 1;
  if (lead) body = body.slice(lead[0].length);
  const atoms: Record<string, number> = {};
  const add = (formula: string, by: number) => {
    for (const m of formula.matchAll(/([A-Z][a-z]?)(\d*)/g)) atoms[m[1]] = (atoms[m[1]] ?? 0) + (m[2] ? Number(m[2]) : 1) * by;
  };
  // a group in brackets, such as (OH)₂, then the rest
  body = body.replace(/\(([A-Za-z0-9]+)\)(\d*)/g, (_, inner: string, n: string) => {
    add(inner, times * (n ? Number(n) : 1));
    return '';
  });
  add(body, times);
  return { atoms, state: state[1] };
}

function side(text: string): { atoms: Record<string, number>; states: string[] } {
  const atoms: Record<string, number> = {};
  const states: string[] = [];
  for (const part of text.split(' + ')) {
    const t = term(part.trim());
    states.push(t.state);
    for (const [el, n] of Object.entries(t.atoms)) atoms[el] = (atoms[el] ?? 0) + n;
  }
  return { atoms, states };
}

function balanced(equation: string): boolean {
  const [left, right] = equation.split(' → ');
  return JSON.stringify(Object.entries(side(left).atoms).sort()) === JSON.stringify(Object.entries(side(right).atoms).sort());
}

/** Press the buttons' path for one tube: make the gas, then the given tests. */
function tube(bench: GasBench, source: number, ...tools: Tool[]) {
  bench.pick(source);
  bench.make(source);
  for (const tool of tools) bench.test(source, tool);
}
/** Lift a jar's stopper and do one test on it. */
function jarTest(bench: GasBench, jar: number, tool: Tool) {
  bench.pick(TUBES + jar);
  bench.lift(jar);
  return bench.test(TUBES + jar, tool);
}

describe('tests for gases: the table of results', () => {
  it('matches the notes, word for word, for every gas with every test', () => {
    for (const gas of GAS_ORDER) expect(TOOL_ORDER.map((tool) => RESULTS[gas][tool].seen)).toEqual(NOTES[gas]);
    expect(GAS_ORDER).toEqual(['hydrogen', 'carbonDioxide', 'oxygen', 'ammonia']);
    expect(TOOL_ORDER).toEqual(['lighted', 'glowing', 'limewater', 'litmus']);
  });

  it('gives each gas exactly one test that identifies it, and each test exactly one gas', () => {
    for (const gas of GAS_ORDER) {
      expect(TOOL_ORDER.filter((tool) => RESULTS[gas][tool].positive)).toEqual([TEST[gas]]);
      expect(GASES[gas].test).toBe(TEST[gas]);
    }
    for (const tool of TOOL_ORDER) expect(GAS_ORDER.filter((gas) => RESULTS[gas][tool].positive)).toHaveLength(1);
    // the identifying result is seen with no other gas
    for (const gas of GAS_ORDER) for (const other of GAS_ORDER) if (other !== gas) expect(RESULTS[other][TEST[gas]].seen).not.toBe(RESULTS[gas][TEST[gas]].seen);
  });

  it('shows what really happens with a test that does not identify the gas', () => {
    expect(RESULTS.carbonDioxide.lighted.seen).toBe('flame goes out');
    expect(RESULTS.oxygen.lighted.seen).toBe('burns more brightly');
    for (const gas of ['hydrogen', 'carbonDioxide', 'ammonia'] as const) expect(RESULTS[gas].glowing.seen).toBe('does not relight');
    for (const gas of ['hydrogen', 'oxygen', 'ammonia'] as const) expect(RESULTS[gas].limewater.seen).toBe('no precipitate');
    for (const gas of ['hydrogen', 'oxygen', 'carbonDioxide'] as const) expect(RESULTS[gas].litmus.seen).toBe('stays red');
  });

  it('pairs every result with the picture the bench shows for it', () => {
    const picture: Record<string, string> = {
      'burns with a "pop"': 'pop',
      'flame goes out': 'out',
      'burns more brightly': 'brighter',
      relights: 'relight',
      'does not relight': 'glow',
      'white precipitate': 'milky',
      'no precipitate': 'clear',
      'turns blue': 'blue',
      'stays red': 'red',
    };
    for (const gas of GAS_ORDER) for (const tool of TOOL_ORDER) expect(RESULTS[gas][tool].effect).toBe(picture[RESULTS[gas][tool].seen]);
  });

  it('says each result as a whole sentence', () => {
    expect(sentence('hydrogen', 'lighted')).toBe('The gas burns with a "pop" at the lighted splint.');
    expect(sentence('carbonDioxide', 'lighted')).toBe('The flame of the lighted splint goes out.');
    expect(sentence('oxygen', 'lighted')).toBe('The lighted splint burns more brightly.');
    expect(sentence('oxygen', 'glowing')).toBe('The glowing splint relights.');
    expect(sentence('hydrogen', 'glowing')).toBe('The glowing splint does not relight.');
    expect(sentence('carbonDioxide', 'limewater')).toBe('A white precipitate forms in the limewater.');
    expect(sentence('oxygen', 'limewater')).toBe('No precipitate: the limewater stays colourless.');
    expect(sentence('ammonia', 'litmus')).toBe('The damp red litmus paper turns blue.');
    expect(sentence('carbonDioxide', 'litmus')).toBe('The damp red litmus paper stays red.');
  });
});

describe('tests for gases: names and equations', () => {
  it('names the gases, the tests and the chemicals in the syllabus style', () => {
    expect(GAS_ORDER.map((g) => `${GASES[g].name} ${GASES[g].formula}`)).toEqual(['hydrogen H₂', 'carbon dioxide CO₂', 'oxygen O₂', 'ammonia NH₃']);
    expect(TOOL_ORDER.map((t) => TOOLS[t].name)).toEqual(['a lighted splint', 'a glowing splint', 'limewater', 'damp red litmus paper']);
    expect(GASES.oxygen.start).toContain('manganese(IV) oxide');
    expect(GASES.oxygen.seen).toContain('catalyst');
    expect(GASES.ammonia.tube).toBe('ammonium chloride and aqueous sodium hydroxide');
    expect(GASES.hydrogen.tube).toBe('dilute hydrochloric acid');
    expect(GASES.carbonDioxide.seen).toContain('calcium carbonate');
  });

  it('writes each preparation as a balanced equation with state symbols', () => {
    expect(GASES.hydrogen.equation).toBe('Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g)');
    expect(GASES.carbonDioxide.equation).toBe('CaCO₃(s) + 2HCl(aq) → CaCl₂(aq) + H₂O(l) + CO₂(g)');
    expect(GASES.oxygen.equation).toBe('2H₂O₂(aq) → 2H₂O(l) + O₂(g)');
    expect(GASES.ammonia.equation).toBe('NH₄Cl(s) + NaOH(aq) → NaCl(aq) + H₂O(l) + NH₃(g)');
    expect(LIMEWATER_EQUATION).toBe('Ca(OH)₂(aq) + CO₂(g) → CaCO₃(s) + H₂O(l)');
    for (const gas of GAS_ORDER) {
      expect(balanced(GASES[gas].equation), gas).toBe(true);
      // the gas made is the last product, as a gas
      const product = GASES[gas].equation.split(' + ').pop();
      expect(product).toBe(`${GASES[gas].formula}(g)`);
    }
    expect(balanced(LIMEWATER_EQUATION)).toBe(true);
    // the parser does tell an unbalanced equation from a balanced one
    expect(balanced('H₂O₂(aq) → H₂O(l) + O₂(g)')).toBe(false);
    expect(balanced('Zn(s) + HCl(aq) → ZnCl₂(aq) + H₂(g)')).toBe(false);
    expect(side('Ca(OH)₂(aq) + CO₂(g)').atoms).toEqual({ Ca: 1, O: 4, H: 2, C: 1 });
  });

  it('shows chlorine and sulfur dioxide only as sealed, toxic gases with their tests', () => {
    expect(DEMONSTRATION.map((d) => `${d.name} ${d.formula}`)).toEqual(['Chlorine Cl₂', 'Sulfur dioxide SO₂']);
    expect(DEMONSTRATION[0].look).toBe('a greenish-yellow gas');
    expect(DEMONSTRATION[0].test).toBe('turns damp blue litmus paper red, then bleaches it');
    expect(DEMONSTRATION[1].test).toBe('turns acidified aqueous potassium manganate(VII) from purple to colourless');
    // neither can be made, tested or named on the bench
    expect(GAS_ORDER).not.toContain('chlorine');
    expect(GAS_ORDER).toHaveLength(4);
    expect(JSON.stringify(DEMONSTRATION)).not.toMatch(/sulph/i);
  });
});

describe('tests for gases: which gases fit the tests done', () => {
  const only = (tool: Tool) => TOOL_ORDER.map((t) => t === tool);
  it('narrows the gases down by the results seen', () => {
    expect(candidates('oxygen', [false, false, false, false])).toEqual(GAS_ORDER);
    expect(candidates('oxygen', only('glowing'))).toEqual(['oxygen']);
    expect(candidates('oxygen', only('lighted'))).toEqual(['oxygen']);
    expect(candidates('oxygen', only('limewater'))).toEqual(['hydrogen', 'oxygen', 'ammonia']);
    expect(candidates('oxygen', only('litmus'))).toEqual(['hydrogen', 'carbonDioxide', 'oxygen']);
    expect(candidates('carbonDioxide', only('limewater'))).toEqual(['carbonDioxide']);
    // a flame that goes out fits carbon dioxide and ammonia
    expect(candidates('carbonDioxide', only('lighted'))).toEqual(['carbonDioxide', 'ammonia']);
    expect(candidates('carbonDioxide', only('glowing'))).toEqual(['hydrogen', 'carbonDioxide', 'ammonia']);
    // two tests that each leave a doubt can settle it together
    expect(candidates('carbonDioxide', [true, false, false, true])).toEqual(['carbonDioxide']);
    // the true gas always fits
    for (const gas of GAS_ORDER) for (let mask = 0; mask < 16; mask++) expect(candidates(gas, [0, 1, 2, 3].map((k) => (mask >> k) % 2 === 1))).toContain(gas);
  });
});

describe('tests for gases: the bench', () => {
  it('starts with nothing made, stoppers on and no tests done', () => {
    const b = new GasBench();
    expect(b.made).toEqual([false, false, false, false]);
    expect(b.open).toEqual([false, false]);
    expect(b.named).toEqual([null, null]);
    expect(b.identifiedCount).toBe(0);
    expect(b.solved).toBe(false);
    expect(SOURCES).toBe(6);
    expect(TUBES).toBe(4);
    expect(JARS).toEqual(['P', 'Q']);
    expect([0, 1, 2, 3, 4, 5].map(titleOf)).toEqual(['hydrogen', 'carbon dioxide', 'oxygen', 'ammonia', 'jar P', 'jar Q']);
    expect(b.task).toBe('Gases made and identified: 0 of 4. Jars named: 0 of 2.');
    expect(b.describe(0)).toBe('Hydrogen tube: no zinc granules yet');
    expect(b.describe(3)).toBe('Ammonia tube: not warmed yet');
    expect(b.describe(4)).toBe('Jar P: stopper on');
    expect(b.observation(0)).toBe('no gas yet');
    expect(b.observation(5)).toBe('a colourless gas; not tested yet');
  });

  it('will not test a tube that is not giving off gas, and says what to do first', () => {
    const b = new GasBench();
    expect(b.test(0, 'lighted')).toBeNull();
    expect(b.message).toBe('No gas is coming from this tube yet. First add zinc granules to the dilute hydrochloric acid.');
    expect(b.test(2, 'glowing')).toBeNull();
    expect(b.message).toBe('No gas is coming from this tube yet. First add a spatula of manganese(IV) oxide to the hydrogen peroxide solution.');
    expect(b.test(3, 'litmus')).toBeNull();
    expect(b.message).toBe('No gas is coming from this tube yet. First stand the tube in the beaker of hot water to warm the ammonium chloride and aqueous sodium hydroxide.');
    expect(b.test(4, 'glowing')).toBeNull();
    expect(b.message).toBe('Lift the stopper of jar P first.');
    expect(b.tests.flat().includes(true)).toBe(false);
  });

  it('makes each gas once and says what is seen, with the equation', () => {
    const b = new GasBench();
    expect(b.make(0)).toBe(true);
    expect(b.message).toBe('The zinc granules fizz in the dilute hydrochloric acid: bubbles of a colourless gas. Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g)');
    expect(b.make(0)).toBe(false);
    expect(b.describe(0)).toBe('Hydrogen tube: zinc in dilute hydrochloric acid');
    expect(b.observation(0)).toBe('bubbles of a colourless gas; not tested yet');
    expect(b.make(2)).toBe(true);
    expect(b.message).toContain('catalyst: it is not used up. 2H₂O₂(aq) → 2H₂O(l) + O₂(g)');
    expect(b.make(7)).toBe(false);
  });

  it('shows the true result of any test, and counts a gas as identified only by its own test', () => {
    const b = new GasBench();
    tube(b, 0, 'glowing');
    expect(b.message).toBe('Hydrogen: The glowing splint does not relight. True, but it does not identify hydrogen: try another test.');
    expect(b.identified(0)).toBe(false);
    expect(b.observation(0)).toBe('glowing splint: does not relight');
    expect(b.test(0, 'lighted')).toEqual({ seen: 'burns with a "pop"', positive: true, effect: 'pop' });
    expect(b.message).toBe('Hydrogen: The gas burns with a "pop" at the lighted splint. This is the test for hydrogen.');
    expect(b.identified(0)).toBe(true);
    expect(b.identifiedCount).toBe(1);
    tube(b, 1, 'lighted');
    expect(b.message).toBe('Carbon dioxide: The flame of the lighted splint goes out. True, but it does not identify carbon dioxide: try another test.');
    expect(b.identified(1)).toBe(false);
  });

  it('puts a jar\'s stopper back after each test, and never prints what the jar holds', () => {
    const b = new GasBench();
    expect(b.lift(0)).toBe(true);
    expect(b.lift(0)).toBe(false);
    expect(b.describe(4)).toBe('Jar P: stopper lifted');
    expect(b.test(4, 'limewater')?.seen).toBe('no precipitate');
    expect(b.open[0]).toBe(false);
    expect(b.message).toBe('Jar P: No precipitate: the limewater stays colourless.');
    expect(b.observation(4)).toBe('limewater: no precipitate');
    expect(b.message).not.toMatch(/oxygen/i);
    expect(b.task).not.toMatch(/oxygen|carbon dioxide/i);
  });

  it('refuses a name with no tests, a name the tests rule out, and a name the tests do not yet single out', () => {
    const b = new GasBench();
    expect(b.name(0, 'oxygen')).toBe(false);
    expect(b.message).toBe('Test jar P before you name it: a name needs evidence. Lift its stopper and bring a test to its mouth.');
    jarTest(b, 0, 'limewater');
    expect(b.fits(0)).toEqual(['hydrogen', 'oxygen', 'ammonia']);
    expect(b.name(0, 'carbonDioxide')).toBe(false);
    expect(b.message).toBe('P cannot be carbon dioxide. With limewater, P: no precipitate. Carbon dioxide: white precipitate.');
    expect(b.name(0, 'oxygen')).toBe(false);
    expect(b.message).toBe('Not yet: your tests on P fit oxygen, but they also fit hydrogen and ammonia. Choose a test that tells them apart.');
    expect(b.refused).toBe(3);
    expect(b.named[0]).toBeNull();
    jarTest(b, 0, 'glowing');
    expect(b.name(0, 'hydrogen')).toBe(false);
    expect(b.message).toBe('P cannot be hydrogen. With a glowing splint, P: relights. Hydrogen: does not relight.');
    expect(b.name(0, 'oxygen')).toBe(true);
    expect(b.message).toBe('Yes: jar P holds oxygen, O₂. Of the four gases, only oxygen fits every test you did on P.');
    expect(b.named[0]).toBe('oxygen');
    expect(b.name(0, 'oxygen')).toBe(false);
    expect(b.message).toBe('Jar P already has its name: oxygen.');
  });

  it('accepts jar Q from limewater alone, or from two tests that together leave only carbon dioxide', () => {
    const a = new GasBench();
    jarTest(a, 1, 'lighted');
    expect(a.name(1, 'carbonDioxide')).toBe(false);
    expect(a.message).toBe('Not yet: your tests on Q fit carbon dioxide, but they also fit ammonia. Choose a test that tells them apart.');
    expect(a.name(1, 'ammonia')).toBe(false);
    expect(a.message).toBe('Not yet: your tests on Q fit ammonia, but they also fit carbon dioxide. Choose a test that tells them apart.');
    jarTest(a, 1, 'litmus');
    expect(a.name(1, 'ammonia')).toBe(false);
    expect(a.message).toBe('Q cannot be ammonia. With damp red litmus paper, Q: stays red. Ammonia: turns blue.');
    expect(a.name(1, 'carbonDioxide')).toBe(true);
    const b = new GasBench();
    jarTest(b, 1, 'limewater');
    expect(b.name(1, 'carbonDioxide')).toBe(true);
    expect(b.message).toBe('Yes: jar Q holds carbon dioxide, CO₂. Of the four gases, only carbon dioxide fits every test you did on Q.');
    expect([gasIn(4), gasIn(5)]).toEqual(['oxygen', 'carbonDioxide']);
  });

  it('steps through the tubes, the jars and the name cards', () => {
    const b = new GasBench();
    const seen: number[] = [];
    for (let i = 0; i < SOURCES + 1; i++) {
      seen.push(b.picked);
      b.next();
    }
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 0]);
    const cards: number[] = [];
    for (let i = 0; i < 5; i++) {
      cards.push(b.card);
      b.nextCard();
    }
    expect(cards).toEqual([0, 1, 2, 3, 0]);
    b.pick(9);
    expect(b.picked).toBe(1);
  });

  it('is solved by the buttons\' path: four gases made and identified, then both jars named', () => {
    const b = new GasBench();
    GAS_ORDER.forEach((gas, i) => {
      expect(b.solved).toBe(false);
      tube(b, i, TEST[gas]);
      expect(b.identifiedCount).toBe(i + 1);
    });
    expect(b.task).toBe('Gases made and identified: 4 of 4. Jars named: 0 of 2.');
    jarTest(b, 0, 'glowing');
    expect(b.name(0, 'oxygen')).toBe(true);
    expect(b.solved).toBe(false);
    jarTest(b, 1, 'limewater');
    expect(b.name(1, 'carbonDioxide')).toBe(true);
    expect(b.solved).toBe(true);
    expect(b.accepted).toBe(2);
    expect(b.task).toBe('Four gases identified; jars P and Q named.');
  });

  it('is not solved by naming the jars alone, nor by making the gases without the right tests', () => {
    const a = new GasBench();
    jarTest(a, 0, 'glowing');
    a.name(0, 'oxygen');
    jarTest(a, 1, 'limewater');
    a.name(1, 'carbonDioxide');
    expect(a.namedCount).toBe(2);
    expect(a.solved).toBe(false);
    const b = new GasBench();
    // every wrong test on every tube: true results, but nothing identified
    GAS_ORDER.forEach((gas, i) => tube(b, i, ...TOOL_ORDER.filter((t) => t !== TEST[gas])));
    expect(b.identifiedCount).toBe(0);
    expect(b.solved).toBe(false);
  });
});

describe('tests for gases: the station', () => {
  it('fits the station schema, as station 4 of the Chemistry works', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.id).toBe('chem-gas-tests');
    expect(station.hall).toBe('chem');
    expect(station.number).toBe(4);
    expect(station.sim).toBe('chem-gas-tests');
    expect(station.title).toBe('You cannot see it or smell it, so which gas is it?');
  });

  it('explains with the model\'s own equations and results, in British spelling with sulfur spelt with an f', () => {
    const text = station.explain.join(' ');
    for (const gas of GAS_ORDER) expect(text).toContain(GASES[gas].equation);
    expect(text).toContain(LIMEWATER_EQUATION);
    expect(text).toContain('Hydrogen burns with a "pop" with a lighted splint.');
    expect(text).toContain('Oxygen relights a glowing splint.');
    expect(text).toContain('Carbon dioxide gives a white precipitate with limewater.');
    expect(text).toContain('Ammonia turns damp red litmus paper blue.');
    expect(text).toContain('Chlorine, a greenish-yellow gas, turns damp blue litmus paper red, then bleaches it.');
    expect(text).toContain('Sulfur dioxide, a colourless gas, turns acidified aqueous potassium manganate(VII) from purple to colourless.');
    expect(text).toContain('toxic');
    expect(`${text} ${station.tryIt}`).not.toMatch(/sulph|color\b|ppt/i);
  });

  it('asks for the test for ammonia', () => {
    const check = station.checks[0];
    if (check.kind !== 'mcq') throw new Error('expected a choice');
    expect(check.options).toHaveLength(4);
    expect(check.options[check.answer]).toBe('It turns damp red litmus paper blue.');
    // each option is the identifying result of one of the four gases, so only one belongs to ammonia
    expect(RESULTS.ammonia[GASES.ammonia.test].seen).toBe('turns blue');
    expect(markCheck(check, check.answer)).toBe(true);
    for (let i = 0; i < 3; i++) expect(markCheck(check, i)).toBe(false);
  });

  it('asks for the volume of hydrogen from 0.65 g of zinc, worked here', () => {
    const check = station.checks[1];
    if (check.kind !== 'number') throw new Error('expected a number');
    // Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g): one mole of zinc gives one mole of hydrogen
    expect(side('Zn(s)').atoms.Zn).toBe(1);
    expect(GASES.hydrogen.equation.endsWith(' + H₂(g)')).toBe(true);
    const moles = VOLUME_CHECK.mass / VOLUME_CHECK.zinc;
    expect(moles).toBeCloseTo(0.01, 12);
    const dm3 = moles * VOLUME_CHECK.molarVolume;
    expect(dm3).toBeCloseTo(0.24, 12);
    expect(check.answer).toBeCloseTo(dm3 * 1000, 9);
    expect(check.answer).toBe(240);
    expect(check.unit).toBe('cm³');
    expect(check.prompt).toContain('0.65 g of zinc');
    expect(check.prompt).toContain('Relative atomic mass of Zn = 65');
    expect(check.prompt).toContain('24 dm³');
    expect(check.feedback).toContain('0.65 ÷ 65 = 0.010 mol');
    expect(check.feedback).toContain('0.010 × 24 = 0.24 dm³ = 240 cm³');
    expect(markCheck(check, 240)).toBe(true);
    expect(markCheck(check, 0.24)).toBe(false);
    expect(markCheck(check, 480)).toBe(false);
    expect(markCheck(check, 120)).toBe(false);
  });
});
