import { describe, expect, it } from 'vitest';
import { BENCH, station } from '../../../src/stations/data/campus/campus-hot-bench';
import { HotBenchModel, absorbing, clock, elevation, losing, reaching, reflecting, steady, sunAngle } from '../../../src/stations/sims/campus/campus-hot-bench.model';

const run = (m: HotBenchModel, seconds: number, dt = 1 / 20) => {
  for (let t = 0; t < seconds - 1e-9; t += dt) m.step(dt);
};
/** A thermometer on each bench and the Sun overhead. */
function atNoon(): HotBenchModel {
  const m = new HotBenchModel();
  m.place(0, 0);
  m.place(1, 1);
  m.setHour(12);
  return m;
}

describe('hot bench', () => {
  it('the Sun climbs 15 degrees an hour, from 15 degrees at 7 am to overhead at noon, and sinks again after', () => {
    expect(sunAngle(7)).toBe(15);
    expect(sunAngle(12)).toBe(90);
    expect(elevation(9)).toBe(45);
    expect(elevation(12)).toBe(90);
    expect(elevation(15)).toBe(45);
    expect(elevation(17)).toBe(15);
  });
  it('more radiation reaches a level bench as the Sun climbs: 1000 J x sin(angle) each second on each square metre', () => {
    expect(reaching(7)).toBeCloseTo(259, 0);
    expect(reaching(8)).toBeCloseTo(500, 6);
    expect(reaching(9)).toBeCloseTo(707, 0);
    expect(reaching(10)).toBeCloseTo(866, 0);
    expect(reaching(11)).toBeCloseTo(966, 0);
    expect(reaching(12)).toBeCloseTo(1000, 9);
    // afternoon mirrors morning
    expect(reaching(15)).toBeCloseTo(reaching(9), 9);
  });
  it('the dull black cover absorbs energy at a greater rate than the shiny white cover in the same sunshine', () => {
    expect(absorbing('black', 12)).toBeCloseTo(900, 9);
    expect(absorbing('white', 12)).toBeCloseTo(250, 9);
    for (let hour = 7; hour <= 17; hour++) expect(absorbing('black', hour)).toBeGreaterThan(absorbing('white', hour));
    // what is not absorbed is reflected
    expect(reflecting('black', 12)).toBeCloseTo(100, 9);
    expect(reflecting('white', 12)).toBeCloseTo(750, 9);
    expect(absorbing('white', 10) + reflecting('white', 10)).toBeCloseTo(reaching(10), 9);
  });
  it('each bench levels off where it loses energy as fast as it absorbs it', () => {
    // black at noon: 900 J absorbed each second, 25 J lost per °C above the air, so 900 / 25 = 36 °C above 31 °C
    expect(steady('black', 12)).toBeCloseTo(67, 9);
    expect(steady('white', 12)).toBeCloseTo(41, 9);
    expect(losing(steady('black', 12))).toBeCloseTo(absorbing('black', 12), 9);
    expect(losing(steady('white', 12))).toBeCloseTo(absorbing('white', 12), 9);
    // the morning figures the station shows
    expect(steady('black', 7)).toBeCloseTo(40.3, 1);
    expect(steady('white', 7)).toBeCloseTo(33.6, 1);
    expect(steady('black', 9)).toBeCloseTo(56.5, 1);
    expect(steady('white', 9)).toBeCloseTo(38.1, 1);
    expect(steady('black', 10)).toBeCloseTo(62.2, 1);
    expect(steady('white', 10)).toBeCloseTo(39.7, 1);
    // a bench at the air temperature loses nothing
    expect(losing(BENCH.air)).toBe(0);
  });
  it('names the time of day', () => {
    expect(clock(7)).toBe('7 am');
    expect(clock(12)).toBe('12 noon');
    expect(clock(13)).toBe('1 pm');
    expect(clock(9.5)).toBe('9:30 am');
    expect(clock(12.24)).toBe('12:15 pm');
  });
  it('starts in the morning with both benches at the air temperature and the thermometers in the rack', () => {
    const m = new HotBenchModel();
    expect(m.hour).toBe(7);
    expect(m.benches).toEqual([31, 31]);
    expect(m.placed).toEqual([null, null]);
    expect(m.covers).toEqual(['black', 'white']);
    expect(m.gap).toBeNull();
  });
  it('a thermometer left in the rack reads the air, whatever the benches do', () => {
    const m = new HotBenchModel();
    m.setHour(12);
    run(m, 20);
    expect(m.readings[0]).toBeCloseTo(31, 6);
    expect(m.benches[0]).toBeCloseTo(67, 1);
    expect(m.solved).toBe(false);
  });
  it('holds one thermometer on a bench', () => {
    const m = new HotBenchModel();
    expect(m.freeBench).toBe(0);
    expect(m.place(0, 0)).toBe(true);
    expect(m.freeBench).toBe(1);
    expect(m.place(1, 0)).toBe(false);
    expect(m.place(1, 1)).toBe(true);
    expect(m.freeBench).toBeNull();
    expect(m.place(0, null)).toBe(true);
    expect(m.freeBench).toBe(0);
  });
  it('at noon the bench under the black cover reads 67 °C and the one under the white cover 41 °C: 26 °C apart', () => {
    const m = atNoon();
    run(m, 30);
    expect(m.reads('black')).toBeCloseTo(67, 1);
    expect(m.reads('white')).toBeCloseTo(41, 1);
    expect(m.gap).toBeCloseTo(26, 1);
    expect(m.compared).toBe(true);
    expect(m.solved).toBe(false);
  });
  it('warms quickly at first, then more slowly as the loss grows, and never overshoots', () => {
    const m = atNoon();
    let last = m.benches[0];
    let lastRise = Infinity;
    for (let i = 0; i < 12; i++) {
      run(m, 0.5);
      const rise = m.benches[0] - last;
      expect(rise).toBeGreaterThan(0);
      expect(rise).toBeLessThan(lastRise);
      expect(m.benches[0]).toBeLessThanOrEqual(67);
      last = m.benches[0];
      lastRise = rise;
    }
  });
  it('in the early morning the two benches are only a few degrees apart, so the comparison does not count yet', () => {
    const m = new HotBenchModel();
    m.place(0, 0);
    m.place(1, 1);
    run(m, 30);
    expect(m.gap).toBeCloseTo(steady('black', 7) - steady('white', 7), 1);
    expect(m.gap!).toBeLessThan(BENCH.clearGap);
    expect(m.compared).toBe(false);
  });
  it('swapping the covers swaps which bench is hotter, and that completes the station', () => {
    const m = atNoon();
    run(m, 10);
    expect(m.benchWith('black')).toBe(0);
    expect(m.readings[0]).toBeGreaterThan(m.readings[1]);
    m.swap();
    expect(m.benchWith('black')).toBe(1);
    // at the moment of the swap the bench that now has the white cover is still the hot one
    expect(m.gap!).toBeLessThan(0);
    expect(m.solved).toBe(false);
    run(m, 12);
    expect(m.readings[1]).toBeCloseTo(67, 1);
    expect(m.readings[0]).toBeCloseTo(41, 1);
    expect(m.solved).toBe(true);
  });
  it('is not solved without the swap, nor by swapping before the first comparison', () => {
    const waited = atNoon();
    run(waited, 60);
    expect(waited.solved).toBe(false);
    const early = new HotBenchModel();
    early.place(0, 0);
    early.place(1, 1);
    early.swap();
    early.setHour(12);
    run(early, 30);
    expect(early.compared).toBe(true);
    expect(early.solved).toBe(false);
    early.swap();
    run(early, 30);
    expect(early.solved).toBe(true);
  });
  it('the buttons alone finish it in the time the station script allows', () => {
    const m = new HotBenchModel();
    m.place(0, m.freeBench);
    run(m, 0.5);
    m.place(1, m.freeBench);
    run(m, 0.5);
    for (let i = 0; i < 5; i++) {
      m.setHour(m.hour + 1);
      run(m, 0.4);
    }
    run(m, 4.6);
    expect(m.compared).toBe(true);
    m.swap();
    run(m, 7);
    expect(m.solved).toBe(true);
  });
  it('the checks agree with the model', () => {
    const [why, swap] = station.checks;
    expect(why.kind === 'mcq' && why.options[why.answer]).toMatch(/better absorber of infrared radiation/);
    expect(swap.kind === 'mcq' && swap.options[swap.answer]).toMatch(/now has the dull black cover/);
    expect(station.explain[1]).toContain('Dull black surfaces are better absorbers of infrared radiation than shiny white surfaces');
  });
});
