// Radiation: the figures and the rules, with no three.js in sight.
//
// THE COUNTS. A GM tube and counter record counts in one minute. With no source near, the counter still
// records the background radiation: 20 counts in a minute on average. With a source in the holder the
// average counts in a minute, background included, are:
//                nothing in the way   paper   5 mm aluminium   5 cm lead
//   alpha              520              20          20             20
//   beta               420             400          20             20
//   gamma              320             320         300             95
// Paper stops alpha. A few millimetres of aluminium stop beta. Gamma passes through paper and aluminium
// almost unchanged; thick lead reduces it a great deal but does not stop all of it.
//
// RANDOM. Radioactive decay is random, so the count in any one minute is a little above or below the
// average. Each count here is drawn at random about its average (a Poisson count), as a real one is.
//
// HALF-LIFE. The short-lived sample starts at a corrected count rate (background taken off) of 800 counts
// per minute and has a half-life of 30 s: 800, 400, 200 and 100 counts per minute at 0, 30, 60 and 90 s.
//
// What is the model's own, and not the syllabus's:
//   - every count figure in the table above: they are chosen to be read easily. Real figures depend on the
//     source, its distance and the tube. Lead 5 cm thick would cut most real gamma sources down further
//     than the quarter that passes here;
//   - the half-life of 30 s, chosen so that the decay can be watched. The sample is taken to be freshly
//     made each time it is stood in front of the tube;
//   - the bench clock runs 15 times faster than a real one, so a one-minute count takes 4 s;
//   - a source in its lead-lined box adds nothing to the count;
//   - distances and thicknesses on the bench are not to scale. A real alpha source has to be within a few
//     centimetres of the tube's window, because alpha particles travel only a few centimetres in air.

export type Source = 'alpha' | 'beta' | 'gamma';
export const SOURCES: readonly Source[] = ['alpha', 'beta', 'gamma'];
/** what can stand in the holder: one of the three sources, or the short-lived sample */
export type Held = Source | 'short';
export const HELD: readonly Held[] = ['alpha', 'beta', 'gamma', 'short'];
export type Absorber = 'none' | 'paper' | 'aluminium' | 'lead';
export const ABSORBERS: readonly Absorber[] = ['none', 'paper', 'aluminium', 'lead'];
export type Sheet = Exclude<Absorber, 'none'>;
export const SHEETS: readonly Sheet[] = ['paper', 'aluminium', 'lead'];
/** a set-up that has a line in the table of results */
export type Setup = 'background' | `${Source}:${Absorber}`;

export const RAD = {
  /** average background count in one minute */
  background: 20,
  /** average counts in one minute, background included */
  counts: {
    alpha: { none: 520, paper: 20, aluminium: 20, lead: 20 },
    beta: { none: 420, paper: 400, aluminium: 20, lead: 20 },
    gamma: { none: 320, paper: 320, aluminium: 300, lead: 95 },
  } as Record<Source, Record<Absorber, number>>,
  /** seconds counted for one reading */
  minute: 60,
  /** how many times faster than a real clock the bench clock runs */
  speed: 15,
  short: {
    /** corrected count rate at the start, in counts per minute */
    rate0: 800,
    /** half-life, in seconds */
    halfLife: 30,
    /** how long the decay is followed, and how long each point is counted for, in seconds */
    runFor: 120,
    every: 10,
  },
  /** real seconds the graph's cursor has to rest before its reading counts, and how near the right time, in seconds */
  cursorDwell: 0.8,
  cursorSlack: 1.5,
} as const;

/** the absorber that stops each kind of radiation (lead does not stop gamma completely, but nothing thinner comes near) */
export const STOPPED_BY: Record<Source, Sheet> = { alpha: 'paper', beta: 'aluminium', gamma: 'lead' };
export const SHEET_NAME: Record<Sheet, string> = { paper: 'paper', aluminium: '5 mm of aluminium', lead: '5 cm of lead' };
export const NATURE: Record<Source, string> = {
  alpha: 'a helium nucleus: two protons and two neutrons',
  beta: 'a fast-moving electron from the nucleus',
  gamma: 'an electromagnetic wave',
};
/** from the strongest ionising effect to the weakest; penetrating power runs the other way */
export const IONISING: readonly Source[] = ['alpha', 'beta', 'gamma'];
export const PENETRATING: readonly Source[] = ['gamma', 'beta', 'alpha'];

