// The numbers of the hull station: the pressure the water adds at a depth (p = hρg), the force it puts on an
// area (F = pA), and the test chamber, whose pump raises the pressure click by click until the box hull and
// then the thin round hull dent. No three.js here, so the unit test can work every figure.
import { HULL } from '../../data/ocean/ocean-hull';

/** Pressure the water adds at a depth, in pascals: p = hρg. */
export const pressureAt = (depth: number): number => depth * HULL.density * HULL.g;
/** Force on a flat area at a pressure, in newtons: F = pA. Pressure in pascals, area in m². */
export const forceOn = (pressure: number, area: number): number => pressure * area;
/** The depth of seawater that adds a pressure, in metres: h = p ÷ (ρg). */
export const depthFor = (pressure: number): number => pressure / (HULL.density * HULL.g);

/**
 * A whole number as the brief writes it: 3000, 10 250, 307 500. The gap is a no-break space, so a number is
 * never split over two lines.
 */
export function group(n: number): string {
  const s = String(Math.round(n));
  return s.length <= 4 ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
}
/** A pressure in pascals, written in kilopascals. */
export const kPa = (pressure: number): string => `${group(pressure / 1000)} kPa`;
export const newtons = (force: number): string => `${group(force)} N`;

/** what a stroke of the pump brought about */
export type HullEvent = 'box' | 'thin' | 'full';

/** clicks of the pump from nothing to the pressure of the brief's depth */
export const CLICKS = HULL.depth / HULL.click;

/** The test chamber: three model hulls in water, a pump and a release valve. */
export class HullModel {
  /** clicks of the pump so far */
  clicks = 0;
  /** the pressure at which the box hull dented, as metres of seawater; null while it holds */
  boxAt: number | null = null;
  /** the same for the round hull with the thin wall */
  thinAt: number | null = null;
  /** true once the thick round hull has been taken to the pressure of the brief's depth */
  solved = false;

  /** the depth of sea whose water adds the chamber's pressure, in metres */
  get depth(): number {
    return this.clicks * HULL.click;
  }
  /** the pressure the water in the chamber adds, in pascals */
  get pressure(): number {
    return pressureAt(this.depth);
  }
  /** the force that pressure would put on the brief's porthole, in newtons */
  get force(): number {
    return forceOn(this.pressure, HULL.porthole);
  }
  get full(): boolean {
    return this.clicks >= CLICKS;
  }
  /** how many hulls have dented: the box always goes first */
  get dented(): 0 | 1 | 2 {
    return this.thinAt !== null ? 2 : this.boxAt !== null ? 1 : 0;
  }
  /** 0 nothing dented yet, 1 the box has dented, 2 the thin round hull too, 3 done */
  get step(): number {
    return this.solved ? 3 : this.dented;
  }

  /** Raise the pressure by so many clicks. The safety valve stops it at the pressure of the brief's depth. */
  pump(clicks: number): HullEvent[] {
    const events: HullEvent[] = [];
    for (let i = 0; i < clicks && this.clicks < CLICKS; i++) {
      this.clicks++;
      if (this.boxAt === null && this.depth >= HULL.boxDents) {
        this.boxAt = this.depth;
        events.push('box');
      }
      if (this.thinAt === null && this.depth >= HULL.thinDents) {
        this.thinAt = this.depth;
        events.push('thin');
      }
      if (this.clicks === CLICKS) {
        this.solved = true;
        events.push('full');
      }
    }
    return events;
  }

  /** Let the pressure out and fit three new hulls. */
  release(): void {
    this.clicks = 0;
    this.boxAt = null;
    this.thinAt = null;
  }
}
