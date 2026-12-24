import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { minigames, quests, visits } from '../../src/game/halls/body';
import { rng } from '../../src/core/math';
import {
  ALL_STEPS, BASES, BONUS, Defender, DIGESTS, DROP, FOODS, HURRY, KIND_NAMES, LANES, lengthOf, LINES, MAX_SCORE, MEAL, nothing, outOfUse, POINTS, RICH, ROWS, RUN, secondsOf, SPRAY, STAGES, tankName,
  TANKS, WAVES, wentOn, type Happening, type Kind, type Piece, type StageId, type Tank,
} from '../../src/minigames/games/digestive-defender.model';
import { shutAt, makeDrive } from '../../src/world/body/gut/walls';
import { WAYS } from '../../src/world/body/gut/map';
import { DRIFT, END, GutTrack, makeFrame, organAt, ORGANS, PLAY, shapeAt, START } from '../../src/world/body/gut/track';
import { GUT_CAR, GUT_POST, GUT_STAND, east, north } from '../../src/world/body/layout';

const RULE = minigames.find((g) => g.id === 'digestive-defender')!;
const KINDS: Kind[] = ['starch', 'protein', 'fat', 'fibre', 'maltose', 'polypeptide', 'droplets'];
const DT = 1 / 60;
const stageOf = (id: StageId) => STAGES.find((s) => s.id === id)!;

/** Go on to a stage without spraying in the ones before it. */
function at(id: StageId, seed = 5): Defender {
  const g = new Defender(seed);
  g.next();
  while (g.now.id !== id) {
    pass(g);
    g.next();
  }
  return g;
}
/** Let a stage run to its end. */
function pass(g: Defender): Happening[] {
  const all: Happening[] = [];
  for (let i = 0; g.running; i++) {
    all.push(...g.update(DT));
    expect(i, 'a stage comes to its end').toBeLessThan(70 / DT);
  }
  return all;
}
/** Put one piece alone in a lane, close to the car, with a second one behind it if that is given. */
function only(g: Defender, kind: Kind, behind?: Kind): [Piece, Piece] {
  for (const p of g.pieces) p.d = 60;
  const [one, two] = g.pieces;
  Object.assign(one, { kind, lane: 1, d: 8, hits: 0, at: 'ahead' });
  Object.assign(two, { kind: behind ?? 'fibre', lane: 1, d: behind ? 12.2 : 60, hits: 0, at: 'ahead' });
  g.aim(1);
  return [one, two];
}
/** One spray, until it has landed and the sprayer is ready again. */
function spray(g: Defender, tank: Tank): Happening[] {
  expect(g.load(tank)).toBe(true);
  g.spray();
  const all: Happening[] = [];
  // the time of the test: the food stands still
  const speed = g.now.speed;
  g.now.speed = 0;
  for (let t = 0; t < 1.5; t += DT) all.push(...g.update(DT));
  g.now.speed = speed;
  return all;
}

interface Skill {
  /** seconds between two sprays, and extra ones to change the tank */
  think: number;
  load: number;
  /** how often it goes to a wrong lane or tank, and how often it thinks of bile */
  slip: number;
  bile: number;
  /** how far ahead it looks, in metres */
  far: number;
}
/** A student who sprays the nearest food that a filled tank can digest. */
function play(seed: number, k: Skill): Defender {
  const g = new Defender(seed);
  const R = rng(seed * 7 + 3);
  for (let s = 0; s < STAGES.length; s++) {
    g.next();
    let wait = k.think;
    while (g.running) {
      wait -= DT;
      if (wait <= 0 && g.ready && !g.shots.length) {
        let best: { lane: number; tank: Tank; cost: number } | null = null;
        for (let lane = 0; lane < LANES; lane++) {
          const p = g.first(lane);
          if (!p || p.d > k.far || p.d < 0.9) continue;
          const can = g.now.tanks.filter((t) => g.step(t, p.kind));
          if (!can.length) continue;
          const tank = p.kind === 'fat' ? (!p.hits && R() < k.bile ? 'bile' : 'lipase') : can[0];
          const cost = p.d + (tank === g.tank ? 0 : 3 * k.load);
          if (!best || cost < best.cost) best = { lane, tank, cost };
        }
        if (best) {
          if (R() < k.slip) {
            best.lane = Math.floor(R() * LANES);
            if (R() < 0.5) best.tank = g.now.tanks[Math.floor(R() * g.now.tanks.length)];
          }
          wait = k.think * (0.7 + 0.6 * R()) + (best.tank === g.tank ? 0 : k.load);
          g.load(best.tank);
          g.aim(best.lane);
          g.spray();
        }
      }
      g.update(DT);
    }
  }
  return g;
}
const median = (k: Skill): number => Array.from({ length: 41 }, (_, i) => play(i + 1, k).score).sort((a, b) => a - b)[20];

