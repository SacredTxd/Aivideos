import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/power/power-static-dome';
import { DOME, DomeModel, between, gapAt, hairLift, signAfter, sparkGap } from '../../../src/stations/sims/power/power-static-dome.model';

/** run the model for some seconds and collect what happened */
const run = (m: DomeModel, seconds: number): string[] => {
  const events: string[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) events.push(...m.step(1 / 60));
  return events;
};

describe('dome generator', () => {
  it('gaining electrons makes a negative charge and losing them a positive charge', () => {
    expect(signAfter(5)).toBe(-1);
    expect(signAfter(-5)).toBe(1);
    expect(signAfter(0)).toBe(0);
  });
  it('like charges repel, unlike charges attract, and a charged object attracts an uncharged one', () => {
    expect(between(-1, -1)).toBe('repel');
    expect(between(1, 1)).toBe('repel');
    expect(between(-1, 1)).toBe('attract');
    expect(between(1, -1)).toBe('attract');
    expect(between(-1, 0)).toBe('attract');
    expect(between(0, 1)).toBe('attract');
    expect(between(0, 0)).toBe('none');
  });
  it('each turn of the crank adds 10 % of full charge, whichever way it is turned, and the dome is negative', () => {
    const m = new DomeModel();
    expect(m.domeSign).toBe(0);
    m.crank(1);
    expect(m.charge).toBeCloseTo(10, 10);
    m.crank(-2);
    expect(m.charge).toBeCloseTo(30, 10);
    expect(m.domeSign).toBe(-1);
    m.crank(20);
    expect(m.charge).toBe(DOME.full);
  });
  it('the hair starts to lift at 10 %, is half way at 35 % and stands straight out from 60 %', () => {
    expect(hairLift(0)).toBe(0);
    expect(hairLift(10)).toBe(0);
    expect(hairLift(35)).toBeCloseTo(0.5, 10);
    expect(hairLift(60)).toBe(1);
    expect(hairLift(100)).toBe(1);
    const m = new DomeModel();
    m.crank(5.9);
    expect(m.hairStood).toBe(false);
    m.crank(0.1);
    expect(m.hairStood).toBe(true);
  });
  it('the uncharged foil ball swings in, touches, takes the dome\'s kind of charge and is then pushed away', () => {
    const m = new DomeModel();
    m.crank(6);
    m.predict('away');
    m.setBall(1);
    // on its way in it is pulled towards the dome
    run(m, 0.4);
    expect(m.swing).toBeLessThan(0);
    expect(m.ball).toBe(0);
    const events = run(m, 0.6);
    expect(events).toContain('touch');
    expect(m.ball).toBe(-1);
    expect(m.ball).toBe(m.domeSign);
    // a little of the dome's charge went onto the ball
    expect(m.charge).toBeCloseTo(60 - DOME.ballShare, 10);
    run(m, 2);
    expect(m.swing).toBeGreaterThan(0.5);
    expect(m.ballTested).toBe(true);
    expect(m.predictionRight).toBe(true);
    // brought up a second time it does not touch again: it is pushed away at once
    const again = run(m, 2);
    expect(again).not.toContain('touch');
  });
  it('a prediction that the ball clings is marked wrong, and the prediction cannot be changed after the test', () => {
    const m = new DomeModel();
    m.crank(8);
    m.predict('stays');
    m.setBall(1);
    run(m, 2);
    expect(m.predictionRight).toBe(false);
    m.predict('away');
    expect(m.prediction).toBe('stays');
  });
  it('the ball does not move while it is parked or while the dome has too little charge', () => {
    const m = new DomeModel();
    m.crank(8);
    m.setBall(0.5);
    run(m, 2);
    expect(m.swing).toBe(0);
    const weak = new DomeModel();
    weak.crank(2);
    weak.setBall(1);
    run(weak, 2);
    expect(weak.swing).toBe(0);
    expect(weak.ball).toBe(0);
  });
  it('a spark jumps 20 cm from a full dome and half as far from a half-charged one', () => {
    expect(sparkGap(100)).toBe(20);
    expect(sparkGap(50)).toBe(10);
    expect(sparkGap(0)).toBe(0);
    expect(gapAt(0)).toBe(DOME.parkedGap);
    expect(gapAt(0.5)).toBe(20);
    expect(gapAt(1)).toBe(0);
  });
  it('the spark takes all the charge to earth and the hair falls', () => {
    const m = new DomeModel();
    m.crank(8);
    expect(m.lift).toBe(1);
    // 80 % jumps 16 cm: at a gap of 18 cm nothing happens
    m.setWand(1 - 18 / DOME.parkedGap);
    expect(run(m, 0.5)).toEqual([]);
    expect(m.charge).toBe(80);
    m.setWand(1 - 16 / DOME.parkedGap);
    expect(run(m, 0.1)).toContain('spark');
    expect(m.charge).toBe(0);
    expect(m.domeSign).toBe(0);
    expect(m.lift).toBe(0);
    expect(m.discharged).toBe(true);
  });
  it('is solved by charging until the hair stands, predicting and testing the ball, and making a spark', () => {
    const m = new DomeModel();
    m.crank(7);
    expect(m.solved).toBe(false);
    m.predict('stays');
    m.setBall(1);
    run(m, 3);
    expect(m.ballTested).toBe(true);
    expect(m.solved).toBe(false);
    m.setBall(0);
    m.setWand(1);
    run(m, 0.2);
    expect(m.solved).toBe(true);
  });
  it('a ball that touched before any prediction was made does not count as a test', () => {
    const m = new DomeModel();
    m.crank(7);
    m.setBall(1);
    run(m, 3);
    expect(m.ball).toBe(-1);
    expect(m.ballTested).toBe(false);
  });
  it('the checks agree with the model', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'mcq' && first.options[first.answer]).toBe('The dome is negative and each hair is negative');
    expect(signAfter(1)).toBe(-1);
    expect(second.kind === 'mcq' && second.options[second.answer]).toMatch(/pushed away: it has gained electrons/);
    expect(between(-1, -1)).toBe('repel');
  });
});
