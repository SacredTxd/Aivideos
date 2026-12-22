// Seagrass station: the student turns the winch handle (drag it round with the mouse or a finger) to lower a
// cage of seagrass into the sea, and taps the orange button to count the bubbles of oxygen it gives off in ten
// seconds. Each count adds a point to the graph on the exhibit's screen. The model (ocean-seagrass.model.ts)
// holds the science; this file reads the hand, moves the exhibit and reports the figures.
// The brief asks for a depth slider: here the depth is set by the winch, so there is no slider.
import * as THREE from 'three';
import type { SeagrassRig, SeagrassView } from '../../../world/exhibits/ocean/ocean-seagrass';
import { fittedShot } from '../../arrows';
import { SEAGRASS } from '../../data/ocean/ocean-seagrass';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { SeagrassModel, depthText, lightAt, percent } from './ocean-seagrass.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as SeagrassRig;
  const model = new SeagrassModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.45);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.axis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  const tagAt = { winch: new THREE.Vector3(), button: new THREE.Vector3(), screen: new THREE.Vector3() };
  let running = false;
  let clock = 0;
  let pressedAt = -1;
  let ticks = 0;
  let wet = false;
  let drawIn = 0;
  let sinceDraw = 0;

  const view = (): SeagrassView => ({ depth: model.depth, counting: model.counting, counted: model.counted, readings: model.readings, solved: model.solved });

  hands.add({
    object: rig.handle,
    hint: true,
    onGrab(ray) {
      turner.grab(ray);
    },
    onDrag(ray) {
      // the turner counts anticlockwise as positive; winding clockwise lowers the cage
      model.crank(-turner.drag(ray) / (Math.PI * 2));
    },
  });
  const count = () => {
    // a button that is held down repeats: one press starts one count
    if (clock - pressedAt < 0.4) return;
    pressedAt = clock;
    rig.press();
    ctx.sound(model.startCount() ? 'click' : 'wrong');
  };
  hands.add({ object: rig.button, onTap: count });

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      hands.start();
      rig.draw(view(), 0);
    },
    update(dt) {
      clock += dt;
      model.update(dt);
      for (const e of model.events) {
        if (e === 'bubble') {
          rig.bubble();
          // only the bubbles being counted are heard
          if (model.counting >= 0) ctx.sound('pop');
        } else if (e === 'ok') ctx.sound('right');
        else if (e === 'more' || e === 'fewer' || e === 'moved') ctx.sound('wrong');
        else ctx.sound('click');
      }
      model.events.length = 0;
      rig.setCrank(-model.turns * Math.PI * 2);
      rig.setCage(model.depth);
      // the winch's ratchet clicks eight times a turn
      const tick = Math.floor(model.turns * 8);
      if (tick !== ticks) {
        ticks = tick;
        ctx.sound('tick');
      }
      const under = model.depth > 0.3;
      if (under !== wet) {
        wet = under;
        ctx.sound('splash');
      }
      // the leaves sway and the bubbles rise, so the screen is drawn fifteen times a second
      sinceDraw += dt;
      drawIn -= dt;
      if (drawIn <= 0) {
        rig.draw(view(), sinceDraw);
        drawIn = 1 / 15;
        sinceDraw = 0;
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag the yellow handle round: clockwise lowers the cage. Tap the orange button to count for ten seconds.';
    },
    readout() {
      const last = model.readings[model.readings.length - 1];
      const left = Math.max(0, Math.ceil(SEAGRASS.countSeconds - model.counting));
      const task = model.message ? model.message : `Count the bubbles with the cage at ${SEAGRASS.readings[0]} m, just under the surface.`;
      // three tiles only: the panel must leave the exhibit's screen in view
      return [
        { label: 'Depth and light', value: `${depthText(model.depth)}: ${percent(lightAt(model.depth))} of the surface light` },
        { label: `Bubbles in ${SEAGRASS.countSeconds} s`, value: model.counting >= 0 ? `${model.counted} so far, ${left} s to go` : last ? `${last.bubbles} at ${depthText(last.depth)}` : 'Not counted yet' },
        { label: 'Your task', value: task, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        { id: 'lower', label: 'Lower: one turn', disabled: model.depth >= SEAGRASS.cable, run: () => model.turn(1) },
        { id: 'raise', label: 'Raise: one turn', disabled: model.depth <= 0 && !model.running, run: () => model.turn(-1) },
        { id: 'count', label: 'Count bubbles', disabled: model.counting >= 0 || model.running, run: count },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      return [
        { id: 'screen', position: rig.tags.screen.getWorldPosition(tagAt.screen), text: 'Cage camera', sub: model.depth < 0.05 ? 'just under the surface' : `${depthText(model.depth)} down` },
        { id: 'winch', position: rig.tags.winch.getWorldPosition(tagAt.winch), text: 'Winch', sub: `one turn: ${SEAGRASS.perTurn} m` },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setHighlight(false);
      // a finished graph stays on the screen while the explanation is read; the next visit starts afresh
      if (model.solved) return;
      // wind the cage back up for the next visitor
      rig.setCage(0);
      rig.setCrank(0);
      rig.draw({ depth: 0, counting: -1, counted: 0, readings: [], solved: false }, 0);
    },
  };
}