describe('what digests what', () => {
  it('is right for every tank and every food', () => {
    const made: Record<Tank, Partial<Record<Kind, Kind | null>>> = {
      amylase: { starch: 'maltose' },
      maltase: { maltose: null },
      protease: { protein: 'polypeptide', polypeptide: null },
      lipase: { fat: null, droplets: null },
      bile: { fat: 'droplets' },
    };
    for (const t of TANKS)
      for (const k of KINDS) {
        expect(DIGESTS[t][k] ? DIGESTS[t][k]!.to : undefined, `${t} on ${k}`).toBe(made[t][k]);
        if (!DIGESTS[t][k]) expect(nothing(t, k), `${t} on ${k}`).toMatch(/^(The body makes no enzyme that digests fibre|\w+ does not digest \w+|Bile is not an enzyme. It only breaks up large drops of fat|This fat is in small droplets already. Now use lipase)\.$/);
      }
  });
  it('happens in the small intestine, one stage at a time', () => {
    for (const t of TANKS)
      for (const k of KINDS) {
        const g = at('intestine');
        const [p] = only(g, k);
        const step = DIGESTS[t][k];
        const before = g.score;
        const seen = spray(g, t).filter((h) => h.type !== 'spray' && h.type !== 'run');
        if (!step) {
          expect(seen.map((h) => h.type), `${t} on ${k}`).toEqual(['nothing']);
          expect([p.kind, p.at, g.score]).toEqual([k, 'ahead', before]);
        } else if (step.sprays > 1) {
          expect(seen.map((h) => h.type)).toEqual(['soften']);
          expect(g.score).toBe(before);
        } else {
          expect(seen.map((h) => h.type), `${t} on ${k}`).toEqual(['digest']);
          expect(g.score - before).toBe(step.points);
          expect([p.kind, p.at]).toEqual(step.to ? [step.to, 'ahead'] : [k, 'absorbed']);
        }
      }
  });
  it('earns 10 points for each step of digestion, and none for bile, which is not an enzyme', () => {
    for (const t of TANKS) for (const s of Object.values(DIGESTS[t])) expect(s.points).toBe(t === 'bile' ? 0 : 10);
    expect(POINTS).toBe(10);
  });
  it('has only salivary amylase in the mouth, only protease in the stomach, and all five tanks in the small intestine', () => {
    expect(STAGES.map((s) => s.tanks)).toEqual([['amylase'], ['protease'], ['amylase', 'maltase', 'protease', 'lipase', 'bile']]);
    for (const id of ['mouth', 'stomach'] as StageId[]) {
      const g = at(id);
      for (const t of TANKS) expect(g.load(t)).toBe(stageOf(id).tanks.includes(t));
    }
    expect([tankName('amylase', 'mouth'), tankName('amylase', 'stomach'), tankName('amylase', 'intestine')]).toEqual(['Salivary amylase', 'Salivary amylase', 'Amylase']);
    expect(outOfUse('amylase', 'stomach')).toBe('the acid stops it');
    expect(outOfUse('lipase', 'stomach')).toBe('empty in the stomach');
    expect(outOfUse('bile', 'mouth')).toBe('empty in the mouth');
  });
  it('digests starch only in the mouth, and protein only as far as polypeptides in the stomach', () => {
    for (const k of KINDS) {
      expect(!!at('mouth').step('amylase', k), k).toBe(k === 'starch');
      expect(!!at('stomach').step('protease', k), k).toBe(k === 'protein');
    }
    expect(nothing('protease', 'polypeptide', 'stomach')).toBe('It is digested further on, in the small intestine.');
    expect(nothing('amylase', 'protein', 'mouth')).toBe('Salivary amylase does not digest proteins.');
  });
});

