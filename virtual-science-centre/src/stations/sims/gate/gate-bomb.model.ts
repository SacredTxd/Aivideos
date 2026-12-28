// The bomb calorimeter as numbers. A pellet burns in a steel vessel full of oxygen that stands in water, and the rise in
// temperature gives the energy: E = C × ΔT.
//
// The burger: 91 g with 15 g of protein, 13.4 g of fat and 25.5 g of carbohydrate (the US food database's plain
// cheeseburger). Burning them completely gives about 23, 39 and 17.5 kJ for each gram; the body gets 17, 37 and 17 kJ
// (4, 9 and 4 kcal), as part of the food is not taken up and protein is not burnt to the end: urea leaves with the urine.
// The calorimeter: school and laboratory ones have about 10 kJ/°C.

export const CAPACITY = 10;
export const START = 25;
export const PELLET = 1;
export const KJ_PER_KCAL = 4.18;
export const BURGER = { mass: 91, protein: 15, fat: 13.4, carbohydrate: 25.5, label: 280 } as const;
export const BURNT = { protein: 23, fat: 39, carbohydrate: 17.5 } as const;
export const EATEN = { protein: 4, fat: 9, carbohydrate: 4 } as const;
/** kJ in one gram of burger, to one decimal place */
export const PER_GRAM = Math.round(((BURGER.protein * BURNT.protein + BURGER.fat * BURNT.fat + BURGER.carbohydrate * BURNT.carbohydrate) / BURGER.mass) * 10) / 10;
export const RISE = (PER_GRAM * PELLET) / CAPACITY;
/** without oxygen the pellet only chars */
export const CHARRED = 0.05;
export const wholeKJ = PER_GRAM * BURGER.mass;
export const wholeKcal = wholeKJ / KJ_PER_KCAL;
/** what the body can use, by the rule behind food labels */
export const eatenKcal = BURGER.protein * EATEN.protein + BURGER.fat * EATEN.fat + BURGER.carbohydrate * EATEN.carbohydrate;

/** how fast the water takes up the heat, in seconds; in a real one it takes some minutes */
const TAU = 1.1;

export class BombModel {
  pellet = false;
  oxygen = false;
  lowered = false;
  fired = false;
  /** seconds since the spark */
  clock = 0;
  weighed = false;
  nudge = '';

  get canLoad(): boolean {
    return !this.pellet;
  }
  load(): boolean {
    if (!this.canLoad) return false;
    this.pellet = true;
    this.nudge = '';
    return true;
  }
  /** oxygen goes in through the valve while the bomb stands on the bench, with the pellet in it */
  get canFill(): boolean {
    return this.pellet && !this.oxygen && !this.lowered;
  }
  fill(): boolean {
    if (!this.canFill) return false;
    this.oxygen = true;
    return true;
  }
  get canLower(): boolean {
    return this.pellet && !this.lowered;
  }
  lower(): boolean {
    if (!this.canLower) return false;
    this.lowered = true;
    return true;
  }
  get canFire(): boolean {
    return this.lowered && !this.fired;
  }
  fire(): boolean {
    if (!this.canFire) return false;
    this.fired = true;
    this.clock = 0;
    return true;
  }
  get rise(): number {
    return this.fired ? (this.oxygen ? RISE : CHARRED) * (1 - Math.exp(-this.clock / TAU)) : 0;
  }
  get t(): number {
    return START + this.rise;
  }
  /** the thermometer has come to rest */
  get read(): boolean {
    return this.fired && this.clock > TAU * 6;
  }
  get measured(): boolean {
    return this.read && this.oxygen;
  }
  get canWeigh(): boolean {
    return this.measured && !this.weighed;
  }
  weigh(): boolean {
    if (!this.canWeigh) return false;
    this.weighed = true;
    return true;
  }
  update(dt: number): void {
    if (this.fired) this.clock += dt;
    // a run without oxygen: the bomb comes out again with a fresh start
    if (this.read && !this.oxygen) {
      this.pellet = this.lowered = this.fired = false;
      this.clock = 0;
      this.nudge = 'The pellet only charred, because there was too little oxygen. Take a new one.';
    }
  }
  get solved(): boolean {
    return this.weighed;
  }
}
