// Depth gauge station: the student turns the winch handle (drag it round with the mouse or a finger) to lower
// a pressure probe into the sea, taps the gear lever to change how much cable one turn pays out, and taps the
// log button. The model (ocean-depth-gauge.model.ts) holds the physics; this file reads the hand, moves the
// exhibit and reports the figures.
import * as THREE from 'three';
import type { DepthGaugeRig } from '../../../world/exhibits/ocean/ocean-depth-gauge';
import { fittedShot } from '../../arrows';
import { GAUGE } from '../../data/ocean/ocean-depth-gauge';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { GaugeModel, depthText, kPaText, liquidKPa, totalKPa } from './ocean-depth-gauge.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as DepthGaugeRig;
  const model = new GaugeModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.35);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.axis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  const tagAt = { probe: new THREE.Vector3(), winch: new THREE.Vector3() };
  let running = false;
  let clock = 0;
  let gearAt = -1;
  let shown = '';
  let ticks = 0;
  let wet = false;

  hands.add({
    object: rig.handle,
    hint: true,
    onGrab(ray) {
      turner.grab(ray);
    },
    onDrag(ray) {
      // the turner counts anticlockwise as positive; winding clockwise lowers the probe
      model.crank(-turner.drag(ray) / (Math.PI * 2));
    },
  });
  const changeGear = () => {
    // a button that is held down repeats: the gear changes once
    if (clock - gearAt < 0.4) return;
    gearAt = clock;
    model.nextGear();
    rig.setGear(model.gear);
    ctx.sound('click');
  };
  const log = () => {
    const result = model.log();
    ctx.sound(result === 'ok' ? 'right' : result === 'done' ? 'click' : 'wrong');
  };
  hands.add({ object: rig.gearLever, onTap: changeGear });
  hands.add({ object: rig.logButton, onTap: log });

  const redraw = () => {
    const key = `${model.depth.toFixed(1)}|${model.gear}|${model.step}|${model.logs.length}`;
    if (key === shown) return;
    shown = key;
    rig.draw({ depth: model.depth, perTurn: model.perTurn, covered: model.covered, logs: model.logs, solved: model.solved });
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      rig.setGear(model.gear);
      hands.start();
      redraw();
    },
    update(dt) {
      clock += dt;
      model.update(dt);
      rig.setCrank(-model.turns * Math.PI * 2);
      rig.setProbe(model.depth);
      // the winch's ratchet clicks eight times a turn
      const tick = Math.floor(model.turns * 8);
      if (tick !== ticks) {
        ticks = tick;
        ctx.sound('tick');
      }
      const under = model.depth > 0.15;
      if (under !== wet) {
        wet = under;
        ctx.sound('splash');
      }
      redraw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag the yellow handle round and round: clockwise lowers the probe. Tap the blue gear lever to change how much cable one turn pays out, and the orange button to log. The buttons below do the same.';
    },
    readout() {
      const d = model.depth;
      const task = model.message
        ? model.message
        : `Lower the probe to ${GAUGE.logs[0]} m and log the pressure there.`;
      return [
        { label: 'Depth h', value: depthText(d) },
        { label: 'Liquid pressure = hρg', value: model.covered ? 'Covered' : `${depthText(d)} × ${GAUGE.density} kg/m³ × ${GAUGE.g} N/kg = ${Math.round(liquidKPa(d) * 1000).toString().replace(/\B(?=(\d{3})+$)/g, ' ')} Pa = ${kPaText(liquidKPa(d))}` },
        { label: `Total = ${GAUGE.atmosphere} kPa + liquid pressure`, value: model.covered ? 'Covered' : kPaText(totalKPa(d)) },
        { label: 'Winch gear', value: `One turn pays out ${model.perTurn} m` },
        { label: 'Your task', value: model.solved ? task : `Step ${Math.min(3, model.step + 1)} of 3. ${task}`, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        { id: 'gear', label: 'Change gear', run: changeGear },
        { id: 'lower', label: 'Lower: one turn', disabled: model.depth >= GAUGE.cable, run: () => model.turn(1) },
        { id: 'raise', label: 'Raise: one turn', disabled: model.depth <= 0 && !model.running, run: () => model.turn(-1) },
        { id: 'log', label: 'Log', disabled: model.solved || model.running, run: log },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      return [
        { id: 'probe', position: rig.tags.probe.getWorldPosition(tagAt.probe), text: 'Pressure probe', sub: model.depth < 0.05 ? 'at the surface' : `${depthText(model.depth)} down` },
        { id: 'winch', position: rig.tags.winch.getWorldPosition(tagAt.winch), text: 'Winch' },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setHighlight(false);
      // wind the probe back up for the next visitor
      rig.setProbe(0);
      rig.setCrank(0);
      rig.setGear(1);
      rig.draw({ depth: 0, perTurn: GAUGE.gears[1], covered: false, logs: [], solved: false });
    },
  };
}
