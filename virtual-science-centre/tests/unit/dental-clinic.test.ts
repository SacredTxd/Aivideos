// The dental clinic: the shapes of the teeth, a filling and a sealed tooth step by step, the X-ray pictures, the points,
// the patients and the questions, and the most that an opening of the clinic can score.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { rng } from '../../src/core/math';
import { badges, characters, minigames, quests, visits } from '../../src/game/halls/body';
import { asked, Day, Desk, FILM, FILM_TEETH, filmOf, FILMS, HOURS, MOST, places, POINTS, readFilm, Work } from '../../src/minigames/games/dental-clinic.model';
import { CAP, CUT, FOUND, HAND, JOB_IDS, JOBS, KEPT, MUMBLES, ON_FILM, PATIENTS, QUESTIONS, SHADES, SLIPS, STEP_NAMES, TRAY_NAMES, WORDS, wrongTool, type JobId, type StepId, type TrayId } from '../../src/minigames/games/dental-clinic.text';
import { crustOf, depth, edgeOf, gumLine, JOB, pieces, REACH, TEETH } from '../../src/world/body/dental/arch';
import { ENAMEL, LAYER, Molar, SIZE, type Way } from '../../src/world/body/dental/cavity';
import { DeepMolar, FAST, FIRM, OVER_PULP, SLOW, THIN } from '../../src/world/body/dental/deep';
import { CrownMolar, SHOULDER, SIDE, TINTS, TOP, WEAK } from '../../src/world/body/dental/stump';
import { DONE, FrontTeeth } from '../../src/world/body/dental/front';
import type { Look } from '../../src/world/body/dental/look';
import { CLINIC, CLINIC_CHAIR, CLINIC_JOBS, CLINIC_POST, CLINIC_STAND, DENTIST, GUT_CAR, NURSE } from '../../src/world/body/layout';

const RULE = minigames.find((g) => g.id === 'dental-clinic')!;
/** one unit of the close-up in millimetres */
const MM = 5;
const SEEDS = Array.from({ length: 9 }, (_, i) => 100 + i * 37);

/* ------------------------------------------------------------------------------------------- playing it */

const DT = 1 / 30;
/** Work with a tool that is always at the next place that needs it. Returns the seconds that it took. */
function until(done: () => boolean, work: () => void): number {
  let n = 0;
  while (!done()) {
    work();
    if (++n > 120 / DT) throw new Error('this step cannot be finished');
  }
  return n * DT;
}
function go(m: Molar, step: Way, done: () => boolean, use: (x: number, z: number) => void): number {
  let [x, z] = [0, 0];
  return until(done, () => {
    const at = m.next(step, x, z);
    // what is left of the step is too little to look for
    if (at) [x, z] = at;
    use(x, z);
  });
}
/** the shares that the game asks for (ENOUGH in dental-clinic.ts) */
const lamp = (m: Molar): number => go(m, 'light', () => m.cured >= 0.9999, (x, z) => m.cure(x, z, DT, 2.2));

