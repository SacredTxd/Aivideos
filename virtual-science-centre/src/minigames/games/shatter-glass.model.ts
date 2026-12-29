// Shatter the glass as plain numbers, with nothing drawn and nothing heard: which note is sung, how far the glasses shake,
// when one breaks and what it is worth.
//
// - The note is read off the microphone's signal by comparing the signal with itself a little later: a sung note repeats
//   once in every vibration, so the shortest delay at which it fits itself again is the time of one vibration.
// - A glass answers as in the station (beach-glass.model.ts), only with a broader peak, so that a voice that quivers a
//   little can still hold it. The shaking builds up over about two seconds and dies away again when the note is lost.
// - A sung note also holds a tone of twice its frequency. So whoever cannot reach the note may sing it an octave lower, and
//   that tone shakes the glass a little less.
import { clamp } from '../../core/math';
import { response } from '../../stations/sims/beach/beach-glass.model';
import { decibels } from './scream-meter.model';

export type How = 'mic' | 'hand';

export interface Round {
  name: string;
  /** the natural frequency of the glass to break, and of the one that must stay whole */
  notes: number[];
  /** the names of these notes */
  called: string[];
  water: boolean;
  sharp: number;
  points: number;
}
export const ROUNDS: readonly Round[] = [
  { name: 'An empty glass', notes: [392], called: ['G'], water: false, sharp: 13, points: 300 },
  { name: 'A glass with water', notes: [330], called: ['E'], water: true, sharp: 17, points: 300 },
  { name: 'Two glasses', notes: [440, 523], called: ['A', 'C'], water: false, sharp: 17, points: 400 },
];
export const RULES = {
  /** seconds for each glass; the first ones cost nothing, and at the end this part of the points is left */
  seconds: 45,
  free: 8,
  last: 0.4,
  /** the part of the points for a glass that shook up to its limit and did not break in time */
  tried: 0.3,
  /** a glass breaks when it shakes this far, against a full note held for ever */
  limit: 0.7,
  /** seconds in which the shaking builds up */
  builds: 1.1,
  /** the wrong glass broke */
  wrong: 100,
  /** found by hand and not sung */
  hand: 0.6,
  /** how much of the note an octave lower reaches the glass */
  octave: 0.9,
  /** by hand: the frequencies, the step, and how much the tone quivers */
  low: 220,
  high: 640,
  step: 4,
  quiver: 0.004,
} as const;
export const MAX = ROUNDS.reduce((s, r) => s + r.points, 0);

/** Frequencies a voice can be heard at. */
const VOICE = { low: 85, high: 1000 } as const;
/** The frequency of a sung note, in hertz, or null if there is no clear one. */
export function pitch(samples: Float32Array, rate: number): number | null {
  const long = Math.min(Math.ceil(rate / VOICE.low), samples.length >> 1);
  const short = Math.max(2, Math.floor(rate / VOICE.high));
  const n = samples.length - long;
  let mean = 0;
  for (const v of samples) mean += v;
  mean /= samples.length;
  // how well the signal fits itself `lag` samples later: 1 for a perfect fit
  const fits = new Float32Array(long + 1);
  for (let lag = short; lag <= long; lag++) {
    let [both, a, b] = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const [x, y] = [samples[i] - mean, samples[i + lag] - mean];
      both += x * y;
      a += x * x;
      b += y * y;
    }
    fits[lag] = a + b > 1e-9 ? (2 * both) / (a + b) : 0;
  }
  let best = 0;
  for (let lag = short + 1; lag < long; lag++) best = Math.max(best, fits[lag]);
  if (best < 0.85) return null;
  // the first peak that is nearly as good as the best: later ones are whole numbers of vibrations
  for (let lag = short + 1; lag < long; lag++) {
    const [p, q, r] = [fits[lag - 1], fits[lag], fits[lag + 1]];
    if (q < 0.93 * best || q < p || q < r) continue;
    const bend = p - 2 * q + r;
    return rate / (lag + (bend < 0 ? (0.5 * (p - r)) / bend : 0));
  }
  return null;
}

