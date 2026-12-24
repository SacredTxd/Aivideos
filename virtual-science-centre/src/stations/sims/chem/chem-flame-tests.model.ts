// Flame tests: what is on the wire, which colour the flame shows, what has been seen, and the names the student gives to
// the two unknown powders. No three.js here: chem-flame-tests.ts reads the hands and moves the exhibit.
//
// The rules: the flame must be blue, or its own yellow hides the colour. The wire is wetted with concentrated
// hydrochloric acid so that the powder sticks. A wire that still carries the last powder shows both: if either is a
// sodium salt, only its strong yellow is seen, and otherwise the colours mix. Such a test does not count.
import { FLAMES, HIDDEN, SALTS, type Salt, type Unknown } from '../../data/chem/chem-flame-tests';

export type Powder = Salt | Unknown;
export const UNKNOWNS: readonly Unknown[] = ['X', 'Y'];
/** the eight pots, from left to right */
export const POTS: readonly Powder[] = [...SALTS, ...UNKNOWNS];
/** the salt that is really in a pot */
export const saltOf = (p: Powder): Salt => (p === 'X' || p === 'Y' ? HIDDEN[p] : p);

/** dirty: dry, with traces of the last powder. wet: clean, and wetted with acid. loaded: it carries a powder. */
export type Wire = 'dirty' | 'wet' | 'loaded';
export type Step = 'air' | 'clean' | 'dip' | 'hold' | 'name' | 'done';
/** What the flame shows: its own yellow, no colour, one salt's colour, or two colours at once. */
export type Shown = { kind: 'yellow' } | { kind: 'none' } | { kind: 'trace' | 'salt'; salt: Salt } | { kind: 'mixed'; first: Salt; second: Salt };

/** The colour seen when a powder is tested on a wire that still carries another. */
export function both(last: Salt, now: Salt): Shown {
  if (last === now) return { kind: 'salt', salt: now };
  if (last === 'sodium' || now === 'sodium') return { kind: 'salt', salt: 'sodium' };
  return { kind: 'mixed', first: last, second: now };
}

export class FlameModel {
  /** the air hole of the burner is open */
  air = false;
  wire: Wire = 'dirty';
  /** the powder on the wire now, and what was on it before: a wire from the drawer has traces of sodium salts on it */
  powder: Powder | null = null;
  last: Salt = 'sodium';
  private lastPowder: Powder | null = null;
  /** the wire was not cleaned before this powder, and it carries traces of another one */
  soiled = false;
  /** tests that count: the powder was on a clean wire in a blue flame */
  readonly seen = new Set<Powder>();
  readonly named: Record<Unknown, Salt | null> = { X: null, Y: null };

  get step(): Step {
    if (this.solved) return 'done';
    if (!this.air) return 'air';
    if (this.wire === 'loaded') return 'hold';
    if (this.canName) return 'name';
    return this.wire === 'dirty' ? 'clean' : 'dip';
  }
  get solved(): boolean {
    return UNKNOWNS.every((u) => this.named[u] === HIDDEN[u]);
  }
  /** An unknown and the salt with the same colour have both been seen. */
  get canName(): boolean {
    return UNKNOWNS.some((u) => !this.named[u] && this.seen.has(u) && this.seen.has(HIDDEN[u]));
  }

  /** Dip the wire into the acid, burn off what is on it, and dip it again. Null, or why not. */
  clean(): string | null {
    if (!this.air) return 'The flame is yellow and sooty. Open the air hole of the burner first.';
    if (this.wire === 'wet') return 'The wire is clean already. Dip it into a powder.';
    this.wire = 'wet';
    if (this.powder) this.last = saltOf(this.powder);
    this.powder = this.lastPowder = null;
    this.soiled = false;
    return null;
  }

  /** Dip the wire into a pot. A dirty wire picks the powder up too: the student finds out what that does. */
  dip(p: Powder): string | null {
    if (this.wire === 'loaded') return 'There is a powder on the wire already. Hold it in the flame.';
    this.soiled = this.wire === 'dirty' && this.lastPowder !== p;
    this.wire = 'loaded';
    this.powder = p;
    return null;
  }

  /** Hold the wire at the edge of the flame. */
  hold(): Shown {
    if (!this.air) return { kind: 'yellow' };
    if (this.wire === 'wet') return { kind: 'none' };
    if (this.wire === 'dirty' || !this.powder) return { kind: 'trace', salt: this.last };
    const now = saltOf(this.powder);
    const shown: Shown = this.soiled ? both(this.last, now) : { kind: 'salt', salt: now };
    if (!this.soiled) this.seen.add(this.powder);
    // a trace of sodium stays on the wire until it is cleaned
    this.last = this.soiled && this.last === 'sodium' ? 'sodium' : now;
    this.wire = 'dirty';
    this.lastPowder = this.soiled ? null : this.powder;
    this.powder = null;
    this.soiled = false;
    return shown;
  }

  /** Name an unknown. Null when it is right, or what to look at again. */
  name(u: Unknown, salt: Salt): string | null {
    if (this.named[u]) return `You have named ${u} already.`;
    if (!this.seen.has(u)) return `Test powder ${u} first, on a clean wire.`;
    if (!this.seen.has(salt)) return `Test the ${FLAMES[salt].name} as well, so that you can compare the two colours.`;
    if (HIDDEN[u] !== salt) return `The colours are different. ${u} gave ${FLAMES[HIDDEN[u]].colour}, but ${FLAMES[salt].name} gives ${FLAMES[salt].colour}.`;
    this.named[u] = salt;
    return null;
  }
}