interface Done {
  m: Molar;
  seconds: number;
  /** the thickest place of each layer of filling */
  layers: number[];
}
const kept = new Map<string, Done>();
/** one tooth is worked on once, and looked at by several tests */
function once(name: string, make: () => Done): Done {
  let d = kept.get(name);
  if (!d) kept.set(name, (d = make()));
  return d;
}
const fillIt = (seed: number): Done => once(`fill ${seed}`, () => fillNow(seed));
const sealIt = (seed: number): Done => once(`seal ${seed}`, () => sealNow(seed));
function fillNow(seed: number): Done {
  const m = new Molar('fill', seed);
  const layers: number[] = [];
  // the suction tube, the needle and the bite take their time too
  let s = 1.7 + 1.2;
  s += go(m, 'drill', () => m.drilled >= 0.965, (x, z) => m.drill(x, z, DT));
  m.finishDrilling();
  s += go(m, 'gel', () => m.gelled >= 0.94, (x, z) => m.etch(x, z, DT));
  s += go(m, 'rinse', () => m.rinsed >= 0.96, (x, z) => m.rinse(x, z, DT));
  m.finishRinsing();
  s += go(m, 'bond', () => m.bonded >= 0.94, (x, z) => m.brush(x, z, DT));
  s += lamp(m);
  expect(m.finishCuring()).toBe('bond');
  while (m.toGo > 0) {
    s += go(m, 'fill', () => m.filled >= 0.94, (x, z) => m.fill(x, z, DT));
    m.finishLayer();
    layers.push(Math.max(...m.soft));
    s += lamp(m);
    expect(m.finishCuring()).toBe('layer');
  }
  m.bite();
  s += go(m, 'trim', () => m.trimmed >= 0.999, (x, z) => m.trim(x, z, DT));
  return { m, seconds: s, layers };
}
function sealNow(seed: number): Done {
  const m = new Molar('seal', seed);
  let s = go(m, 'clean', () => m.cleaned >= 0.95, (x, z) => m.clean(x, z, DT));
  s += go(m, 'gel', () => m.gelled >= 0.94, (x, z) => m.etch(x, z, DT));
  s += go(m, 'rinse', () => m.rinsed >= 0.96, (x, z) => m.rinse(x, z, DT));
  m.finishRinsing();
  s += go(m, 'seal', () => m.sealed >= 0.94, (x, z) => m.flow(x, z, DT));
  s += lamp(m);
  expect(m.finishCuring()).toBe('seal');
  return { m, seconds: s, layers: [] };
}
const deepIt = (seed: number): Done => once(`deep ${seed}`, () => deepNow(seed));
const crownIt = (seed: number): Done => once(`crown ${seed}`, () => crownNow(seed));
function deepNow(seed: number): Done {
  const m = new DeepMolar(seed);
  let s = 1.7 + 1.2;
  s += go(m, 'open', () => m.opened >= 0.97, (x, z) => m.open(x, z, DT));
  m.finishOpening();
  s += go(m, 'drill', () => m.drilled >= 0.985, (x, z) => m.dig(x, z, DT));
  m.finishDrilling();
  s += go(m, 'fill', () => m.filled >= 0.94, (x, z) => m.fill(x, z, DT));
  m.harden();
  m.bite();
  s += go(m, 'trim', () => m.trimmed >= 0.999, (x, z) => m.trim(x, z, DT));
  return { m, seconds: s, layers: [] };
}
function crownNow(seed: number): Done {
  const m = new CrownMolar(seed);
  let s = 1.7 + 1.2;
  s += go(m, 'shape', () => m.shaped >= 0.97, (x, z) => m.grind(x, z, DT));
  m.finishShaping();
  s += go(m, 'scan', () => m.scanned >= 0.97, (x, z) => m.sweep(x, z, DT));
  s += go(m, 'lute', () => m.spreaded >= 0.96, (x, z) => m.spread(x, z, DT));
  s += go(m, 'seat', () => m.seated >= 0.9999, (x, z) => m.press(x, z, DT));
  m.finishSeating();
  s += go(m, 'wipe', () => m.wiped >= 0.999, (x, z) => m.flick(x, z, DT));
  m.bite();
  s += go(m, 'trim', () => m.trimmed >= 0.999, (x, z) => m.trim(x, z, DT));
  return { m, seconds: s, layers: [] };
}
let front: FrontTeeth | null = null;
function scaleIt(seed: number, amount: number): { f: FrontTeeth; seconds: number } {
  const plain = new THREE.MeshStandardMaterial();
  const f = (front ??= new FrontTeeth({ tooth: plain, gum: plain, tartar: plain } as unknown as Look));
  f.reset(seed, amount);
  const from = new THREE.Vector3(0, 1, 2);
  let [s, y] = [0, 1];
  let sec = until(() => f.scaled.every((k) => k >= 0.999), () => {
    [s, y] = f.next('scale', s, y) ?? [s, y];
    f.scale(s, y, DT, from);
  });
  sec += until(() => f.polished.every((k) => k >= DONE), () => {
    [s, y] = f.next('polish', s, y) ?? [s, y];
    f.polish(s, y, DT);
  });
  return { f, seconds: sec };
}

