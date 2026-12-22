import { describe, expect, it } from 'vitest';
import { DROP, station } from '../../../src/stations/data/fair/fair-drop-timer';
import { DropModel, fallTime, fallenAfter, featherFallen, featherSpeed, featherTime, landingSpeed, weight } from '../../../src/stations/sims/fair/fair-drop-timer.model';

const run = (m: DropModel, seconds: number, dt = 1 / 60) => {
  const seen: string[] = [];
  for (let t = 0; t < seconds - 1e-9; t += dt) seen.push(...m.step(dt));
  return seen;
};
/** Load both balls at the lowest mark, slide the carriage to a height and pull the lever. */
function drop(m: DropModel, level: number): boolean {
  m.setLevel(0);
  m.load('steel');
  m.load('wood');
  m.setLevel(level);
  if (!m.release()) return false;
  run(m, 1.2);
  return true;
}

describe('drop timer: the figures', () => {
  it('from 1.25 m, 3.2 m and 5.0 m the fall takes 0.50 s, 0.80 s and 1.00 s: t = √(2h/g)', () => {
    expect(DROP.heights).toEqual([1.25, 3.2, 5.0]);
    expect(fallTime(1.25)).toBeCloseTo(0.5, 12);
    expect(fallTime(3.2)).toBeCloseTo(0.8, 12);
    expect(fallTime(5)).toBeCloseTo(1, 12);
    // and back again: h = ½gt²
    expect(fallenAfter(0.5)).toBeCloseTo(1.25, 12);
    expect(fallenAfter(0.8)).toBeCloseTo(3.2, 12);
    expect(fallenAfter(1)).toBe(5);
  });
  it('the speed on landing is v = gt: 5.0, 8.0 and 10 m/s', () => {
    expect(landingSpeed(0.5)).toBe(5);
    expect(landingSpeed(0.8)).toBe(8);
    expect(landingSpeed(1)).toBe(10);
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(landingSpeed(0.8));
    expect(station.explain[2]).toContain('t = 1.0 s');
    expect(station.explain[2]).toContain('10 × 1.0 = 10 m/s');
    expect(station.explain[2]).toContain('From 1.25 m the fall takes 0.50 s, and from 3.2 m it takes 0.80 s');
  });
  it('the steel ball weighs ten times as much and has ten times the mass, so a = F/m is 10 m/s² for both', () => {
    expect(weight(DROP.steel)).toBe(20);
    expect(weight(DROP.wood)).toBe(2);
    expect(weight(DROP.steel) / DROP.steel).toBe(10);
    expect(weight(DROP.wood) / DROP.wood).toBe(10);
    expect(station.explain[1]).toContain('20 N against 2 N');
    expect(station.explain[1]).toContain('20 N ÷ 2.0 kg = 10 m/s² and 2 N ÷ 0.2 kg = 10 m/s²');
  });
  it('in the 1.8 m tube the coin takes 0.60 s and lands at 6.0 m/s, air or no air', () => {
    expect(DROP.tube).toBe(1.8);
    expect(fallTime(1.8)).toBeCloseTo(0.6, 12);
    expect(landingSpeed(fallTime(1.8))).toBeCloseTo(6, 12);
  });
  it('the feather in air settles to 0.5 m/s and takes about 3.65 s; with the air out it falls with the coin', () => {
    // its speed climbs towards the terminal velocity and stays there
    expect(featherSpeed(0.05, 1)).toBeCloseTo(0.5 * (1 - Math.exp(-1)), 12);
    expect(featherSpeed(1, 1)).toBeCloseTo(0.5, 6);
    expect(featherSpeed(3, 1)).toBeCloseTo(0.5, 9);
    expect(featherTime(1)).toBeCloseTo(3.65, 2);
    expect(featherFallen(featherTime(1), 1)).toBeCloseTo(1.8, 6);
    // no air: free fall
    expect(featherTime(0)).toBeCloseTo(0.6, 6);
    expect(featherFallen(0.3, 0)).toBeCloseTo(fallenAfter(0.3), 12);
    expect(featherSpeed(0.3, 0)).toBe(3);
    // less air, less air resistance: the feather is quicker with half the air than with all of it
    expect(featherTime(0.5)).toBeLessThan(featherTime(1));
    expect(featherTime(0.5)).toBeGreaterThan(featherTime(0));
  });
  it('the mcq answer is that they land together', () => {
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toContain('land together');
  });
  it('the right time is among the prediction cards for every height', () => {
    for (const h of DROP.heights) expect(DROP.cards.some((c) => Math.abs(c - fallTime(h)) < 1e-9)).toBe(true);
  });
});

