// Electroplating: a model of the circuit, the cell, the stop-clock and the balance. Pure numbers, no 3D, so
// the unit tests can check every figure the station shows.
//
// The chemistry, with the key as the cathode and the copper strip as the anode in aqueous copper(II) sulfate:
//   cathode (joined to the negative terminal): Cu²⁺(aq) + 2e⁻ → Cu(s)   reduction, the gain of electrons
//   anode (joined to the positive terminal):   Cu(s) → Cu²⁺(aq) + 2e⁻   oxidation, the loss of electrons
// Copper(II) ions leave the solution at the cathode as fast as they enter it at the anode, so the solution
// stays blue, and the cathode gains exactly the mass the anode loses.
//
// Where the rate comes from (checked in the unit test, not taught on the bench): 0.50 A for one minute is
// 0.50 × 60 = 30 C. 30 ÷ 96 500 = 0.00031 mol of electrons, which deposits half as many moles of copper,
// 0.000155 mol, and 0.000155 × 63.5 = 0.0099 g. The model rounds this to 0.010 g a minute at 0.50 A, and the
// bench says "in this model, about 0.010 g a minute at 0.50 A".
//
// What is simplified, and said to be so:
//   - the stop-clock runs 60 times as fast as real time (one second is one minute) and counts whole minutes;
//     copper is added to the key one minute's worth at a time;
//   - the current is exactly what the knob is set to, whatever the electrodes;
//   - with the key joined to the positive terminal the model plates nothing and changes no mass. In a real
//     cell the steel key would then be the anode and would itself begin to be oxidised, and copper would be
//     deposited on the strip: the bench says only that the object to be plated must be the cathode;
//   - sugar solution carries no current at all: the ammeter reads 0.00 A;
//   - the masses of the key and the strip at the start (12.40 g and 20.00 g) are invented.
import { HALF_EQUATIONS, PLATING as P } from '../../data/chem/chem-electroplating';

export type Lead = 'red' | 'black';
export type Electrode = 'strip' | 'key';
/** where a lead's clip is: on an electrode, or hanging on its peg */
export type Spot = Electrode | 'park';
export type Liquid = 'copper' | 'sugar';

/** A row of the results table: the start, or the state after a run that plated the key. */
export interface Stage {
  n: number;
  /** the run that led to this stage: current in A and time in minutes (both 0 for the start) */
  current: number;
  minutes: number;
  /** what the balance read at this stage, in g, or null if the electrode was not weighed */
  read: Record<Electrode, number | null>;
}

const tidy = (v: number): number => Math.round(v * 1e6) / 1e6;

/** Charge that passes, in C, for a current in A and a time in minutes: Q = It. */
export const charge = (current: number, minutes: number): number => current * minutes * 60;

/** Moles of electrons in a charge of Q coulombs. */
export const molesOfElectrons = (q: number): number => q / P.faraday;

/** Moles of copper deposited by a charge of Q coulombs: each Cu²⁺ ion gains two electrons. */
export const molesOfCopper = (q: number): number => molesOfElectrons(q) / 2;

/** Mass of copper, in g, from the charge: not rounded. Used only to check the model's rate. */
export const massFromCharge = (current: number, minutes: number): number => molesOfCopper(charge(current, minutes)) * P.arCu;

/** Mass of copper deposited in the model, in g: 0.010 g a minute at 0.50 A, proportional to current and to time. */
export const massDeposited = (current: number, minutes: number): number => tidy(P.rate * (current / P.rateCurrent) * minutes);

/** What the balance shows for a mass, in g: to the nearest 0.01 g. */
export const reading = (mass: number): number => Math.round(mass / P.resolution + 1e-6) * P.resolution;

