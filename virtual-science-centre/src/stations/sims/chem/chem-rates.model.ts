// Rates of reaction: a model of the flask, the gas syringe and the chart of runs. Pure numbers, no 3D, so the
// unit tests can check every figure the station shows.
//
// The chemistry: CaCO₃(s) + 2HCl(aq) → CaCl₂(aq) + H₂O(l) + CO₂(g).
//   Mr of CaCO₃ = 40 + 12 + 3 × 16 = 100, so 0.50 g is 0.0050 mol and gives 0.0050 mol of CO₂:
//   0.0050 × 24 dm³/mol = 0.12 dm³ = 120 cm³ at room temperature and pressure. 0.25 g gives 60 cm³.
//   0.0050 mol of CaCO₃ needs 0.010 mol of HCl. 50 cm³ of 1.0 mol/dm³ acid holds 0.050 mol (0.10 mol at
//   2.0 mol/dm³), so the acid is always in excess and the marble is the limiting reactant.
//
// What is a model, and said to be so on the bench:
//   - the curve is V = Vmax × (1 − e^(−kt)): a model curve of the right shape (steepest at the start, levelling
//     off), not measured data;
//   - k for the base run (large chips, 1.0 mol/dm³, 25 °C) is chosen so that the curve is within 1 cm³ of 120 cm³
//     at 120 s: k = ln 120 ÷ 120 ≈ 0.0399 per second;
//   - powder, 2.0 mol/dm³ acid and 45 °C each double k: a round figure of the model's own;
//   - the bench calls a reaction over when it is that same fraction complete (119 parts in 120), and from then
//     on shows the final volume;
//   - gas volumes are worked at r.t.p. (24 dm³/mol): the small extra volume of the warm gas from the 45 °C run
//     is ignored;
//   - the acid is taken to be at the bath's temperature as soon as the flask stands in the bath;
//   - the stop-clock runs 10 times as fast as real time.
import { RATES as R } from '../../data/chem/chem-rates';

export type Size = 'chips' | 'powder';
export type Place = 'stand' | 'bath';
/** the three things that change the rate */
export type Factor = 'size' | 'conc' | 'temp';
/** everything that can differ between two runs */
export type Variable = Factor | 'mass';

export interface Setup {
  size: Size;
  /** concentration of the acid, in mol/dm³ */
  conc: number;
  /** temperature, in °C */
  temp: number;
  /** mass of marble, in g */
  mass: number;
}

/** A finished run, as the chart keeps it. */
export interface Run {
  n: number;
  setup: Setup;
  /** rate constant of the model curve, per second */
  k: number;
  /** when the reaction was over, in s */
  over: number;
  /** final volume of gas, in cm³ */
  final: number;
  /** which of the chart's colours its curve is drawn in */
  colour: number;
}

const tidy = (v: number): number => Math.round(v * 1e9) / 1e9;

/** Relative formula mass of calcium carbonate, CaCO₃. */
export const MR = R.ar.Ca + R.ar.C + 3 * R.ar.O;

/** Amount of calcium carbonate in `mass` g, in mol. One mole of it gives one mole of carbon dioxide. */
export const molesOfMarble = (mass: number): number => tidy(mass / MR);

/** Volume of carbon dioxide from `mass` g of marble with excess acid, in cm³ at r.t.p. */
export const finalVolume = (mass: number): number => tidy(molesOfMarble(mass) * R.molarVolume * 1000);

/** Amount of HCl in the 50 cm³ of acid poured in, in mol: n = cV. */
export const acidPresent = (conc: number): number => tidy((conc * R.acidVolume) / 1000);

/** Amount of HCl that `mass` g of marble reacts with, in mol: two moles for each mole of CaCO₃. */
export const acidNeeded = (mass: number): number => tidy(2 * molesOfMarble(mass));

export const inExcess = (conc: number, mass: number): boolean => acidPresent(conc) > acidNeeded(mass);

/** Rate constant of the base run, per second: within 1 cm³ of 120 cm³ at 120 s. */
export const K_BASE = Math.log(finalVolume(R.portion) / R.within) / R.baseOver;

/** The fraction of the reaction still to go when the bench calls it over: 1 part in 120. */
export const LEFT_WHEN_OVER = R.within / finalVolume(R.portion);

