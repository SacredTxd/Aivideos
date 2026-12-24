import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { minigames, quests, visits } from '../../src/game/halls/body';
import {
  BloodRun, countOf, FADE, FULL, HALF, ORGANS, PACE, pointsFor, REAL, RIGHT, ROUNDS, routeOf, STOPS, stopsOf, tripSeconds, VESSELS, whyNot,
  type Cargo, type Organ, type Place, type StopId, type VesselId,
} from '../../src/minigames/games/blood-run.model';
import { dotAt, wayOf, WAYS } from '../../src/world/body/coaster/minimap';
import { atoms } from '../../src/world/body/coaster/cargo';
import { makeFrame, Track } from '../../src/world/body/coaster/track';

const RULE = minigames.find((g) => g.id === 'blood-run')!;
const PLACES: Place[] = ['cell', 'plasma', 'tissue'];
const IDS = Object.keys(STOPS) as StopId[];

/** Take one exchange: every particle to its place, `pace` seconds each. `wrong` tries a wrong place first. */
function work(run: BloodRun, id: StopId, pace: number, wrong = false): void {
  const x = run.arrive(id);
  for (const load of x.loads) {
    x.t += pace;
    if (wrong) expect(run.drop(load, PLACES.find((p) => p !== load.lot.from && p !== load.lot.to)!)!.right).toBe(false);
    expect(run.drop(load, load.lot.to)!.right, `${id} ${load.lot.kind}`).toBe(true);
  }
  expect(x.left).toBe(0);
  expect(x.gauge).toBe(1);
  run.leave();
}
function ride(organs: Organ[], pace: number, wrong = false): BloodRun {
  const run = new BloodRun();
  for (const o of organs) {
    expect(run.oxygen).toBe(FULL);
    expect(run.choose(o)).toBe(true);
    for (const id of stopsOf(o)) work(run, id, pace, wrong);
    run.home();
  }
  return run;
}

describe('the ways round the body', () => {
  it('go through the heart twice in one round: a double circulation', () => {
    for (const o of ORGANS) {
      const r = routeOf(o);
      expect(r.slice(0, 2)).toEqual(['left-ventricle', 'aorta']);
      expect(r.slice(-7)).toEqual(['vena-cava', 'right-atrium', 'right-ventricle', 'pulmonary-artery', 'lung-capillary', 'pulmonary-vein', 'left-atrium']);
      expect(r.filter((v) => VESSELS[v].kind === 'chamber')).toHaveLength(4);
    }
    expect(routeOf('intestine').slice(2, 7)).toEqual(['mesenteric-artery', 'villus-capillary', 'portal-vein', 'liver-capillary', 'hepatic-vein']);
    expect(routeOf('kidney').slice(2, 5)).toEqual(['renal-artery', 'kidney-capillary', 'renal-vein']);
    expect(routeOf('leg').slice(2, 5)).toEqual(['femoral-artery', 'muscle-capillary', 'femoral-vein']);
  });
  it('carry oxygenated blood in every artery but the pulmonary artery, and in no vein but the pulmonary vein', () => {
    for (const [id, v] of Object.entries(VESSELS)) {
      if (v.kind === 'artery') expect(v.blood, id).toBe(id === 'pulmonary-artery' ? 'deoxygenated' : 'oxygenated');
      if (v.kind === 'vein') expect(v.blood, id).toBe(id === 'pulmonary-vein' ? 'oxygenated' : 'deoxygenated');
    }
    for (const id of ['left-atrium', 'left-ventricle'] as VesselId[]) expect(VESSELS[id].blood).toBe('oxygenated');
    for (const id of ['right-atrium', 'right-ventricle'] as VesselId[]) expect(VESSELS[id].blood).toBe('deoxygenated');
  });
  it('lead from an artery to a capillary to a vein', () => {
    for (const o of ORGANS) {
      const kinds = routeOf(o).map((v) => VESSELS[v].kind);
      kinds.forEach((k, i) => {
        // the hepatic portal vein is the one vein that ends in capillaries
        if (k !== 'capillary') return;
        expect(kinds[i - 1]).toBe(routeOf(o)[i] === 'liver-capillary' ? 'vein' : 'artery');
        expect(kinds[i + 1]).toBe('vein');
      });
    }
  });
  it('are named on the map without a gap', () => {
    for (const o of ORGANS) {
      const r = routeOf(o);
      r.forEach((id, i) => {
        const end = dotAt(id, o, 1);
        const start = dotAt(r[(i + 1) % r.length], o, 0);
        expect(Math.hypot(end[0] - start[0], end[1] - start[1]), `${id} to ${r[(i + 1) % r.length]}`).toBeLessThan(0.01);
      });
    }
    expect(Object.keys(WAYS).sort()).toEqual(Object.keys(VESSELS).sort());
    // seen from the front: the liver is on the left of the picture, the left ventricle on the right of the right one
    expect(wayOf('liver-capillary', 'intestine')[0][0]).toBeLessThan(50);
    expect(WAYS['left-ventricle'][0][0]).toBeGreaterThan(WAYS['right-ventricle'][0][0]);
  });
});

