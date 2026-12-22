// The lungs station: the student takes hold of the red handle under the bell jar's rubber diaphragm and
// pulls it down or pushes it up (drag it with the mouse or a finger), then lifts the blue handle on the
// breastbone to swing the ribs up and out. The balloon lungs swell and shrink, an arrow at the mouth of the
// windpipe shows air moving in or out, and the gauge shows the volume of the lungs and the pressure in them
// against atmospheric pressure. Before the ribs are moved the student says what the pressure will do.
// The model (body-lungs.model.ts) holds the working; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import type { LungRig } from '../../../world/exhibits/body/body-lungs';
import { ARROW, ForceArrow, fittedShot } from '../../arrows';
import { BELLJAR } from '../../data/body/body-lungs';
import { Hands, alongLine } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { LungModel, compare, dm3, kPa, type Prediction } from './body-lungs.model';

/** seconds a button takes to move a handle from one end to the other */
const STROKE = 0.9;
/** metres of arrow for each dm³ of air a second */
const ARROW_SCALE = 0.9;
const SAID: Record<Prediction, string> = { falls: 'fall', rises: 'rise', same: 'stay the same' };

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as LungRig;
  const model = new LungModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.6);
  const down = new THREE.Vector3();
  const p = { diaphragm: new THREE.Vector3(), ribs: new THREE.Vector3(), mouth: new THREE.Vector3(), tail: new THREE.Vector3(), tag: new THREE.Vector3() };
  /** where a button is taking each handle, or null while the hand has it or it is at rest */
  const auto: { diaphragm: number | null; ribs: number | null } = { diaphragm: null, ribs: null };
  const grabbed = { diaphragm: new THREE.Vector3(), ribs: new THREE.Vector3() };
  const offset = { diaphragm: 0, ribs: 0 };
  const inward = new THREE.Vector3();
  let arrow: ForceArrow | null = null;
  let breath: ReturnType<SimContext['voice']> | null = null;
  let running = false;
  let lastStep = 0;
  let drawClock = 0;
  let nudge = '';

  hands.add({
    object: rig.grips.diaphragm,
    hint: true,
    onGrab(ray) {
      auto.diaphragm = null;
      down.copy(rig.up).negate();
      // the handle runs on a line straight down from where it hangs when the diaphragm is pushed up
      rig.at('diaphragm', grabbed.diaphragm).addScaledVector(down, -model.diaphragm * rig.travel.diaphragm);
      offset.diaphragm = alongLine(ray, grabbed.diaphragm, down) - model.diaphragm * rig.travel.diaphragm;
    },
    onDrag(ray) {
      model.setDiaphragm((alongLine(ray, grabbed.diaphragm, down) - offset.diaphragm) / rig.travel.diaphragm);
    },
  });
  hands.add({
    object: rig.grips.ribs,
    hint: true,
    enabled: () => !model.ribsLocked,
    onGrab(ray) {
      auto.ribs = null;
      rig.at('ribs', grabbed.ribs).addScaledVector(rig.up, -model.ribs * rig.travel.ribs);
      offset.ribs = alongLine(ray, grabbed.ribs, rig.up) - model.ribs * rig.travel.ribs;
    },
    onDrag(ray) {
      model.setRibs((alongLine(ray, grabbed.ribs, rig.up) - offset.ribs) / rig.travel.ribs);
    },
  });

  const move = (which: 'diaphragm' | 'ribs', to: number) => {
    if (which === 'ribs' && model.ribsLocked) {
      nudge = 'The blue rib handle is locked until you have breathed in and out with the diaphragm and said what the ribs will do.';
      ctx.sound('tick');
      return;
    }
    nudge = '';
    auto[which] = to;
    ctx.sound('click');
  };
  const say = (what: Prediction) => {
    model.predict(what);
    ctx.sound('click');
  };

  const view = () => ({ volume: model.volume, pressure: model.pressure, flow: model.moving });
  const lungs = () => (model.volume - BELLJAR.rest) / (BELLJAR.diaphragm + BELLJAR.ribs);

  const task = (): string => {
    const guess = model.prediction ? SAID[model.prediction] : '';
    switch (model.step) {
      case 0:
        return 'Pull the red handle right down, and watch the gauge as you pull.';
      case 1:
        return 'Volume up, pressure down, air in. Now push the diaphragm back up.';
      case 2:
        return 'Say first: when the ribs swing up and out, what will the pressure in the lungs do?';
      case 3:
        return `You said it will ${guess}. Lift the blue handle right up to find out.`;
      case 4:
        return `The pressure fell${model.predictionRight ? ', as you said' : `: it did not ${guess}`}. Air came in. Now lower the ribs.`;
      default:
        return 'A bigger volume lowers the pressure and air is forced in. A smaller volume forces it out.';
    }
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      arrow = new ForceArrow(ARROW.plain, 0.022);
      ctx.world.dynamic.add(arrow.object);
      breath = ctx.voice('noise', 700);
      hands.start();
      rig.pose(model.diaphragm, model.ribs, lungs());
      rig.draw(view());
    },
    update(dt) {
      // a button moves its handle steadily to the end of its travel
      for (const which of ['diaphragm', 'ribs'] as const) {
        const to = auto[which];
        if (to === null) continue;
        const now = model[which];
        const next = now + THREE.MathUtils.clamp(to - now, -dt / STROKE, dt / STROKE);
        if (which === 'diaphragm') model.setDiaphragm(next);
        else model.setRibs(next);
        if (Math.abs(next - to) < 1e-4) auto[which] = null;
      }
      model.update(dt);
      if (model.step !== lastStep) {
        lastStep = model.step;
        ctx.sound(model.solved ? 'right' : model.step === 4 && !model.predictionRight ? 'wrong' : 'ping');
      }
      rig.pose(model.diaphragm, model.ribs, lungs());

      const flow = model.flow;
      breath?.set(Math.min(0.16, Math.abs(flow) * 0.5), flow > 0 ? 900 : 520);
      if (arrow) {
        // air moves in at the mouth of the windpipe when the pressure inside is lower, and out when it is higher
        const length = model.moving === 'none' ? 0 : Math.min(0.42, 0.1 + Math.abs(flow) * ARROW_SCALE);
        rig.at('mouth', p.mouth);
        if (flow > 0) arrow.set(p.tail.copy(p.mouth).addScaledVector(rig.outward, length + 0.06), inward.copy(rig.outward).negate(), length);
        else arrow.set(p.tail.copy(p.mouth).addScaledVector(rig.outward, 0.06), rig.outward, length);
      }
      drawClock += dt;
      if (drawClock >= 0.1) {
        drawClock = 0;
        rig.draw(view());
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (nudge) return nudge;
      return 'Drag the red handle down to pull the diaphragm flat, and up to push it back into a dome. Lift the blue handle to swing the ribs up and out.';
    },
    readout() {
      const how = compare(model.pressure);
      // three tiles, so that the panel stays one row high and the model stays in view
      return [
        { label: 'Volume of the lungs (model)', value: dm3(model.volume) },
        {
          label: 'Pressure in the lungs (model)',
          value: `${kPa(model.pressure)}: ${how === 'below' ? 'below atmospheric, so air is forced in' : how === 'above' ? 'above atmospheric, so air is forced out' : 'equal to atmospheric, so no air moves'}`,
        },
        { label: 'Your task', value: model.solved ? task() : `Step ${model.step + 1} of 5. ${task()}`, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls(): SimControl[] {
      // The panel keeps the buttons it is given at the start and only changes what they say. So each handle
      // has one button, which names the way the handle will go next, and the three answers to the question
      // are always there but can be pressed only while it is asked.
      const asking = model.step === 2;
      const down = (auto.diaphragm ?? model.diaphragm) > 0.5;
      const up = (auto.ribs ?? model.ribs) > 0.5;
      return [
        { id: 'diaphragm', label: down ? 'Diaphragm up' : 'Diaphragm down', run: () => move('diaphragm', down ? 0 : 1) },
        { id: 'ribs', label: up ? 'Ribs down' : 'Ribs up', disabled: model.ribsLocked, run: () => move('ribs', up ? 0 : 1) },
        { id: 'says-fall', label: 'It will fall', disabled: !asking, run: () => say('falls') },
        { id: 'says-rise', label: 'It will rise', disabled: !asking, run: () => say('rises') },
        { id: 'says-same', label: 'No change', disabled: !asking, run: () => say('same') },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const how = model.moving;
      // the name tags stand to the side of the model, clear of the balloons and of the handles themselves
      rig.at('mouth', p.tag).addScaledVector(rig.outward, 0.1).addScaledVector(rig.up, -0.32);
      rig.at('diaphragm', p.diaphragm).addScaledVector(rig.outward, 0.58).addScaledVector(rig.up, -0.12);
      rig.at('ribs', p.ribs).addScaledVector(rig.outward, 0.62).addScaledVector(rig.up, -0.25);
      return [
        { id: 'diaphragm', position: p.diaphragm, text: 'Diaphragm', sub: model.diaphragm > 0.5 ? 'pulled down: flat' : 'pushed up: a dome' },
        { id: 'ribs', position: p.ribs, text: 'Ribs', sub: model.ribsLocked ? 'locked for now' : model.ribs > 0.5 ? 'up and out' : 'down and in' },
        { id: 'air', position: p.tag, text: how === 'in' ? 'Air moves in' : how === 'out' ? 'Air moves out' : 'No air moves' },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      breath?.stop();
      breath = null;
      arrow?.dispose();
      arrow = null;
      rig.setLive(false);
      rig.pose(0, 0, 0);
      rig.draw({ volume: BELLJAR.rest, pressure: BELLJAR.atmospheric, flow: 'none' });
    },
  };
}
