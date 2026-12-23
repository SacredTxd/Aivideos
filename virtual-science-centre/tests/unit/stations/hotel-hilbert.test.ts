import { describe, expect, it } from 'vitest';
import { ringOf } from '../../../src/core/anchor';
import { station } from '../../../src/stations/data/hotel/hotel-hilbert';
import { HotelModel, MOST, doubleTo, fromCoach, oddPrime, oddRoom, powerRoom, shiftTo } from '../../../src/stations/sims/hotel/hotel-hilbert.model';
import { StationSchema, markCheck } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/hotel/layout';

const N = 2000;
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe('Hilbert hotel: the rules', () => {
  it('moves everyone on by k with no two in a room, and frees exactly rooms 1 to k', () => {
    for (const k of [1, 5, MOST]) {
      const rooms = new Set(upTo(N).map((n) => shiftTo(n, k)));
      expect(rooms.size).toBe(N);
      expect(upTo(N).filter((r) => !rooms.has(r))).toEqual(upTo(k));
    }
  });

  it('doubles everyone into the even rooms, and the new guests fill every odd room once', () => {
    const old = upTo(N).map(doubleTo);
    const fresh = upTo(N).map(oddRoom);
    const all = [...old, ...fresh];
    expect(new Set(all).size).toBe(2 * N);
    expect([...all].sort((a, b) => a - b)).toEqual(upTo(2 * N));
    expect(doubleTo(7)).toBe(14);
    expect(fresh.slice(0, 4)).toEqual([1, 3, 5, 7]);
  });

  it('gives endless coaches the powers of the odd primes, never the same room twice and never an even one', () => {
    expect(upTo(8).map(oddPrime)).toEqual([3, 5, 7, 11, 13, 17, 19, 23]);
    expect([1, 2, 3].map((g) => powerRoom(1, g))).toEqual([3, 9, 27]);
    expect([1, 2, 3].map((g) => powerRoom(2, g))).toEqual([5, 25, 125]);
    const seen = new Set<number>();
    for (let c = 1; c <= 40; c++)
      for (let g = 1; powerRoom(c, g) < 2 ** 50; g++) {
        const r = powerRoom(c, g);
        expect(r % 2).toBe(1);
        expect(seen.has(r)).toBe(false);
        seen.add(r);
      }
    // read backwards: from the room to the guest
    for (const [c, g] of [[1, 1], [1, 5], [2, 3], [7, 2], [30, 1]]) expect(fromCoach(powerRoom(c, g))).toEqual({ coach: c, guest: g });
    expect(upTo(32).filter((r) => r % 2 === 1 && !fromCoach(r))).toEqual([1, 15, 21]);
    expect(fromCoach(8)).toBeNull();
  });

  it('cannot do the same in a hotel with a last room', () => {
    const rooms = upTo(100);
    expect(rooms.map((n) => shiftTo(n, 1)).filter((r) => !rooms.includes(r))).toEqual([101]);
  });
});

describe('Hilbert hotel: the station', () => {
  it('lets in one, then five, then an endless coach', () => {
    const m = new HotelModel();
    expect(m.ring().kind).toBe('full');
    m.double();
    expect(m.doubled).toBe(false); // the lever is for guests without an end
    m.setShift(1);
    expect(m.isFree(1)).toBe(true);
    expect(m.isFree(2)).toBe(false);
    expect(m.ring()).toEqual({ kind: 'some', entered: 1, spare: 0, stage: 'five' });
    m.setShift(3);
    expect(m.ring()).toEqual({ kind: 'some', entered: 3, spare: 0, stage: 'five' });
    expect(m.waiting).toBe(2);
    m.setShift(5);
    expect(m.ring()).toEqual({ kind: 'some', entered: 2, spare: 3, stage: 'coach' });
    expect(m.waiting).toBe(Infinity);
    m.setShift(MOST);
    m.ring();
    expect(m.waiting).toBe(Infinity); // eight fewer, and still as many as before
    expect(m.trickle).toBe(8);
    expect(m.solved).toBe(false);
    m.double();
    expect(m.roomOf(7)).toBe(14);
    expect([1, 2, 3, 4].map((r) => m.isFree(r))).toEqual([true, false, true, false]);
    expect(m.ring().kind).toBe('odd');
    expect(m.solved).toBe(true);
  });

  it('has the endless coaches as an extra', () => {
    const m = new HotelModel();
    m.setShift(1);
    m.ring();
    m.setShift(5);
    m.ring();
    m.double();
    m.ring();
    m.double();
    expect(m.ring()).toEqual({ kind: 'powers', stage: 'all' });
    expect(m.waiting).toBe(0);
    expect(m.solved).toBe(true);
    expect(m.ring().kind).toBe('full');
  });
});

describe('Hilbert hotel: the page', () => {
  it('is a valid station at its ring, and says that it is beyond the syllabus', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    expect(station.position).toEqual(ringOf(ANCHORS['hotel-hilbert']));
    expect(station.enrichment).toBe(true);
    expect(station.syllabus).toEqual([{ subject: 'Mathematics', note: 'Infinite sets: beyond the school syllabus' }]);
  });

  it('agrees with the model', () => {
    expect(markCheck(station.checks[0], oddRoom(40))).toBe(true);
    expect(markCheck(station.checks[0], doubleTo(40))).toBe(false);
    expect(station.explain[1]).toContain(`the guest in room 7 goes to room ${doubleTo(7)}`);
    expect(markCheck(station.checks[1], 0)).toBe(true);
  });

  it('keeps to plain punctuation', () => {
    const text = [station.title, station.tryIt, ...station.explain, ...station.checks.flatMap((c) => [c.prompt, c.feedback, ...(c.kind === 'mcq' ? c.options : [])])].join(' ');
    expect(text).not.toMatch(/[;—!]/);
  });
});
