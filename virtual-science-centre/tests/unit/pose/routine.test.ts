import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { between, dot, handAt, headAt, mirrored, towards, type V3 } from '../../../src/pose/body';
import { bundle, crc32 } from '../../../src/pose/bundle';
import { BY_HAND, HandJudge, leadAt } from '../../../src/pose/judge';
import { LENGTH, MOVEMENTS, PAUSE, placeIn, poseIn, routineAt, TOTAL } from '../../../src/pose/routine';

const length = (v: V3): number => Math.hypot(v[0], v[1], v[2]);

describe('a body pose', () => {
  it('turns directions the short way and keeps them one long', () => {
    const [a, b]: V3[] = [[1, 0, 0], [0, 1, 0]];
    const half = towards(a, b, 0.5);
    expect(length(half)).toBeCloseTo(1, 6);
    expect(dot(half, a)).toBeCloseTo(Math.SQRT1_2, 6);
    // straight opposites go round by the front, never through the body
    for (let t = 0; t <= 1; t += 0.1) {
      const v = towards([0, -1, 0], [0, 1, 0], t);
      expect(length(v)).toBeCloseTo(1, 6);
      expect(v[2]).toBeGreaterThanOrEqual(-1e-6);
    }
  });

  it('is the same after two mirrors, and one mirror changes the hands over', () => {
    const p = poseIn(MOVEMENTS[1], 3.4);
    expect(mirrored(mirrored(p))).toEqual(p);
    const [x, y, z] = handAt(p, 0);
    const other = handAt(mirrored(p), 1);
    expect(other[0]).toBeCloseTo(-x, 6);
    expect(other[1]).toBeCloseTo(y, 6);
    expect(other[2]).toBeCloseTo(z, 6);
  });
});

describe('the eight movements', () => {
  it('last 14 seconds each with a pause before, 2 minutes and 12 seconds in all', () => {
    expect(LENGTH).toBe(14);
    expect(TOTAL).toBe(8 * (14 + 2.5));
    expect(placeIn(0)).toEqual({ index: 0, into: -PAUSE });
    expect(placeIn(16.5 + 2.5 + 7)).toEqual({ index: 1, into: 7 });
    expect(placeIn(TOTAL + 5).index).toBe(7);
  });

  it('run on smoothly: no hand jumps, even from one movement to the next', () => {
    let last = [handAt(routineAt(0), 0), handAt(routineAt(0), 1), headAt(routineAt(0))];
    for (let t = 0.02; t < TOTAL; t += 0.02) {
      const p = routineAt(t);
      const now = [handAt(p, 0), handAt(p, 1), headAt(p)];
      // nothing on the body goes faster than 2.6 m/s: the class is slow
      now.forEach((v, i) => expect(length([v[0] - last[i][0], v[1] - last[i][1], v[2] - last[i][2]]), t.toFixed(2)).toBeLessThan(0.052));
      last = now;
    }
  });

  it('do each side once where the sides differ', () => {
    for (const id of ['bow', 'raise', 'look', 'sway', 'fist']) {
      const m = MOVEMENTS.find((x) => x.id === id)!;
      for (const t of [1, 2.5, 4, 6]) {
        const [a, b] = [poseIn(m, t), mirrored(poseIn(m, t + LENGTH / 2))];
        for (const s of [0, 1] as const) for (let i = 0; i < 3; i++) expect(b.upper[s][i], id).toBeCloseTo(a.upper[s][i], 5);
        expect(b.headYaw).toBeCloseTo(a.headYaw, 5);
        expect(b.side).toBeCloseTo(a.side, 5);
      }
    }
  });

  it('rise onto the toes and drop seven times in the last one', () => {
    const m = MOVEMENTS[7];
    let drops = 0;
    let up = false;
    for (let t = 0; t <= LENGTH; t += 0.05) {
      const h = poseIn(m, t).heels;
      if (h > 0.8) up = true;
      if (up && h < 0.1) {
        drops++;
        up = false;
      }
    }
    expect(drops).toBe(7);
  });

  it('keep both hands and the head within reach of the picture', () => {
    for (let t = 0; t < TOTAL; t += 0.1) {
      const p = routineAt(t);
      for (const s of [0, 1] as const) {
        const [x, y] = handAt(p, s);
        expect(Math.abs(x)).toBeLessThan(0.95);
        expect(y).toBeGreaterThan(0.1);
        expect(y).toBeLessThan(2);
      }
    }
  });
});

