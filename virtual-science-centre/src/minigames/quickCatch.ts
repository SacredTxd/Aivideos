// Quick catch at the nerve bay: six rulers fall one after another, each after a wait that is different every
// time, and the player catches each by pressing the model hand the moment it moves. The model
// (quickCatchModel.ts) holds the waits and the score; this file times the press and moves the exhibit.
// The catch is taken on the press, not the release, and timed to the press, not to the frame it lands in.
import * as THREE from 'three';
import { fittedShot } from '../stations/arrows';
import { Hands } from '../stations/hands';
import type { SimLabel } from '../stations/sims/types';
import { IDLE_VIEW, type ReflexRig } from '../world/exhibits/body/body-reflex';
import { localView } from '../world/fair/views';
import { CATCH, QuickCatchModel, type Result } from './quickCatchModel';
import type { MiniFactory, MiniHud } from './types';

/** the ruler and the hand, close up */
const VIEW = { position: [-1.0, 1.9, 2.35] as [number, number, number], target: [-1.18, 1.85, -0.5] as [number, number, number], fov: 50 };

/** what is written up after each ruler */
const WORDS: Record<Result['kind'], (r: Result) => string> = {
  caught: (r) => `Caught at ${r.cm} cm, after ${r.s.toFixed(2)} s. +${r.points} points`,
  early: () => 'Too soon: the ruler had not moved. No points for this one.',
  guess: (r) => `Caught at ${r.cm} cm, in under 0.10 s: that is a guess, not a reaction. No points for this one.`,
  missed: () => 'Missed: the whole ruler went by. No points for this one.',
};
const SHORT: Record<Result['kind'], (r: Result) => string> = {
  caught: (r) => `${r.cm} cm, ${r.s.toFixed(2)} s`,
  early: () => 'Too soon',
  guess: () => 'A guess',
  missed: () => 'Missed',
};

export const createQuickCatch: MiniFactory = (ctx, seed) => {
  const rig = ctx.rig as ReflexRig;
  const fitted = fittedShot(localView(rig.root, VIEW), ctx.camera, 0.72);
  const tag = new THREE.Vector3();
  let model: QuickCatchModel | null = null;
  let hands: Hands | null = null;
  let running = false;
  let shut = 0;
  let lastFrame = 0;
  let heard: QuickCatchModel['phase'] = 'idle';
  let flashFor: Result | null = null;
  let flash: MiniHud['flash'] = null;

  /** Close the hand now. */
  const grab = () => {
    if (!running || !model) return;
    const since = Math.min(0.05, Math.max(0, (performance.now() - lastFrame) / 1000));
    if (model.grab(since)) settled();
  };
  /** A ruler has been caught or has gone: the board writes it up. */
  const settled = () => {
    const r = model?.last;
    if (!r || !model) return;
    if (r.kind === 'caught') ctx.sound('thud');
    const caught = model.results.filter((x) => x.kind === 'caught').slice(-3);
    rig.draw({ ...IDLE_VIEW, catches: caught, note: r.kind === 'caught' ? `Caught at ${r.cm} cm` : r.kind === 'missed' ? 'Missed: not counted' : r.kind === 'guess' ? 'Under 5 cm: not counted' : 'Too soon: not counted' });
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      if (running) return;
      running = true;
      model = new QuickCatchModel(seed);
      model.start();
      lastFrame = performance.now();
      rig.draw(IDLE_VIEW);
      // the glowing ring shows what to press until the first ruler is done with
      hands = new Hands({ ...ctx, done: () => !!model?.results.length }, ctx.world.dynamic);
      hands.add({ object: rig.hand, hint: true, onGrab: grab });
      hands.start();
    },
    update(dt) {
      if (!running || !model) return;
      const before = model.results.length;
      model.step(dt);
      lastFrame = performance.now();
      if (model.results.length !== before) settled();
      if (model.phase !== heard) {
        heard = model.phase;
        // the clip clicks as it takes the ruler. Nothing is heard as it lets go: the ruler has to be seen
        if (heard === 'waiting') ctx.sound('click');
      }
      rig.setRuler(model.fallen);
      const closed = model.phase === 'shown' && model.last?.kind !== 'missed' ? 1 : 0;
      shut += (closed - shut) * (ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 40));
      rig.setFingers(shut);
      hands?.update(dt);
    },
    hud(): MiniHud {
      const m = model;
      if (!m || m.phase === 'idle') return { timeLeft: null, score: 0, round: 1, task: '', readout: [], controls: [], labels: [], flash: null };
      const r = m.last;
      const showing = !!r && (m.phase === 'shown' || m.phase === 'over');
      if (!showing) flashFor = null;
      else if (r && flashFor !== r) {
        flashFor = r;
        flash = { tone: r.kind === 'caught' ? 'right' : 'wrong', text: WORDS[r.kind](r) };
      }
      const best = m.quickest;
      const labels: SimLabel[] = [];
      if (running && showing && r?.kind === 'caught') labels.push({ id: 'mine', position: rig.hand.localToWorld(tag.set(-0.42, -0.06, 0)), text: `${r.cm} cm`, sub: `${r.s.toFixed(2)} s` });
      return {
        timeLeft: null,
        score: m.score,
        round: m.ruler,
        task: m.phase === 'hanging' ? 'Get ready: the next ruler is on its clip.' : showing ? (m.ruler >= CATCH.rulers ? 'That was the last ruler.' : 'The next ruler is on its way.') : 'Watch the ruler. Catch it the moment it moves.',
        readout: [
          { label: 'Your last ruler', value: r ? SHORT[r.kind](r) : 'None yet' },
          { label: 'Quickest catch', value: best ? SHORT.caught(best) : 'None yet' },
        ],
        controls: [{ id: 'release', label: 'Catch!', main: true, atPress: true, run: grab }],
        labels,
        flash: showing ? flash : null,
      };
    },
    get over() {
      return !!model?.over;
    },
    get score() {
      return model?.score ?? 0;
    },
    stop() {
      if (!running) return;
      running = false;
      hands?.dispose();
      hands = null;
      // the bay goes back to how the station leaves it
      rig.setRuler(0);
      rig.setFingers(0);
      rig.draw(IDLE_VIEW);
    },
  };
};
