// Shatter the glass: a wine glass is tapped, and the player sings its note back until it breaks. A strip shows how high the
// note is, and a bar how far the glass shakes. Who has no microphone looks for the note with two buttons. The bench is the
// station's own (world/exhibits/beach/beach-glass.ts), the rules are in shatter-glass.model.ts.
import * as THREE from 'three';
import { rng } from '../../core/math';
import type { CameraShot } from '../../core/types';
import type { SimContext, SimLabel } from '../../stations/sims/types';
import { h } from '../../ui/dom';
import { type GlassRig, type GlassState, paintRims, PLACE } from '../../world/exhibits/beach/beach-glass';
import type { MiniControl, MiniFactory, MiniHud, Points } from '../types';
import { Loudness, type Trouble } from './scream-meter.mic';
import { type Heard, type How, listen, ROUNDS, RULES, ShatterModel, SILENCE } from './shatter-glass.model';
import './shatter-glass.css';

const WHY: Record<Trouble, string> = {
  unavailable: 'This page cannot use a microphone here.',
  blocked: 'The browser did not allow the microphone.',
  none: 'No microphone was found.',
  busy: 'The microphone did not start. Another program may be using it.',
};
/** seconds the glass's own note is played, and the look at the pieces */
const NOTE = 1.7;
const LOOK = 3.6;
/** the strip's ends, in hertz: each octave takes the same length */
const STRIP = { low: 130, high: 700 } as const;
const along = (f: number): number => Math.min(1, Math.max(0, Math.log(f / STRIP.low) / Math.log(STRIP.high / STRIP.low)));
const RAD = Math.PI / 180;

type Stage = 'idle' | 'asking' | 'trouble' | 'play';

