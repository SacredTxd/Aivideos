import { describe, expect, it } from 'vitest';
import { CONTACTS, DETECT, station, type ContactId } from '../../../src/stations/data/ocean/ocean-detect';
import { SONAR } from '../../../src/stations/data/ocean/ocean-sonar';
import { DetectModel, IDS, LISTEN, bearingText, echoTime, fixAt, rangeOf, timeText, type Echo } from '../../../src/stations/sims/ocean/ocean-detect.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

/** Run the console's clock on in small steps, as the app does. Gives the echo if one came back on the way. */
function run(m: DetectModel, seconds: number): Echo | null {
  let echo: Echo | null = null;
  for (let i = 0; i < Math.round(seconds / 0.01); i++) echo = m.update(0.01) ?? echo;
  return echo;
}
/** Ping and listen until the console has stopped listening. */
function sound(m: DetectModel): Echo | null {
  expect(m.ping()).toBe('ok');
  return run(m, LISTEN + 0.05);
}
const point = (m: DetectModel, bearing: number) => m.turn(bearing - m.head);
const ringTo = (m: DetectModel, metres: number) => m.setRing(metres - m.ring);
/** Ping a contact twice, so that it may be logged. */
function twice(m: DetectModel, id: ContactId): Echo {
  for (let i = 0; i < 2; i++) {
    point(m, fixAt(id, m.pings).bearing);
    expect(sound(m)?.id).toBe(id);
  }
  return m.last!;
}

