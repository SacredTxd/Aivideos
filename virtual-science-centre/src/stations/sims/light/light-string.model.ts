// The string bench: the working. A steel string runs from a fixed bridge over a bridge that slides, over a
// pulley and down to a hanger with iron discs on it. The part between the two bridges sounds. It moves in one
// loop, with a node at each bridge and an antinode in the middle, so its length is half a wavelength, and
//   f = (1 ÷ 2L) √(T ÷ μ)
// where L is the length, T the tension and μ the mass of each metre of string.
//
// Model values: the strings, the discs and the fork. The bridge and the pulley are taken to be without friction,
// and the string to be perfectly bendy, so the formula holds exactly.

/** gravitational field strength, in N/kg */
export const g = 10;

export type Which = 'thin' | 'thick';

export const STRINGS: Record<Which, { name: string; /** mass of each metre, in kg/m */ perMetre: number; /** diameter, in mm */ diameter: number }> = {
  thin: { name: 'thin string', perMetre: 0.0005, diameter: 0.285 },
  thick: { name: 'thick string', perMetre: 0.002, diameter: 0.57 },
};
/** density of steel, in kg/m³: with it each diameter gives the mass per metre above */
export const STEEL = 7850;

export const BENCH = {
  /** where the sliding bridge can go: the length that sounds, in m */
  shortest: 0.3,
  longest: 0.8,
  /** how far each press of a button slides the bridge, in m */
  step: 0.025,
  /** the mass of one disc, in kg; the hanger's own mass is counted in the first one, which stays on */
  disc: 2,
  discs: 4,
  /** the tuning fork, in Hz */
  fork: 320,
  /** the string is in tune when it is this near to the fork, in Hz */
  near: 1,
  /** the strobe lamp's flashes each second */
  slowest: 50,
  fastest: 700,
  /** each press of a button moves the strobe by this share of an octave */
  strobeStep: 1 / 6,
  /** the string stands still in the flashes when the two rates agree this well */
  still: 0.004,
} as const;

/** the pull on the string, in N, with this many discs on the hanger */
export const tensionOf = (discs: number): number => discs * BENCH.disc * g;

/** f = (1 ÷ 2L) √(T ÷ μ), in Hz, for a length in m, a tension in N and a mass per metre in kg/m */
export const frequency = (length: number, tension: number, perMetre: number): number => Math.sqrt(tension / perMetre) / (2 * length);

/** the length that sounds a wanted note, in m */
export const lengthFor = (f: number, tension: number, perMetre: number): number => Math.sqrt(tension / perMetre) / (2 * f);

/** two notes together swell and fade this many times each second */
export const beats = (a: number, b: number): number => Math.abs(a - b);

/** One way of setting the bench up. */
export interface Setting {
  which: Which;
  discs: number;
  /** in mm, so that equal settings compare equal */
  length: number;
}
export const noteOf = (s: Setting): number => frequency(s.length / 1000, tensionOf(s.discs), STRINGS[s.which].perMetre);

/** what differs between two settings, if it is just one thing */
export function onlyDifference(a: Setting, b: Setting): 'tension' | 'thickness' | 'length' | null {
  const d: ('tension' | 'thickness' | 'length')[] = [];
  if (a.discs !== b.discs) d.push('tension');
  if (a.which !== b.which) d.push('thickness');
  if (a.length !== b.length) d.push('length');
  return d.length === 1 ? d[0] : null;
}

export class StringModel {
  which: Which = 'thin';
  discs = 1;
  /** the length that sounds, in mm */
  length = 800;
  /** the strobe's flashes each second, or 0 while it is off */
  strobe = 0;

  /** the settings whose notes have been heard */
  readonly heard: Setting[] = [];
  /** what has been found to change the note, each with the two notes that showed it: the lower first */
  readonly found = new Map<'tension' | 'thickness' | 'length', [number, number]>();
  /** the string has been made to stand still with one flash for each to and fro */
  frozen = false;
  /** string and fork have sounded together in tune */
  matched = false;

  get setting(): Setting {
    return { which: this.which, discs: this.discs, length: this.length };
  }
  get tension(): number {
    return tensionOf(this.discs);
  }
  get frequency(): number {
    return noteOf(this.setting);
  }
  get solved(): boolean {
    return this.found.size === 3 && this.frozen && this.matched;
  }

  slideTo(metres: number): void {
    this.length = Math.round(1000 * Math.max(BENCH.shortest, Math.min(BENCH.longest, metres)));
  }
  hang(discs: number): void {
    this.discs = Math.max(1, Math.min(BENCH.discs, Math.round(discs)));
  }
  use(which: Which): void {
    this.which = which;
  }

  /** The string is plucked. Compares the note with the last one heard at a setting that differs in one thing only; returns that thing if it is new. */
  pluck(): 'tension' | 'thickness' | 'length' | null {
    const now = this.setting;
    let fresh: 'tension' | 'thickness' | 'length' | null = null;
    for (let i = this.heard.length - 1; i >= 0 && !fresh; i--) {
      const what = onlyDifference(this.heard[i], now);
      if (!what || this.found.has(what)) continue;
      const pair = [noteOf(this.heard[i]), noteOf(now)].sort((a, b) => a - b) as [number, number];
      this.found.set(what, pair);
      fresh = what;
    }
    this.heard.push(now);
    if (this.heard.length > 40) this.heard.shift();
    return fresh;
  }

  /** Set the strobe. Its knob catches on the string's own frequency when it is brought within `catchAt` of it (a share). */
  flash(rate: number, catchAt = 0): void {
    const r = Math.max(BENCH.slowest, Math.min(BENCH.fastest, rate));
    const f = this.frequency;
    this.strobe = Math.abs(r - f) <= catchAt * f ? f : r;
  }
  /** the string stands still in one place in the flashes: one flash for each to and fro */
  get still(): boolean {
    return this.strobe > 0 && Math.abs(this.strobe - this.frequency) <= BENCH.still * this.frequency;
  }
  /** beats each second between the string and the fork */
  get beats(): number {
    return beats(this.frequency, BENCH.fork);
  }
  get inTune(): boolean {
    return this.beats <= BENCH.near;
  }
}

/**
 * How far the string is from its rest line in the light of a flash: 1 is fully up, -1 fully down. The strobe has
 * flashed floor(t × rate) times in t seconds, and what the eye sees is where the string was at the latest flash.
 */
export function atFlash(t: number, rate: number, f: number, before = 0): number {
  const flash = Math.floor(t * rate + 1e-9) - before;
  return Math.cos((2 * Math.PI * f * flash) / rate);
}
