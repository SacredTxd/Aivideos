import { describe, expect, it } from 'vitest';
import { VENT, station } from '../../../src/stations/data/ocean/ocean-vent';
import { VentModel, densityAt, flow, lessDense, strengthAt, volumeOf } from '../../../src/stations/sims/ocean/ocean-vent.model';
import { StationSchema } from '../../../src/stations/types';

const W = VENT.width;
const H = VENT.height;

/** Run the model on in frames, as the app does. */
function run(m: VentModel, seconds: number): void {
  for (let i = 0; i < Math.round(seconds * 60); i++) m.update(1 / 60);
}
/** The furthest any speck of dye is from a point on the floor, in metres. */
function reach(m: VentModel, x: number): number {
  let far = 0;
  for (let i = 0; i < m.count; i++) far = Math.max(far, Math.hypot(m.x[i] - x, m.y[i]));
  return far;
}

describe('hydrothermal vent', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.number).toBe(12);
    expect(station.hall).toBe('ocean');
  });

  it('heated water expands and becomes less dense', () => {
    // table values for fresh water
    expect(densityAt(20)).toBe(998.2);
    expect(densityAt(80)).toBe(971.8);
    // between two points of the table: half way from 50 °C (988.0) to 60 °C (983.2)
    expect(densityAt(55)).toBeCloseTo(985.6, 6);
    expect(densityAt(5)).toBe(998.2);
    expect(densityAt(95)).toBe(971.8);
    // the hotter, the less dense, all the way up the dial
    for (let t = VENT.cold; t < VENT.hottest; t += VENT.step) expect(densityAt(t + VENT.step)).toBeLessThan(densityAt(t));
    // the figures the screen shows: the same kilogram takes up more room when hot (volume = mass ÷ density)
    expect(Math.round(volumeOf(1, 20))).toBe(1002);
    expect(Math.round(volumeOf(1, 80))).toBe(1029);
    expect(Math.round(densityAt(80))).toBe(972);
    expect(Math.round(densityAt(20))).toBe(998);
    // water at 80 °C is 2.6% less dense than water at 20 °C: (998.2 − 971.8) ÷ 998.2
    expect(lessDense(80)).toBeCloseTo(0.02645, 5);
    expect(lessDense(20)).toBe(0);
  });

  it('no difference in density, no current; a greater difference, a stronger current', () => {
    expect(strengthAt(VENT.cold)).toBe(0);
    expect(strengthAt(40)).toBeGreaterThan(0);
    expect(strengthAt(80)).toBeGreaterThan(strengthAt(40));
    const still = flow(0.5, 0.3, strengthAt(VENT.cold), { u: 1, v: 1 });
    expect(Math.abs(still.u)).toBe(0);
    expect(Math.abs(still.v)).toBe(0);
  });

  it('the current goes up above the vent, along the top, down at the cold end and back along the bottom', () => {
    const s = strengthAt(80);
    const f = { u: 0, v: 0 };
    // above the vent, at mid-height: upwards
    expect(flow(0.1, H / 2, s, f).v).toBeGreaterThan(0.05);
    // near the top, in the middle: away from the vent
    expect(flow(W / 2, H * 0.92, s, f).u).toBeGreaterThan(0.05);
    // at the cold end, at mid-height: downwards
    expect(flow(W - 0.1, H / 2, s, f).v).toBeLessThan(-0.01);
    // near the floor, in the middle: towards the vent
    expect(flow(W / 2, H * 0.08, s, f).u).toBeLessThan(-0.05);
    // the rising water is a narrower, faster stream than the sinking water
    expect(flow(0.1, H / 2, s, f).v).toBeGreaterThan(-flow(W - 0.1, H / 2, s, { u: 0, v: 0 }).v);
    // nothing passes through the glass, the floor or the surface
    for (const y of [0.1, 0.3, 0.5]) {
      expect(Math.abs(flow(0, y, s, f).u)).toBeLessThan(1e-9);
      expect(Math.abs(flow(W, y, s, f).u)).toBeLessThan(1e-9);
    }
    for (const x of [0.1, 0.6, 1.1]) {
      expect(Math.abs(flow(x, 0, s, f).v)).toBeLessThan(1e-9);
      expect(Math.abs(flow(x, H, s, f).v)).toBeLessThan(1e-9);
    }
  });

  it('no water is made or lost anywhere in the loop', () => {
    const s = strengthAt(80);
    const e = 1e-5;
    for (const [x, y] of [[0.1, 0.1], [0.3, 0.45], [0.6, 0.3], [0.9, 0.2], [1.1, 0.5]]) {
      const dudx = (flow(x + e, y, s, { u: 0, v: 0 }).u - flow(x - e, y, s, { u: 0, v: 0 }).u) / (2 * e);
      const dvdy = (flow(x, y + e, s, { u: 0, v: 0 }).v - flow(x, y - e, s, { u: 0, v: 0 }).v) / (2 * e);
      expect(Math.abs(dudx + dvdy)).toBeLessThan(1e-5);
    }
  });

  it('in still water the dye stays by the crystal', () => {
    const m = new VentModel();
    expect(m.step).toBe(0);
    m.drop(W / 2);
    run(m, VENT.still + 0.1);
    expect(m.step).toBe(2);
    expect(m.stillDone).toBe(true);
    expect(m.count).toBeGreaterThan(100);
    expect(reach(m, W / 2)).toBeLessThan(0.1);
    // and it goes nowhere however long it is left
    run(m, 20);
    expect(m.legs).toBe(0);
    expect(reach(m, W / 2)).toBeLessThan(0.2);
    expect(m.solved).toBe(false);
  });

  it('is solved by the buttons: a crystal, a look at still water, then the heater', () => {
    const m = new VentModel();
    m.drop(W / 2);
    run(m, VENT.still + 0.5);
    m.setHeat(VENT.hottest);
    const seen: number[] = [];
    let t = 0;
    while (t < 60 && !m.solved) {
      run(m, 0.5);
      t += 0.5;
      if (m.legs > seen.length) seen.push(t);
    }
    // the dye shows the four sides of the loop one after another, and the whole loop in well under a minute
    expect(m.legs).toBe(4);
    expect(seen.length).toBe(4);
    expect(m.solved).toBe(true);
    expect(t).toBeLessThan(40);
    expect(m.hot).toBeCloseTo(VENT.hottest, 0);
  });

  it('works whichever comes first, and a weaker heater gives a slower current', () => {
    const fast = new VentModel();
    fast.setHeat(80);
    fast.drop(W - 0.1);
    const slow = new VentModel();
    slow.setHeat(40);
    slow.drop(W - 0.1);
    let tFast = 0;
    let tSlow = 0;
    while (tFast < 120 && fast.legs < 4) {
      run(fast, 0.5);
      tFast += 0.5;
    }
    while (tSlow < 240 && slow.legs < 4) {
      run(slow, 0.5);
      tSlow += 0.5;
    }
    expect(fast.legs).toBe(4);
    expect(slow.legs).toBe(4);
    expect(tSlow).toBeGreaterThan(tFast);
    // the loop is done, but the look at still water is still owed
    expect(fast.solved).toBe(false);
    expect(fast.step).toBe(1);
    fast.setHeat(VENT.cold);
    run(fast, 30);
    expect(fast.still).toBe(true);
    expect(fast.solved).toBe(true);
  });

  it('the dial moves in whole steps between off and the hottest setting', () => {
    const m = new VentModel();
    m.setHeat(47);
    expect(m.setting).toBe(50);
    m.setHeat(500);
    expect(m.setting).toBe(VENT.hottest);
    m.setHeat(-3);
    expect(m.setting).toBe(VENT.cold);
    // the water above the vent warms towards the dial's temperature, never past it
    m.setHeat(60);
    run(m, 1);
    expect(m.hot).toBeGreaterThan(VENT.cold);
    expect(m.hot).toBeLessThan(60);
    run(m, 30);
    expect(m.hot).toBe(60);
  });

  it('the checks say what the tank shows', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'mcq' && first.options[first.answer]).toContain('less dense');
    expect(second.kind === 'mcq' && second.options[second.answer]).toContain('towards the heater');
    // the second check, in the model: on the floor at the cold end the water moves towards the vent (x falls)
    expect(flow(W - 0.1, 0.03, strengthAt(60), { u: 0, v: 0 }).u).toBeLessThan(0);
  });
});
