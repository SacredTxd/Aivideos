// The wing station: the student turns the pump's hand wheel to move fuel between the model jet's body tank
// and its wing tanks. Arrows show the forces on each wing (the lift, the wing's weight and the weight of the
// fuel in it), the dial reads the resultant moment at the wing root and the model's wings bend to match.
// The model (plane-wing-fuel.model.ts) holds the physics; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import type { WingFuelRig } from '../../../world/exhibits/plane/plane-wing-fuel';
import { ARROW, ForceArrow } from '../../arrows';
import { WING as W } from '../../data/plane/plane-wing-fuel';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { fuelShown, liftOnWing, rootMoment, weight, WingModel } from './plane-wing-fuel.model';
import { cabinShot } from './shot';

/** fraction of the fuel moved for each radian the wheel is turned clockwise */
const PER_RADIAN = 1 / (W.pumpTurns * Math.PI * 2);
/** length of an arrow for each kilonewton, in metres */
const ARROW_SCALE = 0.0016;

/** a whole number with thin gaps between the thousands, as the syllabus writes them: 12 000 */
const spaced = (n: number) => Math.round(n).toLocaleString('en-GB').replace(/,/g, '\u2009');

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as WingFuelRig;
  const model = new WingModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = cabinShot(ctx.shot, ctx.camera, 1.95);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  let turner: Turner | null = null;
  let running = false;
  /** what the exhibit shows: it follows the model smoothly */
  let bend = 0.8;
  let wasEnd = 0;

  const stage = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);
  const down = new THREE.Vector3(0, -1, 0);
  const at = new THREE.Vector3();
  let arrows: { lift: ForceArrow; wing: ForceArrow; fuel: ForceArrow }[] = [];
  const tagAt = { lift: new THREE.Vector3(), wing: new THREE.Vector3(), fuel: new THREE.Vector3(), body: new THREE.Vector3(), root: new THREE.Vector3() };

  hands.add({
    object: rig.wheel,
    hint: true,
    onGrab(ray) {
      rig.wheelAxis(centre, axis, zero);
      turner = new Turner(centre, axis, zero);
      turner.grab(ray);
    },
    onDrag(ray) {
      // clockwise, as the visitor sees it, pumps fuel out to the wings
      if (turner) model.pump(-turner.drag(ray) * PER_RADIAN);
    },
  });

  /** A point in the exhibit's space as a place in the world. */
  const toWorld = (p: THREE.Vector3, out: THREE.Vector3) => out.copy(p).applyMatrix4(rig.root.matrixWorld);

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      stage.matrix.copy(rig.root.matrixWorld);
      stage.matrix.decompose(stage.position, stage.quaternion, stage.scale);
      ctx.world.dynamic.add(stage);
      arrows = ([-1, 1] as const).map(() => ({ lift: new ForceArrow(ARROW.lift, 0.02), wing: new ForceArrow(ARROW.weight, 0.016), fuel: new ForceArrow(ARROW.weight, 0.016) }));
      for (const a of arrows) stage.add(a.lift.object, a.wing.object, a.fuel.object);
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      model.step(dt);
      const moment = model.moment;
      // the wings take a moment to settle into their new shape
      bend += (moment / rig.dialMax - bend) * (1 - Math.exp(-dt * 8));
      rig.set(model.inWings, bend, -model.inWings / PER_RADIAN, bend);
      const fuel = weight(fuelShown(model.inWings).wing);
      ([-1, 1] as const).forEach((side, i) => {
        const a = arrows[i];
        if (!a) return;
        a.lift.set(rig.wingPoint(side, W.liftAt, at), up, liftOnWing() * ARROW_SCALE);
        rig.wingPoint(side, W.wingAt, at).y -= rig.wingDepth;
        a.wing.set(at, down, weight(W.wingMass) * ARROW_SCALE);
        rig.wingPoint(side, W.fuelAt, at).y -= rig.wingDepth;
        a.fuel.set(at, down, fuel * ARROW_SCALE);
      });
      // a tick as a tank runs dry: nothing more to pump
      const end = model.inWings <= 0 ? -1 : model.inWings >= 1 ? 1 : 0;
      if (end && end !== wasEnd) ctx.sound('tick');
      wasEnd = end;
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Fuel in the wings gives the smaller moment at the root: 1300 kN m against 1900 kN m, and the wings bend less.';
      if (model.seenBody) return 'That is the reading with all the fuel in the body. Now turn the wheel clockwise until the body tank is empty and read the dial again.';
      if (model.seenWings) return 'That is the reading with all the fuel in the wings. Now turn the wheel anticlockwise until the wing tanks are empty and read the dial again.';
      return 'Drag the yellow pump wheel round: clockwise sends fuel out to the wings, anticlockwise brings it back to the body. Empty the wing tanks, then empty the body tank, and compare the two readings.';
    },
    readout() {
      const shown = fuelShown(model.inWings);
      const fuel = weight(shown.wing);
      const found = [model.seenBody ? `all in the body ${rootMoment(0)} kN m` : 'all in the body: not read yet', model.seenWings ? `all in the wings ${rootMoment(W.fuelMass / 2)} kN m` : 'all in the wings: not read yet'];
      return [
        { label: 'Fuel', value: `Body tank ${spaced(shown.body)} kg, each wing tank ${spaced(shown.wing)} kg` },
        { label: 'Moment at the wing root', value: `${liftOnWing()} × ${W.liftAt.toFixed(1)} − ${weight(W.wingMass)} × ${W.wingAt.toFixed(1)} − ${fuel} × ${W.fuelAt.toFixed(1)} = ${model.moment} kN m` },
        { label: 'Your readings', value: found.join('; '), tone: model.solved ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      return [
        { id: 'to-wings', label: 'Pump to the wings', disabled: model.inWings >= 1 || model.pumping > 0, run: () => model.setAuto(1) },
        { id: 'to-body', label: 'Pump to the body', disabled: model.inWings <= 0 || model.pumping < 0, run: () => model.setAuto(-1) },
        { id: 'stop', label: 'Stop the pump', disabled: model.pumping === 0, run: () => model.setAuto(0) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const shown = fuelShown(model.inWings);
      const out: SimLabel[] = [];
      // the lift's tag hangs over the left wing, the weights' tags under the wings, one on each side
      rig.wingPoint(-1, W.liftAt, at).y += liftOnWing() * ARROW_SCALE + 0.02;
      out.push({ id: 'lift', position: toWorld(at, tagAt.lift), text: `Lift ${liftOnWing()} kN`, sub: `${W.liftAt.toFixed(1)} m from the root` });
      // each weight's tag sits under the outer wing, clear of its arrow
      rig.wingPoint(-1, W.wingAt + 5.2, at).y -= 0.3;
      out.push({ id: 'wing', position: toWorld(at, tagAt.wing), text: `Wing ${weight(W.wingMass)} kN`, sub: `${W.wingAt.toFixed(1)} m from the root` });
      rig.wingPoint(1, W.fuelAt + 4.6, at).y -= 0.3;
      out.push({ id: 'fuel', position: toWorld(at, tagAt.fuel), text: `Fuel ${weight(shown.wing)} kN`, sub: `${W.fuelAt.toFixed(1)} m from the root` });
      out.push({ id: 'root', position: toWorld(rig.rootTop, tagAt.root), text: `${model.moment} kN m`, sub: 'moment at each wing root' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      for (const a of arrows) {
        a.lift.dispose();
        a.wing.dispose();
        a.fuel.dispose();
      }
      arrows = [];
      stage.removeFromParent();
      rig.setHighlight(false);
      rig.set(0.5, 0.8, 0, 0.8);
    },
  };
}