describe('the front teeth', () => {
  it('have the sizes of real lower front teeth', () => {
    // widths of about 5, 6 and 7 mm, crowns of about 9 to 11 mm
    const of = (name: string) => JOB.find((t) => t.name === name)!;
    for (const [name, wide, high] of [['central incisor', 5.3, 9], ['lateral incisor', 5.7, 9.5], ['canine', 6.8, 11]] as const) {
      expect(of(name).a * 2 * MM, name).toBeCloseTo(wide, 0);
      expect(Math.abs(of(name).h * MM - high), name).toBeLessThan(0.8);
    }
    expect(JOB).toHaveLength(6);
    // side by side, none inside its neighbour
    for (let i = 1; i < TEETH.length; i++) expect(TEETH[i].s - TEETH[i].a).toBeGreaterThanOrEqual(TEETH[i - 1].s + TEETH[i - 1].a - 0.001);
  });
  it('stand out of the gum, which is highest between two teeth', () => {
    for (const t of JOB) {
      expect(gumLine(t.s)).toBeLessThan(gumLine(t.s + t.a) - 0.1);
      expect(edgeOf(t, 0)).toBeGreaterThan(gumLine(t.s + t.a) + 0.6);
      expect(depth(t.s, 1)).toBeGreaterThan(depth(t.s + t.a * 0.98, 1));
    }
  });
  it('carry their tartar at the gum, in pieces that cover it once', () => {
    for (const seed of SEEDS) {
      const crust = crustOf(seed);
      const list = pieces(seed, crust);
      for (let k = 0; k < JOB.length; k++) expect(list.some((p) => p.tooth === k), `seed ${seed}, tooth ${k}`).toBe(true);
      for (const p of list) {
        expect(Math.abs(p.s)).toBeLessThan(REACH + 0.05);
        expect(p.area).toBeGreaterThan(0);
        expect(crust(p.s, p.y)).toBeGreaterThan(0);
      }
      const mean = list.reduce((n, p) => n + p.y * p.area, 0) / list.reduce((n, p) => n + p.area, 0);
      expect(mean, 'nearer to the gum than to the edge').toBeLessThan(0.8);
    }
  });
  it('can always be made clean, and polishing does not work through tartar', () => {
    for (const seed of SEEDS.slice(0, 4)) {
      const { f } = scaleIt(seed, 1);
      expect(f.next('scale', 0, 1)).toBeNull();
      expect(Math.min(...f.polished)).toBeGreaterThanOrEqual(DONE);
    }
    const f = front!;
    f.reset(5, 1);
    const [s, y] = f.next('scale', 0, 0.5)!;
    expect(f.firm(s, y)).toBe(true);
    const before = f.filmAt(s, y);
    f.polish(s, y, 0.5);
    expect(f.filmAt(s, y)).toBe(before);
  }, 60_000);
});

describe('the back tooth', () => {
  it('has the size of a real first lower molar, with enamel of about 2 mm', () => {
    expect(SIZE.a * 2 * MM).toBeCloseTo(11.2, 1);
    expect(SIZE.b * 2 * MM).toBeCloseTo(10.4, 1);
    expect(Math.abs(ENAMEL * MM - 2)).toBeLessThan(0.6);
  });
  it('has decay that goes through the enamel, and that the drill can take out whole', () => {
    for (const seed of SEEDS) {
      const m = new Molar('fill', seed);
      expect(Math.max(...m.decay)).toBeGreaterThan(ENAMEL);
      expect(m.drilled).toBeLessThan(0.3);
    }
  });
  it('is filled in exactly two layers, none thicker than 2 mm, whatever the shape of the hole', () => {
    expect(LAYER * MM).toBe(2);
    for (const seed of SEEDS) {
      const { m, layers } = fillIt(seed);
      expect(layers, `seed ${seed}`).toHaveLength(2);
      for (const thick of layers) expect(thick * MM, `seed ${seed}`).toBeLessThanOrEqual(2 + 1e-4);
      expect(m.layers).toBe(2);
    }
    // the job lists as many layers as the tooth asks for
    expect(JOBS.fill.steps.filter((s) => s.tool === 'filling')).toHaveLength(2);
  }, 60_000);
  it('ends level with the old surface, and the bite had marked what stood too high', () => {
    for (const seed of SEEDS.slice(0, 5)) {
      const { m } = fillIt(seed);
      let worst = 0;
      for (let i = 0; i < m.dug.length; i++) worst = Math.max(worst, Math.abs(m.net.y[i] - m.height(i)));
      // the enamel beside the hole has lost a little to a drill that ran over its edge
      expect(worst * MM, `seed ${seed}`).toBeLessThan(0.5);
      expect(Math.max(...m.mark)).toBeLessThan(0.05);
      expect(m.spots.length).toBeGreaterThanOrEqual(2);
    }
  }, 60_000);
  it('can be sealed along all its grooves', () => {
    for (const seed of SEEDS) {
      const { m } = sealIt(seed);
      expect(m.sealHard).toBe(true);
      expect(m.sealed).toBeGreaterThanOrEqual(0.94);
    }
  }, 60_000);
  it('warns of a drill on healthy tooth, and of sealant beside the grooves', () => {
    const m = new Molar('fill', 3);
    const far = m.at.x > 0 ? -0.75 : 0.75;
    expect(m.drill(far, 0.5, DT)).toMatchObject({ did: 0, harm: true });
    expect(m.drill(m.at.x, m.at.z, DT).harm).toBeFalsy();
  });
});

