// The wall of the small intestine, built up in four steps, and one meal poured over each. Pure: no three.js, so the
// unit tests can work it.
//
// A model. Every wall gets the same meal for the same time, and every bit of surface absorbs equally fast, so
// the part of the meal that is absorbed in time t is 1 - e^(-k A t) for a surface A times that of the flat wall. How
// much bigger each step makes the surface is measured (see AREA in the station's data); `flat`, the part a flat wall
// would absorb, is a model value, chosen so that the finished wall absorbs nearly everything.
import { AREA } from '../../data/body/body-villi';

/** the walls in the order the student builds them */
export const WALLS = ['flat', 'folds', 'villi', 'microvilli'] as const;
export type Wall = (typeof WALLS)[number];

/** the surface of a wall as a number of times the flat wall's surface */
export function surfaceOf(stage: number): number {
  let a = 1;
  if (stage >= 1) a *= AREA.folds;
  if (stage >= 2) a *= AREA.villi;
  if (stage >= 3) a *= AREA.microvilli;
  return a;
}

/** the part of the meal (0 to 1) that a wall absorbs in the time the meal takes to pass */
export const absorbedBy = (stage: number): number => 1 - (1 - AREA.flat) ** surfaceOf(stage);
/** the same as a whole number of the meal's hundred particles, which is also a percentage */
export const percentOf = (stage: number): number => Math.round(absorbedBy(stage) * 100);

/** how a surface is written: whole numbers from 100 up, one decimal place below */
export const times = (a: number): string => (a >= 100 || a === 1 ? String(Math.round(a)) : a.toFixed(1));

export const FOODS = ['glucose', 'amino', 'fat'] as const;
export type Food = (typeof FOODS)[number];
export type Way = 'capillary' | 'lacteal';
/** where each kind of digested food goes once it is through the epithelium */
export const GOES: Record<Food, Way> = { glucose: 'capillary', amino: 'capillary', fat: 'lacteal' };

/** seconds the meal takes to pass over the wall */
export const PASSING = 4;

export class VilliModel {
  /** how far the wall is built: 0 flat, 1 with folds, 2 with villi, 3 with microvilli */
  stage = 0;
  /** percentage absorbed by each wall that has had its meal, or null */
  readonly results: (number | null)[] = [null, null, null, null];
  /** seconds since the meal on the wall was poured, or null when there is none */
  passing: number | null = null;
  readonly sorted: Record<Food, boolean> = { glucose: false, amino: false, fat: false };
  /** the last particle that was put in the wrong place, until the next one is right */
  wrong: Food | null = null;

  /** the wall has had its meal and can be built further */
  get canBuild(): boolean {
    return this.stage < 3 && this.passing === null && this.results[this.stage] !== null;
  }
  get canPour(): boolean {
    return this.passing === null && this.results[this.stage] === null;
  }
  get allPoured(): boolean {
    return this.results.every((r) => r !== null);
  }
  get left(): Food[] {
    return FOODS.filter((f) => !this.sorted[f]);
  }
  get solved(): boolean {
    return this.allPoured && this.left.length === 0;
  }

  build(): boolean {
    if (!this.canBuild) return false;
    this.stage++;
    return true;
  }
  pour(): boolean {
    if (!this.canPour) return false;
    this.passing = 0;
    return true;
  }
  /** how much of the meal has been absorbed so far, as a percentage of all of it */
  get absorbed(): number {
    if (this.passing === null) return this.results[this.stage] ?? 0;
    return percentOf(this.stage) * Math.min(1, this.passing / PASSING);
  }
  update(dt: number): void {
    if (this.passing === null) return;
    this.passing += dt;
    if (this.passing < PASSING) return;
    this.results[this.stage] = percentOf(this.stage);
    this.passing = null;
  }

  /** Put a particle into a vessel of the villus. True if it belongs there. */
  put(food: Food, way: Way): boolean {
    if (!this.allPoured || this.sorted[food]) return false;
    const right = GOES[food] === way;
    this.wrong = right ? null : food;
    if (right) this.sorted[food] = true;
    return right;
  }
}
