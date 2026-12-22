// The hot bench's physics: two benches in the same sunshine, one under a dull black cover and one under a
// shiny white cover. Pure numbers, no 3D, so the unit tests can check every figure the station shows.
//
// A MODEL, NOT MEASUREMENTS. For one square metre of bench:
//   radiation reaching it each second   = 1000 J x sin(angle of the Sun above the horizon)
//   energy absorbed each second         = fraction absorbed x radiation reaching it   (0.90 black, 0.25 white)
//   energy lost to the surroundings each second = 25 J for every °C the bench is above the air
// A bench warms while it absorbs more than it loses. The loss grows as it warms, so its temperature levels off
// where the two rates are equal:  steady temperature = air temperature + energy absorbed each second / 25.
// The covers are thin sheets: the temperature belongs to the bench underneath, the absorbing to the cover.
// Time is speeded up: a bench settles in seconds here, where a real one takes much longer.
import { BENCH } from '../../data/campus/campus-hot-bench';

export type Cover = 'black' | 'white';

/** Angle of the Sun along its path, in degrees from the eastern horizon: 15° at 7 am, 90° at noon, 165° at 5 pm. */
export const sunAngle = (hour: number): number => (hour - 6) * BENCH.degreesPerHour;

/** Angle of the Sun above the horizon, in degrees. */
export function elevation(hour: number): number {
  const a = sunAngle(hour);
  return a <= 90 ? a : 180 - a;
}

/** Energy from the Sun reaching one square metre of level bench each second, in joules. */
export const reaching = (hour: number): number => BENCH.overhead * Math.sin((Math.max(0, elevation(hour)) * Math.PI) / 180);

/** Energy one square metre of a cover absorbs each second, in joules. */
export const absorbing = (cover: Cover, hour: number): number => BENCH.absorbed[cover] * reaching(hour);

/** Energy one square metre of a cover reflects each second, in joules: what reaches it and is not absorbed. */
export const reflecting = (cover: Cover, hour: number): number => (1 - BENCH.absorbed[cover]) * reaching(hour);

/** Energy one square metre of bench at `temperature` °C transfers to its surroundings each second, in joules. */
export const losing = (temperature: number): number => BENCH.loss * (temperature - BENCH.air);

/** The temperature at which a bench under this cover levels off, in °C: where it loses energy as fast as it absorbs it. */
export const steady = (cover: Cover, hour: number): number => BENCH.air + absorbing(cover, hour) / BENCH.loss;

/** "7 am", "12 noon", "2 pm"; a time between hours is given to the nearest quarter of an hour. */
export function clock(hour: number): string {
  const quarters = Math.round(hour * 4);
  const h = Math.floor(quarters / 4);
  const m = (quarters % 4) * 15;
  if (h === 12 && m === 0) return '12 noon';
  const h12 = h > 12 ? h - 12 : h;
  return `${h12}${m ? `:${m}` : ''} ${h < 12 ? 'am' : 'pm'}`;
}

/** Which bench a thermometer stands on (0 on the visitor's left, 1 on the right), or null while it is in the rack or in the hand. */
export type Place = 0 | 1 | null;

export class HotBenchModel {
  /** time of day in hours; the Sun starts low in the east */
  hour: number = BENCH.firstHour;
  /** the cover on each bench: left, right */
  covers: [Cover, Cover] = ['black', 'white'];
  /** temperature of each bench, in °C */
  benches: [number, number] = [BENCH.air, BENCH.air];
  /** where each of the two thermometers stands */
  placed: [Place, Place] = [null, null];
  /** what each thermometer shows, in °C */
  readings: [number, number] = [BENCH.air, BENCH.air];
  /** the bench that had the black cover when the first comparison at noon was made, or null before it */
  firstBlack: 0 | 1 | null = null;
  solved = false;

  /** Set the time of day, kept to the hours the Sun's path covers. */
  setHour(hour: number): void {
    this.hour = Math.min(BENCH.lastHour, Math.max(BENCH.firstHour, hour));
  }

  /** Swap the two covers. The benches keep their temperatures. */
  swap(): void {
    this.covers = [this.covers[1], this.covers[0]];
  }

  /** The bench that has this cover on it. */
  benchWith(cover: Cover): 0 | 1 {
    return this.covers[0] === cover ? 0 : 1;
  }

  /** The thermometer standing on this bench, or -1. */
  thermometerOn(bench: 0 | 1): number {
    return this.placed.indexOf(bench);
  }

  /** The first bench with no thermometer on it, or null. */
  get freeBench(): Place {
    return this.thermometerOn(0) < 0 ? 0 : this.thermometerOn(1) < 0 ? 1 : null;
  }

  /** Stand a thermometer on a bench, or take it off (null). A bench holds one thermometer. Returns false if it is taken. */
  place(thermometer: 0 | 1, at: Place): boolean {
    if (at !== null && this.placed[1 - thermometer] === at) return false;
    this.placed[thermometer] = at;
    return true;
  }

  /** What the thermometer on the bench with this cover shows, in °C, or null if no thermometer stands there. */
  reads(cover: Cover): number | null {
    const t = this.thermometerOn(this.benchWith(cover));
    return t < 0 ? null : this.readings[t];
  }

  /** How much hotter the bench with the black cover reads than the one with the white cover, or null without both readings. */
  get gap(): number | null {
    const black = this.reads('black');
    const white = this.reads('white');
    return black === null || white === null ? null : black - white;
  }

  get atNoon(): boolean {
    return Math.abs(sunAngle(this.hour) - 90) <= BENCH.noonWithin;
  }

  /** True once the first comparison at noon has been made. */
  get compared(): boolean {
    return this.firstBlack !== null;
  }

  /**
   * The station is done when the student has seen, at noon and with a thermometer on each bench, the bench under
   * the black cover read clearly hotter, then swapped the covers and seen the other bench become the hotter one.
   */
  private judge(): void {
    if (this.solved || !this.atNoon) return;
    const gap = this.gap;
    if (gap === null || gap < BENCH.clearGap) return;
    const black = this.benchWith('black');
    if (this.firstBlack === null) this.firstBlack = black;
    else if (black !== this.firstBlack) this.solved = true;
  }

  /** Move the model on by dt seconds of station time. */
  step(dt: number): void {
    if (dt <= 0) return;
    const warm = Math.exp(-dt / BENCH.settle);
    const follow = Math.exp(-dt / BENCH.lag);
    for (const b of [0, 1] as const) {
      // towards the steady temperature, quickly at first and then more and more slowly as gain and loss even out
      const target = steady(this.covers[b], this.hour);
      this.benches[b] = target + (this.benches[b] - target) * warm;
    }
    for (const t of [0, 1] as const) {
      const at = this.placed[t];
      const touching = at === null ? BENCH.air : this.benches[at];
      this.readings[t] = touching + (this.readings[t] - touching) * follow;
    }
    this.judge();
  }
}
