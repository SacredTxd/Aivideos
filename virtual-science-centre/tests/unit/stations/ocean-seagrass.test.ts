import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Turner } from '../../../src/stations/hands';
import { SEAGRASS, station } from '../../../src/stations/data/ocean/ocean-seagrass';
import { sunlightLeft } from '../../../src/stations/sims/ocean/ocean-fading-light.model';
import { HALF, SeagrassModel, bubblesAt, lightAt, lightLimits, percent, rateAt, rateFor } from '../../../src/stations/sims/ocean/ocean-seagrass.model';
import { StationSchema } from '../../../src/stations/types';

/** the winch's axle on the exhibit, which points at the visitor, and the eye of the station's view */
const WINCH = new THREE.Vector3(1.9, 1.75, 0);
const EYE = new THREE.Vector3(0.2, 2.3, 5.7);

/** A ray from the visitor's eye, in front of the winch on +z, to the handle after it has gone round by an angle: anticlockwise as the visitor sees it. */
const rayTo = (angle: number): THREE.Ray => {
  // seen from +z, +x is on the visitor's right, so anticlockwise from the top goes to the left first
  const at = new THREE.Vector3(WINCH.x - Math.sin(angle) * 0.22, WINCH.y + Math.cos(angle) * 0.22, 0);
  return new THREE.Ray(EYE.clone(), at.sub(EYE).normalize());
};

/** the fading light station's sea, worked by hand: each colour halves over its own depth and the light left is the mean of the six */
const HALF_DEPTHS = [1.5, 3, 8, 15, 20, 30];
const byHand = (depth: number) => HALF_DEPTHS.reduce((sum, h) => sum + Math.pow(0.5, depth / h), 0) / HALF_DEPTHS.length;

const run = (m: SeagrassModel, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 20); i++) m.update(0.05);
};

