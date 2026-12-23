// Tests for gases: a model of the bench. Pure, no 3D, so the unit tests can check every observation, every
// equation and every message the station shows.
//
// RESULTS is the one table of what the bench can show: what each of the four gases made here does to each of
// the four tests. A test that does not identify a gas still shows what would really happen (a lighted splint
// goes out in carbon dioxide; a glowing splint does not relight in hydrogen), never a made-up result.
//
// Not handled, and why: chlorine and sulfur dioxide are toxic, so they are shown only as sealed jars with a
// card each (DEMONSTRATION), as they would be kept in a fume cupboard.
//
// What is simplified, and said to be so:
//   - a tube goes on giving off its gas for as long as the student stays: on a real bench the reaction ends
//     when the solid or the acid is used up (the catalyst, manganese(IV) oxide, is not used up);
//   - the gas is tested at the mouth of the tube; no delivery tube is drawn, and the limewater is shown held at
//     the mouth while the gas bubbles through it;
//   - a jar's stopper goes back on by itself after each test, and the jar never runs out of gas;
//   - with excess carbon dioxide the white precipitate in limewater would dissolve again: not shown;
//   - no gas is smelt: ammonia's smell is not used as a test.

export type Gas = 'hydrogen' | 'carbonDioxide' | 'oxygen' | 'ammonia';
export type Tool = 'lighted' | 'glowing' | 'limewater' | 'litmus';
/** what a test does on the bench: the picture that goes with the words */
export type Effect = 'pop' | 'out' | 'brighter' | 'relight' | 'glow' | 'milky' | 'clear' | 'blue' | 'red';

/** The gases in the order they are made, and the tests in the order of the tools on the bench. */
export const GAS_ORDER: readonly Gas[] = ['hydrogen', 'carbonDioxide', 'oxygen', 'ammonia'];
export const TOOL_ORDER: readonly Tool[] = ['lighted', 'glowing', 'limewater', 'litmus'];

export const TOOLS: Record<Tool, { name: string; short: string }> = {
  lighted: { name: 'a lighted splint', short: 'Lighted splint' },
  glowing: { name: 'a glowing splint', short: 'Glowing splint' },
  limewater: { name: 'limewater', short: 'Limewater' },
  litmus: { name: 'damp red litmus paper', short: 'Red litmus' },
};

export interface GasFacts {
  name: string;
  formula: string;
  /** what is in the tube at the start, and what the student adds or does */
  tube: string;
  start: string;
  /** the two together, in a few words, for the chart */
  from: string;
  /** for the panel: the tube before the gas is made, and after */
  before: string;
  after: string;
  /** what is seen when the gas is made */
  seen: string;
  /** the equation, with state symbols */
  equation: string;
  /** the test that identifies it */
  test: Tool;
}

export const GASES: Record<Gas, GasFacts> = {
  hydrogen: {
    name: 'hydrogen',
    formula: 'H₂',
    tube: 'dilute hydrochloric acid',
    start: 'zinc granules',
    from: 'zinc + hydrochloric acid',
    before: 'no zinc granules yet',
    after: 'zinc in dilute hydrochloric acid',
    seen: 'The zinc granules fizz in the dilute hydrochloric acid: bubbles of a colourless gas.',
    equation: 'Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g)',
    test: 'lighted',
  },
  carbonDioxide: {
    name: 'carbon dioxide',
    formula: 'CO₂',
    tube: 'dilute hydrochloric acid',
    start: 'marble chips',
    from: 'marble + hydrochloric acid',
    before: 'no marble chips yet',
    after: 'marble in dilute hydrochloric acid',
    seen: 'The marble chips (calcium carbonate) fizz in the dilute hydrochloric acid: bubbles of a colourless gas.',
    equation: 'CaCO₃(s) + 2HCl(aq) → CaCl₂(aq) + H₂O(l) + CO₂(g)',
    test: 'limewater',
  },
  oxygen: {
    name: 'oxygen',
    formula: 'O₂',
    tube: 'hydrogen peroxide solution',
    start: 'a spatula of manganese(IV) oxide',
    from: 'hydrogen peroxide + catalyst',
    before: 'no manganese(IV) oxide yet',
    after: 'hydrogen peroxide with manganese(IV) oxide',
    seen: 'The hydrogen peroxide bubbles fast. The black manganese(IV) oxide is a catalyst: it is not used up.',
    equation: '2H₂O₂(aq) → 2H₂O(l) + O₂(g)',
    test: 'glowing',
  },
  ammonia: {
    name: 'ammonia',
    formula: 'NH₃',
    tube: 'ammonium chloride and aqueous sodium hydroxide',
    start: 'a beaker of hot water',
    from: 'ammonium chloride + NaOH(aq)',
    before: 'not warmed yet',
    after: 'ammonium chloride + NaOH(aq), warmed',
    seen: 'Warmed, the mixture gives off a colourless gas. Only a little is made, beside the fume cupboard.',
    equation: 'NH₄Cl(s) + NaOH(aq) → NaCl(aq) + H₂O(l) + NH₃(g)',
    test: 'litmus',
  },
};

