// The wave machine: the working. A long spring lies on a table. Its near end is moved by hand, from side to
// side across the table (a transverse wave) or to and fro along the spring (a longitudinal wave), and the
// disturbance travels down the spring at a fixed speed. Each coil only copies, a little later, what the
// hand did: a coil x metres along does now what the hand did x / speed seconds ago.
//
// A model. Both kinds of wave travel at the same speed, 1.0 m/s, whatever the frequency (on a real spring the
// two speeds differ, and both depend on how far the spring is stretched). Nothing is lost on the way, and the
// foam block at the far end takes in the wave completely, so nothing is reflected back.

export const WAVES = {
  /** speed of every wave on the spring, in m/s */
  speed: 1.0,
  /** length of the spring, in m, and the number of coils drawn (5 cm apart at rest) */
  length: 4,
  coils: 81,
  /** the marked coil: the 41st, at the 2.0 m mark */
  marked: 40,
  /** the furthest the hand can move the end, in m: across the table, and along the spring */
  across: 0.2,
  along: 0.04,
  /** the fastest the end can be moved, in m/s: it keeps the picture readable, and the coils from passing one another */
  acrossSpeed: 2,
  alongSpeed: 0.75,
  /** the buttons shake the end at these frequencies, in Hz, and this far to each side, in m */
  slow: 2,
  fast: 4,
  swing: { across: { 2: 0.14, 4: 0.075 }, along: { 2: 0.04, 4: 0.028 } },
  /** how many shakes in a row are timed, and how nearly equal they must be to count as a steady rhythm */
  cycles: 3,
  steady: 0.25,
  /** two frequencies count as different when one is at least this many times the other */
  differ: 1.25,
} as const;

export type Kind = 'across' | 'along';
export const KINDS: readonly Kind[] = ['across', 'along'];

/** speed = frequency x wavelength */
export const speedOf = (frequency: number, wavelength: number): number => frequency * wavelength;
/** wavelength = speed / frequency */
export const wavelengthOf = (speed: number, frequency: number): number => speed / frequency;
/** period = 1 / frequency */
export const periodOf = (frequency: number): number => 1 / frequency;
/** where a coil rests, in m from the hand's end */
export const restOf = (coil: number): number => (coil * WAVES.length) / (WAVES.coils - 1);

/** the model moves on in steps of this many seconds */
const TICK = 1 / 240;
/** a shake counts once the end has gone this far to each side, in m */
const REACH: Record<Kind, number> = { across: 0.03, along: 0.008 };
const LIMIT: Record<Kind, number> = { across: WAVES.acrossSpeed, along: WAVES.alongSpeed };
/** the end eases towards the hand over about this many seconds, so that the jumps of a pointer do not put steps in the spring */
const EASE = 0.03;

export interface Reading {
  kind: Kind;
  /** how many shakes were timed, and how long they took, in s */
  shakes: number;
  seconds: number;
  /** frequency in Hz: the number of complete shakes each second */
  frequency: number;
  /** wavelength in m: the distance along the spring between two successive crests or compressions */
  wavelength: number;
}

export class WaveModel {
  /** seconds since the start */
  time = 0;
  /** what the hand is doing: which way it is shaking, and where it wants the end, in m from its rest place */
  private kind: Kind | null = null;
  private want = 0;
  /** a button's steady shaking, or null while the hand (or nothing) moves the end */
  private auto: { kind: Kind; frequency: 2 | 4; since: number; from: number } | null = null;
  /** where the end is now */
  private readonly end: Record<Kind, number> = { across: 0, along: 0 };
  /** what the end did, one sample each tick, newest at `head` */
  private readonly size = Math.ceil((WAVES.length / WAVES.speed + 0.5) / TICK);
  private readonly past: Record<Kind, Float32Array> = { across: new Float32Array(this.size), along: new Float32Array(this.size) };
  private head = 0;
  private carry = 0;
  /** the times at which the end last passed its rest place on its way out, for the kind being timed */
  private crossings: number[] = [];
  private timing: Kind | null = null;
  private low = false;
  private readonly last: Record<Kind, number> = { across: 0, along: 0 };

  /** which kinds of wave have been made with a steady rhythm */
  readonly made: Record<Kind, boolean> = { across: false, along: false };
  /** the speed found at up to two different frequencies */
  readonly speeds: Reading[] = [];

  get solved(): boolean {
    return this.made.across && this.made.along && this.speeds.length >= 2;
  }

  /** The hand moves the end: which way, and how far from its rest place in m. null lets go. */
  hand(kind: Kind | null, value = 0): void {
    this.auto = null;
    this.kind = kind;
    this.want = kind ? Math.max(-WAVES[kind], Math.min(WAVES[kind], value)) : 0;
  }

  /** A button shakes the end steadily. */
  shake(kind: Kind, frequency: 2 | 4): void {
    this.auto = { kind, frequency, since: this.time, from: this.end[kind] };
    this.kind = kind;
  }

