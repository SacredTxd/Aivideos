// Ocean warming station: the student turns the handle of a hand generator (drag it round with the mouse or a
// finger) to send the same energy to 1 kg of water and 1 kg of granite, then slides the red marker up its rail
// to predict the rock's rise in temperature, and turns on to test the prediction. The model
// (ocean-warming.model.ts) holds the physics; this file reads the hand, moves the exhibit and reports the figures.
import * as THREE from 'three';
import type { WarmingRig } from '../../../world/exhibits/ocean/ocean-warming';
import { fittedShot } from '../../arrows';
import { WARMING } from '../../data/ocean/ocean-warming';
import { Hands, Turner, alongLine } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { WarmingModel, joulesText, riseText } from './ocean-warming.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as WarmingRig;
  const model = new WarmingModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.1);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.axis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  const railAt = new THREE.Vector3();
  const railUp = new THREE.Vector3();
  const perDeg = rig.markerLine(railAt, railUp);
  const tagAt = { water: new THREE.Vector3(), rock: new THREE.Vector3() };
  let running = false;
  let clock = 0;
  let shown = '';
  let ticks = 0;
  let lastTurns = 0;
  let heating = false;
  let stage = 0;
  let thudAt = -1;
  let slip = 0;

  const refuse = () => {
    // the lock knocks, but not on every frame of a drag
    if (clock - thudAt < 0.6) return;
    thudAt = clock;
    ctx.sound('thud');
  };
  hands.add({
    object: rig.handle,
    hint: true,
    onGrab(ray) {
      turner.grab(ray);
    },
    onDrag(ray) {
      if (!model.crank(turner.drag(ray) / (Math.PI * 2))) refuse();
    },
  });
  hands.add({
    object: rig.marker,
    hint: true,
    enabled: () => model.markerOpen,
    onGrab(ray) {
      // keep hold of the marker where it was taken, so it does not jump
      slip = model.marker * perDeg - alongLine(ray, railAt, railUp);
    },
    onDrag(ray) {
      const before = model.marker;
      model.setMarker((alongLine(ray, railAt, railUp) + slip) / perDeg);
      if (model.marker !== before) ctx.sound('tick');
    },
  });
  const nudge = (by: number) => {
    model.moveMarker(by);
    ctx.sound('tick');
  };
  const turn = () => {
    if (model.locked) refuse();
    model.turn(WARMING.autoTurns);
  };

  const redraw = () => {
    const key = `${model.energy.toFixed(0)}|${model.marker}|${model.stage}|${heating}`;
    if (key === shown) return;
    shown = key;
    rig.draw({ energy: model.energy, waterRise: model.waterRise, rockRise: model.rockRise, marker: model.marker, markerShown: model.stage >= 1, heating, solved: model.solved });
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
      clock += dt;
      model.update(dt);
      rig.setCrank(model.turns * Math.PI * 2);
      rig.setMarker(model.marker, model.markerOpen);
      heating = !model.solved && !model.locked && Math.abs(model.turns - lastTurns) > 1e-4;
      lastTurns = model.turns;
      // the generator clicks four times a turn
      const tick = Math.floor(model.turns * 4);
      if (tick !== ticks) {
        ticks = tick;
        ctx.sound('tick');
      }
      if (model.stage !== stage) {
        stage = model.stage;
        if (stage === 1) ctx.sound('ping');
      }
      redraw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag the yellow handle round and round, either way. When the joulemeter stops at 4200 J, drag the red marker up or down its rail to predict, then turn again. The buttons below do the same.';
    },
    readout() {
      const task = model.message ? model.message : `Turn the handle until the joulemeter reads ${joulesText(WARMING.first)}.`;
      // three tiles, so the panel stays one row high and the bench stays in view; the board shows the energy
      return [
        { label: 'Water: Δθ = ΔE ÷ (m × c)', value: `${joulesText(model.energy)} ÷ (${WARMING.mass} kg × ${WARMING.cWater} J/(kg °C)) = ${riseText(model.waterRise)}` },
        { label: 'Granite: Δθ = ΔE ÷ (m × c)', value: `${joulesText(model.energy)} ÷ (${WARMING.mass} kg × ${WARMING.cRock} J/(kg °C)) = ${riseText(model.rockRise)}` },
        { label: 'Your task', value: model.solved ? task : `Step ${Math.min(3, model.stage + 1)} of 3. ${task}`, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        { id: 'turn', label: `Turn the handle ${WARMING.autoTurns} times`, disabled: model.solved || model.running, run: turn },
        { id: 'up', label: 'Marker up 0.5 °C', disabled: !model.markerOpen || model.marker >= WARMING.markerMax, run: () => nudge(0.5) },
        { id: 'down', label: 'Marker down 0.5 °C', disabled: !model.markerOpen || model.marker <= 0, run: () => nudge(-0.5) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      return [
        { id: 'water', position: rig.tags.water.getWorldPosition(tagAt.water), text: '1 kg of water', sub: `${(WARMING.start + model.waterRise).toFixed(2)} °C` },
        { id: 'rock', position: rig.tags.rock.getWorldPosition(tagAt.rock), text: '1 kg of granite', sub: `${(WARMING.start + model.rockRise).toFixed(2)} °C` },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setHighlight(false);
      // set the bench back for the next visitor
      rig.setCrank(0);
      rig.setMarker(0, false);
      rig.draw({ energy: 0, waterRise: 0, rockRise: 0, marker: 0, markerShown: false, heating: false, solved: false });
    },
  };
}