describe('following by hand', () => {
  /** follow the lead `lag` seconds behind and `off` metres to one side */
  const take = (index: number, lag: number, off = 0): number => {
    const j = new HandJudge();
    j.begin(index);
    for (let t = 0.05; t <= LENGTH; t += 0.05) {
      const [x, y] = leadAt(MOVEMENTS[index], Math.max(0, t - lag));
      j.add(t, [x + off, y]);
    }
    j.finish();
    return j.points[index];
  };
  const all = MOVEMENTS.map((m, i) => [m.id, i] as const);

  it.each(all)('%s: following closely earns half of what doing it earns, and wandering off earns less', (_, i) => {
    const [close, near, far] = [take(i, 0.3), take(i, 0.3, 0.17), take(i, 0.3, 0.6)];
    expect(close).toBeGreaterThanOrEqual(BY_HAND * 0.94);
    expect(close).toBeLessThanOrEqual(BY_HAND);
    expect(near).toBeLessThan(close);
    expect(far).toBeLessThanOrEqual(BY_HAND * 0.3);
  });

  it.each(all)('%s: leaving the dot where it starts earns nothing', (_, i) => {
    const j = new HandJudge();
    j.begin(i);
    const start = leadAt(MOVEMENTS[i], 0);
    for (let t = 0.05; t <= LENGTH; t += 0.05) j.add(t, start);
    j.finish();
    expect(j.points[i]).toBe(0);
  });

  it('cannot earn more than 400 in the whole class', () => {
    expect(all.reduce((n, [, i]) => n + take(i, 0.1), 0)).toBeLessThanOrEqual(400);
  });
});

describe('the tracker\'s model file', () => {
  it('is put together as an uncompressed zip with each part on a multiple of four', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926); // the check value of CRC-32
    const parts = [
      { name: 'pose_detector.tflite', data: Uint8Array.from({ length: 1001 }, (_, i) => (i * 7) % 251) },
      { name: 'pose_landmarks_detector.tflite', data: Uint8Array.from({ length: 333 }, (_, i) => (i * 13) % 241) },
    ];
    const zip = Buffer.from(bundle(parts));
    const end = zip.length - 22;
    expect(zip.readUInt32LE(end)).toBe(0x06054b50);
    expect(zip.readUInt16LE(end + 10)).toBe(2);
    let at = zip.readUInt32LE(end + 16);
    for (const p of parts) {
      expect(zip.readUInt32LE(at)).toBe(0x02014b50);
      const nameLength = zip.readUInt16LE(at + 28);
      expect(zip.toString('utf8', at + 46, at + 46 + nameLength)).toBe(p.name);
      const head = zip.readUInt32LE(at + 42);
      const from = head + 30 + zip.readUInt16LE(head + 26) + zip.readUInt16LE(head + 28);
      expect(from % 4).toBe(0);
      const data = zip.subarray(from, from + zip.readUInt32LE(at + 24));
      const sum = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');
      expect(sum(data)).toBe(sum(p.data));
      at += 46 + nameLength;
    }
  });
});

it('a pose half way between two is between them', () => {
  const [a, b] = [routineAt(3), routineAt(6)];
  expect(between(a, b, 0)).toEqual(a);
  expect(between(a, b, 0.5).stance).toBeCloseTo((a.stance + b.stance) / 2, 9);
});