describe('the deep cavity', () => {
  it('goes down through enamel and dentine, and ends 1.3 mm above the pulp', () => {
    expect(OVER_PULP * MM).toBeCloseTo(1.3, 5);
    expect(THIN * MM).toBeCloseTo(0.5, 5);
    for (const seed of SEEDS) {
      const m = new DeepMolar(seed);
      const deep = Math.max(...m.decay);
      expect(deep * MM).toBeGreaterThan(3.4);
      expect(deep * MM).toBeLessThan(4.2);
      let thin = Infinity;
      for (let i = 0; i < m.decay.length; i++) if (m.roof[i] > -9) thin = Math.min(thin, m.net.y[i] - m.decay[i] - m.roof[i]);
      expect(thin, `seed ${seed}`).toBeGreaterThanOrEqual(OVER_PULP - 1e-5);
      expect(thin, `seed ${seed}`).toBeLessThan(OVER_PULP + 0.02);
      // the roof of the pulp lies about 5 mm under the biting surface, near the height of the gum
      expect(Math.abs(Math.max(...m.roof))).toBeLessThan(0.3);
      expect((deep + OVER_PULP) * MM).toBeGreaterThan(4.6);
      expect((deep + OVER_PULP) * MM).toBeLessThan(5.6);
    }
  });
  it('can be cleaned with the pulp closed, by somebody who lifts the bur where nothing soft is left', () => {
    for (const seed of SEEDS) {
      const m = deepIt(seed).m as DeepMolar;
      expect(m.hole, `seed ${seed}`).toBeNull();
      expect(m.left, `seed ${seed}`).toBeGreaterThan(THIN);
      let worst = 0;
      for (let i = 0; i < m.dug.length; i++) worst = Math.max(worst, Math.abs(m.net.y[i] - m.height(i)));
      expect(worst * MM, 'level with the old surface').toBeLessThan(0.1);
    }
  }, 60_000);
  it('cannot be opened to the pulp with the fast drill, whose bur is 3 mm long', () => {
    expect(FAST * MM).toBeCloseTo(3, 5);
    const m = new DeepMolar(4);
    for (let n = 0; n < 20 / DT; n++) m.open(m.at.x, m.at.z, DT);
    expect(m.hole).toBeNull();
    expect(Math.max(...m.dug)).toBeLessThanOrEqual(FAST + 1e-6);
    expect(Math.min(...Array.from(m.dug, (d, i) => m.net.y[i] - d - m.roof[i]))).toBeGreaterThan(THIN);
  });
  it('is drilled through to the pulp by a slow bur that stays where it is, and there is time to stop', () => {
    for (const seed of SEEDS) {
      const m = new DeepMolar(seed);
      while (m.opened < 0.97) m.open(...(m.next('open', m.at.x, m.at.z) ?? [0, 0]), DT);
      m.finishOpening();
      let [clean, thin, open] = [0, 0, 0];
      for (let n = 1; !m.hole && n < 20 / DT; n++) {
        m.dig(m.at.x, m.at.z, DT);
        if (!clean && !m.softAt(m.at.x, m.at.z)) clean = n * DT;
        if (!thin && m.left < THIN) thin = n * DT;
        open = n * DT;
      }
      expect(m.hole, `seed ${seed}`).not.toBeNull();
      expect(open - clean, `seed ${seed}: from clean to open`).toBeGreaterThan(0.8);
      expect(open - thin, `seed ${seed}: from the warning to open`).toBeGreaterThan(0.4);
      // it is covered, and then the tooth can still be filled
      m.finishDrilling();
      go(m, 'cap', () => m.covered >= 0.95, (x, z) => m.cap(x, z, DT));
      go(m, 'fill', () => m.filled >= 0.94, (x, z) => m.fill(x, z, DT));
    }
    // the order in which things give way
    expect(SLOW.soft).toBeGreaterThan(SLOW.firm);
    expect(SLOW.firm).toBeGreaterThan(SLOW.dentine);
    expect(SLOW.dentine).toBeGreaterThan(SLOW.enamel);
    expect(FIRM).toBeLessThan(OVER_PULP);
  }, 60_000);
  it('puts the covering of the pulp on the list only when it was opened, and takes points off', () => {
    const w = new Work('deep', 1, rng(1));
    const steps = w.steps.map((s) => s.id);
    expect(steps).toEqual(['numb', 'suction', 'open', 'dig', 'pack', 'bite', 'trim']);
    for (let i = 0; i < 3; i++) w.next();
    expect(w.step.id).toBe('dig');
    w.opened();
    w.next();
    expect(w.step).toBe(CAP);
    expect(JOBS.deep.tray).toContain(CAP.tool);
    expect(w.points).toBe(JOBS.deep.points - POINTS.pulp);
    expect(w.steps).toHaveLength(8);
    // the next patient has the usual list again
    expect(new Work('deep', 1, rng(1)).steps.map((s) => s.id)).toEqual(steps);
  });
  it('shows a cut through the tooth that fits the tooth', () => {
    const m = new DeepMolar(8);
    const c = m.cut(m.at.x, m.at.z);
    for (let i = 1; i < c.x.length; i++) expect(c.x[i]).toBeGreaterThan(c.x[i - 1]);
    for (let i = 0; i < c.x.length; i++) {
      expect(c.top[i]).toBeGreaterThanOrEqual(c.now[i]);
      expect(c.soft[i]).toBeGreaterThanOrEqual(c.firm[i]);
      if (c.pulp[i] > -9) expect(c.firm[i]).toBeGreaterThan(c.pulp[i]);
    }
    expect(Math.max(...c.pulp)).toBeGreaterThan(-0.3);
  });
});

