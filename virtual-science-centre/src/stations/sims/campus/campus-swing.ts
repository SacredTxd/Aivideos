// Swing station: the student takes hold of the rider, pulls the swing back along its arc and lets go, then
// slides the speed gate along its rail to find where the rider passes fastest. Both are handled in the
// world with the mouse or a finger; the buttons and keys do the same. The model (campus-swing.model.ts)
// holds the physics; this file reads the hand, moves the exhibit and reports the figures.
import * as THREE from 'three';
import { merge } from '../../../core/geo';
import type { SwingRig } from '../../../world/exhibits/campus/campus-swing';
import { fittedShot } from '../../arrows';
import { SWING } from '../../data/campus/campus-swing';
import { Hands, alongLine, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { SwingModel, angleFor } from './campus-swing.model';

const joules = (j: number) => `${Math.round(j)} J`;
const metres = (m: number) => `${Math.abs(m).toFixed(1)} m`;
const speed = (v: number) => `${v.toFixed(2)} m/s`;
const place = (at: number) => (Math.abs(at) < 0.05 ? 'at the lowest point' : `${metres(at)} from the lowest point`);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as SwingRig;
  const model = new SwingModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 4.2);
  // A screen held upright has no room for the board as well: there the view is centred on the ruler, the swing
  // and the gate's rail, and the panel and the tags give the three stores.
  rig.root.updateWorldMatrix(true, false);
  const aside = new THREE.Vector3(-0.95, 0, 0).transformDirection(rig.root.matrixWorld).multiplyScalar(0.95);
  const upright = fittedShot({ position: ctx.shot.position.clone().add(aside), target: ctx.shot.target.clone().add(aside), fov: ctx.shot.fov }, ctx.camera, 3.1);
  const toLocal = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const ORIGIN = new THREE.Vector3();
  const FACING = new THREE.Vector3(0, 0, 1);
  const RAIL = new THREE.Vector3(0, 0.25, rig.railZ);
  const ALONG = new THREE.Vector3(1, 0, 0);
  const tagAt = { rider: new THREE.Vector3(), gate: new THREE.Vector3(), bars: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], readings: [] as THREE.Vector3[] };
  let running = false;
  /** angle between the pointer and the swing when it was grabbed, so it does not jump to the pointer */
  let grabAngle = 0;
  let grabGate = 0;
  /** where the buttons are easing the swing to, or null */
  let pulling: number | null = null;
  /** where a hand that caught the swing in mid-air is drawing it to, or null */
  let reaching: number | null = null;
  // helpers drawn while the station runs: the line the gate measures on and the level of the rider's mark
  let beam: THREE.Mesh | null = null;
  let level: THREE.Mesh | null = null;
  let helperMaterial: THREE.MeshBasicMaterial | null = null;
  let levelMaterial: THREE.MeshBasicMaterial | null = null;

  /** the pointer's ray in the exhibit's own frame */
  const local = (world: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    toLocal.copy(rig.root.matrixWorld).invert();
    return ray.copy(world).applyMatrix4(toLocal);
  };
  /** angle of the pointer round the pivot, measured like the swing's own angle */
  const pointerAngle = (world: THREE.Ray): number | null => {
    const p = onPlane(local(world), ORIGIN, FACING, hit);
    return p ? Math.atan2(p.x, rig.pivotHeight - p.y) : null;
  };

  hands.add({
    object: rig.grip,
    hint: true,
    onGrab(world) {
      pulling = null;
      const a = pointerAngle(world);
      model.hold(model.angle);
      grabAngle = a === null ? 0 : model.angle - a;
    },
    onDrag(world) {
      const a = pointerAngle(world);
      if (a !== null) model.hold(a + grabAngle);
    },
    onRelease() {
      model.release();
    },
  });
  // a press and drag anywhere in the swing's sweep catches it: the swing comes to the hand. A press alone does nothing.
  hands.add({
    object: rig.zone,
    onDrag(world) {
      if (reaching === null) {
        pulling = null;
        model.hold(model.angle);
      }
      reaching = pointerAngle(world) ?? reaching ?? model.angle;
    },
    onRelease() {
      if (reaching === null) return;
      // a quick flick lets go where the hand was, not where the swing had got to
      model.hold(reaching);
      reaching = null;
      model.release();
    },
  });
  hands.add({
    object: rig.gate,
    hint: true,
    onGrab(world) {
      grabGate = model.gate - alongLine(local(world), RAIL, ALONG);
    },
    onDrag(world) {
      model.moveGate(alongLine(local(world), RAIL, ALONG) + grabGate);
    },
    onRelease() {
      // settle on a tenth of a metre, so the lowest point is easy to hit
      model.moveGate(Math.round(model.gate * 10) / 10);
    },
  });

  const pull = () => {
    model.hold(model.angle);
    pulling = -angleFor(SWING.markHeight);
  };
  const letGo = () => {
    if (pulling !== null) model.hold(pulling);
    pulling = null;
    model.release();
  };
  const nudge = (by: number) => model.moveGate(Math.round((model.gate + by) / SWING.gateStep) * SWING.gateStep);
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') nudge(-SWING.gateStep);
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') nudge(SWING.gateStep);
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') pull();
    else if (e.code === 'KeyW' || e.code === 'ArrowUp') letGo();
    else return;
    e.preventDefault();
  };

  return {
    get shot() {
      return ctx.camera.aspect < 0.8 ? upright.get() : fitted.get();
    },
    start() {
      running = true;
      rig.busy = true;
      rig.setHighlight(true);
      helperMaterial = new THREE.MeshBasicMaterial({ color: 0xff4a3d, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });
      levelMaterial = new THREE.MeshBasicMaterial({ color: 0xff6a1f, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });
      // the line the gate measures on: along the ground from the gate to the swing's plane, then straight up
      const line = new THREE.BoxGeometry(0.014, 1.75, 0.014).translate(0, 0.9, 0);
      const floor = new THREE.BoxGeometry(0.014, 0.008, rig.railZ - 0.1).translate(0, 0.03, (rig.railZ - 0.1) / 2);
      beam = new THREE.Mesh(merge([line, floor]), helperMaterial);
      line.dispose();
      floor.dispose();
      level = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 0.012), levelMaterial);
      beam.renderOrder = level.renderOrder = 5;
      rig.root.add(beam, level);
      hands.start();
      addEventListener('keydown', onKey);
    },
    update(dt) {
      if (pulling !== null && model.held) {
        // the buttons draw the swing back smoothly, as a hand would
        const next = model.angle + (pulling - model.angle) * (1 - Math.exp(-dt * 7));
        model.hold(Math.abs(next - pulling) < 0.002 ? pulling : next);
      } else if (reaching !== null && model.held) model.hold(ctx.reducedMotion ? reaching : model.angle + (reaching - model.angle) * (1 - Math.exp(-dt * 14)));
      if (model.step(dt)) ctx.sound('tick');
      rig.setAngle(model.angle);
      rig.setGate(model.gate);
      rig.setBars([model.potential, model.kinetic, model.surroundings]);
      if (beam) beam.position.set(model.gate, 0, 0);
      if (level) {
        // from the ruler to the rider's mark, while the swing is held
        const x = model.sideways;
        const y = rig.pivotHeight - SWING.length + model.height;
        level.visible = model.held && Math.abs(x - rig.rulerX) > 0.05;
        level.scale.x = Math.abs(x - rig.rulerX);
        level.position.set((x + rig.rulerX) / 2, y, 0);
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'The rider is fastest at the lowest point of the swing.';
      if (model.held && model.releases > 0) return `Holding the rider ${model.height.toFixed(2)} m above the lowest point. Let go to start the swing.`;
      // the panel shows the hint it is given when the station opens, so the first one sets out the whole task
      if (model.releases === 0) return 'Pull the rider back to 0.80 m and let go: the speed gate reads the first pass. Slide the gate, let go from 0.80 m again, and find where the rider is fastest. Or use the buttons.';
      if (model.armed) return model.reach < Math.abs(model.gate) + 0.02 ? 'From this height the swing does not reach the speed gate. Pull it back higher, or slide the gate closer.' : 'Watch the speed gate as the rider passes it.';
      if (!model.readingHere) return 'The gate reads the first pass after each release. Pull the swing back to the same height and let go again.';
      if (!model.comparedElsewhere || model.readings.length < 2) return 'Slide the speed gate to another place, then let go from the same height again. Where is the rider fastest?';
      return 'Compare the readings along the rail. Leave the gate where the rider was fastest.';
    },
    readout() {
      const here = model.readingHere;
      const gate = here ? `${speed(here.speed)} ${place(here.at)}` : 'No reading here yet';
      // three tiles, so the panel stays low and the swing stays in view; the board in the world shows the three bars
      return [
        { label: 'Gravitational potential store', value: `${joules(model.potential)}, rider ${model.height.toFixed(2)} m above the lowest point` },
        { label: 'Kinetic store', value: `${joules(model.kinetic)}, and ${joules(model.surroundings)} transferred to the surroundings` },
        model.solved ? { label: 'Speed gate', value: `Fastest at the lowest point: ${speed((model.readingHere ?? model.fastest)!.speed)}`, tone: 'ok' as const } : { label: 'Speed gate', value: gate },
      ];
    },
    controls() {
      const atMark = model.held && Math.abs(model.height - SWING.markHeight) < 0.005 && model.angle < 0;
      return [
        { id: 'pull', label: 'Pull back to 0.80 m', disabled: atMark || pulling !== null, run: pull },
        { id: 'release', label: 'Let go', disabled: !model.held, run: letGo },
        { id: 'gate-left', label: 'Gate to the left', disabled: model.gate <= -SWING.gateReach + 1e-6, run: () => nudge(-SWING.gateStep) },
        { id: 'gate-right', label: 'Gate to the right', disabled: model.gate >= SWING.gateReach - 1e-6, run: () => nudge(SWING.gateStep) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      if (model.held) out.push({ id: 'rider', position: rig.tags.rider.getWorldPosition(tagAt.rider), text: `${model.height.toFixed(2)} m`, sub: 'above the lowest point' });
      else if (model.releases === 0) out.push({ id: 'rider', position: rig.tags.rider.getWorldPosition(tagAt.rider), text: 'Rider', sub: `${SWING.mass} kg` });
      const here = model.readingHere;
      // the gate says what it has read here, or what it is waiting for
      const waiting = model.releases === 0 ? 'slides along the rail' : model.held || model.armed ? 'reads the first pass' : 'let go again to read here';
      out.push({ id: 'gate', position: rig.tags.gate.getWorldPosition(tagAt.gate), text: here ? speed(here.speed) : 'Speed gate', sub: here ? place(here.at) : waiting });
      // readings taken at other places from the same height stay where they were taken
      let n = 0;
      for (const r of model.readings) {
        if (r === here) continue;
        const at = (tagAt.readings[n] ??= new THREE.Vector3());
        rig.root.localToWorld(at.set(r.at, 0.42, rig.railZ));
        out.push({ id: `reading-${n}`, position: at, text: speed(r.speed) });
        n += 1;
      }
      // the board names each bar; the tag gives its value
      const stores = [model.potential, model.kinetic, model.surroundings];
      rig.tags.bars.forEach((tag, i) => out.push({ id: `bar-${i}`, position: tag.getWorldPosition(tagAt.bars[i]), text: joules(stores[i]) }));
      return out;
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      for (const helper of [beam, level]) {
        helper?.removeFromParent();
        helper?.geometry.dispose();
      }
      helperMaterial?.dispose();
      levelMaterial?.dispose();
      beam = level = null;
      helperMaterial = levelMaterial = null;
      rig.setHighlight(false);
      rig.setBars(null);
      rig.setGate(SWING.gateStart);
      rig.busy = false;
    },
  };
}
