// The fizz station as numbers. Two questions are kept apart: how much carbon dioxide can stay in the cola (an
// equilibrium: pressure and temperature decide) and how fast the rest gets out (bubbles need a rough place to begin).
//
// Henry's law: dissolved CO₂ = K × pressure, with K = 0.034 mol/(L bar) at 25 °C and the temperature dependence of
// 2400 K that most entries of the NIST Chemistry WebBook give. That is an enthalpy of −20 kJ/mol: dissolving is
// exothermic. The numbers are for water; sugar lowers them a little. Cola holds about 6.3 g of CO₂ in each litre.

export const CO2 = { start: 6.3, molar: 44, k25: 0.034, rise: 2400 } as const;
export const TEMP = { room: 20, cold: 5, hot: 40, asked: 35 } as const;
/** how long each bottle is watched, in seconds. In a real glass this takes minutes */
export const WATCH = 5;
export type Thing = 'none' | 'marble' | 'ice' | 'salt';
export const THINGS: readonly Thing[] = ['none', 'marble', 'ice', 'salt'];
/** the part of the surplus gas that gets out each second */
const PACE: Record<Thing, (t: number) => number> = {
  none: () => 0.02,
  marble: () => 0.035,
  ice: () => 0.38,
  // the grains dissolve, and with them the places where bubbles begin
  salt: (t) => 0.03 + 0.95 * Math.exp(-t / 2),
};

/** mol/L for each bar of CO₂ */
export const henry = (t: number): number => CO2.k25 * Math.exp(CO2.rise * (1 / (t + 273.15) - 1 / 298.15));
/** g/L that the drink can hold with this pressure of CO₂ over it, or in a bubble in it (bar) */
export const holds = (t: number, pressure = 1): number => henry(t) * pressure * CO2.molar;
/** the pressure of CO₂ over the drink in a sealed bottle, in bar */
export const sealedPressure = (t: number, grams = CO2.start): number => grams / CO2.molar / henry(t);

export class FizzModel {
  opened = false;
  thing: Thing = 'none';
  /** seconds since this bottle was opened or the thing dropped */
  clock = 0;
  /** g/L */
  dissolved: number = CO2.start;
  t: number = TEMP.room;
  /** the curve of each bottle: dissolved CO₂ every tenth of a second */
  readonly curves: Partial<Record<Thing, number[]>> = {};
  warmed = false;

  /** CO₂ over the drink, in bar: in an open bottle the bubbles hold pure CO₂ at the pressure of the air */
  get pressure(): number {
    return this.opened ? 1 : sealedPressure(this.t);
  }
  get limit(): number {
    return holds(this.t);
  }
  get watching(): boolean {
    return this.opened && this.clock < WATCH;
  }
  tried(thing: Thing): boolean {
    return (this.curves[thing]?.length ?? 0) > WATCH * 10 - 1;
  }
  get allTried(): boolean {
    return THINGS.every((x) => this.tried(x));
  }
  open(): boolean {
    if (this.opened) return false;
    this.opened = true;
    this.begin('none');
    return true;
  }
  get canDrop(): boolean {
    return this.opened && !this.watching;
  }
  /** a fresh bottle, just opened, with this in it */
  drop(thing: Thing): boolean {
    if (!this.canDrop) return false;
    this.begin(thing);
    return true;
  }
  private begin(thing: Thing): void {
    this.thing = thing;
    this.clock = 0;
    this.dissolved = CO2.start;
    this.t = TEMP.room;
    this.curves[thing] = [CO2.start];
  }
  get canWarm(): boolean {
    return this.canDrop && this.allTried;
  }
  setT(t: number): void {
    if (!this.canWarm) return;
    this.t = Math.min(TEMP.hot, Math.max(TEMP.cold, t));
  }
  turn(d: -1 | 1): void {
    this.setT(Math.round((this.t + d * 5) / 5) * 5);
  }
  /** the part of the surplus that leaves in a second */
  get pace(): number {
    if (!this.opened) return 0;
    return PACE[this.thing](this.clock) + (this.t > TEMP.room + 0.5 ? 0.6 : 0);
  }
  /** g/L in a second */
  get rate(): number {
    return this.pace * Math.max(0, this.dissolved - this.limit);
  }
  update(dt: number): void {
    if (!this.opened) return;
    const before = this.clock;
    this.dissolved -= this.rate * dt;
    this.clock += dt;
    const curve = this.curves[this.thing]!;
    if (before < WATCH) while (curve.length <= Math.min(this.clock, WATCH) * 10) curve.push(this.dissolved);
    if (this.t >= TEMP.asked - 0.5 && this.dissolved < holds(TEMP.room) && this.dissolved - this.limit < 0.25) this.warmed = true;
  }
  get solved(): boolean {
    return this.allTried && this.warmed;
  }
}
