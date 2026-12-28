// Scream meter as plain numbers, with nothing drawn and nothing heard: when the student is told to scream, how a
// microphone's signal becomes a reading on the meter, and what a scream is worth.
//
// - The drops are read off the roller coaster itself: the three stretches after the chain lets go on which the track
//   goes down. The ride always takes the same time, so the countdown to each of them can be worked out beforehand.
// - A sound's level is measured in decibels: 20 × log10 of the amplitude of the signal, against the largest signal the
//   microphone can give (0 dB). The meter reads 0 a little above the room's own noise and 100 near the top of the
//   microphone's range. Microphones differ, so a reading compares screams at one device; it is not a sound level meter's.
// - A drop is worth its points times the loudest half second of the scream on it, so a short scream does as well as a
//   long one and nobody has to hurt their voice.
// - Without a microphone it is a game of timing: the closer the press to the moment the car tips over, the louder the
//   student's character screams, for up to half the points.
import { clamp } from '../../core/math';
import { CoasterRun, trackAt } from '../../world/fair/rides.model';

export type How = 'mic' | 'hand';

export interface Drop {
  /** seconds after the car sets off at which the track begins and stops going down */
  start: number;
  end: number;
  points: number;
}

export const RULES = {
  /** how steeply down the track must go: the climb of its direction */
  slope: -0.15,
  points: [400, 300, 300],
  /** the countdown before a drop: three numbers, this many seconds each */
  beat: 0.8,
  /** seconds of sound that are averaged: the loudest such stretch of a drop counts */
  window: 0.5,
  /** a scream may begin this long before a drop and ring on this long after it and still be in time */
  before: 0.5,
  after: 1,
  /** a scream at the wrong time: how loud (of 1) and how long it must be, what it costs, and the most a ride can cost */
  early: { level: 0.6, seconds: 0.3, cost: 10, most: 100, rest: 1.5 },
  /** the time before a drop in which a scream is too early; before that the student may try the meter out */
  watch: 6,
  /** the first seconds with the microphone, in which the meter listens to the room */
  room: 1.5,
  /** by hand: full marks within this many seconds of the edge, and the least a press on a drop gives */
  exact: 0.1,
  late: 1.2,
  least: 0.2,
  /** by hand a scream lasts this long, and is worth this part of the points */
  breath: 1.3,
  hand: 0.5,
} as const;

let found: Drop[] | null = null;
let length = 0;
function ride(): Drop[] {
  if (found) return found;
  const run = new CoasterRun();
  const list: Drop[] = [];
  let from: number | null = null;
  while (!run.done && run.time < 600) {
    run.step(1 / 60);
    const down = run.phase === 'run' && trackAt(run.s).ty < RULES.slope;
    if (down && from === null) from = run.time;
    if (!down && from !== null) {
      list.push({ start: from, end: run.time, points: RULES.points[list.length] ?? 0 });
      from = null;
    }
  }
  length = run.time;
  return (found = list);
}
/** The three drops of the ride, in seconds after the car sets off. */
export const drops = (): Drop[] => ride();
/** How long the ride takes, in seconds. */
export const rideTime = (): number => {
  ride();
  return length;
};
export const MOST = 1000;

/* ---------------------------------------------------------------------------------------------------------- */

/** The level of a stretch of signal, in decibels below the loudest the microphone can give. Silence is -100. */
export function decibels(samples: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  const rms = Math.sqrt(sum / Math.max(1, samples.length));
  return Math.max(-100, 20 * Math.log10(Math.max(1e-9, rms)));
}

/** Turns decibels into the reading of the meter, 0 to 1. For its first moments it listens to the room and reads 0. */
export class Meter {
  /** the reading that is the top of the meter, in dB */
  static readonly top = -8;
  private heard: number[] = [];
  private t = 0;
  /** the bottom of the meter, in dB */
  quiet = -45;

  get ready(): boolean {
    return this.t >= RULES.room;
  }
  read(db: number, dt: number): number {
    if (!this.ready) {
      this.t += dt;
      this.heard.push(db);
      if (this.ready) {
        // the middle of what was heard, so that one cough does not count
        const sorted = [...this.heard].sort((a, b) => a - b);
        this.quiet = clamp(sorted[Math.floor(sorted.length / 2)] + 8, -50, -25);
      }
      return 0;
    }
    return clamp((db - this.quiet) / (Meter.top - this.quiet), 0, 1);
  }
}

/* ---------------------------------------------------------------------------------------------------------- */

export type Cue =
  /** the car is on its way to the next drop, and there is time */
  | { kind: 'wait'; drop: number }
  | { kind: 'count'; drop: number; n: 3 | 2 | 1 }
  | { kind: 'scream'; drop: number }
  | { kind: 'home' };