describe('the lanes', () => {
  it('give the spray to the first food: a food that the enzyme does not digest blocks the one behind it', () => {
    for (const blocker of ['protein', 'fat', 'fibre'] as Kind[]) {
      const g = at('mouth');
      const [front, back] = only(g, blocker, 'starch');
      expect(g.first(1)).toBe(front);
      expect(spray(g, 'amylase').map((h) => h.type)).toEqual(['spray', 'nothing']);
      expect([front.kind, back.kind, back.at]).toEqual([blocker, 'starch', 'ahead']);
      expect(g.score).toBe(0);
      // once it has gone past the car the way is free
      front.d = 0.01;
      expect(g.update(DT).map((h) => h.type)).toContain('past');
      expect(g.first(1)).toBe(back);
      expect(spray(g, 'amylase').map((h) => h.type)).toEqual(['spray', 'digest']);
      expect(g.score).toBe(10);
    }
  });
  it('are filled so that some starch, or protein, can be reached at once and some is blocked', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const g = new Defender(seed);
      for (const s of STAGES.slice(0, 2)) {
        g.next();
        const good: Kind = s.id === 'mouth' ? 'starch' : 'protein';
        for (let w = 0; w < WAVES.length; w++) {
          const near = s.lead + w * s.wave;
          const wave = g.pieces.filter((p) => p.d > near - 0.1 && p.d < near + (ROWS - 1) * s.gap + 0.1);
          expect(wave).toHaveLength(8);
          const first = (lane: number): Piece | undefined => wave.filter((p) => p.lane === lane).sort((a, b) => a.d - b.d)[0];
          const fronts = [0, 1, 2, 3, 4].map(first).filter((p): p is Piece => !!p);
          expect(fronts.some((p) => p.kind === good)).toBe(true);
          expect(wave.some((p) => p.kind === good && wave.some((o) => o.lane === p.lane && o.d < p.d && o.kind !== good))).toBe(true);
          // never two in one place
          expect(new Set(wave.map((p) => `${p.lane} ${p.d.toFixed(2)}`)).size).toBe(8);
        }
        pass(g);
      }
    }
  });
  it('are shuffled by the churning, and no food leaves its row or lands on another', () => {
    const g = at('stomach', 11);
    const stirs = new Set<number>();
    while (g.running) {
      for (const h of g.update(DT)) if (h.type === 'stir') stirs.add(h.wave);
      const ahead = g.pieces.filter((p) => p.at === 'ahead');
      for (const p of ahead) expect(p.lane).toBeGreaterThanOrEqual(0);
      for (const p of ahead) expect(p.lane).toBeLessThan(LANES);
      expect(new Set(ahead.map((p) => `${p.lane} ${p.d.toFixed(3)}`)).size).toBe(ahead.length);
    }
    expect([...stirs]).toEqual([0, 1, 2]);
  });
});

