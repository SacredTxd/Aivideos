// Fading light: how much of each colour of sunlight is left at a depth. Pure numbers, no 3D, so the unit tests
// can check every figure the station shows. The hall uses the same numbers to colour the sea outside the window.
//
// Each colour has a "half depth": that much water absorbs half of it, the next half depth absorbs half of what
// is left, and so on. Red has the smallest half depth, so it goes first; blue has the largest, so it reaches
// deepest.
import { LIGHT } from '../../data/ocean/ocean-fading-light';

export type BandId = (typeof LIGHT.bands)[number]['id'];

const band = (id: BandId) => LIGHT.bands.find((b) => b.id === id)!;

/** Fraction of one colour of sunlight left at a depth in metres: 1 at the surface. */
export const left = (id: BandId, depth: number): number => Math.pow(0.5, Math.max(0, depth) / band(id).halfDepth);

/** The depth in metres by which a colour has fallen to a fraction of what it was at the surface (1% if not given). */
export const goneBy = (id: BandId, fraction: number = LIGHT.gone): number => band(id).halfDepth * Math.log2(1 / fraction);

/** Fraction of all the sunlight left at a depth: the mean of the six colours. */
export const sunlightLeft = (depth: number): number => LIGHT.bands.reduce((sum, b) => sum + left(b.id, depth), 0) / LIGHT.bands.length;

/** True once less than 1% of a colour is left. */
export const gone = (id: BandId, depth: number): boolean => left(id, depth) < LIGHT.gone;

/**
 * For drawing: the red, green and blue parts of the light that is left, each from 0 to 1. Red and orange
 * light make the red part, yellow and green the green part, blue and violet the blue part.
 */
export function lightRGB(depth: number): [number, number, number] {
  return [0.6 * left('red', depth) + 0.4 * left('orange', depth), 0.25 * left('yellow', depth) + 0.75 * left('green', depth), 0.8 * left('blue', depth) + 0.2 * left('violet', depth)];
}

/** A fraction as the screen shows it: whole per cent, tenths below 10%, and "under 0.1%" at the end. */
export function percent(fraction: number): string {
  const p = fraction * 100;
  if (p >= 99.95) return '100%';
  if (p >= 10) return `${Math.round(p)}%`;
  if (p >= 0.1) return `${p.toFixed(1)}%`;
  return 'under 0.1%';
}

export type LogResult = 'ok' | 'shallow' | 'deep' | 'lamp' | 'done';

/** The steps of the "Try it": find where red has gone, light the tile with the lamp, find where the sunlight ends. */
export class FadingLightModel {
  /** 0 = find where the red tile turns grey, 1 = light it with the lamp, 2 = find where the sunlight ends, 3 = done */
  step: 0 | 1 | 2 | 3 = 0;
  redDepth: number | null = null;
  darkDepth: number | null = null;
  /** what the last log or lamp switch showed, for the hint line */
  message = '';

  get solved(): boolean {
    return this.step === 3;
  }

  /** The student logs the depth the submarine is holding at. */
  log(depth: number): LogResult {
    const d = Math.round(depth * 10) / 10;
    const at = d < 100 ? `${d.toFixed(1)} m` : `${Math.round(d)} m`;
    if (this.step === 3) return 'done';
    if (this.step === 1) {
      this.message = 'First switch the lamp on and look at the red tile.';
      return 'lamp';
    }
    if (this.step === 0) {
      if (d < LIGHT.redFrom) {
        this.message = `At ${at}, ${percent(left('red', d))} of the red light is left: the tile still looks red. Go deeper.`;
        return 'shallow';
      }
      if (d > LIGHT.redTo) {
        this.message = `Too deep: the red light had gone well above ${at}. Go back up.`;
        return 'deep';
      }
      this.redDepth = d;
      this.step = 1;
      this.message = `Logged ${at}: ${percent(left('red', d))} of the red light is left. Now switch on the lamp.`;
      return 'ok';
    }
    if (d < LIGHT.darkFrom) {
      this.message = `At ${at}, ${percent(left('blue', d))} of the blue light is left. Go deeper.`;
      return 'shallow';
    }
    if (d > LIGHT.darkTo) {
      this.message = 'Too deep: the sunlight ran out higher up. Go back up to about 1% of the blue light.';
      return 'deep';
    }
    this.darkDepth = d;
    this.step = 3;
    this.message = `Logged ${at}: only ${percent(left('blue', d))} of even the blue light is left. Little sunlight is left below about 200 m.`;
    return 'ok';
  }

  /** The student switches the lamp on or off at a depth. */
  lamp(on: boolean, depth: number): void {
    if (this.step !== 1 || !on) return;
    if (depth < LIGHT.redFrom) {
      this.message = 'Still red in the sunlight here. Go down until the tile looks grey, then try the lamp.';
      return;
    }
    this.step = 2;
    this.message = 'Red again in the white light of the lamp. Now log the depth where almost no sunlight is left.';
  }
}
