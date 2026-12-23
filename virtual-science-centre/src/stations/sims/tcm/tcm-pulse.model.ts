// The model behind the pulse table, in plain numbers (no three.js), so that every number it shows can be tested.
//
// The arm belongs to a person whose heart beats 72 times a minute at rest and 132 times a minute after running up
// the stairs (model values). A beat can be felt only over the artery, and how clearly depends on how hard the
// fingers press: a light touch hardly reaches it, medium pressure flattens it a little against the bone and the
// beat is clearest, and hard pressure squeezes it shut.
import { PULSE } from '../../data/tcm/tcm-pulse';

export type Body = 'rest' | 'stairs';
export type Stage = 'feel' | 'count' | 'set' | 'climb' | 'why' | 'done';
export type Press = 'light' | 'medium' | 'hard';
/** what lies under the middle finger */
export type Under = 'artery' | 'bone' | 'tendons' | 'little' | 'hand' | 'muscle' | 'off';
export type Verdict = 'right' | 'count' | 'low' | 'high';

export const PRESSES: Press[] = ['light', 'medium', 'hard'];
/** how far down each pressure is, 0 (touching) to 1 (as hard as it goes) */
export const DEPTH: Record<Press, number> = { light: 0.15, medium: 0.5, hard: 0.85 };

/** What lies under a place on the wrist: `along` in cm from the wrist crease towards the elbow, `across` in cm from the middle towards the thumb. */
export function under(along: number, across: number): Under {
  if (across > PULSE.edge || across < -PULSE.edge || along < -1.6 || along > 9) return 'off';
  if (across > PULSE.artery + PULSE.near) return 'bone';
  if (across < -0.8) return 'little';
  if (across < PULSE.artery - PULSE.near) return 'tendons';
  if (along < PULSE.guan - PULSE.nearAlong) return 'hand';
  if (along > PULSE.guan + PULSE.nearAlong) return 'muscle';
  return 'artery';
}

/** How clearly the beat comes through at a depth of pressing, 0 to 1. Clearest in the middle; shut off when hard. */
export function clearness(depth: number): number {
  const d = Math.max(0, depth) - DEPTH.medium;
  return Math.exp(-((d / (d < 0 ? 0.39 : 0.24)) ** 2));
}

export const pressOf = (depth: number): Press => (depth < 0.325 ? 'light' : depth < 0.675 ? 'medium' : 'hard');

/** beats counted in a number of seconds, as a rate in beats per minute */
export const perMinute = (beats: number, seconds: number): number => (beats * 60) / seconds;
/** beats to one breath */
export const perBreath = (rate: number, breaths: number): number => rate / breaths;

/** The words a physician has for the speed of a pulse. */
export function speedWord(rate: number): 'slow' | 'normal' | 'rapid' {
  return rate < PULSE.slow ? 'slow' : rate > PULSE.rapid ? 'rapid' : 'normal';
}

/** The shape of one beat as the fingertips feel it: a quick rise, and a smaller second bump as the artery springs back. `p` runs from 0 to 1 over the beat. */
export function beatShape(p: number): number {
  const g = (at: number, wide: number) => Math.exp(-(((p - at) / wide) ** 2));
  return Math.min(1, g(0.12, p < 0.12 ? 0.05 : 0.11) + 0.3 * g(0.42, 0.09));
}

export class PulseModel {
  stage: Stage = 'feel';
  body: Body = 'rest';
  /** where the middle finger is; null while the hand is off the wrist */
  place: { along: number; across: number } | null = null;
  depth: number = DEPTH.light;
  /** how far up the stairs, 0 to 1 */
  climbed = 0;
  /** beats since the start, whole number = the start of a beat */
  phase = 0.3;
  /** the stopwatch: waiting for the gap between two beats, running, or stopped */
  clock: { state: 'stopped' | 'armed' | 'running'; t: number; beats: number } = { state: 'stopped', t: 0, beats: 0 };
  /** the number the student sets on the dial, in beats per minute */
  dial: number = PULSE.dial.start;
  /** the rates found so far, in beats per minute */
  found: Record<Body, number | null> = { rest: null, stairs: null };
  /** the reason chosen for the change, once it is right */
  explained = false;