export const grams = (v: number): string => v.toFixed(2);
export const amps = (v: number): string => v.toFixed(2);
const signed = (v: number): string => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`;

export const NAME: Record<Electrode, string> = { key: 'key', strip: 'copper strip' };
export const LIQUID: Record<Liquid, string> = { copper: 'copper(II) sulfate solution', sugar: 'sugar solution' };

/** Which way everything moves while a current flows. */
export interface Flows {
  /** in the wires: electrons go from the negative terminal to the cathode, and from the anode to the positive terminal */
  electrons: [{ from: 'negative terminal'; to: Electrode }, { from: Electrode; to: 'positive terminal' }];
  /** in the solution: positive ions move towards the cathode, negative ions towards the anode */
  cations: { ion: 'Cu²⁺'; towards: Electrode };
  anions: { ion: 'SO₄²⁻'; towards: Electrode };
}

const START = 'Weigh the key and the copper strip first: lift each one onto the balance, then hang it back.';

export class PlatingModel {
  leads: Record<Lead, Spot> = { red: 'park', black: 'park' };
  /** what the knob is set to, in A */
  setting = 0;
  on = false;
  liquid: Liquid = 'copper';
  /** the electrode lying on the balance, if any */
  onPan: Electrode | null = null;
  /** whole minutes on the stop-clock for the run in progress, or the last one */
  minutes = 0;
  /** true masses, in g */
  mass: Record<Electrode, number> = { key: P.keyMass, strip: P.stripMass };
  /** copper on the key so far, in g */
  deposited = 0;
  stages: Stage[] = [{ n: 0, current: 0, minutes: 0, read: { key: null, strip: null } }];
  /** the arrows card is turned up */
  arrows = false;
  /** the key has been tried on the positive terminal */
  triedWrong = false;
  message = START;
  note = 'Weigh the key and the strip first.';
  private part = 0;

  /** one lead on each electrode, and both electrodes hanging in the beaker */
  get complete(): boolean {
    return this.leads.red !== 'park' && this.leads.black !== 'park' && this.leads.red !== this.leads.black && this.onPan === null;
  }

  /** the electrode joined to the negative terminal by the black lead */
  get cathode(): Electrode | null {
    return this.complete ? (this.leads.black as Electrode) : null;
  }

  /** the electrode joined to the positive terminal by the red lead */
  get anode(): Electrode | null {
    return this.complete ? (this.leads.red as Electrode) : null;
  }

  /** what the ammeter reads, in A */
  get current(): number {
    return this.on && this.complete && this.liquid === 'copper' ? this.setting : 0;
  }

  /** copper is going onto the key */
  get plating(): boolean {
    return this.current > 0 && this.cathode === 'key';
  }

  /** what the balance shows, in g, or null with nothing on it */
  get balance(): number | null {
    return this.onPan ? reading(this.mass[this.onPan]) : null;
  }

  get stage(): Stage {
    return this.stages[this.stages.length - 1];
  }

  /** Which way the electrons and the ions move, or null while no current flows. */
  flows(): Flows | null {
    const cathode = this.cathode;
    const anode = this.anode;
    if (this.current <= 0 || !cathode || !anode) return null;
    return {
      electrons: [
        { from: 'negative terminal', to: cathode },
        { from: anode, to: 'positive terminal' },
      ],
      cations: { ion: 'Cu²⁺', towards: cathode },
      anions: { ion: 'SO₄²⁻', towards: anode },
    };
  }

  /** The change in an electrode's mass over the run that led to stage n, as the balance showed it, or null. */
  change(n: number, e: Electrode): number | null {
    const i = this.stages.findIndex((s) => s.n === n);
    if (i < 1) return null;
    const before = this.stages[i - 1].read[e];
    const after = this.stages[i].read[e];
    return before === null || after === null ? null : Math.round((after - before) * 100) / 100;
  }

  /** the runs whose gain on the key the balance has shown */
  get measured(): Stage[] {
    return this.stages.filter((s) => (this.change(s.n, 'key') ?? 0) > 0);
  }

  /** a run for which the balance has shown the key's gain and the strip's equal loss */
  get balanced(): Stage | null {
    return this.measured.find((s) => this.change(s.n, 'strip') !== null && Math.abs(this.change(s.n, 'key')! + this.change(s.n, 'strip')!) < 0.005) ?? null;
  }

  get solved(): boolean {
    return this.balanced !== null && this.measured.length >= 2;
  }

  private say(message: string, note: string): void {
    this.message = message;
    this.note = note;
  }

  /** Clip a lead to an electrode, or hang it back on its peg. A clip already there goes back to its own peg. */
  clip(lead: Lead, to: Spot): boolean {
    if (this.on) {
      this.say('Switch off before moving a lead.', 'Switch off before moving a lead.');
      return false;
    }
    const other: Lead = lead === 'red' ? 'black' : 'red';
    if (to !== 'park' && this.leads[other] === to) this.leads[other] = 'park';
    this.leads[lead] = to;
    if (this.leads.red === 'park' || this.leads.black === 'park') this.say('One lead goes to the copper strip and the other to the key. Red is the positive terminal, black the negative.', 'Clip one lead to each electrode.');
    else if (this.leads.black === 'key') this.say('The key is joined to the negative terminal, so it is the cathode. The copper strip is joined to the positive terminal: it is the anode.', 'Key: cathode (−). Copper strip: anode (+).');
    else this.say('The key is joined to the positive terminal, so it is the anode. The copper strip is the cathode. Will copper plate on the key this way round?', 'Key: anode (+). Copper strip: cathode (−).');
    return true;
  }

  /** Turn the knob to one of its stops. */
  setCurrent(current: number): boolean {
    if (this.on) {
      this.say('Switch off before changing the current, so that each run has one current.', 'Switch off to change the current.');
      return false;
    }
    this.setting = current;
    return true;
  }

  /** Throw the switch. Switching off ends the run. */
  toggle(): boolean {
    if (this.on) {
      this.end(false);
      return true;
    }
    if (this.onPan) {
      this.say(`Hang the ${NAME[this.onPan]} back in the beaker before switching on.`, `Hang the ${NAME[this.onPan]} back first.`);
      return false;
    }
    this.on = true;
    this.minutes = 0;
    this.part = 0;
    const a = amps(this.setting);
    if (!this.complete) this.say('The ammeter reads 0.00 A: the circuit is not complete. Clip one lead to the copper strip and the other to the key.', '0.00 A: the circuit is not complete.');
    else if (this.liquid === 'sugar') this.say('The ammeter reads 0.00 A. Sugar solution has no ions to carry the charge, so it does not conduct: it is a non-electrolyte.', '0.00 A: sugar solution is a non-electrolyte.');
    else if (this.setting === 0) this.say('The ammeter reads 0.00 A: the knob is at 0. Switch off and turn the current up.', '0.00 A: the knob is at 0.');
    else if (this.cathode === 'key') this.say(`${a} A. The key is the cathode: ${HALF_EQUATIONS.cathode}. Copper plates on the key. At the copper anode: ${HALF_EQUATIONS.anode}.`, `${a} A: copper is plating on the key.`);
    else {
      this.triedWrong = true;
      this.say(`${a} A flows, but the key is joined to the positive terminal: it is the anode, so no copper plates on it. Copper is deposited on the strip, the cathode, instead (this model does not weigh it). The object to be plated must be the cathode.`, 'No copper on the key: it must be the cathode.');
    }
    return true;
  }

  /** Swap the beaker under the electrodes for the other one. */
  swap(): boolean {
    if (this.on) {
      this.say('Switch off before changing the beaker.', 'Switch off before changing the beaker.');
      return false;
    }
    this.liquid = this.liquid === 'copper' ? 'sugar' : 'copper';
    if (this.liquid === 'sugar') this.say('The beaker of sugar solution is in. Switch on and read the ammeter: does sugar solution conduct?', 'Sugar solution is in: does it conduct?');
    else this.say('The copper(II) sulfate solution is back. It is an electrolyte, and it contains Cu²⁺ ions: ions of the plating metal.', 'Copper(II) sulfate solution is back.');
    return true;
  }

  /** Lift an electrode onto the balance (anything already there is hung back), and write its mass in the table. */
  weigh(e: Electrode): boolean {
    if (this.on) {
      this.say('Switch off before lifting an electrode out of the beaker.', 'Switch off before lifting it out.');
      return false;
    }
    this.onPan = e;
    const now = reading(this.mass[e]);
    const stage = this.stage;
    stage.read[e] = now;
    const d = this.change(stage.n, e);
    const run = `run ${stage.n} (${amps(stage.current)} A for ${stage.minutes} min)`;
    if (d === null) {
      this.say(`The ${NAME[e]} has a mass of ${grams(now)} g${stage.n === 0 ? ' at the start' : ` after ${run}. It was not weighed before that run, so the change is not known`}.`, `${cap(NAME[e])}: ${grams(now)} g.`);
      return true;
    }
    const gain = this.change(stage.n, 'key');
    const loss = this.change(stage.n, 'strip');
    let text = `The ${NAME[e]} has a mass of ${grams(now)} g: ${signed(d)} g in ${run}.`;
    let note = `${cap(NAME[e])}: ${grams(now)} g (${signed(d)} g).`;
    if (gain !== null && loss !== null && gain > 0 && Math.abs(gain + loss) < 0.005) {
      text += ` The key gained ${grams(gain)} g and the copper strip lost ${grams(-loss)} g: what the cathode gains, the anode loses.`;
      note = `Key ${signed(gain)} g, strip ${signed(loss)} g: gain = loss.`;
    }
    const m = this.measured;
    if (e === 'key' && m.length >= 2 && d > 0) {
      const first = m[0];
      text += ` Run ${first.n} gave ${grams(this.change(first.n, 'key')!)} g with ${amps(first.current)} A for ${first.minutes} min: the mass deposited is proportional to the current and to the time.`;
      if (!(gain !== null && loss !== null)) note = `Key ${signed(d)} g: mass is proportional to current × time.`;
    }
    this.say(text, note);
    return true;
  }

  /** Hang the electrode on the balance back in the beaker. */
  hangBack(): boolean {
    if (!this.onPan) return false;
    this.onPan = null;
    return true;
  }

  toggleArrows(): void {
    this.arrows = !this.arrows;
  }

  /** Run the stop-clock on by dt seconds of real time. Says whether a minute has just ticked and whether the run has just ended. */
  update(dt: number): { ticked: boolean; ended: boolean } {
    if (this.current <= 0) return { ticked: false, ended: false };
    this.part += (dt * P.speed) / 60;
    let ticked = false;
    while (this.part >= 1 - 1e-9 && this.on) {
      this.part -= 1;
      this.minutes++;
      ticked = true;
      if (this.plating) {
        const m = massDeposited(this.setting, 1);
        this.mass.key = tidy(this.mass.key + m);
        this.mass.strip = tidy(this.mass.strip - m);
        this.deposited = tidy(this.deposited + m);
      }
      if (this.minutes >= P.timer) {
        this.end(true);
        return { ticked, ended: true };
      }
    }
    return { ticked, ended: false };
  }

  private end(timer: boolean): void {
    const plated = this.plating && this.minutes > 0;
    const flowed = this.current > 0;
    const wrong = flowed && this.cathode !== 'key';
    const a = amps(this.setting);
    this.on = false;
    this.part = 0;
    const how = timer ? `The timer has switched off after ${this.minutes} min.` : 'Switched off.';
    if (plated) {
      const n = this.stage.n + 1;
      this.stages.push({ n, current: this.setting, minutes: this.minutes, read: { key: null, strip: null } });
      if (this.stages.length > 12) this.stages.shift();
      this.say(`${how} Run ${n}: ${a} A for ${this.minutes} min. The solution is still blue. Weigh the key and the copper strip to see what has changed.`, `Run ${n}: ${a} A for ${this.minutes} min. Now weigh the key and the strip.`);
    } else if (wrong) this.say(`${how} The key is still grey: the copper went to the strip, which was the cathode (this model does not weigh it). Swap the leads so that the key is the cathode.`, 'The key is still grey. Make it the cathode.');
    else if (!flowed) this.say(`${how} No current flowed, so no copper was deposited by electrolysis.`, 'No current: no electrolysis.');
    else this.say(how, how);
  }
}

function cap(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1);
}
