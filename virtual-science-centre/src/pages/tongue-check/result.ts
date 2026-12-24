// What the mirror says about one look, finding by finding, with the meaning of each from names.ts: the same words as in
// the picture book. Only text here, and the one place that holds a look while the page is open.
import { sureness, type Guess, type Paper, type Pixels, type Reading } from './model';
import { FACTS, NAMES, WORDS, tradition, wordsIn, type Body, type Coat, type Feature, type Word } from './names';

/** One look in the mirror: the still, the paper beside it and what was read from them. */
export interface Taken {
  got: Reading;
  zone: Pixels;
  paper: Paper;
}

/**
 * The last look. It lives in the memory of this page alone, so that it is still there when the student comes back from
 * another tab. The next look takes its place, and it is wiped when the page closes.
 */
export class Kept {
  taken: Taken | null = null;
  take(t: Taken): void {
    this.forget();
    this.taken = t;
  }
  forget(): void {
    this.taken?.zone.data.fill(0);
    this.taken = null;
  }
}

export interface Meaning {
  feature: Feature;
  /** what the tradition reads from it */
  tradition: string;
  /** the words of the tradition in it that have not been explained yet */
  words: string[];
}
export interface Finding {
  part: 'Colour' | 'Coat' | 'Edges and top';
  /** the name of the finding, or that there is none */
  name: string;
  /** how sure the mirror is, and what it went by */
  saw: string[];
  /** one meaning for each name that it may be */
  means: Meaning[];
  /** what else changes the answer, and what doctors say about it */
  also: string[];
}

const NONE = 'Cannot tell';
const quoted = (f: Feature): string => `“${NAMES[f].name}”`;

/** Every finding of a look, from top to bottom, each with its meaning. */
export function findings(got: Reading): Finding[] {
  // a word of the tradition is explained once, where it comes first
  const told = new Set<Word>();
  const mean = (f: Feature): Meaning => {
    const fresh = wordsIn(f).filter((w) => !told.has(w));
    fresh.forEach((w) => told.add(w));
    return { feature: f, tradition: tradition(f), words: fresh.map((w) => WORDS[w]) };
  };
  const doctors = (...list: Feature[]): string[] => list.map((f) => FACTS[f]).filter((t): t is string => !!t);
  const guess = <T extends Body | Coat>(part: Finding['part'], g: Guess<T>, light: string[]): Finding => {
    const sure = sureness(g.sure);
    // between two names, both are explained
    const near = sure === 'fairly sure' ? [g.best] : [g.best, g.next];
    const rest = { part, means: near.map(mean), also: [...light, ...doctors(...near)] };
    if (sure === 'cannot tell') return { ...rest, name: NONE, saw: [`Between the classes. ${quoted(g.best)} and ${quoted(g.next)} come nearest.`] };
    return { ...rest, name: NAMES[g.best].name, saw: [sure === 'fairly sure' ? 'Fairly sure.' : `Not very sure. ${quoted(g.next)} is close too.`, NAMES[g.best].see] };
  };
  const list: Finding[] = [
    guess('Colour', got.body, got.body.best === 'purple' ? ['A dim or bluish light makes any tongue look purple, so this says little.'] : got.bleached ? ['The paper was very bright, so the colour is rough.'] : []),
    guess('Coat', got.coat, ['What you last ate or drank changes the coat.']),
  ];
  const part = 'Edges and top' as const;
  if (got.marks !== 'no') list.push({ part, name: got.marks === 'yes' ? NAMES.marks.name : 'Perhaps tooth marks', saw: [got.marks === 'yes' ? 'The edges look wavy, like tooth marks.' : 'Not sure. The edges are hard to see.'], means: [mean('marks')], also: doctors('marks') });
  if (got.cracks !== 'no') list.push({ part, name: got.cracks === 'yes' ? NAMES.cracks.name : 'Perhaps cracks', saw: [`${got.cracks === 'yes' ? '' : 'Not sure. '}There are dark lines beside the middle groove. They may be cracks, or only shadows.`], means: [mean('cracks')], also: doctors('cracks') });
  if (list.length === 2) list.push({ part, name: NAMES.plain.name, saw: ['No clear tooth marks or cracks.'], means: [mean('plain')], also: [] });
  list[list.length - 1].also.push('The mirror cannot tell whether a tongue is swollen.');
  return list;
}

/** The same findings for one line: each name, and what tradition reads from it. */
export const inShort = (got: Reading): { name: string; reads: string }[] =>
  findings(got).map((f) =>
    f.name === NONE ? { name: `${f.part}: cannot tell`, reads: f.means.map((m) => NAMES[m.feature].name).join(' or ') } : { name: f.name, reads: f.means[0].tradition },
  );
