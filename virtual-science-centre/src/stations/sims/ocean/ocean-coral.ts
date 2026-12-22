// Coral reef station: the student turns the valve wheels of a reef tank's warm and cool inlets (drag a wheel
// round with the mouse or a finger; anticlockwise opens) and watches the thermometer, the weeks and the coral.
// Kept too warm for weeks, the coral expels its algae and turns white; cooled in time, the algae return. The
// model (ocean-coral.model.ts) holds the rules; this file reads the hand, moves the exhibit and reports.
import * as THREE from 'three';
import type { CoralRig } from '../../../world/exhibits/ocean/ocean-coral';
import { fittedShot } from '../../arrows';
import { REEF } from '../../data/ocean/ocean-coral';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { CoralModel, percentText, tempText, type Inlet } from './ocean-coral.model';

const INLETS: readonly Inlet[] = ['warm', 'cool'];

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as CoralRig;
  const model = new CoralModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.3);
  const tagAt = { warm: new THREE.Vector3(), cool: new THREE.Vector3(), coral: new THREE.Vector3() };
  let running = false;
  let shown = '';
  let step = 0;
  let dead = false;
  const clicks: Record<Inlet, number> = { warm: 0, cool: 0 };
  const flowing: Record<Inlet, boolean> = { warm: false, cool: false };

  for (const which of INLETS) {
    const centre = new THREE.Vector3();
    const axis = new THREE.Vector3();
    const zero = new THREE.Vector3();
    rig.axis(which, centre, axis, zero);
    const turner = new Turner(centre, axis, zero);
    hands.add({
      object: rig.wheels[which],
      hint: true,
      onGrab(ray) {
        turner.grab(ray);
      },
      onDrag(ray) {
        model.turnValve(which, turner.drag(ray) / (Math.PI * 2));
      },
    });
  }

  const redraw = () => {
    const key = `${model.temp.toFixed(1)}|${Math.floor(model.weeks)}|${model.stress.toFixed(1)}|${model.algae.toFixed(2)}|${model.food.toFixed(2)}|${model.state}`;
    if (key === shown) return;
    shown = key;
    rig.draw({ temp: model.temp, weeks: model.weeks, stress: model.stress, algae: model.algae, food: model.food, state: model.state });
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      hands.start();
      redraw();
    },
    update(dt) {
      model.update(dt);
      for (const which of INLETS) {
        const open = model[which];
        rig.setValve(which, open);
        // the wheel's ratchet clicks eight times a turn, and the water splashes as it starts to run
        const click = Math.round(open * 8);
        if (click !== clicks[which]) {
          clicks[which] = click;
          ctx.sound('tick');
        }
        const on = open > 0.01;
        if (on !== flowing[which]) {
          flowing[which] = on;
          if (on) ctx.sound('splash');
        }
      }
      rig.setCoral(model.algae, model.dead);
      if (model.step !== step) {
        step = model.step;
        if (step === 1) ctx.sound('ping');
      }
      if (model.dead !== dead) {
        dead = model.dead;
        if (dead) ctx.sound('wrong');
      }
      redraw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag a wheel round: anticlockwise opens its valve, clockwise shuts it. Red lets warm water in, blue lets cool water in. With both shut the water stays as it is. The buttons below do the same.';
    },
    readout() {
      const above = model.temp - REEF.usualMax;
      const task = model.message ? model.message : 'Turn the red wheel to let warm water in. Keep the water too warm until the coral turns white.';
      return [
        { label: 'Water in the tank', value: `${tempText(model.temp)}, ${Math.abs(above).toFixed(1)} °C ${above >= 0 ? 'above' : 'below'} the usual summer maximum` },
        { label: 'The coral', value: `Algae ${percentText(model.algae)}, food store ${percentText(model.food)}, week ${Math.floor(model.weeks) + 1}` },
        { label: 'Your task', value: model.solved || model.dead ? task : `Step ${model.step + 1} of 2. ${task}`, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        { id: 'warm', label: 'Warm inlet: open or shut', disabled: model.dead, run: () => model.toggle('warm') },
        { id: 'cool', label: 'Cool inlet: open or shut', disabled: model.dead, run: () => model.toggle('cool') },
        { id: 'new', label: 'Put in a new coral', disabled: !model.dead, run: () => model.renew() },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const open = (v: number) => (v <= 0.01 ? 'shut' : v >= 0.99 ? 'fully open' : `${percentText(v)} open`);
      return [
        { id: 'warm', position: rig.tags.warm.getWorldPosition(tagAt.warm), text: 'Warm inlet', sub: open(model.warm) },
        { id: 'cool', position: rig.tags.cool.getWorldPosition(tagAt.cool), text: 'Cool inlet', sub: open(model.cool) },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setHighlight(false);
      // set the tank back for the next visitor
      for (const which of INLETS) rig.setValve(which, 0);
      rig.setCoral(1, false);
      rig.draw({ temp: REEF.start, weeks: 0, stress: 0, algae: 1, food: 1, state: 'healthy' });
    },
  };
}
