// The sundial's geometry: an equatorial dial. Its rod lies along the Earth's axis, which in Singapore (1.35° north)
// is all but level and points north. The band is half a ring round the rod, in the plane of the equator, so the
// shadow of the rod moves round it at a steady 15° an hour. Pure: no three.js.
import { SOLAR_NOON } from '../daylight';

const RAD = Math.PI / 180;

/** a direction as (east, up, south), like the world's axes */
export type Dir = { x: number; y: number; z: number };

/**
 * Where the rod's shadow falls on the band, in degrees from the lowest point, east positive, worked out from the
 * way to the Sun. It is the Sun's hour angle: with the Sun in the west the shadow lies to the east.
 */
export function shadowAngle(sun: Dir, latitude: number): number {
  const f = latitude * RAD;
  // two axes at right angles to the rod: east, and the way to the top of the sky's equator
  const toEast = sun.x;
  const toTop = sun.y * Math.cos(f) + sun.z * Math.sin(f);
  return Math.atan2(-toEast, toTop) / RAD;
}

/** Where a time on the clock is marked on the band, in degrees from the lowest point, east positive: 15° an hour from the moment the Sun is highest. */
export const hourMark = (minutes: number): number => (minutes - SOLAR_NOON) / 4;

/** The time on the clock that a place on the band stands for. */
export const timeAt = (degrees: number): number => SOLAR_NOON + degrees * 4;

/** the clock hours marked on the band */
export const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];

/** a time as it can be read from the scale: to the nearest five minutes */
export const read = (minutes: number): number => Math.round(minutes / 5) * 5;

/** how high the Sun must stand (the height of its unit vector) before the shadow is sharp enough to read */
export const READABLE = 0.05;
