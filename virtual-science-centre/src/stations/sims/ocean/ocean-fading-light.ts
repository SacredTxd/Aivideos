// Fading light station: the student pushes the dive lever at the bow window (drag its yellow knob forward to
// dive, back to rise), watches the colour tiles outside as the sea takes the colours of sunlight away one by
// one, taps the lamp switch and taps the log button. The model (ocean-fading-light.model.ts) holds the
// science; this file reads the hand, steers the hall's dive and reports the figures.
import * as THREE from 'three';
import type { FadingLightRig } from '../../../world/exhibits/ocean/ocean-fading-light';
import { DIVE, type OceanCabinRig } from '../../../world/ocean/dive';
import { fittedShot } from '../../arrows';
import { LIGHT } from '../../data/ocean/ocean-fading-light';
import { Hands, alongLine } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { FadingLightModel, left, percent, sunlightLeft } from './ocean-fading-light.model';

const metres = (d: number): string => (d < 100 ? `${d.toFixed(1)} m` : `${Math.round(d)} m`);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FadingLightRig & OceanCabinRig;
  const dive = rig.dive;
  const model = new FadingLightModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.0);
  const origin = new THREE.Vector3();
  const dir = new THREE.Vector3();
  rig.leverLine(origin, dir);
  const tagAt = { red: new THREE.Vector3(), green: new THREE.Vector3(), blue: new THREE.Vector3(), white: new THREE.Vector3() };
  let running = false;
  let lever = 0;
  let shownLever = 0;
  let grabbedAt = 0;
  let lampOn = false;
  let clock = 0;
  let lampAt = -1;

  /** The lever: forward dives, back rises, upright holds. From the dock, a push forward starts the dive. */
  const steer = (v: number) => {
    lever = Math.abs(v) < 0.18 ? 0 : v;
    if (dive.under) dive.drive(lever);
    else if (lever > 0.3 && dive.target <= 0) dive.goTo(DIVE.shallow);
  };
  hands.add({
    object: rig.lever,
    hint: true,
    onGrab(ray) {
      grabbedAt = alongLine(ray, origin, dir) - lever * rig.leverTravel;
    },
    onDrag(ray) {
      steer(THREE.MathUtils.clamp((alongLine(ray, origin, dir) - grabbedAt) / rig.leverTravel, -1, 1));
    },
    onRelease() {
      steer(0);
    },
  });

  const setLamp = (on: boolean) => {
    // a button that is held down repeats: the lamp changes once
    if (clock - lampAt < 0.5) return;
    lampAt = clock;
    lampOn = on;
    dive.setLamp(on);
    ctx.sound('click');
    model.lamp(on, dive.depth);
  };
  const log = () => {
    if (!dive.under || !dive.holding) return;
    const result = model.log(dive.depth);
    ctx.sound(result === 'ok' ? 'right' : result === 'done' ? 'click' : 'wrong');
    rig.setLogged(model.redDepth, model.darkDepth);
  };
  hands.add({ object: rig.lampSwitch, enabled: () => dive.under, onTap: () => setLamp(!lampOn) });
  hands.add({ object: rig.logButton, enabled: () => dive.under && dive.holding, onTap: log });

  /** The buttons move the submarine by whole steps and hold it there. */
  const stepTo = (step: number, down: boolean) => {
    const from = dive.under && dive.holding ? dive.depth : dive.target;
    const next = down ? (Math.floor(from / step + 1e-6) + 1) * step : (Math.ceil(from / step - 1e-6) - 1) * step;
    lever = 0;
    dive.goTo(THREE.MathUtils.clamp(next, DIVE.shallow, dive.maxDepth));
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      // the student switches the lamp: it does not come on by itself while this station runs
      lampOn = false;
      dive.setLamp(false);
      rig.setLogged(null, null);
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      clock += dt;
      // a button's journey, or the lever let go: the lever stands upright
      shownLever += (lever - shownLever) * (1 - Math.exp(-16 * dt));
      rig.setLever(shownLever);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag the yellow lever forward, towards the window, to dive, and back to rise. Tap the white switch for the lamp and the orange button to log the depth. The buttons below do the same.';
    },
    readout() {
      const d = dive.depth;
      const task = model.message
        ? model.message
        : !dive.under
          ? 'Push the yellow lever forward to start the dive.'
          : 'Find the depth where the red tile has just turned grey, hold there and log it.';
      return [
        { label: 'Depth', value: dive.under ? metres(d) : 'At the dock' },
        { label: 'Red light left', value: percent(left('red', d)) },
        { label: 'Blue light left', value: percent(left('blue', d)) },
        { label: 'All the sunlight left', value: percent(sunlightLeft(d)) },
        { label: 'Your task', value: model.solved ? task : `Step ${Math.min(3, model.step + 1)} of 3. ${task}`, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      const under = dive.under;
      const atTop = under && dive.target <= DIVE.shallow + 0.01;
      return [
        { id: 'down', label: `Dive ${LIGHT.step} m`, disabled: dive.target >= dive.maxDepth, run: () => stepTo(LIGHT.step, true) },
        { id: 'down-far', label: `Dive ${LIGHT.bigStep} m`, disabled: dive.target >= dive.maxDepth, run: () => stepTo(LIGHT.bigStep, true) },
        { id: 'up', label: `Rise ${LIGHT.step} m`, disabled: !under || atTop, run: () => stepTo(LIGHT.step, false) },
        { id: 'up-far', label: `Rise ${LIGHT.bigStep} m`, disabled: !under || atTop, run: () => stepTo(LIGHT.bigStep, false) },
        { id: 'lamp', label: 'Lamp on or off', disabled: !under, run: () => setLamp(!lampOn) },
        { id: 'log', label: 'Log this depth', disabled: !under || !dive.holding || model.solved, run: log },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      return [
        { id: 'red', position: rig.tags.red.getWorldPosition(tagAt.red), text: 'Red' },
        { id: 'green', position: rig.tags.green.getWorldPosition(tagAt.green), text: 'Green' },
        { id: 'blue', position: rig.tags.blue.getWorldPosition(tagAt.blue), text: 'Blue' },
        { id: 'white', position: rig.tags.white.getWorldPosition(tagAt.white), text: 'White' },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      dive.drive(0);
      dive.setLamp('auto');
      rig.setLever(0);
      rig.setHighlight(false);
    },
  };
}
