import { describe, expect, it } from 'vitest';
import { WARMING, station } from '../../../src/stations/data/ocean/ocean-warming';
import { WarmingModel, energyNeeded, joulesText, riseText, tempRise } from '../../../src/stations/sims/ocean/ocean-warming.model';
import { StationSchema } from '../../../src/stations/types';

describe('ocean warming', () => {
  it('keeps to the station schema and the brief: 1 kg each, water about 4200 J/(kg °C)', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.number).toBe(8);
    expect(WARMING.mass).toBe(1);
    expect(WARMING.cWater).toBe(4200);
    expect(WARMING.cRock).toBe(800);
  });
  it('Δθ = ΔE ÷ (m × c): 8400 J raises 1 kg of water by 2.0 °C and 1 kg of rock by 10.5 °C', () => {
    expect(tempRise(8400, 1, 4200)).toBeCloseTo(2.0, 10);
    expect(tempRise(8400, 1, 800)).toBeCloseTo(10.5, 10);
    expect(station.explain[2]).toContain('= 2.0 °C');
    expect(station.explain[2]).toContain('= 10.5 °C');
  });
  it('at the first stop, 4200 J, the water has risen 1.00 °C and the rock 5.25 °C', () => {
    expect(tempRise(WARMING.first, WARMING.mass, WARMING.cWater)).toBeCloseTo(1.0, 10);
    expect(tempRise(WARMING.first, WARMING.mass, WARMING.cRock)).toBeCloseTo(5.25, 10);
  });
  it('for the same energy and mass the rock rises 5.25 times as much: the ratio of the specific heat capacities', () => {
    expect(WARMING.cWater / WARMING.cRock).toBeCloseTo(5.25, 10);
    for (const e of [420, 4200, 8400]) expect(tempRise(e, 1, WARMING.cRock) / tempRise(e, 1, WARMING.cWater)).toBeCloseTo(5.25, 10);
  });
  it('ΔE = mcΔθ and its rearrangement agree', () => {
    expect(energyNeeded(1, 4200, 2)).toBe(8400);
    expect(tempRise(energyNeeded(3, 800, 7), 3, 800)).toBeCloseTo(7, 10);
  });
  it('the first check: 2.0 kg of rock raised by 5.0 °C needs 8000 J', () => {
    const check = station.checks[0];
    expect(energyNeeded(2.0, 800, 5.0)).toBe(8000);
    expect(check.kind === 'number' && check.answer).toBe(energyNeeded(2.0, 800, 5.0));
    // and the feedback's aside: the same energy raises 2.0 kg of water by less than 1 °C
    expect(tempRise(8000, 2.0, 4200)).toBeLessThan(1);
  });
  it('the second check picks the higher specific heat capacity', () => {
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toMatch(/higher specific heat capacity/);
  });
  it('the handle: 420 J to each sample a turn, so 10 turns to the first stop and 20 to the end', () => {
    expect(WARMING.first / WARMING.perTurn).toBe(10);
    expect(WARMING.goal / WARMING.perTurn).toBe(20);
    // speeded up twenty times: a real turn would give each heater 21 J
    expect(WARMING.perTurn / WARMING.speedUp).toBe(21);
  });
  it('by hand: warm, stop at 4200 J, the handle locks until a prediction is made, then on to 8400 J', () => {
    const m = new WarmingModel();
    for (let i = 0; i < 20; i++) m.crank(0.5);
    expect(m.message).toBe("Predict: slide the red marker to the rock's rise at 8400 J.");
    // the hand carries on turning: nothing more goes in
    for (let i = 0; i < 20; i++) m.crank(0.5);
    expect(m.stage).toBe(1);
    expect(m.energy).toBe(4200);
    expect(m.waterTemp).toBeCloseTo(29, 10);
    expect(m.rockTemp).toBeCloseTo(33.25, 10);
    expect(m.locked).toBe(true);
    expect(m.marker).toBeCloseTo(5.25, 10);
    // turning either way does nothing while it is locked
    expect(m.crank(1)).toBe(false);
    expect(m.crank(-1)).toBe(false);
    expect(m.energy).toBe(4200);
    expect(m.message).toMatch(/locked/);
    m.setMarker(8.1);
    expect(m.marker).toBeCloseTo(8.0, 10);
    expect(m.locked).toBe(false);
    // turning backwards transfers energy too
    for (let i = 0; i < 40; i++) m.crank(-0.5);
    expect(m.solved).toBe(true);
    expect(m.energy).toBe(8400);
    expect(m.waterRise).toBeCloseTo(2.0, 10);
    expect(m.rockRise).toBeCloseTo(10.5, 10);
    expect(m.message).toContain('Water rose 2.00 °C, rock 10.50 °C: 5.25 times as much.');
    expect(m.message).toContain('You predicted 8.00 °C: 2.50 °C too low.');
    // the marker cannot be moved once the test has begun
    m.setMarker(10.5);
    expect(m.marker).toBeCloseTo(8.0, 10);
  });
  it('by the buttons: five turns a press, and a close prediction is called right', () => {
    const m = new WarmingModel();
    const run = (seconds: number) => {
      for (let i = 0; i < seconds * 20; i++) m.update(0.05);
    };
    m.turn(WARMING.autoTurns);
    run(3);
    expect(m.energy).toBeCloseTo(5 * 420, 6);
    m.turn(WARMING.autoTurns);
    run(3);
    expect(m.stage).toBe(1);
    m.turn(WARMING.autoTurns);
    run(3);
    expect(m.energy).toBe(4200);
    for (let i = 0; i < 10; i++) m.moveMarker(0.5);
    expect(m.marker).toBeCloseTo(10.25, 10);
    for (let i = 0; i < 2; i++) {
      m.turn(WARMING.autoTurns);
      run(3);
    }
    expect(m.solved).toBe(true);
    expect(m.message).toContain('Your prediction was right.');
  });
  it('reaches each stop exactly whatever the length of a frame', () => {
    for (const dt of [1 / 15, 1 / 60, 0.0167, 0.1]) {
      const m = new WarmingModel();
      for (let press = 0; press < 2; press++) {
        m.turn(WARMING.autoTurns);
        for (let i = 0; i < 4 / dt; i++) m.update(dt);
      }
      expect(m.stage).toBe(1);
      expect(m.energy).toBe(WARMING.first);
      m.moveMarker(5);
      for (let press = 0; press < 2; press++) {
        m.turn(WARMING.autoTurns);
        for (let i = 0; i < 4 / dt; i++) m.update(dt);
      }
      expect(m.solved).toBe(true);
      expect(m.energy).toBe(WARMING.goal);
    }
  });
  it('a prediction that is too high is told so, and the marker stays on its scale', () => {
    const m = new WarmingModel();
    m.crank(10);
    m.setMarker(99);
    expect(m.marker).toBe(WARMING.markerMax);
    m.crank(10);
    expect(m.message).toContain('You predicted 14.00 °C: 3.50 °C too high.');
    m.setMarker(-3);
    expect(m.marker).toBe(WARMING.markerMax);
  });
  it('keeps every message short enough for its tile', () => {
    const m = new WarmingModel();
    const seen: string[] = [];
    m.crank(10);
    seen.push(m.message);
    m.crank(1);
    seen.push(m.message);
    m.setMarker(13.75);
    seen.push(m.message);
    m.crank(1);
    seen.push(m.message);
    m.crank(9);
    seen.push(m.message);
    expect(m.solved).toBe(true);
    for (const text of seen) expect(text.length).toBeLessThanOrEqual(100);
  });
  it('writes figures the way the screen shows them', () => {
    expect(joulesText(4200)).toBe('4200 J');
    expect(riseText(5.25)).toBe('5.25 °C');
    expect(riseText(2)).toBe('2.00 °C');
  });
});
