// Diver's air station: the student turns the winch handle (drag it round with the mouse or a finger) to bring
// a model diver up a glass column that stands for a 30 m dive, and taps the green button to let the diver
// breathe out. The model (ocean-divers-air.model.ts) holds the physics; this file reads the hand, moves the
// exhibit and reports the figures. Everything is handled directly, so there is no slider.
import * as THREE from 'three';
import type { AirView, DiversAirRig } from '../../../world/exhibits/ocean/ocean-divers-air';
import { fittedShot } from '../../arrows';
import { AIR } from '../../data/ocean/ocean-divers-air';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { DiverModel, depthText, kPaText, litres, totalKPa } from './ocean-divers-air.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as DiversAirRig;
  const model = new DiverModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.45);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.axis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  const tagAt = { balloon: new THREE.Vector3(), winch: new THREE.Vector3(), button: new THREE.Vector3() };
  let running = false;
  let clock = 0;
  let pressedAt = -1;
  let buzzedAt = -1;
  let ticks = 0;
  let bubbleIn = 0;
  let drawIn = 0;
  let sinceDraw = 0;

  const view = (): AirView => ({ depth: model.depth, volume: model.volume, amount: model.amount, warning: model.warning, exhaling: model.exhaling, surfaced: model.surfaced, stops: model.stops });

  hands.add({
    object: rig.handle,
    hint: true,
    onGrab(ray) {
      turner.grab(ray);
    },
    onDrag(ray) {
      // the turner counts anticlockwise as positive, and winding anticlockwise raises the diver
      model.crank(turner.drag(ray) / (Math.PI * 2));
    },
  });
  const breathe = () => {
    // a button that is held down repeats: the diver breathes out once
    if (clock - pressedAt < 0.4) return;
    pressedAt = clock;
    rig.press();
    ctx.sound(model.breatheOut() ? 'click' : 'wrong');
  };
  hands.add({ object: rig.button, onTap: breathe });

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
        if (e === 'warn') ctx.sound('bell');
        else if (e === 'blocked') {
          if (clock - buzzedAt > 0.7) {
            buzzedAt = clock;
            ctx.sound('wrong');
          }
        } else if (e === 'out') ctx.sound('hiss');
        else if (e === 'surface') ctx.sound('splash');
      }
      model.events.length = 0;
      rig.setCrank(model.turns * Math.PI * 2);
      rig.setDiver(model.depth, model.volume);
      rig.setWarning(model.warning && !model.exhaling);
      // the winch's ratchet clicks eight times a turn
      const tick = Math.floor(model.turns * 8);
      if (tick !== ticks) {
        ticks = tick;
        ctx.sound('tick');
      }
      if (model.exhaling) {
        bubbleIn -= dt;
        if (bubbleIn <= 0) {
          bubbleIn = 0.09;
          rig.bubble();
        }
      }
      // the particles on the screen keep moving, so it is drawn a dozen times a second
      sinceDraw += dt;
      drawIn -= dt;
      if (drawIn <= 0) {
        rig.draw(view(), ctx.reducedMotion ? 0 : sinceDraw);
        drawIn = 1 / 12;
        sinceDraw = 0;
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag the yellow handle round: anticlockwise raises the diver. Tap the green button to breathe out.';
    },
    readout() {
      const p = totalKPa(model.depth);
      const task = model.message ? model.message : `Wind the diver up from ${AIR.depth} m and watch the lung balloon.`;
      // three tiles only: the panel must leave the exhibit in view. Pressure × volume is on the exhibit's screen.
      return [
        { label: 'Depth and total pressure', value: `${depthText(model.depth)}: ${AIR.atmosphere} kPa + hρg = ${kPaText(p)}` },
        { label: 'Air in the lungs', value: model.warning ? `${litres(model.volume)}: full` : litres(model.volume) },
        { label: 'Your task', value: task, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        { id: 'up', label: 'Raise: one turn', disabled: model.depth <= 0 || (model.warning && !model.exhaling), run: () => model.turn(1) },
        { id: 'down', label: 'Lower: one turn', disabled: model.depth >= AIR.depth, run: () => model.turn(-1) },
        { id: 'breathe', label: 'Breathe out', disabled: model.exhaling, run: breathe },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [
        { id: 'balloon', position: rig.tags.balloon.getWorldPosition(tagAt.balloon), text: 'Lung balloon', sub: `${litres(model.volume)} at ${depthText(model.depth)}` },
        { id: 'winch', position: rig.tags.winch.getWorldPosition(tagAt.winch), text: 'Winch' },
      ];
      if (model.warning && !model.exhaling) out.push({ id: 'button', position: rig.tags.button.getWorldPosition(tagAt.button), text: 'Breathe out' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setHighlight(false);
      rig.setWarning(false);
      // a diver safely at the surface stays there while the explanation is read; the next visit starts afresh
      if (model.solved) return;
      // send the diver back down for the next visitor
      rig.setDiver(AIR.depth, AIR.breath);
      rig.setCrank(0);
      rig.draw({ depth: AIR.depth, volume: AIR.breath, amount: AIR.breath * totalKPa(AIR.depth), warning: false, exhaling: false, surfaced: false, stops: [] }, 0);
    },
  };
}