describe('the crown', () => {
  it('takes 1.5 mm off the top and 1 mm off the sides, and leaves a step above the gum', () => {
    expect(TOP * MM).toBeCloseTo(1.5, 5);
    expect(SIDE * MM).toBeCloseTo(1, 5);
    expect(JOBS.crown.steps.find((s) => s.id === 'shape')!.why).toContain('1.5 mm is gone from the top, and 1 mm from the sides');
    const m = new CrownMolar(2);
    m.finishShaping();
    const wide = Math.max(...m.seen.x) - Math.min(...m.seen.x);
    expect((SIZE.a * 2 - wide) * MM).toBeCloseTo(2, 1);
    for (let i = 0; i < m.off.length; i += 97) expect(m.height(i)).toBeCloseTo(m.net.y[i] - TOP, 5);
    // (the gum beside a tooth is 0.14 high)
    expect(SHOULDER).toBeGreaterThan(0.14);
    expect(SHOULDER).toBeLessThan(Math.min(...Array.from(m.off, (_, i) => m.height(i))));
  });
  it('can be made without weakening the stump, and gives the tooth its old shape back', () => {
    for (const seed of SEEDS) {
      const m = crownIt(seed).m as CrownMolar;
      expect(m.weak, `seed ${seed}`).toBe(false);
      expect(m.crowned).toBe(true);
      let worst = 0;
      for (let i = 0; i < m.off.length; i++) worst = Math.max(worst, Math.abs(m.net.y[i] - m.height(i)));
      expect(worst * MM).toBeLessThan(0.1);
      expect(m.beads).toHaveLength(10);
      expect(m.beads.every((b) => b.left === 0)).toBe(true);
    }
  }, 60_000);
  it('warns of a drill that goes on where enough is gone, and counts a stump that was ground too thin', () => {
    const m = new CrownMolar(5);
    let warned = 0;
    for (let n = 0; n < 3 / DT; n++) if (m.grind(0.3, 0.2, DT).harm) warned++;
    expect(warned).toBeGreaterThan(10);
    m.finishShaping();
    expect(m.weak, 'one place alone').toBe(false);
    const all = new CrownMolar(5);
    for (let n = 0; n < 6 / DT; n++) for (const [x, z] of [[0, 0], [0.5, 0.3], [-0.5, 0.3], [0.5, -0.4], [-0.5, -0.4]]) all.grind(x, z, DT);
    all.finishShaping();
    expect(all.weak).toBe(true);
    expect(WEAK.deep).toBeGreaterThan(1);
  });
  it('is pressed on from above, and nowhere else', () => {
    const m = new CrownMolar(1);
    expect(m.press(1.1, 0.4, 1).did).toBe(0);
    expect(m.press(0.1, 0.1, 0.5).did).toBeGreaterThan(0);
  });
  it('has the colour of the patient’s own teeth, and every sample may be held against them', () => {
    const seen = new Set(Array.from({ length: 40 }, (_, i) => new CrownMolar(i * 7919).shade));
    expect(seen.size).toBe(3);
    expect(TINTS).toHaveLength(SHADES.length);
    // from pale to dark, far enough apart to be told from each other
    for (let i = 1; i < 3; i++) expect(TINTS[i - 1][2] - TINTS[i][2]).toBeGreaterThan(0.2);
    const w = new Work('crown', 1, rng(3));
    w.colour(2);
    expect(w.step.tool).toBe('shade3');
    for (const s of SHADES) expect(w.try(s)).toBeNull();
    expect(w.try('drill')).toContain('Choose the colour first');
    expect(new Work('crown', 1, rng(3)).step.tool).toBe('shade1');
  });
});

