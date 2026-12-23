// Sound scope: the working. A sonometer (one stretched string over two bridges) is plucked beside a
// microphone, and an oscilloscope draws the microphone's signal against time.
//
// The string: at the same tension its frequency is inversely proportional to its vibrating length, the
// length between the two bridges. This string sounds 250 Hz when that length is 0.80 m, so
// frequency × length = 200 Hz m at every length.
// The screen: 10 divisions across at 1.0 ms per division, so one sweep lasts 10 ms. The period T of a note
// is the time of one complete wave, read in divisions, and its frequency is f = 1 ÷ T.
// Loudness: the further the string is pulled aside before it is let go, the larger the amplitude of its
// vibration, the louder the note and the taller the trace.
//
// A model: the string gives a pure note (a real plucked string adds overtones to it), the height of the
// trace is in proportion to the pull, the note dies away by halving at a steady rate, and a pull of up to
// 12 cm is far more than a real string of this length would take.

export const STRING = {
  /** the vibrating length that sounds `frequency`, in m and Hz */
  length: 0.8,
  frequency: 250,
  /** the sliding bridge moves between these vibrating lengths, in steps of `step` m; a button moves it by `button` */
  shortest: 0.3,
  longest: 1.0,
  step: 0.02,
  button: 0.1,
  /** the furthest the string can be pulled aside, in cm; a pull smaller than `least` makes no note */
  maxPull: 12,
  least: 1,
  /** a pull up to `softTo` cm counts as a soft pluck, one from `loudFrom` cm as a loud one */
  softTo: 4,
  loudFrom: 8,
  /** the pulls the buttons make, in cm */
  soft: 3,
  middle: 6,
  loud: 10,
  /** the amplitude of a note halves every `half` seconds; it is over when it is below `silent` of what it was */
  half: 0.8,
  silent: 0.02,
} as const;

export const SCOPE = {
  /** the screen: divisions across and up, and the time one division across stands for, in ms */
  divisions: 10,
  rows: 6,
  msPerDivision: 1.0,
  /** a pull of this many cm gives a trace one division high */
  cmPerDivision: 5,
  /** the marker moves in steps of `step` divisions between `first` and `last`; a button moves it by `button` */
  step: 0.1,
  button: 0.5,
  first: 0.5,
  last: 9.5,
  start: 1.0,
  /** a reading counts when the marker is within this of one complete wave, in divisions */
  within: 0.05,
} as const;

/** The mystery note: its trace is dashed on the screen once two frequencies have been found. */
export const MYSTERY = {
  frequency: 400,
  /** the pull that made it, in cm, and how close the student's pull must come */
  pull: 6,
  within: 1,
} as const;

/** Sound in air, and the range of human hearing. */
export const SOUND = {
  /** m/s: about this in air at room temperature (it changes with the temperature) */
  speed: 330,
  lowest: 20,
  highest: 20000,
} as const;

const round = (v: number, places: number): number => {
  const k = 10 ** places;
  return Math.round(v * k) / k;
};

/** f × L is the same at every length when the tension stays the same: the frequency of a vibrating length, in Hz. */
export const frequencyOf = (length: number): number => (STRING.frequency * STRING.length) / length;
/** ...and the vibrating length that gives a frequency, in m. */
export const lengthFor = (frequency: number): number => (STRING.frequency * STRING.length) / frequency;
/** The period of a note in milliseconds: T = 1 ÷ f. */
export const periodMs = (frequency: number): number => 1000 / frequency;
/** How many divisions one complete wave takes on the screen. */
export const divisionsOf = (frequency: number): number => periodMs(frequency) / SCOPE.msPerDivision;
/** The frequency of a note from its period in milliseconds: f = 1 ÷ T, with T in seconds. */
export const frequencyFrom = (ms: number): number => 1 / (ms / 1000);
/** The wavelength of a sound in air, in m: v = f λ, so λ = v ÷ f. */
export const wavelengthOf = (frequency: number): number => SOUND.speed / frequency;
/** How high the trace of a pluck reaches, in divisions. */
export const heightOf = (pull: number): number => pull / SCOPE.cmPerDivision;
/** What is left of a note's amplitude `age` seconds after the string was let go, from 1 down to 0. */
export const fading = (age: number): number => {
  const left = 0.5 ** (age / STRING.half);
  return left < STRING.silent ? 0 : left;
};
/**
 * The trace: the displacement the screen shows, in divisions, `ms` milliseconds after the sweep starts, for a
 * note of this frequency whose trace is `height` divisions high. The sweep starts as the trace crosses the
 * middle line on its way up.
 */
export const traceAt = (frequency: number, height: number, ms: number): number => height * Math.sin((2 * Math.PI * frequency * ms) / 1000);

export type Loudness = 'soft' | 'middle' | 'loud';
export const loudnessOf = (pull: number): Loudness => (pull <= STRING.softTo ? 'soft' : pull >= STRING.loudFrom ? 'loud' : 'middle');

