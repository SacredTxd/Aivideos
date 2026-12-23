// What the singing station works out: the note of a stopped string, the sound wave it sends through the air, and the
// time an echo takes. No three.js here.

/** speed of sound in the camp's warm air, in m/s (about 330 m/s at 0 °C, a little more in warmer air) */
export const SOUND = 340;
/** the picture of the string and of the air runs this many times slower than the real thing */
export const SLOW = 200;

/** the string: 12 marks of 0.11 m, so 1.32 m when nothing presses on it */
export const MARK = 0.11;
export const OPEN = 12;
export const SHORTEST = 5;
/** tuned so that the open string sounds at 110 Hz; frequency × length is then fixed, because the tension and the string stay the same */
export const OPEN_HZ = 110;
export const FULL_LENGTH = MARK * OPEN;
export const lengthAt = (marks: number): number => marks * MARK;
/** Frequency of a string fixed at both ends: it goes up as the length goes down, f = 110 Hz × 1.32 m ÷ length. */
export const frequency = (length: number): number => (OPEN_HZ * FULL_LENGTH) / length;
export const wavelength = (hz: number): number => SOUND / hz;

/** the rock face is this far from the clap boards, in metres (the camp's layout uses the same number) */
export const ROCK = 85;
export const echoTime = (metres: number): number => (2 * metres) / SOUND;
/** distance = speed × time ÷ 2, because the sound goes there and back */
export const echoDistance = (seconds: number): number => (SOUND * seconds) / 2;

/** the three signs to choose from: right, not halved, and speed divided by time */
export const SIGNS = [170, 85, 680] as const;

/** a pluck counts as loud from this share of the furthest pull, and as soft up to the other */
const LOUD = 0.65;
const SOFT = 0.55;
export const loudness = (amp: number): 'loud' | 'soft' | 'medium' => (amp >= LOUD ? 'loud' : amp <= SOFT ? 'soft' : 'medium');

/** how far the sound has to go from the string to the listener, in metres */
export const LISTENER = 4.7;

export class SingingModel {
  /** the marks between the bridge and the finger: 12 for the open string */
  marks = OPEN;
  /** the note in the air now: its frequency, how hard it was plucked (0 to 1), and seconds of real sound since then */
  note: { hz: number; amp: number; marks: number; t: number } | null = null;
  /** what the listener hears */
  heard: { hz: number; amp: number } | null = null;
  soft = false;
  loud = false;
  open = false;
  octave = false;

  /** the clap: seconds since the boards were struck, or null; the timer stops itself when the echo is back */
  clap: number | null = null;
  claps = 0;
  sign: number | null = null;

  get length(): number {
    return lengthAt(this.marks);
  }

  pluck(amp: number): void {
    this.note = { hz: frequency(this.length), amp: Math.max(0.15, Math.min(1, amp)), marks: this.marks, t: 0 };
    this.heard = null;
  }

  /** `dt` in seconds at the exhibit: the string and the air run slowed down, the clap runs in real time */
  step(dt: number): void {
    const n = this.note;
    if (n) {
      n.t += dt / SLOW;
      if (!this.heard && n.t * SOUND >= LISTENER) {
        this.heard = { hz: n.hz, amp: n.amp };
        if (loudness(n.amp) === 'soft') this.soft = true;
        if (loudness(n.amp) === 'loud') this.loud = true;
        if (n.marks === OPEN) this.open = true;
        if (n.marks * 2 === OPEN) this.octave = true;
      }
    }
    if (this.clap !== null) this.clap = Math.min(echoTime(ROCK), this.clap + dt);
  }

  /** the string is done with: heard softly and loudly, open and an octave higher */
  get sung(): boolean {
    return this.open && this.soft && this.loud && this.octave;
  }

  strike(): void {
    this.clap = 0;
    this.claps++;
  }
  /** the echo has come back and the timer has stopped */
  get timed(): boolean {
    return this.clap !== null && this.clap >= echoTime(ROCK);
  }
  hang(metres: number): boolean {
    if (metres !== ROCK) return false;
    this.sign = metres;
    return true;
  }
  get solved(): boolean {
    return this.sung && this.sign === ROCK;
  }
}
