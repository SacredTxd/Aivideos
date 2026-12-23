import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/body/body-reflex';
import {
  ARC,
  AUTO_CATCH,
  CARD,
  FALL_TIME,
  G,
  GUESS_CM,
  NEURONES,
  ReflexModel,
  fallCm,
  gapReason,
  refusal,
  round2,
  timeFor,
} from '../../../src/stations/sims/body/body-reflex.model';
import { StationSchema } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/body/layout';

describe('the ruler drop and the reflex arc', () => {
  it('keeps to the station schema and stands in the nerve bay', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.hall).toBe('body');
    expect(station.number).toBe(6);
    expect(station.syllabus[0]).toMatchObject({ subject: 'Biology', topic: 8 });
    const a = ANCHORS['body-reflex'];
    expect(station.position[0]).toBeCloseTo(a.x + Math.sin(a.yaw) * 2.6, 5);
    expect(station.position[2]).toBeCloseTo(a.z + Math.cos(a.yaw) * 2.6, 5);
    // it faces west, so the visitor stands 2.6 m to its west
    expect(station.position[0]).toBeCloseTo(-24.8, 5);
  });

  it('distance fallen = ½ × g × t × t, with g = 10 m/s²', () => {
    expect(G).toBe(10);
    expect(fallCm(0.1)).toBeCloseTo(5, 9);
    expect(fallCm(0.2)).toBeCloseTo(20, 9);
    expect(fallCm(0.3)).toBeCloseTo(45, 9);
    // the same by average speed × time: the speed grows steadily from 0 to g × t
    const t = 0.3;
    const averageSpeed = (0 + G * t) / 2;
    expect(averageSpeed * t * 100).toBeCloseTo(fallCm(t), 9);
    expect(timeFor(45)).toBeCloseTo(0.3, 9);
    // falling and timing undo each other
    for (const cm of [3, 17, 52, 99]) expect(fallCm(timeFor(cm))).toBeCloseTo(cm, 9);
  });

  it('every row of the card is worked from the same rule', () => {
    expect(CARD).toEqual([
      { cm: 5, s: 0.1 },
      { cm: 10, s: 0.14 },
      { cm: 20, s: 0.2 },
      { cm: 30, s: 0.24 },
      { cm: 45, s: 0.3 },
      { cm: 60, s: 0.35 },
      { cm: 80, s: 0.4 },
    ]);
    for (const row of CARD) expect(row.s).toBe(round2(Math.sqrt((2 * row.cm) / 100 / 10)));
    // the whole metre rule has gone past after 0.45 s
    expect(FALL_TIME).toBeCloseTo(0.4472, 4);
    // the three times quoted in the explanation
    expect(station.explain[1]).toContain('5 cm takes 0.10 s, 20 cm takes 0.20 s and 45 cm takes 0.30 s');
  });

  it('the first check is the 45 cm row of the card', () => {
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(CARD.find((r) => r.cm === 45)?.s);
    expect(check.kind === 'number' && check.unit).toBe('s');
  });

  it('the second check: the motor neurone is the last neurone before the effector', () => {
    expect([...ARC]).toEqual(['receptor', 'sensory neurone', 'relay neurone', 'motor neurone', 'effector']);
    expect(ARC[ARC.indexOf('effector') - 1]).toBe('motor neurone');
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toBe('The motor neurone');
  });

  it('three catches give a mean; a catch too soon or a miss does not count', () => {
    const m = new ReflexModel();
    expect(m.mean).toBeNull();
    m.tooSoon();
    expect(m.catches).toHaveLength(0);
    // closing the hand in the first 5 cm (under 0.10 s) is a guess, not a reaction
    expect(m.record(0.02)).toBe('early');
    // 0.09 s: ½ × 10 × 0.09 × 0.09 = 0.0405 m, read as 4 cm
    expect(m.record(0.09)).toBe('early');
    expect(timeFor(GUESS_CM)).toBeCloseTo(0.1, 9);
    expect(m.early).toBe(3);
    expect(m.record(0.5)).toBe('missed');
    expect(m.missed).toBe(1);
    expect(m.catches).toHaveLength(0);
    // the button catches after 0.20 s: 20 cm
    expect(m.record(AUTO_CATCH)).toBe('caught');
    expect(m.catches[0]).toEqual({ cm: 20, s: 0.2 });
    // 0.25 s: ½ × 10 × 0.25 × 0.25 = 0.3125 m, read as 31 cm, which the rule turns back into 0.25 s
    expect(m.record(0.25)).toBe('caught');
    expect(m.catches[1]).toEqual({ cm: 31, s: 0.25 });
    expect(m.mean).toBeNull();
    // 0.3 s: 45 cm
    expect(m.record(0.3)).toBe('caught');
    expect(m.catches[2]).toEqual({ cm: 45, s: 0.3 });
    // (0.20 + 0.25 + 0.30) ÷ 3 = 0.25 s
    expect(m.mean).toBe(0.25);
    // a fourth catch takes the place of the oldest: (0.25 + 0.30 + 0.20) ÷ 3 = 0.25 s
    m.record(0.2);
    expect(m.catches.map((c) => c.cm)).toEqual([31, 45, 20]);
    expect(m.mean).toBe(0.25);
  });

  it('each neurone goes only in its own place, and the reason is given', () => {
    const m = new ReflexModel();
    expect(m.nextPlace).toBe('sensory');
    expect(m.place('motor', 'sensory')).toBe('wrong');
    expect(refusal('motor', 'sensory')).toContain('from the central nervous system, here the spinal cord, to an effector');
    expect(refusal('motor', 'sensory')).toContain('from the receptor in the fingertip to the spinal cord');
    expect(refusal('sensory', 'motor')).toContain('from a receptor to the central nervous system, here the spinal cord');
    expect(refusal('relay', 'motor')).toContain('inside the central nervous system, here the spinal cord');
    expect(refusal('relay', 'relay')).toBe('');
    expect(m.place('sensory', 'sensory')).toBe('ok');
    expect(m.place('sensory', 'relay')).toBe('done');
    expect(m.place('relay', 'sensory')).toBe('taken');
    expect(m.inPlace).toBe(1);
    expect(m.nextPlace).toBe('relay');
  });

  it('the impulse stops at the first gap; the complete arc fires, and the station is done with three catches too', () => {
    const m = new ReflexModel();
    expect(m.fire()).toBe('sensory');
    expect(gapReason('sensory')).toContain('no sensory neurone');
    m.place('sensory', 'sensory');
    expect(m.fire()).toBe('relay');
    m.place('motor', 'motor');
    // the relay neurone is still missing, although the motor neurone is in place
    expect(m.fire()).toBe('relay');
    expect(m.fired).toBe(false);
    m.place('relay', 'relay');
    expect(m.arcComplete).toBe(true);
    expect(m.fire()).toBeNull();
    expect(m.fired).toBe(true);
    expect(m.solved).toBe(false);
    for (let i = 0; i < 3; i++) m.record(AUTO_CATCH);
    expect(m.mean).toBe(0.2);
    expect(m.solved).toBe(true);
    expect(NEURONES).toEqual(['sensory', 'relay', 'motor']);
  });
});
