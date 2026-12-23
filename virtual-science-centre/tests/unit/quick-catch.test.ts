import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { CATCH, QuickCatchModel } from '../../src/minigames/quickCatchModel';

const GAME = MINIGAMES.find((g) => g.id === 'quick-catch')!;
const DT = 1 / 240;

function until(model: QuickCatchModel, phase: QuickCatchModel['phase']): number {
  let t = 0;
  for (; t < 20 && model.phase !== phase; t += DT) model.step(DT);
  expect(model.phase).toBe(phase);
  return t;
}
/** Plays all the rulers, closing the hand this many seconds after each starts to fall. */
function play(seed: number, react: number): QuickCatchModel {
  const model = new QuickCatchModel(seed);
  model.start();
  while (!model.over) {
    until(model, 'falling');
    model.grab(react - model.phaseTime);
    until(model, 'shown');
    while (model.phase === 'shown') model.step(DT);
  }
  return model;
}

describe('Quick catch', () => {
  it('reads the distance fallen, ½ × g × t × t, and takes a point off for every centimetre', () => {
    // 0.20 s: ½ × 10 × 0.20 × 0.20 = 0.20 m = 20 cm, so 80 points; 0.30 s: 45 cm, 55 points
    for (const [t, cm, s, points] of [[0.2, 20, 0.2, 80], [0.3, 45, 0.3, 55], [0.4, 80, 0.4, 20]] as const) {
      const m = play(1, t);
      expect(m.results).toHaveLength(6);
      for (const r of m.results) expect(r).toEqual({ kind: 'caught', cm, s, points });
      expect(m.score).toBe(points * 6);
    }
  });

  it('gives nothing for closing too soon, for a guess or for a miss, and moves on', () => {
    const m = new QuickCatchModel(4);
    m.start();
    expect(m.grab()).toBeNull(); // the ruler is still being hung
    until(m, 'waiting');
    expect(m.grab()).toMatchObject({ kind: 'early', points: 0 });
    expect(m.grab()).toBeNull(); // one try for each ruler
    until(m, 'falling');
    expect(m.ruler).toBe(2);
    // 0.09 s: ½ × 10 × 0.09 × 0.09 = 0.0405 m, about 4 cm: too quick to be a reaction
    expect(m.grab(0.09 - m.phaseTime)).toMatchObject({ kind: 'guess', cm: 4, points: 0 });
    until(m, 'falling');
    until(m, 'shown');
    expect(m.last).toMatchObject({ kind: 'missed', points: 0 });
    expect(m.score).toBe(0);
    expect(m.quickest).toBeNull();
  });

  it('times a press that lands between two frames', () => {
    const m = new QuickCatchModel(9);
    m.start();
    until(m, 'waiting');
    // step to just short of the end of the wait, then press after it
    let last = m.phaseTime;
    const copy = new QuickCatchModel(9);
    copy.start();
    const wait = until(copy, 'falling') - copy.phaseTime - CATCH.hang;
    while (m.phaseTime < wait - 0.02) {
      m.step(DT);
      last = m.phaseTime;
    }
    expect(m.phase).toBe('waiting');
    const r = m.grab(wait - last + 0.2)!;
    expect(r.kind).toBe('caught');
    expect(Math.abs(r.cm - 20)).toBeLessThanOrEqual(2);
  });

  it('waits a different time for each ruler, the same for the same seed', () => {
    const waits = (seed: number): number[] => {
      const m = new QuickCatchModel(seed);
      m.start();
      return Array.from({ length: 6 }, () => {
        until(m, 'waiting');
        const w = until(m, 'falling');
        m.grab(0.2);
        until(m, 'shown');
        return w;
      });
    };
    const a = waits(3);
    expect(waits(3)).toEqual(a);
    expect(waits(5)).not.toEqual(a);
    expect(new Set(a.map((w) => w.toFixed(2))).size).toBeGreaterThan(3);
    for (const w of a) {
      expect(w).toBeGreaterThan(CATCH.waitMin - 0.02);
      expect(w).toBeLessThan(CATCH.waitMax + 0.02);
    }
  });

  it('has room for its medals below the most anyone can score', () => {
    // the best catch that counts is at 5 cm: 95 points, six times
    expect(play(2, 0.1).score).toBe(570);
    expect(GAME.maxScore).toBe(570);
    expect(GAME.rounds).toBe(CATCH.rulers);
    // a steady 0.36 s earns bronze, 0.31 s silver and 0.27 s gold
    expect(play(2, 0.36).score).toBeGreaterThanOrEqual(GAME.medals.bronze);
    expect(play(2, 0.31).score).toBeGreaterThanOrEqual(GAME.medals.silver);
    expect(play(2, 0.27).score).toBeGreaterThanOrEqual(GAME.medals.gold);
  });
});
