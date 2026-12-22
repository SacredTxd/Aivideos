// Sonar station: the student taps the brass ping key, hears the ping, and taps the red button to stop the
// watch the moment the echo comes back (the echo lamp flashes too, for anyone without sound). Then the
// student works out the distance, drags the blue wheel round to set the depth dial and taps the orange button
// to log it; and does it again from a deeper stop, to find that both readings put the seabed at the same depth.
// The model (ocean-sonar.model.ts) holds the numbers; this file reads the hand, steers the hall's dive, plays
// the sounds and reports the figures.
import * as THREE from 'three';
import type { SonarRig } from '../../../world/exhibits/ocean/ocean-sonar';
import { DIVE, type OceanCabinRig } from '../../../world/ocean/dive';
import { fittedShot } from '../../arrows';
import { SONAR } from '../../data/ocean/ocean-sonar';
import { Hands, Turner } from '../../hands';
import type { SimContext, StationSim } from '../types';
import { SonarModel } from './ocean-sonar.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as SonarRig & OceanCabinRig;
  const dive = rig.dive;
  const model = new SonarModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.7);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.wheelAxis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  let clock = 0;
  let keyShown = 0;
  let stopShown = 0;
  let wheelShown = 0;
  let dialOwed = 0;
  let flash = 0;
  let drawClock = 0;
  let dirty = true;
  let drawnDepth = -1;
  let wasUnder = dive.under;
  const last = { ping: -1, stop: -1, log: -1 };
  /** A button that is held down repeats: each of these acts once. */
  const once = (what: keyof typeof last): boolean => {
    if (clock - last[what] < 0.3) return false;
    last[what] = clock;
    return true;
  };

  const ping = () => {
    if (!once('ping')) return;
    keyShown = 1;
    flash = 0;
    ctx.sound(model.ping(dive.depth, dive.under) === 'ok' ? 'ping' : 'wrong');
    dirty = true;
  };
  const stop = () => {
    if (!once('stop')) return;
    stopShown = 1;
    const result = model.stop();
    if (result === 'none') return;
    ctx.sound(result === 'ok' ? 'click' : 'wrong');
    dirty = true;
  };
  const turn = (metres: number) => {
    const before = model.dial;
    model.turn(metres);
    if (model.dial !== before) ctx.sound('tick');
    dirty = true;
  };
  const log = () => {
    if (!once('log')) return;
    const result = model.log(dive.depth, dive.holding);
    if (result === 'done') return;
    ctx.sound(result === 'ok' ? 'right' : 'wrong');
    dirty = true;
  };
  /** where the submarine is, or is heading for */
  const station = () => (dive.under && dive.holding ? dive.depth : dive.target);
  /**
   * The station's own dive button: under the water first, then down a step at a time. From the deepest stop,
   * and from nearer the seabed than that, it comes back up to the first step.
   */
  const move = () => {
    if (!dive.under && dive.target <= 0) {
      dive.goTo(DIVE.shallow);
      return;
    }
    const from = station();
    if (from > SONAR.deepest - 0.5) {
      dive.goTo(SONAR.diveStep);
      return;
    }
    const next = (Math.floor(from / SONAR.diveStep + 1e-6) + 1) * SONAR.diveStep;
    dive.goTo(Math.min(next, SONAR.deepest));
  };

  hands.add({ object: rig.key, hint: true, onTap: ping });
  hands.add({ object: rig.stop, onTap: stop });
  hands.add({ object: rig.log, onTap: log });
  hands.add({
    object: rig.wheel,
    hint: true,
    onGrab(ray) {
      turner.grab(ray);
    },
    onDrag(ray) {
      // clockwise, seen from the front, sets a greater distance
      dialOwed += (-turner.drag(ray) / (Math.PI * 2)) * SONAR.perTurn;
      const clicks = Math.trunc(dialOwed / SONAR.dialStep);
      if (clicks === 0) return;
      dialOwed -= clicks * SONAR.dialStep;
      turn(clicks * SONAR.dialStep);
    },
  });

  const view = () => ({ under: dive.under, depth: dive.depth, state: model.state, watch: model.watch, pulse: model.pulse, flash, dial: model.dial, readings: model.readings });

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      rig.setHighlight(true);
      hands.start();
      rig.draw(view());
    },
    update(dt) {
      clock += dt;
      if (model.update(dt)) {
        // the echo: the same ping, back from the seabed
        ctx.sound('ping');
        flash = 1;
        dirty = true;
      }
      flash = Math.max(0, flash - dt / 0.7);
      if (dive.under !== wasUnder) {
        wasUnder = dive.under;
        // "dive first" is out of date once the submarine is under
        if (dive.under && model.state === 'idle') model.message = '';
        dirty = true;
      }
      const ease = 1 - Math.exp(-14 * dt);
      keyShown += (0 - keyShown) * ease;
      stopShown += (0 - stopShown) * ease;
      wheelShown += (-(model.dial / SONAR.perTurn) * Math.PI * 2 - wheelShown) * ease;
      rig.setKey(keyShown);
      rig.setStop(stopShown);
      rig.setWheel(wheelShown);
      // the screen: often while a pulse is out, otherwise only when something has changed
      const busy = model.state === 'listening' || model.state === 'heard' || flash > 0;
      const depth = Math.round(dive.depth);
      drawClock += dt;
      if (drawClock >= (busy ? 0.05 : 0.1) && (busy || dirty || depth !== drawnDepth)) {
        drawClock = 0;
        dirty = false;
        drawnDepth = depth;
        rig.draw(view());
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Tap the brass key to ping, and the red button to stop the watch on the echo. Drag the blue wheel round to set the dial; tap the orange button to log. Or use the buttons.';
    },
    readout() {
      const task = model.message
        ? model.message
        : !dive.under
          ? 'Dive first: the sonar head is under the keel, and it must be in the water.'
          : model.readings.length === 0
            ? 'Strike the ping key, and stop the watch the moment the echo comes back.'
            : `Move at least ${SONAR.apart} m deeper or shallower, hold there, and measure again.`;
      // three tiles, so that the panel stays one row high and the console stays in view
      return [
        { label: 'Submarine', value: dive.under ? `${Math.round(dive.depth)} m down${dive.holding ? '' : ', moving'}` : 'At the dock, out of the water' },
        { label: 'Stopwatch and depth dial', value: `${model.watch.toFixed(1)} s, and ${model.dial} m` },
        { label: 'Your task', value: model.solved ? task : `Reading ${model.readings.length + 1} of 2. ${task}`, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      const timing = model.state === 'listening' || model.state === 'heard';
      return [
        { id: 'dive', label: 'Next depth', run: move },
        { id: 'ping', label: 'Ping', run: ping },
        { id: 'stop', label: 'Stop the watch', disabled: !timing, run: stop },
        { id: 'dial-1000', label: 'Dial + 1000', disabled: model.dial >= SONAR.dialMax, run: () => turn(1000) },
        { id: 'dial-50', label: 'Dial + 50', disabled: model.dial >= SONAR.dialMax, run: () => turn(50) },
        { id: 'dial-back', label: 'Dial − 50', disabled: model.dial <= 0, run: () => turn(-50) },
        { id: 'log', label: 'Log it', disabled: model.state !== 'stopped' || model.solved, run: log },
      ];
    },
    stop() {
      hands.dispose();
      dive.drive(0);
      rig.setHighlight(false);
      rig.setKey(0);
      rig.setStop(0);
      rig.setWheel(0);
      rig.draw({ under: dive.under, depth: dive.depth, state: 'idle', watch: 0, pulse: -1, flash: 0, dial: 0, readings: [] });
    },
  };
}
