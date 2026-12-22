// Shells and carbon dioxide: a model of a tank of seawater as carbon dioxide is bubbled through it. Pure
// numbers, no 3D, so the unit tests can check every figure the station shows.
//
// The model:
//   - each stroke of the pump dissolves one dose of carbon dioxide, as much as the seawater held at the start,
//     so after n strokes the water holds (1 + n) times as much;
//   - the pH falls from 8.1 by log10(1 + n): one pH unit for every tenfold rise in dissolved carbon dioxide;
//   - the weak acid reacts with the carbonate dissolved in the water, leaving a fraction 1 ÷ (1 + n) of it;
//   - the water starts with 3.5 times the carbonate below which a shell dissolves. Once less than that is left,
//     the shell loses mass, faster the less carbonate there is.
// The starting pH of about 8.1 is that of the open sea. The size of a dose, the figure of 3.5 and the speed of
// dissolving are choices made for this tank (see SHELLS), not measured facts.
import { SHELLS } from '../../data/ocean/ocean-shells';

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** pH of the tank after `doses` strokes of the pump. */
export const pHAfter = (doses: number): number => SHELLS.seaPH - Math.log10(1 + doses);

/** Fraction of the carbonate dissolved in the seawater at the start that is left after `doses` strokes. */
export const carbonateLeft = (doses: number): number => 1 / (1 + doses);

/** The carbonate left, as a multiple of the least that keeps a shell from dissolving: below 1, the shell dissolves. */
export const supply = (doses: number): number => SHELLS.spare * carbonateLeft(doses);

export const dissolving = (doses: number): boolean => supply(doses) < 1;

/** How fast the shell loses mass, in % of its starting mass each second. */
export const lossRate = (doses: number): number => (dissolving(doses) ? SHELLS.dissolve * (1 - supply(doses)) : 0);

/** Acidic below pH 7, alkaline above, neutral only at pH 7: judged on the reading as the meter shows it, to two decimal places. */
export const nature = (pH: number): 'acidic' | 'neutral' | 'alkaline' => {
  const shown = Math.round(pH * 100);
  return shown < 700 ? 'acidic' : shown > 700 ? 'alkaline' : 'neutral';
};

export const pHText = (pH: number): string => pH.toFixed(2);
export const percentText = (p: number): string => `${p.toFixed(p >= 99.95 || p === Math.round(p) ? 0 : 1)}%`;

export class ShellsModel {
  /** strokes of carbon dioxide sent into the tank */
  doses = 0;
  /** how much of the shell is left, in % of its starting mass */
  left = 100;
  /** where the pump's handle is: 0 fully up, 1 fully down */
  plunger = 0;
  /** 0: pump once. 1: pump until the shell starts to dissolve. 2: watch it dissolve. 3: done. */
  step: 0 | 1 | 2 | 3 = 0;
  /** the pH at which the shell began to dissolve, once it has */
  onset: number | null = null;
  /** what to tell the student now; empty at the very start */
  message = '';
  /** true once the handle has been right up, so the pump holds a dose to push */
  private charged = true;
  private queue = 0;
  private phase = 0;

  get pH(): number {
    return pHAfter(this.doses);
  }

  get carbonate(): number {
    return carbonateLeft(this.doses);
  }

  get empty(): boolean {
    return this.doses >= SHELLS.maxDoses;
  }

  /** true while a button is working the pump */
  get running(): boolean {
    return this.queue > 0;
  }

  get solved(): boolean {
    return this.step === 3;
  }

  /** The hand moved the handle to `p` (0 up, 1 down). A push from the top to the bottom sends one dose. */
  move(p: number): void {
    this.queue = 0;
    this.phase = 0;
    this.place(p);
  }

  /** A button: work the pump `n` times. */
  pump(n: number): void {
    if (this.queue > 0 || this.empty) return;
    this.queue = n;
    this.phase = 0;
  }

  private place(p: number): void {
    this.plunger = clamp(p, 0, 1);
    if (this.plunger <= 0.15) this.charged = true;
    if (this.plunger >= 0.9 && this.charged) {
      this.charged = false;
      this.dose();
    }
  }

  private dose(): void {
    if (this.empty) {
      this.message = 'The gas cylinder is empty. Watch the shell.';
      this.queue = 0;
      return;
    }
    this.doses++;
    if (this.onset === null && dissolving(this.doses)) this.onset = this.pH;
    if (this.step === 0) this.step = 1;
    // the message carries the meter's reading, so it is written afresh at every stroke until the shell goes
    if (this.step === 1) this.message = `pH ${pHText(this.pH)}: the gas formed a weak acid. Pump on, a stroke at a time, until the shell starts to dissolve.`;
  }

  /** Move the model on by `dt` seconds. */
  update(dt: number): void {
    if (dt <= 0) return;
    if (this.queue > 0) {
      const before = this.phase;
      this.phase += dt / SHELLS.strokeSeconds;
      // a long frame must not skip the bottom of the stroke
      if (before < 0.5 && this.phase >= 0.5) this.place(1);
      if (this.phase >= 1) {
        this.phase = 0;
        this.queue = Math.max(0, this.queue - 1);
        this.place(0);
      } else this.place(this.phase < 0.5 ? this.phase * 2 : (1 - this.phase) * 2);
    }
    if (this.step === 3) return;
    this.left = Math.max(SHELLS.goal, this.left - lossRate(this.doses) * dt);
    if (this.step === 1 && this.left <= SHELLS.noticed) {
      this.step = 2;
      this.message = `The shell began to dissolve at pH ${pHText(this.onset ?? this.pH)}. Watch until only ${SHELLS.goal}% of it is left. More gas speeds it up.`;
    }
    if (this.step === 2 && this.left <= SHELLS.goal) {
      this.step = 3;
      this.queue = 0;
      this.message = `A fifth of the shell has dissolved. It began at pH ${pHText(this.onset ?? this.pH)}; the open sea is at about pH ${SHELLS.seaPH}.`;
    }
  }
}