/** How many of the three things are set to "faster" in a run. */
export const steps = (s: Setup): number => (s.size === 'powder' ? 1 : 0) + (s.conc > R.acids[0] ? 1 : 0) + (s.temp > R.roomTemp ? 1 : 0);

export const rateConstant = (s: Setup): number => K_BASE * R.faster ** steps(s);

/** Volume of gas collected `t` seconds after the marble went in, in cm³: the model curve. */
export const volumeAt = (s: Setup, t: number): number => finalVolume(s.mass) * (1 - Math.exp(-rateConstant(s) * Math.max(0, t)));

/** Gradient of the curve at time t, in cm³/s: the rate of the reaction. Steepest at t = 0. */
export const gradientAt = (s: Setup, t: number): number => finalVolume(s.mass) * rateConstant(s) * Math.exp(-rateConstant(s) * Math.max(0, t));

/** When the bench calls the reaction over, in s. */
export const timeOver = (s: Setup): number => tidy(-Math.log(LEFT_WHEN_OVER) / rateConstant(s));

/** Average rate between two readings of the syringe, in cm³/s. */
export const averageRate = (v1: number, t1: number, v2: number, t2: number): number => (v2 - v1) / (t2 - t1);

export const VARIABLE: Record<Variable, string> = { size: 'particle size', conc: 'concentration of the acid', temp: 'temperature', mass: 'mass of marble' };
const ORDER: Variable[] = ['size', 'conc', 'temp', 'mass'];

/** What differs between two runs. */
export function differences(a: Setup, b: Setup): Variable[] {
  return ORDER.filter((v) => (v === 'size' ? a.size !== b.size : v === 'conc' ? a.conc !== b.conc : v === 'temp' ? a.temp !== b.temp : a.mass !== b.mass));
}

/** Two runs make a fair test when exactly one thing differs between them. */
export function compare(a: Setup, b: Setup): { fair: boolean; differs: Variable[] } {
  const differs = differences(a, b);
  return { fair: differs.length === 1, differs };
}

/** An amount in mol to 2 significant figures, written out in full: 0.0050, 0.050, 0.10. */
export const mol = (v: number): string => v.toPrecision(2);
export const whole = (v: number): string => String(Math.round(v));

/** The setting of one variable in a run, as the board names it. */
export function setting(v: Variable, s: Setup): string {
  if (v === 'size') return s.size === 'powder' ? 'powder' : 'large chips';
  if (v === 'conc') return `${s.conc.toFixed(1)} mol/dm³ acid`;
  if (v === 'temp') return `${s.temp} °C`;
  return `${s.mass.toFixed(2)} g of marble`;
}

/** A run in a few words: "large chips, 1.0 mol/dm³, 25 °C". */
export const describe = (s: Setup): string => `${s.mass === R.half ? `${R.half.toFixed(2)} g of ` : ''}${s.size === 'powder' ? 'powder' : 'large chips'}, ${s.conc.toFixed(1)} mol/dm³, ${s.temp} °C`;

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const list = (v: Variable[]): string => {
  const names = v.map((x) => VARIABLE[x]);
  return names.length === 2 ? `${names[0]} and the ${names[1]} both` : `${names.slice(0, -1).join(', the ')} and the ${names[names.length - 1]} all`;
};

const FIRST = 'Pour 50 cm³ of acid into the flask, then tip in 0.50 g of marble to start the clock.';

export class RatesModel {
  place: Place = 'stand';
  /** concentration of the acid in the flask, in mol/dm³, or null while it is empty */
  acid: number | null = null;
  marble: { size: Size; mass: number } | null = null;
  /** the stop-clock, in s */
  time = 0;
  over = false;
  /** finished runs still on the chart, oldest first */
  runs: Run[] = [];
  /** the factors a fair comparison has been made for */
  found: Record<Factor, boolean> = { size: false, conc: false, temp: false };
  /** the factors the run that has just finished added */
  justFound: Factor[] = [];
  /** the card picked for the 0.25 g run, in cm³ */
  prediction: number | null = null;
  halfTested = false;
  /** what the chart recorder says, in full */
  message = FIRST;
  /** the same in a few words, for the panel */
  note = 'Pour an acid, then tip in marble.';
  private count = 0;

  /** temperature of the flask where it stands, in °C */
  get temp(): number {
    return this.place === 'bath' ? R.bathTemp : R.roomTemp;
  }

