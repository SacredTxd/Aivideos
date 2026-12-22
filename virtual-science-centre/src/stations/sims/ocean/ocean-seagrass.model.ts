// Seagrass and plankton: how fast a cage of seagrass gives off bubbles of oxygen at a depth. Pure numbers, no
// 3D, so the unit tests can check every figure the station shows.
//
// The light at a depth comes from the fading light station's model, so the two stations agree. The rate of
// photosynthesis follows the textbook graph for a limiting factor: it rises in step with the light intensity
// until another factor limits it, then stays level.
import { SEAGRASS } from '../../data/ocean/ocean-seagrass';
import { sunlightLeft } from './ocean-fading-light.model';

/** Fraction of the surface sunlight left at a depth in metres: 1 at the surface. */
export const lightAt = (depth: number): number => sunlightLeft(depth);

/** Bubbles in one count at a light intensity given as a fraction of the surface light. */
export const rateFor = (light: number): number => SEAGRASS.maxRate * Math.min(1, Math.max(0, light) / SEAGRASS.saturation);

/** Bubbles in one count at a depth in metres, before rounding. */
export const rateAt = (depth: number): number => rateFor(lightAt(depth));

/** Whole bubbles counted in one count at a depth. */
export const bubblesAt = (depth: number): number => Math.round(rateAt(depth));

/** True where light is the limiting factor. */
export const lightLimits = (depth: number): boolean => lightAt(depth) < SEAGRASS.saturation;

/** The count that the last task asks for: half the bubbles made at the surface. */
export const HALF = SEAGRASS.maxRate * SEAGRASS.findFraction;

export const depthText = (depth: number): string => `${depth.toFixed(1)} m`;
/** Light as a percentage of the light at the surface, to one decimal place, so that every bubble count can be worked from the figure shown. */
export const percent = (fraction: number): string => (fraction >= 0.9995 ? '100%' : `${(fraction * 100).toFixed(1)}%`);

export interface Reading {
  /** metres, to a tenth */
  depth: number;
  /** fraction of the surface light */
  light: number;
  bubbles: number;
}

export type CountResult = 'ok' | 'extra' | 'more' | 'fewer' | 'done';
export type SeagrassEvent = 'bubble' | 'moved' | CountResult;

/**
 * The winch, the stream of bubbles and the steps of the "Try it": count at 0 m, 10 m and 20 m, then find the
 * depth where the plant makes half as many bubbles as at the surface.
 */
export class SeagrassModel {
  /** metres of cable paid out: the depth of the cage */
  depth = 0;
  /** 0 to 2 = count at the set depths, 3 = find the depth for half the bubbles, 4 = done */
  step: 0 | 1 | 2 | 3 | 4 = 0;
  readonly readings: Reading[] = [];
  message = '';
  /** how far the handle has turned in all, in turns: positive lowers the cage */
  turns = 0;
  /** seconds of the present count so far, or -1 when nothing is being counted */
  counting = -1;
  /** bubbles in the present count so far, or in the last one */
  counted = 0;
  readonly events: SeagrassEvent[] = [];
  private target: number | null = null;
  /** how far along the plant is towards its next bubble, from 0 to 1 */
  private phase = 0;

  get solved(): boolean {
    return this.step === 4;
  }
  get perTurn(): number {
    return SEAGRASS.perTurn;
  }
  get running(): boolean {
    return this.target !== null;
  }
  /** the depth the present step asks for, or null */
  get want(): number | null {
    const depths: readonly number[] = SEAGRASS.readings;
    return this.step < 3 ? depths[this.step] : null;
  }

  /** The student turns the handle by hand: positive turns lower the cage. */
  crank(turns: number): void {
    this.target = null;
    this.move(turns * this.perTurn);
  }

  /** A button: run the winch one turn down (1) or up (-1). */
  turn(direction: 1 | -1): void {
    const from = this.target ?? this.depth;
    this.target = Math.min(SEAGRASS.cable, Math.max(0, Math.round((from + direction * this.perTurn) * 10) / 10));
  }

  /** The student presses the count button. */
  startCount(): boolean {
    if (this.counting >= 0 || this.running) return false;
    this.counting = 0;
    this.counted = 0;
    // start half way to the next bubble, so the count comes out as the rate rounded to a whole bubble
    this.phase = 0.5;
    return true;
  }

  update(dt: number): void {
    if (this.target !== null) {
      const left = this.target - this.depth;
      const most = (this.perTurn / SEAGRASS.turnSeconds) * dt;
      if (Math.abs(left) <= most) {
        this.move(left);
        this.depth = this.target;
        this.target = null;
      } else this.move(Math.sign(left) * most);
    }
    // the plant bubbles all the time; a count just counts them
    let step = dt;
    let ends = false;
    if (this.counting >= 0 && this.counting + dt >= SEAGRASS.countSeconds) {
      step = SEAGRASS.countSeconds - this.counting;
      ends = true;
    }
    this.phase += (rateAt(this.depth) / SEAGRASS.countSeconds) * step;
    while (this.phase >= 1) {
      this.phase -= 1;
      this.events.push('bubble');
      if (this.counting >= 0) this.counted++;
    }
    if (this.counting >= 0) {
      this.counting += step;
      if (ends) this.finish();
    }
  }

  private move(metres: number): void {
    const next = Math.min(SEAGRASS.cable, Math.max(0, this.depth + metres));
    if (next !== this.depth && this.counting >= 0) {
      this.counting = -1;
      this.message = 'The cage moved, so the count stopped. Keep it still and count again.';
      this.events.push('moved');
    }
    this.turns += (next - this.depth) / this.perTurn;
    this.depth = next;
  }

  /** The ten seconds are up: log the reading and see what it does for the task. */
  private finish(): void {
    this.counting = -1;
    const depth = Math.round(this.depth * 10) / 10;
    const bubbles = bubblesAt(this.depth);
    this.counted = bubbles;
    const light = lightAt(this.depth);
    if (this.readings.length >= SEAGRASS.points) this.readings.splice(SEAGRASS.readings.length, 1);
    this.readings.push({ depth, light, bubbles });
    const at = `${bubbles} bubbles at ${depthText(depth)}`;
    let result: CountResult;
    if (this.step === 4) {
      this.message = `Logged ${at}.`;
      result = 'done';
    } else if (this.step < 3) {
      const want = this.want ?? 0;
      if (Math.abs(this.depth - want) > SEAGRASS.readWithin) {
        this.message = `Logged ${at}. The task still needs a count at ${want} m.`;
        result = 'extra';
      } else {
        result = 'ok';
        if (this.step === 0) this.message = `${bubbles} bubbles in full light. Now count at ${SEAGRASS.readings[1]} m.`;
        else if (this.step === 1) this.message = `Still ${bubbles} with ${percent(light)} of the light: another factor limits the rate. Now try ${SEAGRASS.readings[2]} m.`;
        else this.message = `${bubbles} bubbles: light is now the limiting factor. Find the depth that gives ${HALF}, half as many as at the surface.`;
        this.step = (this.step + 1) as 1 | 2 | 3;
      }
    } else if (Math.abs(bubbles - HALF) <= SEAGRASS.findWithin) {
      this.step = 4;
      result = 'ok';
      this.message = `Found: ${at}, with ${percent(light)} of the light. Less light means slower photosynthesis.`;
    } else if (bubbles > HALF) {
      this.message = `${at}: more than ${HALF}. Lower it, where there is less light.`;
      result = 'more';
    } else {
      this.message = `${at}: fewer than ${HALF}. Raise it, to where there is more light.`;
      result = 'fewer';
    }
    this.events.push(result);
  }
}