export interface Result {
  drop: number;
  /** how loud, of 100 */
  loud: number;
  points: number;
}

export class ScreamModel {
  /** seconds since the car set off */
  time = 0;
  /** what the meter shows, 0 to 1 */
  level = 0;
  /** the loudest half second on the drop the car is on, 0 to 1 */
  best = 0;
  results: Result[] = [];
  /** screams at the wrong time so far */
  early = 0;
  /** set for a moment: the last scream came at the wrong time */
  warned = 0;
  private last: { dt: number; level: number }[] = [];
  private loudFor = 0;
  private rest = 0;
  /** by hand: how loud the scream is that sounds now, and since when */
  private voice: { top: number; t: number } | null = null;
  private pressed = new Set<number>();

  constructor(readonly how: How) {}

  get cue(): Cue {
    const i = drops().findIndex((d) => this.time < d.end);
    if (i < 0) return { kind: 'home' };
    const wait = drops()[i].start - this.time;
    if (wait <= 0) return { kind: 'scream', drop: i };
    const n = Math.ceil(wait / RULES.beat);
    return n <= 3 ? { kind: 'count', drop: i, n: n as 3 | 2 | 1 } : { kind: 'wait', drop: i };
  }
  /** the drop on which a scream would count now, or -1 */
  private get open(): number {
    return drops().findIndex((d) => this.time >= d.start - RULES.before && this.time <= d.end);
  }
  /** true while a scream is too early or too late, and costs points */
  private get wrong(): boolean {
    const D = drops();
    if (this.time < D[0].start - RULES.watch) return false;
    return !D.some((d) => this.time >= d.start - RULES.before && this.time <= d.end + RULES.after) && this.time < D[D.length - 1].end;
  }
  get lost(): number {
    return Math.min(RULES.early.most, this.early * RULES.early.cost);
  }
  get score(): number {
    return Math.max(0, this.results.reduce((n, r) => n + r.points, 0) - this.lost);
  }

  /** By hand: scream now. */
  press(): void {
    if (this.how !== 'hand') return;
    const i = this.open;
    if (i < 0) {
      if (this.wrong) this.blunder();
      return;
    }
    // one breath for each drop
    if (this.pressed.has(i)) return;
    this.pressed.add(i);
    const off = Math.abs(this.time - drops()[i].start);
    const k = clamp((off - RULES.exact) / (RULES.late - RULES.exact), 0, 1);
    this.voice = { top: 1 - k * (1 - RULES.least), t: 0 };
    this.best = this.voice.top;
  }
  private blunder(): void {
    if (this.rest > 0) return;
    this.early += 1;
    this.rest = RULES.early.rest;
    this.warned = RULES.early.rest;
  }

  /** `time`: seconds since the car set off. `heard`: the meter's reading, when there is a microphone. */
  step(dt: number, time: number, heard = 0): void {
    const before = this.time;
    this.time = time;
    this.rest = Math.max(0, this.rest - dt);
    this.warned = Math.max(0, this.warned - dt);
    if (this.how === 'mic') this.level = clamp(heard, 0, 1);
    else {
      const v = this.voice;
      if (v) v.t += dt;
      // up at once, held, and away as the breath runs out
      this.level = v && v.t < RULES.breath ? v.top * Math.min(1, v.t / 0.12) * Math.min(1, (RULES.breath - v.t) / 0.35) : 0;
    }
    if (this.how === 'mic') {
      const i = this.open;
      if (i >= 0) {
        this.last.push({ dt, level: this.level });
        let sum = 0;
        let span = 0;
        for (let k = this.last.length - 1; k >= 0; k--) {
          const s = this.last[k];
          const take = Math.min(s.dt, RULES.window - span);
          sum += take * s.level;
          span += take;
          if (span >= RULES.window - 1e-9) {
            this.last.splice(0, k);
            break;
          }
        }
        this.best = Math.max(this.best, sum / RULES.window);
      } else this.last = [];
      this.loudFor = this.wrong && this.level >= RULES.early.level ? this.loudFor + dt : 0;
      if (this.loudFor >= RULES.early.seconds) {
        this.loudFor = 0;
        this.blunder();
      }
    }
    // the end of a drop: its points
    drops().forEach((d, i) => {
      if (before <= d.end && time > d.end && !this.results.some((r) => r.drop === i)) {
        const loud = Math.round(this.best * 100);
        this.results.push({ drop: i, loud, points: Math.round((d.points * loud * (this.how === 'hand' ? RULES.hand : 1)) / 100) });
        this.best = 0;
      }
    });
  }
}