describe('seagrass and plankton', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.number).toBe(6);
  });
  it('uses the same sea as the fading light station: 44.3% of the light at 10 m, 28.6% at 20 m, 19.6% at 30 m', () => {
    for (const d of [0, 5, 10, 20, 30, 60, 100]) {
      expect(lightAt(d)).toBe(sunlightLeft(d));
      expect(lightAt(d)).toBeCloseTo(byHand(d), 10);
    }
    expect(lightAt(0)).toBe(1);
    expect(percent(lightAt(10))).toBe('44.3%');
    expect(percent(lightAt(20))).toBe('28.6%');
    expect(percent(lightAt(30))).toBe('19.6%');
    // the explanation quotes these figures
    expect(station.explain[1]).toContain('44.3%');
    expect(station.explain[1]).toContain('28.6%');
    expect(station.explain[1]).toContain('19.6%');
  });
  it('the rate is level while another factor limits it, and proportional to the light below 40%', () => {
    expect(rateFor(1)).toBe(30);
    expect(rateFor(0.44)).toBe(30);
    expect(rateFor(0.4)).toBe(30);
    expect(rateFor(0.2)).toBeCloseTo(15, 10);
    expect(rateFor(0.1)).toBeCloseTo(7.5, 10);
    expect(rateFor(0.08)).toBeCloseTo(6, 10);
    expect(rateFor(0)).toBe(0);
    // halving the light halves the rate
    for (const light of [0.36, 0.2, 0.05]) expect(rateFor(light / 2)).toBeCloseTo(rateFor(light) / 2, 10);
  });
  it('gives the counts the station shows', () => {
    expect(bubblesAt(0)).toBe(30);
    expect(bubblesAt(10)).toBe(30);
    expect(lightLimits(10)).toBe(false);
    // 20 m: 30 x 0.2857 / 0.4 = 21.4
    expect(rateAt(20)).toBeCloseTo((30 * byHand(20)) / 0.4, 10);
    expect(bubblesAt(20)).toBe(21);
    expect(lightLimits(20)).toBe(true);
    // 30 m: 30 x 0.1963 / 0.4 = 14.7
    expect(bubblesAt(30)).toBe(15);
    expect(HALF).toBe(15);
    // the diagram's deeper points
    expect(bubblesAt(40)).toBe(10);
    expect(percent(lightAt(40))).toBe('13.9%');
    expect(bubblesAt(100)).toBe(2);
    // fewer bubbles the deeper it goes, once light limits the rate
    for (let d = 15; d < 100; d += 5) expect(rateAt(d + 5)).toBeLessThan(rateAt(d));
  });
  it('counts whole bubbles for ten seconds, and the count matches the rate', () => {
    const m = new SeagrassModel();
    expect(m.startCount()).toBe(true);
    expect(m.startCount()).toBe(false);
    run(m, 5);
    expect(m.counting).toBeCloseTo(5, 6);
    expect(m.counted).toBe(15);
    run(m, 5.1);
    expect(m.counting).toBe(-1);
    expect(m.counted).toBe(30);
    expect(m.events.filter((e) => e === 'bubble').length).toBeGreaterThanOrEqual(30);
    expect(m.readings).toEqual([{ depth: 0, light: 1, bubbles: 30 }]);
    expect(m.step).toBe(1);
  });
  it('stops a count if the cage is moved', () => {
    const m = new SeagrassModel();
    m.startCount();
    run(m, 2);
    m.crank(0.5);
    expect(m.depth).toBeCloseTo(2.5, 10);
    expect(m.counting).toBe(-1);
    expect(m.readings.length).toBe(0);
    expect(m.events).toContain('moved');
  });
  it('can be done with the buttons alone: three counts, then the depth for half the bubbles', () => {
    const m = new SeagrassModel();
    const count = () => {
      expect(m.startCount()).toBe(true);
      run(m, SEAGRASS.countSeconds + 0.2);
    };
    const lower = () => {
      m.turn(1);
      run(m, 1);
    };
    count();
    // a count at the wrong depth is logged but does not move the task on
    lower();
    expect(m.depth).toBe(5);
    count();
    expect(m.step).toBe(1);
    expect(m.message).toContain('still needs a count at 10 m');
    lower();
    expect(m.depth).toBe(10);
    count();
    expect(m.step).toBe(2);
    expect(m.message).toContain('Still 30 with 44.3%');
    expect(m.message).toContain('44.3%');
    lower();
    lower();
    count();
    expect(m.step).toBe(3);
    expect(m.message).toContain('21 bubbles: light is now the limiting factor');
    expect(m.message).toContain('gives 15');
    // too deep first: 40 m gives 10 bubbles
    for (let i = 0; i < 4; i++) lower();
    expect(m.depth).toBe(40);
    count();
    expect(m.step).toBe(3);
    expect(m.message).toContain('fewer than 15');
    m.turn(-1);
    m.turn(-1);
    run(m, 2);
    expect(m.depth).toBe(30);
    count();
    expect(m.solved).toBe(true);
    expect(m.message).toContain('15 bubbles at 30.0 m, with 19.6% of the light');
    // no message is long enough to push the panel over the exhibit
    expect(m.message.length).toBeLessThan(110);
    expect(m.readings.map((r) => r.bubbles)).toEqual([30, 30, 30, 21, 10, 15]);
  });
  it('the checks give the answers the model gives', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'mcq' && first.options[first.answer]).toContain('light intensity falls with depth');
    expect(second.kind === 'number' && second.answer).toBeCloseTo(rateFor(0.08), 10);
    expect((30 * 8) / 40).toBe(6);
  });
  it('lowers the cage 10 m when the handle is dragged twice round clockwise, and raises it again anticlockwise', () => {
    // wired as the station wires it: the turner counts anticlockwise as positive and clockwise lowers the cage
    const turner = new Turner(WINCH.clone(), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
    const model = new SeagrassModel();
    turner.grab(rayTo(0));
    for (let i = 1; i <= 24; i++) model.crank(-turner.drag(rayTo((-i / 12) * Math.PI * 2)) / (Math.PI * 2));
    expect(model.depth).toBeCloseTo(2 * SEAGRASS.perTurn, 6);
    for (let i = 23; i >= 12; i--) model.crank(-turner.drag(rayTo((-i / 12) * Math.PI * 2)) / (Math.PI * 2));
    expect(model.depth).toBeCloseTo(SEAGRASS.perTurn, 6);
  });
});