export interface Note {
  /** the vibrating length it was plucked at, in m, and how far the string was pulled, in cm */
  length: number;
  pull: number;
  frequency: number;
  /** seconds since the string was let go */
  age: number;
}

export interface Reading {
  length: number;
  /** the period read from the screen, in ms, and the frequency worked out from it, in Hz */
  period: number;
  frequency: number;
}

/** One line of working, as the board shows it. */
export const working = (r: Reading): string => `f = 1 ÷ T = 1 ÷ ${(r.period / 1000).toFixed(4)} s = ${Math.round(r.frequency)} Hz`;

export type Plucked = 'none' | Loudness;
export type Noted = 'right' | 'again' | 'no-trace' | 'half' | 'two' | 'short' | 'long';
/** how a pluck compares with the mystery note */
export type Match = 'matched' | 'higher' | 'lower' | 'softer' | 'louder';

/** The state of the station. */
export class ScopeModel {
  /** the vibrating length, in m */
  length: number = STRING.length;
  /** how far the string is being held aside, in cm (up is positive); 0 when it is not held */
  pull = 0;
  /** the last note plucked: its trace stays on the screen until the next pluck or until the bridge is moved */
  note: Note | null = null;
  /** where the screen's marker stands, in divisions from the left edge */
  marker: number = SCOPE.start;
  /** a soft pluck and a loud pluck have been made */
  soft = false;
  loud = false;
  /** periods read from the screen, one for each length, in the order they were noted */
  readings: Reading[] = [];
  matched = false;
  /** how the last pluck compared with the mystery note, once that is on the screen */
  compare: Match | null = null;

  /** the frequency the string sounds at its present length */
  get frequency(): number {
    return frequencyOf(this.length);
  }

  /** Slide the bridge: touching it stops the string, so the note and its trace go. */
  slide(length: number): void {
    const l = round(Math.round(Math.max(STRING.shortest, Math.min(STRING.longest, length)) / STRING.step) * STRING.step, 2);
    if (l === this.length) return;
    this.length = l;
    this.note = null;
    this.pull = 0;
  }

  /** Hold the string aside by this many cm. */
  hold(pull: number): void {
    this.pull = Math.max(-STRING.maxPull, Math.min(STRING.maxPull, pull));
    if (Math.abs(this.pull) >= STRING.least) this.note = null;
  }

  /** Let the string go. */
  release(): Plucked {
    const pull = round(Math.abs(this.pull), 1);
    this.pull = 0;
    if (pull < STRING.least) return 'none';
    this.note = { length: this.length, pull, frequency: this.frequency, age: 0 };
    const how = loudnessOf(pull);
    if (how === 'soft') this.soft = true;
    if (how === 'loud') this.loud = true;
    if (this.found && !this.matched) {
      const off = this.frequency - MYSTERY.frequency;
      if (off > 0.5) this.compare = 'higher';
      else if (off < -0.5) this.compare = 'lower';
      else if (pull < MYSTERY.pull - MYSTERY.within) this.compare = 'softer';
      else if (pull > MYSTERY.pull + MYSTERY.within) this.compare = 'louder';
      else {
        this.compare = 'matched';
        this.matched = true;
      }
    } else this.compare = null;
    return how;
  }

  /** A pluck in one go: pull the string this far and let go. */
  pluck(pull: number): Plucked {
    this.hold(pull);
    return this.release();
  }

  step(dt: number): void {
    if (this.note) this.note.age += dt;
  }

  /** what is left of the note that is sounding, from 1 down to 0 */
  get level(): number {
    return this.note ? fading(this.note.age) : 0;
  }

  /** Move the marker: it settles on a tenth of a division. */
  mark(divisions: number): void {
    this.marker = round(Math.round(Math.max(SCOPE.first, Math.min(SCOPE.last, divisions)) / SCOPE.step) * SCOPE.step, 1);
  }

  /** the time from the left edge of the screen to the marker, in ms */
  get markerMs(): number {
    return round(this.marker * SCOPE.msPerDivision, 1);
  }

  /** Note the period: the marker should stand at the end of the first complete wave of the trace on the screen. */
  read(): Noted {
    if (!this.note) return 'no-trace';
    const one = divisionsOf(this.note.frequency);
    const off = this.marker - one;
    if (Math.abs(off) <= SCOPE.within) {
      if (this.readings.some((r) => r.length === this.note!.length)) return 'again';
      this.readings.push({ length: this.note.length, period: this.markerMs, frequency: frequencyFrom(this.markerMs) });
      return 'right';
    }
    if (Math.abs(this.marker - one / 2) <= SCOPE.within) return 'half';
    if (Math.abs(this.marker - one * 2) <= SCOPE.within) return 'two';
    return off < 0 ? 'short' : 'long';
  }

  /** loud and soft have been compared */
  get compared(): boolean {
    return this.soft && this.loud;
  }

  /** two frequencies have been found, at two lengths */
  get found(): boolean {
    return this.readings.length >= 2;
  }

  get solved(): boolean {
    return this.compared && this.found && this.matched;
  }
}