/** Carbon dioxide and limewater: the white precipitate is calcium carbonate. */
export const LIMEWATER_EQUATION = 'Ca(OH)₂(aq) + CO₂(g) → CaCO₃(s) + H₂O(l)';

export interface Result {
  /** what is seen, in the syllabus's wording */
  seen: string;
  /** does this test identify the gas? */
  positive: boolean;
  effect: Effect;
}

const NO_RELIGHT: Result = { seen: 'does not relight', positive: false, effect: 'glow' };
const NO_PRECIPITATE: Result = { seen: 'no precipitate', positive: false, effect: 'clear' };
const STAYS_RED: Result = { seen: 'stays red', positive: false, effect: 'red' };

/** The one table of observations: every gas with every test. */
export const RESULTS: Record<Gas, Record<Tool, Result>> = {
  hydrogen: {
    lighted: { seen: 'burns with a "pop"', positive: true, effect: 'pop' },
    glowing: NO_RELIGHT,
    limewater: NO_PRECIPITATE,
    litmus: STAYS_RED,
  },
  carbonDioxide: {
    lighted: { seen: 'flame goes out', positive: false, effect: 'out' },
    glowing: NO_RELIGHT,
    limewater: { seen: 'white precipitate', positive: true, effect: 'milky' },
    litmus: STAYS_RED,
  },
  oxygen: {
    lighted: { seen: 'burns more brightly', positive: false, effect: 'brighter' },
    glowing: { seen: 'relights', positive: true, effect: 'relight' },
    limewater: NO_PRECIPITATE,
    litmus: STAYS_RED,
  },
  ammonia: {
    lighted: { seen: 'flame goes out', positive: false, effect: 'out' },
    glowing: NO_RELIGHT,
    limewater: NO_PRECIPITATE,
    litmus: { seen: 'turns blue', positive: true, effect: 'blue' },
  },
};

/** A whole sentence for a result: "The lighted splint burns with a "pop"." */
export function sentence(gas: Gas, tool: Tool): string {
  const r = RESULTS[gas][tool];
  if (tool === 'lighted') return r.effect === 'pop' ? 'The gas burns with a "pop" at the lighted splint.' : r.effect === 'out' ? 'The flame of the lighted splint goes out.' : 'The lighted splint burns more brightly.';
  if (tool === 'glowing') return r.effect === 'relight' ? 'The glowing splint relights.' : 'The glowing splint does not relight.';
  if (tool === 'limewater') return r.effect === 'milky' ? 'A white precipitate forms in the limewater.' : 'No precipitate: the limewater stays colourless.';
  return r.effect === 'blue' ? 'The damp red litmus paper turns blue.' : 'The damp red litmus paper stays red.';
}

/** The two toxic gases that are only shown, sealed, with a card each. */
export const DEMONSTRATION = [
  { name: 'Chlorine', formula: 'Cl₂', look: 'a greenish-yellow gas', test: 'turns damp blue litmus paper red, then bleaches it' },
  { name: 'Sulfur dioxide', formula: 'SO₂', look: 'a colourless gas', test: 'turns acidified aqueous potassium manganate(VII) from purple to colourless' },
] as const;

