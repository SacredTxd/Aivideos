// Keep the lights on: the rules of the game, without the 3D code so the unit tests can play it.
//
// A made-up town of homes in Singapore for one day, 24 hours in 66 seconds. The player has three levers:
//   gas      a gas-fired power station. It follows its lever slowly.
//   battery  a store. It answers at once, giving or taking up to 25 MW, but it can run empty or fill up.
//   solar    panels that give what the Sun and the clouds allow. The lever only says what share of them is connected.
// At every moment the supply should equal the demand. When it is too small the generators are slowed down and the
// frequency falls below 50 Hz, when it is too large it rises. In the game the frequency is
//   50 Hz + 5 Hz × (supply − demand) ÷ demand,
// reached after a short lag. That rule and all the megawatts are the game's own, chosen so that it can be played.
// 49.8 to 50.2 Hz, the band the game asks for, is the usual working range of a 50 Hz grid.
//
// Score, 1000 at the most: 700 shared evenly over the day for keeping the frequency in the band (half as fast
// between 49.5 and 50.5 Hz, nothing beyond), and 300 for the gas saved: the demand that was met without gas
// while in balance, as a share of all that the day's sunshine and the battery's first charge could have met.
import { clamp, lerp, rng } from '../../core/math';

export const DAY = {
  seconds: 66,
  hours: 24,
  /** gas-fired station: most it can give (MW), and how fast it can change (MW per hour of the day) */
  gas: { max: 90, ramp: 17, step: 3 },
  /** battery: most it can give or take (MW), what it holds (MWh) and what is in it at midnight */
  battery: { max: 25, holds: 120, start: 60, step: 2.5 },
  /** solar panels at noon under a clear sky (MW), and the hours of sunrise and sunset */
  solar: { max: 60, rise: 7, set: 19, step: 0.1 },
  /** Hz for the whole demand missing, and the lag in seconds */
  swing: 5,
  lag: 0.45,
  /** the band that counts in full, and the band that counts half (Hz either side of 50) */
  band: 0.2,
  edge: 0.5,
  points: { balance: 700, gas: 300 },
} as const;

/** The town's demand through the day: hour and MW. Lowest before dawn, highest in the evening when people are at home. */
const DEMAND: [number, number][] = [
  [0, 54],
  [4, 44],
  [6, 50],
  [8, 64],
  [12, 70],
  [15, 72],
  [18, 84],
  [20, 100],
  [22, 82],
  [24, 56],
];

export function demandAt(hour: number): number {
  const h = clamp(hour, 0, 24);
  let i = 1;
  while (i < DEMAND.length - 1 && DEMAND[i][0] < h) i++;
  const [h0, d0] = DEMAND[i - 1];
  const [h1, d1] = DEMAND[i];
  const t = (h - h0) / (h1 - h0);
  return lerp(d0, d1, (1 - Math.cos(Math.PI * t)) / 2);
}

export interface Cloud {
  from: number;
  to: number;
  /** the share of the sunlight that still gets through */
  through: number;
}

/** Four clouds that cross the Sun between nine and five, never two at once. */
export function cloudsFor(seed: number): Cloud[] {
  const random = rng(seed);
  return [0, 1, 2, 3].map((i) => {
    const from = 9 + i * 2 + random() * 0.8;
    return { from, to: from + 0.6 + random() * 0.55, through: 0.35 + random() * 0.3 };
  });
}

/** How much of the clear-sky sunlight reaches the panels: each cloud's edge takes a quarter of an hour to pass. */
export function clearness(clouds: Cloud[], hour: number): number {
  let k = 1;
  for (const c of clouds) {
    const edge = 0.25;
    const inside = clamp(Math.min((hour - c.from) / edge, (c.to - hour) / edge), 0, 1);
    k = Math.min(k, lerp(1, c.through, inside));
  }
  return k;
}

export function sunAt(hour: number): number {
  const { rise, set } = DAY.solar;
  return hour <= rise || hour >= set ? 0 : Math.sin((Math.PI * (hour - rise)) / (set - rise));
}

export type Lever = 'gas' | 'battery' | 'solar';

export class LightsOnModel {
  /** seconds since midnight in the game's quick time */
  t = 0;
  running = false;
  /** the levers: gas asked for (MW), battery (MW, + gives and − takes) and the share of the panels connected (0 to 1) */
  want = { gas: 54, battery: 0, solar: 1 };
  /** what the gas power station gives now */
  gas = 54;
  /** what the battery really gives now: it can be empty or full */
  battery = 0;
  /** energy in the battery, MWh */
  store: number = DAY.battery.start;
  frequency = 50;
  /** gas burnt so far, as MWh of electricity made from it */
  gasUsed = 0;
  balancePoints = 0;
  /** MWh of demand met without gas while in balance; can fall while gas is used to charge the battery */
  saved = 0;
  /** seconds spent in the full band, in the outer band and outside both */
  time = { in: 0, near: 0, out: 0 };
  readonly clouds: Cloud[];
  /** MWh that the day's sunshine and the battery's first charge could give */
  readonly free: number;

