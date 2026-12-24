// The words of the two flights on the flying field: every number in them is the model's, forces and directions agree with
// what happens, and the writing keeps to the house style.
import { describe, expect, it } from 'vitest';
import { minigames, quests } from '../../src/game/halls/sky';
import { AIR, BALANCED, BalloonModel, CATCH, floatsAt, HOVER, KITES, LAYERS, POINTS, stateOf, STILL, type Flight, type State } from '../../src/minigames/games/balloon.model';
import { BACK, CAPTION, crashText as bump, dragText, NOTE, resultantOf, resultantText as net, SAY, tens } from '../../src/minigames/games/balloon.text';
import { DIVE, DiveModel, phases, terminal, WEIGHT, type Phase } from '../../src/minigames/games/skydive.model';
import { accelerationText, backText, captionText, crashText, resultantText } from '../../src/minigames/games/skydive.text';
import { station } from '../../src/stations/data/sky/sky-drag';

const plain = (s: string): string => s.replace(/\u00a0/g, ' ');
const PHASES: Phase[] = ['A', 'B', 'C', 'D', 'E'];
const diver = [
  ...PHASES.flatMap((p) => [300, 1500].flatMap((r) => [captionText(p, { r }), backText(p, { r }).title, backText(p, { r }).text])),
  ...crashText({ v: 50, openedAt: null }),
  ...crashText({ v: 28.2, openedAt: { h: 80, t: 40 } as DiveModel['openedAt'] }),
];
const words = [
  ...diver,
  ...Object.values(CAPTION),
  ...Object.values(SAY),
  ...Object.values(BACK).flatMap((b) => [b.title, b.text]),
  ...bump(5.2),
  NOTE,
  ...minigames.flatMap((g) => [g.blurb, ...g.rules, g.how.touch, g.how.keys, g.noScore]),
  ...quests.flatMap((q) => [q.summary, ...q.offer, ...q.reminder, ...q.thanks]),
  ...station.explain,
  ...station.checks.flatMap((c) => [c.prompt, c.feedback]),
];

function dive(openAt: number | null): DiveModel {
  const d = new DiveModel();
  while (!d.down) {
    if (openAt !== null && !d.openedAt && d.h <= openAt) d.open();
    d.step(1 / 60);
  }
  return d;
}

describe('the writing', () => {
  it('has no semicolons and no long dashes', () => {
    for (const w of words) expect(w).not.toMatch(/[;–—]/);
  });
  it('never says that the diver goes up, and never calls weight a mass', () => {
    for (const w of diver) expect(w).not.toMatch(/(goes|go|going|shoots?|pulls? you|move|moving) up(wards)?\b/i);
    for (const w of words) expect(w).not.toMatch(/weigh[ts]?\b[^.]*\bkg/i);
  });
  it('captions are short', () => {
    for (const w of [...PHASES.map((p) => captionText(p, { r: 1500 })), ...Object.values(CAPTION), ...Object.values(SAY)]) expect(w.length).toBeLessThan(90);
  });
});

describe('the skydive', () => {
  it('writes the resultant force and the acceleration of any moment, with their direction', () => {
    expect(plain(resultantText(0))).toBe('800 N down');
    expect(plain(accelerationText(0))).toBe('10.0 m/s² down');
    // at 25 m/s: 800 − 200 = 600 N, 600 ÷ 80 = 7.5 m/s²
    expect(plain(resultantText(200))).toBe('600 N down');
    expect(plain(accelerationText(200))).toBe('7.5 m/s² down');
    // the parachute's peak: 2260 − 800 = 1460 N, 18.3 m/s²
    expect(plain(resultantText(2260))).toBe('1460 N up');
    expect(plain(accelerationText(2260))).toBe('18.3 m/s² up');
    expect(plain(resultantText(WEIGHT))).toBe('about 0 N');
    expect(plain(accelerationText(805))).toBe('about 0 m/s²');
  });
  it('gives the two terminal velocities of the model', () => {
    expect(backText('C', { r: 800 }).text).toContain(`${terminal(DIVE.bFlat)} m/s`);
    expect(backText('C', { r: 800 }).text).toContain('50 m/s');
    expect(backText('E', { r: 800 }).text).toContain('5 m/s');
  });
  it('says what is true at that moment, all through a dive', () => {
    const d = dive(500);
    const marks = phases(d);
    expect(marks.map((p) => p.phase)).toEqual(PHASES);
    for (const m of d.samples) {
      const at = [...marks].reverse().find((p) => m.t >= p.from)!.phase;
      const say = captionText(at, m);
      const down = WEIGHT - m.r;
      if (at === 'A' || at === 'B') expect(down).toBeGreaterThan(0);
      // balanced: within 3% of the weight
      if (say.includes('balanced')) expect(Math.abs(down)).toBeLessThan(0.03 * WEIGHT);
      if (say.includes('larger than your weight')) expect(down).toBeLessThan(0);
      // the diver moves down, whatever the forces are
      expect(m.v).toBeGreaterThanOrEqual(0);
    }
  });
  it('explains a crash with the numbers of that dive', () => {
    const never = dive(null);
    expect(plain(crashText(never)[0])).toBe('You hit the ground at 50.0 m/s. That is 180 km/h.');
    const late = dive(80);
    expect(late.v).toBeGreaterThan(DIVE.safe);
    expect(plain(crashText(late)[1])).toContain('opened your parachute at 80 m');
    expect(plain(crashText(late)[1])).toContain('about 110 m before you have slowed down to 6 m/s');
  });
});

