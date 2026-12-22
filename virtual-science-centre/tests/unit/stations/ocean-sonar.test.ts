import { describe, expect, it } from 'vitest';
import { SONAR, station } from '../../../src/stations/data/ocean/ocean-sonar';
import { SonarModel, below, distanceOf, echoTime, tenth } from '../../../src/stations/sims/ocean/ocean-sonar.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

/** Run the model's clock on in small steps, as the app does. Returns true if the echo came back on the way. */
function run(m: SonarModel, seconds: number): boolean {
  let echo = false;
  const steps = Math.round(seconds / 0.01);
  for (let i = 0; i < steps; i++) echo = m.update(0.01) || echo;
  return echo;
}

describe('sonar', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.number).toBe(11);
    expect(station.hall).toBe('ocean');
  });

  it("works the brief's check: an echo after 4.0 s means 3000 m", () => {
    expect(SONAR.speed).toBe(1500);
    // distance = speed × time ÷ 2 = 1500 m/s × 4.0 s ÷ 2
    expect(distanceOf(4.0)).toBe(3000);
    expect(echoTime(3000)).toBe(4);
    const check = station.checks[0];
    expect(check.kind).toBe('number');
    if (check.kind !== 'number') return;
    expect(check.answer).toBe(distanceOf(4.0));
    expect(check.unit).toBe('m');
    expect(markCheck(check, 3000)).toBe(true);
    // forgetting to halve is marked wrong
    expect(markCheck(check, 6000)).toBe(false);
    expect(check.feedback).toContain('1500 m/s × 4.0 s ÷ 2 = 3000 m');
    expect(station.explain[2]).toContain('1500 m/s × 4.0 s ÷ 2 = 3000 m');
  });

  it('the second check is about the distance there and back', () => {
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toContain('twice the distance');
    // speed × time alone: the whole path of the sound
    expect(SONAR.speed * 4.0).toBe(2 * distanceOf(4.0));
  });

  it('works the echo times the console plays', () => {
    // just under the surface, 3 m down: 1997 m to the seabed, there and back at 1500 m/s
    expect(below(3)).toBe(1997);
    expect(echoTime(below(3))).toBeCloseTo(2.6627, 4);
    // from 200 m: 1800 m below, 2.4 s
    expect(echoTime(below(200))).toBeCloseTo(2.4, 10);
    // from 1000 m: 1000 m below, 1.33 s
    expect(echoTime(below(1000))).toBeCloseTo(1.3333, 4);
    expect(below(2500)).toBe(0);
    // what a hand-timed echo is good to: 0.2 s is 150 m of depth, as the last paragraph says
    expect(distanceOf(SONAR.hand)).toBeCloseTo(150, 10);
    expect(station.explain[3]).toContain('150 m');
    // one tenth of a second on the watch is 75 m
    expect(distanceOf(0.1)).toBeCloseTo(75, 10);
    expect(tenth(2.6627)).toBe(2.7);
    expect(tenth(2.44)).toBe(2.4);
  });

  it('needs the sonar head in the water, and room below it', () => {
    const m = new SonarModel();
    expect(m.ping(0, false)).toBe('dry');
    expect(m.state).toBe('idle');
    expect(m.ping(1950, true)).toBe('close');
    expect(m.ping(SONAR.deepest, true)).toBe('ok');
    expect(m.echoAt).toBeCloseTo(echoTime(200), 10);
  });

  it('takes a time by hand: not too soon, not too late', () => {
    const m = new SonarModel();
    expect(m.stop()).toBe('none');
    m.ping(3, true);
    expect(m.pulse).toBe(0);
    run(m, 1.3);
    // about half way: the pulse is near the seabed
    expect(m.pulse).toBeGreaterThan(0.9);
    expect(m.pulse).toBeLessThan(1.1);
    expect(m.stop()).toBe('early');
    expect(m.time).toBeNull();
    m.ping(3, true);
    expect(run(m, 2.7)).toBe(true);
    expect(m.state).toBe('heard');
    run(m, 0.5);
    expect(m.stop()).toBe('late');
    m.ping(3, true);
    run(m, 2.8);
    expect(m.stop()).toBe('ok');
    expect(m.time).toBe(2.8);
    expect(m.watch).toBe(2.8);
    // a stop just before the echo counts too
    m.ping(3, true);
    run(m, 2.55);
    expect(m.stop()).toBe('ok');
    expect(m.time).toBe(2.5);
  });

  it('checks the working against the time the student took', () => {
    const m = new SonarModel();
    expect(m.log(3, true)).toBe('no-time');
    m.ping(3, true);
    run(m, 2.7);
    expect(m.stop()).toBe('ok');
    expect(m.time).toBe(2.7);
    // 1500 m/s × 2.7 s ÷ 2 = 2025 m
    expect(distanceOf(2.7)).toBeCloseTo(2025, 10);
    // forgot to halve: 4050 m
    m.turn(4050);
    expect(m.dial).toBe(4000);
    expect(m.log(3, true)).toBe('doubled');
    m.turn(-4000);
    m.turn(1000);
    expect(m.log(3, true)).toBe('working');
    expect(m.message).toContain('1500 m/s × 2.7 s ÷ 2');
    m.turn(1000);
    // the dial moves in clicks of 10 m, and 2000 m is within 30 m of 2025 m
    expect(m.dial).toBe(2000);
    expect(m.log(3, true)).toBe('ok');
    expect(m.readings[0]).toEqual({ depth: 3, time: 2.7, distance: 2000, seabed: 2003 });
    expect(m.solved).toBe(false);
  });

  it('is solved by two readings from different depths, which agree on the seabed', () => {
    const m = new SonarModel();
    m.ping(3, true);
    run(m, 2.7);
    m.stop();
    m.turn(2030);
    expect(m.log(3, true)).toBe('ok');
    // a second reading from the same depth tells nothing new
    m.ping(15, true);
    run(m, 2.7);
    expect(m.stop()).toBe('ok');
    expect(m.log(15, true)).toBe('same');
    // the submarine moved after the ping: the reading is thrown away
    expect(m.log(200, true)).toBe('moved');
    // from 200 m the echo takes 2.4 s: 1500 m/s × 2.4 s ÷ 2 = 1800 m
    m.ping(200, true);
    expect(run(m, 2.42)).toBe(true);
    expect(m.stop()).toBe('ok');
    expect(m.time).toBe(2.4);
    m.turn(-2030);
    m.turn(1800);
    expect(m.log(200, false)).toBe('moved');
    m.ping(200, true);
    run(m, 2.42);
    m.stop();
    expect(m.log(200, true)).toBe('ok');
    expect(m.solved).toBe(true);
    expect(m.readings.map((r) => r.seabed)).toEqual([2033, 2000]);
    // the mean of 2033 m and 2000 m, to the nearest 100 m
    expect(m.about).toBe(2000);
    expect(m.message).toContain('3 m + 2030 m, and 200 m + 1800 m');
    expect(m.message).toContain('about 2000 m down');
    expect(m.message).toContain('0.2 s, which is 150 m');
    expect(m.log(200, true)).toBe('done');
  });

  it('every hand-timed answer the console accepts is within the stated error of the truth', () => {
    // the widest accepted stop is 0.3 s late, shown to 0.1 s; the dial may be 30 m off the working
    for (const depth of [3, 200, 1000, SONAR.deepest]) {
      const truth = below(depth);
      const latest = tenth(echoTime(truth) + SONAR.late);
      expect(distanceOf(latest) + SONAR.working - truth).toBeLessThanOrEqual(distanceOf(SONAR.late) + distanceOf(0.05) + SONAR.working + 1e-6);
    }
    expect(distanceOf(SONAR.late)).toBeCloseTo(225, 10);
  });

  it('the dive buttons keep the submarine where an echo can be timed', () => {
    expect(below(SONAR.deepest)).toBeGreaterThanOrEqual(SONAR.nearest);
    expect(SONAR.diveStep).toBeGreaterThanOrEqual(SONAR.apart);
  });
});
