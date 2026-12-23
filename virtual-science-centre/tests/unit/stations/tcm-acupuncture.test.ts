import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EXAM, TRIAL, station } from '../../../src/stations/data/tcm/tcm-acupuncture';
import { G } from '../../../src/stations/physics';
import { ExamModel, LEAD, MEANING, TRAY_ROWS, TrialModel, differenceOf, inCun, judge, offBy, outcomes, partAt, rate, wrongPart } from '../../../src/stations/sims/tcm/tcm-acupuncture.model';
import { StationSchema } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/tcm/layout';

const text = station.explain.join(' ');
const [hegu, neiguan, zusanli] = EXAM.points;
const [none, sham, real] = TRIAL.groups;

/** pull all three levers and let every bead land */
const dropped = (): TrialModel => {
  const m = new TrialModel();
  TRIAL.groups.forEach((_, k) => m.pull(k));
  for (let i = 0; i < 400; i++) m.step(0.02);
  return m;
};

describe('the acupuncture station', () => {
  it('keeps to the station schema and stands at its anchor', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.hall).toBe('tcm');
    expect(station.number).toBe(2);
    expect(station.enrichment).toBe(true);
    const a = ANCHORS['tcm-acupuncture'];
    expect(station.position[0]).toBeCloseTo(a.x + Math.sin(a.yaw) * 2.6, 5);
    expect(station.position[2]).toBeCloseTo(a.z + Math.cos(a.yaw) * 2.6, 5);
  });

  it('writes plainly: no em dashes, and a warning never to try it', () => {
    const all = JSON.stringify([station, EXAM, MEANING]);
    expect(all).not.toContain('\u2014');
    expect(text).toContain('Never try it on yourself or anyone else.');
    expect(text).toContain('must be registered with the TCM Practitioners Board');
  });
});

describe('the figures of the fair test', () => {
  it('has 200 patients in each group, with the average response rates of the trials', () => {
    expect(TRIAL.patients).toBe(200);
    expect(rate(none.halved)).toBeCloseTo(30, 12);
    expect(rate(sham.halved)).toBeCloseTo(42.5, 12);
    expect(rate(real.halved)).toBeCloseTo(50, 12);
    expect([none.halved, sham.halved, real.halved]).toEqual([200 * 0.3, 200 * 0.425, 200 * 0.5]);
    expect(text).toContain('In groups of 200 typical patients, pain would be at least halved for about 60 without acupuncture (30%), 85 with sham acupuncture (42.5%) and 100 with real acupuncture (50%)');
    expect(TRIAL.trials).toBe(29);
    expect(TRIAL.reviewed).toBe(17922);
    expect(text).toContain('29 trials with 17 922 patients');
    expect(text).toContain('not one single trial. They are worked out from the average results');
  });

  it('finds 15 in 200 for the needles, 25 for the sham and 40 for the two together', () => {
    expect(differenceOf(1, 2)).toEqual({ beads: 15, points: 7.5 });
    expect(differenceOf(0, 1)).toEqual({ beads: 25, points: 12.5 });
    expect(differenceOf(0, 2)).toEqual({ beads: 40, points: 20 });
    expect(real.halved - sham.halved).toBe(15);
    expect(rate(real.halved) - rate(sham.halved)).toBeCloseTo(7.5, 12);
    // the small part and the sham's part make up the whole
    expect(differenceOf(1, 2).beads + differenceOf(0, 1).beads).toBe(differenceOf(0, 2).beads);
    expect(text).toContain('100 − 85 = 15 patients in 200, or 50% − 42.5% = 7.5 percentage points');
  });

  it('gives the history and the needles as the sources do', () => {
    expect(text).toContain('In 1027 the physician Wang Weiyi (王惟一) had two bronze figures cast with 657 marked points');
    expect(text).toContain('some accounts say mercury');
    // the thickest acupuncture needle is thinner than the thinnest injection needle quoted
    const [thin, thick] = text.match(/about ([\d.]+) to ([\d.]+) mm across/)!.slice(1).map(Number);
    const [fine, wide] = text.match(/commonly about ([\d.]+) to ([\d.]+) mm\), sterile/)!.slice(1).map(Number);
    expect([thin, thick, fine, wide]).toEqual([0.12, 0.35, 0.45, 1.1]);
    expect(thick).toBeLessThan(fine);
  });

  it('works the check questions', () => {
    const [mcq, number] = station.checks;
    if (mcq.kind !== 'mcq' || number.kind !== 'number') throw new Error('one choice and one number');
    expect(mcq.options[mcq.answer]).toBe('Real acupuncture compared with sham acupuncture');
    const rateReal = (54 / 120) * 100;
    expect(rateReal).toBeCloseTo(45, 12);
    expect(number.answer).toBeCloseTo(rateReal - 40, 12);
    expect(number.prompt).toContain('120 patients');
    expect(number.prompt).toContain('for 54 of them');
    expect(number.prompt).toContain('it was 40%');
    expect(number.feedback).toContain('54 ÷ 120 × 100% = 45%');
    expect(number.feedback).toContain('45% − 40% = 5 percentage points');
    // 5% of 200 patients
    expect((number.answer / 100) * 200).toBeCloseTo(10, 12);
    expect(number.feedback).toContain('In 200 patients that would be 10 more');
  });

  it('draws the diagram to scale: one unit for one patient', () => {
    const svg = readFileSync(new URL('../../../src/stations/diagrams/tcm-acupuncture.svg', import.meta.url), 'utf8');
    const heights = [...svg.matchAll(/width="48" height="(\d+)"/g)].map((m) => Number(m[1]));
    expect(heights).toEqual([60, 60, 60, 25, 25, 15]);
    expect(60 + 25).toBe(sham.halved);
    expect(60 + 25 + 15).toBe(real.halved);
    for (const t of ['60 (30%)', '85 (42.5%)', '100 (50%)', '100 − 85 = 15']) expect(svg).toContain(t);
  });
});

