// The sky by the clock, worked for Singapore on 23 December 2026 and checked against what an almanac says of that day.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Atmosphere } from '../../src/core/types';
import { LATITUDE, SOLAR_NOON, byTheClock, celestial, daylight, makeDaylight, moonAt, siderealAngle, skyTurn, starAt, sunAt } from '../../src/world/daylight';
import { LINES, STARS, STAR_NAMES } from '../../src/world/stars.data';

const RAD = Math.PI / 180;
const at = (h: number, m = 0): number => h * 60 + m;
/** height above the horizon and bearing from north through east, in degrees */
const aim = (v: THREE.Vector3): { up: number; bearing: number } => ({ up: Math.asin(v.y) / RAD, bearing: (Math.atan2(v.x, -v.z) / RAD + 360) % 360 });
/** the first minute from `from` at which the sun's middle crosses the horizon */
const crossing = (from: number): number => {
  const up = sunAt(from).y > 0;
  let m = from;
  while (sunAt(m).y > 0 === up) m += 0.5;
  return m;
};

describe('the Sun over Singapore on 23 December', () => {
  it('rises in the east-south-east at about five past seven and sets in the west-south-west at about seven', () => {
    // the almanac has 7:02 am and 7:05 pm, which count the bending of light by the air and the Sun's upper edge
    // (0.83° below the horizon, some 3.6 minutes at this latitude)
    expect(crossing(at(6))).toBeGreaterThan(at(7, 3));
    expect(crossing(at(6))).toBeLessThan(at(7, 9));
    expect(crossing(at(18))).toBeGreaterThan(at(18, 58));
    expect(crossing(at(18))).toBeLessThan(at(19, 4));
    expect(aim(sunAt(at(7, 6))).bearing).toBeCloseTo(113.4, 0);
    expect(aim(sunAt(at(19, 1))).bearing).toBeCloseTo(246.6, 0);
  });

  it('is highest at four minutes past one, 65° up and due south', () => {
    expect(SOLAR_NOON).toBeCloseTo(at(13, 3.7), 0);
    const noon = aim(sunAt(SOLAR_NOON));
    expect(noon.up).toBeCloseTo(90 - (LATITUDE + 23.43), 1);
    expect(noon.bearing).toBeCloseTo(180, 5);
    expect(sunAt(SOLAR_NOON - 60).y).toBeLessThan(sunAt(SOLAR_NOON).y);
  });

  it('has the full Moon opposite it: rising as it sets, and high in the north at midnight', () => {
    expect(moonAt(at(19, 30)).y).toBeGreaterThan(0);
    expect(moonAt(at(18, 30)).y).toBeLessThan(0);
    expect(aim(moonAt(at(20))).bearing).toBeLessThan(90);
    expect(aim(moonAt(at(24))).up).toBeGreaterThan(55);
  });
});

describe('the stars', () => {
  it('turn once in 23 h 56 min', () => {
    const turned = siderealAngle(at(24)) - siderealAngle(at(0));
    expect((turned + 360) % 360).toBeCloseTo(0.9856, 3);
  });

  it('stand where a star chart for the evening has them', () => {
    // sidereal time in Singapore at 8 pm on 23 December is a little after 1 h
    expect(siderealAngle(at(20)) / 15).toBeCloseTo(1.05, 1);
    // Orion's Betelgeuse is low in the east as it gets dark and high by midnight; Polaris sits on the northern horizon
    const betelgeuse = (m: number) => aim(starAt(88.79, 7.41, m));
    expect(betelgeuse(at(20)).up).toBeGreaterThan(10);
    expect(betelgeuse(at(20)).up).toBeLessThan(30);
    expect(betelgeuse(at(20)).bearing).toBeGreaterThan(75);
    expect(betelgeuse(at(20)).bearing).toBeLessThan(90);
    expect(betelgeuse(at(24)).up).toBeGreaterThan(65);
    expect(Math.abs(aim(starAt(37.95, 89.26, at(21))).up - LATITUDE)).toBeLessThan(0.8);
  });

  it('are turned as one by the sky\'s own matrix', () => {
    const m = at(21, 17);
    const turn = skyTurn(m);
    for (const [ra, dec] of [[101.29, -16.72], [213.9, 19.18], [0, 0], [300, -70]]) {
      const a = celestial(ra, dec).applyMatrix4(turn);
      const b = starAt(ra, dec, m);
      expect(a.distanceTo(b)).toBeLessThan(1e-9);
    }
    expect(turn.determinant()).toBeCloseTo(1, 9);
  });

  it('come from the catalogue: brightest first, with Sirius at the head', () => {
    expect(STARS.length % 4).toBe(0);
    for (let i = 6; i < STARS.length; i += 4) expect(STARS[i]).toBeGreaterThanOrEqual(STARS[i - 4]);
    expect([STARS[0] / 100, STARS[1] / 100, STARS[2] / 100]).toEqual([101.29, -16.72, -1.44]);
    expect(STAR_NAMES.map((s) => s[0])).toContain('Betelgeuse');
    expect(Object.keys(LINES)).toHaveLength(88);
  });
});