  get rate(): number {
    return PULSE.rest + (PULSE.stairs - PULSE.rest) * this.climbed;
  }
  get window(): number {
    return PULSE.window[this.body];
  }
  /** beats in the counting time at this rate */
  get beatsInWindow(): number {
    return (PULSE[this.body] * this.window) / 60;
  }
  get under(): Under {
    return this.place ? under(this.place.along, this.place.across) : 'off';
  }
  get press(): Press {
    return pressOf(this.depth);
  }
  /** how strongly the beat is felt, 0 (nothing) to 1 at rest and a little over after the stairs */
  get felt(): number {
    if (this.under !== 'artery') return 0;
    return clearness(this.depth) * (1 + (PULSE.stronger - 1) * this.climbed);
  }
  /** clear enough to count */
  get clear(): boolean {
    return this.under === 'artery' && this.press === 'medium';
  }
  /** the push under the fingertips now */
  get push(): number {
    return this.felt * beatShape(this.phase % 1);
  }
  get solved(): boolean {
    return this.stage === 'done';
  }

  /** Start the stopwatch. False if there is no clear beat to count. */
  start(): boolean {
    if (this.stage !== 'feel' || !this.clear) return false;
    this.stage = 'count';
    this.clock = { state: 'armed', t: 0, beats: 0 };
    return true;
  }

  /** Move on by some seconds; returns how many beats began. */
  step(dt: number): number {
    const before = this.phase;
    this.phase += (dt * this.rate) / 60;
    const began = Math.floor(this.phase) - Math.floor(before);
    const c = this.clock;
    if (c.state === 'armed' && Math.floor(this.phase - 0.5) > Math.floor(before - 0.5)) {
      // the hand starts midway between two beats, so the count does not depend on when the key was pressed
      c.state = 'running';
      c.t = (((this.phase - 0.5) % 1) * 60) / this.rate;
      return began;
    }
    if (c.state === 'running') {
      if (!this.clear) {
        // the fingers have lost the beat: start again
        this.clock = { state: 'stopped', t: 0, beats: 0 };
        this.stage = 'feel';
        return began;
      }
      c.t += dt;
      c.beats += began;
      if (c.t >= this.window) {
        c.t = this.window;
        c.state = 'stopped';
        this.stage = 'set';
      }
    }
    return began;
  }

  turn(by: number): void {
    this.dial = Math.min(PULSE.dial.max, Math.max(PULSE.dial.min, Math.round(this.dial + by)));
  }

  /** Is the rate on the dial right? One beat out in the count is allowed. */
  verdict(): Verdict {
    const out = this.dial - PULSE[this.body];
    if (Math.abs(out) <= perMinute(PULSE.tolerance, this.window)) return 'right';
    if (Math.abs(this.dial - this.beatsInWindow) <= PULSE.tolerance) return 'count';
    return out < 0 ? 'low' : 'high';
  }

  /** Check the dial; the rate is written down when it is right. */
  check(): Verdict | null {
    if (this.stage !== 'set') return null;
    const v = this.verdict();
    if (v === 'right') {
      this.found[this.body] = PULSE[this.body];
      this.stage = this.body === 'rest' ? 'climb' : 'why';
    }
    return v;
  }
  /** Count the same pulse again. */
  again(): void {
    if (this.stage === 'set') this.stage = 'feel';
  }

  /** Up the stairs to a height, 0 to 1; it never goes back down. */
  climb(to: number): void {
    if (this.stage !== 'climb') return;
    this.climbed = Math.min(1, Math.max(this.climbed, to));
    if (this.climbed >= 1) {
      this.body = 'stairs';
      this.stage = 'feel';
    }
  }

  /** Give a reason for the change. */
  explain(index: number): boolean {
    if (this.stage !== 'why') return false;
    if (index !== PULSE.reason) return false;
    this.explained = true;
    this.stage = 'done';
    return true;
  }
}