describe('one meal for the whole ride', () => {
  it('has 8 pieces with starch, 6 with protein, 4 with fat and 6 of fibre, whatever the seed', () => {
    expect(MEAL).toEqual({ starch: 8, protein: 6, fat: 4, fibre: 6 });
    for (const b of BASES) expect(WAVES.reduce((n, w) => n + w[b], 0)).toBe(MEAL[b]);
    for (const seed of [1, 2, 3, 99]) for (const b of BASES) expect(new Defender(seed).pieces.filter((p) => p.base === b)).toHaveLength(MEAL[b]);
    for (const w of WAVES) expect(BASES.reduce((n, b) => n + w[b], 0)).toBe(8);
  });
  it('takes what is not digested on to the next stage, and the products too', () => {
    const g = new Defender(3);
    g.next();
    const starch = g.pieces.filter((p) => p.base === 'starch');
    // one piece is digested in the mouth and the rest slips through
    for (const p of g.pieces) if (p !== starch[0]) p.lane = (p.lane % 4) + 1;
    Object.assign(starch[0], { lane: 0, d: 6 });
    g.aim(0);
    spray(g, 'amylase');
    expect([starch[0].kind, starch[0].at]).toEqual(['maltose', 'past']);
    pass(g);
    expect(g.left()).toEqual([{ kind: 'starch', count: 7 }]);
    expect(wentOn('mouth', g.left())).toBe('7 pieces of starch went on undigested.');
    g.next();
    expect(g.pieces.every((p) => p.at === 'ahead')).toBe(true);
    expect(g.tally.stomach.could).toBe(6);
    pass(g);
    g.next();
    // maltose, 7 starch, 6 protein and 4 fat can be worked on in the small intestine; the 6 pieces of fibre cannot
    expect(g.tally.intestine.could).toBe(18);
    expect(g.open('maltose')).toBe(true);
    expect(g.open('fibre')).toBe(false);
  });
  it('is the same meal in the same places for the same seed', () => {
    const plan = (seed: number): string => {
      const g = new Defender(seed);
      const out: string[] = [];
      for (let i = 0; i < 3; i++) {
        g.next();
        out.push(g.pieces.map((p) => `${p.id}:${p.kind}:${p.lane}:${p.d}`).join(' '));
        pass(g);
      }
      return out.join('|');
    };
    expect(plan(42)).toBe(plan(42));
    expect(plan(42)).not.toBe(plan(43));
  });
});

describe('bile and fat', () => {
  it('makes one spray of lipase enough for a large drop that takes three without it', () => {
    const g = at('intestine');
    const [p] = only(g, 'fat');
    expect(DROP).toBe(3);
    expect(spray(g, 'lipase').at(-1)!.type).toBe('soften');
    expect(spray(g, 'lipase').at(-1)!.type).toBe('soften');
    expect(p.kind).toBe('fat');
    expect(spray(g, 'lipase').some((h) => h.type === 'digest')).toBe(true);
    expect([p.at, g.score]).toEqual(['absorbed', 10]);

    const h = at('intestine');
    const [q] = only(h, 'fat');
    spray(h, 'bile');
    expect([q.kind, q.at, h.score, h.run]).toEqual(['droplets', 'ahead', 0, 0]);
    expect(spray(h, 'lipase').some((x) => x.type === 'digest')).toBe(true);
    expect([q.at, h.score]).toEqual(['absorbed', 10]);
  });
  it('still helps when lipase has begun', () => {
    const g = at('intestine');
    const [p] = only(g, 'fat');
    spray(g, 'lipase');
    spray(g, 'bile');
    expect(p.kind).toBe('droplets');
    spray(g, 'lipase');
    expect(p.at).toBe('absorbed');
  });
});