  get setup(): Setup | null {
    return this.acid !== null && this.marble ? { size: this.marble.size, conc: this.acid, temp: this.temp, mass: this.marble.mass } : null;
  }

  get running(): boolean {
    return this.marble !== null && !this.over;
  }

  /** what the gas syringe holds, in cm³ */
  get volume(): number {
    const s = this.setup;
    if (!s) return 0;
    return this.over ? finalVolume(s.mass) : volumeAt(s, this.time);
  }

  /** how fast gas is coming off now, in cm³/s */
  get rate(): number {
    const s = this.setup;
    return s && !this.over ? gradientAt(s, this.time) : 0;
  }

  /** the fraction of the marble still in the flask */
  get marbleLeft(): number {
    const s = this.setup;
    if (!s) return 0;
    return this.over ? 0 : Math.exp(-rateConstant(s) * this.time);
  }

  get factorsFound(): number {
    return (this.found.size ? 1 : 0) + (this.found.conc ? 1 : 0) + (this.found.temp ? 1 : 0);
  }

  get solved(): boolean {
    return this.factorsFound === 3 && this.halfTested;
  }

  private say(message: string, note: string): void {
    this.message = message;
    this.note = note;
  }

  /** Lift the flask to the stand or into the bath. Not once the bung is in. */
  moveFlask(to: Place): boolean {
    if (this.marble !== null || to === this.place) return false;
    this.place = to;
    return true;
  }

  /** Pour 50 cm³ of acid of this concentration into the empty flask. */
  pour(conc: number): boolean {
    if (this.acid !== null) {
      this.say('The flask already holds acid. Empty it before pouring again.', 'The flask already holds acid.');
      return false;
    }
    this.acid = conc;
    const n = acidPresent(conc);
    const need = acidNeeded(R.portion);
    this.say(
      `${R.acidVolume} cm³ of ${conc.toFixed(1)} mol/dm³ acid holds ${mol(n)} mol of HCl. ${R.portion.toFixed(2)} g of marble needs only ${mol(need)} mol, so the acid is in excess.`,
      `Acid in excess: ${mol(n)} mol of HCl, and only ${mol(need)} mol is needed.`,
    );
    return true;
  }

  /** Tip a portion of marble into the acid: the bung goes in and the clock starts. */
  tip(size: Size, mass: number): boolean {
    if (this.acid === null) {
      this.say('Pour 50 cm³ of acid into the flask first, then tip in the marble.', 'Pour the acid in first.');
      return false;
    }
    if (this.marble !== null) {
      this.say('This flask has had its marble. Empty it to set up the next run.', 'Empty the flask first.');
      return false;
    }
    if (mass === R.half && this.prediction === null) {
      this.say(`Predict first: pick a card for the final volume from ${R.half.toFixed(2)} g of marble.`, 'Predict first: pick a card.');
      return false;
    }
    this.marble = { size, mass };
    this.time = 0;
    this.over = false;
    if (mass === R.half) {
      this.say(`${R.half.toFixed(2)} g of large chips is in: half a portion. Your prediction is ${this.prediction} cm³. Watch where the curve levels off.`, `Half a portion is in. You predicted ${this.prediction} cm³.`);
    } else {
      const n = molesOfMarble(mass);
      this.say(
        `${mass.toFixed(2)} g ÷ ${MR} g/mol = ${mol(n)} mol of CaCO₃, which gives ${mol(n)} mol of CO₂: ${mol(n)} × ${R.molarVolume} dm³/mol = ${whole(finalVolume(mass))} cm³ at r.t.p.${this.place === 'bath' ? ' The small extra volume of the warm gas is ignored.' : ''}`,
        `${mol(n)} mol of CaCO₃ gives ${mol(n)} mol of CO₂: ${whole(finalVolume(mass))} cm³ at r.t.p.`,
      );
    }
    return true;
  }

  /** Pick a card: the final volume expected from 0.25 g of marble, in cm³. Not while that run is in the flask. */
  predict(volume: number): boolean {
    if (this.marble?.mass === R.half) return false;
    this.prediction = volume;
    return true;
  }

  /** Pour the flask away and rinse it, ready for the next run. Not while a reaction is going. */
  empty(): boolean {
    if (this.running || this.acid === null) return false;
    this.acid = null;
    this.marble = null;
    this.time = 0;
    this.over = false;
    return true;
  }

