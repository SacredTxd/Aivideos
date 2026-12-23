// The wind turbine in the yard: the working.
//
// Air of density ρ that moves at speed v through the circle the blades sweep, of area A, brings a mass ρAv each
// second, and so a kinetic energy of ½ρAv³ each second. No turbine can catch all of that: the air has to keep
// some speed to get out of the way. The most any turbine can catch is 16 ÷ 27 of it, about 59 % (the Betz limit).
//
// Model values: how much each rotor catches at its best, the blade angle at which it does, and how the catch falls off
// when the blades are at another angle (x e^(1 - x), where x is the angle over the best angle) or the head does not
// face the wind (the cube of the cosine of the error, a rule often used for turbines).

export const RAD = Math.PI / 180;

export const TURBINE = {
  /** density of air, in kg/m³ */
  air: 1.2,
  /** length from the middle of the hub to the tip of a blade, in m */
  radius: 2,
  /** the two winds, in m/s */
  light: 4,
  strong: 8,
  /** how long each wind blows before it changes, in s, and how long the change takes */
  spell: 24,
  change: 2.5,
  /** the head's error, in degrees, that counts as facing the wind */
  facing: 5,
  /** share of its best that counts as a rotor set right */
  good: 0.95,
  /** how far each press of a button turns the head and the blades, in degrees */
  headStep: 10,
  bladeStep: 2.5,
  /** the blades' angle can go from flat in the circle to this */
  steepest: 45,
  /** the head starts this far from the wind and can be turned between these two */
  headStart: -80,
  headFrom: -85,
  headTo: 60,
  bladeStart: 20,
} as const;

/** The most of the wind's power that any turbine can catch. */
export const BETZ = 16 / 27;

export type Count = 2 | 3 | 6;
export const COUNTS = [2, 3, 6] as const;
export interface Rotor {
  /** the share of the wind's power it catches when everything is right */
  best: number;
  /** the blade angle that does it, in degrees from the circle the blades sweep */
  angle: number;
  /** how many times faster than the wind its tips then move */
  tip: number;
}
/** few blades have to turn fast to meet all the air, many can turn slowly: so the best angle is steeper for more blades */
export const ROTORS: Record<Count, Rotor> = {
  2: { best: 0.38, angle: 5, tip: 8 },
  3: { best: 0.4, angle: 7.5, tip: 6 },
  6: { best: 0.3, angle: 15, tip: 3 },
};

export const areaOf = (radius: number): number => Math.PI * radius * radius;
/** ½ρAv³, in W */
export const powerInWind = (v: number, area: number = areaOf(TURBINE.radius), air: number = TURBINE.air): number => 0.5 * air * area * v ** 3;

/** share of the best that is caught with the blades at this angle */
export const bladeFactor = (angle: number, best: number): number => {
  const x = Math.max(0, angle) / best;
  return x * Math.exp(1 - x);
};
/** share that is left when the head is turned away from the wind by this many degrees */
export const headFactor = (error: number): number => Math.max(0, Math.cos(error * RAD)) ** 3;
/** the share of the wind's power that a rotor catches */
export const caughtShare = (count: Count, angle: number, error: number): number => ROTORS[count].best * bladeFactor(angle, ROTORS[count].angle) * headFactor(error);

/** the share caught when the air slows by the part `a` on its way to the blades: 4a(1 - a)², at its greatest at a = 1/3 */
export const shareOfSlowing = (a: number): number => 4 * a * (1 - a) ** 2;
/** how fast the air goes on behind the turbine, as a share of the wind's speed, for a share caught */
export function windBehind(share: number): number {
  let lo = 0;
  let hi = 1 / 3;
  for (let i = 0; i < 40; i++) {
    const a = (lo + hi) / 2;
    if (shareOfSlowing(a) < share) lo = a;
    else hi = a;
  }
  return 1 - 2 * lo;
}

export class TurbineModel {
  count: Count = 3;
  /** the blades' angle, in degrees */
  blades: number = TURBINE.bladeStart;
  /** how far the head is from facing the wind, in degrees; 0 faces it */
  head: number = TURBINE.headStart;
  /** which of the two winds blows, how fast the air is now, and how long it goes on */
  strong = true;
  wind: number = TURBINE.strong;
  private left: number = TURBINE.spell;
  /** the share of the wind's power that is being caught now: it takes the rotor a moment to pick up speed */
  share = 0;
  /** seconds for which a new set of blades is being put on; the brake holds the rotor */
  fitting = 0;

  faced = false;
  /** the rotors that have been brought to their best, with the share each caught */
  readonly tried = new Map<Count, number>();
  /** power caught by each rotor when set right, in W, at the light and the strong wind */
  readonly power = new Map<Count, { light?: number; strong?: number }>();

  get speed(): number {
    return this.strong ? TURBINE.strong : TURBINE.light;
  }
  get steady(): boolean {
    return this.wind === this.speed;
  }
  get inWind(): number {
    return powerInWind(this.wind);
  }
  get target(): number {
    return this.fitting > 0 ? 0 : caughtShare(this.count, this.blades, this.head);
  }
  get caught(): number {
    return this.share * this.inWind;
  }
  /** how fast the rotor turns, in radians per second: the power it catches goes as the cube of its speed */
  get spin(): number {
    const r = ROTORS[this.count];
    return ((r.tip * this.wind) / TURBINE.radius) * Math.cbrt(this.share / r.best);
  }
  get bothWinds(): boolean {
    return [...this.power.values()].some((p) => p.light !== undefined && p.strong !== undefined);
  }
  get solved(): boolean {
    return this.faced && this.tried.size === 3 && this.bothWinds;
  }

  turnHead(error: number): void {
    this.head = Math.max(TURBINE.headFrom, Math.min(TURBINE.headTo, error));
  }
  turnBlades(angle: number): void {
    this.blades = Math.max(0, Math.min(TURBINE.steepest, angle));
  }
  fit(count: Count): void {
    if (count === this.count) return;
    this.count = count;
    this.share = 0;
    this.fitting = 0.8;
  }
  /** the wind changes now, not at the end of its spell */
  changeWind(): void {
    this.strong = !this.strong;
    this.left = TURBINE.spell;
  }

  /** Returns what has just been found out, if anything. */
  step(dt: number): 'faced' | 'tried' | 'both' | null {
    this.left -= dt;
    if (this.left <= 0) this.changeWind();
    const rate = ((TURBINE.strong - TURBINE.light) / TURBINE.change) * dt;
    this.wind = Math.abs(this.speed - this.wind) <= rate ? this.speed : this.wind + Math.sign(this.speed - this.wind) * rate;
    this.fitting = Math.max(0, this.fitting - dt);
    const gap = this.target - this.share;
    this.share = Math.abs(gap) < 0.0005 ? this.target : this.share + gap * Math.min(1, dt * 1.8);

    if (!this.faced && Math.abs(this.head) <= TURBINE.facing) {
      this.faced = true;
      return 'faced';
    }
    if (this.fitting > 0 || this.share !== this.target || !this.steady) return null;
    if (this.share < ROTORS[this.count].best * TURBINE.good) return null;
    const had = this.bothWinds;
    const row = this.power.get(this.count) ?? {};
    row[this.strong ? 'strong' : 'light'] ??= this.caught;
    this.power.set(this.count, row);
    if (!this.tried.has(this.count)) {
      this.tried.set(this.count, this.share);
      return 'tried';
    }
    return this.bothWinds && !had ? 'both' : null;
  }
}
