import { describe, expect, it } from 'vitest';
import { EXERCISE, station } from '../../../src/stations/data/body/body-exercise';
import { ExerciseModel, PulseCount, RESTING_COUNT, beatsPerMinute, breathingAt, levelOf, recoveryMinutes } from '../../../src/stations/sims/body/body-exercise.model';
import { StationSchema } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/body/layout';

const DT = 1 / 60;
/** run the machine for some of its own minutes at one crank pace, in frames as the game does */
const run = (m: ExerciseModel, minutes: number, pace: number): void => {
  const frames = Math.round((minutes * EXERCISE.secondsPerMinute) / DT);
  for (let i = 0; i < frames; i++) m.step(DT, pace);
};
/** rest until the recovery ends; gives the minutes it took on the machine's clock */
const recover = (m: ExerciseModel): number => {
  const from = m.minutes;
  for (let i = 0; i < 100000 && m.mode !== 'ready'; i++) m.step(DT, 0);
  return m.minutes - from;
};

describe('the exercise machine', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.hall).toBe('body');
    expect(station.number).toBe(4);
    expect(station.syllabus.map((s) => s.topic).sort()).toEqual([5, 6]);
    const a = ANCHORS['body-exercise'];
    expect(station.position[0]).toBeCloseTo(a.x + Math.sin(a.yaw) * 2.6, 5);
    expect(station.position[2]).toBeCloseTo(a.z + Math.cos(a.yaw) * 2.6, 5);
  });

  it('turns a count in 15 s into beats per minute', () => {
    expect(RESTING_COUNT).toBe(18);
    expect(beatsPerMinute(18, 15)).toBe(72);
    expect(beatsPerMinute(17, 15)).toBe(68);
    expect(beatsPerMinute(19, 15)).toBe(76);
    expect(beatsPerMinute(21, 15)).toBe(84);
  });

  it('times a count from the first tap and accepts one beat either way', () => {
    const c = new PulseCount();
    expect(c.step(1)).toBe(false);
    expect(c.elapsed).toBe(0);
    // the light flashes 72 times a minute: a tap on every flash
    const gap = 60 / EXERCISE.rest;
    let next = 0;
    let ended = false;
    for (let t = 0; !ended; t += DT) {
      if (t >= next - 1e-9 && t < EXERCISE.countSeconds - 0.1) {
        c.tap();
        next += gap;
      }
      ended = c.step(DT);
    }
    expect(c.result).toBe(18);
    expect(c.accepted).toBe(true);
    for (const [taps, ok] of [[16, false], [17, true], [19, true], [20, false]] as const) {
      const d = new PulseCount();
      for (let i = 0; i < taps; i++) d.tap();
      while (!d.step(0.5)) continue;
      expect(d.result).toBe(taps);
      expect(d.accepted).toBe(ok);
    }
    // a new tap starts a new count
    c.tap();
    expect(c.taps).toBe(1);
    expect(c.result).toBeNull();
  });

  it('sorts the crank pace into resting, gentle and sprint', () => {
    expect(levelOf(0)).toBe('rest');
    expect(levelOf(0.19)).toBe('rest');
    expect(levelOf(0.6)).toBe('gentle');
    expect(levelOf(1.19)).toBe('gentle');
    expect(levelOf(1.2)).toBe('sprint');
  });

  it('makes the breathing rate follow the pulse', () => {
    expect(breathingAt(72)).toBe(15);
    expect(breathingAt(120)).toBe(25);
    expect(breathingAt(168)).toBe(40);
    expect(breathingAt(96)).toBeCloseTo(20, 9);
    expect(breathingAt(144)).toBeCloseTo(32.5, 9);
    expect(breathingAt(60)).toBe(15);
    expect(breathingAt(200)).toBe(40);
  });

  it('takes 2 minutes to recover from gentle exercise and 6 from a sprint to fatigue', () => {
    expect(recoveryMinutes(120, 0)).toBeCloseTo(2, 9);
    expect(recoveryMinutes(168, 1)).toBeCloseTo(6, 9);
    expect(recoveryMinutes(72, 0)).toBe(0);
    // lactic acid always adds time
    expect(recoveryMinutes(168, 0.5)).toBeGreaterThan(recoveryMinutes(168, 0));
  });

  it('does nothing until the resting pulse has been measured', () => {
    const m = new ExerciseModel();
    expect(m.stage).toBe(0);
    expect(m.locked).toBe('count');
    run(m, 1, 1.6);
    expect(m.pulse).toBe(72);
    expect(m.minutes).toBe(0);
    m.setCount(18);
    expect(m.locked).toBeNull();
    expect(m.stage).toBe(1);
  });

  it('answers gentle exercise: pulse 120, breathing 25, no lactic acid, back to 72 in 2 minutes', () => {
    const m = new ExerciseModel();
    m.setCount(18);
    run(m, 0.25, 0.6);
    expect(m.mode).toBe('exercising');
    // the pulse climbs 96 beats per minute each minute: half-way to 120 after a quarter of a minute
    expect(m.pulse).toBeCloseTo(96, 0);
    run(m, 1.75, 0.6);
    expect(m.pulse).toBe(120);
    expect(m.breathing).toBe(25);
    expect(m.lactic).toBe(0);
    expect(m.gentleEnough).toBe(true);
    expect(m.stage).toBe(1);
    // stop: after a moment the machine starts to time the recovery
    run(m, 0.25, 0);
    expect(m.mode).toBe('recovering');
    expect(m.locked).toBe('recovering');
    expect(m.stage).toBe(2);
    expect(m.recoveryNeeded).toBeCloseTo(2, 9);
    // half-way through, the pulse and the breathing are still above resting
    run(m, 0.8, 0);
    expect(m.pulse).toBeGreaterThan(90);
    expect(m.breathing).toBeGreaterThan(15);
    recover(m);
    expect(m.pulse).toBe(72);
    expect(m.gentleRecovery).toBeCloseTo(2, 9);
    expect(m.sprintRecovery).toBeNull();
    expect(m.stage).toBe(3);
  });

  it('does not count a bout that was too short', () => {
    const m = new ExerciseModel();
    m.setCount(18);
    run(m, 1, 0.6);
    recover(m);
    expect(m.gentleRecovery).toBeNull();
    expect(m.stage).toBe(1);
  });

  it('answers a sprint: pulse 168, breathing 40, lactic acid to fatigue in 1.5 minutes, back to 72 in 6', () => {
    const m = new ExerciseModel();
    m.setCount(18);
    run(m, 1.2, 1.6);
    expect(m.pulse).toBe(168);
    expect(m.breathing).toBe(40);
    expect(m.lactic).toBeCloseTo(0.8, 2);
    expect(m.fatigued).toBe(false);
    run(m, 0.4, 1.6);
    // fatigue: the crank goes stiff and the recovery starts whether or not the hand lets go
    expect(m.fatigued).toBe(true);
    expect(m.mode).toBe('recovering');
    expect(m.stage).toBe(4);
    expect(m.recoveryNeeded).toBeCloseTo(6, 9);
    run(m, 2, 1.6);
    // 2.1 minutes into the recovery: still well above resting, and lactic acid still being removed
    expect(m.pulse).toBeCloseTo(168 - (96 * 2.1) / 6, 0);
    expect(m.breathing).toBeGreaterThan(25);
    expect(m.lactic).toBeGreaterThan(0.6);
    recover(m);
    expect(m.sprintRecovery).toBeCloseTo(6, 9);
    expect(m.lactic).toBe(0);
    // a sprint is not the gentle test
    expect(m.gentleRecovery).toBeNull();
    expect(m.solved).toBe(false);
  });

  it('is solved by the whole run, as the buttons do it', () => {
    const m = new ExerciseModel();
    m.setCount(18);
    while (!m.gentleEnough) m.step(DT, 0.6);
    // the recovery is timed from a moment after the hand stops
    expect(recover(m)).toBeGreaterThan(2);
    expect(m.gentleRecovery).toBeCloseTo(2, 9);
    expect(m.solved).toBe(false);
    while (!m.fatigued) m.step(DT, 1.6);
    const took = recover(m);
    expect(took).toBeCloseTo(6, 1);
    expect(m.sprintRecovery! / m.gentleRecovery!).toBeCloseTo(3, 9);
    expect(m.stage).toBe(5);
    expect(m.solved).toBe(true);
  });

  it('agrees with its checks and its words', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'number' && first.answer).toBe(beatsPerMinute(21, 15));
    expect(second.kind === 'mcq' && second.options[second.answer]).toContain('oxygen debt');
    const words = station.explain.join(' ');
    for (const term of ['aerobic respiration', 'anaerobically', 'lactic acid', 'oxygen debt', 'fatigue', 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O']) expect(words).toContain(term);
  });
});
