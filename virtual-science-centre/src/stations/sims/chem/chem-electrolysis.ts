// Electrolysis cell: the student carries a bottle to the bulb and pours, clips the two leads to the electrodes, throws
// the switch, and holds splints and damp litmus papers at the jets of the two tubes. The model
// (chem-electrolysis.model.ts) holds the rules and works the volumes of gas from the charge; this file reads the hands
// and moves the exhibit. Every hand action has a button that does the same, and nothing needs a slider.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../../../core/math';
import { BENCH } from '../../../world/chem/glassware';
import { CHLORINE, RESERVOIR, SET as S, paperOf, surface, type CellRig, type CellSet } from '../../../world/exhibits/chem/chem-electrolysis';
import { CELL } from '../../data/chem/chem-electrolysis';
import type { SimContext, SimLabel, StationSim } from '../types';
import { Bench, benchShot, Mover, type Spot } from './bench';
import { CellModel, SOLUTIONS, other, type LeadId, type Result, type Side, type Solution, type Tester } from './chem-electrolysis.model';

const SIDES: readonly Side[] = ['left', 'right'];
const LEADS: readonly LeadId[] = ['red', 'black'];
const TESTERS: readonly Tester[] = ['lit', 'glow', 'blue', 'red'];
/** seconds: carrying a bottle over, pouring it, and holding a tester at a jet */
const CARRY = 0.5;
const POUR = 2.0;
const HELD = 2.6;
/** short names for the buttons: with these all of them stand in one row */
const TESTER_LABELS: Record<Tester, string> = { lit: 'Lighted splint', glow: 'Glowing splint', blue: 'Blue litmus', red: 'Red litmus' };
const TESTER_NAMES: Record<Tester, string> = { lit: 'lighted splint', glow: 'glowing splint', blue: 'damp blue litmus paper', red: 'damp red litmus paper' };
const H = S.h;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as CellRig;
  const model = new CellModel();
  const bench = new Bench(ctx, rig.root);
  const fitted = benchShot(ctx, 1.12);
  let set: CellSet | null = null;
  let time = 0;
  /** the bottle that is being poured, and for how long */
  let pouring: { s: Solution; t: number } | null = null;
  /** how full the cell is drawn, 0 to 1 */
  let full = 0;
  /** the test that is going on */
  let testing: { tester: Tester; side: Side; t: number; result: Result | null } | null = null;
  /** the tube that the buttons test */
  let side: Side = 'left';
  let throwT = 0;
  let flash = -1;
  /** the gas has been let out of the tube at the cathode, and the solution stands in the jet */
  let risen = 0;
  let letOut = false;
  let wasOn = false;
  let wasSolved = false;

  const movers = {
    clips: Object.fromEntries(LEADS.map((l) => [l, new Mover(S.clips[l], 0.05)])) as Record<LeadId, Mover>,
    bottles: Object.fromEntries(SOLUTIONS.map((s) => [s, new Mover(S.bottles[s], 0.08)])) as Record<Solution, Mover>,
    testers: Object.fromEntries(TESTERS.map((t) => [t, new Mover(S.testers[t], 0.05)])) as Record<Tester, Mover>,
  };
  const terminal = (s: Side) => new THREE.Vector3(S.sides[s].x, BENCH + H.terminal, 0);
  const busy = (): boolean => !!pouring || !!testing;

  /* ---------- the steps, by hand or by button ---------- */
  const pour = (s: Solution): boolean => {
    if (busy()) return false;
    const old = model.solution;
    const why = model.fill(s);
    if (why) return bench.refuse(why);
    pouring = { s, t: 0 };
    risen = 0;
    letOut = false;
    movers.bottles[s].send(S.pour, CARRY);
    if (old) bench.say('The old solution is run out and the cell is rinsed with water. Then it is filled again.', 5);
    return true;
  };
  const settle = (): void => {
    for (const l of LEADS) {
      const at = model.leads[l];
      movers.clips[l].send(at ? terminal(at) : S.clips[l], 0.35);
    }
  };
  const clip = (l: LeadId, to: Side): boolean => {
    const why = model.connect(l, to);
    settle();
    if (why) return bench.refuse(why);
    ctx.sound('click');
    if (model.joined) {
      side = model.cathode!;
      bench.say(`The ${model.cathode}-hand electrode is joined to the negative terminal: it is the cathode.`, 5);
    }
    return true;
  };
  const flip = (): void => {
    if (busy()) return;
    if (model.on) {
      model.switchOff();
      ctx.sound('click');
      return;
    }
    const why = model.switchOn();
    if (why) return void bench.refuse(why);
    side = model.cathode!;
    ctx.sound('click');
  };
  const test = (tester: Tester, where: Side): boolean => {
    if (busy()) return false;
    const r = model.test(tester, where);
    if (typeof r === 'string') return bench.refuse(r);
    side = where;
    testing = { tester, side: where, t: 0, result: r };
    movers.testers[tester].send(S.jet[where], 0.5);
    return true;
  };
  /** What the test shows, once the tester is at the jet. */
  const reveal = (r: Result): void => {
    bench.say(`At the ${testing!.side === model.cathode ? 'cathode' : 'anode'}: ${r.text[0].toLowerCase()}${r.text.slice(1)}`, 7);
    if (r.seen === 'pop') {
      flash = 0;
      ctx.sound('pop');
    } else if (r.seen === 'relight') ctx.sound('whoosh');
    else if (r.names || r.seen === 'blue') ctx.sound('right');
    else ctx.sound('tick');
  };

  /* ---------- what the hands can take hold of ---------- */
  const nextTester = (): Tester | null => {
    if (model.step === 'alkali') return 'red';
    if (model.step !== 'test' || !model.solution) return null;
    const f = model.found[model.solution];
    return !f.cathode ? 'lit' : model.solution === 'dilute' ? 'glow' : 'blue';
  };
  const register = (o: CellSet): void => {
    for (const s of SOLUTIONS)
      bench.part<'bulb'>({
        object: o.bottles[s],
        mover: movers.bottles[s],
        hint: () => !busy() && ((model.step === 'fill' && s === 'dilute') || (model.step === 'refill' && !model.both(s))),
        enabled: () => !busy(),
        tip: new THREE.Vector3(0, 0.15, 0),
        spots: () => [{ id: 'bulb', at: new THREE.Vector3(0.08, BENCH + 0.9, 0), r: 0.3 }],
        drop(spot) {
          if (!spot || !pour(s)) movers.bottles[s].send(S.bottles[s]);
        },
        tap: () => void pour(s),
      });
    for (const l of LEADS)
      bench.part<Side>({
        object: o.clips[l],
        mover: movers.clips[l],
        hint: () => model.step === 'leads' && !busy() && !model.leads[l],
        enabled: () => !busy(),
        spots: (): Spot<Side>[] => SIDES.map((s) => ({ id: s, at: terminal(s), r: 0.16 })),
        drop(spot) {
          if (spot) clip(l, spot);
          else settle();
        },
        tap: () => bench.say(`Drag the ${l} clip to the metal rod under one of the tubes.`, 4),
      });
    let from = 0;
    let done = false;
    bench.handle(
      {
        object: o.lever,
        enabled: () => !busy(),
        onGrab(ray) {
          from = bench.at(ray, S.lever.z)?.y ?? 0;
          done = false;
        },
        onDrag(ray) {
          const p = bench.at(ray, S.lever.z);
          if (!p || done || Math.abs(p.y - from) < 0.03) return;
          if (p.y > from !== model.on) flip();
          done = true;
        },
        onTap: flip,
      },
      () => model.step === 'on' && !busy(),
    );
    for (const t of TESTERS)
      bench.part<Side>({
        object: o.testers[t],
        mover: movers.testers[t],
        hint: () => !busy() && nextTester() === t,
        enabled: () => !busy(),
        spots: (): Spot<Side>[] => SIDES.map((s) => ({ id: s, at: S.jet[s], r: 0.16 })),
        drop(spot) {
          if (!spot || !test(t, spot)) movers.testers[t].send(S.testers[t]);
        },
        tap: () => bench.say(`Drag the ${TESTER_NAMES[t]} to the jet at the top of a tube.`, 4),
      });
  };

  /* ---------- moving the exhibit ---------- */
  const v = new THREE.Vector3();
  const leave = new THREE.Vector3();
  const lip = new THREE.Vector3();
  const colour = new THREE.Color();
  const paper = { blue: new THREE.Color(paperOf('blue')), red: new THREE.Color(paperOf('red')), white: new THREE.Color(0xf6f3ea) };

  const pose = (o: CellSet, dt: number): void => {
    /* the solution in the cell and the gas above it */
    const level = (s: Side): number => {
      const gas = model.volume(s);
      const dry = H.foot + 0.004;
      const top = surface(gas) + (s === model.cathode ? risen * (H.jet - 0.02 - surface(gas)) : 0);
      return dry + (top - dry) * smooth(0.25, 1, full);
    };
    for (const s of SIDES) {
      const y = level(s);
      const w = o.water[s];
      w.visible = full > 0.26;
      w.scale.y = Math.max(0.001, Math.min(y, H.zero) - H.foot);
      const gas = o.gas[s];
      const green = model.solution === 'concentrated' && model.joined && s !== model.cathode && model.seconds > 0;
      gas.visible = green && full > 0.9 && H.zero - y > 0.003;
      gas.position.y = BENCH + y;
      gas.scale.y = Math.max(0.001, H.zero - y);
      gas.material.color.set(CHLORINE);
      gas.material.opacity = 0.5;
      const open = (pouring && full > 0.2 && full < 1) || (testing?.side === s && testing.t > 0.55 && testing.t < HELD - 0.3) ? 1 : 0;
      o.taps[s].rotation.z += ((open * Math.PI) / 2 - o.taps[s].rotation.z) * damp(12, dt);
    }
    o.low.visible = full > 0.05;
    const out = SIDES.reduce((sum, s) => sum + model.volume(s), 0);
    o.bulb.set(o.bulb.vessel.floor, full < 0.1 ? 0 : RESERVOIR.low * smooth(0.1, 1, full) + (RESERVOIR.high - RESERVOIR.low) * clamp(out / 80, 0, 1));

    /* the bottles and the stream */
    for (const s of SOLUTIONS) {
      const b = o.bottles[s];
      const tip = pouring?.s === s ? smooth(CARRY, CARRY + 0.35, pouring.t) * (1 - smooth(CARRY + POUR, CARRY + POUR + 0.3, pouring.t)) : 0;
      b.rotation.z = tip * S.tip;
      if (pouring?.s !== s) continue;
      if (tip > 0.75) {
        lip.set(-0.02, S.bottle.h * 1.34, 0).applyAxisAngle(leave.set(0, 0, 1), b.rotation.z).add(b.position);
        o.stream.set(lip, v.copy(S.into).setX(0.02), 0.008);
      } else o.stream.hide();
    }
    if (!pouring) o.stream.hide();

    /* the leads, the switch */
    for (const l of LEADS) {
      const c = o.clips[l].position;
      v.set(c.x, c.y - 0.08, c.z);
      o.leads[l].set(v, leave.set(c.x > -0.38 ? -0.09 : -0.03, 0.004, 0.07));
    }
    throwT += ((model.on ? 1 : 0) - throwT) * damp(14, dt);
    o.lever.rotation.x = S.throw.off + (S.throw.on - S.throw.off) * throwT;

    /* bubbles at the electrodes, and ions on their way */
    let n = 0;
    const running = model.on && full >= 1;
    if (running)
      for (const s of SIDES) {
        const gas = model.gasAt(s);
        const count = gas === 'oxygen' ? 16 : gas === 'chlorine' ? 28 : 34;
        const top = level(s);
        for (let j = 0; j < count && n < o.bubbles.count; j++, n++) {
          const f = (time * 0.75 + j * 0.618034 + (s === 'left' ? 0 : 0.3)) % 1;
          const y0 = H.foot + 0.02 + ((j * 0.37) % 1) * (H.electrode - H.foot - 0.02);
          const a = j * 2.4 + Math.sin(time * 3 + j) * 0.4;
          const r = 0.013 + 0.011 * Math.min(1, f * 2);
          o.bubbles.set(n, S.sides[s].x + Math.cos(a) * r, BENCH + y0 + (top - y0) * f, Math.sin(a) * r, 0.0035 + 0.0016 * ((j * 7) % 3));
        }
      }
    for (; n < o.bubbles.count; n++) o.bubbles.set(n, 0, 0, 0, 0);
    o.bubbles.done();
    for (const [specks, positive] of [[o.cations, true], [o.anions, false]] as const) {
      const to = model.cathode ? (positive ? model.cathode : other(model.cathode)) : null;
      const few = positive || model.solution === 'concentrated' ? specks.count : specks.count / 2;
      for (let j = 0; j < specks.count; j++) {
        if (!running || !to || j >= few) {
          specks.set(j, 0, 0, 0, 0);
          continue;
        }
        // from the bulb's side, along the pipe to its tube, and up to the electrode
        const f = (time * 0.16 + j / few + (positive ? 0 : 0.04)) % 1;
        const x0 = -S.sides[to].x * 0.55;
        const x1 = S.sides[to].x;
        const along = Math.min(1, f / 0.75);
        const up = Math.max(0, (f - 0.75) / 0.25);
        const size = 0.0068 * Math.min(1, f * 12, (1 - f) * 12);
        specks.set(j, x0 + (x1 * 0.93 - x0) * along, BENCH + H.bridge + (positive ? 0.004 : -0.004) + up * 0.05, 0.016 + 0.012 * up, size);
      }
      specks.done();
    }

    /* the testers: flames, embers and papers */
    const r = testing && testing.t > 0.6 ? testing : null;
    const seen = r?.result?.seen;
    const since = r ? r.t - 0.6 : 0;
    for (const t of TESTERS) o.testers[t].rotation.z += ((testing?.tester === t ? S.lean : 0) - o.testers[t].rotation.z) * damp(9, dt);
    const popped = r?.tester === 'lit' && seen === 'pop';
    o.flames.lit.object.position.set(0, 0.002, 0);
    o.flames.lit.set(r?.tester === 'lit' && seen === 'brighter' ? 1.5 : 0.7, 0, dt, ctx.reducedMotion, popped ? 0.03 : 0.05);
    o.flames.glow.set(r?.tester === 'glow' && seen === 'relight' ? clamp(since * 3, 0, 1.1) : 0, 0, dt, ctx.reducedMotion, 0.055);
    o.ends.glow.material.emissiveIntensity = ctx.reducedMotion ? 1.4 : 1.4 + 0.5 * Math.sin(time * 6);
    for (const t of ['blue', 'red'] as const) {
      colour.copy(paper[t]);
      if (r?.tester === t && seen === 'bleach') {
        // chlorine is acidic in water, so the blue paper turns red first; then it is bleached
        if (t === 'blue') colour.lerp(paper.red, smooth(0.1, 0.6, since));
        colour.lerp(paper.white, smooth(0.8, 1.6, since));
      } else if (r?.tester === t && seen === 'blue') colour.lerp(paper.blue, smooth(0.3, 1, since));
      o.ends[t].material.color.copy(colour);
    }
    if (flash >= 0) {
      flash += dt;
      const f = Math.min(1, flash / 0.45);
      const at = S.jet[testing?.side ?? side];
      for (let i = 0; i < o.flash.count; i++) o.flash.set(i, at.x + Math.cos(i * 0.8) * 0.02 * (1 + f), at.y + 0.01 + (i / o.flash.count) * 0.12 * (0.3 + f), 0.05, 0.9 * (1 - f));
      o.flash.done(f < 1);
      if (f >= 1) flash = -1;
    }

    o.draw({
      solution: model.solution,
      sides: Object.fromEntries(
        SIDES.map((s) => [s, { end: model.cathode ? (s === model.cathode ? 'cathode' : 'anode') : null, gas: model.gasAt(s), volume: model.volume(s), named: model.named(s) && !(testing?.side === s && testing.t < 0.6) }]),
      ) as Parameters<CellSet['draw']>[0]['sides'],
      alkaline: model.alkaline && !(testing && testing.t < 0.6),
    });
  };

  const clock = (): string => `${Math.floor(model.seconds / 60)} min ${String(Math.floor(model.seconds % 60)).padStart(2, '0')} s`;
  const task = (): string => {
    if (pouring) return 'The taps are opened so that the solution fills both tubes. Then they are shut.';
    switch (model.step) {
      case 'fill':
        return 'Pour one of the salt solutions into the cell.';
      case 'leads':
        return 'Clip one lead to each electrode, under the tubes.';
      case 'on':
        return 'Switch on. Watch both electrodes.';
      case 'run':
        return model.enough ? 'There is enough gas to test. Switch off, or let the timer stop the current after 10 minutes.' : 'Gas collects in both tubes. Compare the volumes.';
      case 'test': {
        const f = model.found[model.solution!];
        if (f.cathode || f.anode) return `Now test the gas at the ${f.cathode ? 'anode' : 'cathode'}.`;
        return 'Test the gas in each tube. Hold a splint or a litmus paper at the jet on top.';
      }
      case 'alkali':
        return 'Now test what is left in the solution. Hold the damp red litmus paper at the jet of the cathode.';
      case 'refill': {
        const next = SOLUTIONS.find((s) => !model.both(s))!;
        return `Both gases are named. Pour in the ${next} solution and do it again.`;
      }
      default:
        return 'Hydrogen forms at the cathode both times. The gas at the anode depends on the concentration.';
    }
  };

  /** The button that takes the next step, whatever it is. */
  const next = (): { label: string; run: () => void } | null => {
    if (busy()) return null;
    switch (model.step) {
      case 'fill':
        return { label: 'Pour the dilute solution', run: () => void pour('dilute') };
      case 'leads':
        return {
          label: 'Clip on the leads',
          run: () => {
            if (model.leads.black === 'right' || model.leads.red === 'left') {
              clip('black', 'right');
              clip('red', 'left');
            } else {
              clip('black', 'left');
              clip('red', 'right');
            }
          },
        };
      case 'on':
        return { label: 'Switch on', run: flip };
      case 'run':
        return { label: 'Switch off', run: flip };
      case 'refill': {
        const s = SOLUTIONS.find((x) => !model.both(x))!;
        return { label: `Pour the ${s} solution`, run: () => void pour(s) };
      }
      default:
        return null;
    }
  };

  const tags = new Map<string, THREE.Vector3>();
  const tag = (id: string, x: number, y: number, z: number, text: string, sub?: string): SimLabel => {
    let p = tags.get(id);
    if (!p) tags.set(id, (p = new THREE.Vector3()));
    return { id, position: bench.world(x, y, z, p), text, ...(sub ? { sub } : {}) };
  };
  const SEEN: Record<Result['seen'], string> = { pop: 'Pop', relight: 'It relights', brighter: 'Burns more brightly', bleach: 'Bleached', blue: 'Turns blue', none: 'No change', wrong: 'Not this test' };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      set = rig.begin();
      register(set);
      bench.hands.start();
      pose(set, 0.001);
    },
    update(dt) {
      if (!set) return;
      time += dt;
      if (pouring) {
        pouring.t += dt;
        const old = pouring.t < CARRY ? full : clamp((pouring.t - CARRY - 0.3) / (POUR - 0.3), 0, 1);
        full = pouring.t < CARRY ? Math.max(0, full - dt / 0.3) : old;
        if (pouring.t >= CARRY + 0.3 && pouring.t - dt < CARRY + 0.3) ctx.sound('splash');
        if (pouring.t > CARRY + POUR + 0.35) {
          movers.bottles[pouring.s].send(S.bottles[pouring.s], 0.5);
          pouring = null;
          full = 1;
        }
      }
      if (!busy()) model.update(dt);
      if (wasOn && !model.on && model.seconds >= CELL.timer) {
        ctx.sound('ping');
        bench.say('The timer has stopped the current after 10 minutes. Test the gas in each tube.', 5);
      }
      wasOn = model.on;
      if (testing) {
        const was = testing.t;
        if (movers.testers[testing.tester].still || testing.t > 0.55) testing.t += dt;
        else testing.t = Math.min(0.54, testing.t + dt);
        if (was < 0.6 && testing.t >= 0.6 && testing.result) reveal(testing.result);
        if (testing.t > HELD) {
          movers.testers[testing.tester].send(S.testers[testing.tester], 0.5);
          testing = null;
          if (model.solution && model.found[model.solution][side === model.cathode ? 'cathode' : 'anode'] && !model.both(model.solution)) side = other(side);
          else if (model.step === 'alkali') side = model.cathode!;
        }
      }
      // for the test of the solution, the gas is let out until the solution stands in the jet
      const up = testing?.tester === 'red' && testing.result?.seen === 'blue';
      if (up && testing!.t > 0.3) letOut = true;
      if (letOut) risen = Math.min(1, risen + dt / 0.4);
      if (model.solved && !wasSolved) ctx.sound('bell');
      wasSolved = model.solved;
      set.screen.rise(dt);
      bench.step(dt);
      pose(set, dt);
    },
    get solved() {
      return model.solved && !testing;
    },
    hint() {
      switch (model.step) {
        case 'fill':
          return 'Drag a bottle to the glass bulb in the middle.';
        case 'leads':
          return 'Drag the red clip and the black clip to the metal rods under the two tubes. Either way round will work.';
        case 'on':
        case 'run':
          return 'The switch is on the front of the d.c. supply. The orange ions are positive and the purple ions are negative.';
        case 'test':
          return 'Try a lighted splint, a glowing splint or damp blue litmus paper. Look at the colour of the gas as well.';
        case 'alkali':
          return `The cathode is the ${model.cathode}-hand electrode, joined to the black lead.`;
        case 'refill':
          return 'The cell is rinsed with water before the other solution goes in.';
        default:
          return 'The solution left in the cell is alkaline, because Na⁺ and OH⁻ ions are left behind.';
      }
    },
    readout() {
      return [
        { label: 'In the cell', value: !model.solution ? 'empty' : `${model.solution} NaCl(aq), ${model.on ? `0.50 A for ${clock()}` : model.enough && model.cathode ? `${testing ? 'testing' : 'next test'} at the ${side === model.cathode ? 'cathode, on the' : 'anode, on the'} ${side}` : 'current off'}` },
        { label: 'Your task', value: bench.note || task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      const n = next();
      const can = !busy() && !model.on && model.enough;
      const swap = model.joined && !model.seconds;
      return [
        { id: 'next', label: n?.label ?? 'Next step', disabled: !n, run: () => n?.run() },
        {
          id: 'other',
          label: swap ? 'Swap the leads' : can ? `Go to the ${side === model.cathode ? 'anode' : 'cathode'}` : 'Other electrode',
          disabled: busy() || model.on || !(swap || can),
          run: () => {
            if (swap) clip('red', model.leads.black!);
            else side = other(side);
          },
        },
        ...TESTERS.map((t) => ({ id: t, label: TESTER_LABELS[t], disabled: !can, run: () => void test(t, side) })),
      ];
    },
    labels(): SimLabel[] {
      if (!set) return [];
      const list: SimLabel[] = [];
      if (testing?.result && testing.t > 0.7) list.push(tag('seen', 0, BENCH + 0.82, 0, SEEN[testing.result.seen]));
      return list;
    },
    stop() {
      bench.dispose();
      set = null;
      rig.end();
    },
  };
}
