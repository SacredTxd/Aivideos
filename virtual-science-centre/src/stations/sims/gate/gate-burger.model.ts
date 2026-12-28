// The burger station as numbers: a recipe with a limiting ingredient, and then the grill's gas with a limiting reactant.
//
// C₃H₈ + 5 O₂ → 3 CO₂ + 4 H₂O. The model burns propane completely as long as there is oxygen and leaves the rest. A real
// flame with too little air also makes carbon monoxide and soot, which the station's text says.

export type Item = 'buns' | 'patties' | 'cheese';
export const ITEMS: readonly Item[] = ['buns', 'patties', 'cheese'];
/** what one burger takes: two halves of a bun, one patty, two slices of cheese */
export const RECIPE: Record<Item, number> = { buns: 2, patties: 1, cheese: 2 };
export const STOCK: Record<Item, number> = { buns: 10, patties: 4, cheese: 6 };

/** how many burgers each ingredient alone would be enough for */
export const enough = (stock: Record<Item, number>, item: Item): number => Math.floor(stock[item] / RECIPE[item]);
export const burgersFrom = (stock: Record<Item, number>): number => Math.min(...ITEMS.map((i) => enough(stock, i)));
export const limiting = (stock: Record<Item, number>): Item => ITEMS.reduce((a, b) => (enough(stock, b) < enough(stock, a) ? b : a));

/* ---- the grill ---- */
export const MASS = { propane: 44, oxygen: 32, carbonDioxide: 44, water: 18 } as const;
/** mol */
export const FUEL = 0.5;
export const AIR = { least: 1, most: 4, step: 0.25 } as const;
export const NEEDED = 5;
export interface Burnt {
  propane: number;
  oxygen: number;
  carbonDioxide: number;
  water: number;
  limit: 'propane' | 'oxygen' | 'both';
}
/** what is there after `fuel` mol of propane burnt in `oxygen` mol of oxygen */
export function burn(fuel: number, oxygen: number): Burnt {
  const x = Math.min(fuel, oxygen / NEEDED);
  const gap = oxygen / NEEDED - fuel;
  return { propane: fuel - x, oxygen: oxygen - NEEDED * x, carbonDioxide: 3 * x, water: 4 * x, limit: Math.abs(gap) < 1e-6 ? 'both' : gap < 0 ? 'oxygen' : 'propane' };
}

export class BurgerModel {
  made = 0;
  picked: Item | null = null;
  /** a wrong pick, and why it is wrong */
  nudge = '';
  oxygen: number = AIR.least;
  /** seconds for which the flame has had just the right amount */
  private steady = 0;
  fitted = false;

  left(item: Item): number {
    return STOCK[item] - this.made * RECIPE[item];
  }
  get canMake(): boolean {
    return ITEMS.every((i) => this.left(i) >= RECIPE[i]);
  }
  make(): boolean {
    if (!this.canMake) return false;
    this.made++;
    return true;
  }
  get canPick(): boolean {
    return !this.canMake && this.picked === null;
  }
  pick(item: Item): boolean {
    if (!this.canPick) return false;
    if (item === limiting(STOCK)) {
      this.picked = item;
      this.nudge = '';
      return true;
    }
    this.nudge = item === 'patties' ? 'There were fewest patties, but one is left over. Which tray is empty?' : 'Some halves of buns are left over. Which tray is empty?';
    return false;
  }
  get grilling(): boolean {
    return this.picked !== null;
  }
  setOxygen(v: number): void {
    if (!this.grilling) return;
    this.oxygen = Math.min(AIR.most, Math.max(AIR.least, v));
  }
  turn(d: -1 | 1): void {
    this.setOxygen(Math.round((this.oxygen + d * AIR.step) / AIR.step) * AIR.step);
  }
  /** the wheel stops at quarters of a mole, so that the right amount can be hit */
  get mol(): number {
    return Math.round(this.oxygen / AIR.step) * AIR.step;
  }
  get after(): Burnt {
    return burn(FUEL, this.mol);
  }
  update(dt: number): void {
    this.steady = this.grilling && this.after.limit === 'both' ? this.steady + dt : 0;
    if (this.steady > 1) this.fitted = true;
  }
  get solved(): boolean {
    return this.fitted;
  }
}
