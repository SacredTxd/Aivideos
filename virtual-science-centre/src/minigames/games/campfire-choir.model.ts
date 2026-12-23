// The rules of Campfire choir, without any drawing or sound: the notes, the rounds, the tries and the points.
// The singer sounds notes; the student answers by striking the chime bars. A first try is by ear alone. After a miss
// the bars light up in the order of the notes, so that the pattern can be seen as well as heard, and there is a second try.
import { rng } from '../../core/math';

export const NAMES = ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti', 'high do'] as const;
export const LETTERS = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'] as const;
/** how far each note lies from A4, in semitones */
const FROM_A4 = [-9, -7, -5, -4, -2, 0, 2, 3];
/** Equal temperament from A4 = 440 Hz: each semitone multiplies the frequency by the twelfth root of 2. */
export const HZ = FROM_A4.map((n) => 440 * 2 ** (n / 12));
export const BARS = HZ.length;
/** what musicians call the step from one bar to another so many bars away */
export const INTERVALS = ['the same note', 'a second', 'a third', 'a fourth', 'a fifth', 'a sixth', 'a seventh', 'an octave'] as const;

export type Kind = 'higher' | 'find' | 'tune';
export interface Round {
  kind: Kind;
  /** the bar named and lit from the start, or null in a tune */
  given: number | null;
  /** the notes to answer with, as bar numbers from 0 */
  notes: number[];
}

/** Short tunes made up for this game, as bar numbers from 0. */
export const TUNES: { four: number[][]; five: number[][] } = {
  four: [
    [0, 1, 2, 0],
    [0, 2, 1, 0],
    [2, 1, 0, 1],
    [0, 1, 2, 4],
    [4, 3, 2, 0],
    [0, 2, 4, 2],
    [4, 2, 3, 1],
  ],
  five: [
    [0, 1, 2, 1, 0],
    [4, 5, 4, 2, 0],
    [0, 2, 4, 5, 4],
    [2, 3, 4, 2, 0],
    [7, 6, 5, 4, 2],
    [4, 4, 5, 3, 2],
    [0, 4, 3, 2, 1],
  ],
};

export const POINTS: Record<Kind, { base: number; quick: number; second: number }> = {
  higher: { base: 5, quick: 3, second: 0 },
  find: { base: 10, quick: 5, second: 5 },
  tune: { base: 20, quick: 5, second: 10 },
};
/** the points for being quick fall to nothing over this many seconds for each note */
export const QUICK = 4;
/** seconds from one of the singer's notes to the next, and a rest before the first */
export const BEAT = 0.55;
const REST = 0.35;
/** how long the outcome stays on screen */
const OUTCOME = { right: 1.3, wrong: 1.9 };

/** The rounds of a game: three of higher or lower, five notes to find, and then tunes until the time is up. */
export function makeRounds(seed: number, count = 40): Round[] {
  const R = rng(seed);
  const pick = (from: number, to: number): number => from + Math.floor(R() * (to - from + 1));
  const out: Round[] = [];
  for (const gap of [4, 2, 1]) {
    const up = R() < 0.5;
    // never the lowest or the highest bar, which would leave only one side to choose
    const given = up ? pick(1, 7 - gap) : pick(gap, 6);
    out.push({ kind: 'higher', given, notes: [given + (up ? gap : -gap)] });
  }
  let last = 0;
  for (const top of [2, 2, 4, 4, 7]) {
    let n = pick(1, top);
    if (n === last) n = n === top ? 1 : n + 1;
    last = n;
    out.push({ kind: 'find', given: 0, notes: [n] });
  }
  const deck = (list: number[][]): number[][] => {
    const d = list.slice();
    for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
  };
  let four = deck(TUNES.four);
  let five = deck(TUNES.five);
  while (out.length < count) {
    const short = out.length < 11;
    if (!four.length) four = deck(TUNES.four);
    if (!five.length) five = deck(TUNES.five);
    out.push({ kind: 'tune', given: null, notes: (short ? four : five).pop()! });
  }
  return out;
}

export type Phase = 'idle' | 'singing' | 'answer' | 'outcome' | 'over';
export interface Outcome {
  right: boolean;
  points: number;
  text: string;
}
/** something to hear and see: a note sung, shown on the bars, or struck by the student */
export interface Sounded {
  bar: number;
  by: 'singer' | 'student';
  /** light the bar as well */
  lit: boolean;
}

const say = (notes: number[]): string => notes.map((n) => NAMES[n]).join(', ');

export class ChoirModel {
  readonly rounds: Round[];
  phase: Phase = 'idle';
  index = 0;
  score = 0;
  timeLeft: number;
  /** 1 by ear, 2 after the bars have shown the notes */
  attempt = 1;
  /** what the student has struck so far in this try */
  struck: number[] = [];
  outcome: Outcome | null = null;
  /** true while the bars show the notes after a miss */
  showing = false;
  right = 0;
  private t = 0;
  private answerFor = 0;
  private sung = 0;
  private queue: Sounded[] = [];