  /** Run the stop-clock on by dt seconds of real time. True on the step the reaction is over. */
  update(dt: number): boolean {
    const s = this.setup;
    if (!s || this.over) return false;
    this.time += dt * R.speed;
    const end = timeOver(s);
    if (this.time < end) return false;
    this.time = end;
    this.over = true;
    this.finish(s, end);
    return true;
  }

  private finish(s: Setup, over: number): void {
    this.count++;
    const run: Run = { n: this.count, setup: s, k: rateConstant(s), over, final: finalVolume(s.mass), colour: (this.count - 1) % R.keep };
    const earlier = [...this.runs].reverse();
    // every earlier run that differs in exactly one of the three factors makes a fair test of that factor
    this.justFound = [];
    const fairWith: { run: Run; factor: Factor }[] = [];
    for (const e of earlier) {
      const c = compare(s, e.setup);
      if (c.fair && c.differs[0] !== 'mass') fairWith.push({ run: e, factor: c.differs[0] });
    }
    for (const f of fairWith) {
      if (!this.found[f.factor]) {
        this.found[f.factor] = true;
        this.justFound.push(f.factor);
      }
    }
    this.runs.push(run);
    if (this.runs.length > R.keep) this.runs.shift();

    const v = whole(run.final);
    if (s.mass === R.half) {
      this.halfTested = true;
      const right = this.prediction === finalVolume(R.half);
      const why = `${R.half.toFixed(2)} g is ${mol(molesOfMarble(R.half))} mol of CaCO₃, so ${mol(molesOfMarble(R.half))} mol of CO₂: ${v} cm³.`;
      this.say(
        `Run ${run.n}: half the marble gave half the gas, ${v} cm³. ${why} You predicted ${this.prediction} cm³: ${right ? 'correct.' : 'not so. The marble is the limiting reactant.'}`,
        `Half the marble gave ${v} cm³. You predicted ${this.prediction} cm³: ${right ? 'correct.' : 'not so.'}`,
      );
      return;
    }
    if (!earlier.length) {
      this.say(`Run 1 is over: ${v} cm³ in ${whole(over)} s. Now empty the flask, change one thing only and run again.`, `Run 1: ${v} cm³ in ${whole(over)} s. Now change one thing only.`);
      return;
    }
    // speak of the fair test that found something new, else the latest fair one
    const best = fairWith.find((f) => this.justFound.includes(f.factor)) ?? fairWith[0];
    if (best) {
      const f = best.factor;
      const e = best.run;
      const also = fairWith.find((x) => x !== best && x.factor !== f && this.justFound.includes(x.factor));
      this.say(
        `Run ${run.n} v run ${e.n}: a fair test, only the ${VARIABLE[f]} differs. ${cap(setting(f, s))}: over in ${whole(over)} s. ${cap(setting(f, e.setup))}: ${whole(e.over)} s. Both gave ${v} cm³.${also ? ` Also fair with run ${also.run.n}: ${VARIABLE[also.factor]}.` : ''}`,
        `Run ${run.n} v run ${e.n}: fair test of ${VARIABLE[f]}. ${whole(over)} s against ${whole(e.over)} s; both ${v} cm³.`,
      );
      return;
    }
    const same = earlier.find((e) => differences(s, e.setup).length === 0);
    if (same) {
      this.say(`Run ${run.n} repeats run ${same.n}: nothing was changed, so the two curves lie on top of each other.`, `Run ${run.n} repeats run ${same.n}: nothing was changed.`);
      return;
    }
    const e = earlier[0];
    const d = differences(s, e.setup);
    if (d.length === 1) {
      // only the mass differs: a comparison of amounts, not of rates
      this.say(`Run ${run.n} v run ${e.n}: only the mass of marble differs. ${cap(setting('mass', s))} gave ${v} cm³; ${setting('mass', e.setup)} gave ${whole(e.final)} cm³.`, `Run ${run.n} v run ${e.n}: only the mass of marble differs.`);
      return;
    }
    this.say(
      `Run ${run.n} v run ${e.n}: not a fair test. The ${list(d)} differ, so you cannot tell which one changed the rate. Change one thing only.`,
      `Run ${run.n} v run ${e.n}: not a fair test. ${d.length === 2 ? 'Two' : d.length === 3 ? 'Three' : 'Four'} things differ.`,
    );
  }
}
