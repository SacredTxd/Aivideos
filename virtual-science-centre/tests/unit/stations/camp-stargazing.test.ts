import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/camp/camp-stargazing';
import { apart, HOURS, LOWEST, PER_HOUR, placeOf, StargazingModel, target, targetsAt, wind } from '../../../src/stations/sims/camp/camp-stargazing.model';
import { LATITUDE, starAt } from '../../../src/world/daylight';
import { LINES } from '../../../src/world/stars.data';

const RAD = Math.PI / 180;

describe('the sky', () => {
  it('has every star where the game draws it', () => {
    for (const t of targetsAt(21 * 60)) {
      const p = placeOf(t.ra, t.dec, 21 * 60);
      const v = starAt(t.ra, t.dec, 21 * 60);
      expect(Math.sin(p.altitude * RAD)).toBeCloseTo(v.y, 9);
      expect(Math.sin(p.azimuth * RAD) * Math.cos(p.altitude * RAD)).toBeCloseTo(v.x, 9);
      expect(-Math.cos(p.azimuth * RAD) * Math.cos(p.altitude * RAD)).toBeCloseTo(v.z, 9);
    }
  });
  it('turns 15 degrees in an hour', () => {
    expect(PER_HOUR).toBeCloseTo(15.04, 2);
    expect(360 / 24).toBe(15);
    expect(Math.round(PER_HOUR * HOURS)).toBe(30);
    // on the equator of the sky a star moves by just that angle: Alnilam, in the belt of Orion, lies 1.2 degrees from it
    expect(apart(placeOf(84.05, -1.2, 1200), placeOf(84.05, -1.2, 1260))).toBeCloseTo(15.04, 1);
  });
  it('has the Pole Star at the horizon and shows nearly all of the sky', () => {
    expect(LATITUDE).toBe(1.35);
    expect(placeOf(0, 90, 1200).altitude).toBeCloseTo(1.35, 9);
    // a star rises here if it lies within 88.65 degrees of the sky's equator
    expect(90 - LATITUDE).toBeCloseTo(88.65, 9);
  });
  it('lets a star that rises due east climb almost straight up', () => {
    const rise = [...Array(1440).keys()].find((m) => placeOf(84, 0, 720 + m).altitude > 0)!;
    expect(placeOf(84, 0, 720 + rise + 180).altitude).toBeGreaterThan(44);
    expect(placeOf(84, 0, 720 + rise + 180).altitude).toBeLessThan(46);
  });
});

describe('the three stars', () => {
  it('stand high enough at every minute from 7 pm to midnight, and for the two hours after', () => {
    const seen = new Set<string>();
    for (let m = 19 * 60; m <= 24 * 60; m++) {
      const list = targetsAt(m);
      expect(list.map((t) => t.colour)).toEqual(['orange-red', 'blue-white', 'white']);
      for (const t of list) {
        const p = placeOf(t.ra, t.dec, m);
        expect(p.altitude, `${t.name} at ${m}`).toBeGreaterThanOrEqual(LOWEST);
        seen.add(t.name);
        expect(LINES[t.constellation].length).toBeGreaterThan(0);
      }
      expect(placeOf(list[2].ra, list[2].dec, m + 120).altitude, `${list[2].name} two hours after ${m}`).toBeGreaterThan(8);
    }
    expect([...seen].sort()).toEqual(['Achernar', 'Aldebaran', 'Betelgeuse', 'Fomalhaut', 'Rigel', 'Sirius']);
  });
  it('lie where the hints say', () => {
    // with Orion in the east, Betelgeuse is to the left (north) of the belt, Rigel to the right, Sirius below it
    for (let m = 21 * 60 + 8; m <= 24 * 60; m += 10) {
      const belt = placeOf(84.05, -1.2, m);
      const s = target('Sirius');
      expect(placeOf(s.ra, s.dec, m).altitude).toBeLessThan(belt.altitude);
    }
    const [b, r, belt] = [placeOf(target('Betelgeuse').ra, target('Betelgeuse').dec, 1275), placeOf(target('Rigel').ra, target('Rigel').dec, 1275), placeOf(84.05, -1.2, 1275)];
    expect(b.azimuth).toBeLessThan(belt.azimuth);
    expect(r.azimuth).toBeGreaterThan(belt.azimuth);
    expect(wind(belt.azimuth)).toBe('east');
  });
  it('have the distances and temperatures of the text', () => {
    const text = station.explain.join(' ');
    expect(target('Sirius').lightYears).toBe(8.6);
    expect(target('Rigel').lightYears).toBe(860);
    expect(860 / 8.6).toBeCloseTo(100, 9);
    expect(target('Betelgeuse').kelvin).toBe(3600);
    expect(target('Rigel').kelvin).toBe(12000);
    for (const s of ['8.6 light years', '860 light years', '3600 K', '12 000 K', '5800 K', '1.35° north', '15° in each hour']) expect(text).toContain(s);
    // a light year in kilometres: 299 792 km/s for 365.25 days
    expect(299792.458 * 365.25 * 86400).toBeCloseTo(9.46e12, -10);
    expect(3 * 15).toBe(45);
  });
});

describe('the station', () => {
  it('needs three stars in the ring and two hours on the wheel', () => {
    const m = new StargazingModel(21 * 60 + 15);
    expect(m.targets.map((t) => t.name)).toEqual(['Betelgeuse', 'Rigel', 'Sirius']);
    expect(m.take()).toBeNull();
    m.turnWheel(1);
    expect(m.hours).toBe(0);
    for (let i = 0; i < 3; i++) {
      const p = m.where(m.next!);
      m.swing(p.azimuth - m.aim.azimuth, p.altitude - m.aim.altitude + 2);
      expect(m.inRing).toBe(true);
      expect(m.take()).not.toBeNull();
    }
    expect(m.next).toBeNull();
    expect(m.solved).toBe(false);
    m.turnWheel(1.2);
    expect(m.solved).toBe(false);
    m.turnWheel(1.2);
    expect(m.hours).toBe(2);
    expect(Math.round(m.turned)).toBe(30);
    expect(m.solved).toBe(true);
  });
});
