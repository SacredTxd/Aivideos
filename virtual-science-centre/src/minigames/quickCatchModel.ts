// Quick catch with no drawing in it: six rulers, the waits before each falls, and the score.
//
// The science is the reflex station's ruler drop and nothing more: a ruler let go from rest falls ½ × g × t × t,
// so the distance it has fallen tells how long the catch took. The same rule for guesses holds as at the
// station: a catch before 5 cm (under 0.10 s) is too quick to be a reaction to seeing the ruler move.
import { rng } from '../core/math';
import { FALL_TIME, GUESS_CM, RULER_CM, fallCm, round2, timeFor } from '../stations/sims/body/body-reflex.model';

export const CATCH = {
  rulers: 6,
  /** a catch is worth this many points, less one for every centimetre the ruler has fallen */
  points: 100,
  /** seconds to hang the next ruler; the hand is open and a press does nothing yet */
  hang: 0.9,
  /** the wait before the clip lets go is between these, in seconds, and different every time */
  waitMin: 1,
  waitMax: 3.2,
  /** seconds a result is shown for */
  shown: 1.7,
} as const;

export type Phase = 'idle' | 'hanging' | 'waiting' | 'falling' | 'shown' | 'over';

export interface Result {
  /** early: the hand closed before the ruler fell; guess: under 5 cm; missed: the whole ruler went by */
  kind: 'caught' | 'early' | 'guess' | 'missed';
  /** the distance fallen, to the nearest centimetre, and the time that takes, to 2 decimal places */
  cm: number;
  s: number;
  points: number;
}

export class QuickCatchModel {
  /** which ruler is hanging or falling, counting from 1; 0 before the game starts */
  ruler = 0;
  score = 0;
  phase: Phase = 'idle';
  phaseTime = 0;
  /** what became of each ruler so far */
  readonly results: Result[] = [];
  private wait = 0;
  private rand: () => number;

  constructor(seed: number) {
    this.rand = rng(seed);
  }

  get over(): boolean {
    return this.phase === 'over';
  }
  get last(): Result | null {
    return this.results[this.results.length - 1] ?? null;
  }
  /** the best catch so far */
  get quickest(): Result | null {
    return this.results.reduce<Result | null>((best, r) => (r.kind === 'caught' && (!best || r.cm < best.cm) ? r : best), null);
  }
  /** centimetres the ruler has fallen: it stays where it was caught, and a missed one goes on down */
  get fallen(): number {
    const last = this.last;
    if (this.phase === 'falling') return Math.min(RULER_CM, fallCm(this.phaseTime));
    if (this.phase === 'shown' && last) return last.kind === 'missed' ? Math.min(118, fallCm(FALL_TIME + this.phaseTime)) : last.cm;
    return 0;
  }

  start(): void {
    if (this.phase === 'idle') this.hang();
  }

  private enter(phase: Phase, late = 0): void {
    this.phase = phase;
    this.phaseTime = late;
  }

  private hang(): void {
    this.ruler += 1;
    this.wait = CATCH.waitMin + this.rand() * (CATCH.waitMax - CATCH.waitMin);
    this.enter('hanging');
  }

  private settle(kind: Result['kind'], cm: number): Result {
    const points = kind === 'caught' ? Math.max(0, CATCH.points - cm) : 0;
    const r: Result = { kind, cm, s: round2(timeFor(cm)), points };
    this.score += points;
    this.results.push(r);
    this.enter('shown');
    return r;
  }

  /** Close the hand. `since` is the time since the last step, so that a catch is timed to the press and not to the frame. */
  grab(since = 0): Result | null {
    let t = this.phaseTime + since;
    if (this.phase === 'waiting') {
      if (t < this.wait) return this.settle('early', 0);
      t -= this.wait;
    } else if (this.phase !== 'falling') return null;
    const cm = Math.round(fallCm(t));
    if (cm > RULER_CM) return this.settle('missed', RULER_CM);
    return this.settle(cm < GUESS_CM ? 'guess' : 'caught', cm);
  }

  step(dt: number): void {
    for (let left = dt; left > 1e-9 && this.phase !== 'idle' && this.phase !== 'over'; left -= 1 / 60) this.tick(Math.min(left, 1 / 60));
  }

  private tick(dt: number): void {
    this.phaseTime += dt;
    const t = this.phaseTime;
    if (this.phase === 'hanging' && t >= CATCH.hang) this.enter('waiting', t - CATCH.hang);
    else if (this.phase === 'waiting' && t >= this.wait) this.enter('falling', t - this.wait);
    else if (this.phase === 'falling' && t > FALL_TIME) this.settle('missed', RULER_CM);
    else if (this.phase === 'shown' && t >= CATCH.shown) {
      if (this.ruler >= CATCH.rulers) this.enter('over');
      else this.hang();
    }
  }
}