export interface Heard {
  /** the frequency, or null while nobody sings */
  f: number | null;
  /** how strongly the glass is pushed, 0 to 1: a clear voice of ordinary loudness is enough */
  strength: number;
}
export const SILENCE: Heard = { f: null, strength: 0 };
/** What the microphone hears. `noise` is how loud the room is by itself, in decibels. */
export function listen(samples: Float32Array, rate: number, noise: number): Heard {
  const dB = decibels(samples);
  if (dB < noise + 8 || dB < -58) return SILENCE;
  const f = pitch(samples, rate);
  return f === null ? SILENCE : { f, strength: clamp(0.86 + (dB - noise - 14) / 100, 0.8, 1) };
}

/** how strongly a sound shakes a glass, 0 to 1 */
export const drive = (h: Heard, natural: number, sharp: number, how: How): number => (h.f === null ? 0 : h.strength * Math.max(response(h.f, natural, sharp), how === 'mic' ? RULES.octave * response(2 * h.f, natural, sharp) : 0));

export type Phase = 'sing' | 'broken' | 'late';

export class ShatterModel {
  round = 0;
  phase: Phase = 'sing';
  time = 0;
  /** how far each glass shakes, against the limit */
  shake: number[] = [0];
  broken: boolean[] = [false];
  /** the most the right glass shook in this round */
  best = 0;
  wrong = 0;
  over = false;
  readonly points: number[] = ROUNDS.map(() => 0);
  /** by hand: the frequency of the tone */
  f: number;
  private clock = 0;

  constructor(readonly how: How, private readonly starts: readonly number[] = [0.78, 1.26, 0.8]) {
    this.f = this.first();
    this.fresh();
  }
  private first(): number {
    return Math.round((ROUNDS[this.round].notes[0] * this.starts[this.round]) / RULES.step) * RULES.step;
  }
  get glass(): Round {
    return ROUNDS[this.round];
  }
  private fresh(): void {
    this.shake = this.glass.notes.map(() => 0);
    this.broken = this.glass.notes.map(() => false);
  }
  /** by hand: a higher or a lower tone */
  turn(d: -1 | 1): void {
    if (this.phase === 'sing') this.f = clamp(this.f + d * RULES.step, RULES.low, RULES.high);
  }
  /** by hand the tone sounds all the time and quivers a little, like a voice */
  get tone(): Heard {
    return { f: this.f * (1 + RULES.quiver * Math.sin(this.clock * 17)), strength: 1 };
  }
  get left(): number {
    return Math.max(0, RULES.seconds - this.time);
  }
  /** what the glass is worth now */
  get worth(): number {
    const late = clamp((this.time - RULES.free) / (RULES.seconds - RULES.free), 0, 1);
    return this.pay(this.glass.points * (1 - (1 - RULES.last) * late));
  }
  private pay(points: number): number {
    return Math.max(0, Math.round(points * (this.how === 'hand' ? RULES.hand : 1)) - this.wrong * RULES.wrong);
  }
  /** `waits`: the glass's own note is being played, and the clock stands still. Gives the glass that broke. */
  step(dt: number, heard: Heard, waits = false): number | null {
    this.clock += dt;
    if (this.phase !== 'sing' || this.over) return null;
    if (!waits) this.time += dt;
    const { notes, sharp } = this.glass;
    for (let i = 0; i < notes.length; i++) {
      if (this.broken[i]) continue;
      const to = drive(heard, notes[i], sharp, this.how) / RULES.limit;
      this.shake[i] += (to - this.shake[i]) * (1 - Math.exp(-dt / RULES.builds));
      if (!i) this.best = Math.max(this.best, Math.min(1, this.shake[i]));
      if (this.shake[i] < 1) continue;
      this.broken[i] = true;
      this.shake[i] = 0;
      if (i) this.wrong++;
      else {
        this.points[this.round] = this.worth;
        this.phase = 'broken';
      }
      return i;
    }
    if (this.left <= 0) {
      this.points[this.round] = this.pay(this.glass.points * RULES.tried * this.best);
      this.phase = 'late';
    }
    return null;
  }
  next(): void {
    if (this.phase === 'sing') return;
    if (this.round === ROUNDS.length - 1) {
      this.over = true;
      return;
    }
    this.round++;
    this.phase = 'sing';
    this.time = this.best = this.wrong = 0;
    this.f = this.first();
    this.fresh();
  }
  get score(): number {
    return this.points.reduce((a, b) => a + b, 0);
  }
}
