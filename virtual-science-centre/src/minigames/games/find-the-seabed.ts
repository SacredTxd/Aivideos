// Find the seabed, on the sounding winch of the pier: tap the brass key to ping, read the echo time, work out the
// depth, turn the blue wheel to set that much cable and press the red button to let the weight go. The model
// (find-the-seabed.model.ts) holds the places, the echo and the points; this file reads the hand and moves the winch.
import * as THREE from 'three';
import { fittedShot } from '../../stations/arrows';
import { Hands, Turner } from '../../stations/hands';
import { localView } from '../../world/fair/views';
import type { SoundingRig } from '../../world/ocean/mini-sub';
import type { MiniFactory, MiniHud } from '../types';
import './find-the-seabed.css';
import { SEABED, SeabedModel, outcomeText, type Outcome } from './find-the-seabed.model';

const ID = 'find-the-seabed';
/** the board of the winch, square on: the screen over the three things to handle */
const view = (away: number, fov: number) => ({ position: [0, 1.5, away] as [number, number, number], target: [0, 1.44, -0.2] as [number, number, number], fov });
const WIDE = 5 / 4;
const TURN = Math.PI * 2;

export const create: MiniFactory = (ctx, seed) => {
  const rig = ctx.world.rigs[ID] as SoundingRig;
  const wide = fittedShot(localView(rig.root, view(2.45, 40)), ctx.camera, 0.9);
  const tall = fittedShot(localView(rig.root, view(2.6, 46)), ctx.camera, 0.8);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  let model: SeabedModel | null = null;
  let hands: Hands | null = null;
  let running = false;
  let heard: SeabedModel['phase'] = 'idle';
  let wheelShown = 0;
  let pressed = 0;
  let dropped = 0;
  let clock = 0;
  /** the buttons and keys: held down, their steps grow from 25 m to 100 m */
  let stepped = { at: -1, dir: 0, run: 0 };
  let flashFor: Outcome | null = null;
  let flash: MiniHud['flash'] = null;

  const ping = () => {
    if (!model?.ping()) return;
    pressed = 1;
    ctx.sound('ping');
  };
  const drop = () => {
    if (!model?.drop()) return;
    dropped = 1;
    ctx.sound('splash');
  };
  const step = (dir: 1 | -1) => {
    // a key held down repeats faster than a finger can follow
    if (!model || clock - stepped.at < 0.09) return;
    const held = dir === stepped.dir && clock - stepped.at < 0.26 ? stepped.run + 1 : 0;
    stepped = { at: clock, dir, run: held };
    if (model.nudge(dir * SEABED.click * (held > 4 ? 4 : 1))) ctx.sound('tick');
  };
  const draw = () => {
    const m = model;
    if (!m || m.phase === 'idle') return;
    rig.draw({
      phase: m.phase,
      place: m.round,
      sailed: m.phase === 'sailing' && !ctx.reducedMotion ? m.phaseTime / SEABED.sail : 1,
      watch: m.watch,
      echo: m.echo,
      cable: m.cable,
      weight: m.weight,
      results: m.results,
      last: m.phase === 'dropping' || m.phase === 'shown' || m.phase === 'over' ? m.last : null,
    });
  };

  return {
    get shot() {
      return (ctx.camera.aspect >= WIDE ? wide : tall).get();
    },
    start() {
      if (running) return;
      running = true;
      model = new SeabedModel(seed);
      model.start();
      rig.wheelAxis(centre, axis, zero);
      const turner = new Turner(centre, axis, zero);
      // the glowing rings show what to take hold of until the first weight has been dropped
      hands = new Hands({ ...ctx, done: () => !!model?.last }, ctx.world.dynamic);
      hands.add({ object: rig.ping, hint: true, enabled: () => !!model?.canPing, onTap: ping });
      hands.add({ object: rig.drop, enabled: () => !!model?.canDrop, onTap: drop });
      hands.add({
        object: rig.wheel,
        hint: true,
        enabled: () => !!model?.canSet,
        onGrab: (ray) => turner.grab(ray),
        onDrag(ray) {
          // clockwise, seen from the front, lets out more cable
          if (model?.turn((-turner.drag(ray) / TURN) * SEABED.perTurn)) ctx.sound('tick');
        },
        onRelease: () => model?.settle(),
      });
      hands.start();
      draw();
    },
    update(dt) {
      const m = model;
      if (!running || !m) return;
      clock += dt;
      m.step(dt);
      if (m.phase !== heard) {
        if (heard === 'listening' && m.phase === 'setting') ctx.sound('ping');
        if (m.phase === 'shown') ctx.sound('thud');
        heard = m.phase;
      }
      const ease = 1 - Math.exp(-dt * 14);
      wheelShown += (-(m.cable / SEABED.perTurn) * TURN - wheelShown) * (ctx.reducedMotion ? 1 : ease);
      rig.setWheel(wheelShown);
      pressed = Math.max(0, pressed - dt * 4);
      dropped = Math.max(0, dropped - dt * 4);
      rig.setPing(pressed);
      rig.setDrop(dropped);
      draw();
      hands?.update(dt);
    },
    hud(): MiniHud {
      const m = model;
      if (!m || m.phase === 'idle') return { timeLeft: null, progress: 0, score: 0, round: 1, task: '', readout: [], controls: [], labels: [], flash: null };
      const showing = !!m.last && (m.phase === 'shown' || m.phase === 'over');
      if (!showing) flashFor = null;
      else if (m.last && flashFor !== m.last) {
        flashFor = m.last;
        flash = { tone: m.last.kind === 'exact' || m.last.kind === 'near' ? 'right' : 'wrong', text: outcomeText(m.last) };
      }
      const last = m.round >= SEABED.rounds;
      const TASK: Record<SeabedModel['phase'], string> = {
        idle: '',
        sailing: 'The survey boat is on its way to the next place.',
        ready: 'Press Ping, and wait for the echo from the seabed.',
        listening: 'The sound is on its way down to the seabed and back.',
        setting: 'Depth = 1500 m/s × echo\u00a0time\u00a0÷\u00a02. Set that much cable, then press Drop.',
        dropping: 'The weight is on its way down.',
        shown: last ? 'That was the last place.' : 'Read the working, then go on to the next place.',
        over: 'That was the last place.',
      };
      const main =
        m.phase === 'shown' || m.phase === 'over'
          ? { id: 'next', label: last ? 'Finish' : 'Next place', main: true, disabled: !m.canGoOn, run: () => m.next() }
          : m.phase === 'sailing' || m.phase === 'ready'
            ? { id: 'ping', label: 'Ping', main: true, disabled: !m.canPing, run: ping }
            : { id: 'drop', label: 'Drop', main: true, disabled: !m.canDrop, run: drop };
      return {
        timeLeft: null,
        progress: (m.round - (m.phase === 'shown' || m.phase === 'over' ? 0 : 1)) / SEABED.rounds,
        score: m.score,
        round: m.round,
        task: TASK[m.phase],
        readout: [
          { label: 'Your cable', value: `${m.cable} m` },
          { label: 'Echo time', value: m.watch === null ? 'none yet' : m.phase === 'listening' ? 'listening' : `${m.watch.toFixed(1)} s` },
        ],
        controls: [
          { id: 'less', label: 'Less', icon: 'left', repeat: true, keys: ['ArrowLeft', 'ArrowDown', 'KeyA', 'KeyS'], disabled: !m.canSet || m.cable <= 0, run: () => step(-1) },
          main,
          { id: 'more', label: 'More', icon: 'right', repeat: true, keys: ['ArrowRight', 'ArrowUp', 'KeyD', 'KeyW'], disabled: !m.canSet || m.cable >= SEABED.dialMax, run: () => step(1) },
        ],
        labels: [],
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
      rig.draw(null);
      rig.setWheel(0);
      rig.setPing(0);
      rig.setDrop(0);
    },
  };
};
