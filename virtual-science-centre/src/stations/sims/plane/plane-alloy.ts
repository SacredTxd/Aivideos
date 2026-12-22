// The alloy station: the student pushes a bar into each ball model (the gauge's spring is squeezed until the
// layers give way, if they do) and pulls a handle that bends a strip of pure aluminium and a strip of alloy
// together. Each mover is dragged along its own line; a button does the same push, hold and release.
// The model (plane-alloy.model.ts) holds the physics; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import type { AlloyRig } from '../../../world/exhibits/plane/plane-alloy';
import { ALLOY as A } from '../../data/plane/plane-alloy';
import { alongLine, Hands } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { AlloyModel, type Part } from './plane-alloy.model';
import { cabinShot } from './shot';

const newtons = (f: number, places = 0) => `${f.toFixed(places)} N`;
const mm = (metres: number) => `${Math.round(metres * 1000)} mm`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as AlloyRig;
  const model = new AlloyModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = cabinShot(ctx.shot, ctx.camera, 1.85);
  const origin = new THREE.Vector3();
  const direction = new THREE.Vector3();
  let grabAt = 0;
  let startAt = 0;
  let running = false;
  /** has each thing given way yet: for the sounds */
  let slid = false;
  let bent = false;
  const tagAt = { pure: new THREE.Vector3(), alloy: new THREE.Vector3(), handle: new THREE.Vector3(), tipPure: new THREE.Vector3(), tipAlloy: new THREE.Vector3() };

  const mover = (part: Part, object: THREE.Object3D) =>
    hands.add({
      object,
      hint: true,
      enabled: () => model.running !== part,
      onGrab(ray) {
        if (part === 'bend') rig.handleLine(origin, direction);
        else rig.knobLine(part, origin, direction);
        // the line starts where the mover rests, so its own place along the line is how far it has been moved
        grabAt = alongLine(ray, origin, direction);
        startAt = model.at[part];
      },
      onDrag(ray) {
        model.move(part, startAt + alongLine(ray, origin, direction) - grabAt);
      },
      onRelease() {
        model.letGo(part);
      },
      onTap() {
        model.run(part);
      },
    });
  mover('pure', rig.knobs.pure);
  mover('alloy', rig.knobs.alloy);
  mover('bend', rig.handle);

  const show = () => {
    rig.setLattice('pure', model.at.pure, model.pure.set);
    rig.setLattice('alloy', model.at.alloy, model.alloy.set);
    rig.setStrips(model.at.bend, { down: model.stripPure.pushed, set: model.stripPure.set }, { down: model.stripAlloy.pushed, set: model.stripAlloy.set });
  };
  const toWorld = (p: THREE.Vector3, out: THREE.Vector3) => out.copy(p).applyMatrix4(rig.root.matrixWorld);

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      model.step(dt);
      show();
      if (model.pure.set > 0.004 && !slid) ctx.sound('tick');
      slid = model.pure.set > 0.004;
      if (model.stripPure.set > 0.004 && !bent) ctx.sound('thud');
      bent = model.stripPure.set > 0.004;
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'The pure metal gave way both times; the alloy did not. Atoms of other sizes stop its layers sliding easily.';
      if (!model.seenSlide) return 'Drag the red knob of the pure aluminium model to the right and watch its upper layers. The tag shows how hard you are pushing.';
      if (!model.seenHold) return 'Now push the alloy model’s bar just as far. How hard can you push before its layers move?';
      return 'Now the bend test: drag the red handle down as far as it goes, then let go. Which strip springs back?';
    },
    readout() {
      const p = model.pure;
      const a = model.alloy;
      const pureText = p.set > 0.002 ? `Layers slid ${mm(p.set)}${Math.abs(p.set - A.lattice.atom) < 0.001 ? ', one atom along,' : ''} at a push of ${newtons(A.lattice.slipPure)}` : p.force > 0.05 ? `Push ${newtons(p.force)}: layers holding` : 'Not pushed yet';
      const alloyText = a.set > 0.002 ? `Layers slid ${mm(a.set)}` : a.force > 0.05 ? `Push ${newtons(a.force)}: layers holding` : model.seenHold ? `Held at ${newtons(A.lattice.goalPush)} and more` : 'Not pushed yet';
      let bend = 'Not tested yet';
      if (model.at.bend > 0.001) bend = `Pure strip ${newtons(model.stripPure.force, 1)}${model.stripPure.set > 0.002 ? ' (giving way)' : ''}, alloy strip ${newtons(model.stripAlloy.force, 1)}`;
      else if (model.stripPure.set > 0.002) bend = `Pure strip stays bent ${mm(model.stripPure.set)}; alloy strip sprang back`;
      else if (model.bentTo > 0) bend = 'Both strips sprang back: pull further';
      return [
        { label: 'Pure aluminium model', value: pureText, tone: model.seenSlide ? ('ok' as const) : undefined },
        { label: 'Alloy model', value: alloyText, tone: model.seenHold ? ('ok' as const) : undefined },
        { label: 'Bend test', value: bend, tone: model.seenBend ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      const busy = model.running !== null;
      return [
        { id: 'push-pure', label: 'Push the pure metal', disabled: busy, run: () => model.run('pure') },
        { id: 'push-alloy', label: 'Push the alloy', disabled: busy, run: () => model.run('alloy') },
        { id: 'bend', label: 'Bend both strips', disabled: busy, run: () => model.run('bend') },
        { id: 'again', label: 'Set it up again', disabled: busy || (model.pure.set === 0 && model.stripPure.set === 0), run: () => model.again() },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [
        { id: 'pure', position: toWorld(rig.tags.pure, tagAt.pure), text: newtons(model.pure.force), sub: model.pure.force > A.lattice.slipPure - 0.01 ? 'layers sliding' : model.pure.set > 0.002 ? 'layers have slid' : 'push' },
        { id: 'alloy', position: toWorld(rig.tags.alloy, tagAt.alloy), text: newtons(model.alloy.force), sub: model.alloy.force > 0.05 ? 'layers hold' : 'push' },
      ];
      if (model.at.bend > 0.001) out.push({ id: 'handle', position: toWorld(rig.tags.handle, tagAt.handle), text: newtons(model.stripPure.force + model.stripAlloy.force, 1), sub: 'pull on both strips' });
      else if (model.stripPure.set > 0.03) {
        out.push({ id: 'tipAlloy', position: toWorld(rig.tags.tipAlloy, tagAt.tipAlloy), text: 'Alloy', sub: 'sprang back' });
        toWorld(rig.tags.tipPure, tagAt.tipPure).y -= 0.52;
        out.push({ id: 'tipPure', position: tagAt.tipPure, text: 'Pure aluminium', sub: 'stays bent' });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setHighlight(false);
      rig.setLattice('pure', 0, 0);
      rig.setLattice('alloy', 0, 0);
      rig.setStrips(0, { down: 0, set: 0 }, { down: 0, set: 0 });
    },
  };
}
