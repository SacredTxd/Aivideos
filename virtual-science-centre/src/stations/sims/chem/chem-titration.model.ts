// Titration: a model of the burette, the flask and the table of results. Pure numbers, no 3D, so the unit
// tests can check every figure the station shows.
//
// The chemistry: HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l), one mole to one mole. 25.0 cm³ of 0.0800 mol/dm³
// hydrochloric acid holds 0.00200 mol, which needs 20.00 cm³ of 0.100 mol/dm³ sodium hydroxide.
//
// What is simplified, and said to be so on the bench:
//   - the indicator (phenolphthalein) turns with the drop that reaches the end-point: colourless before it,
//     pale pink for the titres 20.00 and 20.05 cm³, a deeper pink beyond;
//   - a drop is 0.05 cm³ and the burette is read to the nearest 0.05 cm³;
//   - the stream from the open tap is faster than a real burette's, so that a titration takes seconds;
//   - "mixed" is how much of the alkali added has been stirred in. Swirling stirs it in quickly; left alone it
//     mixes slowly, and near the end-point the pink where the alkali lands takes longer to fade.
import { TITRATION as T } from '../../data/chem/chem-titration';

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Round to 2 decimal places, halves upwards (20.025 becomes 20.03). */
export const round2 = (v: number): number => Math.round(v * 100 + 1e-7) / 100;

/** A volume as the burette is read: to the nearest 0.05 cm³. */
export const reading = (volume: number): number => round2(Math.round(volume / T.drop + 1e-7) * T.drop);

/** Amount in mol of a solute: n = cV, with c in mol/dm³ and V in cm³. */
export const moles = (conc: number, volumeCm3: number): number => (conc * volumeCm3) / 1000;

/** The volume of sodium hydroxide that exactly neutralises the acid in the flask, in cm³. */
export const END_POINT = round2((moles(T.acidConc, T.acidVolume) / T.alkaliConc) * 1000);

/** Concentration of the acid, in mol/dm³, from a mean titre in cm³. */
export const acidConcentration = (meanTitre: number): number => moles(T.alkaliConc, meanTitre) / (T.acidVolume / 1000);

export type FlaskColour = 'colourless' | 'pale pink' | 'pink';

/** The colour of the flask once `mixed` cm³ of sodium hydroxide has been stirred in. */
export function colourOf(mixed: number): FlaskColour {
  const excess = mixed - END_POINT;
  if (excess < -1e-6) return 'colourless';
  return excess < T.drop * 1.5 - 1e-6 ? 'pale pink' : 'pink';
}

/** How pink the flask is drawn: 0 colourless, about 0.3 at the end-point, 1 when 1 cm³ or more past it. */
export function pinkness(mixed: number): number {
  const excess = mixed - END_POINT;
  if (excess < -1e-6) return 0;
  return clamp(0.3 + excess * 0.7, 0.3, 1);
}

/** What comes out of the burette for a tap opening from 0 (shut) to 1: a stream in cm³/s, or a drop every so many seconds. */
export function flowOf(tap: number): { stream: number; every: number } {
  if (tap < 0.06) return { stream: 0, every: 0 };
  if (tap < 0.4) return { stream: 0, every: 1.2 - ((tap - 0.06) / 0.34) * 0.9 };
  return { stream: 0.25 + ((tap - 0.4) / 0.6) * (T.fullStream - 0.25), every: 0 };
}

export const cm3 = (v: number): string => v.toFixed(2);
/** A number to `n` significant figures, written out in full. */
export const sig = (v: number, n: number): string => v.toPrecision(n);

/** The working from two concordant titres to the concentration of the acid, one line for each step. */
export function working(a: number, b: number): string[] {
  const mean = round2((a + b) / 2);
  const n = moles(T.alkaliConc, mean);
  return [
    `Mean titre = (${cm3(a)} + ${cm3(b)}) ÷ 2 = ${cm3(mean)} cm³`,
    `n(NaOH) = ${sig(T.alkaliConc, 3)} × ${cm3(mean)} ÷ 1000 = ${sig(n, 4)} mol`,
    `HCl and NaOH react 1 : 1, so n(HCl) = ${sig(n, 4)} mol`,
    `c(HCl) = ${sig(n, 4)} ÷ ${sig(T.acidVolume / 1000, 3)} = ${sig(acidConcentration(mean), 3)} mol/dm³`,
  ];
}

