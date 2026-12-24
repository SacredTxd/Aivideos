import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/camp/camp-planets';
import { daylightHours, declination, direction, earthBead, FACTS, localTime, LONDON, longitudeAt, longitudeOf, noonSun, OrreryModel, PER_TURN, rounds, SINGAPORE, solarDay, startLongitude, sunBall } from '../../../src/stations/sims/camp/camp-planets.model';
import { ANCHORS, REST } from '../../../src/world/camp/layout';

const text = [...station.explain, ...station.checks.map((c) => c.feedback)].join(' ');

describe('periods', () => {
  it('are those the text gives', () => {
    expect(Math.round(FACTS.mercury.year)).toBe(88);
    expect(Math.round(FACTS.venus.year)).toBe(225);
    expect(FACTS.earth.year).toBeCloseTo(365.25, 1);
    expect(Math.round(FACTS.mars.year)).toBe(687);
    expect(FACTS.jupiter.year / 365.25).toBeCloseTo(11.9, 1);
    expect(FACTS.saturn.year / 365.25).toBeCloseTo(29.5, 1);
    expect(Math.round(FACTS.venus.spin)).toBe(-243);
    // Venus: one turn is longer than its year
    expect(-FACTS.venus.spin).toBeGreaterThan(FACTS.venus.year);
    // sunrise to sunrise on Venus takes 117 days, on Earth 1.00
    expect(solarDay('venus')).toBeCloseTo(116.75, 1);
    expect(solarDay('earth')).toBeCloseTo(1, 4);
  });
  it('agree with the rate at which the mean longitudes grow', () => {
    for (const f of Object.values(FACTS)) expect((f.rate / 36525) * f.year).toBeCloseTo(360, 0);
  });
  it('give the orbits in one Earth year', () => {
    const y = FACTS.earth.year;
    expect(rounds('mercury', y)).toBeCloseTo(4.15, 2);
    expect(rounds('venus', y)).toBeCloseTo(1.63, 2);
    expect(rounds('mars', y)).toBeCloseTo(0.53, 2);
    expect(rounds('jupiter', y)).toBeCloseTo(0.08, 2);
    expect(rounds('saturn', y)).toBeCloseTo(0.03, 2);
    expect(365 / 88).toBeCloseTo(4.15, 2);
  });
});

describe('places on the table', () => {
  it('start with the Earth at the December solstice', () => {
    expect(startLongitude('earth')).toBeGreaterThan(90);
    expect(startLongitude('earth')).toBeLessThan(93);
    // December to the right, March at the back, June to the left: anticlockwise from above
    expect(direction(90)[0]).toBeCloseTo(1, 9);
    expect(direction(180)[1]).toBeCloseTo(-1, 9);
    expect(direction(270)[0]).toBeCloseTo(-1, 9);
    for (const l of [10, 100, 200, 300]) expect(longitudeOf(...direction(l))).toBeCloseTo(l, 6);
    expect(longitudeAt('earth', FACTS.earth.year)).toBeCloseTo(startLongitude('earth') + 360, 6);
  });
  it('gives local time from the way the globe is turned', () => {
    // Earth on the right in December: the Sun lies towards -x, 180 degrees anticlockwise from +x
    expect(localTime(90, 180, 0)).toBeCloseTo(12, 9);
    expect(localTime(90, 0, 0)).toBeCloseTo(0, 9);
    // a place 90 degrees further east is six hours ahead
    expect(localTime(90, 180, 90)).toBeCloseTo(18, 9);
  });
});

describe('seasons', () => {
  const june = declination(270);
  const december = declination(90);
  it('follow the tilt', () => {
    expect(june).toBeCloseTo(23.44, 9);
    expect(december).toBeCloseTo(-23.44, 9);
    expect(declination(180)).toBeCloseTo(0, 6);
    expect(noonSun(LONDON.latitude, june)).toBeCloseTo(61.9, 1);
    expect(noonSun(LONDON.latitude, december)).toBeCloseTo(15.1, 1);
    expect(noonSun(SINGAPORE.latitude, june)).toBeCloseTo(67.9, 1);
    expect(noonSun(SINGAPORE.latitude, december)).toBeCloseTo(65.2, 1);
  });
  it('change the length of the day in London and hardly in Singapore', () => {
    expect(Math.round(daylightHours(LONDON.latitude, june))).toBe(16);
    expect(Math.round(daylightHours(LONDON.latitude, december))).toBe(8);
    expect(daylightHours(LONDON.latitude, 0)).toBeCloseTo(12, 9);
    expect(daylightHours(SINGAPORE.latitude, june)).toBeCloseTo(12.08, 2);
    expect(daylightHours(SINGAPORE.latitude, december)).toBeCloseTo(11.92, 2);
  });
});

describe('the ball that is to scale', () => {
  it('fits the distance to the red lantern', () => {
    const a = ANCHORS['camp-planets'];
    const d = Math.hypot(a.x - REST.x, a.z - REST.z);
    expect(Math.round(d)).toBe(22);
    expect(Math.round(sunBall(d) * 100)).toBe(21);
    expect(earthBead(sunBall(d)) * 1000).toBeCloseTo(1.9, 1);
    // the Sun is about 109 times as wide as the Earth, and 107.5 of its widths away
    expect(sunBall(1) / earthBead(sunBall(1))).toBeCloseTo(109.2, 1);
    expect(1 / sunBall(1)).toBeCloseTo(107.5, 1);
  });
});

describe('the station', () => {
  it('is solved by a year, a day, two solstices and a turn of Venus', () => {
    const m = new OrreryModel();
    expect(m.step).toBe('year');
    for (let i = 0; i < 4; i++) m.run(PER_TURN * 1.2);
    // the crank stops by itself after exactly one orbit
    expect(m.days).toBe(FACTS.earth.year);
    expect(m.step).toBe('day');
    m.spin('earth', -0.5);
    expect(m.against).toBe(true);
    expect(m.turned.earth).toBe(0);
    m.spin('earth', 0.6);
    m.spin('earth', 0.5);
    expect(m.step).toBe('seasons');
    expect(m.season).toBe('december');
    m.look('december');
    m.run(m.until('june'));
    expect(m.season).toBe('june');
    m.look('june');
    expect(m.step).toBe('venus');
    m.spin('venus', 1);
    expect(m.solved).toBe(false);
    m.spin('venus', -1);
    expect(m.solved).toBe(true);
  });
  it('gives the same numbers in its text', () => {
    for (const s of ['365.25 days', '88 days', '225 days', '687 days', '11.9 years', '29.5 years', '23.4°', '62°', '15°', '65°', '243 days', '365 ÷ 88 = 4.15']) expect(text).toContain(s);
  });
});
