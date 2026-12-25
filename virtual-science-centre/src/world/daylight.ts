// The sky by the clock: where the Sun, the Moon and the stars stand, and how light it is. The places are worked out
// for Singapore (1.35° north, 103.82° east, eight hours ahead of universal time) on 23 December 2026, when the Moon
// is full: a full Moon stands opposite the Sun, so it rises as the Sun sets.
// Directions are in the world's own axes: +x east, +y up, +z south.
import * as THREE from 'three';
import { smooth } from '../core/math';
import type { Atmosphere, Lamp } from '../core/types';

const RAD = Math.PI / 180;
export const LATITUDE = 1.35;
export const LONGITUDE = 103.82;
const ZONE_HOURS = 8;
/** the Sun is furthest south in late December */
const SUN_DECLINATION = -23.43;
/** the Sun is highest at 13:04: twelve o'clock, plus four minutes for each degree Singapore lies west of the 120° its clocks are set by, less the equation of time (one minute on this day) */
export const SOLAR_NOON = 12 * 60 + (ZONE_HOURS * 15 - LONGITUDE) * 4 - 1;
/** Greenwich mean sidereal time at 0 h universal time on 23 December 2026 (Julian date 2461397.5), in hours */
const SIDEREAL_START = (18.697374558 + 24.06570982441908 * (2461397.5 - 2451545)) % 24;
/** the sky turns once in 23 h 56 min, a little faster than the clock */
const SIDEREAL_RATE = 1.00273790935;

/** Local sidereal time in degrees: the right ascension that is on the meridian now. `minutes` is the clock in Singapore. */
export function siderealAngle(minutes: number): number {
  const hours = SIDEREAL_START + (minutes / 60 - ZONE_HOURS) * SIDEREAL_RATE + LONGITUDE / 15;
  return (((hours % 24) + 24) % 24) * 15;
}

/** The way to a point in the sky from its declination and its hour angle (degrees west of the meridian). */
function direction(declination: number, hourAngle: number, out: THREE.Vector3): THREE.Vector3 {
  const d = declination * RAD;
  const h = hourAngle * RAD;
  const f = LATITUDE * RAD;
  const east = -Math.cos(d) * Math.sin(h);
  const north = Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.cos(h) * Math.sin(f);
  const up = Math.sin(d) * Math.sin(f) + Math.cos(d) * Math.cos(h) * Math.cos(f);
  return out.set(east, up, -north);
}

export const sunAt = (minutes: number, out = new THREE.Vector3()): THREE.Vector3 => direction(SUN_DECLINATION, (minutes - SOLAR_NOON) / 4, out);
/** The full Moon, opposite the Sun. */
export const moonAt = (minutes: number, out = new THREE.Vector3()): THREE.Vector3 => sunAt(minutes, out).negate();
/** Where a star stands, from its right ascension and declination in degrees. Below the horizon when y is negative. */
export const starAt = (ra: number, dec: number, minutes: number, out = new THREE.Vector3()): THREE.Vector3 => direction(dec, siderealAngle(minutes) - ra, out);

/** A unit vector in the sky's own frame: x towards right ascension 0 h, y towards 6 h, z to the north celestial pole. */
export function celestial(ra: number, dec: number, out = new THREE.Vector3()): THREE.Vector3 {
  const a = ra * RAD;
  const d = dec * RAD;
  return out.set(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d));
}
/** Turns the sky's own frame (see `celestial`) to where it stands at this time. */
export function skyTurn(minutes: number, out = new THREE.Matrix4()): THREE.Matrix4 {
  const t = siderealAngle(minutes) * RAD;
  const f = LATITUDE * RAD;
  const [s, c] = [Math.sin(t), Math.cos(t)];
  const [sf, cf] = [Math.sin(f), Math.cos(f)];
  return out.set(-s, c, 0, 0, cf * c, cf * s, sf, 0, sf * c, sf * s, -cf, 0, 0, 0, 0, 1);
}

export interface Daylight {
  /** towards the Sun and towards the Moon */
  sun: THREE.Vector3;
  moon: THREE.Vector3;
  /** towards whichever of them lights the ground, kept off the horizon so shadows stay a sensible length */
  lit: THREE.Vector3;
  /** colour of that light */
  tint: THREE.Color;
  /** 1 by day, 0 once it is dark */
  day: number;
  /** 1 at sunrise and sunset, 0 by day and at night */
  dusk: number;
  /** 0 by day, 1 once it is dark: lamps, stars and lit windows go by this */
  night: number;
  /** light and air outdoors */
  air: Atmosphere;
}

const rgb = (r: number, g: number, b: number): THREE.Color => new THREE.Color().setRGB(r, g, b);
/** by day, at sunset, at night */
const FOG = [rgb(0.74, 0.83, 0.93), rgb(0.78, 0.55, 0.46), rgb(0.035, 0.055, 0.115)];
const BACK = [rgb(0.62, 0.74, 0.9), rgb(0.6, 0.45, 0.45), rgb(0.02, 0.03, 0.07)];
const FILL_SKY = [new THREE.Color(0xc4dcff), new THREE.Color(0xe8b8a8), new THREE.Color(0x6f8fd8)];
const FILL_GROUND = [new THREE.Color(0x7a8660), new THREE.Color(0x6d5b50), new THREE.Color(0x222a3c)];
const SUN_HIGH = new THREE.Color(0xfff0d8);
const SUN_LOW = new THREE.Color(0xff9a4a);
const MOONLIGHT = new THREE.Color(0x9fbcff);