export type Verdict = 'rough' | 'accurate' | 'overshot';

export interface Run {
  /** the burette's reading at the end, in cm³; every titration starts from 0.00 */
  final: number;
  titre: number;
  verdict: Verdict;
}

/** how far the card's line may be from the bottom of the meniscus for the reading to count, in cm³ */
export const CARD_TOLERANCE = 0.045;
/** the rim of the meniscus stands this far above its bottom on the magnified scale, in cm³ */
export const MENISCUS = 0.12;

export class TitrationModel {
  /** the tap: 0 shut, 1 fully open */
  tap = 0;
  /** sodium hydroxide run into the flask in this titration, in cm³ */
  added = 0;
  /** how much of it has been stirred in */
  mixed = 0;
  /** how hard the flask is being swirled, 0 to 1 */
  swirl = 0;
  /** where the line of the reading card is, as a burette reading in cm³ */
  card = -0.3;
  runs: Run[] = [];
  /** has this titration's reading been written in the table? */
  recorded = false;
  /** how many lines of the working are shown */
  step = 0;
  /** drops fallen since the start, for the sound of each */
  drops = 0;
  message = '';
  private drip = 0;
  private queued = 0;
  private swirlLeft = 0;

  /** is anything coming out of the burette? */
  get flowing(): boolean {
    return this.tap >= 0.06 || this.queued > 0;
  }

  get colour(): FlaskColour {
    return colourOf(this.mixed);
  }

  /** alkali in the flask that has not been stirred in yet, in cm³ */
  get unmixed(): number {
    return this.added - this.mixed;
  }

  /** The two latest accurate titres, if they agree within 0.10 cm³. */
  get pair(): [number, number] | null {
    const good = this.runs.filter((r) => r.verdict === 'accurate').map((r) => r.titre);
    if (good.length < 2) return null;
    const [a, b] = good.slice(-2);
    return Math.abs(a - b) <= T.concordant + 1e-9 ? [a, b] : null;
  }

  get mean(): number | null {
    const p = this.pair;
    return p ? round2((p[0] + p[1]) / 2) : null;
  }

  /** The concentration of the acid from the student's own titres, in mol/dm³. */
  get result(): number | null {
    const m = this.mean;
    return m === null ? null : acidConcentration(m);
  }

  get lines(): string[] {
    const p = this.pair;
    return p ? working(p[0], p[1]).slice(0, this.step) : [];
  }

  get solved(): boolean {
    return this.step >= 4;
  }

  /** may the tap, the flask and the card still be used in this titration? */
  get open(): boolean {
    return !this.recorded && !this.pair;
  }

  setTap(opening: number): void {
    if (!this.open) return;
    this.tap = clamp(opening, 0, 1);
    if (this.tap < 0.06) this.tap = 0;
  }

  /** A quick flick of the shut tap lets one drop fall. */
  oneDrop(): void {
    if (!this.open || this.tap > 0 || this.added >= T.burette) return;
    this.queued++;
  }

  /** Swirl the flask by hand: `amount` is how far it was moved, in metres. */
  shake(amount: number): void {
    this.swirl = clamp(this.swirl + amount * 6, 0, 1);
  }

  /** Swirl the flask for some seconds (the button). */
  swirlFor(seconds: number): void {
    this.swirlLeft = Math.max(this.swirlLeft, seconds);
  }

  /** Slide the reading card: it stays within sight of the meniscus. */
  moveCard(to: number): void {
    if (this.recorded) return;
    this.card = clamp(to, this.added - 0.45, this.added + 0.45);
  }

  /** Put the card's line on the bottom of the meniscus (the button). */
  alignCard(): void {
    if (!this.recorded) this.card = this.added;
  }