describe('the points', () => {
  it('are never given for fibre', () => {
    for (const t of TANKS) {
      expect(DIGESTS[t].fibre).toBeUndefined();
      expect(nothing(t, 'fibre')).toMatch(/fibre|not an enzyme/);
    }
    for (const seed of [1, 2, 3]) {
      const g = play(seed, { think: 0.2, load: 0, slip: 0, bile: 1, far: 10 });
      const fibre = g.pieces.filter((p) => p.base === 'fibre');
      expect(fibre.every((p) => p.kind === 'fibre' && p.at === 'past')).toBe(true);
    }
  });
  it('come to 350 at the most: 32 steps of 10 points, and 6 runs of 5 with 5 points each', () => {
    // 8 starch and 6 protein take two steps each, 4 fat take one
    expect(ALL_STEPS).toBe(8 * 2 + 6 * 2 + 4);
    expect(ALL_STEPS).toBe(32);
    expect([RUN, BONUS]).toEqual([5, 5]);
    expect(MAX_SCORE).toBe(32 * 10 + 6 * 5);
    expect(RULE.maxScore).toBe(MAX_SCORE);
  });
  it('are all won by a perfect play, whatever the meal, and never more', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const g = play(seed, { think: 0.05, load: 0, slip: 0, bile: 1, far: 9.5 });
      expect(g.score, `seed ${seed}`).toBe(MAX_SCORE);
      expect(g.pieces.filter((p) => p.at === 'absorbed')).toHaveLength(18);
      // 8 steps in the mouth, 6 in the stomach and 18 in the small intestine
      expect([g.tally.mouth.did, g.tally.stomach.did, g.tally.intestine.did]).toEqual([8, 6, 18]);
      expect(g.tally.mouth.points + g.tally.stomach.points + g.tally.intestine.points).toBe(MAX_SCORE);
      expect(wentOn('intestine', g.left())).toBe('The fibre went on into the large intestine. All the rest was digested.');
    }
  });
  it('need no enzyme before its place: the whole meal can be digested in the small intestine, for the same steps', () => {
    const g = at('intestine', 8);
    expect(g.tally.intestine.could).toBe(18);
    expect(g.score).toBe(0);
  });
  it('get 5 more for five digested in a row, and a wasted spray ends the run but costs nothing', () => {
    const g = at('mouth');
    const feed = (): void => void only(g, 'starch');
    for (let i = 1; i <= 4; i++) {
      feed();
      spray(g, 'amylase');
      expect([g.score, g.run]).toEqual([i * 10, i]);
    }
    feed();
    expect(spray(g, 'amylase').some((h) => h.type === 'run' && h.points === 5)).toBe(true);
    expect(g.score).toBe(55);
    only(g, 'protein');
    expect(spray(g, 'amylase').at(-1)!.type).toBe('nothing');
    expect([g.score, g.run]).toEqual([55, 0]);
    // a spray down an empty lane is wasted as well
    for (const p of g.pieces) p.d = 60;
    feed();
    spray(g, 'amylase');
    expect(g.run).toBe(1);
    for (const p of g.pieces) p.d = 60;
    expect(spray(g, 'amylase').at(-1)!.type).toBe('empty');
    expect([g.score, g.run]).toEqual([65, 0]);
  });
  it('do not come from spraying blindly', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = new Defender(seed);
      const R = rng(seed);
      for (let s = 0; s < 3; s++) {
        g.next();
        let lane = 0;
        while (g.running) {
          if (g.ready && !g.shots.length) {
            g.aim(lane++ % LANES);
            g.load(g.now.tanks[Math.floor(R() * g.now.tanks.length)]);
            g.spray();
          }
          g.update(DT);
        }
      }
      expect(g.score, `seed ${seed}`).toBeLessThan(RULE.medals.silver);
    }
  });
  it('give a medal that fits the skill: bronze or silver for an attentive beginner, gold for a quick and sure hand', () => {
    const { bronze, silver, gold } = RULE.medals;
    const slow = median({ think: 3, load: 1.4, slip: 0.35, bile: 0.3, far: 15 });
    const first = median({ think: 2.2, load: 1.2, slip: 0.25, bile: 0.5, far: 18 });
    const good = median({ think: 1.1, load: 0.5, slip: 0.06, bile: 0.9, far: 21 });
    expect(slow).toBeGreaterThanOrEqual(bronze);
    expect(slow).toBeLessThan(silver);
    expect(first).toBeGreaterThanOrEqual(bronze);
    expect(first).toBeLessThan(gold);
    expect(good).toBeGreaterThanOrEqual(gold);
    expect(good).toBeLessThanOrEqual(MAX_SCORE);
  });
});

