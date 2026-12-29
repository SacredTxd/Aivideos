import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { drive, type Heard, listen, MAX, pitch, ROUNDS, RULES, ShatterModel, SILENCE } from '../../src/minigames/games/shatter-glass.model';

const game = MINIGAMES.find((g) => g.id === 'shatter-glass')!;
/** a sung note: the tone itself and what a voice adds above it */
const sung = (f: number, rate: number, loud = 0.2, parts = [1, 0.8, 0.5, 0.3], hiss = 0.01): Float32Array => {
  let seed = 5;
  const r = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  return Float32Array.from({ length: 2048 }, (_, i) => loud * (parts.reduce((s, a, k) => s + a * Math.sin((2 * Math.PI * f * (k + 1) * i) / rate + k), 0) / 2 + hiss * r()));
};
const sing = (m: ShatterModel, heard: Heard, most = 60): number | null => {
  for (let i = 0; i < most * 30 && m.phase === 'sing'; i++) {
    const b = m.step(1 / 30, heard);
    if (b !== null) return b;
  }
  return null;
};

describe('hearing a note', () => {
  it.each([44100, 48000])('finds the frequency to half a percent, at %i samples a second', (rate) => {
    for (const f of [98, 131, 165, 196, 220, 261.6, 330, 392, 440, 523, 660, 880]) {
      expect(Math.abs(pitch(sung(f, rate), rate)! / f - 1), `${f}`).toBeLessThan(0.005);
      // a voice whose second tone is louder than its first one
      expect(Math.abs(pitch(sung(f, rate, 0.2, [0.4, 1, 0.5]), rate)! / f - 1), `${f}, bright`).toBeLessThan(0.005);
    }
  });
  it('hears no note in noise or silence', () => {
    expect(pitch(sung(300, 48000, 0.2, [0], 3), 48000)).toBeNull();
    expect(pitch(new Float32Array(2048), 48000)).toBeNull();
    expect(listen(sung(392, 48000, 0.0004), 48000, -50)).toEqual(SILENCE);
    expect(listen(sung(392, 48000, 0.05), 48000, -50).strength).toBeGreaterThanOrEqual(0.8);
  });
});

describe('breaking a glass', () => {
  it('a voice of ordinary loudness breaks every glass, at its note or an octave lower', () => {
    for (const k of [1, 0.5]) {
      const m = new ShatterModel('mic');
      while (!m.over) {
        expect(sing(m, { f: m.glass.notes[0] * k, strength: 0.86 })).toBe(0);
        expect(m.time).toBeLessThan(RULES.free);
        m.next();
      }
      expect(m.score).toBe(MAX);
    }
  });
  it('holds for a voice that is 2% off, and not for one that is a semitone off', () => {
    for (const r of ROUNDS) {
      expect(drive({ f: r.notes[0] * 1.02, strength: 1 }, r.notes[0], r.sharp, 'mic')).toBeGreaterThan(RULES.limit);
      for (const k of [2 ** (1 / 12), 2 ** (-1 / 12)]) expect(drive({ f: r.notes[0] * k, strength: 1 }, r.notes[0], r.sharp, 'mic')).toBeLessThan(RULES.limit);
    }
  });
  it('the wrong glass breaks at its own note, and costs points', () => {
    const m = new ShatterModel('mic');
    for (let i = 0; i < 2; i++) {
      sing(m, { f: m.glass.notes[0], strength: 1 });
      m.next();
    }
    expect(sing(m, { f: 523, strength: 1 })).toBe(1);
    expect(sing(m, { f: 440, strength: 1 })).toBe(0);
    expect(m.points[2]).toBeLessThanOrEqual(300);
    expect(m.points[2]).toBeGreaterThan(250);
  });
  it('time runs out: a glass that shook gives a little', () => {
    const m = new ShatterModel('mic');
    sing(m, SILENCE);
    expect([m.phase, m.points[0]]).toEqual(['late', 0]);
    m.next();
    sing(m, { f: 330 * 1.05, strength: 1 });
    expect(m.phase).toBe('late');
    expect(m.points[1]).toBeGreaterThan(20);
    expect(m.points[1]).toBeLessThan(90);
  });
  it('by hand the note is found with the buttons, for up to 600 points', () => {
    const m = new ShatterModel('hand');
    while (!m.over) {
      const goal = m.glass.notes[0];
      for (let i = 0; i < 3000 && m.phase === 'sing'; i++) {
        if (i % 2 === 0 && Math.abs(m.f - goal) > RULES.step / 2) m.turn(m.f < goal ? 1 : -1);
        m.step(1 / 30, m.tone);
      }
      expect(m.phase).toBe('broken');
      m.next();
    }
    expect(m.score).toBeLessThanOrEqual(MAX * RULES.hand);
    expect(m.score).toBeGreaterThan(500);
  });
  it('the card says what the model does', () => {
    expect(game.maxScore).toBe(MAX);
    expect(game.rounds).toBe(ROUNDS.length);
    expect(game.rules.join(' ')).toContain(`After ${RULES.free} seconds each is worth less and less, and after ${RULES.seconds} seconds`);
    expect(ROUNDS.map((r) => r.points)).toEqual([300, 300, 400]);
    expect(game.mic!.byHand).toContain(String(MAX * RULES.hand));
  });
});
