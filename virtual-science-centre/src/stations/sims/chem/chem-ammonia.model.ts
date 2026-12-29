// The ammonia station: a closed converter with one part of nitrogen and three parts of hydrogen. The student changes one
// thing at a time (iron, then the pressure, then the temperature), runs it for two minutes and compares the graphs.
import { after, equilibrium, NO_IRON, speed } from './haber';

export const PRESSURE = { min: 50, max: 400, step: 50 } as const;
export const HEAT = { min: 350, max: 550, step: 50 } as const;
/** seconds in the converter that a run lasts, and how many of them pass in one second at the station */
export const RUN = { seconds: 120, fast: 17 } as const;

export interface Run {
  atm: number;
  celsius: number;
  iron: boolean;
}
export type Step = 'iron' | 'pressure' | 'temperature' | 'free';
/** what a run is called on the graph depends on what is being compared */
export type Factor = 'iron' | 'pressure' | 'temperature';

const activity = (r: Run): number => (r.iron ? 1 : NO_IRON);
export const shareAt = (r: Run, seconds: number): number => after(seconds, r.celsius, r.atm, activity(r));
export const levelOf = (r: Run): number => equilibrium(r.celsius, r.atm);
/** seconds until a run is within a twentieth of its level */
export const settles = (r: Run): number => Math.log(20) / speed(r.celsius, r.atm, activity(r));

/** The molecules in the window: 8 of nitrogen and 24 of hydrogen at the start. How many of the 8 have reacted, for a share of ammonia. */
export const NITROGEN = 8;
export const reactedFor = (share: number): number => (4 * NITROGEN * share) / (2 * (1 + share));

export class AmmoniaModel {
  atm = 200;
  celsius = 450;
  iron = false;
  step: Step = 'iron';
  /** what the buttons change once every factor has been tried */
  factor: Factor = 'iron';
  /** seconds into the run that goes on, or null */
  t: number | null = null;
  now: Run | null = null;
  /** finished runs that are still on the graph, the oldest first */
  kept: Run[] = [];
  /** every finished run with iron, for the graph of the yield */
  readonly dots: Run[] = [];
  /** what the last comparison showed */
  finding: 'iron' | 'pressure' | 'temperature' | null = null;

  get running(): boolean {
    return this.t !== null;
  }
  get share(): number {
    return this.now ? shareAt(this.now, this.t ?? RUN.seconds) : 0;
  }
  private open(f: Factor): boolean {
    return !this.running && (this.step === f || (this.step === 'free' && this.factor === f));
  }
  get canIron(): boolean {
    return this.open('iron') && (this.step === 'free' || this.kept.length > 0);
  }
  get canPressure(): boolean {
    return this.open('pressure');
  }
  get canHeat(): boolean {
    return this.open('temperature');
  }
  setIron(on: boolean): void {
    if (this.canIron) this.iron = on;
  }
  press(d: -1 | 1): boolean {
    const v = this.atm + d * PRESSURE.step;
    if (!this.canPressure || v < PRESSURE.min || v > PRESSURE.max) return false;
    this.atm = v;
    return true;
  }
  heat(d: -1 | 1): boolean {
    const v = this.celsius + d * HEAT.step;
    if (!this.canHeat || v < HEAT.min || v > HEAT.max) return false;
    this.celsius = v;
    return true;
  }
  /** the next factor, once all three have been tried */
  other(): void {
    if (this.step !== 'free' || this.running) return;
    this.factor = this.factor === 'pressure' ? 'temperature' : this.factor === 'temperature' ? 'iron' : 'pressure';
    this.kept = this.kept.slice(-1);
  }
  /** a run with the same setting as the last one shows nothing new */
  get fresh(): boolean {
    const l = this.kept[this.kept.length - 1];
    return !l || l.atm !== this.atm || l.celsius !== this.celsius || l.iron !== this.iron;
  }
  get canRun(): boolean {
    return !this.running && this.fresh;
  }
  run(): boolean {
    if (!this.canRun) return false;
    this.now = { atm: this.atm, celsius: this.celsius, iron: this.iron };
    this.t = 0;
    return true;
  }
  update(dt: number): boolean {
    if (this.t === null || !this.now) return false;
    this.t += dt * RUN.fast;
    if (this.t < RUN.seconds) return false;
    this.t = null;
    this.finish(this.now);
    return true;
  }
  private finish(r: Run): void {
    this.kept = [...this.kept.slice(-2), r];
    if (r.iron && !this.dots.some((d) => d.atm === r.atm && d.celsius === r.celsius)) this.dots.push(r);
    const before = this.kept[this.kept.length - 2];
    if (!before) return;
    if (this.step === 'iron' && r.iron) {
      this.step = 'pressure';
      this.finding = 'iron';
      this.kept = [r];
    } else if (this.step === 'pressure' && r.atm !== before.atm) {
      this.step = 'temperature';
      this.finding = 'pressure';
      this.last = { before, now: r };
      this.kept = [r];
    } else if (this.step === 'temperature' && r.celsius !== before.celsius) {
      this.step = 'free';
      this.factor = 'temperature';
      this.finding = 'temperature';
      this.last = { before, now: r };
    }
  }
  /** the two runs that were last compared */
  last: { before: Run; now: Run } | null = null;
  get solved(): boolean {
    return this.step === 'free';
  }
  /** what differs between the runs on the graph */
  get compares(): Factor {
    return this.step === 'free' ? this.factor : this.step;
  }
}