describe('the exchanges', () => {
  it('put only oxygen into the red blood cell, and everything else into the plasma', () => {
    for (const id of IDS)
      for (const lot of STOPS[id].lots) {
        expect(lot.from).not.toBe(lot.to);
        if (lot.kind !== 'oxygen') expect([lot.from, lot.to], `${id} ${lot.kind}`).not.toContain('cell');
        else expect([lot.from, lot.to]).not.toContain('plasma');
        // from the blood to the tissue or back, never from the blood to the blood
        expect([lot.from, lot.to]).toContain('tissue');
      }
  });
  it('take each thing the right way at each organ', () => {
    const way = (id: StopId, k: Cargo) => STOPS[id].lots.filter((l) => l.kind === k).map((l) => `${l.from}>${l.to}`);
    for (const id of ['muscle', 'kidney', 'villus', 'liver'] as StopId[]) expect(way(id, 'oxygen')).toEqual(['cell>tissue']);
    expect(way('lung', 'oxygen')).toEqual(['tissue>cell']);
    expect(way('lung', 'dioxide')).toEqual(['plasma>tissue']);
    for (const id of ['muscle', 'kidney', 'villus'] as StopId[]) expect(way(id, 'dioxide')).toEqual(['tissue>plasma']);
    expect(way('kidney', 'urea')).toEqual(['plasma>tissue']);
    expect(way('liver', 'urea')).toEqual(['tissue>plasma']);
    expect(way('villus', 'glucose')).toEqual(['tissue>plasma']);
    expect(way('villus', 'amino')).toEqual(['tissue>plasma']);
    expect(way('liver', 'glucose')).toEqual(['plasma>tissue']);
    expect(way('muscle', 'glucose')).toEqual(['plasma>tissue']);
    // glucose is given back by the kidney
    expect(way('kidney', 'glucose')).toEqual(['tissue>plasma']);
  });
  it('unload all the oxygen in the body and load it again at the lungs', () => {
    for (const o of ORGANS) {
      const out = stopsOf(o).slice(0, -1).flatMap((id) => STOPS[id].lots).filter((l) => l.kind === 'oxygen').reduce((n, l) => n + l.count, 0);
      expect(out, o).toBe(FULL);
      const run = new BloodRun();
      run.choose(o);
      for (const id of stopsOf(o).slice(0, -1)) work(run, id, 1);
      expect(run.oxygen).toBe(0);
      work(run, 'lung', 1);
      expect(run.oxygen).toBe(FULL);
    }
  });
  it('say why a wrong place is wrong, in plain words', () => {
    for (const id of IDS)
      for (const lot of STOPS[id].lots)
        for (const to of PLACES) {
          const why = whyNot(id, lot, to);
          if (to === lot.to) expect(why).toBeNull();
          else if (to !== lot.from) {
            expect(why!.length).toBeGreaterThan(20);
            expect(why).not.toMatch(/[;—!]/);
          }
        }
  });
  it('cost nothing when a particle is put back', () => {
    const run = new BloodRun();
    const x = run.arrive('kidney');
    expect(run.drop(x.loads[0], x.loads[0].lot.from)).toBeNull();
    expect(x.loads[0].clean).toBe(true);
  });
});

describe('the points', () => {
  it('are worth the same for the body and for the lungs, whichever organ is chosen', () => {
    for (const o of ORGANS) {
      const [lung, ...rest] = [...stopsOf(o)].reverse();
      expect(lung).toBe('lung');
      expect(STOPS[lung].worth).toBe(HALF);
      expect(rest.reduce((n, id) => n + STOPS[id].worth, 0), o).toBe(HALF);
    }
    expect(2 * HALF * ROUNDS).toBe(RULE.maxScore);
  });
  it('are 1000 for a quick ride without a mistake, whichever organs are chosen', () => {
    for (const a of ORGANS) for (const b of ORGANS) if (a !== b) expect(ride([a, b], PACE).score).toBe(1000);
  });
  it('are 700 for a slow ride without a mistake: silver needs some speed', () => {
    expect(ride(['kidney', 'leg'], 60).score).toBe(1000 * RIGHT);
    expect(1000 * RIGHT).toBeGreaterThan(RULE.medals.bronze);
    expect(1000 * RIGHT).toBeLessThan(RULE.medals.silver);
  });
  it('are half for the right place after a wrong one', () => {
    expect(ride(['kidney', 'intestine'], PACE, true).score).toBeCloseTo(1000 * (RIGHT / 2 + 1 - RIGHT), 6);
    expect(pointsFor('kidney', 1, 0, false)).toBeCloseTo((HALF / countOf('kidney')) * 0.65, 6);
  });
  it('fall evenly with the time', () => {
    const full = HALF / 5;
    expect(pointsFor('lung', 2, 2 * PACE, true)).toBeCloseTo(full, 6);
    expect(pointsFor('lung', 2, 2 * PACE + FADE / 2, true)).toBeCloseTo(full * 0.85, 6);
    expect(pointsFor('lung', 2, 2 * PACE + FADE, true)).toBeCloseTo(full * RIGHT, 6);
  });
  it('let no organ be visited twice in one ride', () => {
    const run = ride(['kidney'], 1);
    expect(run.round).toBe(2);
    expect(run.choose('kidney')).toBe(false);
    expect(run.choose('leg')).toBe(true);
    expect(run.home()).toBe(false);
  });
});