describe('the balloon', () => {
  const flight = (over: Partial<Flight>): Flight => ({ ...new BalloonModel(null).now, up: 30000, air: 25000, drag: 0, hold: 0, ...over });
  it('writes forces to the nearest 10 N, with a gap in five figures', () => {
    expect(plain(tens(25134))).toBe('25 130 N');
    expect(plain(tens(5000))).toBe('5000 N');
    expect(plain(net(flight({ air: 24130 })))).toBe('870 N up');
    expect(plain(net(flight({ air: 25400 })))).toBe('400 N down');
    expect(plain(net(flight({ air: 25000 + BALANCED / 2 })))).toBe('about 0 N');
    // 2.5 m/s upwards: 70 × 2.5² = 440 N against the motion
    expect(plain(dragText(flight({ drag: -437.5 })))).toBe('440 N down');
    expect(plain(dragText(flight({ drag: 0 })))).toBe('0 N');
  });
  it('says what is true at that moment, all through a flight', () => {
    const m = new BalloonModel(null);
    const seen = new Set<State>();
    // burn to 100 °C, let it coast, vent until it sinks, then hold it with short burns
    for (let i = 0; i < 60 * 150; i++) {
      const t = i / 60;
      m.burning = t < 14 || (t > 95 && m.now.v < -2.2 && m.now.temp < 92);
      m.venting = t > 60 && t < 63;
      m.step(1 / 60, { x: 0, z: 0 });
      const f = m.now;
      const s = stateOf(f);
      seen.add(s);
      const n = resultantOf(f);
      if (CAPTION[s].includes('resultant force is upwards')) expect(n).toBeGreaterThan(0);
      if (CAPTION[s].includes('resultant force is downwards')) expect(n).toBeLessThan(0);
      if (CAPTION[s].includes('balanced')) expect(Math.abs(n)).toBeLessThan(BALANCED + 1e-6);
      // turning from rising to sinking it hangs almost still for a moment
      if (s.startsWith('up')) expect(f.v).toBeGreaterThan(-STILL);
      if (s.startsWith('down')) expect(f.v).toBeLessThan(STILL);
      if (s === 'ground') expect(f.air + 5000).toBeGreaterThan(f.up);
    }
    for (const s of ['ground', 'up-faster', 'up-steady', 'up-slower', 'down-faster'] as State[]) expect(seen).toContain(s);
  });
  it('tells the rules with the numbers of the model', () => {
    const rules = minigames.find((g) => g.id === 'balloon')!.rules.join(' ');
    expect(rules).toContain(`between ${HOVER.low} m and ${HOVER.high} m for ${HOVER.seconds} s`);
    expect(rules).toContain(`at ${AIR.safe} m/s or slower`);
    expect(rules).toContain('the three kites');
    expect(KITES).toHaveLength(3);
    expect(NOTE).toContain('27 °C');
    expect(NOTE).toContain('500 kg');
    expect(new Set(LAYERS.map((l) => l.to)).size).toBe(4);
    expect(CATCH.across).toBeGreaterThan(CATCH.height);
    expect(Math.round(floatsAt(0))).toBe(87);
  });
  it('gives a first go on the rope the bronze medal, and three kites the silver', () => {
    const { medals, maxScore } = minigames.find((g) => g.id === 'balloon')!;
    expect(POINTS.hover + POINTS.roped).toBe(medals.bronze);
    expect(3 * POINTS.kite).toBe(medals.silver);
    expect(3 * POINTS.kite + POINTS.soft + POINTS.field).toBe(maxScore);
  });
});