/** The jars of mystery gas. */
export const JARS = ['P', 'Q'] as const;
/** What the two jars hold. Kept here and never printed until the student has named it from their own tests. */
const HIDDEN: readonly Gas[] = ['oxygen', 'carbonDioxide'];
/** the sources of gas on the bench: the four tubes, then the two jars */
export const TUBES = GAS_ORDER.length;
export const SOURCES = TUBES + JARS.length;
/** What a source really gives. The bench uses it to show what happens, never to print the name of a jar's gas. */
export const gasIn = (source: number): Gas => (source < TUBES ? GAS_ORDER[source] : HIDDEN[source - TUBES]);
/** What a source is called on the bench. */
export const titleOf = (source: number): string => (source < TUBES ? GASES[GAS_ORDER[source]].name : `jar ${JARS[source - TUBES]}`);

/** The gases that would have given the same results in the tests done: `tested` says which tools were used. */
export function candidates(truth: Gas, tested: readonly boolean[]): Gas[] {
  return GAS_ORDER.filter((gas) => TOOL_ORDER.every((tool, k) => !tested[k] || RESULTS[gas][tool].seen === RESULTS[truth][tool].seen));
}

const cap = (text: string): string => text[0].toUpperCase() + text.slice(1);
const list = (words: string[]): string => (words.length <= 1 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);

export class GasBench {
  /** the tube or jar picked */
  picked = 0;
  /** is each tube giving off its gas? */
  made = [false, false, false, false];
  /** is each jar's stopper lifted? */
  open = [false, false];
  /** by source, which tests have been done on it */
  tests: boolean[][] = Array.from({ length: SOURCES }, () => [false, false, false, false]);
  /** the last test done on each source, or -1 */
  last: number[] = new Array<number>(SOURCES).fill(-1);
  /** the name each jar has been given */
  named: (Gas | null)[] = [null, null];
  /** the name card the buttons have in hand */
  card = 0;
  message = '';
  /** is the message something to act on (shown where the hint is)? */
  notice = false;
  /** counts for the sounds */
  refused = 0;
  accepted = 0;

  pick(source: number): void {
    if (source < 0 || source >= SOURCES) return;
    this.picked = source;
    this.notice = false;
  }

  next(): void {
    this.pick((this.picked + 1) % SOURCES);
  }

  nextCard(): void {
    this.card = (this.card + 1) % GAS_ORDER.length;
  }

  /** Start a tube making its gas: the solid dropped in, the catalyst added, or the tube warmed. */
  make(tube: number): boolean {
    if (tube < 0 || tube >= TUBES || this.made[tube]) return false;
    this.made[tube] = true;
    const g = GASES[GAS_ORDER[tube]];
    this.message = `${g.seen} ${g.equation}`;
    this.notice = true;
    return true;
  }

  /** Lift a jar's stopper, ready for a test. */
  lift(jar: number): boolean {
    if (jar < 0 || jar >= JARS.length || this.open[jar]) return false;
    this.open[jar] = true;
    this.message = `The stopper of jar ${JARS[jar]} is lifted: bring a test to its mouth. The stopper goes back on after the test.`;
    this.notice = true;
    return true;
  }

  /** Is gas coming from this source, to be tested? */
  ready(source: number): boolean {
    return source < TUBES ? this.made[source] : this.open[source - TUBES];
  }

  /** Bring a test to the mouth of a source. Returns the result, or null if there is no gas there to test. */
  test(source: number, tool: Tool): Result | null {
    this.notice = true;
    if (!this.ready(source)) {
      if (source < TUBES) {
        const g = GASES[GAS_ORDER[source]];
        this.message = `No gas is coming from this tube yet. First add ${g.start} to the ${g.tube}.`.replace('add a beaker of hot water to the', 'stand the tube in the beaker of hot water to warm the');
      } else this.message = `Lift the stopper of jar ${JARS[source - TUBES]} first.`;
      return null;
    }
    const gas = gasIn(source);
    const k = TOOL_ORDER.indexOf(tool);
    const r = RESULTS[gas][tool];
    this.tests[source][k] = true;
    this.last[source] = k;
    const said = sentence(gas, tool);
    if (source < TUBES) {
      this.message = r.positive
        ? `${cap(GASES[gas].name)}: ${said} This is the test for ${GASES[gas].name}.`
        : `${cap(GASES[gas].name)}: ${said} True, but it does not identify ${GASES[gas].name}: try another test.`;
    } else {
      // a jar's stopper goes back on after each test
      this.open[source - TUBES] = false;
      this.message = `Jar ${JARS[source - TUBES]}: ${said}`;
    }
    return r;
  }

