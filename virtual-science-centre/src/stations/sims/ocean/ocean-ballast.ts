// Ballast tanks station: the student turns the red flood valve wheel (drag it round with the mouse or a
// finger) to let seawater into the model's ballast tanks, and pulls the blue blow lever down to push the water
// out with compressed air. Force arrows on the cutaway model show the weight and the upward force of the water,
// their resultant beside the model, and the resistance of the water while it moves, all to the same scale.
// The model
// (ocean-ballast.model.ts) holds the physics; this file reads the hand, moves the exhibit and reports the figures.
import * as THREE from 'three';
import type { BallastRig } from '../../../world/exhibits/ocean/ocean-ballast';
import { ARROW, ForceArrow, fittedShot } from '../../arrows';
import { BALLAST } from '../../data/ocean/ocean-ballast';
import { Hands, Turner, alongLine } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { BallastModel, kN } from './ocean-ballast.model';

/** metres of arrow for each newton: every arrow is drawn to this one scale */
const SCALE = 0.01 / 1000;
const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as BallastRig;
  const model = new BallastModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.05);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.wheelAxis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  const pullFrom = new THREE.Vector3();
  const pullDir = new THREE.Vector3();
  rig.leverLine(pullFrom, pullDir);
  const trace = new Float32Array(rig.tracePoints).fill(NaN);
  const p = { centre: new THREE.Vector3(), resistance: new THREE.Vector3(), resultant: new THREE.Vector3(), weightTag: new THREE.Vector3(), upwardTag: new THREE.Vector3(), resistanceTag: new THREE.Vector3(), resultantTag: new THREE.Vector3() };
  let arrows: { weight: ForceArrow; upward: ForceArrow; resistance: ForceArrow; resultant: ForceArrow } | null = null;
  let running = false;
  let wheelAngle = 0;
  let wheelShown = 0;
  let floodOwed = 0;
  let blowOwed = 0;
  let pull = 0;
  let pullShown = 0;
  let grabbedAt = 0;
  let fillShown = 0;
  let traceClock = 0;
  let drawClock = 0;
  let lastStep = 0;
  let hiss: ReturnType<SimContext['voice']> | null = null;

  /** Water goes in and out in clicks, so the tanks can be set exactly. */
  const flood = (kg: number) => {
    floodOwed += kg;
    const clicks = Math.floor(floodOwed / BALLAST.click + 1e-6);
    if (clicks <= 0) return;
    floodOwed -= clicks * BALLAST.click;
    if (model.ballast < BALLAST.tankMass) ctx.sound('tick');
    model.flood(clicks * BALLAST.click);
  };
  const blow = (kg: number) => {
    blowOwed += kg;
    const clicks = Math.floor(blowOwed / BALLAST.click + 1e-6);
    if (clicks <= 0) return;
    blowOwed -= clicks * BALLAST.click;
    model.blow(clicks * BALLAST.click);
  };

  hands.add({
    object: rig.wheel,
    hint: true,
    onGrab(ray) {
      turner.grab(ray);
    },
    onDrag(ray) {
      // turning the wheel either way opens the valve further: the more it is turned, the more water comes in
      const d = turner.drag(ray);
      wheelAngle += d;
      flood((Math.abs(d) / (Math.PI * 2)) * BALLAST.perTurn);
    },
  });
  hands.add({
    object: rig.lever,
    hint: true,
    onGrab(ray) {
      grabbedAt = alongLine(ray, pullFrom, pullDir) - pull * rig.leverTravel;
    },
    onDrag(ray) {
      pull = THREE.MathUtils.clamp((alongLine(ray, pullFrom, pullDir) - grabbedAt) / rig.leverTravel, 0, 1);
    },
    onRelease() {
      pull = 0;
    },
  });

  /** The buttons: the wheel turns, or the lever dips, as the water goes in or out. */
  const floodBy = (kg: number) => {
    wheelAngle += (kg / BALLAST.perTurn) * Math.PI * 2;
    flood(kg);
  };
  const blowBy = (kg: number) => {
    if (model.ballast > 0) ctx.sound('hiss');
    pullShown = Math.max(pullShown, 0.9);
    blow(kg);
  };

  const view = () => ({ depth: model.depth, trace, resultant: model.resultant, state: model.state, hovered: model.hovered, step: model.step });

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      arrows = { weight: new ForceArrow(ARROW.weight, 0.02), upward: new ForceArrow(ARROW.push, 0.02), resistance: new ForceArrow(ARROW.drag, 0.016), resultant: new ForceArrow(ARROW.plain, 0.02) };
      ctx.world.dynamic.add(arrows.weight.object, arrows.upward.object, arrows.resistance.object, arrows.resultant.object);
      hiss = ctx.voice('noise', 2400);
      hands.start();
      rig.draw(view());
    },
    update(dt) {
      // the blow lever pushes water out for as long as it is held down
      const blowing = pull > 0.12 && model.ballast > 0;
      if (pull > 0.12) blow(pull * BALLAST.blowRate * dt);
      hiss?.set(blowing ? 0.1 + 0.12 * pull : 0);
      model.update(dt);
      if (model.step !== lastStep) {
        lastStep = model.step;
        ctx.sound(model.step === 3 ? 'right' : 'ping');
      }

      const ease = 1 - Math.exp(-12 * dt);
      wheelShown += (wheelAngle - wheelShown) * ease;
      pullShown += (pull - pullShown) * ease;
      fillShown += (model.fill - fillShown) * ease;
      rig.setWheel(wheelShown);
      rig.setLever(pullShown);
      rig.setFill(fillShown);

      if (arrows) {
        rig.at.centre.getWorldPosition(p.centre);
        rig.at.resistance.getWorldPosition(p.resistance);
        rig.at.resultant.getWorldPosition(p.resultant);
        arrows.weight.set(p.centre, DOWN, model.weight * SCALE);
        arrows.upward.set(p.centre, UP, model.upward * SCALE);
        const r = model.resistance;
        const bed = model.support;
        // the water resists only while the submarine moves; resting on the sea bed, the bed pushes up instead
        if (bed > 0) arrows.resistance.set(p.resistance, UP, bed * SCALE);
        else arrows.resistance.set(p.resistance, r > 0 ? DOWN : UP, Math.abs(r) * SCALE);
        // the resultant of all the forces on the submarine: zero at rest and at a steady speed
        const net = model.resultant;
        arrows.resultant.set(p.resultant, net > 0 ? DOWN : UP, Math.abs(net) * SCALE);
      }

      traceClock += dt;
      while (traceClock >= rig.traceStep) {
        traceClock -= rig.traceStep;
        trace.copyWithin(0, 1);
        trace[trace.length - 1] = model.depth;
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
      return 'Drag the red wheel round to let seawater into the tanks. Pull the blue lever down and hold it to blow the water out. Watch the arrows: the submarine sinks, hovers or rises as the forces change. The buttons below do the same.';
    },
    readout() {
      const net = model.resultant;
      const moving = model.state === 'sinking' || model.state === 'rising';
      const task =
        model.step === 0
          ? 'Sink: let water into the tanks until the submarine goes down.'
          : model.step === 1
            ? model.hovered > 0
              ? `Hovering between the green lines: ${model.hovered.toFixed(1)} s of ${BALLAST.hoverSeconds} s`
              : 'Hover: come to rest between the two green lines, 28 m to 34 m, for 3 seconds.'
            : model.step === 2
              ? 'Rise: blow the water out and come back to the surface.'
              : 'You sank, hovered and rose by changing the weight alone.';
      return [
        { label: 'Seawater in the tanks', value: `${model.ballast} kg` },
        { label: 'Weight', value: kN(model.weight) },
        { label: 'Upward force of the water', value: kN(model.upward) },
        { label: 'Resultant force', value: Math.abs(net) < 50 ? (moving ? '0.0 kN: steady speed' : '0.0 kN: at rest') : `${kN(net)} ${net > 0 ? 'downwards' : 'upwards'}` },
        { label: 'Depth', value: `${model.depth.toFixed(1)} m` },
        { label: 'Your task', value: model.solved ? task : `Step ${model.step + 1} of 3. ${task}`, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      const full = model.ballast >= BALLAST.tankMass;
      const none = model.ballast <= 0;
      return [
        { id: 'flood', label: `Let in ${BALLAST.step} kg`, disabled: full, run: () => floodBy(BALLAST.step) },
        { id: 'flood-small', label: `Let in ${BALLAST.smallStep} kg`, disabled: full, run: () => floodBy(BALLAST.smallStep) },
        { id: 'blow', label: `Blow out ${BALLAST.step} kg`, disabled: none, run: () => blowBy(BALLAST.step) },
        { id: 'blow-small', label: `Blow out ${BALLAST.smallStep} kg`, disabled: none, run: () => blowBy(BALLAST.smallStep) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const net = model.resultant;
      const out: SimLabel[] = [
        { id: 'resultant', position: rig.at.resultantTag.getWorldPosition(p.resultantTag), text: Math.abs(net) < 50 ? 'Balanced' : 'Resultant', sub: Math.abs(net) < 50 ? 'resultant 0.0 kN' : `${kN(net)} ${net > 0 ? 'downwards' : 'upwards'}` },
        { id: 'weight', position: rig.at.weightTag.getWorldPosition(p.weightTag), text: `Weight ${kN(model.weight)}` },
        { id: 'upward', position: rig.at.upwardTag.getWorldPosition(p.upwardTag), text: `Upward force ${kN(model.upward)}`, sub: 'of the water on the submarine' },
      ];
      // the water resists only while the submarine moves through it
      if (model.support >= 50) out.push({ id: 'resistance', position: rig.at.resistanceTag.getWorldPosition(p.resistanceTag), text: `Push of the sea bed ${kN(model.support)}`, sub: 'on the submarine, upwards' });
      else if (Math.abs(model.resistance) >= 50) out.push({ id: 'resistance', position: rig.at.resistanceTag.getWorldPosition(p.resistanceTag), text: `Resistance ${kN(model.resistance)}`, sub: model.resistance > 0 ? 'of the water, downwards' : 'of the water, upwards' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      hiss?.stop();
      hiss = null;
      if (arrows) for (const a of Object.values(arrows)) a.dispose();
      arrows = null;
      rig.setHighlight(false);
      rig.setWheel(0);
      rig.setLever(0);
      rig.setFill(0);
      rig.draw({ depth: 0, trace: new Float32Array(rig.tracePoints).fill(NaN), resultant: 0, state: 'floating', hovered: 0, step: 0 });
    },
  };
}