  /** which way the end is being shaken now, if at all */
  get shaking(): Kind | null {
    return this.kind;
  }
  /** the button's shaking, if a button is doing it */
  get byButton(): { kind: Kind; frequency: 2 | 4 } | null {
    return this.auto;
  }
  /** where the hand's end is now, in m from its rest place */
  get endAt(): Readonly<Record<Kind, number>> {
    return this.end;
  }

  /** How far a point of the spring is from its rest place now, in m, across the table or along the spring, x metres from the hand's end. */
  at(x: number, kind: Kind): number {
    const back = Math.max(0, x) / WAVES.speed / TICK;
    const whole = Math.floor(back);
    if (whole + 1 >= this.size) return 0;
    const a = this.past[kind][(this.head - whole + this.size * 2) % this.size];
    const b = this.past[kind][(this.head - whole - 1 + this.size * 2) % this.size];
    return a + (b - a) * (back - whole);
  }

  /** the periods of the last few shakes, newest last */
  private get periods(): number[] {
    const out: number[] = [];
    for (let i = Math.max(1, this.crossings.length - WAVES.cycles); i < this.crossings.length; i++) out.push(this.crossings[i] - this.crossings[i - 1]);
    return out;
  }

  /** The rhythm now: the frequency and the wavelength, once enough shakes in a row have been nearly equal. */
  get reading(): Reading | null {
    const p = this.periods;
    if (!this.timing || p.length < WAVES.cycles) return null;
    if (this.time - this.crossings[this.crossings.length - 1] > Math.max(...p) * 1.6) return null;
    const seconds = p.reduce((a, b) => a + b, 0);
    const mean = seconds / p.length;
    if ((Math.max(...p) - Math.min(...p)) / mean > WAVES.steady) return null;
    // the timed shakes are now on the spring, each a wave's speed x period behind the one before: their
    // mean spacing is the wavelength read off the ruler
    return { kind: this.timing, shakes: p.length, seconds, frequency: p.length / seconds, wavelength: (WAVES.speed * seconds) / p.length };
  }

  /**
   * Where the wave's matching points are now, in m from the hand's end, nearest the hand first: the crests of a
   * transverse wave (the points furthest to the visitor's side), the compressions of a longitudinal wave (where
   * the coils are closest together). A compression is where the end was passing its rest place on the way out;
   * a crest left the hand a quarter of a period after that.
   */
  marks(): number[] {
    if (!this.timing) return [];
    const out: number[] = [];
    const c = this.crossings;
    for (let i = c.length - 1; i >= 0; i--) {
      const period = i + 1 < c.length ? c[i + 1] - c[i] : i > 0 ? c[i] - c[i - 1] : 0;
      if (period <= 0) continue;
      const x = WAVES.speed * (this.time - c[i] - (this.timing === 'across' ? period / 4 : 0));
      if (x >= 0 && x <= WAVES.length) out.push(x);
    }
    return out;
  }

  private tick(): void {
    this.time += TICK;
    for (const k of KINDS) {
      if (this.auto?.kind === k) {
        // a steady shake, eased in from wherever the end was so that the spring gets no sudden kink
        const t = this.time - this.auto.since;
        this.end[k] = WAVES.swing[k][this.auto.frequency] * Math.sin(2 * Math.PI * this.auto.frequency * t) + this.auto.from * Math.exp(-t / 0.12);
      } else {
        const to = !this.auto && this.kind === k ? this.want : 0;
        const most = LIMIT[k] * TICK;
        this.end[k] += Math.max(-most, Math.min(most, ((to - this.end[k]) * TICK) / EASE));
        if (Math.abs(to - this.end[k]) < 1e-5) this.end[k] = to;
      }
    }
    this.head = (this.head + 1) % this.size;
    this.past.across[this.head] = this.end.across;
    this.past.along[this.head] = this.end.along;

    // time the shakes: each time the end passes its rest place on the way out, having first been well to the other side
    const k = this.kind;
    if (k !== this.timing) {
      this.timing = k;
      this.crossings = [];
      this.low = false;
    }
    if (k) {
      const now = this.end[k];
      const before = this.last[k];
      if (now < -REACH[k]) this.low = true;
      if (this.low && before <= 0 && now > 0) {
        // the moment of passing, between this tick and the one before
        const t = this.time - TICK * (now / (now - before));
        if (this.crossings.length && t - this.crossings[this.crossings.length - 1] > 2.5) this.crossings = [];
        this.crossings.push(t);
        if (this.crossings.length > 20) this.crossings.shift();
        this.low = false;
        this.note();
      }
    }
    this.last.across = this.end.across;
    this.last.along = this.end.along;
  }

  /** After each timed shake: record what a steady rhythm has shown. */
  private note(): void {
    const r = this.reading;
    if (!r) return;
    this.made[r.kind] = true;
    const fresh = this.speeds.every((s) => Math.max(s.frequency, r.frequency) / Math.min(s.frequency, r.frequency) >= WAVES.differ);
    if (fresh && this.speeds.length < 2) this.speeds.push(r);
  }

  /** Move on by dt seconds. */
  step(dt: number): void {
    this.carry += Math.min(Math.max(dt, 0), 0.25);
    while (this.carry >= TICK) {
      this.carry -= TICK;
      this.tick();
    }
  }
}