  /** What is picked, for the panel. */
  describe(source: number): string {
    if (source >= TUBES) return `Jar ${JARS[source - TUBES]}: stopper ${this.open[source - TUBES] ? 'lifted' : 'on'}`;
    const g = GASES[GAS_ORDER[source]];
    return `${cap(g.name)} tube: ${this.made[source] ? g.after : g.before}`;
  }

  /** What was last seen at a source, for the panel. */
  observation(source: number): string {
    const k = this.last[source];
    if (k < 0) return source < TUBES ? (this.made[source] ? 'bubbles of a colourless gas; not tested yet' : 'no gas yet') : 'a colourless gas; not tested yet';
    return `${TOOLS[TOOL_ORDER[k]].short.toLowerCase()}: ${RESULTS[gasIn(source)][TOOL_ORDER[k]].seen}`;
  }

  /** Has a tube's gas been made and shown by its own test? */
  identified(tube: number): boolean {
    return this.made[tube] && this.tests[tube][TOOL_ORDER.indexOf(GASES[GAS_ORDER[tube]].test)];
  }

  get identifiedCount(): number {
    return GAS_ORDER.filter((_, i) => this.identified(i)).length;
  }

  /** The gases that fit the tests done so far on a jar. */
  fits(jar: number): Gas[] {
    return candidates(HIDDEN[jar], this.tests[TUBES + jar]);
  }

  /** Put a name card on a jar. The bench refuses a name the tests done so far cannot support, and says what else would fit. */
  name(jar: number, gas: Gas): boolean {
    const letter = JARS[jar];
    const truth = HIDDEN[jar];
    const tested = this.tests[TUBES + jar];
    const given = this.named[jar];
    this.notice = true;
    const no = (message: string): boolean => {
      this.message = message;
      this.refused += 1;
      return false;
    };
    if (given) return no(`Jar ${letter} already has its name: ${GASES[given].name}.`);
    if (!tested.includes(true)) return no(`Test jar ${letter} before you name it: a name needs evidence. Lift its stopper and bring a test to its mouth.`);
    const fits = candidates(truth, tested);
    if (!fits.includes(gas)) {
      const k = TOOL_ORDER.findIndex((tool, i) => tested[i] && RESULTS[gas][tool].seen !== RESULTS[truth][tool].seen);
      const tool = TOOL_ORDER[k];
      return no(`${letter} cannot be ${GASES[gas].name}. With ${TOOLS[tool].name}, ${letter}: ${RESULTS[truth][tool].seen}. ${cap(GASES[gas].name)}: ${RESULTS[gas][tool].seen}.`);
    }
    if (fits.length > 1) {
      const others = fits.filter((f) => f !== gas).map((f) => GASES[f].name);
      return no(`Not yet: your tests on ${letter} fit ${GASES[gas].name}, but they also fit ${list(others)}. Choose a test that tells them apart.`);
    }
    this.named[jar] = gas;
    this.accepted += 1;
    this.message = `Yes: jar ${letter} holds ${GASES[gas].name}, ${GASES[gas].formula}. Of the four gases, only ${GASES[gas].name} fits every test you did on ${letter}.`;
    return true;
  }

  get namedCount(): number {
    return this.named.filter((n) => n !== null).length;
  }

  get solved(): boolean {
    return this.identifiedCount === TUBES && this.namedCount === JARS.length;
  }

  /** The student's task, and how far along it is. */
  get task(): string {
    if (this.solved) return 'Four gases identified; jars P and Q named.';
    return `Gases made and identified: ${this.identifiedCount} of ${TUBES}. Jars named: ${this.namedCount} of ${JARS.length}.`;
  }
}
