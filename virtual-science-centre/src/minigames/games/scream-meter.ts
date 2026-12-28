// Scream meter: a ride on the roller coaster with the microphone on. A countdown leads to each of the three drops, a
// meter shows how loud the student is, and the loudest half second of every drop gives its points. Who has no
// microphone, or would rather not use it, presses a button as the car tips over the edge.
//
// The ride itself is the fair's own (src/world/fair/coaster.ts), and the times and the points come from
// scream-meter.model.ts. With the microphone on, the ride makes no sound, so that the meter hears the student only.
import { h } from '../../ui/dom';
import { COASTER_RIG, type CoasterRig } from '../../world/fair/coaster';
import { PLATFORM } from '../../world/fair/layout';
import { COASTER } from '../../world/fair/rides.model';
import type { MiniControl, MiniFactory, MiniHud } from '../types';
import './scream-meter.css';
import { Loudness, type Trouble } from './scream-meter.mic';
import { drops, Meter, MOST, rideTime, RULES, ScreamModel, type How } from './scream-meter.model';
import * as THREE from 'three';

const WHY: Record<Trouble, string> = {
  unavailable: 'This page cannot use a microphone here.',
  blocked: 'The browser did not allow the microphone.',
  none: 'No microphone was found.',
  busy: 'The microphone did not start. Another program may be using it.',
};

type Stage = 'idle' | 'asking' | 'trouble' | 'ride';

