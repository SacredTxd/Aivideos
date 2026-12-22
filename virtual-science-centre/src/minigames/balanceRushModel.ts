// Balance rush with no drawing in it: the rounds, the clock and the score.
// The science is the seesaw station's and nothing more: moment = force × distance from the pivot, and the beam
// balances when the clockwise moment equals the anticlockwise moment. The numbers of each round are made up
// here, so they need the owner's check like any station number.
import { rng } from '../core/math';
import { SEESAW } from '../stations/data/campus';

/** 'heavy' is the big crate on the anticlockwise (west) side, 'light' the small crate on the clockwise (east) side. */
export type Side = 'heavy' | 'light';
const other = (s: Side): Side => (s === 'heavy' ? 'light' : 'heavy');

export const RUSH = {
  /** the crates sit on the beam's marks, as in the station */
  step: SEESAW.step,
  /** the nearest mark a crate can sit on, in metres from the pivot */
  min: SEESAW.heavyMin,
  /** the furthest mark for each crate */
  max: { heavy: SEESAW.heavyMax, light: 2.4 },
  /** points for a beam that balances, and the bonus when it balances the first time it is let go */
  points: 10,
  bonus: 5,
  /** seconds a new round takes to slide into place; the beam cannot be let go before that */
  ready: 0.6,
  /** seconds a balanced beam is shown before the next round */
  balanced: 1.1,
  /** seconds an unbalanced beam takes to tip and rest on its pad */
  tip: 1.3,
  /** seconds to lift the beam back onto its supports after that */
  reset: 0.6,
} as const;

/** distances are counted in marks, so that "the moments are equal" is a whole-number test */
const PER_M = Math.round(1 / RUSH.step);
const MIN = Math.round(RUSH.min * PER_M);
const MAX: Record<Side, number> = { heavy: Math.round(RUSH.max.heavy * PER_M), light: Math.round(RUSH.max.light * PER_M) };
const metres = (marks: number): number => marks / PER_M;

export interface Round {
  /** the crate that is fixed this round; the player places the other one */
  fixed: Side;
  /** weight of each crate in newtons; the big crate is always the heavier */
  weights: Record<Side, number>;
  /** where the fixed crate sits, in metres from the pivot */
  fixedDistance: number;
  /** where the player's crate must go for the moments to be equal, in metres from the pivot */
  answer: number;
  /** 0 = whole and half metres and one crate twice the other, 1 = simple ratios, 2 = harder weights */
  level: number;
}

/**
 * Weights for each level, in newtons, and the ratios of big to small that are allowed.
 * Level 0 also keeps every distance on a half-metre mark.
 */
const LEVELS: { weights: number[]; ratio: (big: number, small: number) => boolean; every: number }[] = [
  { weights: [100, 150, 200, 300, 400], ratio: (b, s) => b === s * 2, every: 5 },
  { weights: [100, 150, 200, 300, 400, 450, 600], ratio: (b, s) => [1.5, 2, 3, 4].includes(b / s), every: 1 },
  { weights: [120, 150, 160, 180, 200, 240, 250, 300, 320, 360, 400, 450, 480, 500, 600], ratio: (b, s) => b / s < 4 && !Number.isInteger(b / s), every: 1 },
];

/** the level of a round, counting rounds from 1 */
export const levelOf = (roundNumber: number): number => (roundNumber <= 2 ? 0 : roundNumber <= 5 ? 1 : 2);

interface Candidate {
  weights: Record<Side, number>;
  fixedMarks: number;
  answerMarks: number;
}
const cache = new Map<string, Candidate[]>();

/** Every round a level allows with this crate fixed: the answer lands exactly on a mark the other crate can reach. */
export function candidates(level: number, fixed: Side): Candidate[] {
  const key = `${level}:${fixed}`;
  let list = cache.get(key);
  if (list) return list;
  list = [];
  const L = LEVELS[level];
  const mine = other(fixed);
  for (const big of L.weights)
    for (const small of L.weights) {
      if (big <= small || !L.ratio(big, small)) continue;
      const weights = { heavy: big, light: small };
      for (let d = MIN; d <= MAX[fixed]; d++) {
        if (d % L.every) continue;
        const moment = weights[fixed] * d;
        if (moment % weights[mine]) continue;
        const a = moment / weights[mine];
        if (a < MIN || a > MAX[mine] || a % L.every) continue;
        list.push({ weights, fixedMarks: d, answerMarks: a });
      }
    }
  cache.set(key, list);
  return list;
}

export type Phase = 'idle' | 'ready' | 'placing' | 'balanced' | 'tipping' | 'resetting' | 'over';

export interface Outcome {
  balanced: boolean;
  /** which way the beam turned; null when it balanced */
  turns: 'clockwise' | 'anticlockwise' | null;
  /** points this let-go earned */
  points: number;
}

export class BalanceRushModel {
  round!: Round;
  /** counting from 1; 0 before the game starts */
  roundNumber = 0;
  score = 0;
  /** beams balanced so far */
  solved = 0;
  timeLeft: number;
  phase: Phase = 'idle';
  /** seconds spent in the current phase */
  phaseTime = 0;
  /** times the beam has been let go this round */
  tries = 0;
  /** how the last let-go went; a new object each time */
  last: Outcome | null = null;
  /** true once the player's crate has moved since the last let-go */
  moved = false;
  private marks: Record<Side, number>;
  private rand: () => number;

