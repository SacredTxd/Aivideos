// The exercise class's judge: doing the movements earns the points, and nothing else does.
import { describe, expect, it } from 'vitest';
import { between, mirrored, type BodyPose } from '../../../src/pose/body';
import { FULL, Judge } from '../../../src/pose/judge';
import { measure, poseFrom, tiltOf } from '../../../src/pose/measure';
import { LENGTH, MOVEMENTS, poseIn, STANDING, type Movement } from '../../../src/pose/routine';
import { DESK, jointsOf, WHOLE, type Camera } from './person';

/** Points for someone who does `body` through a movement, seen `fps` times a second. */
function take(index: number, body: (m: Movement, t: number) => BodyPose | null, cam: Camera = WHOLE, fps = 12): number {
  const j = new Judge();
  const tilt = tiltOf(jointsOf(STANDING, cam)) ?? 0;
  j.begin(index);
  for (let t = 1 / fps; t <= LENGTH + 1.4; t += 1 / fps) {
    const p = body(MOVEMENTS[index], t);
    j.add(t, p && measure(jointsOf(p, cam), cam.aspect, tilt));
  }
  j.finish();
  return j.points[index];
}
const all = MOVEMENTS.map((m, i) => [m.id, i] as const);

describe('the class judge', () => {
  it('has eight movements, each with something to follow', () => {
    expect(MOVEMENTS).toHaveLength(8);
    for (const m of MOVEMENTS) {
      expect(m.keys[0].t).toBe(0);
      expect(m.keys[m.keys.length - 1].t).toBeCloseTo(LENGTH, 5);
    }
  });

  it.each(all)('%s: following the leader half a second behind earns nearly everything', (_, i) => {
    expect(take(i, (m, t) => poseIn(m, t - 0.5))).toBeGreaterThanOrEqual(95);
  });

  it.each(all)('%s: standing still earns nothing', (_, i) => {
    expect(take(i, () => STANDING)).toBeLessThanOrEqual(2);
    expect(take(i, () => STANDING, { ...WHOLE, noise: 0.012 })).toBeLessThanOrEqual(6);
  });

  it.each(all)('%s: an empty picture earns nothing', (_, i) => {
    expect(take(i, () => null)).toBe(0);
  });

  it.each(all)('%s: the more accurate the movement, the more points', (_, i) => {
    // the same movement done smaller and smaller
    const scores = [1, 0.75, 0.5, 0.25].map((k) => take(i, (m, t) => between(STANDING, poseIn(m, t - 0.4), k)));
    for (let n = 1; n < scores.length; n++) expect(scores[n], scores.join(' ')).toBeLessThanOrEqual(scores[n - 1]);
    expect(scores[3], scores.join(' ')).toBeLessThan(scores[0] - 25);
  });

  it('a trembling picture still gives a good follower a good score', () => {
    for (const [, i] of all) expect(take(i, (m, t) => poseIn(m, t - 0.5), { ...WHOLE, noise: 0.012 }), MOVEMENTS[i].id).toBeGreaterThanOrEqual(80);
  });

  it('doing it the wrong way round loses points where the sides differ', () => {
    for (const id of ['bow', 'raise', 'look', 'fist']) {
      const i = MOVEMENTS.findIndex((m) => m.id === id);
      expect(take(i, (m, t) => mirrored(poseIn(m, t - 0.4))), id).toBeLessThan(75);
    }
  });

  it('works from a desk, where only the top half is in the picture', () => {
    for (const id of ['sky', 'bow', 'raise', 'look', 'sway', 'fist', 'heels']) {
      const i = MOVEMENTS.findIndex((m) => m.id === id);
      expect(take(i, (m, t) => poseIn(m, t - 0.5), DESK), id).toBeGreaterThanOrEqual(id === 'sway' ? 60 : 80);
      expect(take(i, () => STANDING, DESK), id).toBeLessThanOrEqual(3);
    }
  });

  it('a camera tipped up or down makes no difference once it has seen the student stand', () => {
    for (const tilt of [-0.3, 0.3]) for (const [, i] of all) expect(take(i, (m, t) => poseIn(m, t - 0.5), { ...WHOLE, tilt }), `${MOVEMENTS[i].id} ${tilt}`).toBeGreaterThanOrEqual(90);
  });

  it('never gives more than full marks', () => {
    const j = new Judge();
    for (const [, i] of all) {
      j.begin(i);
      for (let t = 0.05; t < LENGTH; t += 0.05) j.add(t, measure(jointsOf(poseIn(MOVEMENTS[i], t)), WHOLE.aspect));
    }
    j.finish();
    expect(j.points).toHaveLength(8);
    expect(j.total).toBeLessThanOrEqual(8 * FULL);
    expect(j.total).toBeGreaterThan(750);
  });
});

describe('the student\'s own character', () => {
  it('takes the pose the camera sees', () => {
    for (const m of MOVEMENTS)
      for (const t of [1.6, 3.2, 8, 10.4]) {
        const p = poseIn(m, t);
        const back = poseFrom(measure(jointsOf(p), WHOLE.aspect)!);
        for (const s of [0, 1] as const) for (const part of ['upper', 'fore'] as const) for (let a = 0; a < 3; a++) expect(back[part][s][a], `${m.id} ${t}`).toBeCloseTo(p[part][s][a], 2);
        expect(back.headYaw).toBeCloseTo(p.headYaw, 2);
        expect(Math.abs(back.bend - p.bend)).toBeLessThan(0.13);
        expect(Math.abs(back.side - p.side)).toBeLessThan(0.07);
      }
  });
});