describe('drop timer: the experiment', () => {
  it('the balls are loaded at the lowest mark only, and the lever needs both', () => {
    const m = new DropModel();
    m.setLevel(2);
    expect(m.load('steel')).toBe(false);
    m.setLevel(0);
    expect(m.load('steel')).toBe(true);
    expect(m.release()).toBe(false);
    expect(m.load('wood')).toBe(true);
    m.setLevel(1);
    expect(m.release()).toBe(true);
    // the carriage stays put while they fall
    expect(m.setLevel(0)).toBe(false);
  });
  it('both balls land together, and the timer reads 0.80 s from 3.2 m', () => {
    const m = new DropModel();
    m.load('steel');
    m.load('wood');
    m.setLevel(1);
    m.release();
    run(m, 0.4);
    // half-way through the time they have fallen a quarter of the way
    expect(m.fallen).toBeCloseTo(0.8, 1);
    const seen = run(m, 0.5);
    expect(seen).toContain('landed');
    expect(m.last?.time).toBeCloseTo(0.8, 12);
    expect(m.last?.speed).toBeCloseTo(8, 12);
    expect(m.times.get(1)).toBeCloseTo(0.8, 12);
    expect(m.loaded).toEqual({ steel: false, wood: false });
  });
  it('after two heights the third must be predicted before the lever works', () => {
    const m = new DropModel();
    expect(drop(m, 0)).toBe(true);
    expect(m.toPredict).toBe(null);
    expect(drop(m, 2)).toBe(true);
    expect(m.toPredict).toBe(1);
    expect(drop(m, 1)).toBe(false);
    // a height already timed can still be repeated
    expect(m.predict(0.64)).toBe(true);
    expect(m.predict(0.8)).toBe(false);
    m.release();
    run(m, 1.2);
    expect(m.prediction).toEqual({ level: 1, guess: 0.64, time: fallTime(3.2) });
  });
  it('four strokes of the pump empty the tube, and the valve fills it again', () => {
    const m = new DropModel();
    for (const left of [0.75, 0.5, 0.25, 0]) {
      expect(m.pump()).toBe(true);
      expect(m.air).toBe(left);
    }
    expect(m.pump()).toBe(false);
    expect(m.letAirIn()).toBe(true);
    expect(m.air).toBe(1);
  });
  it('in air the coin lands long before the feather; with the air out they land together', () => {
    const m = new DropModel();
    m.dropTube();
    let seen = run(m, 0.7);
    expect(seen).toEqual(['coin']);
    expect(m.coinFallen).toBe(1.8);
    expect(m.featherFallen).toBeLessThan(0.4);
    seen = run(m, 3.1);
    expect(seen).toContain('feather');
    expect(m.tubeLast?.coin).toBeCloseTo(0.6, 12);
    expect(m.tubeLast?.feather).toBeCloseTo(3.65, 2);
    expect(m.withAir).toBe(true);
    expect(m.withoutAir).toBe(false);
    // the lift carries them back to the top
    expect(run(m, 3)).toContain('lifted');
    expect(m.tube.phase).toBe('top');
    for (let i = 0; i < 4; i++) m.pump();
    m.dropTube();
    seen = run(m, 0.7);
    expect(seen).toEqual(['coin', 'feather']);
    expect(m.tubeLast?.feather).toBeCloseTo(0.6, 6);
    expect(m.withoutAir).toBe(true);
  });
  it('is solved by two heights, the tube both ways, and a prediction put to the test', () => {
    const m = new DropModel();
    drop(m, 0);
    drop(m, 1);
    expect(m.solved).toBe(false);
    m.dropTube();
    run(m, 7);
    for (let i = 0; i < 4; i++) m.pump();
    m.dropTube();
    run(m, 4);
    expect(m.solved).toBe(false);
    expect(m.toPredict).toBe(2);
    m.predict(1.0);
    expect(m.solved).toBe(false);
    drop(m, 2);
    expect(m.prediction?.time).toBeCloseTo(1, 12);
    expect(m.solved).toBe(true);
  });
});
