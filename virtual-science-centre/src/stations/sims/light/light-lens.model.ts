// Optical bench: the working. A lit object, a thin converging lens and a screen stand on a rail. Distances
// are in centimetres from the lens: the object to its left, the screen to its right.
//
// A model. The lens is thin, so every ray is bent once, at the line through its optical centre. The image is
// found with the lens formula 1/f = 1/u + 1/v, which students are not asked to use: it only places the picture
// that the three rays of a ray diagram would also find. The screen counts as sharp within half a centimetre of
// the image. The bench is drawn three times life size: one centimetre of its scale is 3 cm long.

export const LENS = {
  /** focal length, in cm */
  f: 10,
  /** height of the lit object, in cm */
  objectHeight: 3,
  /** half the height of the lens, in cm */
  aperture: 7,
  /** how near and how far the object and the screen can slide, in cm from the lens */
  min: 4,
  max: 38,
  /** half the height of the screen, in cm */
  screenHalf: 12,
  startObject: 25,
  startScreen: 30,
  /** a button moves the object or the screen to the next multiple of this, in cm */
  step: 5,
  /** a slide by hand settles on a multiple of this, in cm */
  snap: 0.5,
  /** the screen is sharp within this distance of the image, in cm */
  sharp: 0.5,
  /** how long a picture must be held before it counts as found, in seconds */
  hold: 0.5,
  /** metres of bench for each centimetre of its scale */
  scale: 0.03,
} as const;

/**
 * Distance of the image from the lens, in cm, for an object u cm away. Positive: a real image on the far side.
 * Negative: a virtual image on the object's own side. At u = f the refracted rays are parallel and never
 * meet: Infinity.
 */
export function imageDistance(u: number, f: number = LENS.f): number {
  if (Math.abs(u - f) < 1e-9) return Infinity;
  return (u * f) / (u - f);
}

/** How many times taller than the object the image is. */
export function magnification(u: number, f: number = LENS.f): number {
  return Math.abs(imageDistance(u, f)) / u;
}

export type Size = 'diminished' | 'the same size' | 'magnified';
export interface ImageKind {
  nature: 'real' | 'virtual';
  way: 'inverted' | 'upright';
  size: Size;
}

/** What kind of image the lens forms of an object u cm away, or null at u = f, where none forms. */
export function describe(u: number, f: number = LENS.f): ImageKind | null {
  if (Math.abs(u - f) < 1e-9) return null;
  if (u < f) return { nature: 'virtual', way: 'upright', size: 'magnified' };
  const m = magnification(u, f);
  return { nature: 'real', way: 'inverted', size: Math.abs(m - 1) < 1e-9 ? 'the same size' : m < 1 ? 'diminished' : 'magnified' };
}

/** Where the object stands, in the words of a ray diagram. */
export function zone(u: number, f: number = LENS.f): string {
  if (Math.abs(u - 2 * f) < 1e-9) return 'at 2F';
  if (Math.abs(u - f) < 1e-9) return 'at F';
  return u > 2 * f ? 'beyond 2F' : u > f ? 'between F and 2F' : 'between F and the lens';
}

/**
 * The three rays of a ray diagram, from the top of the object. x is in cm along the principal axis (the lens
 * at 0, the object at -u) and the height y is in cm above the axis.
 *   parallel  leaves parallel to the principal axis and is refracted through the focal point F on the far side
 *   centre    passes through the optical centre and is not deviated
 *   focal     passes through the focal point F on the near side (or, for an object inside F, travels as if it
 *             had come from F) and is refracted parallel to the principal axis
 */
export type RayName = 'parallel' | 'centre' | 'focal';
export const RAYS: readonly RayName[] = ['parallel', 'centre', 'focal'];

/** Height at which a ray meets the lens. */
export function atLens(ray: RayName, u: number, h: number = LENS.objectHeight, f: number = LENS.f): number {
  if (ray === 'parallel') return h;
  if (ray === 'centre') return 0;
  return (h * f) / (f - u);
}

