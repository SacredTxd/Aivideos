// Tests for cations: a model of the bench. Pure, no 3D, so the unit tests can check every observation, every
// equation and every message the station shows.
//
// OBSERVATIONS is the one table of what the bench can show: what each of the six cations gives with a few
// drops of aqueous sodium hydroxide or aqueous ammonia, and then with the reagent in excess, in the wording of
// the syllabus's notes for qualitative analysis ("ppt." written out as "precipitate").
//
// Left out, and why:
//   - the ammonium ion gives no precipitate: it is found by warming with aqueous sodium hydroxide and testing
//     the gas with damp red litmus paper, which is done at the next bench (tests for gases);
//   - the lead(II) ion is left out because lead(II) salts are toxic, so the bench does not hand them out.
//
// What is simplified, and said to be so:
//   - "a few drops" and "in excess" are two steps, not a measured volume;
//   - with a few drops the liquid round the precipitate keeps the colour of the starting solution; with the
//     reagent in excess the liquid over a precipitate that stays is drawn colourless;
//   - the green precipitate of iron(II) hydroxide is not shown turning brown at the surface as air oxidises it;
//   - a precipitate is drawn as a cloud through the liquid that settles in a few seconds.

export type Ion = 'copper' | 'iron2' | 'iron3' | 'zinc' | 'aluminium' | 'calcium';
export type Reagent = 'naoh' | 'ammonia';
export type Shade = 'colourless' | 'blue' | 'paleGreen' | 'yellow' | 'lightBlue' | 'green' | 'redBrown' | 'white' | 'darkBlue';

/** Every colour the bench shows: the word the syllabus uses and the colour on screen. */
export const SHADES: Record<Shade, { word: string; hex: number }> = {
  colourless: { word: 'colourless', hex: 0xa9bcc6 },
  blue: { word: 'blue', hex: 0x2f8fdb },
  paleGreen: { word: 'pale green', hex: 0xa5d68a },
  yellow: { word: 'yellow', hex: 0xe0b21c },
  lightBlue: { word: 'light blue', hex: 0x8ccdf5 },
  green: { word: 'green', hex: 0x4c8a42 },
  redBrown: { word: 'red-brown', hex: 0x8a3a1b },
  white: { word: 'white', hex: 0xffffff },
  darkBlue: { word: 'dark blue', hex: 0x14228f },
};

export interface IonFacts {
  /** as the syllabus names it: copper(II), iron(III) */
  name: string;
  formula: string;
  /** the colour of its solution before anything is added */
  solution: Shade;
  /** the precipitate it forms with hydroxide ions */
  hydroxide: string;
  /** the ionic equation for that precipitate, with state symbols */
  equation: string;
}

/** The six cations, in the order of the tubes in the rack. */
export const ION_ORDER: readonly Ion[] = ['copper', 'iron2', 'iron3', 'zinc', 'aluminium', 'calcium'];

export const IONS: Record<Ion, IonFacts> = {
  copper: { name: 'copper(II)', formula: 'Cu²⁺', solution: 'blue', hydroxide: 'copper(II) hydroxide', equation: 'Cu²⁺(aq) + 2OH⁻(aq) → Cu(OH)₂(s)' },
  iron2: { name: 'iron(II)', formula: 'Fe²⁺', solution: 'paleGreen', hydroxide: 'iron(II) hydroxide', equation: 'Fe²⁺(aq) + 2OH⁻(aq) → Fe(OH)₂(s)' },
  iron3: { name: 'iron(III)', formula: 'Fe³⁺', solution: 'yellow', hydroxide: 'iron(III) hydroxide', equation: 'Fe³⁺(aq) + 3OH⁻(aq) → Fe(OH)₃(s)' },
  zinc: { name: 'zinc', formula: 'Zn²⁺', solution: 'colourless', hydroxide: 'zinc hydroxide', equation: 'Zn²⁺(aq) + 2OH⁻(aq) → Zn(OH)₂(s)' },
  aluminium: { name: 'aluminium', formula: 'Al³⁺', solution: 'colourless', hydroxide: 'aluminium hydroxide', equation: 'Al³⁺(aq) + 3OH⁻(aq) → Al(OH)₃(s)' },
  calcium: { name: 'calcium', formula: 'Ca²⁺', solution: 'colourless', hydroxide: 'calcium hydroxide', equation: 'Ca²⁺(aq) + 2OH⁻(aq) → Ca(OH)₂(s)' },
};