  constructor(seed: number) {
    this.clouds = cloudsFor(seed);
    let sun = 0;
    const dh = 0.01;
    for (let h = 0; h < 24; h += dh) sun += this.sunshine(h + dh / 2) * dh;
    this.free = sun + DAY.battery.start;
  }

  /** what all the panels together could give at an hour, MW */
  sunshine(hour: number): number {
    return DAY.solar.max * sunAt(hour) * clearness(this.clouds, hour);
  }
  get hour(): number {
    return Math.min(24, (this.t / DAY.seconds) * DAY.hours);
  }
  get timeLeft(): number {
    return Math.max(0, DAY.seconds - this.t);
  }
  get over(): boolean {
    return this.t >= DAY.seconds;
  }
  get demand(): number {
    return demandAt(this.hour);
  }
  get solar(): number {
    return this.sunshine(this.hour) * this.want.solar;
  }
  get supply(): number {
    return this.gas + this.battery + this.solar;
  }
  get off(): number {
    return Math.abs(this.frequency - 50);
  }
  get state(): 'in' | 'near' | 'out' {
    return this.off <= DAY.band ? 'in' : this.off <= DAY.edge ? 'near' : 'out';
  }
  /** the share of the town that has light: some streets are cut off when the frequency is too low */
  get lit(): number {
    return this.frequency >= 50 - DAY.edge ? 1 : clamp(1 - (50 - DAY.edge - this.frequency) / 1.2, 0.15, 1);
  }
  get gasPoints(): number {
    return DAY.points.gas * clamp(this.saved / this.free, 0, 1);
  }
  get score(): number {
    return Math.round(this.balancePoints + this.gasPoints);
  }

  start(): void {
    this.running = true;
  }
  /** Put a lever somewhere: MW for gas and battery, a share for solar. */
  set(lever: Lever, value: number): void {
    if (lever === 'gas') this.want.gas = clamp(value, 0, DAY.gas.max);
    else if (lever === 'battery') this.want.battery = clamp(value, -DAY.battery.max, DAY.battery.max);
    else this.want.solar = clamp(value, 0, 1);
  }
  nudge(lever: Lever, dir: 1 | -1): void {
    this.set(lever, this.want[lever] + dir * DAY[lever].step);
  }
  /** where the lever stands on its travel, 0 to 1 */
  at(lever: Lever): number {
    if (lever === 'gas') return this.want.gas / DAY.gas.max;
    if (lever === 'battery') return (this.want.battery / DAY.battery.max + 1) / 2;
    return this.want.solar;
  }
  setAt(lever: Lever, at: number): void {
    const a = clamp(at, 0, 1);
    if (lever === 'gas') this.set('gas', a * DAY.gas.max);
    else if (lever === 'battery') this.set('battery', Math.abs(a - 0.5) < 0.03 ? 0 : (a * 2 - 1) * DAY.battery.max);
    else this.set('solar', a);
  }

  step(dt: number): void {
    if (!this.running || this.over) return;
    let left = Math.min(dt, DAY.seconds - this.t);
    while (left > 1e-9) {
      const d = Math.min(left, 1 / 60);
      left -= d;
      this.tick(d);
    }
    // (rounding must not leave a sliver of the day that never passes)
    if (DAY.seconds - this.t < 1e-6) this.t = DAY.seconds;
  }

  private tick(dt: number): void {
    const hours = (dt / DAY.seconds) * DAY.hours;
    this.t = Math.min(DAY.seconds, this.t + dt);
    const change = DAY.gas.ramp * hours;
    this.gas += clamp(this.want.gas - this.gas, -change, change);
    // the battery gives only what it holds, and takes only what it has room for
    const most = Math.min(DAY.battery.max, this.store / hours);
    const least = -Math.min(DAY.battery.max, (DAY.battery.holds - this.store) / hours);
    this.battery = clamp(this.want.battery, least, most);
    this.store = clamp(this.store - this.battery * hours, 0, DAY.battery.holds);
    const demand = this.demand;
    const aim = 50 + (DAY.swing * (this.supply - demand)) / demand;
    this.frequency += (aim - this.frequency) * (1 - Math.exp(-dt / DAY.lag));
    this.gasUsed += this.gas * hours;
    const state = this.state;
    this.time[state] += dt;
    const share = state === 'in' ? 1 : state === 'near' ? 0.5 : 0;
    this.balancePoints += (DAY.points.balance * share * dt) / DAY.seconds;
    if (state === 'in') this.saved += (demand - this.gas) * hours;
  }
}