  /** start: where the crates are when the game begins, in metres from the pivot */
  constructor(seed: number, seconds: number, start: Partial<Record<Side, number>> = {}) {
    this.rand = rng(seed);
    this.timeLeft = seconds;
    const at = (s: Side) => Math.min(MAX[s], Math.max(MIN, Math.round((start[s] ?? 2) * PER_M)));
    this.marks = { heavy: at('heavy'), light: at('light') };
  }

  /** the crate the player places this round */
  get mine(): Side {
    return other(this.round.fixed);
  }
  /** distance of a crate from the pivot, in metres */
  distance(side: Side): number {
    return metres(this.marks[side]);
  }
  /** clockwise moment (the small crate's), in N m */
  get clockwise(): number {
    return (this.round.weights.light * this.marks.light) / PER_M;
  }
  /** anticlockwise moment (the big crate's), in N m */
  get anticlockwise(): number {
    return (this.round.weights.heavy * this.marks.heavy) / PER_M;
  }
  get canMove(): boolean {
    return this.phase === 'ready' || this.phase === 'placing';
  }
  get canRelease(): boolean {
    return this.phase === 'placing';
  }
  get over(): boolean {
    return this.phase === 'over';
  }

  /** The clock starts and the first round is set. */
  start(): void {
    if (this.phase !== 'idle') return;
    this.nextRound();
  }

  private enter(phase: Phase): void {
    this.phase = phase;
    this.phaseTime = 0;
  }

  private nextRound(): void {
    this.roundNumber += 1;
    // the small crate is fixed first, as in the station, then the fixed side alternates
    const fixed: Side = this.roundNumber % 2 ? 'light' : 'heavy';
    const mine = other(fixed);
    const level = levelOf(this.roundNumber);
    const prev = this.roundNumber > 1 ? this.round : null;
    const all = candidates(level, fixed);
    // never the same pair of weights twice running, and never a round that is already balanced as it stands
    let pool = all.filter((c) => c.answerMarks !== this.marks[mine] && !(prev && prev.weights.heavy === c.weights.heavy && prev.weights.light === c.weights.light));
    if (!pool.length) pool = all.filter((c) => c.answerMarks !== this.marks[mine]);
    const c = pool[Math.min(pool.length - 1, Math.floor(this.rand() * pool.length))];
    this.round = { fixed, weights: c.weights, fixedDistance: metres(c.fixedMarks), answer: metres(c.answerMarks), level };
    this.marks[fixed] = c.fixedMarks;
    this.tries = 0;
    this.moved = false;
    this.enter('ready');
  }

  /** Put the player's crate on the mark nearest to this distance. */
  setMine(distance: number): void {
    if (!this.canMove) return;
    const side = this.mine;
    const m = Math.min(MAX[side], Math.max(MIN, Math.round(distance * PER_M)));
    if (m === this.marks[side]) return;
    this.marks[side] = m;
    this.moved = true;
  }

  /** Move the player's crate this many marks away from the pivot (negative: towards it). */
  nudge(steps: number): void {
    this.setMine(this.distance(this.mine) + steps * RUSH.step);
  }

  /** true if the player's crate can move this many marks */
  canNudge(steps: number): boolean {
    if (!this.canMove) return false;
    const m = this.marks[this.mine] + steps;
    return m >= MIN && m <= MAX[this.mine];
  }

  /** Let the beam go. Nothing happens while a round is still sliding into place or a beam is still moving. */
  release(): Outcome | null {
    if (!this.canRelease) return null;
    this.tries += 1;
    this.moved = false;
    const cw = this.round.weights.light * this.marks.light;
    const acw = this.round.weights.heavy * this.marks.heavy;
    if (cw === acw) {
      const points = RUSH.points + (this.tries === 1 ? RUSH.bonus : 0);
      this.score += points;
      this.solved += 1;
      this.last = { balanced: true, turns: null, points };
      this.enter('balanced');
    } else {
      this.last = { balanced: false, turns: cw > acw ? 'clockwise' : 'anticlockwise', points: 0 };
      this.enter('tipping');
    }
    return this.last;
  }

  /** Advance the clock. A beam let go before the clock ran out still plays through, then the game is over. */
  step(dt: number): void {
    for (let left = dt; left > 1e-9 && this.phase !== 'idle' && this.phase !== 'over'; left -= 1 / 60) this.tick(Math.min(left, 1 / 60));
  }

  private tick(dt: number): void {
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.phaseTime += dt;
    const out = this.timeLeft <= 0;
    switch (this.phase) {
      case 'ready':
        if (out) this.enter('over');
        else if (this.phaseTime >= RUSH.ready) this.enter('placing');
        break;
      case 'placing':
        if (out) this.enter('over');
        break;
      case 'balanced':
        if (this.phaseTime >= RUSH.balanced) {
          if (out) this.enter('over');
          else this.nextRound();
        }
        break;
      case 'tipping':
        if (this.phaseTime >= RUSH.tip) this.enter(out ? 'over' : 'resetting');
        break;
      case 'resetting':
        if (out) this.enter('over');
        else if (this.phaseTime >= RUSH.reset) this.enter('placing');
        break;
    }
  }
}
