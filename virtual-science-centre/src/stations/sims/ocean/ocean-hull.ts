// Submarine hull station: the student works the hand pump of the test chamber (take hold of the orange handle
// and push it down, again and again) to raise the pressure of the water round three model hulls, and taps the
// red valve to let the pressure out and fit new hulls. Arrows on the hulls show the pressure of the water:
// square to every surface, the same length everywhere, growing as the pressure rises. The model
// (ocean-hull.model.ts) holds the numbers; this file reads the hand, moves the exhibit and reports the figures.
import * as THREE from 'three';
import type { HullRig } from '../../../world/exhibits/ocean/ocean-hull';
import { ARROW, fittedShot } from '../../arrows';
import { HULL } from '../../data/ocean/ocean-hull';
import { Hands, alongLine } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { HullModel, forceOn, kPa, newtons, pressureAt, type HullEvent } from './ocean-hull.model';

/** the length of every pressure arrow at the chamber's highest pressure, in metres */
const LONGEST = 0.125;
const THICK = 0.011;
const UP = new THREE.Vector3(0, 1, 0);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as HullRig;
  const model = new HullModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.95);
  const pushFrom = new THREE.Vector3();
  const pushDir = new THREE.Vector3();
  rig.handleLine(pushFrom, pushDir);
  const spots = rig.arrowSpots();
  const tagAt = { box: new THREE.Vector3(), thin: new THREE.Vector3(), thick: new THREE.Vector3() };
  const m4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  let shafts: THREE.InstancedMesh | null = null;
  let tips: THREE.InstancedMesh | null = null;
  let arrowMat: THREE.MeshBasicMaterial | null = null;
  let running = false;
  let push = 0;
  let pushShown = 0;
  let grabbedAt = 0;
  let owed = 0;
  let needle = 0;
  let drawn = -1;
  let dirty = true;
  let drawClock = 0;
  let clock = 0;
  let releasedAt = -10;

  const view = () => ({ depth: model.depth, needle, boxAt: model.boxAt, thinAt: model.thinAt, done: model.solved && model.full });

  const happen = (events: HullEvent[]) => {
    for (const e of events) ctx.sound(e === 'full' ? 'right' : 'thud');
    if (events.length) rig.setHulls(model.dented);
    dirty = true;
  };
  /** Raise the pressure by whole clicks of the pump. */
  const pump = (clicks: number) => {
    if (model.full || clicks <= 0) return;
    ctx.sound('tick');
    happen(model.pump(clicks));
  };
  /** The handle pushed down by a part of its travel: a full stroke is `strokeClicks` clicks. */
  const pushed = (part: number) => {
    owed += part * HULL.strokeClicks;
    const whole = Math.floor(owed + 1e-6);
    if (whole <= 0) return;
    owed -= whole;
    pump(whole);
  };
  const release = () => {
    // a button that is held down repeats: the valve opens once
    if (clock - releasedAt < 0.5) return;
    releasedAt = clock;
    if (model.clicks > 0) ctx.sound('hiss');
    model.release();
    owed = 0;
    rig.setHulls(0);
    dirty = true;
  };

  hands.add({
    object: rig.handle,
    hint: true,
    onGrab(ray) {
      grabbedAt = alongLine(ray, pushFrom, pushDir) - push * rig.handleTravel;
    },
    onDrag(ray) {
      // only the push down pumps: the way back up draws more water into the barrel
      const v = THREE.MathUtils.clamp((alongLine(ray, pushFrom, pushDir) - grabbedAt) / rig.handleTravel, 0, 1);
      if (v > push) pushed(v - push);
      push = v;
    },
    onRelease() {
      push = 0;
    },
  });
  hands.add({ object: rig.valve, onTap: release });

  /** The buttons: the handle dips as the stroke is made. */
  const stroke = (clicks: number) => {
    if (model.full) return;
    pushShown = Math.max(pushShown, clicks >= HULL.strokeClicks ? 1 : 0.35);
    pump(clicks);
  };

  const setArrows = (length: number) => {
    if (!shafts || !tips) return;
    const show = length > 0.012;
    shafts.visible = show;
    tips.visible = show;
    if (!show) return;
    const head = Math.min(0.05, length * 0.45);
    spots.forEach((s, i) => {
      quat.setFromUnitVectors(UP, s.dir);
      // the tail stands off the hull; the tip touches it
      at.copy(s.tip).addScaledVector(s.dir, -length);
      shafts!.setMatrixAt(i, m4.compose(at, quat, size.set(THICK, length - head, THICK)));
      at.copy(s.tip).addScaledVector(s.dir, -head);
      tips!.setMatrixAt(i, m4.compose(at, quat, size.set(head * 0.5, head, head * 0.5)));
    });
    shafts.instanceMatrix.needsUpdate = true;
    tips.instanceMatrix.needsUpdate = true;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      arrowMat = new THREE.MeshBasicMaterial({ color: ARROW.pressure, depthTest: false, transparent: true, opacity: 0.95, toneMapped: false });
      shafts = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0), arrowMat, spots.length);
      tips = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 12).translate(0, 0.5, 0), arrowMat, spots.length);
      for (const mesh of [shafts, tips]) {
        mesh.frustumCulled = false;
        mesh.renderOrder = 6;
        mesh.visible = false;
        ctx.world.dynamic.add(mesh);
      }
      hands.start();
      rig.setHulls(model.dented);
      rig.draw(view());
    },
    update(dt) {
      clock += dt;
      pushShown += (push - pushShown) * (1 - Math.exp(-10 * dt));
      rig.setHandle(pushShown);
      // the needle swings to the pressure rather than jumping
      const goal = model.depth;
      needle += (goal - needle) * (1 - Math.exp(-9 * dt));
      if (Math.abs(goal - needle) < 0.5) needle = goal;
      setArrows((needle / HULL.depth) * LONGEST);
      drawClock += dt;
      if (drawClock >= 0.08 && (dirty || needle !== drawn)) {
        drawClock = 0;
        dirty = false;
        drawn = needle;
        rig.draw(view());
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Take hold of the orange pump handle and push it down, again and again: every stroke raises the pressure of the water in the chamber. Tap the red valve to let the pressure out and fit new hulls. The buttons below do the same.';
    },
    readout() {
      const top = pressureAt(HULL.depth);
      const task =
        model.step === 0
          ? 'Pump up the pressure and watch the three hulls. Which one dents first?'
          : model.step === 1
            ? `The box hull dented at ${kPa(pressureAt(model.boxAt ?? 0))} (${model.boxAt} m): flat sides bend. Keep pumping: do the round hulls hold?`
            : model.step === 2
              ? `The thin round hull dented at ${kPa(pressureAt(model.thinAt ?? 0))} (${model.thinAt} m). Take the thick one to ${kPa(top)}, as at ${HULL.depth} m.`
              : `The thick round hull holds at ${kPa(top)} (${HULL.depth} m). A ${HULL.porthole} m² porthole there takes ${newtons(forceOn(top, HULL.porthole))}.`;
      // three tiles, so that the panel stays one row high and the chamber stays in view
      return [
        { label: 'Pressure the water adds', value: model.depth > 0 ? `${kPa(model.pressure)}, as at ${model.depth} m down` : '0 kPa, as at the surface' },
        { label: `Force on a ${HULL.porthole} m² porthole`, value: newtons(model.force) },
        { label: 'Your task', value: task, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        { id: 'pump', label: 'Pump one full stroke', disabled: model.full, run: () => stroke(HULL.strokeClicks) },
        { id: 'pump-short', label: 'Pump one short stroke', disabled: model.full, run: () => stroke(HULL.shortClicks) },
        { id: 'release', label: 'Let the pressure out and fit new hulls', disabled: model.clicks === 0, run: release },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const state = (dentedAt: number | null) => (dentedAt !== null ? `dented: ${kPa(pressureAt(dentedAt))}` : model.clicks > 0 ? 'holding' : 'not loaded');
      return [
        { id: 'box', position: rig.tags.box.getWorldPosition(tagAt.box), text: 'Box hull', sub: state(model.boxAt) },
        { id: 'thin', position: rig.tags.thin.getWorldPosition(tagAt.thin), text: 'Thin round', sub: state(model.thinAt) },
        { id: 'thick', position: rig.tags.thick.getWorldPosition(tagAt.thick), text: 'Thick round', sub: state(null) },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      for (const mesh of [shafts, tips]) {
        if (!mesh) continue;
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.dispose();
      }
      arrowMat?.dispose();
      shafts = tips = null;
      arrowMat = null;
      rig.setHighlight(false);
      rig.setHandle(0);
      rig.setHulls(0);
      rig.draw({ depth: 0, needle: 0, boxAt: null, thinAt: null, done: false });
    },
  };
}