export const REAGENT_ORDER: readonly Reagent[] = ['naoh', 'ammonia'];
export const REAGENTS: Record<Reagent, { name: string; short: string; formula: string }> = {
  naoh: { name: 'aqueous sodium hydroxide', short: 'Sodium hydroxide', formula: 'NaOH(aq)' },
  ammonia: { name: 'aqueous ammonia', short: 'Ammonia', formula: 'NH₃(aq)' },
};

export interface Observation {
  /** the colour of the precipitate a few drops give, or null for none */
  precipitate: Shade | null;
  /** what the precipitate does when the reagent is added in excess */
  inExcess: 'insoluble' | 'soluble' | null;
  /** the colour of the solution a soluble precipitate gives */
  gives?: Shade;
}

/** The one table of observations. */
export const OBSERVATIONS: Record<Ion, Record<Reagent, Observation>> = {
  copper: {
    naoh: { precipitate: 'lightBlue', inExcess: 'insoluble' },
    ammonia: { precipitate: 'lightBlue', inExcess: 'soluble', gives: 'darkBlue' },
  },
  iron2: {
    naoh: { precipitate: 'green', inExcess: 'insoluble' },
    ammonia: { precipitate: 'green', inExcess: 'insoluble' },
  },
  iron3: {
    naoh: { precipitate: 'redBrown', inExcess: 'insoluble' },
    ammonia: { precipitate: 'redBrown', inExcess: 'insoluble' },
  },
  zinc: {
    naoh: { precipitate: 'white', inExcess: 'soluble', gives: 'colourless' },
    ammonia: { precipitate: 'white', inExcess: 'soluble', gives: 'colourless' },
  },
  aluminium: {
    naoh: { precipitate: 'white', inExcess: 'soluble', gives: 'colourless' },
    ammonia: { precipitate: 'white', inExcess: 'insoluble' },
  },
  calcium: {
    naoh: { precipitate: 'white', inExcess: 'insoluble' },
    // calcium hydroxide is slightly soluble, and aqueous ammonia is a weak alkali with few hydroxide ions
    ammonia: { precipitate: null, inExcess: null },
  },
};

/** What a few drops give: "light blue precipitate", or "no precipitate". */
export function fewWords(ion: Ion, reagent: Reagent): string {
  const o = OBSERVATIONS[ion][reagent];
  return o.precipitate ? `${SHADES[o.precipitate].word} precipitate` : 'no precipitate';
}

/** What the reagent in excess shows: "insoluble in excess", "soluble in excess giving a colourless solution". */
export function excessWords(ion: Ion, reagent: Reagent): string {
  const o = OBSERVATIONS[ion][reagent];
  if (!o.precipitate) return '(or a very slight white precipitate)';
  return o.inExcess === 'soluble' ? `soluble in excess giving a ${SHADES[o.gives ?? 'colourless'].word} solution` : 'insoluble in excess';
}

/** The whole observation, as the syllabus's notes word it. */
export function wording(ion: Ion, reagent: Reagent): string {
  const o = OBSERVATIONS[ion][reagent];
  return o.precipitate ? `${fewWords(ion, reagent)}, ${excessWords(ion, reagent)}` : `${fewWords(ion, reagent)} ${excessWords(ion, reagent)}`;
}

/** What has been seen of a test taken to a stage: 1 is a few drops, 2 is the reagent in excess. */
export const seen = (ion: Ion, reagent: Reagent, stage: number): string => (stage >= 2 ? wording(ion, reagent) : fewWords(ion, reagent));

/** How full a tube is (as a part of its height): a fresh sample, with a few drops added, with the reagent in excess. */
export const LEVELS = [0.38, 0.46, 0.78] as const;

export interface Look {
  liquid: Shade;
  /** the precipitate in the tube, or null */
  solid: Shade | null;
  level: number;
}

/** What a tube looks like: a sample of an ion with a reagent added to a stage (0 none, 1 a few drops, 2 in excess). */
export function look(ion: Ion, reagent: Reagent | null, stage: number): Look {
  const start = IONS[ion].solution;
  if (!reagent || stage <= 0) return { liquid: start, solid: null, level: LEVELS[0] };
  const o = OBSERVATIONS[ion][reagent];
  if (stage === 1) return { liquid: start, solid: o.precipitate, level: LEVELS[1] };
  if (!o.precipitate) return { liquid: start, solid: null, level: LEVELS[2] };
  if (o.inExcess === 'soluble') return { liquid: o.gives ?? 'colourless', solid: null, level: LEVELS[2] };
  return { liquid: 'colourless', solid: o.precipitate, level: LEVELS[2] };
}