describe('the examination', () => {
  it('asks for three points, measured in cun from their landmarks', () => {
    expect(EXAM.points.map((p) => p.id)).toEqual(['hegu', 'neiguan', 'zusanli']);
    expect(EXAM.points.map((p) => p.zh)).toEqual(['合谷', '内关', '足三里']);
    // Neiguan 2 cun above the wrist crease, on the middle line; Zusanli 3 cun below the knee-eye
    expect([neiguan.along, neiguan.across]).toEqual([2, 0]);
    expect(neiguan.where).toContain('2 cun above the wrist crease');
    expect(zusanli.along).toBe(3);
    expect(zusanli.where).toContain('3 cun below the knee-eye');
    expect(hegu.zeroAt).toBeNull();
    // the strip reaches past both, and a finger is narrower than a thumb
    expect(EXAM.strip).toBeGreaterThan(zusanli.along);
    expect(zusanli.across).toBeLessThan(1);
    // one cun is a thumb's width of the figure: 2.2 cm
    expect(EXAM.cun).toBe(0.022);
  });

  it('is kind about aim, but not so kind that the landmark itself will do', () => {
    for (const p of EXAM.points) {
      expect(judge(p, p)).toEqual({ right: true });
      expect(judge(p, { along: p.along + p.slackAlong * 0.95, across: p.across - p.slackAcross * 0.95 }).right).toBe(true);
      expect(judge(p, { along: 0, across: 0 }).right).toBe(false);
      expect(judge(p, { along: p.along + p.slackAlong + 0.05, across: p.across }).right).toBe(false);
    }
  });

  it('says how far to move and which way', () => {
    expect([0.1, 0.5, 0.8, 1.1, 1.5, 2.1].map(inCun)).toEqual(['½ cun', '½ cun', '1 cun', '1 cun', '1½ cun', '2 cun']);
    expect(judge(neiguan, { along: 1, across: 0 })).toEqual({ right: false, far: false, advice: 'about 1 cun up the arm, towards the elbow' });
    expect(judge(neiguan, { along: 3.5, across: 0 })).toMatchObject({ advice: 'about 1½ cun down the arm, towards the wrist' });
    expect(judge(neiguan, { along: 2, across: -0.6 })).toMatchObject({ advice: 'about ½ cun towards the thumb side' });
    expect(judge(zusanli, { along: 3, across: 0 })).toMatchObject({ advice: 'about 1 cun outwards, away from the shin bone' });
    expect(judge(zusanli, { along: 1, across: 0 })).toMatchObject({ advice: 'about 2 cun down the leg, towards the foot, and 1 cun outwards, away from the shin bone' });
    expect(judge(hegu, { along: 0, across: 0 })).toMatchObject({ advice: 'about ½ cun towards the thumb' });
    expect(judge(zusanli, { along: -9, across: 0 })).toMatchObject({ right: false, far: true });
  });

  it('says how far off a needle is, in a straight line', () => {
    expect(offBy(neiguan, { along: 2, across: 0 })).toBe(0);
    expect(offBy(neiguan, { along: 5, across: 4 })).toBeCloseTo(5, 12);
    expect(offBy(zusanli, { along: 1, across: 0.8 })).toBeCloseTo(2, 12);
    // near enough across the leg: only the distance along it is left to tell
    expect(offBy(zusanli, { along: 1, across: 0.5 })).toBeCloseTo(2, 12);
  });

  it('gives each point its standard number and the part of the body it is on', () => {
    expect(EXAM.points.map((p) => p.code)).toEqual(['LI4', 'PC6', 'ST36']);
    expect(EXAM.points.map((p) => p.part)).toEqual(['hand', 'forearm', 'leg']);
  });

  it('knows the parts of the figure as it faces the visitor', () => {
    // wrists 0.33 m out and 0.82 m up, fingertips about 0.17 m lower; elbows 0.27 m out and 1.08 m up; knees 0.46 m up
    expect(partAt(-0.35, 0.75)).toBe('hand');
    expect(partAt(0.35, 0.75)).toBe('palm');
    expect(partAt(0.3, 0.95)).toBe('forearm');
    expect(partAt(-0.3, 0.95)).toBe('back of the forearm');
    // both legs have the point
    expect(partAt(-0.09, 0.36)).toBe('leg');
    expect(partAt(0.09, 0.36)).toBe('leg');
    for (const [x, y] of [[0, 1.5], [0, 1.1], [0.1, 0.7], [0, 0.02], [0.4, 0.3]]) expect(partAt(x, y)).toBe('other');
    // the three points themselves lie on their parts: the hand bone, 2 cun above the wrist, 3 cun below the knee
    expect(partAt(-0.33, 0.819 - 0.053)).toBe(hegu.part);
    expect(partAt(0.33 - 0.01, 0.819 + 2 * EXAM.cun)).toBe(neiguan.part);
    expect(partAt(-0.1, 0.425 - 3 * EXAM.cun)).toBe(zusanli.part);
  });

  it('says what the wrong part is, and why the other hand or arm will not do', () => {
    expect(wrongPart(hegu, 'palm')).toContain('is on the back of the hand');
    expect(hegu.where).toContain('On the back of the hand');
    expect(wrongPart(neiguan, 'back of the forearm')).toContain('is on the inside of the forearm');
    expect(neiguan.where).toContain('On the inside of the forearm');
    expect(wrongPart(zusanli, 'forearm')).toBe('That is the forearm. Read again where Zusanli is.');
    expect(wrongPart(hegu, 'other')).toBe('That is another part of the body. Read again where Hegu is.');
  });

  it('marks three spots for those who cannot point: one right, two slips', () => {
    for (const p of EXAM.points) {
      expect(p.spots).toHaveLength(3);
      expect(p.spots.filter((s) => judge(p, s).right)).toHaveLength(1);
      // the slips are near misses, so there is something to work out
      for (const s of p.spots) expect(judge(p, s)).not.toMatchObject({ far: true });
      // no two spots so close that a finger or an eye would mix them up
      p.spots.forEach((s, i) => p.spots.slice(i + 1).forEach((o) => expect(Math.hypot(s.along - o.along, s.across - o.across)).toBeGreaterThan(0.65)));
    }
    // the right one is not always the same letter
    expect(EXAM.points.map((p) => 'ABC'[p.spots.findIndex((s) => judge(p, s).right)])).toEqual(['B', 'C', 'A']);
  });

  it('looks for the part of the body first, afresh for each point', () => {
    const m = new ExamModel();
    expect(m.chosen).toBe(false);
    expect(m.choose('leg')).toBe(false);
    expect(m.choose('palm')).toBe(false);
    expect(m.choose('hand')).toBe(true);
    expect(m.choose('hand')).toBe(false);
    m.marked = true;
    m.push(hegu);
    expect([m.chosen, m.marked]).toEqual([false, false]);
    expect(m.choose('forearm')).toBe(true);
  });

  it('goes through the points in order, and asks for the strip only where there is something to measure', () => {
    const m = new ExamModel();
    expect(m.point.id).toBe('hegu');
    expect(m.toMeasure).toBe(false);
    expect(m.lay()).toBe(false);
    expect(m.push({ along: 0, across: 0 })?.right).toBe(false);
    expect(m.misses).toBe(1);
    expect(m.push(hegu)?.right).toBe(true);
    expect(m.misses).toBe(0);
    expect(m.point.id).toBe('neiguan');
    expect(m.toMeasure).toBe(true);
    expect(m.lay()).toBe(true);
    expect(m.toMeasure).toBe(false);
    m.push(neiguan);
    expect(m.toMeasure).toBe(true);
    // the strip helps but is not compulsory
    m.push(zusanli);
    expect(m.done).toBe(true);
    expect(m.push(zusanli)).toBeNull();
  });
});

