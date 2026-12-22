// Coral reef tank: a model of bleaching. Pure numbers, no 3D, so the unit tests can check every figure the
// station shows.
//
// The model, in weeks:
//   - the tank's water moves towards the temperature of whatever flows in (the mean of the two supplies,
//     weighted by how far each valve is open), faster the more the valves are open;
//   - while the water is 1 °C or more above the usual summer maximum, heat stress builds by (temperature − usual
//     maximum) °C-weeks each week. Reef scientists track heat stress in the same unit, "degree heating weeks";
//   - at 4 °C-weeks the coral starts to expel its algae, faster the hotter the water;
//   - once the water is no longer too warm the stress fades and the algae return over about 8 weeks;
//   - the coral's food store fills while it has more than half its algae and empties while it has fewer; with
//     no algae at all it lasts 8 weeks. A coral with an empty store has starved.
// Every threshold and rate is a choice made for this tank (see REEF), not a measured fact.
import { REEF } from '../../data/ocean/ocean-coral';

export type Inlet = 'warm' | 'cool';
export type CoralState = 'healthy' | 'warm' | 'bleaching' | 'bleached' | 'recovering' | 'dead';

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Temperature in °C the tank settles at with the valves open by `warm` and `cool` (0 to 1). With both shut it stays as it is. */
export function settleTemp(tank: number, warm: number, cool: number): number {
  const flow = warm + cool;
  return flow <= 0 ? tank : (warm * REEF.warmSupply + cool * REEF.coolSupply) / flow;
}

/** The tank's temperature after `weeks` with the valves held where they are. */
export function stepTemp(tank: number, warm: number, cool: number, weeks: number): number {
  const flow = warm + cool;
  if (flow <= 0) return tank;
  const to = settleTemp(tank, warm, cool);
  return to + (tank - to) * Math.exp((-flow * weeks) / REEF.mixWeeks);
}

/** True when the water is too warm for the coral: 1 °C or more above the usual summer maximum. */
export const tooWarm = (temp: number): boolean => temp >= REEF.usualMax + REEF.margin - 1e-9;

/** Heat stress added each week, in °C-weeks: how far the water is above the usual summer maximum, once it is too warm. */
export const stressRate = (temp: number): number => (tooWarm(temp) ? temp - REEF.usualMax : 0);

/** Change in the food store each week (the store runs from 0 to 1) for a coral with a fraction `algae` of its algae. */
export const foodRate = (algae: number): number => (algae - 0.5) / (0.5 * REEF.starveWeeks);

export const tempText = (t: number): string => `${t.toFixed(1)} °C`;
export const percentText = (f: number): string => `${Math.round(f * 100)}%`;

export const STATE_TEXT: Record<CoralState, string> = {
  healthy: 'Healthy: the algae feed the coral',
  warm: 'Too warm: heat stress is building',
  bleaching: 'Bleaching: the coral is expelling its algae',
  bleached: 'Bleached: the coral has little food',
  recovering: 'Recovering: the algae are returning',
  dead: 'The coral has starved',
};

export class CoralModel {
  /** the tank's temperature, in °C */
  temp: number = REEF.start;
  /** how far each valve is open, 0 to 1 */
  warm = 0;
  cool = 0;
  /** weeks since the coral went into the tank */
  weeks = 0;
  /** heat stress, in °C-weeks */
  stress = 0;
  /** fraction of its algae the coral still has */
  algae = 1;
  /** the coral's food store, 0 to 1 */
  food = 1;
  dead = false;
  /** 0: warm the water until the coral bleaches. 1: cool it in time. 2: done. */
  step: 0 | 1 | 2 = 0;
  /** how many corals have starved */
  lost = 0;
  /** what to tell the student now; empty at the very start */
  message = '';
  private aim: Record<Inlet, number | null> = { warm: null, cool: null };

  get solved(): boolean {
    return this.step === 2;
  }

  get state(): CoralState {
    if (this.dead) return 'dead';
    if (this.algae <= REEF.bleached) return 'bleached';
    if (tooWarm(this.temp)) return this.stress >= REEF.bleachAt ? 'bleaching' : 'warm';
    return this.algae < 1 ? 'recovering' : 'healthy';
  }

  /** The hand turned a wheel by `turns` (anticlockwise opens). */
  turnValve(which: Inlet, turns: number): void {
    this.aim[which] = null;
    this[which] = clamp(this[which] + turns / REEF.wheelTurns, 0, 1);
  }

  /** A button: open the valve fully if it is less than half open, or else shut it. */
  toggle(which: Inlet): void {
    const to = this.aim[which] ?? (this[which] > 0.5 ? 1 : 0);
    this.aim[which] = to === 1 ? 0 : 1;
  }

  /** A new coral in fresh water, after one has starved. */
  renew(): void {
    if (!this.dead) return;
    this.dead = false;
    this.temp = REEF.start;
    this.warm = 0;
    this.cool = 0;
    this.aim = { warm: null, cool: null };
    this.weeks = 0;
    this.stress = 0;
    this.algae = 1;
    this.food = 1;
    this.step = 0;
    this.message = 'A new coral, in water at its usual temperature. Warm it until it bleaches, then cool it sooner.';
  }

  /** Move the model on by `dt` seconds of play. */
  update(dt: number): void {
    if (dt <= 0) return;
    for (const which of ['warm', 'cool'] as const) {
      const to = this.aim[which];
      if (to === null) continue;
      const stepBy = dt / REEF.valveSeconds;
      if (Math.abs(to - this[which]) <= stepBy) {
        this[which] = to;
        this.aim[which] = null;
      } else this[which] += Math.sign(to - this[which]) * stepBy;
    }
    this.advance(dt / REEF.weekSeconds);
  }

  /** Move the tank on by `weeks`, with the valves where they are. */
  advance(weeks: number): void {
    this.temp = stepTemp(this.temp, this.warm, this.cool, weeks);
    if (this.dead) return;
    this.weeks += weeks;
    const rate = stressRate(this.temp);
    if (rate > 0) {
      this.stress += rate * weeks;
      if (this.stress >= REEF.bleachAt) this.algae = Math.max(0, this.algae - REEF.expel * rate * weeks);
    } else {
      this.stress = Math.max(0, this.stress - REEF.fade * weeks);
      this.algae = Math.min(1, this.algae + weeks / REEF.regrowWeeks);
    }
    this.food = clamp(this.food + foodRate(this.algae) * weeks, 0, 1);
    if (this.food <= 0) {
      this.dead = true;
      this.lost++;
      this.message = 'The coral starved: it was bleached for too long. Put in a new coral and cool the water sooner.';
      return;
    }
    if (this.step === 0 && this.algae <= REEF.bleached) {
      this.step = 1;
      this.message = 'The coral has bleached. Cool the water in time: shut the red wheel and open the blue one.';
    } else if (this.step === 1 && this.algae >= REEF.recovered) {
      this.step = 2;
      this.message = 'The algae are back and the coral has its colour again: you cooled the water in time.';
    }
  }
}
