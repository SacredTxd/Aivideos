import { describe, expect, it } from 'vitest';
import { DIALYSIS, station } from '../../../src/stations/data/body/body-dialysis';
import { BLOOD, BOTTLES, DialysisModel, FLUIDS, KINDS, bloodBack, exchanged, net, passes, percentRemoved, returned, verdict } from '../../../src/stations/sims/body/body-dialysis.model';
import { StationSchema } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/body/layout';

const TURN = Math.PI * 2;
/** one whole pass of the blood through the tubing, in small pushes of the pump wheel as a hand gives */
const pass = (m: DialysisModel): boolean => {
  let done = false;
  for (let i = 0; i < 80 && !done; i++) done = m.turn((TURN * DIALYSIS.passTurns) / 40);
  return done;
};

describe('the dialysis machine', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.hall).toBe('body');
    expect(station.number).toBe(5);
    expect(station.syllabus[0]).toMatchObject({ subject: 'Biology', topic: 7 });
    const a = ANCHORS['body-dialysis'];
    expect(station.position[0]).toBeCloseTo(a.x + Math.sin(a.yaw) * 2.6, 5);
    expect(station.position[2]).toBeCloseTo(a.z + Math.cos(a.yaw) * 2.6, 5);
  });

  it('has three fluids: water, the right one, and one with as much urea as the blood', () => {
    expect(BLOOD).toEqual({ urea: 30, glucose: 5, salts: 12 });
    expect(FLUIDS.A).toEqual({ urea: 0, glucose: 0, salts: 0 });
    expect(FLUIDS.B).toEqual({ urea: 0, glucose: 5, salts: 10 });
    expect(FLUIDS.C).toEqual({ urea: 30, glucose: 5, salts: 10 });
    expect(BOTTLES).toEqual(['A', 'B', 'C']);
  });

  it('removes half the urea with the flows the same way and 90 % with them opposite', () => {
    expect(exchanged('same')).toBe(0.5);
    expect(exchanged('opposite')).toBe(0.9);
    // flowing the same way, blood and fluid can at best end equal: 30 and 0 meet at 15
    expect(returned(30, 0, 'same')).toBeCloseTo(15, 9);
    expect(returned(30, 0, 'opposite')).toBeCloseTo(3, 9);
    expect(percentRemoved(30, bloodBack('B', 'same').urea)).toBeCloseTo(50, 9);
    expect(percentRemoved(30, bloodBack('B', 'opposite').urea)).toBeCloseTo(90, 9);
  });

  it('works out what the blood holds when it goes back, for every bottle and direction', () => {
    const near = (got: Record<string, number>, want: Record<string, number>) => {
      for (const k of Object.keys(want)) expect(got[k]).toBeCloseTo(want[k], 9);
    };
    near(bloodBack('A', 'same'), { urea: 15, glucose: 2.5, salts: 6 });
    near(bloodBack('A', 'opposite'), { urea: 3, glucose: 0.5, salts: 1.2 });
    near(bloodBack('B', 'same'), { urea: 15, glucose: 5, salts: 11 });
    near(bloodBack('B', 'opposite'), { urea: 3, glucose: 5, salts: 10.2 });
    near(bloodBack('C', 'same'), { urea: 30, glucose: 5, salts: 11 });
    near(bloodBack('C', 'opposite'), { urea: 30, glucose: 5, salts: 10.2 });
    // water takes half, or nine tenths, of the glucose with it
    expect(percentRemoved(BLOOD.glucose, bloodBack('A', 'same').glucose)).toBeCloseTo(50, 9);
    expect(percentRemoved(BLOOD.glucose, bloodBack('A', 'opposite').glucose)).toBeCloseTo(90, 9);
    // the blood never goes past the fluid's concentration
    for (const b of BOTTLES) for (const f of ['same', 'opposite'] as const) expect(bloodBack(b, f).salts).toBeGreaterThanOrEqual(FLUIDS[b].salts);
  });

  it('judges each fluid', () => {
    expect(verdict('A', 'same')).toBe('harmful');
    expect(verdict('A', 'opposite')).toBe('harmful');
    expect(verdict('B', 'same')).toBe('half');
    expect(verdict('B', 'opposite')).toBe('best');
    expect(verdict('C', 'same')).toBe('no-urea');
    expect(verdict('C', 'opposite')).toBe('no-urea');
  });

  it('lets small molecules through the membrane and keeps blood cells and proteins in the blood', () => {
    expect(KINDS.filter(passes)).toEqual(['urea', 'glucose', 'salts']);
    expect(passes('protein')).toBe(false);
    expect(passes('cell')).toBe(false);
  });

  it('moves each solute from the higher concentration to the lower, and not at all when they are equal', () => {
    // pure water: everything small leaves the blood
    expect(net('urea', 'A')).toBe('out');
    expect(net('glucose', 'A')).toBe('out');
    expect(net('salts', 'A')).toBe('out');
    // the right fluid: urea and the excess mineral salts leave; glucose does not
    expect(net('urea', 'B')).toBe('out');
    expect(net('glucose', 'B')).toBe('none');
    expect(net('salts', 'B')).toBe('out');
    // as much urea as the blood: no net movement of urea
    expect(net('urea', 'C')).toBe('none');
    expect(net('glucose', 'C')).toBe('none');
    for (const b of BOTTLES) {
      expect(net('protein', b)).toBe('blocked');
      expect(net('cell', b)).toBe('blocked');
    }
  });

  it('pumps nothing until both lines are joined and a bottle is in the holder', () => {
    const m = new DialysisModel();
    expect(m.step).toBe(0);
    expect(m.blocked).toBe('lines');
    expect(m.turn(TURN)).toBe(false);
    expect(m.join('red')).toBe(true);
    expect(m.join('red')).toBe(false);
    expect(m.blocked).toBe('lines');
    m.join('blue');
    expect(m.blocked).toBe('bottle');
    expect(m.turn(TURN)).toBe(false);
    expect(m.progress).toBe(0);
    m.hang('B');
    expect(m.blocked).toBeNull();
    expect(m.back).toBeNull();
    // one turn of the wheel is half a pass, whichever way it is turned
    expect(m.turn(-TURN)).toBe(false);
    expect(m.progress).toBeCloseTo(1 / DIALYSIS.passTurns, 9);
    expect(m.turn(TURN)).toBe(true);
    expect(m.blocked).toBe('done');
    expect(m.back?.urea).toBeCloseTo(15, 9);
    expect(m.tried).toEqual({ A: false, B: true, C: false });
    expect(m.flows).toEqual({ same: true, opposite: false });
  });

  it('starts the pass again when the bottle or the direction changes', () => {
    const m = new DialysisModel();
    m.join('red');
    m.join('blue');
    m.hang('A');
    m.turn(TURN);
    expect(m.progress).toBeGreaterThan(0);
    m.hang('A');
    expect(m.progress).toBeGreaterThan(0);
    m.hang('B');
    expect(m.progress).toBe(0);
    m.turn(TURN);
    m.setFlow('opposite');
    expect(m.progress).toBe(0);
    expect(m.tried.A).toBe(false);
  });

  it('is solved by the whole run, as the buttons do it', () => {
    const m = new DialysisModel();
    m.join('red');
    m.join('blue');
    expect(m.step).toBe(1);
    m.hang('A');
    expect(pass(m)).toBe(true);
    m.hang('B');
    pass(m);
    m.setFlow('opposite');
    pass(m);
    expect(m.back?.urea).toBeCloseTo(3, 9);
    expect(m.bothFlows).toBe(true);
    expect(m.step).toBe(1);
    m.hang('C');
    pass(m);
    expect(m.allTried).toBe(true);
    expect(m.step).toBe(3);
    for (const k of KINDS) {
      expect(m.solved).toBe(false);
      m.look(k);
    }
    expect(m.step).toBe(4);
    expect(m.solved).toBe(true);
  });

  it('agrees with its checks and its words', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'number' && first.answer).toBe(percentRemoved(40, 6));
    expect(percentRemoved(40, 6)).toBe(85);
    expect(second.kind === 'mcq' && second.options[second.answer]).toContain('no net movement of glucose');
    expect(DIALYSIS.temperature).toBe(37);
    const words = station.explain.join(' ');
    for (const term of ['urea', 'excretion', 'partially permeable membrane', 'concentration gradient', 'diffuses', 'body temperature']) expect(words).toContain(term);
  });
});