describe('the course of a ride', () => {
  it('has three stages of 36, 36 and 49 seconds that end by themselves', () => {
    expect(STAGES.map((s) => Math.round(secondsOf(s)))).toEqual([36, 36, 49]);
    const g = new Defender(1);
    for (const s of STAGES) {
      g.next();
      expect(g.now).toBe(s);
      const seen = pass(g);
      expect(seen.at(-1)!.type).toBe('end');
      expect(g.gone).toBeGreaterThanOrEqual(lengthOf(s));
      // every piece has reached the car and gone past it
      expect(g.pieces.every((p) => p.at === 'past')).toBe(true);
    }
    expect(g.score).toBe(0);
    expect(wentOn('intestine', g.left())).toBe('The fibre and 18 other pieces went on into the large intestine.');
    expect(g.update(DT)).toEqual([]);
  });
  it('goes faster once nothing is left that the stage can digest', () => {
    const g = at('stomach');
    expect(g.idle).toBe(false);
    for (const p of g.pieces) if (p.base === 'protein') p.at = 'past';
    expect(g.idle).toBe(true);
    const before = g.gone;
    g.update(DT);
    expect(g.gone - before).toBeCloseTo(stageOf('stomach').speed * HURRY * DT, 6);
  });
  it('lets no spray go twice at once: there is a short rest between two, and a longer one after a wasted one', () => {
    const g = at('mouth');
    const times: number[] = [];
    only(g, 'fibre');
    for (let t = 0; t < 4; t += DT) {
      g.pieces[0].d = 8;
      g.spray();
      if (g.update(DT).some((h) => h.type === 'spray')) times.push(t);
    }
    expect(times.length).toBeGreaterThan(1);
    expect(times[1] - times[0]).toBeGreaterThan(SPRAY.waste);
    expect(SPRAY.rest).toBeLessThan(0.5);
  });
  it('follows a track without sharp bends, on a floor that carries all five lanes', () => {
    const track = new GutTrack();
    const [a, b] = [makeFrame(), makeFrame()];
    for (let s = START; s < END - 2; s += 1) {
      track.frame(s, a);
      track.frame(s + 1, b);
      expect(a.p.distanceTo(b.p)).toBeCloseTo(1, 1);
      expect((a.f.angleTo(b.f) * 180) / Math.PI, `bend at ${s}`).toBeLessThan(6);
      expect(a.u.y).toBeGreaterThan(0.4);
    }
    for (const s of STAGES) {
      const play = PLAY[s.id];
      expect(play.to - play.from).toBeCloseTo(lengthOf(s) * DRIFT[s.id], 5);
      for (let m = play.from; m < play.to; m += 3) {
        expect(organAt(m)).toBe(s.id);
        // the outer lanes are 2 x 1.72 m from the middle, and a piece is about 1.2 m wide
        expect(shapeAt(m).wide).toBeGreaterThan(2 * 1.72 + 0.6);
      }
    }
    expect(ORGANS.map((o) => o.id)).toEqual(['mouth', 'throat', 'oesophagus', 'stomach', 'pylorus', 'intestine', 'colon']);
  });
  it('has a map whose parts join from the mouth to the large intestine, with the stomach on the body\'s left', () => {
    const ids = ORGANS.map((o) => o.id);
    for (let i = 1; i < ids.length; i++) expect(WAYS[ids[i]][0], ids[i]).toEqual(WAYS[ids[i - 1]].at(-1));
    // seen from the front, the body's left is on the right of the picture
    expect(Math.max(...WAYS.stomach.map((p) => p[0]))).toBeGreaterThan(55);
    // the small intestine joins the large one low on the body's right
    expect(WAYS.colon[0][0]).toBeLessThan(45);
  });
  it('shuts the canal only where a wave of muscle or the sphincter is', () => {
    const drive = makeDrive();
    drive.rings.value[0].set(100, 3, 0.5, 0);
    expect(shutAt(drive, 100)).toBeCloseTo(0.5, 3);
    expect(shutAt(drive, 115)).toBeLessThan(0.001);
    drive.gate.value.y = 1;
    expect(shutAt(drive, drive.gate.value.x)).toBeCloseTo(0.96, 3);
  });
});