describe('sonar detection', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.number).toBe(13);
    expect(station.hall).toBe('ocean');
    expect(station.checks.length).toBe(2);
  });

  it('uses the speed of sound of the other sonar station, and the same syllabus topic', () => {
    expect(DETECT.speed).toBe(1500);
    expect(DETECT.speed).toBe(SONAR.speed);
    expect(station.syllabus).toEqual([{ subject: 'Physics', code: 'K323', topic: 10, note: 'Sound: echoes and ultrasound' }]);
  });

  it('works range = speed × time ÷ 2 for every place a contact can be', () => {
    // time = 2 × range ÷ speed: 900 m is 1.20 s, 450 m is 0.60 s
    expect(echoTime(300)).toBeCloseTo(0.4, 10);
    expect(echoTime(600)).toBeCloseTo(0.8, 10);
    expect(echoTime(900)).toBeCloseTo(1.2, 10);
    expect(echoTime(1200)).toBeCloseTo(1.6, 10);
    expect(CONTACTS.wreck.map((f) => echoTime(f.range).toFixed(2))).toEqual(['1.20']);
    expect(CONTACTS.shoal.map((f) => echoTime(f.range).toFixed(2))).toEqual(['0.60']);
    expect(CONTACTS.whale.map((f) => echoTime(f.range).toFixed(2))).toEqual(['0.64', '0.76', '0.88', '1.00', '1.12', '1.00', '0.88', '0.76']);
    for (const id of IDS)
      for (const { range } of CONTACTS[id]) {
        expect(range).toBeGreaterThanOrEqual(DETECT.nearest);
        expect(range).toBeLessThanOrEqual(DETECT.farthest);
        // the time the console shows is exact, so the range worked out from it is exact too
        const shown = Number(echoTime(range).toFixed(2));
        expect(shown).toBeCloseTo(echoTime(range), 10);
        expect(rangeOf(shown)).toBeCloseTo(range, 8);
        // and it is a whole number of clicks of the range ring
        expect(range % DETECT.ring.step).toBe(0);
      }
    // the console listens for as long as an echo from the edge of its screen takes
    expect(LISTEN).toBeCloseTo(1.6, 10);
  });

  it('works the figures in the explanation', () => {
    // 1500 m/s × 0.60 s ÷ 2
    expect(rangeOf(0.6)).toBeCloseTo(450, 10);
    expect(station.explain[1]).toContain('1500 m/s × 0.60 s ÷ 2 = 450 m');
    expect(station.explain[1]).toContain('range = speed × time ÷ 2');
    expect(station.explain[3]).toContain('above 20 kHz');
  });

  it('works both checks', () => {
    const [range, what] = station.checks;
    if (range.kind !== 'number' || what.kind !== 'mcq') throw new Error('the checks have changed their kind');
    // 1500 m/s × 0.80 s ÷ 2 = 600 m; the sound itself went 1200 m
    expect(range.prompt).toContain('0.80 s');
    expect(range.answer).toBeCloseTo(rangeOf(0.8), 10);
    expect(range.answer).toBe(600);
    expect(range.feedback).toContain('1500 m/s × 0.80 s ÷ 2 = 600 m');
    expect(range.feedback).toContain('1200 m');
    expect(DETECT.speed * 0.8).toBeCloseTo(1200, 10);
    expect(markCheck(range, 600)).toBe(true);
    expect(markCheck(range, '600')).toBe(true);
    // forgetting to halve is marked wrong
    expect(markCheck(range, 1200)).toBe(false);
    expect(what.options[what.answer]).toBe('A shoal of fish');
    // neither question is one of station 11's
    expect(range.answer).not.toBe(3000);
  });

  it('keeps the contacts apart, so that the beam never meets two at once', () => {
    const spread = IDS.map((id) => CONTACTS[id].map((f) => f.bearing));
    for (let a = 0; a < spread.length; a++)
      for (let b = a + 1; b < spread.length; b++)
        for (const x of spread[a]) for (const y of spread[b]) expect(Math.abs(x - y)).toBeGreaterThan(2 * DETECT.halfBeam);
    // all of them within reach of the head, and none straight ahead at the start
    for (const x of spread.flat()) {
      expect(x).toBeGreaterThanOrEqual(DETECT.head.from);
      expect(x).toBeLessThanOrEqual(DETECT.head.to);
      expect(Math.abs(x - DETECT.head.start)).toBeGreaterThan(DETECT.halfBeam);
      // the buttons turn the head 5° at a time: some stop of theirs always has the contact in the beam
      const stops = Array.from({ length: (DETECT.head.to - DETECT.head.from) / DETECT.head.step + 1 }, (_, i) => DETECT.head.from + i * DETECT.head.step);
      expect(stops.some((s) => Math.abs(s - x) <= DETECT.halfBeam)).toBe(true);
    }
  });

  it('moves the whale at every ping, by a distance a whale swims in a minute', () => {
    const path = CONTACTS.whale;
    const xy = path.map(({ bearing, range }) => [range * Math.sin((bearing * Math.PI) / 180), range * Math.cos((bearing * Math.PI) / 180)]);
    path.forEach((f, i) => {
      const next = path[(i + 1) % path.length];
      expect(next.range).not.toBe(f.range);
      expect(next.bearing).not.toBe(f.bearing);
      const j = (i + 1) % path.length;
      const metres = Math.hypot(xy[j][0] - xy[i][0], xy[j][1] - xy[i][1]);
      // 1 minute between pings: 90 m to 110 m in 60 s is 1.5 m/s to 1.8 m/s, which is 5.4 km/h to 6.6 km/h
      const kmh = ((metres / (60 * DETECT.minutes)) * 3600) / 1000;
      expect(kmh).toBeGreaterThan(5.4);
      expect(kmh).toBeLessThan(6.6);
    });
    // the other two stay where they are
    for (const id of ['wreck', 'shoal'] as const) for (const n of [0, 1, 5, 12]) expect(fixAt(id, n)).toEqual(CONTACTS[id][0]);
  });

  it('writes bearings in three figures and times to a hundredth of a second', () => {
    expect(bearingText(270)).toBe('270°');
    expect(bearingText(5)).toBe('005°');
    expect(bearingText(360)).toBe('000°');
    expect(timeText(0.6)).toBe('0.60 s');
  });

  it('finds only what the beam points at, and only when the echo has had time to come back', () => {
    const m = new DetectModel();
    expect(m.head).toBe(270);
    expect(sound(m)).toBeNull();
    expect(m.message).toContain('No echo');
    point(m, 290);
    expect(m.ping()).toBe('ok');
    // 450 m: the echo is due after 0.60 s
    expect(run(m, 0.59)).toBeNull();
    expect(m.ping()).toBe('busy');
    expect(m.reach).toBeCloseTo(rangeOf(0.59), 6);
    const echo = run(m, 0.02);
    expect(echo).toMatchObject({ id: 'shoal', bearing: 290, range: 450, level: 1 });
    expect(m.message).toContain('0.60 s');
    // it goes on listening to the edge of the screen
    expect(m.listening).toBe(true);
    run(m, 1.01);
    expect(m.listening).toBe(false);
    expect(m.reach).toBe(-1);
    // the edge of the beam still finds it, more weakly; a degree further does not
    point(m, 290 + DETECT.halfBeam);
    expect(sound(m)!.level).toBeLessThan(0.6);
    point(m, 290 + DETECT.halfBeam + 1);
    expect(sound(m)).toBeNull();
  });

  it('hears an echo only if the head still points that way when it comes back', () => {
    const m = new DetectModel();
    point(m, 318);
    m.ping();
    run(m, 0.5);
    point(m, 290);
    expect(run(m, 1.2)).toBeNull();
    expect(m.message).toContain('turned away');
    expect(m.echoes).toEqual([]);
  });

  it('stops the head and the ring at their ends', () => {
    const m = new DetectModel();
    m.turn(500);
    expect(m.head).toBe(330);
    m.turn(-500);
    expect(m.head).toBe(210);
    m.setRing(-50);
    expect(m.ring).toBe(0);
    m.setRing(9999);
    expect(m.ring).toBe(1200);
    m.setRing(-14);
    expect(m.ring).toBe(1190);
  });

  it('logs a contact once it has been pinged twice and its range is right', () => {
    const m = new DetectModel();
    expect(m.record('wreck')).toBe('no-echo');
    point(m, 318);
    ringTo(m, 900);
    sound(m);
    expect(m.record('wreck')).toBe('once');
    sound(m);
    expect(m.message).toContain('it has not moved');
    ringTo(m, 700);
    expect(m.record('wreck')).toBe('working');
    expect(m.message).toContain('1500 m/s × 1.20 s ÷ 2');
    // one click of the ring to either side is near enough, two are not
    ringTo(m, 880);
    expect(m.record('wreck')).toBe('working');
    ringTo(m, 910);
    expect(m.record('shoal')).toBe('kind');
    expect(m.message).toContain('strong and sharp');
    expect(m.record('whale')).toBe('kind');
    expect(m.message).toContain('same place');
    ringTo(m, 900);
    expect(m.record('wreck')).toBe('ok');
    expect(m.log).toEqual([{ id: 'wreck', bearing: 318, range: 900 }]);
    expect(m.message).toContain('bearing 318°, range 900 m');
    expect(m.record('wreck')).toBe('twice');
    sound(m);
    expect(m.message).toContain('you have logged');
  });

  it('says so when the student forgets to halve', () => {
    const m = new DetectModel();
    twice(m, 'shoal');
    // 1500 m/s × 0.60 s = 900 m: out and back
    expect(DETECT.speed * 0.6).toBeCloseTo(900, 10);
    ringTo(m, 900);
    expect(m.record('shoal')).toBe('doubled');
    expect(m.message).toContain('out and back');
    ringTo(m, 450);
    expect(m.record('wreck')).toBe('kind');
    expect(m.record('shoal')).toBe('ok');
  });

  it('shows that the whale has moved, and wants its range now, not where it was', () => {
    const m = new DetectModel();
    point(m, 225);
    expect(sound(m)).toMatchObject({ id: 'whale', range: 480 });
    ringTo(m, 480);
    expect(sound(m)).toMatchObject({ id: 'whale', range: 570 });
    expect(m.message).toContain('0.76 s, not 0.64 s: it has moved');
    expect(m.record('whale')).toBe('working');
    // 1500 m/s × 0.76 s ÷ 2
    expect(rangeOf(0.76)).toBeCloseTo(570, 10);
    ringTo(m, 570);
    expect(m.record('wreck')).toBe('kind');
    expect(m.record('whale')).toBe('ok');
  });

  it('never says that the whale has stayed put, though it comes back to the same range on its way round', () => {
    // at the 4th ping it is at 231° and 750 m, at the 5th at 233° and 840 m, at the 6th at 235° and 750 m
    const m = new DetectModel();
    point(m, 270);
    for (let i = 0; i < 3; i++) sound(m);
    point(m, 225);
    expect(sound(m)).toMatchObject({ id: 'whale', range: 750 });
    expect(sound(m)).toBeNull();
    point(m, 230);
    expect(sound(m)).toMatchObject({ id: 'whale', range: 750 });
    expect(m.message).not.toContain('it has not moved');
    expect(m.message).toContain('Ping again: has it moved?');
    // two echoes, but not from two pings in a row: that does not show whether it moves
    ringTo(m, 750);
    expect(m.record('whale')).toBe('once');
    const next = sound(m)!;
    expect(next.id).toBe('whale');
    expect(m.message).toContain('it has moved');
    ringTo(m, next.range);
    expect(m.record('whale')).toBe('ok');
  });

  it('helps when the whale has left the beam, and when the student is lost', () => {
    const m = new DetectModel();
    point(m, 217);
    expect(sound(m)?.id).toBe('whale');
    expect(sound(m)).toBeNull();
    expect(m.message).toContain('moved out of the beam');
    const lost = new DetectModel();
    for (let i = 0; i < 3; i++) sound(lost);
    // from 270° the shoal at 290° is the nearest thing not yet logged
    expect(lost.message).toContain('right');
    lost.turn(60);
    for (let i = 0; i < 3; i++) sound(lost);
    expect(lost.message).toContain('left');
  });

  it('is solved by logging all three, in any order and after any number of pings', () => {
    for (const order of [['wreck', 'shoal', 'whale'], ['whale', 'wreck', 'shoal'], ['shoal', 'whale', 'wreck']] as ContactId[][]) {
      for (const early of [0, 1, 4, 7]) {
        const m = new DetectModel();
        for (let i = 0; i < early; i++) sound(m);
        for (const id of order) {
          expect(m.solved).toBe(false);
          const e = twice(m, id);
          ringTo(m, rangeOf(e.time));
          expect(m.record(id)).toBe('ok');
        }
        expect(m.solved).toBe(true);
        expect(m.message).toContain('All three');
        expect(m.record('wreck')).toBe('done');
      }
    }
  });
});