/** Average count in one minute, background included. */
export function expected(source: Source | null, absorber: Absorber): number {
  return source ? RAD.counts[source][absorber] : RAD.background;
}
/** Corrected count: the count with the background taken off. */
export const corrected = (count: number, background: number = RAD.background): number => count - background;
/** The fraction of a source's radiation that gets through an absorber to the tube. */
export function through(source: Source, absorber: Absorber): number {
  return corrected(RAD.counts[source][absorber]) / corrected(RAD.counts[source].none);
}
/** What is left after n half-lives, as a fraction. */
export const remaining = (halfLives: number): number => Math.pow(0.5, halfLives);
/** Corrected count rate of a sample after a time t. */
export const decayed = (rate0: number, halfLife: number, t: number): number => rate0 * remaining(t / halfLife);
/** The short-lived sample's corrected count rate, in counts per minute, t seconds after it is put in place. */
export const shortRate = (t: number): number => decayed(RAD.short.rate0, RAD.short.halfLife, t);
export const setupOf = (source: Source | null, absorber: Absorber): Setup => (source ? `${source}:${absorber}` : 'background');

/** A count drawn at random about its average, as a real count is (a Poisson count). */
export function poisson(mean: number, rng: () => number): number {
  if (mean <= 0) return 0;
  if (mean > 30) {
    // far from zero a Poisson count is close to a normal one with the same mean and spread
    const u = Math.max(1e-12, rng());
    const normal = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
    return Math.max(0, Math.round(mean + Math.sqrt(mean) * normal));
  }
  const limit = Math.exp(-mean);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rng();
  } while (p > limit);
  return k - 1;
}

export type RadEvent = 'minute' | 'point' | 'run-done' | 'halving';
export interface Point {
  /** the middle of the ten seconds it was counted over, in seconds */
  t: number;
  /** corrected count rate, in counts per minute */
  rate: number;
}

export class RadModel {
  /** what stands in the holder in front of the tube */
  holder: Held | null = null;
  /** what is in the slot between the holder and the tube */
  absorber: Absorber = 'none';
  /** seconds into the minute being counted, and the counts so far */
  clock = 0;
  count = 0;
  /** the last full minute */
  last: { setup: Setup; count: number } | null = null;
  /** the latest full-minute count for each set-up tried */
  readonly table: Partial<Record<Setup, number>> = {};
  /** the short-lived sample's decay: seconds since it was put in place, and the points plotted so far */
  run: { t: number; points: Point[]; done: boolean } | null = null;
  /** where the graph's cursor is, in seconds */
  cursor = 0;
  /** which halvings the cursor has read off the graph: 1 for 30 s, 2 for 60 s, 3 for 90 s */
  readonly found = new Set<number>();
  private rest = 0;
  private interval = 0;
  private inInterval = 0;

  constructor(private rng: () => number = Math.random) {}

  /** Stand a source (or nothing) in the holder. A change starts the minute again. */
  place(held: Held | null): void {
    if (held === this.holder) return;
    this.holder = held;
    this.restart();
  }

  /** Slide an absorber (or nothing) into the slot. A change starts the minute again. */
  slide(absorber: Absorber): void {
    if (absorber === this.absorber) return;
    this.absorber = absorber;
    this.restart();
  }

  private restart(): void {
    this.clock = 0;
    this.count = 0;
    this.interval = 0;
    this.inInterval = 0;
    // the decay is followed with nothing in the way; a fresh sample starts a fresh graph
    if (this.holder === 'short' && this.absorber === 'none') {
      this.run = { t: 0, points: [], done: false };
    } else if (this.run && !this.run.done) this.run = null;
  }

  /** the decay is being followed now */
  get following(): boolean {
    return this.holder === 'short' && this.absorber === 'none' && this.run !== null && !this.run.done;
  }