  constructor(seed: number, readonly seconds: number) {
    this.rounds = makeRounds(seed);
    this.timeLeft = seconds;
  }

  get round(): Round {
    return this.rounds[Math.min(this.index, this.rounds.length - 1)];
  }
  /** the notes as the singer sings them: the given one first */
  get line(): number[] {
    const r = this.round;
    return r.given === null ? r.notes : [r.given, ...r.notes];
  }

  start(): void {
    this.begin(0);
  }
  private begin(index: number): void {
    this.index = index;
    this.attempt = 1;
    this.struck = [];
    this.outcome = null;
    this.sing(false);
  }
  private sing(showing: boolean): void {
    this.phase = 'singing';
    this.showing = showing;
    this.t = 0;
    this.sung = 0;
  }

  /** Take what has been sounded since the last call. */
  heard(): Sounded[] {
    const q = this.queue;
    this.queue = [];
    return q;
  }

  step(dt: number): void {
    if (this.phase === 'idle' || this.phase === 'over') return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.phase === 'answer' && this.timeLeft === 0) {
      this.phase = 'over';
      return;
    }
    this.t += dt;
    if (this.phase === 'singing') {
      const line = this.line;
      while (this.sung < line.length && this.t >= REST + this.sung * BEAT) {
        // the given note is always lit; the others only when the bars show the pattern
        const lit = this.showing || (this.sung === 0 && this.round.given !== null);
        this.queue.push({ bar: line[this.sung], by: 'singer', lit });
        this.sung++;
      }
      if (this.t >= REST + line.length * BEAT) {
        this.phase = this.timeLeft === 0 ? 'over' : 'answer';
        this.answerFor = 0;
        this.struck = [];
      }
    } else if (this.phase === 'answer') this.answerFor += dt;
    else if (this.phase === 'outcome' && this.t >= (this.outcome!.right ? OUTCOME.right : OUTCOME.wrong)) {
      if (this.timeLeft === 0) this.phase = 'over';
      else if (!this.outcome!.right && this.attempt === 1 && this.round.kind !== 'higher') {
        this.attempt = 2;
        this.outcome = null;
        this.sing(true);
      } else this.begin(this.index + 1);
    }
  }

  get canAsk(): boolean {
    return this.phase === 'answer' && this.struck.length === 0;
  }
  /** Sing the notes again. The clock goes on. */
  again(): void {
    if (this.canAsk) this.sing(this.attempt === 2);
  }

  get canStrike(): boolean {
    return this.phase === 'answer';
  }
  strike(bar: number): void {
    if (!this.canStrike || bar < 0 || bar >= BARS) return;
    this.queue.push({ bar, by: 'student', lit: true });
    const { kind, given, notes } = this.round;
    if (kind === 'higher') {
      // any bar on the right side of the given one will do; striking the given one again only compares
      if (bar === given) return;
      this.finish(Math.sign(bar - given!) === Math.sign(notes[0] - given!));
      return;
    }
    this.struck.push(bar);
    if (bar !== notes[this.struck.length - 1]) this.finish(false);
    else if (this.struck.length === notes.length) this.finish(true);
  }

  private finish(right: boolean): void {
    const { kind, given, notes } = this.round;
    const p = POINTS[kind];
    let points = 0;
    if (right) {
      const quick = Math.round(p.quick * Math.max(0, 1 - this.answerFor / (QUICK * notes.length)));
      points = this.attempt === 1 ? p.base + quick : p.second;
      this.score += points;
      this.right++;
    }
    const gap = notes[0] - (given ?? 0);
    const steps = `${Math.abs(gap)} ${Math.abs(gap) === 1 ? 'step' : 'steps'}`;
    let text: string;
    if (kind === 'higher') text = `${NAMES[given!]} to ${NAMES[notes[0]]} is ${steps} ${gap > 0 ? 'higher' : 'lower'}.`;
    else if (kind === 'find') text = right || this.attempt === 2 ? `do to ${NAMES[notes[0]]} is ${INTERVALS[gap]}.` : `That was ${NAMES[this.struck[0]]}. The singer’s note is ${this.struck[0] < notes[0] ? 'higher' : 'lower'}. Watch the bars.`;
    else text = right || this.attempt === 2 ? `${say(notes)}.` : `Note ${this.struck.length} is ${this.struck[this.struck.length - 1] < notes[this.struck.length - 1] ? 'higher' : 'lower'} than ${NAMES[this.struck[this.struck.length - 1]]}. Watch the bars.`;
    text = text[0].toUpperCase() + text.slice(1);
    this.outcome = { right, points, text: right ? `${text} +${points} points` : text };
    this.phase = 'outcome';
    this.t = 0;
  }
}
