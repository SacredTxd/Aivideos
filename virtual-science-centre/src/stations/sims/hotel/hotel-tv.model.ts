// A television seen through a strong lens: a picture made of red, green and blue lamps, three knobs, and the colour
// cards to match. The knobs run from 0 (off) to 10 (full) in steps that look about equal to the eye, as the numbers
// in a picture file do. So a lamp at 5 looks about half as bright, but gives out only about a fifth of the light.

export type Lamp = 'red' | 'green' | 'blue';
export const LAMPS: Lamp[] = ['red', 'green', 'blue'];
/** the knobs: red, green, blue, each 0 to 10 */
export type Mix = [number, number, number];
export const FULL = 10;

/** The places in the television's picture, each painted in one flat colour. */
export type Place = 'sky' | 'sun' | 'cloud' | 'sea' | 'sail' | 'hull' | 'palm' | 'sand';
export const PICTURE: Record<Place, { name: string; colour: string; mix: Mix }> = {
  sky: { name: 'the sky', colour: 'dark blue', mix: [0, 2, 6] },
  sun: { name: 'the sun', colour: 'yellow', mix: [10, 10, 0] },
  cloud: { name: 'the cloud', colour: 'white', mix: [10, 10, 10] },
  sea: { name: 'the sea', colour: 'cyan', mix: [0, 9, 9] },
  sail: { name: 'the sail', colour: 'magenta', mix: [10, 0, 10] },
  hull: { name: 'the boat', colour: 'red', mix: [9, 0, 0] },
  palm: { name: 'the palm tree', colour: 'green', mix: [0, 7, 0] },
  sand: { name: 'the beach', colour: 'orange', mix: [10, 5, 0] },
};

/** The colour cards, in the order they are hung on the screen. */
export const CARDS: { name: string; mix: Mix }[] = [
  { name: 'yellow', mix: [10, 10, 0] },
  { name: 'magenta', mix: [10, 0, 10] },
  { name: 'white', mix: [10, 10, 10] },
  { name: 'orange', mix: [10, 5, 0] },
];
/** a knob may be this far from the card's figure and the colours still look the same side by side */
export const NEAR = 1;

/** the three figures of a colour in a picture file, 0 to 255 */
export const signal = (m: Mix): Mix => m.map((v) => Math.round((v / FULL) * 255)) as Mix;
export const css = (m: Mix): string => `rgb(${signal(m).join(', ')})`;
/** the share of a lamp's full light at a setting of its knob (the usual curve of a screen, sRGB) */
export function light(v: number): number {
  const s = v / FULL;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
/** the lamps that are lit in a colour */
export const lit = (m: Mix): Lamp[] => LAMPS.filter((_, i) => m[i] > 0);

/** What a screen counts up to: columns × rows × three lamps. */
export const lampsOn = (columns: number, rows: number): number => columns * rows * 3;
/** wavelength of the light of many remote controls, in nanometres, and the longest that the eye can see well enough to call red */
export const REMOTE_NM = 940;
export const RED_NM = 700;

export type Phase = 'off' | 'lens' | 'mix' | 'done';

export class TvModel {
  phase: Phase = 'off';
  /** what the lens is held over, or null if it is not over the picture */
  under: Place | null = null;
  /** seconds that the lens has been held over the sun */
  private held = 0;
  /** true once the student has seen which lamps make yellow */
  sunSeen = false;
  readonly mix: Mix = [0, 0, 0];
  /** the card on the screen; as many as there are cards when all are matched */
  card = 0;
  /** seconds that the knobs have matched the card */
  private steady = 0;

  /** The remote is pressed: the set comes on. */
  press(): boolean {
    if (this.phase !== 'off') return false;
    this.phase = 'lens';
    return true;
  }
  lens(place: Place | null, dt: number): void {
    this.under = this.phase === 'off' ? null : place;
    if (this.under !== 'sun') this.held = 0;
    else if (!this.sunSeen) {
      this.held += dt;
      if (this.held >= 0.7) this.sunSeen = true;
    }
  }
  get knobsFree(): boolean {
    return this.phase === 'mix' || (this.phase === 'lens' && this.sunSeen);
  }
  /** On to the knobs: the picture gives way to one flat colour. */
  open(): boolean {
    if (this.phase !== 'lens' || !this.sunSeen) return false;
    this.phase = 'mix';
    this.under = null;
    return true;
  }
  /** Turn a knob to a figure from 0 to 10; the first turn opens the mixing. */
  turn(lamp: Lamp, to: number): boolean {
    this.open();
    if (this.phase !== 'mix') return false;
    const i = LAMPS.indexOf(lamp);
    const v = Math.min(FULL, Math.max(0, Math.round(to)));
    if (v === this.mix[i]) return false;
    this.mix[i] = v;
    this.steady = 0;
    return true;
  }
  /** The figure one press of a lamp's button goes on to: 0, 5, 10 and round again. */
  next(lamp: Lamp): number {
    const v = this.mix[LAMPS.indexOf(lamp)];
    return v < 5 ? 5 : v < FULL ? FULL : 0;
  }
  matches(card = CARDS[this.card]): boolean {
    return !!card && this.phase === 'mix' && card.mix.every((v, i) => Math.abs(v - this.mix[i]) <= NEAR);
  }
  /** Time goes by: a match that is left alone for a moment counts. True when a card has just been matched. */
  settle(dt: number, holding: boolean): boolean {
    if (!this.matches() || holding) {
      this.steady = 0;
      return false;
    }
    this.steady += dt;
    if (this.steady < 0.9) return false;
    this.steady = 0;
    this.card++;
    if (this.card >= CARDS.length) this.phase = 'done';
    return true;
  }
  get solved(): boolean {
    return this.phase === 'done';
  }
}
