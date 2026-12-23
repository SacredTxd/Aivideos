// A fridge worked by hand: a refrigerant goes round a closed circuit, evaporates in the cold coils, is squeezed by the
// pump, condenses in the hot coils and passes a narrow tube. Model values throughout: a motor of 100 W that takes 250 J
// from the inside every second, and a closed kitchen whose air is the only thing that warms up.

export type V3 = [number, number, number];

/** joules taken from the inside each second, and the motor's work each second */
export const COLD_SIDE = 250;
export const MOTOR = 100;
/** what comes out at the back each second: energy is conserved */
export const HOT_SIDE = COLD_SIDE + MOTOR;
/** joules moved for each joule of work (the coefficient of performance) */
export const COP = COLD_SIDE / MOTOR;

/** temperatures in °C: the cold coils, the gas that leaves the pump, the hot coils, the food */
export const DEGREES = { cold: -15, gas: 65, hot: 50, inside: 4 };

/** the kitchen: 150 m³ of air at 1.2 kg/m³, and joules to warm 1 kg of air by 1 °C */
export const KITCHEN = { volume: 150, density: 1.2, heat: 1000, start: 28 };
export const AIR = KITCHEN.volume * KITCHEN.density;
/** kilograms of air that pass each set of coils in a second */
export const STREAM = 0.025;
/** the air that falls out at the front is this much colder than the kitchen, and the air at the back this much hotter */
export const COOLER = COLD_SIDE / (STREAM * KITCHEN.heat);
export const HOTTER = HOT_SIDE / (STREAM * KITCHEN.heat);

/** with the door open: rise of the kitchen's temperature in this many minutes */
export const rise = (minutes: number): number => ((HOT_SIDE - COLD_SIDE) * minutes * 60) / (AIR * KITCHEN.heat);

/** turns of the crank that take the packet once round, and minutes that one turn stands for once the door is open */
export const LOOP_TURNS = 3;
export const TURN_MINUTES = 10;
export const GOAL_MINUTES = 60;
export const MOST_MINUTES = 120;

/* ------------------------------------------------------------------ the circuit */

/** The parts of the circuit in the order in which the refrigerant passes them. */
export type Part = 'cold' | 'suction' | 'pump' | 'line' | 'hot' | 'tube';
export const PARTS: Part[] = ['cold', 'suction', 'pump', 'line', 'hot', 'tube'];
/** How fast it moves at the start and end of each part, as drawn. A gas takes up more room than the same mass of liquid,
 *  so it has to move faster. In a real fridge the difference is far greater. */
const LIQUID = 1;
const GAS = 2.2;
const SPEED: Record<Part, [number, number]> = { cold: [LIQUID, GAS], suction: [GAS, GAS], pump: [GAS, GAS], line: [GAS, GAS], hot: [GAS, LIQUID], tube: [LIQUID, LIQUID] };

/** Rounds the corners of a line of straight runs, and cuts it into short pieces. */
export function route(points: V3[], radius: number): V3[] {
  const out: V3[] = [points[0]];
  const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const gap = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const r = Math.min(radius, gap(a, b) / 2, gap(b, c) / 2);
    const p = mix(b, a, r / gap(a, b));
    const q = mix(b, c, r / gap(b, c));
    for (let j = 0; j <= 6; j++) out.push(mix(mix(p, b, j / 6), mix(b, q, j / 6), j / 6));
  }
  out.push(points[points.length - 1]);
  return out.filter((p, i) => i === 0 || gap(p, out[i - 1]) > 1e-6);
}

interface Leg {
  part: Part;
  points: V3[];
  /** distance from the start of the leg to each point */
  at: number[];
  length: number;
  /** when the leg begins and how long it takes, as shares of one trip round */
  from: number;
  takes: number;
}

/** The whole way round. A place on it is a number from 0 to 1, the share of the time of one trip. */
export class Circuit {
  readonly legs: Leg[] = [];

