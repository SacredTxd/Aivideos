// The breathing-roots tank with no drawing in it: which roots are planted, how much oxygen the air inside them
// holds as the days pass, and how far the tree leans when it is pushed.
//
// What is real: in 1955 Scholander, van Dam and Scholander measured the gas inside mangrove roots that stood in mud
// without oxygen. It held 15 % to 18 % oxygen (air holds 21 %). When they covered the pores (lenticels) with grease,
// the oxygen fell to 2 % or less in two days.
// What is a model: here an open root settles at 17 % and falls by 7.5 percentage points a day once its pores are
// covered, so it takes exactly two days to reach 2 %. The way it settles is the simplest that gives those figures:
//   change in a day = k × (21 − oxygen) − used, with the first part only while the pores are open to the air.
// The leaning angles are made up for the model tree. Only their order is meant: the arching prop roots stand in a
// wide ring round the trunk and hold it best.

export type Root = 'plain' | 'pencil' | 'knee' | 'prop';
export const ROOTS: readonly Root[] = ['plain', 'pencil', 'knee', 'prop'];

export const AIR = {
  /** percentages of oxygen by volume */
  outside: 21,
  open: 17,
  /** what the root cells use up in a day by respiration, in percentage points */
  used: 7.5,
  /** the least the meter shows: below this the cells are as good as out of oxygen */
  least: 2,
  /** what the air in the roots holds when they have just been planted */
  start: 10,
} as const;
/** how fast oxygen comes in through open pores, for each percentage point of difference, per day */
export const INFLOW = AIR.used / (AIR.outside - AIR.open);
export const TANK = {
  /** seconds at the bench for a day in the tank */
  daySeconds: 2.5,
  /** a root's reading is written down when it has been in the mud, uncovered, for this many days */
  settleDays: 2,
  /** the steady push used to compare the trees, in newtons */
  push: 4,
} as const;
/** the lean for the steady push, in degrees (model values) */
export const LEAN: Record<Root, number> = { plain: 12, pencil: 8, knee: 8, prop: 3 };
/** true when the roots have pores in the air above the mud */
export const AERIAL: Record<Root, boolean> = { plain: false, pencil: true, knee: true, prop: true };

export const NAME: Record<Root, string> = { plain: 'Ordinary roots', pencil: 'Pencil roots', knee: 'Knee roots', prop: 'Prop roots' };
export const TREE: Record<Root, string> = { plain: 'garden tree', pencil: 'api-api', knee: 'tumu', prop: 'bakau' };

/** Oxygen in the root's air after a time in days, with its pores open or covered. */
export function oxygenAfter(from: number, days: number, open: boolean): number {
  if (!open) return Math.max(AIR.least, from - AIR.used * days);
  return AIR.open + (from - AIR.open) * Math.exp(-INFLOW * days);
}
/** Days for the oxygen to fall from one value to another once the pores are covered. */
export const daysToFall = (from: number, to: number): number => (from - to) / AIR.used;

export type Cover = 'wax' | 'tide' | null;

export class RootsModel {
  planted: Root | null = null;
  /** percentage of oxygen in the root's air */
  oxygen = AIR.start as number;
  /** days since it was planted, and since its pores were last covered or uncovered */
  days = 0;
  coveredFor = 0;
  waxed = false;
  /** how high the tide stands in the tank, 0 to 1 */
  tide = 0;
  /** what has been found out */
  readonly air: Partial<Record<Root, number>> = {};
  readonly lean: Partial<Record<Root, number>> = {};
  /** a covered root has been seen to run out of oxygen */
  ranOut: Cover = null;
  /** the readings of the last days, for the graph: [day, oxygen, covered] */
  readonly trace: [number, number, boolean][] = [];

  get open(): boolean {
    return !!this.planted && AERIAL[this.planted] && !this.waxed && this.tide < 0.5;
  }
  /** what covers the pores now */
  get cover(): Cover {
    if (!this.planted || !AERIAL[this.planted]) return null;
    return this.waxed ? 'wax' : this.tide >= 0.5 ? 'tide' : null;
  }
  plant(r: Root): boolean {
    if (this.planted === r) return false;
    this.planted = r;
    this.oxygen = AIR.start;
    this.days = 0;
    this.coveredFor = 0;
    this.waxed = false;
    this.trace.length = 0;
    this.trace.push([0, this.oxygen, false]);
    return true;
  }
  /** wax over the pores, or wipe it off again */
  wax(on: boolean): boolean {
    if (!this.planted || !AERIAL[this.planted] || this.waxed === on) return false;
    this.waxed = on;
    return true;
  }
  setTide(level: number): void {
    this.tide = Math.min(1, Math.max(0, level));
  }
  /** The tree has been held at the steady push: write its lean down. */
  pushed(): boolean {
    if (!this.planted || this.lean[this.planted] !== undefined) return false;
    this.lean[this.planted] = LEAN[this.planted];
    return true;
  }
  /** returns true when a reading has just been written down */
  tick(seconds: number): boolean {
    if (!this.planted) return false;
    const days = seconds / TANK.daySeconds;
    const open = this.open;
    this.oxygen = oxygenAfter(this.oxygen, days, open);
    this.days += days;
    const last = this.trace[this.trace.length - 1];
    if (this.days - last[0] >= 0.05) this.trace.push([this.days, this.oxygen, !!this.cover]);
    this.coveredFor = this.cover ? this.coveredFor + days : 0;
    let found = false;
    if (this.cover && this.oxygen <= AIR.least + 0.3 && !this.ranOut) {
      this.ranOut = this.cover;
      found = true;
    }
    if (this.air[this.planted] === undefined && !this.cover && this.days >= TANK.settleDays && Math.abs(this.oxygen - (open ? AIR.open : AIR.least)) < 0.5) {
      this.air[this.planted] = open ? AIR.open : AIR.least;
      found = true;
    }
    return found;
  }
  get allMeasured(): boolean {
    return ROOTS.every((r) => this.air[r] !== undefined);
  }
  get allPushed(): boolean {
    return ROOTS.every((r) => this.lean[r] !== undefined);
  }
  /** all the finding out is done: what is left is to choose */
  get known(): boolean {
    return this.allMeasured && this.allPushed && !!this.ranOut;
  }
  /** the roots that have air in them and lean the least */
  static best(): Root {
    return [...ROOTS].filter((r) => AERIAL[r]).sort((a, b) => LEAN[a] - LEAN[b])[0];
  }
  private done = false;
  /** once met, the goal stays met, whatever is planted afterwards */
  get solved(): boolean {
    this.done ||= this.known && this.planted === RootsModel.best();
    return this.done;
  }
}