export const create: MiniFactory = (ctx, seed) => {
  const rig = ctx.world.rigs['beach-glass'] as GlassRig;
  const R = rng(seed);
  const starts = ROUNDS.map(() => (R() < 0.5 ? 0.74 + R() * 0.1 : 1.18 + R() * 0.1));
  let stage: Stage = 'idle';
  let how: How = 'hand';
  let trouble: Trouble | null = null;
  let mic: Loudness | null = null;
  let model = new ShatterModel('hand', starts);
  let heard: Heard = SILENCE;
  let quiet = 0;
  /** how loud the room is by itself, in decibels: the quietest it has been, slowly forgotten */
  let room = -50;
  let time = 0;
  let playing = 0;
  let which = 0;
  let looked = 0;
  let flash: MiniHud['flash'] = null;
  let flashFor = 0;
  let crash = 0;
  type Voice = ReturnType<SimContext['voice']>;
  let note: Voice | null = null;
  let tone: Voice | null = null;
  let noise: Voice | null = null;
  const shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 40 };

  /* ---- the panel: what to do in large letters, the strip of notes, and how far the glasses shake ---- */
  const say = h('p', { class: 'shg-say', attrs: { role: 'status', 'data-test': 'shatter-say' } });
  const marks = [0, 1].map(() => h('i', { class: 'shg-goal' }));
  const you = h('b', { class: 'shg-you' });
  const strip = h('div', { class: 'shg-strip', attrs: { role: 'img', 'aria-label': 'How high the note is' } }, ...marks, you);
  const ends = h('div', { class: 'shg-ends' }, h('span', {}, 'low'), h('span', {}, 'how high your note is'), h('span', {}, 'high'));
  const bars = [0, 1].map(() => {
    const fill = h('i', { class: 'shg-fill' });
    const name = h('span', {});
    return { fill, name, row: h('div', { class: 'shg-row' }, name, h('div', { class: 'shg-bar' }, fill)) };
  });
  const panel = h('div', { class: 'shg-panel' }, say, strip, ends, bars[0].row, bars[1].row);
  let said = '';
  const word = (): string => {
    if (stage === 'asking') return 'Choose Allow';
    if (stage === 'trouble') return 'No microphone';
    if (model.phase === 'broken') return 'It broke!';
    if (model.phase === 'late') return 'Time is up';
    if (playing > 0) return 'Listen';
    if (model.shake[0] > 0.72) return 'Hold it';
    if (how === 'hand') return model.shake[0] > 0.3 ? 'It is shaking' : 'Look for the note';
    if (heard.f === null) return 'Sing';
    const f = heard.f;
    const goal = model.glass.notes[0];
    // the nearer of the note itself and the one an octave lower
    const to = Math.abs(Math.log(f / goal)) < Math.abs(Math.log((2 * f) / goal)) ? goal : goal / 2;
    const off = f / to - 1;
    return Math.abs(off) < 0.022 ? 'Hold it' : off < 0 ? (off < -0.09 ? 'Much higher' : 'A little higher') : off > 0.1 ? 'Much lower' : 'A little lower';
  };
  const draw = (): void => {
    const text = word();
    if (text !== said) say.textContent = said = text;
    panel.dataset.cue = text === 'Hold it' || text === 'It broke!' ? 'good' : text === 'Listen' ? 'listen' : '';
    const g = model.glass;
    const f = how === 'hand' ? model.f : heard.f;
    you.hidden = f === null || stage !== 'play';
    if (f !== null) you.style.left = `${(along(f) * 100).toFixed(2)}%`;
    // singing in tune is hard enough, so the strip shows the glass's note and the same note an octave lower
    marks.forEach((m, i) => {
      m.hidden = how === 'hand' || stage !== 'play';
      m.style.left = `${(along(g.notes[0] / (i + 1)) * 100).toFixed(2)}%`;
    });
    bars.forEach((b, i) => {
      b.row.hidden = i >= g.notes.length || stage !== 'play';
      const label = g.notes.length < 2 ? 'Shaking' : i ? 'Keep whole' : 'Break this';
      if (b.name.textContent !== label) b.name.textContent = label;
      b.fill.style.transform = `scaleX(${(model.broken[i] ? 1 : Math.min(1, model.shake[i] ?? 0)).toFixed(3)})`;
      b.row.classList.toggle('is-other', i === 1);
    });
  };

  const play = (i = 0): void => {
    playing = NOTE;
    which = i;
    note ??= ctx.voice('sine', model.glass.notes[i]);
  };
  const begin = (next: How): void => {
    how = next;
    stage = 'play';
    model = new ShatterModel(how, starts);
    rig.sweep();
    play();
  };
  const ask = (): void => {
    stage = 'asking';
    trouble = null;
    const m = (mic = new Loudness());
    void m.open().then((wrong) => {
      if (mic !== m || stage !== 'asking') return m.close();
      if (wrong) {
        trouble = wrong;
        stage = 'trouble';
      } else begin('mic');
    });
  };
  const go = (): void => {
    model.next();
    looked = 0;
    flash = null;
    rig.sweep();
    if (!model.over) play();
  };

  const spots = (): number[] => (model.glass.notes.length > 1 ? [PLACE.left, PLACE.right] : [PLACE.one]);
  const pose = (): void => {
    const at = spots();
    const glasses = at.map((x, i): GlassState => ({
      x,
      shake: (model.shake[i] ?? 0) + (playing > 0 && which === i ? 0.25 * (playing / NOTE) ** 2 : 0),
      broken: !!model.broken[i],
      water: model.glass.water,
      cloth: false,
    })) as [GlassState, GlassState?];
    const view = { glasses, time, cone: 0 };
    rig.pose(view);
    rig.draw(paintRims(view, at.length > 1 ? ['Break this one', 'Leave this one whole'] : [model.glass.name]));
  };
  const aim = (): void => {
    const { aspect } = ctx.camera;
    const wide = aspect >= 1.25;
    shot.fov = 36;
    const t = Math.tan((shot.fov / 2) * RAD);
    // the glasses behind their guard, between the panel at the top and the dock at the bottom
    const far = Math.max(0.56 / (t * aspect), 0.86 / t);
    const x = wide ? 0.12 : 0.2;
    rig.root.updateWorldMatrix(true, false);
    rig.root.localToWorld(shot.position.set(x, 1.5, far));
    rig.root.localToWorld(shot.target.set(x, wide ? 1.24 : 1.2, 0));
  };

  const task = (): string => {
    const g = model.glass;
    if (stage === 'asking') return 'Your browser asks whether this page may use the microphone. Choose Allow.';
    if (stage === 'trouble') return `${WHY[trouble!]} You can look for the note with two buttons.`;
    if (model.phase === 'broken') return `${g.notes[0]} Hz is the natural frequency of this glass. At any other note it stays whole.`;
    if (model.phase === 'late') return `The note was ${g.notes[0]} Hz.`;
    if (playing > 0) return which ? 'This is the note of the glass that must stay whole.' : 'This is the note of the glass.';
    const two = g.notes.length > 1 ? ' Break the left glass and leave the right one whole.' : '';
    return how === 'mic' ? `Sing its note and hold it. No need to shout. Too high? Sing it an octave lower.${two}` : `Change the note until the glass shakes the most, then hold it.${two}`;
  };

  return {
    get shot() {
      aim();
      return shot;
    },
    start(as) {
      if (stage !== 'idle') return;
      rig.setLive(true);
      if (as === 'mic') ask();
      else begin('hand');
      draw();
      pose();
    },
    update(dt) {
      if (stage === 'idle' || model.over) return;
      time += dt;
      flashFor -= dt;
      if (flashFor <= 0) flash = null;
      if (stage === 'play') {
        playing = Math.max(0, playing - dt);
        note?.set(0.3 * (playing / NOTE) ** 1.5, model.glass.notes[which] ?? model.glass.notes[0]);
        if (how === 'mic') {
          const w = playing > 0 ? null : mic?.wave();
          let now = SILENCE;
          if (w) {
            now = listen(w.samples, w.rate, room);
            if (now.f === null) {
              // nobody sings: this is the room
              const loud = mic!.read();
              room = loud < room ? loud : Math.min(-34, room + dt * 2);
            }
          }
          // a breath of a moment does not lose the note
          quiet = now.f === null ? quiet + dt : 0;
          if (now.f !== null) heard = heard.f !== null && Math.abs(Math.log(now.f / heard.f)) < 0.12 ? { f: heard.f + (now.f - heard.f) * 0.5, strength: now.strength } : now;
          else if (quiet > 0.18) heard = SILENCE;
        } else {
          heard = playing > 0 ? SILENCE : model.tone;
          tone ??= ctx.voice('triangle', model.f);
          tone.set(playing > 0 || model.phase !== 'sing' ? 0 : 0.09, heard.f ?? model.f);
        }
        const broke = model.step(dt, heard, playing > 0);
        if (broke !== null) {
          rig.smash(spots()[broke], model.glass.water);
          ctx.sound('ping');
          crash = 0.5;
          noise ??= ctx.voice('noise', 7000);
          flash = broke ? { tone: 'wrong', text: `That was the wrong glass: ${RULES.wrong} points less` } : { tone: 'right', text: `Shattered! +${model.points[model.round]} points` };
          flashFor = 3;
        } else if (model.phase === 'late' && looked === 0) {
          ctx.sound('wrong');
          flash = { tone: 'wrong', text: `It is still whole. +${model.points[model.round]} points` };
          flashFor = 3;
        }
        crash = Math.max(0, crash - dt);
        noise?.set(0.5 * (crash / 0.5) ** 3, 7000);
        if (model.phase !== 'sing') {
          looked += dt;
          if (looked > LOOK) go();
        }
      }
      rig.step(dt);
      if (!model.over) {
        pose();
        draw();
      }
    },
    hud(): MiniHud {
      const m = model;
      const g = m.glass;
      const controls: MiniControl[] = [];
      if (stage === 'trouble') {
        controls.push({ id: 'retry', label: 'Try the microphone again', run: ask }, { id: 'without', label: 'Play without it', main: true, run: () => begin('hand') });
      } else if (stage === 'play' && m.phase !== 'sing') controls.push({ id: 'next', label: m.round === ROUNDS.length - 1 ? 'Finish' : 'Next glass', main: true, run: go });
      else if (stage === 'play') {
        if (how === 'hand') controls.push({ id: 'lower', label: 'Lower', icon: 'left', repeat: true, keys: ['ArrowLeft', 'ArrowDown'], disabled: playing > 0, run: () => m.turn(-1) });
        controls.push({ id: 'hear', label: 'Hear the glass', main: how === 'mic', disabled: playing > 0, keys: ['KeyH'], run: () => play(0) });
        if (how === 'hand') controls.push({ id: 'higher', label: 'Higher', icon: 'right', repeat: true, keys: ['ArrowRight', 'ArrowUp'], disabled: playing > 0, run: () => m.turn(1) });
      }
      const labels: SimLabel[] = stage === 'play' && !m.over && g.notes.length > 1 ? spots().flatMap((x, i) => (m.broken[i] ? [] : [{ id: `g${i}`, position: rig.above(x), text: i ? 'Leave whole' : 'Break this' }])) : [];
      const f = how === 'hand' ? m.f : heard.f;
      return {
        timeLeft: null,
        progress: m.over ? 1 : m.phase === 'sing' ? m.left / RULES.seconds : 0,
        score: m.score,
        round: Math.min(m.round, ROUNDS.length - 1) + 1,
        task: task(),
        readout: [
          { label: 'Your note', value: stage !== 'play' || f === null ? '–' : `${Math.round(f)} Hz` },
          { label: 'This glass', value: m.phase === 'sing' ? `${m.worth} points` : `${m.points[m.round]} points` },
        ],
        controls,
        labels,
        flash,
      };
    },
    get panel() {
      return stage === 'idle' ? null : panel;
    },
    get over() {
      return model.over;
    },
    get score() {
      return model.score;
    },
    breakdown: (): Points[] => ROUNDS.map((r, i) => ({ label: `${r.name}: ${r.notes[0]} Hz`, points: model.points[i] })),
    stop() {
      const m = mic;
      mic = null;
      m?.close();
      for (const v of [note, tone, noise]) v?.stop();
      note = tone = noise = null;
      rig.setLive(false);
      rig.sweep();
      rig.pose({ glasses: [{ x: PLACE.one, shake: 0, broken: false, water: false, cloth: false }], time: 0, cone: 0 });
    },
  };
};