  constructor(ways: Record<Part, V3[]>) {
    let all = 0;
    for (const part of PARTS) {
      const points = ways[part];
      const at = [0];
      for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1], points[i][2] - points[i - 1][2]));
      const length = at[at.length - 1];
      const [v0, v1] = SPEED[part];
      const takes = length / ((v0 + v1) / 2);
      this.legs.push({ part, points, at, length, from: all, takes });
      all += takes;
    }
    for (const l of this.legs) {
      l.from /= all;
      l.takes /= all;
    }
  }

  /** The part where this place is, and how far through it, from 0 to 1. */
  where(s: number): { part: Part; u: number } {
    const w = ((s % 1) + 1) % 1;
    let leg = this.legs[0];
    for (const l of this.legs) if (w >= l.from) leg = l;
    return { part: leg.part, u: Math.min(1, (w - leg.from) / leg.takes) };
  }

  /** The point in space. */
  point(s: number): V3 {
    const { part, u } = this.where(s);
    const leg = this.legs[PARTS.indexOf(part)];
    const [v0, v1] = SPEED[part];
    // speed changes evenly along the way: distance is the mean speed so far times the time
    const d = (leg.length * (v0 * u + ((v1 - v0) * u * u) / 2)) / ((v0 + v1) / 2);
    let i = 1;
    while (i < leg.at.length - 1 && leg.at[i] < d) i++;
    const t = (d - leg.at[i - 1]) / (leg.at[i] - leg.at[i - 1]);
    const [a, b] = [leg.points[i - 1], leg.points[i]];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  /** The place where a part begins. */
  start(part: Part): number {
    return this.legs[PARTS.indexOf(part)].from;
  }
}

/** Temperature of the refrigerant in a part, in °C (model values). */
export function warmth(part: Part, u: number): number {
  const { cold, gas, hot } = DEGREES;
  if (part === 'cold' || part === 'suction') return cold;
  if (part === 'pump') return cold + (gas - cold) * u;
  if (part === 'line') return gas;
  if (part === 'hot') return u < 0.1 ? gas + ((hot - gas) * u) / 0.1 : hot;
  return hot + (cold - hot) * u;
}

/** What has happened to the energy of the packet (the refrigerant pumped in one second) on its way round, in joules. */
export function energy(part: Part, u: number): { taken: number; work: number; given: number } {
  const n = PARTS.indexOf(part);
  const through = (p: Part) => (n > PARTS.indexOf(p) ? 1 : n === PARTS.indexOf(p) ? u : 0);
  return { taken: COLD_SIDE * through('cold'), work: MOTOR * through('pump'), given: HOT_SIDE * through('hot') };
}

/* ------------------------------------------------------------------ the station */

export class FridgeModel {
  /** all the turns of the crank so far */
  turns = 0;
  /** the packet has been once round */
  looped = false;
  /** 0 shut to 1 wide open */
  door = 0;
  /** minutes that the fridge has run with its door open */
  minutes = 0;

  /** Turn the crank by a part of a turn. It drives the pump one way only. */
  crank(turns: number): void {
    if (turns <= 0) return;
    this.turns += turns;
    if (!this.looped) {
      if (this.turns < LOOP_TURNS - 1e-6) return;
      this.turns = LOOP_TURNS;
      this.looped = true;
    } else if (this.open) this.minutes = Math.min(MOST_MINUTES, this.minutes + turns * TURN_MINUTES);
  }
  /** Where the packet is in the circuit, 0 to 1: it starts at the entrance of the cold coils. */
  get packet(): number {
    return (this.turns / LOOP_TURNS) % 1;
  }
  setDoor(open: number): void {
    if (this.looped) this.door = Math.min(1, Math.max(0, open));
  }
  get open(): boolean {
    return this.door > 0.5;
  }
  /** the kitchen's own temperature, in °C */
  get room(): number {
    return KITCHEN.start + rise(this.minutes);
  }
  /** where the cold air falls out */
  get front(): number {
    return this.room - COOLER * this.door;
  }
  /** beside the hot coils, which warm up as the first packet reaches them */
  get back(): number {
    return this.room + HOTTER * Math.min(1, this.turns / LOOP_TURNS) ** 2;
  }
  get solved(): boolean {
    return this.looped && this.minutes >= GOAL_MINUTES - 1e-6;
  }
}
