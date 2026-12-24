// Campfire choir: the singer on the stage sings, and the student answers on the eight chime bars by striking them with
// a finger or the mouse. First: is the second note higher or lower? Then: which bar is it, counted from do? Then a
// tune of four or five notes to play back. The model (campfire-choir.model.ts) holds the notes, the rounds and the
// points; this file sounds the notes, lights and swings the bars and reads the hand. After a miss the bars light up in
// the order of the notes and the panel names them, so that the pattern can be learned without hearing it.
import * as THREE from 'three';
import { MINIGAMES } from '../../game/data';
import { fittedShot } from '../../stations/arrows';
import { Hands } from '../../stations/hands';
import type { SimContext, SimLabel } from '../../stations/sims/types';
import { CHIMES_RIG, type ChimesRig } from '../../world/beach/chimes';
import { SINGER, STAGE } from '../../world/beach/layout';
import { localView } from '../../world/fair/views';
import type { MiniFactory, MiniHud } from '../types';
import './campfire-choir.css';
import { BARS, ChoirModel, HZ, NAMES, type Outcome } from './campfire-choir.model';

const ID = 'campfire-choir';

export const create: MiniFactory = (ctx, seed) => {
  const rig = ctx.world.rigs[CHIMES_RIG] as ChimesRig;
  const seconds = MINIGAMES.find((g) => g.id === ID)?.seconds ?? 75;
  const wide = fittedShot(localView(rig.root, rig.shot), ctx.camera, 1.75);
  const narrow = fittedShot(localView(rig.root, rig.narrow), ctx.camera, 1.36);
  const mouth = new THREE.Vector3(SINGER.x, STAGE.y + 1.95, SINGER.z);
  let model: ChoirModel | null = null;
  let hands: Hands | null = null;
  let running = false;
  /** the bar the arrow keys and the buttons point at */
  let cursor = 0;
  /** by bar: how strongly it still swings and shines, and the time since it was struck */
  const bars = Array.from({ length: BARS }, () => ({ swing: 0, lit: 0, t: 0 }));
  let mallet = { bar: 0, t: 1 };
  /** the notes that sound now; each is a pure tone that dies away */
  let tones: { v: ReturnType<SimContext['voice']>; t: number; loud: number; long: number }[] = [];
  /** the singer's note on screen */
  let sung: { text: string; t: number } | null = null;
  let round = -1;

  const ring = (bar: number, loud: number, long: number) => tones.push({ v: ctx.voice('sine', HZ[bar]), t: 0, loud, long });
  const strike = (bar: number) => {
    if (!model?.canStrike) return;
    cursor = bar;
    model.strike(bar);
  };
  /** Sound and show whatever the model has played since the last frame. */
  const play = () => {
    for (const s of model?.heard() ?? []) {
      if (s.by === 'singer') {
        ring(s.bar, 0.42, 0.42);
        // while the student listens the note stays a secret; once the bars show it, it has its name
        sung = { text: s.lit ? NAMES[s.bar] : 'la la', t: 0 };
      } else {
        ring(s.bar, 0.5, 0.3);
        mallet = { bar: s.bar, t: 0 };
      }
      if (s.lit) Object.assign(bars[s.bar], { lit: 1, swing: s.by === 'student' ? 0.13 : 0.05, t: 0 });
    }
  };
  const draw = (dt: number) => {
    bars.forEach((b, i) => {
      b.t += dt;
      b.lit *= Math.exp(-dt * 2.6);
      b.swing *= Math.exp(-dt * 1.6);
      const pointed = model?.canStrike && i === cursor ? 0.08 : 0;
      rig.setBar(i, -b.swing * Math.cos(b.t * 5.2) * (ctx.reducedMotion ? 0.3 : 1), Math.max(b.lit > 0.02 ? b.lit : 0, pointed));
    });
    mallet.t += dt;
    const ready = model?.canStrike ?? false;
    const swinging = mallet.t < 0.22;
    rig.setMallet(running && (ready || swinging) ? (swinging ? mallet.bar : cursor) : null, swinging ? 1 - Math.abs(mallet.t - 0.05) / 0.17 : 0);
  };
  const quiet = () => {
    for (const x of tones) x.v.stop();
    tones = [];
  };

  let flashed: Outcome | null = null;
  let flash: MiniHud['flash'] = null;

  return {
    get shot() {
      return (ctx.camera.aspect < 1 ? narrow : wide).get();
    },
    start() {
      if (running) return;
      running = true;
      model = new ChoirModel(seed, seconds);
      model.start();
      round = -1;
      hands = new Hands({ ...ctx, done: () => true }, ctx.world.dynamic);
      hands.add({ object: rig.row, enabled: () => !!model?.canStrike, onGrab: (ray) => strike(rig.barAt(ray)) });
      hands.start();
    },
    update(dt) {
      if (!running || !model) return;
      model.step(dt);
      play();
      if (model.index !== round) {
        round = model.index;
        cursor = model.round.given ?? 0;
      }
      tones = tones.filter((x) => {
        x.t += dt;
        x.v.set(x.t < 0.03 ? x.loud * 0.6 : x.loud * Math.exp(-Math.max(0, x.t - 0.06) / x.long));
        if (x.t < x.long * 5) return true;
        x.v.stop();
        return false;
      });
      if (sung && (sung.t += dt) > 0.5) sung = null;
      draw(dt);
      hands?.update(dt);
    },
    hud(): MiniHud {
      const m = model;
      if (!m || m.phase === 'idle') return { timeLeft: seconds, score: 0, round: 1, task: '', readout: [], controls: [], labels: [], flash: null };
      const r = m.round;
      if (m.outcome !== flashed) {
        flashed = m.outcome;
        flash = flashed ? { tone: flashed.right ? 'right' : 'wrong', text: flashed.text } : null;
      }
      const given = r.given === null ? '' : NAMES[r.given];
      const task =
        m.phase === 'singing'
          ? m.showing
            ? 'Watch the bars light up in the order of the notes.'
            : 'Listen to the singer.'
          : r.kind === 'higher'
            ? `The first note was ${given}. Was the second one higher or lower? Strike any bar on that side of it.`
            : r.kind === 'find'
              ? `The first note was ${given}. Strike the bar of the second note.`
              : `Play the ${r.notes.length} notes back in order. You have played ${m.struck.length}.`;
      // the pattern in words once it is no longer a secret: after an outcome, and during a second try
      const known = m.attempt === 2 || m.phase === 'outcome';
      const labels: SimLabel[] = [];
      if (running) {
        if (sung) labels.push({ id: 'singer', position: mouth, text: sung.text });
        if (r.given !== null) labels.push({ id: 'given', position: rig.root.localToWorld(rig.above(r.given)), text: given, sub: 'first note' });
        if (known && r.kind !== 'higher') {
          // number the bars in the order they are played, so that a tune can be read off them
          const order = new Map<number, number[]>();
          r.notes.forEach((n, i) => order.set(n, [...(order.get(n) ?? []), i + 1]));
          for (const [n, places] of order) if (n !== r.given) labels.push({ id: `n${n}`, position: rig.root.localToWorld(rig.above(n)), text: r.kind === 'tune' ? places.join(', ') : NAMES[n] });
        }
      }
      return {
        timeLeft: m.timeLeft,
        score: m.score,
        round: m.index + 1,
        task,
        readout: [
          { label: r.kind === 'tune' ? 'The tune' : 'The notes', value: known ? m.line.map((n) => NAMES[n]).join(', ') : m.line.map((n, i) => (i === 0 && r.given !== null ? given : '?')).join(', ') },
          { label: 'Your notes', value: m.struck.length ? m.struck.map((n) => NAMES[n]).join(', ') : m.attempt === 2 ? 'Second try' : 'None yet' },
          { label: 'Mallet at', value: NAMES[cursor] },
        ],
        controls: [
          { id: 'left', label: 'Lower bar', icon: 'left', repeat: true, keys: ['ArrowLeft', 'KeyA'], disabled: !m.canStrike || cursor === 0, run: () => (cursor = Math.max(0, cursor - 1)) },
          { id: 'strike', label: 'Strike', main: true, atPress: true, disabled: !m.canStrike, run: () => strike(cursor) },
          { id: 'right', label: 'Higher bar', icon: 'right', repeat: true, keys: ['ArrowRight', 'KeyD'], disabled: !m.canStrike || cursor === BARS - 1, run: () => (cursor = Math.min(BARS - 1, cursor + 1)) },
          { id: 'again', label: 'Hear it again', keys: ['ArrowUp', 'KeyR'], disabled: !m.canAsk, run: () => m.again() },
        ],
        labels,
        flash: m.phase === 'outcome' ? flash : null,
      };
    },
    get over() {
      return model?.phase === 'over';
    },
    get score() {
      return model?.score ?? 0;
    },
    stop() {
      if (!running) return;
      running = false;
      hands?.dispose();
      hands = null;
      quiet();
      sung = null;
      for (let i = 0; i < BARS; i++) {
        Object.assign(bars[i], { swing: 0, lit: 0, t: 0 });
        rig.setBar(i, 0, 0);
      }
      rig.setMallet(null, 0);
    },
  };
};
