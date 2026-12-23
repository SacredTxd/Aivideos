import { describe, expect, it } from 'vitest';
import { ringOf } from '../../../src/core/anchor';
import { station } from '../../../src/stations/data/hotel/hotel-tv';
import { CARDS, LAMPS, NEAR, PICTURE, RED_NM, REMOTE_NM, TvModel, css, lampsOn, light, lit, signal, type Mix, type Place } from '../../../src/stations/sims/hotel/hotel-tv.model';
import { StationSchema, markCheck } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/hotel/layout';

const card = (name: string) => CARDS.find((c) => c.name === name)!.mix;

describe('the television: colours', () => {
  it('mixes light as light mixes', () => {
    expect(lit(card('yellow'))).toEqual(['red', 'green']);
    expect(lit(card('magenta'))).toEqual(['red', 'blue']);
    expect(lit(PICTURE.sea.mix)).toEqual(['green', 'blue']);
    expect(PICTURE.sea.colour).toBe('cyan');
    expect(lit(card('white'))).toEqual(LAMPS);
    expect(card('orange')).toEqual([10, 5, 0]);
  });

  it('paints the picture in the colours its lamps make', () => {
    expect(PICTURE.sun.mix).toEqual(card('yellow'));
    expect(PICTURE.cloud.mix).toEqual(card('white'));
    expect(PICTURE.sail.mix).toEqual(card('magenta'));
    expect(PICTURE.sand.mix).toEqual(card('orange'));
    expect(signal([10, 5, 0])).toEqual([255, 128, 0]);
    expect(css([0, 10, 10])).toBe('rgb(0, 255, 255)');
  });

  it('gives a lamp at 5 about a fifth of its light, though it looks about half as bright', () => {
    expect(light(0)).toBe(0);
    expect(light(10)).toBeCloseTo(1, 6);
    expect(light(5)).toBeCloseTo(0.214, 3);
  });

  it('tells any two cards and places apart by more than a match allows', () => {
    const all: Mix[] = CARDS.map((c) => c.mix);
    for (const a of all) for (const b of all) if (a !== b) expect(Math.max(...a.map((v, i) => Math.abs(v - b[i])))).toBeGreaterThan(2 * NEAR);
  });
});

describe('the television: the station', () => {
  const hold = (m: TvModel, place: Place | null, seconds: number) => {
    for (let t = 0; t < seconds; t += 0.05) m.lens(place, 0.05);
  };
  it('goes from the remote to the lens to the knobs', () => {
    const m = new TvModel();
    hold(m, 'sun', 2);
    expect(m.sunSeen).toBe(false);
    expect(m.turn('red', 10)).toBe(false);
    expect(m.press()).toBe(true);
    expect(m.press()).toBe(false);
    hold(m, 'cloud', 2);
    expect(m.knobsFree).toBe(false);
    hold(m, 'sun', 1);
    expect(m.sunSeen).toBe(true);
    expect(m.phase).toBe('lens');
    expect(m.turn('red', 10)).toBe(true);
    expect(m.phase).toBe('mix');
  });

  it('is solved by buttons alone, card by card', () => {
    const m = new TvModel();
    m.press();
    hold(m, 'sun', 1);
    expect(m.open()).toBe(true);
    const wait = () => {
      let done = false;
      for (let i = 0; i < 30; i++) done = m.settle(0.05, false) || done;
      return done;
    };
    for (const c of CARDS) {
      expect(m.solved).toBe(false);
      expect(wait()).toBe(false);
      // each button goes 0, 5, 10 and round again
      LAMPS.forEach((l, i) => {
        for (let n = 0; n < 3 && m.mix[i] !== c.mix[i]; n++) m.turn(l, m.next(l));
      });
      expect(m.mix).toEqual(c.mix);
      expect(m.settle(2, true)).toBe(false);
      expect(wait()).toBe(true);
    }
    expect(m.solved).toBe(true);
  });

  it('does not take a near miss', () => {
    const m = new TvModel();
    m.press();
    hold(m, 'sun', 1);
    m.turn('red', 10);
    m.turn('green', 8);
    expect(m.matches()).toBe(false);
    m.turn('green', 9);
    expect(m.matches()).toBe(true);
    m.turn('blue', 2);
    expect(m.matches()).toBe(false);
  });

  it('is a valid station at its ring', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    expect(station.position).toEqual(ringOf(ANCHORS['hotel-tv']));
    expect(station.syllabus.map((s) => s.topic)).toEqual([11]);
    expect(station.enrichment).toBe(true);
  });

  it('writes and marks the figures of the model', () => {
    expect(lampsOn(1920, 1080)).toBe(6_220_800);
    expect(markCheck(station.checks[1], lampsOn(1920, 1080) / 1e6)).toBe(true);
    expect(markCheck(station.checks[1], (1920 * 1080) / 1e6)).toBe(false);
    expect(station.checks[1].feedback).toContain('6 220 800');
    expect(station.checks[1].feedback).toContain('2 073 600');
    expect(markCheck(station.checks[0], 1)).toBe(true);
    expect(station.explain[2]).toContain(`${REMOTE_NM} nm`);
    expect(REMOTE_NM).toBeGreaterThan(RED_NM);
    expect(station.explain[1]).toContain(`green at ${card('orange')[1]}`);
  });

  it('keeps to plain punctuation', () => {
    const text = [station.title, station.tryIt, ...station.explain, ...station.checks.flatMap((x) => [x.prompt, x.feedback, ...(x.kind === 'mcq' ? x.options : [])])].join(' ');
    expect(text).not.toMatch(/[;—!]/);
  });
});
