// Drop timer station. Everything is handled on the exhibit: the student lifts each ball into its claw, slides
// the carriage up the mast, pulls the lever, pumps the handle of the hand pump, opens the valve, pulls the
// tube's catch and picks a time card. Buttons do the same for keyboards and for anyone who cannot drag.
// The model (fair-drop-timer.model.ts) holds the physics; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import type { DropRig } from '../../../world/exhibits/fair/fair-drop-timer';
import { DROP } from '../../data/fair/fair-drop-timer';
import { Hands, alongLine } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { Views, localView } from '../../../world/fair/views';
import { DropModel, type Ball } from './fair-drop-timer.model';

const secs = (t: number) => `${t.toFixed(2)} s`;
const metres = (h: number) => `${Number.isInteger(h * 10) ? h.toFixed(1) : h.toFixed(2)} m`;
const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as DropRig;
  const model = new DropModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  // two views: the whole mast for the balls, and a closer look at the tube for the coin and the feather
  const views = new Views<'mast' | 'tube'>(ctx.camera, { mast: { shot: ctx.shot, halfWidth: 3.9 }, tube: { shot: localView(rig.root, rig.tubeView), halfWidth: 2.7 } }, 'mast');
  const toLocal = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const tagAt = { carriage: new THREE.Vector3(), plates: new THREE.Vector3(), tube: new THREE.Vector3(), cards: new THREE.Vector3() };
  const lowest = DROP.heights[0];
  const highest = DROP.heights[DROP.heights.length - 1];
  let running = false;
  /** where the carriage is drawn, in metres above the plates; it eases to the model's height when not held */
  let carriage: number = lowest;
  let holding = false;
  let grabbed = 0;
  /** how high each ball is drawn above its plate */
  const ball: Record<Ball, number> = { steel: 0, wood: 0 };
  /** the height the balls were let go from */
  let from = 0;
  let lever = 0;
  let leverPulled = 0;
  /** the pump handle: where it is, whether a hand holds it, whether it has come back up since the last stroke, and a stroke by button */
  let pump = 0;
  let pumpHeld = false;
  let pumpArmed = true;
  let pumpAuto = 0;
  /** the load button was pressed with the carriage away from the lowest mark */
  let wantLoad = false;
  let clock = 0;
  /** seconds until the view moves in to the board of cards, once a prediction is due; 0 when it is not waiting */
  let toCards = 0;
  /** why the lever did nothing, to show as the hint for a few seconds */
  let refused = '';
  let refusedFor = 0;

  const local = (world: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    toLocal.copy(rig.root.matrixWorld).invert();
    return ray.copy(world).applyMatrix4(toLocal);
  };
  const refuse = (why: string) => {
    refused = why;
    refusedFor = 4;
    ctx.sound('wrong');
  };

  const load = (which: Ball) => {
    views.look('mast');
    if (model.fall) return;
    if (model.level !== 0 || Math.abs(carriage - lowest) > 0.05) return refuse('The claws are out of reach up there. Slide the carriage down to the 1.25 m mark to load the balls.');
    if (model.load(which)) ctx.sound('click');
  };
  const loadBoth = () => {
    views.look('mast');
    if (model.fall) return;
    if (model.level !== 0) {
      model.setLevel(0);
      wantLoad = true;
      return;
    }
    load('steel');
    load('wood');
  };
  const move = (by: number) => {
    views.look('mast');
    if (model.setLevel(model.level + by)) ctx.sound('tick');
  };
  const pull = () => {
    views.look('mast');
    leverPulled = 0.45;
    if (model.fall) return;
    if (!model.bothLoaded) return refuse('Nothing to let go yet: lift both balls into the claws first.');
    if (model.mustPredict) return refuse(`First predict the time from ${metres(model.height)}: pick a time card on the board.`);
    from = model.height;
    if (model.release()) ctx.sound('click');
  };
  const stroke = () => {
    views.look('tube');
    if (model.pump()) ctx.sound('hiss');
  };
  const air = () => {
    views.look('tube');
    if (model.letAirIn()) ctx.sound('hiss');
  };
  const dropTube = () => {
    views.look('tube');
    if (model.dropTube()) ctx.sound('click');
  };
  const predict = (i: number) => {
    views.look('mast');
    if (model.predict(DROP.cards[i])) ctx.sound('click');
    else if (model.prediction === null) refuse('Time the balls from two heights first. The cards are for the third height.');
  };

  hands.add({
    object: rig.grips.carriage,
    hint: true,
    enabled: () => !model.fall,
    onGrab(world) {
      views.look('mast');
      holding = true;
      grabbed = carriage - alongLine(local(world), rig.mastFoot, UP);
    },
    onDrag(world) {
      carriage = Math.min(highest, Math.max(lowest, alongLine(local(world), rig.mastFoot, UP) + grabbed));
    },
    onRelease() {
      holding = false;
      // it settles on the nearest of the three marks
      let best = 0;
      DROP.heights.forEach((h, i) => {
        if (Math.abs(h - carriage) < Math.abs(DROP.heights[best] - carriage)) best = i;
      });
      if (model.setLevel(best)) ctx.sound('tick');
    },
  });
  for (const which of ['steel', 'wood'] as const) hands.add({ object: rig.grips[which], hint: true, enabled: () => !model.fall && !model.loaded[which], onRelease: (meant) => meant && load(which) });
  hands.add({ object: rig.grips.lever, hint: true, onRelease: (meant) => meant && pull() });
  hands.add({
    object: rig.grips.pump,
    hint: true,
    onGrab() {
      views.look('tube');
      pumpHeld = true;
    },
    onDrag(world) {
      pump = Math.min(1, Math.max(0, alongLine(local(world), rig.pumpTop, DOWN) / rig.pumpTravel));
      if (pump > 0.85 && pumpArmed) {
        pumpArmed = false;
        stroke();
      } else if (pump < 0.3) pumpArmed = true;
    },
    onRelease() {
      pumpHeld = false;
    },
  });
  hands.add({ object: rig.grips.valve, onTap: air });
  hands.add({ object: rig.grips.catch, hint: true, onRelease: (meant) => meant && dropTube() });
  rig.grips.cards.forEach((card, i) => hands.add({ object: card, enabled: () => model.toPredict !== null, onTap: () => predict(i) }));

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') move(1);
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') move(-1);
    else if (e.code === 'KeyL') loadBoth();
    else if (e.code === 'Space' || e.code === 'Enter') pull();
    else return;
    e.preventDefault();
  };

  const draw = () => {
    rig.setCarriage(carriage, !model.bothLoaded && !(model.loaded.steel || model.loaded.wood));
    rig.setBall('steel', ball.steel);
    rig.setBall('wood', ball.wood);
    rig.setLever(lever);
    rig.setPump(pump);
    const drifting = model.tube.phase === 'falling' && model.tube.air > 0 && model.featherFallen < DROP.tube;
    rig.setTube(model.coinFallen, model.featherFallen, drifting && !ctx.reducedMotion ? Math.sin(clock * 5) * model.tube.air : 0);
    const p = model.prediction;
    rig.setCard(p ? DROP.cards.findIndex((c) => c === p.guess) : null);
  };

  return {
    get shot() {
      return views.shot;
    },
    start() {
      running = true;
      rig.busy = true;
      hands.start();
      addEventListener('keydown', onKey);
      draw();
    },
    update(dt) {
      clock += dt;
      refusedFor = Math.max(0, refusedFor - dt);
      for (const event of model.step(dt)) {
        if (event === 'landed') {
          ctx.sound('thud');
          // the cards are small from where the whole mast is in view: go closer once one has to be picked
          if (model.toPredict !== null && model.prediction === null) toCards = 1.6;
        } else if (event === 'coin') ctx.sound('tick');
        else if (event === 'feather' && model.tubeLast && model.tubeLast.air > 0) ctx.sound('pop');
      }
      // the carriage eases to its mark; a hand holds it where it is
      const k = ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 9);
      if (!holding) carriage += (model.height - carriage) * k;
      if (wantLoad && model.level === 0 && Math.abs(carriage - lowest) < 0.03) {
        wantLoad = false;
        load('steel');
        load('wood');
      }
      for (const which of ['steel', 'wood'] as const) {
        if (model.fall) ball[which] = from - model.fallen;
        else if (model.loaded[which]) ball[which] = Math.abs(carriage - ball[which]) < 0.01 ? carriage : ball[which] + (carriage - ball[which]) * (ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 14));
        else ball[which] = 0;
      }
      leverPulled = Math.max(0, leverPulled - dt);
      lever += ((leverPulled > 0 ? 1 : 0) - lever) * (1 - Math.exp(-dt * 16));
      if (pumpAuto > 0) {
        // a stroke by button: down, then back up
        pumpAuto = Math.max(0, pumpAuto - dt);
        pump = Math.sin((1 - pumpAuto / 0.5) * Math.PI);
      } else if (!pumpHeld) {
        pump += (0 - pump) * (1 - Math.exp(-dt * 10));
        if (pump < 0.3) pumpArmed = true;
      }
      if (toCards > 0) {
        toCards -= dt;
        if (toCards <= 0 && model.toPredict !== null && !model.fall) views.look('tube');
      }
      draw();
      views.update(dt, ctx.reducedMotion);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (refusedFor > 0) return refused;
      if (model.solved) return 'With negligible air resistance, everything falls with the same acceleration, g, whatever its mass.';
      if (model.times.size === 0 && !model.fall && !model.bothLoaded) return 'Lift the steel ball and the wooden ball into the claws, then pull the lever. Slide the carriage up the mast for a higher drop. Or use the buttons.';
      if (model.fall) return 'Watch the two balls: which reaches its plate first?';
      if (model.bothLoaded && model.mustPredict) return `Before you let go from ${metres(model.height)}: predict the time. Pick a card on the board.`;
      if (model.bothLoaded) return `Both balls are ${metres(model.height)} above the plates. Pull the lever.`;
      if (model.times.size < 2) return 'They landed together. Load the balls again, slide the carriage to another mark and time them from there.';
      if (model.prediction === null) return `Two heights timed. Now predict the time from ${metres(DROP.heights[model.toPredict ?? 0])}: pick a card on the board, then try it.`;
      if (model.prediction.time === null) return `You predicted ${secs(model.prediction.guess)} from ${metres(DROP.heights[model.prediction.level])}. Load the balls, slide the carriage there and pull the lever.`;
      if (!model.withAir) return 'Now the tube beside the mast: pull the red catch to let the coin and the feather go, with the air in.';
      if (!model.withoutAir) return model.air > 0 ? 'Pump the air out of the tube: push the pump handle down four times.' : 'The air is out. Pull the red catch.';
      return 'Open the valve to let the air back in, and try again.';
    },
    readout() {
      const timed = [...model.times.entries()].sort((x, y) => x[0] - y[0]).map(([level, t]) => `${metres(DROP.heights[level])}: ${secs(t)}`);
      const last = model.last;
      const tube = model.tubeLast;
      const p = model.prediction;
      // three tiles, so the panel stays low and the foot of the mast stays in view
      let second: SimReadout = { label: 'Timed so far', value: timed.length ? timed.join(', ') : 'No heights yet' };
      if (p && p.time !== null) second = { label: `You predicted ${secs(p.guess)} from ${metres(DROP.heights[p.level])}`, value: `The timer read ${secs(p.time)}. All three: ${timed.join(', ')}`, ...(model.solved ? { tone: 'ok' as const } : {}) };
      else if (p) second = { label: `You predicted ${secs(p.guess)} from ${metres(DROP.heights[p.level])}`, value: `Now try it. Timed so far: ${timed.join(', ')}` };
      return [
        { label: 'Steel ball 2.0 kg, wooden ball 0.2 kg', value: last ? `From ${metres(last.height)} both landed after ${secs(last.time)}, at v = gt = ${last.speed.toFixed(1)} m/s` : 'Not timed yet' },
        second,
        {
          label: `Tube: ${model.air >= 1 ? 'air in' : model.air <= 0 ? 'air pumped out' : `${Math.round(model.air * 100)}% of the air left (model)`}`,
          value: tube ? `${tube.air >= 1 ? 'With air' : tube.air <= 0 ? 'With no air' : `With ${Math.round(tube.air * 100)}% of the air (model)`}: coin ${secs(tube.coin)}, feather ${secs(tube.feather)}` : 'Coin and feather not dropped yet',
        },
      ];
    },
    controls() {
      const list: SimControl[] = [
        { id: 'load', label: 'Load both balls', disabled: !!model.fall || model.bothLoaded, run: loadBoth },
        { id: 'up', label: 'Carriage up', disabled: !!model.fall || model.level >= DROP.heights.length - 1, run: () => move(1) },
        { id: 'down', label: 'Carriage down', disabled: !!model.fall || model.level <= 0, run: () => move(-1) },
        { id: 'release', label: 'Pull the lever', disabled: !!model.fall || !model.bothLoaded || model.mustPredict, run: pull },
        { id: 'catch', label: 'Pull the tube\'s catch', disabled: model.tube.phase !== 'top', run: dropTube },
        {
          id: 'pump',
          label: 'Pump',
          disabled: model.air <= 0 || model.tube.phase === 'falling' || pumpAuto > 0,
          run: () => {
            pumpAuto = 0.5;
            stroke();
          },
        },
        { id: 'air', label: 'Let the air in', disabled: model.air >= 1 || model.tube.phase === 'falling', run: air },
      ];
      if (model.toPredict !== null) DROP.cards.forEach((c, i) => list.push({ id: `predict-${i}`, label: `Predict ${secs(c)}`, run: () => predict(i) }));
      return list;
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      const mast = views.view === 'mast';
      if (mast) out.push({ id: 'carriage', position: rig.tags.carriage.getWorldPosition(tagAt.carriage), text: holding ? `${carriage.toFixed(2)} m` : metres(model.height), sub: 'above the plates' });
      if (mast && !model.fall && model.last && !model.bothLoaded) out.push({ id: 'plates', position: rig.tags.plates.getWorldPosition(tagAt.plates), text: `Both ${secs(model.last.time)}`, sub: `from ${metres(model.last.height)}` });
      const air = model.air >= 1 ? 'Air in' : model.air <= 0 ? 'No air' : `${Math.round(model.air * 100)}% air`;
      const t = model.tubeLast;
      out.push({ id: 'tube', position: rig.tags.tube.getWorldPosition(tagAt.tube), text: air, sub: t && model.tube.phase !== 'falling' ? `coin ${secs(t.coin)}, feather ${secs(t.feather)}` : 'coin and feather, 1.8 m fall' });
      if (model.toPredict !== null) out.push({ id: 'cards', position: rig.tags.cards.getWorldPosition(tagAt.cards), text: `Time from ${metres(DROP.heights[model.toPredict])}?`, sub: 'pick a card' });
      return out;
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      rig.setCarriage(lowest, true);
      rig.setBall('steel', 0);
      rig.setBall('wood', 0);
      rig.setLever(0);
      rig.setPump(0);
      rig.setTube(0, 0, 0);
      rig.setCard(null);
      rig.busy = false;
    },
  };
}