describe('the beads and the bracket', () => {
  it('mixes the outcomes but always has exactly the right number', () => {
    for (const seed of [1, 2, 3]) expect(outcomes(85, 200, seed).filter(Boolean)).toHaveLength(85);
    expect(outcomes(85, 200, 1)).not.toEqual(outcomes(85, 200, 2));
  });

  it('stacks five to a row: 12, 17 and 20 rows of YES, and the fullest tray holds 28 rows', () => {
    expect(TRIAL.groups.map((g) => g.halved / TRIAL.perRow)).toEqual([12, 17, 20]);
    expect((TRIAL.patients - none.halved) / TRIAL.perRow).toBe(28);
    expect(TRAY_ROWS).toBe(29);
    const m = new TrialModel();
    m.beads.forEach((list, k) => {
      const places = new Set(list.map((b) => `${b.helped}/${b.row}/${b.channel}`));
      expect(places.size).toBe(200);
      expect(list.every((b) => b.row < TRAY_ROWS && b.channel >= 0 && b.channel < TRIAL.perRow)).toBe(true);
      expect(list.filter((b) => b.helped)).toHaveLength(TRIAL.groups[k].halved);
    });
    // the beads turned gold for real minus sham are the rows above the 17th: 15 of them
    expect(m.beads[2].filter((b) => b.helped && b.row * TRIAL.perRow >= sham.halved)).toHaveLength(15);
  });

  it('lets each bead fall freely: h = ½gt²', () => {
    const b = new TrialModel().beads[0][0];
    const fall = (TRAY_ROWS - 0.5) * TRIAL.bead;
    expect(fall).toBeCloseTo(0.741, 3);
    expect(b.enters - b.leaves).toBeCloseTo(LEAD, 12);
    expect(0.5 * G * (b.lands - b.enters) ** 2).toBeCloseTo(fall, 9);
  });

  it('counts the beads as they land, each group once', () => {
    const m = new TrialModel();
    expect(m.count(1)).toEqual({ helped: 0, not: 0 });
    expect(m.pull(1)).toBe(true);
    expect(m.pull(1)).toBe(false);
    m.step(1);
    expect(m.falling(1)).toBe(true);
    expect(m.count(1).helped + m.count(1).not).toBeLessThan(200);
    for (let i = 0; i < 300; i++) m.step(0.02);
    expect(m.finished(1)).toBe(true);
    expect(m.count(1)).toEqual({ helped: 85, not: 115 });
    expect(m.allDown).toBe(false);
    m.setJaw('left', 1);
    expect(m.pair).toBeNull();
    const all = dropped();
    expect(TRIAL.groups.map((_, k) => all.count(k).helped)).toEqual([60, 85, 100]);
    // the last bead of a group is down in under five seconds
    for (const t of all.ends) expect(t).toBeLessThan(5);
  });

  it('is solved only by the bracket on sham and real', () => {
    const m = dropped();
    m.setJaw('left', 0);
    expect(m.pair).toBeNull();
    m.setJaw('right', 2);
    expect(m.pair).toBe('none-real');
    expect(m.difference).toEqual({ beads: 40, points: 20 });
    expect(m.solved).toBe(false);
    m.setJaw('right', 1);
    expect(m.pair).toBe('none-sham');
    expect(m.solved).toBe(false);
    m.setJaw('left', 1);
    // the two jaws cannot share a column: the other is pushed along
    expect(m.pair).toBe('sham-real');
    expect(m.difference).toEqual({ beads: 15, points: 7.5 });
    expect(m.solved).toBe(true);
    m.setJaw('right', 1);
    expect(m.pair).toBe('none-sham');
    expect([...m.tried].sort()).toEqual(['none-real', 'none-sham', 'sham-real']);
  });
});