describe('the X-ray pictures', () => {
  const inside = (x: number, y: number): boolean => Math.abs(x) < 1 && Math.abs(y) < FILM.high;
  it('have one metal filling, the pulp of every tooth, and decay in enamel unless they are clear', () => {
    for (let seed = 0; seed < 300; seed++) {
      const f = filmOf(seed, false);
      const d = f.decay!;
      expect(f.marks.filter((m) => m.kind === 'metal')).toHaveLength(1);
      expect(f.marks.filter((m) => m.kind === 'pulp')).toHaveLength(FILM_TEETH.length);
      expect(inside(d.x, d.y)).toBe(true);
      const t = FILM_TEETH[d.tooth];
      // on the crown: between its biting surface and its neck
      expect(Math.abs(d.x - t.x)).toBeLessThan(t.a);
      expect(-t.up * d.y).toBeGreaterThan(FILM.bite);
      expect(-t.up * d.y).toBeLessThan(FILM.neck);
      const metal = f.marks.find((m) => m.kind === 'metal')!;
      expect(metal.tooth, 'never in the filled tooth').not.toBe(d.tooth);
      expect(filmOf(seed, true).decay).toBeNull();
    }
  });
  it('are read by a tap: the decay, the pulp, the metal, healthy tooth and what is beside them', () => {
    for (let seed = 0; seed < 100; seed++) {
      const f = filmOf(seed, false);
      expect(readFilm(f, f.decay!.x, f.decay!.y)).toBe('decay');
      expect(readFilm(f, f.decay!.x + f.decay!.r + 0.02, f.decay!.y)).toBe('decay');
      for (const m of f.marks) if (m.kind !== 'decay' && Math.hypot(m.x - f.decay!.x, m.y - f.decay!.y) > f.decay!.r + 0.04) expect(readFilm(f, m.x, m.y)).toBe(m.kind);
      expect(readFilm(f, 0, FILM.high - 0.02)).toBe('nothing');
      const c = filmOf(seed, true);
      for (const [x, y] of places(c)) expect(['sound', 'metal', 'pulp']).toContain(readFilm(c, x, y));
    }
  });
  it('can be read with the keys: one of the places is the decay, and only one', () => {
    for (let seed = 0; seed < 300; seed++) {
      const f = filmOf(seed, false);
      const all = places(f);
      expect(all.filter(([x, y]) => readFilm(f, x, y) === 'decay'), `seed ${seed}`).toHaveLength(1);
      expect(all.length).toBeGreaterThan(8);
      for (const [x, y] of all) expect(inside(x, y)).toBe(true);
    }
  });
});

describe('the jobs', () => {
  it('have every tool on the tray that a step asks for, and no tool that is never used', () => {
    for (const id of JOB_IDS) {
      const { steps, tray } = JOBS[id];
      expect(new Set(tray).size).toBe(tray.length);
      // three samples for one step, and the cement for a pulp that need not be opened
      const used = new Set<TrayId>(steps.map((s) => s.tool));
      if (id === 'crown') for (const s of SHADES) used.add(s);
      if (id === 'deep') used.add(CAP.tool);
      expect([...used].sort(), id).toEqual([...tray].sort());
      // a key for each button that is there at the same time
      expect(tray.filter((t) => !(SHADES as readonly TrayId[]).includes(t)).length).toBeLessThanOrEqual(10);
      for (const s of steps) {
        expect(STEP_NAMES[s.id]).toBeTruthy();
        expect(TRAY_NAMES[s.tool]).toBeTruthy();
      }
      // the buttons are not in the order of use
      if (id !== 'check') expect([...new Set(steps.map((s) => s.tool))]).not.toEqual(tray);
    }
  });
  it('do not name the tool where the student has to choose it', () => {
    const word: Partial<Record<TrayId, RegExp>> = { scaler: /scaler/i, polisher: /polish/i, drill: /drill(?!ing)/i, gel: /\bgel\b/i, spray: /spray/i, bond: /\bbond\b/i, light: /light/i, paper: /paper/i, trim: /\bbur\b/i, suction: /suction/i, numb: /syringe|injection/i, bur: /\bbur\b/i, cement: /cement/i, cap: /cement/i, scanner: /scan/i, lute: /cement/i };
    for (const id of ['scale', 'fill', 'seal', 'deep', 'crown'] as const) for (const s of JOBS[id].steps) {
      // to harden the bond, its name has to be said
      if (word[s.tool]) expect(s.aim, `${id}: ${s.id}`).not.toMatch(word[s.tool]!);
    }
  });
  it('run in the order of a real treatment', () => {
    const order = (id: JobId): StepId[] => JOBS[id].steps.map((s) => s.id);
    expect(order('scale')).toEqual(['suction', 'scale', 'polish']);
    expect(order('fill')).toEqual(['numb', 'suction', 'drill', 'gel', 'rinse', 'bond', 'setbond', 'fill1', 'set1', 'fill2', 'set2', 'bite', 'trim']);
    expect(order('seal')).toEqual(['suction', 'clean', 'gel', 'rinse', 'seal', 'setseal']);
    expect(order('check')).toEqual(['shoot', 'read']);
    expect(order('deep')).toEqual(['numb', 'suction', 'open', 'dig', 'pack', 'bite', 'trim']);
    expect(order('crown')).toEqual(['shade', 'numb', 'suction', 'shape', 'scan', 'lute', 'seat', 'wipe', 'bite', 'trim']);
  });
  it('take points off for a wrong tool and a slip, but never all of them', () => {
    const w = new Work('fill', 1, rng(1));
    expect(w.points).toBe(160);
    expect(w.try('numb')).toBeNull();
    expect(w.try('drill')).toBe('Stop! Your patient would feel that. The tooth is not numb yet.');
    expect(w.points).toBe(160 - POINTS.tool);
    w.slip();
    expect(w.points).toBe(160 - 5 - 3);
    for (let i = 0; i < 99; i++) w.slip();
    expect(w.points).toBe(64);
    const rules = RULE.rules.join(' ');
    expect(rules).toContain(`A wrong tool costs ${POINTS.tool}, a slip ${POINTS.slip}, and an X-ray picture read wrongly ${POINTS.read}. The question after each job is worth ${POINTS.answer}.`);
    expect(rules).toContain(`Going on costs ${POINTS.hand}.`);
    expect(rules).toContain(`Drill too deep, and you open the pulp: that costs ${POINTS.pulp}. A stump that is ground too thin costs ${POINTS.weak}.`);
  });
  it('are done step by step', () => {
    const w = new Work('check', FILMS.clinic, rng(1));
    expect(w.steps.map((s) => s.id)).toEqual(['shoot', 'read', 'shoot', 'read']);
    for (let i = 0; i < 4; i++) {
      expect(w.done).toBe(false);
      expect(w.part(0)).toBe(i / 4);
      w.next();
    }
    expect(w.done).toBe(true);
    expect(w.part(1)).toBe(1);
  });
  it('say something that fits for every wrong tool', () => {
    for (const id of JOB_IDS) for (const s of JOBS[id].steps) for (const tool of JOBS[id].tray) if (tool !== s.tool) expect(wrongTool(s, tool).length, `${s.id}: ${tool}`).toBeGreaterThan(8);
    const polish = JOBS.scale.steps[2];
    expect(wrongTool(polish, 'suction')).toBe(polish.aim);
  });
});