describe('the light by the clock', () => {
  it('is full by day, orange at sunset, and dark at night with the Moon for a lamp', () => {
    const [noon, dusk, night] = [at(13), at(18, 50), at(22)].map((m) => daylight(m));
    expect([noon.day, noon.dusk, noon.night]).toEqual([1, 0, 0]);
    expect(dusk.dusk).toBeGreaterThan(0.6);
    expect([night.day, night.dusk, night.night]).toEqual([0, 0, 1]);
    expect(noon.air.sun).toBeGreaterThan(3);
    expect(night.air.sun).toBeLessThan(0.8);
    expect(night.air.sun).toBeGreaterThan(0.2);
    expect(night.air.env).toBeLessThan(0.3);
    // shadows never grow endless: the light comes from above the ground at every hour
    for (let m = 0; m < 1440; m += 7) expect(daylight(m).lit.y).toBeGreaterThan(0.19);
  });

  it('never jumps from one minute to the next', () => {
    let last = daylight(0);
    for (let m = 1; m <= 1440; m++) {
      const now = daylight(m);
      expect(Math.abs(now.air.sun - last.air.sun), `at ${m}`).toBeLessThan(0.12);
      // the light may change sides only while it is out
      if (now.lit.angleTo(last.lit) > 0.1) expect(now.air.sun, `at ${m}`).toBeLessThan(0.12);
      last = now;
    }
  });

  it('leaves a hall its own lamps at night, and darkens what it says of the open air', () => {
    const night = daylight(at(22));
    const day = daylight(at(13));
    const out = makeDaylight().air;
    const indoors: Partial<Atmosphere> = { sun: 0.5, fill: 1, fog: 0xf0e8dd, lamps: [{ position: [0, 3, 0], colour: 0xffffff, intensity: 10, distance: 10 }] };
    byTheClock(night, indoors, out);
    expect(out.fill).toBeGreaterThan(0.6);
    expect(out.fog).toBe(0xf0e8dd);
    expect(out.sun).toBeLessThan(0.15);
    expect(out.lamps).toHaveLength(1);
    const forest: Partial<Atmosphere> = { fog: 0xbfd8dc, fill: 0.62 };
    byTheClock(day, forest, out);
    expect(out.fill).toBeCloseTo(0.62, 2);
    expect(out.lamps).toHaveLength(0);
    byTheClock(night, forest, out);
    expect(new THREE.Color(out.fog).g).toBeLessThan(0.12);
  });

  it('shows the sky through a dark hall’s door only while the student is in that hall', () => {
    const out = makeDaylight().air;
    const day = daylight(at(10));
    const door = { west: 1, east: 4, top: 3, z: 46 };
    byTheClock(day, { sky: false, door }, out);
    expect([out.sky, out.door]).toEqual([false, door]);
    byTheClock(day, { fill: 0.6 }, out);
    expect([out.sky, out.door]).toEqual([true, null]);
    byTheClock(day, null, out);
    expect([out.sky, out.door]).toEqual([true, null]);
  });
});