/** Height of a ray x cm beyond the lens (x >= 0). A negative x follows the refracted ray backwards, as a virtual ray. */
export function afterLens(ray: RayName, x: number, u: number, h: number = LENS.objectHeight, f: number = LENS.f): number {
  if (ray === 'parallel') return h * (1 - x / f);
  if (ray === 'centre') return (-h * x) / u;
  return atLens('focal', u, h, f);
}

/** Does the ray meet the glass, or pass above or below the lens? */
export function meetsLens(ray: RayName, u: number): boolean {
  return Math.abs(atLens(ray, u)) <= LENS.aperture + 1e-9;
}

/**
 * Radius, in cm, of the blurred disc that one point of the object makes on a screen s cm beyond the lens: a
 * ray through the edge of the lens (height a) is at height a(1 - s(1/f - 1/u)) there. It is zero at the image.
 */
export function blur(u: number, s: number, f: number = LENS.f): number {
  return LENS.aperture * Math.abs(1 - s * (1 / f - 1 / u));
}

/** Is a screen s cm beyond the lens at the image, near enough to be sharp? */
export function isSharp(u: number, s: number): boolean {
  const v = imageDistance(u);
  return v > 0 && Number.isFinite(v) && Math.abs(s - v) <= LENS.sharp + 1e-9;
}

/** Height of the picture on the screen, in cm: negative means upside down. The ray through the optical centre sets it. */
export function onScreen(u: number, s: number, h: number = LENS.objectHeight): number {
  return (-h * s) / u;
}

export type View = 'screen' | 'eye';
export type Found = 'diminished' | 'magnified' | 'magnifier';
export const FINDS: readonly Found[] = ['diminished', 'magnified', 'magnifier'];

const clamp = (v: number): number => Math.max(LENS.min, Math.min(LENS.max, v));
const settle = (v: number): number => Math.round(clamp(v) / LENS.snap) * LENS.snap;

/** The station's state: where the object and the screen stand, how the student is looking, and what has been found. */
export class LensModel {
  u: number = LENS.startObject;
  s: number = LENS.startScreen;
  view: View = 'screen';
  readonly found: Record<Found, boolean> = { diminished: false, magnified: false, magnifier: false };
  private rest = 0;

  get solved(): boolean {
    return FINDS.every((k) => this.found[k]);
  }
  /** where the image is, in cm from the lens (see imageDistance) */
  get v(): number {
    return imageDistance(this.u);
  }
  get sharp(): boolean {
    return this.view === 'screen' && isSharp(this.u, this.s);
  }
  /** the magnifying glass: the object inside F, looked at through the lens */
  get magnifier(): boolean {
    return this.view === 'eye' && this.u < LENS.f - 1e-9;
  }
  /** a real image forms, but beyond the end of the rail */
  get offRail(): boolean {
    return this.u > LENS.f && this.v > LENS.max + LENS.sharp;
  }

  setObject(u: number): void {
    this.u = settle(u);
  }
  setScreen(s: number): void {
    this.s = settle(s);
  }
  /** A button: slide the object or the screen to the next 5 cm mark, further from the lens (+1) or closer to it (-1). */
  nudge(what: 'object' | 'screen', way: 1 | -1): void {
    const now = what === 'object' ? this.u : this.s;
    const next = way > 0 ? Math.floor(now / LENS.step + 1e-9) * LENS.step + LENS.step : Math.ceil(now / LENS.step - 1e-9) * LENS.step - LENS.step;
    if (what === 'object') this.setObject(next);
    else this.setScreen(next);
  }

  /** What the student has in front of them now that would count, if anything. */
  get showing(): Found | null {
    if (this.magnifier) return 'magnifier';
    if (!this.sharp) return null;
    const kind = describe(this.u);
    return kind?.size === 'diminished' ? 'diminished' : kind?.size === 'magnified' ? 'magnified' : null;
  }

  /** Returns what has just been found, if anything. */
  step(dt: number): Found | null {
    const now = this.showing;
    if (!now || this.found[now]) {
      this.rest = 0;
      return null;
    }
    this.rest += dt;
    if (this.rest < LENS.hold) return null;
    this.rest = 0;
    this.found[now] = true;
    return now;
  }
}