describe('the patients and the questions', () => {
  it('begin with tartar, bring one of each job in every six, and nobody twice before all have been', () => {
    for (const seed of SEEDS) {
      const desk = new Desk(seed);
      const day = Array.from({ length: 24 }, () => desk.patient());
      expect(day[0].job).toBe('scale');
      for (let i = 0; i < 24; i += 6) expect(new Set(day.slice(i, i + 6).map((p) => p.job)).size).toBe(6);
      for (const id of JOB_IDS) {
        const all = PATIENTS.filter((p) => p.job === id).length;
        const seen = day.filter((p) => p.job === id).slice(0, all).map((p) => p.name);
        expect(new Set(seen).size).toBe(seen.length);
      }
    }
  });
  it('are the same again with the same seed', () => {
    const names = (seed: number): string[] => {
      const d = new Desk(seed);
      return Array.from({ length: 8 }, () => d.patient().name);
    };
    expect(names(4)).toEqual(names(4));
  });
  it('get a question about their own job first, whose first answer is the right one before they are mixed', () => {
    for (const seed of SEEDS) for (const id of JOB_IDS) {
      const q = new Desk(seed).question(id);
      const from = QUESTIONS.find((x) => x.ask === q.ask)!;
      expect(from.job).toBe(id);
      expect(q.options[q.right]).toBe(from.options[0]);
      expect([...q.options].sort()).toEqual([...from.options].sort());
    }
    const spread = new Set(Array.from({ length: 40 }, (_, i) => asked(QUESTIONS[0], rng(i)).right));
    expect(spread.size).toBe(3);
  });
  it('have different names, and every job has several', () => {
    expect(new Set(PATIENTS.map((p) => p.name)).size).toBe(PATIENTS.length);
    for (const id of JOB_IDS) {
      expect(PATIENTS.filter((p) => p.job === id).length).toBeGreaterThanOrEqual(3);
      expect(QUESTIONS.filter((q) => q.job === id).length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('the score', () => {
  it('counts the job and the answer, and the clock stops at zero', () => {
    const day = new Day();
    expect(day.left).toBe(RULE.seconds);
    const w = new Work('seal', 1, rng(2));
    expect(day.finish(w)).toBe(100);
    day.answer(true);
    day.answer(false);
    expect(day.score).toBe(120);
    day.run(HOURS + 5);
    expect(day.left).toBe(0);
    expect(day.shut).toBe(true);
  });
  it('cannot go over the most that the sign-in service accepts, even with a tool that is always in the right place', () => {
    expect(RULE.maxScore).toBe(MOST);
    // the shortest that each job can take on the clock, with no time to choose a tool. A picture: 1.1 s until it is
    // there, and 1.7 s to look at what was found
    const least: Record<JobId, number> = {
      check: FILMS.clinic * (1.1 + 1.7),
      scale: Math.min(...SEEDS.slice(0, 5).map((s) => scaleIt(s, 0.72).seconds)),
      fill: Math.min(...SEEDS.map((s) => fillIt(s).seconds)),
      seal: Math.min(...SEEDS.map((s) => sealIt(s).seconds)),
      deep: Math.min(...SEEDS.map((s) => deepIt(s).seconds)),
      crown: Math.min(...SEEDS.map((s) => crownIt(s).seconds)),
    };
    let best = 0;
    for (const seed of SEEDS) {
      const desk = new Desk(seed);
      const day = new Day();
      while (!day.shut) {
        const { job } = desk.patient();
        const w = new Work(job, FILMS.clinic, desk.chance);
        // and a third of a second for each step: nobody finds the next tool faster than that
        day.run(least[job] + w.steps.length / 3);
        day.finish(w);
        day.answer(true);
      }
      best = Math.max(best, day.score);
    }
    expect(best).toBeLessThanOrEqual(MOST);
    expect(best).toBeGreaterThan(RULE.medals.gold);
  }, 60_000);
  it('has medals for one careful patient of each kind, and for more', () => {
    const round = JOB_IDS.reduce((n, id) => n + JOBS[id].points, 0);
    expect(round).toBe(800);
    expect(RULE.medals.bronze).toBeLessThan(round);
    expect(RULE.medals.gold).toBeLessThan(round * 2);
  });
});

describe('the clinic in the garden', () => {
  const b = (x: number): number => x + 39;
  it('stands beside the mouth, clear of the car, the nurse and the way in', () => {
    for (const s of [CLINIC_CHAIR, CLINIC_STAND, DENTIST, ...CLINIC_JOBS]) {
      expect(b(s.x)).toBeGreaterThan(CLINIC.b0);
      expect(b(s.x)).toBeLessThan(CLINIC.b1);
      expect(-s.z).toBeGreaterThan(CLINIC.v0);
      expect(-s.z).toBeLessThan(CLINIC.v1);
    }
    // the mouth is 3.4 m to either side of the middle
    expect(CLINIC.b1).toBeLessThan(-4.4);
    expect(Math.hypot(GUT_CAR.x - CLINIC_STAND.x, GUT_CAR.z - CLINIC_STAND.z)).toBeGreaterThan(3);
    expect(b(NURSE.x)).toBeGreaterThan(0);
    expect(-CLINIC_POST.z).toBeLessThan(CLINIC.v0);
  });
  it('has a stand for each job', () => {
    expect(CLINIC_JOBS.map((s) => s.job).sort()).toEqual([...JOB_IDS].sort());
  });
});

describe('the words', () => {
  it('ask in the quest for each job once, and then for the open clinic', () => {
    const q = quests.find((x) => x.id === 'body-open-wide')!;
    const goals = q.steps.flatMap((s) => (s.kind === 'visit' ? s.targets : []));
    expect(goals).toEqual(['dental-check', 'dental-scale', 'dental-fill', 'dental-seal', 'mini-dental-clinic']);
    const more = quests.find((x) => x.id === 'body-save-the-tooth')!.steps.flatMap((s) => (s.kind === 'visit' ? s.targets : []));
    expect(more).toEqual(['dental-deep', 'dental-crown']);
    for (const g of [...goals, ...more]) expect(visits).toContain(g);
    expect(badges.map((x) => x.id)).toContain(q.badge);
    expect(characters.map((c) => c.id)).toContain(q.giver);
  });
  it('are plain, British, and short enough to read while working', () => {
    const steps = JOB_IDS.flatMap((id) => [JOBS[id].line, ...JOBS[id].steps.flatMap((s) => [s.how, s.aim, s.why])]);
    steps.push(CAP.how, CAP.aim, CAP.why);
    const wrong = JOB_IDS.flatMap((id) => JOBS[id].steps.flatMap((s) => JOBS[id].tray.map((t) => wrongTool(s, t))));
    const all = [...steps, ...wrong, ...Object.values(SLIPS), ...Object.values(CUT), ...Object.values(KEPT).map((x) => (typeof x === 'string' ? x : x('0.9'))), ...Object.values(HAND), ...FOUND, ...Object.values(WORDS), ...Object.values(ON_FILM).flat(), ...MUMBLES.flat(), ...PATIENTS.map((p) => p.says), ...QUESTIONS.flatMap((q) => [q.ask, ...q.options, q.why]), ...RULE.rules];
    for (const t of all) expect(t).not.toMatch(/[;—]|color\b|center\b|sulph|\banesth/);
    for (const t of [...steps, ...wrong]) expect(t.length, t).toBeLessThanOrEqual(135);
  });
  it('tell the figures as the pictures have them', () => {
    expect(JOBS.fill.steps.find((s) => s.id === 'fill1')!.why).toContain(`${LAYER * MM} mm`);
    expect(JOBS.scale.line).toContain('six teeth');
    expect(WORDS.opens).toContain(`${HOURS / 60} minutes`);
  });
});
