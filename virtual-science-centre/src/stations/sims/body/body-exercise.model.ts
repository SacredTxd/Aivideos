// The exercise machine's model. No drawing here: only how the model pulse, breathing rate and lactic acid
// answer the crank, and how they recover. Every value is a model value (see EXERCISE in the data file).
import { EXERCISE } from '../../data/body/body-exercise';

export type Level = 'rest' | 'gentle' | 'sprint';
export const TARGET: Record<Level, number> = { rest: EXERCISE.rest, gentle: EXERCISE.gentle, sprint: EXERCISE.sprint };

/** pulse rate from a count: beats in so many seconds, as beats per minute */
export const beatsPerMinute = (beats: number, seconds: number): number => (beats * 60) / seconds;
/** the beats the sensor counts in the counting time at the resting pulse */
export const RESTING_COUNT = (EXERCISE.rest * EXERCISE.countSeconds) / 60;

export const levelOf = (pace: number): Level => (pace >= EXERCISE.sprintPace ? 'sprint' : pace >= EXERCISE.gentlePace ? 'gentle' : 'rest');

/** Breathing rate goes with the pulse: straight lines through the resting, gentle and sprint values. */
export function breathingAt(pulse: number): number {
  const b = EXERCISE.breathing;
  if (pulse <= EXERCISE.rest) return b.rest;
  if (pulse <= EXERCISE.gentle) return b.rest + ((pulse - EXERCISE.rest) / (EXERCISE.gentle - EXERCISE.rest)) * (b.gentle - b.rest);
  if (pulse >= EXERCISE.sprint) return b.sprint;
  return b.gentle + ((pulse - EXERCISE.gentle) / (EXERCISE.sprint - EXERCISE.gentle)) * (b.sprint - b.gentle);
}

/** how fast the pulse falls with no lactic acid to remove, in beats per minute each minute */
const FALL = (EXERCISE.gentle - EXERCISE.rest) / EXERCISE.gentleRecovery;
/** the extra minutes of recovery that a full load of lactic acid adds */
const DEBT = EXERCISE.sprintRecovery - (EXERCISE.sprint - EXERCISE.rest) / FALL;

/**
 * Minutes for the pulse to come back to resting. With no lactic acid it falls at a steady rate; lactic acid
 * (0 to 1, where 1 is the level that causes fatigue) adds time, because extra oxygen is needed to remove it.
 */
export function recoveryMinutes(pulse: number, lactic: number): number {
  return Math.max(0, pulse - EXERCISE.rest) / FALL + DEBT * lactic;
}

/** The count of the resting pulse: taps of the key in a fixed time. */
export class PulseCount {
  running = false;
  elapsed = 0;
  taps = 0;
  /** the last finished count */
  result: number | null = null;

  /** A tap counts one beat; the first tap starts the time. */
  tap(): void {
    if (!this.running) {
      this.running = true;
      this.elapsed = 0;
      this.taps = 0;
      this.result = null;
    }
    this.taps += 1;
  }

  /** True on the step that ends the count. */
  step(seconds: number): boolean {
    if (!this.running) return false;
    this.elapsed += seconds;
    if (this.elapsed < EXERCISE.countSeconds - 1e-9) return false;
    this.elapsed = EXERCISE.countSeconds;
    this.running = false;
    this.result = this.taps;
    return true;
  }

  /** close enough to what the sensor counted? */
  get accepted(): boolean {
    return this.result !== null && Math.abs(this.result - RESTING_COUNT) <= EXERCISE.tolerance;
  }
}

export class ExerciseModel {
  /** the accepted count of the resting pulse, in beats in the counting time; null until it is measured */
  counted: number | null = null;
  mode: 'ready' | 'exercising' | 'recovering' = 'ready';
  pulse: number = EXERCISE.rest;
  /** lactic acid in the muscles, 0 to 1, where 1 is the level that causes fatigue */
  lactic = 0;
  /** the machine's clock, in its own minutes; it runs only during exercise and recovery */
  minutes = 0;
  level: Level = 'rest';
  /** minutes of gentle exercise in this bout */
  gentleTime = 0;
  fatigued = false;
  /** this recovery: how long it will take, and how far through it is */
  recoveryNeeded = 0;
  recoveryClock = 0;
  /** measured recoveries, in minutes: after a fair bout of gentle exercise, and after a sprint to fatigue */
  gentleRecovery: number | null = null;
  sprintRecovery: number | null = null;
  private stopped = 0;
  private fall = 0;
  private clearing = 0;