describe('what the text says', () => {
  const text = [...Object.values(VESSELS).flatMap((v) => [v.name, v.line]), ...Object.values(STOPS).flatMap((s) => [s.task, s.done, s.gauge.label, s.tissue]), ...minigames.flatMap((m) => [m.title, m.blurb, ...m.rules, m.how.keys, m.how.touch, m.noScore])];
  it('is plain: no semicolons, dashes or exclamation marks', () => {
    for (const t of text) expect(t).not.toMatch(/[;—–!]/);
  });
  it('fits its place on the screen', () => {
    for (const v of Object.values(VESSELS)) expect(v.line.length, v.name).toBeLessThanOrEqual(125);
    for (const s of Object.values(STOPS)) expect(s.task.length, s.tissue).toBeLessThanOrEqual(110);
  });
  it('gives the real size and time', () => {
    expect(REAL.cell * 1000).toBeCloseTo(0.008, 9);
    expect(tripSeconds()).toBe(60);
    expect(RULE.rules.join(' ')).toContain('0.008 mm');
    expect(RULE.rules.join(' ')).toContain('about one minute');
    expect(RULE.rounds).toBe(ROUNDS);
  });
  it('belongs to a quest that the games answer', () => {
    for (const id of ['mini-blood-run', 'mini-keep-the-beat']) {
      expect(visits).toContain(id);
      expect(quests.some((q) => q.steps.some((s) => s.kind === 'visit' && s.targets.includes(id)))).toBe(true);
    }
  });
});

describe('the models of the molecules', () => {
  it('have the right atoms (hydrogen only where it helps to tell them apart)', () => {
    expect(atoms('oxygen')).toEqual({ C: 0, O: 2, N: 0 });
    expect(atoms('dioxide')).toEqual({ C: 1, O: 2, N: 0 });
    expect(atoms('urea')).toEqual({ C: 1, O: 1, N: 2 });
    expect(atoms('glucose')).toEqual({ C: 6, O: 6, N: 0 });
    // glycine, the smallest amino acid
    expect(atoms('amino')).toEqual({ C: 2, O: 2, N: 1 });
  });
});

describe('the track', () => {
  const tracks = ORGANS.map((o) => new Track(o));
  it('passes every vessel of its way in order', () => {
    for (const t of tracks) {
      const seen = t.stretches.map((x) => x.id);
      // it starts and ends in the left ventricle
      expect([...new Set(seen)].sort(), t.organ).toEqual([...new Set(routeOf(t.organ))].sort());
      for (const id of stopsOf(t.organ)) expect(t.stretch(t.mark(id)).id).toBe(STOPS[id].vessel);
      expect(t.stretch(t.mark('pump-right')).id).toBe('right-ventricle');
      expect(t.stretch(t.mark('fork') - 10.5).id).toBe('aorta');
    }
  });
  it('is gentle: no sharp bends and no steep drops', () => {
    const [f, g] = [makeFrame(), makeFrame()];
    for (const t of tracks)
      for (let s = 0; s < t.length; s += 1) {
        t.frame(s, f);
        t.frame(s + 1, g);
        expect(THREE.MathUtils.radToDeg(f.f.angleTo(g.f)), `${t.organ} at ${s}`).toBeLessThan(8);
        expect(Math.abs(THREE.MathUtils.radToDeg(Math.asin(f.f.y))), `${t.organ} at ${s}`).toBeLessThan(35);
      }
  });
  it('is the same up to the place where the student chooses', () => {
    const [f, g] = [makeFrame(), makeFrame()];
    for (let s = 0; s < 49; s += 3) {
      tracks[0].frame(s, f);
      for (const t of tracks.slice(1)) expect(t.frame(s, g).p.distanceTo(f.p)).toBeLessThan(0.05);
    }
  });
});