  /** Write the burette's reading in the table. False, with a message, if the titration is not ready to be read. */
  record(): boolean {
    if (!this.open) return false;
    if (this.flowing) {
      this.message = 'Shut the tap before you read the burette.';
      return false;
    }
    if (this.added <= 0) {
      this.message = 'Nothing has been run into the flask yet. Turn the tap of the burette.';
      return false;
    }
    if (this.unmixed > 0.004) {
      this.message = 'Swirl the flask first, to see whether the pink stays.';
      return false;
    }
    if (this.colour === 'colourless') {
      this.message = 'The flask is still colourless: the end-point has not been reached. Add more sodium hydroxide.';
      return false;
    }
    const off = this.card - this.added;
    if (Math.abs(off) > CARD_TOLERANCE) {
      this.message =
        off < 0 && off > -MENISCUS - 0.06
          ? 'The card is at the rim of the meniscus. Read at the bottom of the curve: slide the card down a little.'
          : 'Slide the card until its line just touches the bottom of the meniscus on the magnified scale.';
      return false;
    }
    const final = reading(this.added);
    const pale = this.colour === 'pale pink';
    const verdict: Verdict = pale ? 'accurate' : this.runs.length === 0 ? 'rough' : 'overshot';
    this.runs.push({ final, titre: final, verdict });
    this.recorded = true;
    this.tap = 0;
    if (this.pair) this.message = 'Two titres agree within 0.10 cm³: they are concordant. Now work out the concentration on the screen.';
    else if (verdict === 'accurate') this.message = `Titre ${cm3(final)} cm³, stopped at the first pale pink. Do one more titration to check that it agrees.`;
    else if (verdict === 'rough') this.message = `Rough titre ${cm3(final)} cm³: the flask went past pale pink, so the end-point is a little before this. Next time run in about ${Math.max(1, Math.floor(final) - 3)} cm³ quickly, then add drop by drop.`;
    else this.message = `Titre ${cm3(final)} cm³, but the flask is too pink: this one went past the end-point. Try again, drop by drop near the end.`;
    return true;
  }

  /** Set up the next titration: a fresh 25.0 cm³ of acid with indicator, and the burette refilled to 0.00 cm³. */
  next(): void {
    if (!this.recorded || this.pair) return;
    this.added = 0;
    this.mixed = 0;
    this.tap = 0;
    this.card = -0.3;
    this.drip = 0;
    this.queued = 0;
    this.recorded = false;
    this.message = 'A fresh 25.0 cm³ of acid with phenolphthalein is in the flask, and the burette is refilled to 0.00 cm³.';
  }

  /** Show the next line of the working. */
  showStep(): void {
    if (this.pair && this.step < 4) this.step++;
  }

  update(dt: number): void {
    if (this.swirlLeft > 0) {
      this.swirlLeft -= dt;
      this.swirl = Math.min(1, this.swirl + dt * 5);
    }
    const f = flowOf(this.tap);
    let add = f.stream * dt;
    if (f.every > 0) {
      this.drip += dt;
      if (this.drip >= f.every) {
        this.drip -= f.every;
        add += T.drop;
        this.drops++;
      }
    } else this.drip = 0;
    if (this.queued > 0) {
      add += T.drop * this.queued;
      this.drops += this.queued;
      this.queued = 0;
    }
    if (add > 0 && this.open) {
      const room = T.burette - this.added;
      if (add >= room) {
        add = room;
        this.tap = 0;
      }
      this.added += add;
      // the card is left a little above the meniscus, for the student to slide down
      this.card = this.added - 0.3;
    }
    // stirring in: slowly by itself, a little faster under the stream, quickly when swirled; slower close to the end-point
    const left = END_POINT - this.mixed;
    const slow = left > 1 || left < 0 ? 1 : 0.3 + 0.7 * left;
    const rate = 0.1 + (f.stream > 0 ? 0.8 : 0) + 5 * this.swirl * slow;
    this.mixed += (this.added - this.mixed) * (1 - Math.exp(-rate * dt));
    if (this.added - this.mixed < 0.004) this.mixed = this.added;
    this.swirl *= Math.exp(-dt / 0.45);
  }
}