describe('the place by the mouth', () => {
  it('is on the plaza, clear of the way in over the tongue and of the path', () => {
    const b = (x: number): number => x - east(0);
    const v = (z: number): number => -z;
    for (const p of [GUT_CAR, GUT_POST, GUT_STAND]) {
      expect(b(p.x)).toBeLessThan(-2.6);
      expect(v(p.z)).toBeLessThan(44.6);
      expect(v(p.z)).toBeGreaterThan(41.9);
    }
    // half the plaza's path, 39.65 to 42.35, stays free in front of the post
    expect(north(41)).toBeGreaterThan(GUT_POST.z + 1.2);
    expect(Math.hypot(GUT_CAR.x - GUT_POST.x, GUT_CAR.z - GUT_POST.z)).toBeGreaterThan(1.2);
    expect(new THREE.Vector2(GUT_STAND.x - GUT_CAR.x, GUT_STAND.z - GUT_CAR.z).length()).toBeGreaterThan(1.2);
  });
});

describe('what is said', () => {
  const all = [
    LINES.start, ...LINES.mouth, LINES.swallow, LINES.drop, ...LINES.stomach, LINES.gate, ...LINES.intestine, LINES.fibre, LINES.empty, LINES.slow, LINES.run, ...Object.values(LINES.made), ...Object.values(RICH),
    ...TANKS.flatMap((t) => KINDS.map((k) => nothing(t, k))), ...TANKS.flatMap((t) => Object.values(DIGESTS[t]).map((s) => s.text)), ...Object.values(KIND_NAMES), ...BASES.flatMap((b) => FOODS[b]),
    wentOn('mouth', [{ kind: 'starch', count: 1 }]), wentOn('mouth', []), wentOn('stomach', []), wentOn('stomach', [{ kind: 'protein', count: 2 }]), wentOn('intestine', [{ kind: 'fat', count: 1 }]),
  ];
  it('is short and plain', () => {
    for (const line of all) {
      expect(line, line).not.toMatch(/[;—–!]/);
      expect(line.length, line).toBeLessThanOrEqual(110);
    }
    for (const line of [RULE.blurb, ...RULE.rules, RULE.how.touch, RULE.how.keys]) expect(line, line).not.toMatch(/[;—–!]/);
  });
  it('calls the target starch, and never kills anything', () => {
    for (const line of [...all, RULE.blurb, ...RULE.rules]) expect(line, line).not.toMatch(/carb|kill|shoot|enemy|die\b/i);
  });
  it('counts what goes on', () => {
    expect(wentOn('mouth', [{ kind: 'starch', count: 1 }])).toBe('1 piece of starch went on undigested.');
    expect(wentOn('mouth', [])).toBe('All the starch went on as maltose.');
    expect(wentOn('stomach', [{ kind: 'protein', count: 2 }])).toBe('2 pieces of protein went on undigested.');
    expect(wentOn('stomach', [])).toBe('All the protein went on as polypeptides.');
    expect(wentOn('intestine', [{ kind: 'fat', count: 1 }])).toBe('The fibre and 1 other piece went on into the large intestine.');
  });
  it('agrees with the rules on the start card', () => {
    const rules = RULE.rules.join(' ');
    expect(rules).toContain('five lanes');
    expect(LANES).toBe(5);
    expect(rules).toContain(`Each step of digestion earns ${POINTS} points.`);
    expect(rules).toContain(`Digest ${RUN} in a row without a wasted spray for ${BONUS} extra points.`);
    expect(rules).toContain('Fibre never earns points.');
    expect(rules).toContain(`Large drops of fat need ${DROP} sprays of lipase.`);
    expect(rules).toMatch(/speeded up and not to scale/);
    expect(RULE.rounds).toBe(STAGES.length);
    expect(RULE.length).toContain('3 stages');
  });
  it('is asked for by a quest of its own, so that no quest already begun or finished changes', () => {
    expect(visits).toContain('mini-digestive-defender');
    const uses = quests.filter((q) => q.steps.some((s) => s.targets.includes('mini-digestive-defender')));
    expect(uses.map((q) => q.id)).toEqual(['body-right-enzyme']);
    expect(quests.find((q) => q.id === uses[0].requires)!.steps.some((s) => s.targets.includes('body-enzymes'))).toBe(true);
  });
});