export function makeDaylight(): Daylight {
  return {
    sun: new THREE.Vector3(),
    moon: new THREE.Vector3(),
    lit: new THREE.Vector3(),
    tint: new THREE.Color(),
    day: 1,
    dusk: 0,
    night: 0,
    air: { fog: 0, fogDensity: 0.0042, exposure: 1, sun: 3.4, fill: 0.55, fillSky: 0, fillGround: 0, sky: true, door: null, background: 0, lamps: [], env: 1 },
  };
}

const mixed = new THREE.Color();
const blend = (set: THREE.Color[], dusk: number, night: number): number => mixed.copy(set[0]).lerp(set[1], dusk * 0.85).lerp(set[2], night).getHex();
/** the lowest the light comes from, as the height of its unit vector */
const LOWEST_LIGHT = 0.2;

/** Work out the light for a time on the clock, in minutes since midnight. */
export function daylight(minutes: number, out: Daylight = makeDaylight()): Daylight {
  sunAt(minutes, out.sun);
  moonAt(minutes, out.moon);
  const up = out.sun.y;
  out.day = smooth(-0.1, 0.22, up);
  out.night = 1 - smooth(-0.16, 0.02, up);
  out.dusk = smooth(0.34, 0.06, up) * (1 - out.night);
  const sunny = 3.4 * smooth(0, 0.3, up);
  const moonlit = 0.62 * smooth(0.03, 0.4, out.moon.y);
  out.lit.copy(up > 0 ? out.sun : out.moon);
  if (out.lit.y < LOWEST_LIGHT) {
    const flat = Math.hypot(out.lit.x, out.lit.z) || 1;
    const k = Math.sqrt(1 - LOWEST_LIGHT * LOWEST_LIGHT) / flat;
    out.lit.set(out.lit.x * k, LOWEST_LIGHT, out.lit.z * k);
  }
  if (up > 0) out.tint.copy(SUN_LOW).lerp(SUN_HIGH, smooth(0.05, 0.5, up));
  else out.tint.copy(MOONLIGHT);
  const a = out.air;
  a.fog = blend(FOG, out.dusk, out.night);
  a.background = blend(BACK, out.dusk, out.night);
  a.fillSky = blend(FILL_SKY, out.dusk, out.night);
  a.fillGround = blend(FILL_GROUND, out.dusk, out.night);
  a.sun = sunny + moonlit;
  a.fill = 0.55 - 0.05 * out.dusk - 0.1 * out.night;
  a.exposure = 1 + 0.15 * out.night;
  a.env = 1 - 0.3 * out.dusk - 0.86 * out.night;
  return out;
}

const _a = new THREE.Color();
const _b = new THREE.Color();
/** by day at noon: what a hall's own figures were chosen beside */
const NOON = makeDaylight().air;
daylight(SOLAR_NOON, { ...makeDaylight(), air: NOON });

/** `over` as it looks now, when it was chosen to stand where `noon` does by day. */
const dimmed = (over: number, noon: number, now: number): number => {
  _a.setHex(noon);
  _b.setHex(now);
  const [r, g, b] = [_b.r / Math.max(0.02, _a.r), _b.g / Math.max(0.02, _a.g), _b.b / Math.max(0.02, _a.b)];
  _a.setHex(over);
  return _a.setRGB(Math.min(1, _a.r * r), Math.min(1, _a.g * g), Math.min(1, _a.b * b)).getHex();
};

/**
 * The light and air where the student is: the outdoors as it is at this hour, with what a hall changes of it. The
 * halls name their own light as it is by day. Indoors (a hall that brings lamps of its own) the lamps go on burning
 * and only the daylight that comes in fades; under the open sky, or under water, everything a hall names darkens too.
 */
export function byTheClock(light: Daylight, over: Partial<Atmosphere> | null, out: Atmosphere): Atmosphere {
  const air = light.air;
  Object.assign(out, air);
  out.lamps = [] as Lamp[];
  if (!over) return out;
  Object.assign(out, over);
  const sunlight = Math.min(1, air.sun / NOON.sun);
  if (over.sun !== undefined) out.sun = over.sun * sunlight;
  // a hall that lights itself: its lamps are on day and night
  if (over.lamps?.length && over.fill !== undefined) {
    out.fill = over.fill * (0.72 + 0.28 * (1 - light.night));
    out.env = over.env ?? 0.55 + 0.45 * (1 - light.night);
    return out;
  }
  if (over.fill !== undefined) out.fill = over.fill * (air.fill / NOON.fill) * (over.sky === false ? 0.35 + 0.65 * sunlight : 1);
  if (over.env !== undefined) out.env = over.env * air.env;
  for (const key of ['fog', 'background', 'fillSky', 'fillGround'] as const) {
    const own = over[key];
    if (own !== undefined) out[key] = dimmed(own, NOON[key], air[key]);
  }
  return out;
}
