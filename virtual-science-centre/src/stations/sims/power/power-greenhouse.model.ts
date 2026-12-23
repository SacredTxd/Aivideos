// Greenhouse station: a one-layer model of the Earth's energy balance, worked for one square metre of ground
// averaged over the whole globe and over day and night.
//
//   240 J of sunlight are taken in by each square metre every second. Sunlight passes through the greenhouse
//   gases, so this figure does not change when molecules are added.
//   The ground at absolute temperature T gives out sigma × T^4 as infrared (sigma = 5.67 × 10^-8 W/m2/K4).
//   The gases take in a share a of it and send half of that share out to space and half back down.
//   So the energy that leaves the Earth each second is  sigma × T^4 × (1 − a/2).
//   The ground warms while more comes in than goes out, and settles when the two are equal.
//
// With no gases it settles at 255 K = −18 °C, which is the accepted figure for an Earth with no greenhouse
// effect. The share a is set so that six molecules on the wires (a = 0.78) give about 15 °C, the Earth's
// average surface temperature: each molecule on the model takes in 13 % of the ground's infrared.
// Simplifications, said in the station's text: one layer of air instead of many, no clouds, no change in how
// much sunlight is reflected, and each model molecule stands for a share of all the greenhouse gases together,
// not for a number of parts per million. The model's ground settles in seconds; the real Earth takes decades
// and more. The heat capacity below is chosen for that alone.

export const GH = {
  /** sunlight taken in, in joules each second by each square metre */
  sun: 240,
  sigma: 5.67e-8,
  /** the share of the ground's infrared that one model molecule takes in */
  each: 0.13,
  /** molecules on the tray, and so the most the air can hold */
  most: 7,
  /** joules needed to warm a square metre by one kelvin, in the model's quick time */
  capacity: 4.5,
  /** "about 15 °C": the reading must lie between these to count */
  want: [13, 18] as [number, number],
  /** energy in and out count as equal when they differ by less than this (J per second per m2) */
  level: 0.6,
  zero: 273.15,
} as const;

/** The share of the ground's infrared that n molecules take in. */
export const absorbed = (n: number): number => GH.each * n;

/** Infrared given out by the ground at a temperature in °C, J per second per square metre. */
export const given = (celsius: number): number => GH.sigma * Math.pow(celsius + GH.zero, 4);

/** Energy leaving the Earth for space. */
export const outgoing = (celsius: number, n: number): number => given(celsius) * (1 - absorbed(n) / 2);

/** Infrared sent back down to the ground by the gases. */
export const returned = (celsius: number, n: number): number => (given(celsius) * absorbed(n)) / 2;

/** The temperature, in °C, at which as much energy leaves as comes in. */
export const settles = (n: number): number => Math.pow(GH.sun / (GH.sigma * (1 - absorbed(n) / 2)), 0.25) - GH.zero;

export class GreenhouseModel {
  /** molecules in the air */
  n = 0;
  /** the ground, in °C */
  ground = settles(0);
  /** what the student has seen, in order: the bare Earth; the Earth at about 15 °C in balance; out of balance after one more; in balance again, warmer */
  bare = false;
  mild = false;
  tipped = false;
  warmer = false;
  /** how long the balance has been watched with the present number of molecules */
  private held = 0;

  get in(): number {
    return GH.sun;
  }
  get out(): number {
    return outgoing(this.ground, this.n);
  }
  get back(): number {
    return returned(this.ground, this.n);
  }
  get balanced(): boolean {
    return Math.abs(this.in - this.out) < GH.level;
  }
  put(n: number): void {
    const to = Math.max(0, Math.min(GH.most, Math.round(n)));
    if (to === this.n) return;
    this.n = to;
    this.held = 0;
  }
  step(dt: number): void {
    // small steps keep the sum steady when the frame is long
    const parts = Math.max(1, Math.ceil(dt / 0.02));
    for (let i = 0; i < parts; i++) this.ground += (((this.in - this.out) / GH.capacity) * dt) / parts;
    this.held = this.balanced ? this.held + dt : 0;
    const settled = this.held > 0.8;
    if (this.n === 0 && settled) this.bare = true;
    if (this.bare && settled && this.ground >= GH.want[0] && this.ground <= GH.want[1]) this.mild = true;
    if (this.mild && this.n * GH.each > 0.8 && !this.balanced && this.out < this.in) this.tipped = true;
    if (this.tipped && settled && this.ground > GH.want[1]) this.warmer = true;
  }
  get solved(): boolean {
    return this.warmer;
  }
}

/* ---- figures used in the station's text, worked here so that the unit tests can check them ---- */

/** carbon dioxide in the air, parts per million: before industry (about 1750), and the yearly mean at Mauna Loa for 2025 */
export const CO2 = { before: 280, now: 427 } as const;
/** by how much it has gone up, in per cent */
export const co2Rise = ((CO2.now - CO2.before) / CO2.before) * 100;