export const create: MiniFactory = (ctx) => {
  const rig = ctx.world.rigs[COASTER_RIG] as CoasterRig;
  // the start card is read with the platform and the lift hill in view
  const shot = { position: new THREE.Vector3(17, 3.2, -111.5), target: new THREE.Vector3(6, 7.5, -134), fov: 58 };
  let stage: Stage = 'idle';
  let how: How = 'hand';
  let trouble: Trouble | null = null;
  let mic: Loudness | null = null;
  let meter = new Meter();
  let model = new ScreamModel('hand');
  let seated = false;
  let ended = false;
  let voice: ReturnType<typeof ctx.voice> | null = null;
  let flash: MiniHud['flash'] = null;
  let flashFor = 0;
  let told = 0;
  let beat = '';

  /* ---- the panel: what to do now, in large letters, over the meter ---- */
  const say = h('p', { class: 'sm-say', attrs: { role: 'status', 'data-test': 'scream-say' } });
  const fillBar = h('i', { class: 'sm-fill' });
  const mark = h('b', { class: 'sm-mark' });
  const reading = h('span', { class: 'sm-reading vsc-num', attrs: { 'data-test': 'scream-reading' } });
  const bar = h('div', { class: 'sm-bar', attrs: { role: 'img', 'aria-label': 'Loudness' } }, fillBar, mark);
  const panel = h('div', { class: 'sm-panel' }, say, h('div', { class: 'sm-meter' }, bar, reading));
  const shown = { say: '', kind: '', reading: '' };
  const cueText = (): [kind: string, text: string] => {
    if (stage === 'asking') return ['wait', 'Choose Allow'];
    if (stage === 'trouble') return ['wait', 'No microphone'];
    if (model.warned > 0) return ['early', 'Too early'];
    const c = model.cue;
    if (c.kind === 'count') return ['count', String(c.n)];
    if (c.kind === 'scream') return ['scream', how === 'hand' ? 'Now' : 'Scream'];
    if (c.kind === 'home') return ['wait', 'Well done'];
    return ['wait', how === 'mic' && !meter.ready ? 'Quiet, please' : 'Get ready'];
  };
  const draw = () => {
    const [kind, text] = cueText();
    if (text !== shown.say) say.textContent = shown.say = text;
    if (kind !== shown.kind) panel.dataset.cue = shown.kind = kind;
    fillBar.style.transform = `scaleX(${model.level.toFixed(3)})`;
    mark.style.left = `${(model.best * 100).toFixed(1)}%`;
    mark.hidden = model.best <= 0;
    const n = `${Math.round(model.level * 100)}`;
    if (n !== shown.reading) reading.textContent = shown.reading = n;
  };

  const depart = (next: How) => {
    how = next;
    stage = 'ride';
    model = new ScreamModel(how);
    meter = new Meter();
    if (!seated) rig.board(how === 'mic');
    seated = true;
    rig.go();
  };
  const ask = () => {
    stage = 'asking';
    trouble = null;
    const m = (mic = new Loudness());
    void m.open().then((wrong) => {
      if (mic !== m || stage !== 'asking') return m.close();
      if (wrong) {
        trouble = wrong;
        stage = 'trouble';
      } else depart('mic');
    });
  };

  const task = (): string => {
    if (stage === 'asking') return 'Your browser asks whether this page may use the microphone. Choose Allow, and the ride begins.';
    if (stage === 'trouble') return `${WHY[trouble!]} You can ride without it and scream with a button.`;
    const c = model.cue;
    const act = how === 'mic' ? 'scream' : 'press Scream';
    if (c.kind === 'wait' && c.drop === 0) {
      if (how === 'mic' && !meter.ready) return 'The meter listens to the room for a moment.';
      return how === 'mic' ? 'Try the meter out on the way up: say a few words and watch it move.' : 'Up the lift hill. Press Scream just as the car tips over the edge.';
    }
    if (c.kind === 'wait' || c.kind === 'count') return `Save your breath. When the countdown ends, ${act}.`;
    if (c.kind === 'scream') return how === 'mic' ? 'Going down. Scream now.' : 'Going down. Press Scream now.';
    return 'The brakes take the car back to the platform.';
  };

  return {
    shot,
    // the ride carries the student: the camera and the seat are the ride's own
    foot: { from: PLATFORM.stand, carried: true, at() {} },
    start(as) {
      if (stage !== 'idle') return;
      if (as === 'mic') ask();
      else {
        how = 'hand';
        stage = 'ride';
      }
    },
    update(dt) {
      if (stage === 'idle' || ended) return;
      if (!seated) {
        // (the game has put the student on the platform by now)
        rig.board(stage !== 'ride');
        seated = true;
        if (stage === 'ride') depart('hand');
      }
      if (stage !== 'ride') return draw();
      const time = rig.run?.time ?? 0;
      const heard = how === 'mic' && mic ? meter.read(mic.read(), dt) : 0;
      model.step(dt, rig.run ? time : model.time, heard);
      flashFor -= dt;
      if (flashFor <= 0) flash = null;
      if (model.results.length > told) {
        const r = model.results[told++];
        flash = r.points > 0 ? { tone: 'right', text: `Drop ${r.drop + 1}: ${r.loud} of 100, ${r.points} points` } : { tone: 'wrong', text: `Drop ${r.drop + 1}: not a sound` };
        flashFor = 2.2;
      }
      // the countdown can be heard as well as seen, but not by a microphone that is listening
      const c = model.cue;
      const now = `${c.kind}${c.kind === 'count' ? c.n : ''}`;
      if (now !== beat) {
        beat = now;
        if (how === 'hand' && c.kind === 'count') ctx.sound('tick');
      }
      if (how === 'hand') {
        if (model.level > 0.01) {
          voice ??= ctx.voice('triangle', 900);
          voice.set(0.16 * model.level, 760 + 260 * model.level + 40 * Math.sin(model.time * 38));
        } else if (voice) {
          voice.stop();
          voice = null;
        }
      }
      draw();
      if (rig.over) ended = true;
    },
    hud(): MiniHud {
      const run = rig.run;
      const c = model.cue;
      const drop = c.kind === 'home' ? RULES.points.length : c.drop + 1;
      const controls: MiniControl[] =
        stage === 'trouble'
          ? [
              { id: 'retry', label: 'Try the microphone again', run: ask },
              { id: 'without', label: 'Ride without it', main: true, run: () => depart('hand') },
            ]
          : stage === 'ride' && how === 'hand'
            ? [{ id: 'scream', label: 'Scream', main: true, atPress: true, run: () => model.press() }]
            : [];
      const riding = stage === 'ride';
      const size = Math.round(model.level * 7);
      return {
        timeLeft: null,
        progress: riding ? Math.min(1, model.time / rideTime()) : 0,
        score: model.score,
        round: drop,
        task: task(),
        readout: [
          { label: 'Height', value: `${Math.round(run?.height ?? COASTER.railLow)} m` },
          { label: 'Speed', value: `${Math.round(run?.v ?? 0)} m/s` },
          { label: 'Drops', value: drops().map((_, i) => model.results.find((r) => r.drop === i)?.loud ?? '–').join(' · ') },
        ],
        controls,
        labels: riding && size > 0 && c.kind === 'scream' ? [{ id: 'voice', position: rig.voice, text: `A${'a'.repeat(size)}h` }] : [],
        flash,
      };
    },
    get panel() {
      return stage === 'idle' ? null : panel;
    },
    get over() {
      return ended;
    },
    get score() {
      return Math.min(MOST, model.score);
    },
    breakdown() {
      const list = model.results.map((r) => ({ label: `Drop ${r.drop + 1}: ${r.loud} of 100`, points: r.points }));
      if (model.lost) list.push({ label: model.early === 1 ? 'One scream at the wrong time' : `${model.early} screams at the wrong time`, points: -Math.min(model.lost, model.results.reduce((n, r) => n + r.points, 0)) });
      return list;
    },
    stop() {
      stage = 'idle';
      mic?.close();
      mic = null;
      voice?.stop();
      voice = null;
      if (seated) rig.end();
      seated = false;
    },
  };
};
