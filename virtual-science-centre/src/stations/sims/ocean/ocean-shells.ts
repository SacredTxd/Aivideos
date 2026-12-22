// Shells and carbon dioxide station: the student works a hand pump (drag its red handle down and up with the
// mouse or a finger) to bubble carbon dioxide through a tank of seawater, and watches the pH meter and the
// shell. The model (ocean-shells.model.ts) holds the chemistry; this file reads the hand, moves the exhibit
// and reports the figures.
import * as THREE from 'three';
import type { ShellsRig } from '../../../world/exhibits/ocean/ocean-shells';
import { fittedShot } from '../../arrows';
import { SHELLS } from '../../data/ocean/ocean-shells';
import { Hands, alongLine } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { ShellsModel, nature, pHText, percentText } from './ocean-shells.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as ShellsRig;
  const model = new ShellsModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.3);
  const top = new THREE.Vector3();
  const down = new THREE.Vector3();
  const stroke = rig.pumpLine(top, down);
  const tagAt = { shell: new THREE.Vector3(), pump: new THREE.Vector3() };
  let running = false;
  let clock = 0;
  let shown = '';
  let doses = 0;
  let step = 0;
  let fizz = 0;
  let slip = 0;

  hands.add({
    object: rig.handle,
    hint: true,
    onGrab(ray) {
      // keep hold of the handle where it was taken, so it does not jump
      slip = model.plunger * stroke - alongLine(ray, top, down);
    },
    onDrag(ray) {
      model.move((alongLine(ray, top, down) + slip) / stroke);
    },
  });

  const redraw = () => {
    const key = `${model.doses}|${model.left.toFixed(1)}|${model.step}`;
    if (key === shown) return;
    shown = key;
    rig.draw({ doses: model.doses, pH: model.pH, carbonate: model.carbonate, left: model.left, solved: model.solved });
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      rig.bubbles(true);
      hands.start();
      redraw();
    },
    update(dt) {
      clock += dt;
      model.update(dt);
      rig.setPlunger(model.plunger);
      rig.setShell(model.left);
      if (model.doses !== doses) {
        doses = model.doses;
        fizz = 1;
        ctx.sound('hiss');
      }
      // each dose bubbles through for a second or two
      fizz *= Math.exp(-dt / 0.9);
      rig.setBubbles(clock, fizz);
      if (model.step !== step) {
        step = model.step;
        if (step === 2) ctx.sound('ping');
      }
      redraw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag the red handle of the pump down to the bottom to send one dose of carbon dioxide, then lift it back up for the next. The buttons below do the same.';
    },
    readout() {
      const task = model.message ? model.message : "Push the pump's handle down to send carbon dioxide into the tank. Watch the pH meter.";
      return [
        { label: 'pH of the seawater', value: `${pHText(model.pH)}, ${nature(model.pH)}, after ${model.doses} ${model.doses === 1 ? 'stroke' : 'strokes'} of carbon dioxide` },
        { label: 'The shell', value: `${percentText(model.left)} left. Carbonate in the water: ${Math.round(model.carbonate * 100)}% of the start` },
        { label: 'Your task', value: model.solved ? task : `Step ${Math.min(3, model.step + 1)} of 3. ${task}`, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        { id: 'pump', label: 'Pump once', disabled: model.running || model.empty, run: () => model.pump(1) },
        { id: 'pump5', label: 'Pump 5 times', disabled: model.running || model.empty, run: () => model.pump(5) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      return [
        { id: 'shell', position: rig.tags.shell.getWorldPosition(tagAt.shell), text: 'Shell: calcium carbonate', sub: `${percentText(model.left)} left` },
        { id: 'pump', position: rig.tags.pump.getWorldPosition(tagAt.pump), text: 'Hand pump', sub: `${SHELLS.maxDoses - model.doses} strokes left in the cylinder` },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setHighlight(false);
      rig.bubbles(false);
      // set the tank back for the next visitor
      rig.setPlunger(0);
      rig.setShell(100);
      rig.draw({ doses: 0, pH: SHELLS.seaPH, carbonate: 1, left: 100, solved: false });
    },
  };
}