/** The bottles with no label. */
export const LETTERS = ['X', 'Y', 'Z'] as const;
/** What the three bottles hold. Kept here and never printed until the student has named it from their own tests. */
const HIDDEN: readonly Ion[] = ['zinc', 'aluminium', 'iron2'];
/** tubes of known solutions, then one sample tube for each bottle with no label */
export const KNOWN = ION_ORDER.length;
export const TUBES = KNOWN + LETTERS.length;
/** What is really in a tube. The bench uses it to show what happens, never to print the name. */
export const ionIn = (tube: number): Ion => (tube < KNOWN ? ION_ORDER[tube] : HIDDEN[tube - KNOWN]);
/** What a tube is called on the bench: the name of its cation, or the letter of its bottle. */
export const titleOf = (tube: number): string => (tube < KNOWN ? IONS[ION_ORDER[tube]].name : LETTERS[tube - KNOWN]);

/** The cations that would have given the same observations: `stages` is how far each reagent's test was taken. */
export function candidates(truth: Ion, stages: readonly number[]): Ion[] {
  return ION_ORDER.filter((ion) => REAGENT_ORDER.every((r, k) => stages[k] === 0 || seen(ion, r, stages[k]) === seen(truth, r, stages[k])));
}

/** The chart must be filled, with both reagents taken to excess, for this many of the known cations. */
export const GOAL = { known: 4 } as const;

const cap = (text: string): string => text[0].toUpperCase() + text.slice(1);
const list = (words: string[]): string => (words.length <= 1 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);

export interface Sample {
  /** the reagent added to this sample so far: a sample only ever has one */
  reagent: Reagent | null;
  /** 0 nothing added, 1 a few drops, 2 in excess */
  stage: number;
  /** goes up each time the sample changes */
  serial: number;
}

export class IonBench {
  /** the tube picked out of the rack */
  picked = 0;
  samples: Sample[] = Array.from({ length: TUBES }, () => ({ reagent: null, stage: 0, serial: 0 }));
  /** the chart: by tube, how far the test with each reagent has been taken (0, 1 or 2) */
  done: number[][] = Array.from({ length: TUBES }, () => [0, 0]);
  /** the name each bottle has been given */
  named: (Ion | null)[] = [null, null, null];
  /** the name card the buttons have in hand */
  card = 0;
  /** the bottle whose row the chart shows */
  unknown = 0;
  message = '';
  /** is the message something to act on (shown where the hint is), and not just what was seen? */
  notice = false;
  /** counts for the sounds: reagent added, names refused, names accepted */
  adds = 0;
  refused = 0;
  accepted = 0;

  pick(tube: number): void {
    if (tube < 0 || tube >= TUBES) return;
    this.picked = tube;
    this.notice = false;
    if (tube >= KNOWN) this.unknown = tube - KNOWN;
  }

  next(): void {
    this.pick((this.picked + 1) % TUBES);
  }

  /**
   * Squeeze a dropper over the picked tube: a few drops the first time, in excess the second. Each test starts
   * with a fresh sample: the two reagents are never mixed in one tube, and a test already taken to excess is
   * repeated on a fresh sample. Returns true if a fresh sample was taken.
   */
  add(reagent: Reagent): boolean {
    const s = this.samples[this.picked];
    const name = REAGENTS[reagent].name;
    const title = titleOf(this.picked);
    const repeat = s.reagent === reagent && s.stage >= 2;
    const fresh = repeat || (s.reagent !== null && s.reagent !== reagent);
    if (fresh) s.stage = 0;
    s.reagent = reagent;
    s.stage += 1;
    s.serial += 1;
    const k = REAGENT_ORDER.indexOf(reagent);
    this.done[this.picked][k] = Math.max(this.done[this.picked][k], s.stage);
    const ion = ionIn(this.picked);
    const start = repeat ? 'A fresh sample, to repeat the test. ' : fresh ? 'A fresh sample first, so that the two reagents do not mix. ' : '';
    if (s.stage === 1) {
      const o = OBSERVATIONS[ion][reagent];
      this.message = `${start}${cap(title)}, a few drops of ${name}: ${fewWords(ion, reagent)}. ${o.precipitate ? 'Add more: does it dissolve in excess?' : 'Add more, to be sure.'}`;
    } else this.message = `${start}${cap(title)} with ${name}: ${wording(ion, reagent)}.`;
    this.notice = s.stage === 1;
    this.adds += 1;
    return fresh;
  }