  get breathing(): number {
    return breathingAt(this.pulse);
  }
  /** the crank does nothing before the resting pulse is measured, and is stiff during recovery */
  get locked(): 'count' | 'recovering' | null {
    if (this.counted === null) return 'count';
    return this.mode === 'recovering' ? 'recovering' : null;
  }
  get gentleEnough(): boolean {
    return this.gentleTime >= EXERCISE.gentleMinutes - 1e-9;
  }

  setCount(beats: number): void {
    this.counted = beats;
  }

  /** Move on by real seconds, with the crank turning at `pace` turns per second. */
  step(seconds: number, pace: number): void {
    if (this.counted === null) return;
    const m = seconds / EXERCISE.secondsPerMinute;
    if (this.mode === 'recovering') {
      this.level = 'rest';
      this.minutes += m;
      this.recoveryClock += m;
      this.pulse = Math.max(EXERCISE.rest, this.pulse - this.fall * m);
      this.lactic = Math.max(0, this.lactic - this.clearing * m);
      if (this.recoveryClock >= this.recoveryNeeded - 1e-9) {
        this.pulse = EXERCISE.rest;
        this.lactic = 0;
        this.mode = 'ready';
        if (this.fatigued) this.sprintRecovery = this.recoveryNeeded;
        else if (this.gentleEnough && this.clearing === 0) this.gentleRecovery = this.recoveryNeeded;
      }
      return;
    }
    this.level = levelOf(pace);
    if (this.mode === 'ready') {
      if (this.level === 'rest') return;
      this.mode = 'exercising';
      this.gentleTime = 0;
      this.lactic = 0;
      this.fatigued = false;
      this.stopped = 0;
    }
    this.minutes += m;
    const target = TARGET[this.level];
    if (this.pulse < target) this.pulse = Math.min(target, this.pulse + EXERCISE.rise * m);
    // when the hand has only just stopped, the pulse holds until the recovery is timed from its start
    else if (this.pulse > target && this.level !== 'rest') this.pulse = Math.max(target, this.pulse - FALL * m);
    if (this.level === 'sprint') {
      // aerobic respiration cannot release energy fast enough: anaerobic respiration adds to it
      this.lactic = Math.min(1, this.lactic + m / EXERCISE.fatigueAfter);
      if (this.lactic >= 1 - 1e-9) {
        this.lactic = 1;
        this.fatigued = true;
        this.recover();
        return;
      }
    } else if (this.level === 'gentle') this.gentleTime += m;
    if (this.level === 'rest') {
      this.stopped += seconds;
      if (this.stopped > 0.6) this.recover();
    } else this.stopped = 0;
  }

  private recover(): void {
    this.mode = 'recovering';
    this.level = 'rest';
    this.recoveryNeeded = recoveryMinutes(this.pulse, this.lactic);
    this.recoveryClock = 0;
    if (this.recoveryNeeded <= 0) {
      this.fall = 0;
      this.clearing = 0;
      return;
    }
    this.fall = (this.pulse - EXERCISE.rest) / this.recoveryNeeded;
    this.clearing = this.lactic / this.recoveryNeeded;
  }

  /** 0 count the resting pulse, 1 gentle exercise, 2 its recovery, 3 sprint, 4 its recovery, 5 done */
  get stage(): number {
    if (this.counted === null) return 0;
    if (this.mode === 'recovering') return this.clearing > 0 ? 4 : 2;
    if (this.gentleRecovery === null) return 1;
    return this.sprintRecovery === null ? 3 : 5;
  }

  get solved(): boolean {
    return this.counted !== null && this.gentleRecovery !== null && this.sprintRecovery !== null && this.mode === 'ready';
  }
}