  /** Average count rate at the tube now, in counts per minute. */
  get rate(): number {
    if (this.holder === 'short') return RAD.background + (this.absorber === 'none' && this.run ? shortRate(this.run.t) : 0);
    return expected(this.holder, this.absorber);
  }

  get setup(): Setup | null {
    return this.holder === 'short' ? null : setupOf(this.holder, this.absorber);
  }

  /** Move the cursor along the graph's time axis. */
  setCursor(t: number): void {
    const to = Math.max(0, Math.min(RAD.short.runFor, t));
    if (to !== this.cursor) this.rest = 0;
    this.cursor = to;
  }

  /** the smooth curve's reading at the cursor, in counts per minute */
  get cursorRate(): number {
    return shortRate(this.cursor);
  }

  get graphReady(): boolean {
    return this.run !== null && this.run.done;
  }

  get backgroundDone(): boolean {
    return this.table.background !== undefined;
  }

  /** A source is matched once it has been counted with nothing in the way and behind the absorber that stops it. */
  matched(source: Source): boolean {
    return this.table[`${source}:none`] !== undefined && this.table[`${source}:${STOPPED_BY[source]}`] !== undefined;
  }

  get halfLifeDone(): boolean {
    return this.found.has(1) && this.found.has(2);
  }

  get solved(): boolean {
    return this.backgroundDone && SOURCES.every((s) => this.matched(s)) && this.halfLifeDone;
  }

  /** Move time on by dt real seconds. Says how many counts the tube has just recorded, and what has happened. */
  step(dt: number): { counts: number; events: RadEvent[] } {
    const events: RadEvent[] = [];
    let counts = 0;
    let left = dt * RAD.speed;
    // time is taken in pieces that end exactly on the minute, or on the end of a ten-second count
    while (left > 1e-9) {
      const run = this.run;
      if (this.following && run) {
        const piece = Math.min(left, RAD.short.every - this.interval);
        // the average rate over this piece: the rate at its middle
        const n = poisson(((RAD.background + shortRate(run.t + piece / 2)) * piece) / 60, this.rng);
        run.t += piece;
        this.interval += piece;
        this.inInterval += n;
        counts += n;
        left -= piece;
        if (this.interval >= RAD.short.every - 1e-9) {
          // counts in ten seconds, as a rate per minute, with the background taken off
          const perMinute = (this.inInterval * 60) / RAD.short.every;
          run.points.push({ t: run.points.length * RAD.short.every + RAD.short.every / 2, rate: corrected(perMinute) });
          this.interval = 0;
          this.inInterval = 0;
          events.push('point');
          if (run.points.length * RAD.short.every >= RAD.short.runFor) {
            run.done = true;
            events.push('run-done');
          }
        }
      } else if (this.holder === 'short') {
        // the sample goes on decaying, but nothing more is plotted
        counts += poisson((this.rate * left) / 60, this.rng);
        if (run && this.absorber === 'none') run.t += left;
        left = 0;
      } else {
        const piece = Math.min(left, RAD.minute - this.clock);
        const n = poisson((this.rate * piece) / 60, this.rng);
        this.clock += piece;
        this.count += n;
        counts += n;
        left -= piece;
        if (this.clock >= RAD.minute - 1e-9) {
          const setup = setupOf(this.holder, this.absorber);
          this.table[setup] = this.count;
          this.last = { setup, count: this.count };
          this.clock = 0;
          this.count = 0;
          events.push('minute');
        }
      }
    }
    // the cursor, once the curve is drawn: resting on a halving reads it off
    if (this.graphReady) {
      const before = this.rest;
      this.rest += dt;
      if (before < RAD.cursorDwell && this.rest >= RAD.cursorDwell) {
        const n = Math.round(this.cursor / RAD.short.halfLife);
        if (n >= 1 && n <= 3 && Math.abs(this.cursor - n * RAD.short.halfLife) <= RAD.cursorSlack && !this.found.has(n)) {
          this.found.add(n);
          events.push('halving');
        }
      }
    }
    return { counts, events };
  }
}