  /** Pour the picked tube away and take a fresh sample. */
  fresh(): void {
    const s = this.samples[this.picked];
    s.reagent = null;
    s.stage = 0;
    s.serial += 1;
    this.message = `A fresh sample of ${titleOf(this.picked)}. Each test starts with a fresh sample.`;
    this.notice = true;
  }

  /** What is seen in a tube now, in the syllabus's wording. */
  observation(tube: number): string {
    const s = this.samples[tube];
    const ion = ionIn(tube);
    if (!s.reagent || s.stage === 0) return `${SHADES[IONS[ion].solution].word} solution; nothing added yet`;
    return seen(ion, s.reagent, s.stage);
  }

  /** What the tube looks like now. */
  lookOf(tube: number): Look {
    const s = this.samples[tube];
    return look(ionIn(tube), s.reagent, s.stage);
  }

  /** The cations that fit the tests done so far on a bottle with no label. */
  fits(bottle: number): Ion[] {
    return candidates(HIDDEN[bottle], this.done[KNOWN + bottle]);
  }

  nextCard(): void {
    this.card = (this.card + 1) % ION_ORDER.length;
  }

  /**
   * Put a name card on a bottle. The bench refuses a name that the tests done so far cannot support, and says
   * what else would fit.
   */
  name(bottle: number, ion: Ion): boolean {
    const letter = LETTERS[bottle];
    const truth = HIDDEN[bottle];
    const stages = this.done[KNOWN + bottle];
    const given = this.named[bottle];
    this.notice = true;
    const no = (message: string): boolean => {
      this.message = message;
      this.refused += 1;
      return false;
    };
    if (given) return no(`${letter} already has its label: ${IONS[given].name}.`);
    if (stages.every((s) => s === 0)) return no(`Test ${letter} before you label it: a name needs evidence. Add a reagent to a sample of ${letter}, a few drops and then in excess.`);
    const fits = candidates(truth, stages);
    if (!fits.includes(ion)) {
      const k = REAGENT_ORDER.findIndex((r, i) => stages[i] > 0 && seen(ion, r, stages[i]) !== seen(truth, r, stages[i]));
      const r = REAGENT_ORDER[k];
      return no(`${letter} cannot be ${IONS[ion].name}. With ${REAGENTS[r].name}, ${letter} gave: ${seen(truth, r, stages[k])}. ${cap(IONS[ion].name)} gives: ${seen(ion, r, stages[k])}.`);
    }
    if (fits.length > 1) {
      const others = fits.filter((f) => f !== ion).map((f) => IONS[f].name);
      const pair = fits.length === 2 && fits.includes('zinc') && fits.includes('aluminium');
      const advice = pair
        ? 'Zinc and aluminium look the same with aqueous sodium hydroxide: only aqueous ammonia, added in excess, tells them apart.'
        : 'Do a test that tells them apart: add the reagent in excess, or try the other reagent on a fresh sample.';
      return no(`Not yet: your tests on ${letter} fit ${IONS[ion].name}, but they also fit ${list(others)}. ${advice}`);
    }
    this.named[bottle] = ion;
    this.accepted += 1;
    this.message = `Yes: ${letter} contains ${IONS[ion].name} ions, ${IONS[ion].formula}. Of the six cations, only ${IONS[ion].name} fits every test you did on ${letter}.`;
    return true;
  }

  /** How many of the known cations have both reagents taken to excess on the chart. */
  get charted(): number {
    let n = 0;
    for (let i = 0; i < KNOWN; i++) if (this.done[i][0] >= 2 && this.done[i][1] >= 2) n++;
    return n;
  }

  get namedCount(): number {
    return this.named.filter((n) => n !== null).length;
  }

  get solved(): boolean {
    return this.charted >= GOAL.known && this.namedCount === LETTERS.length;
  }

  /** The student's task, and how far along it is. */
  get task(): string {
    if (this.solved) return 'The chart is filled and X, Y and Z are named from your own tests.';
    const chart = `Chart: ${Math.min(this.charted, GOAL.known)} of ${GOAL.known} known cations done.`;
    const bottles = `Bottles named: ${this.namedCount} of ${LETTERS.length}.`;
    return `${chart} ${bottles}`;
  }
}
