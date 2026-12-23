// Stopping track station. The student takes hold of the kart, pulls it up the ramp and lets go; it settles on
// the nearest height mark and runs. The flag is slid along the tape by hand to mark a prediction. Buttons and
// keys do the same. The model (fair-stopping-track.model.ts) holds the physics; this file reads the hand,
// moves the exhibit and reports the figures.
import * as THREE from 'three';
import type { StopRig } from '../../../world/exhibits/fair/fair-stopping-track';
import { fittedShot } from '../../arrows';
import { STOP } from '../../data/fair/fair-stopping-track';
import { Hands, alongLine } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { StopModel, alongFor } from './fair-stopping-track.model';

const m1 = (x: number) => `${x.toFixed(1)} m/s`;
const dist = (d: number) => `${Number.isInteger(d * 10) ? d.toFixed(1) : d.toFixed(2)} m`;
const X = new THREE.Vector3(1, 0, 0);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as StopRig;
  const model = new StopModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 5.6);
  const toLocal = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const tagAt = { kart: new THREE.Vector3(), flag: new THREE.Vector3(), points: STOP.heights.map(() => new THREE.Vector3()) };
  let running = false;
  /** where the kart is drawn along the track; it follows the model except while a hand has it on the flat */
  let shown = 0;
  let handOn = false;
  let grabbed = 0;
  /** where the buttons are easing the kart to along the ramp, or null */
  let pulling: number | null = null;
  let flagGrab = 0;
  let flagShown = 0;
  let flagHeld = false;
  let refused = '';
  let refusedFor = 0;

  const local = (world: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    toLocal.copy(rig.root.matrixWorld).invert();
    return ray.copy(world).applyMatrix4(toLocal);
  };
  /** where the pointer is along the track: negative up the ramp, positive along the flat */
  const pointerAlong = (world: THREE.Ray): number => {
    const r = local(world);
    const flat = alongLine(r, rig.foot, X);
    return flat >= 0 ? flat : -Math.max(0, alongLine(r, rig.foot, rig.upRamp));
  };
  const letGo = () => {
    if (pulling !== null) model.hold(pulling);
    pulling = null;
    const result = model.release();
    if (result === 'run') ctx.sound('whoosh');
    else if (result === 'flag') {
      refused = `The catch is holding the kart at ${model.mark?.toFixed(2)} m. First slide the flag along the tape to where you predict it will stop, then let go.`;
      refusedFor = 6;
      ctx.sound('tick');
    }
  };
  const pull = (height: number) => {
    if (model.moving) return;
    model.hold(model.phase === 'held' ? -model.u : 0);
    pulling = alongFor(height);
  };
  const nudgeFlag = (by: number) => {
    if (!model.moveFlag(model.flag + by)) return;
    refusedFor = 0;
    ctx.sound('tick');
  };

  hands.add({
    object: rig.grips.kart,
    hint: true,
    enabled: () => !model.moving,
    onGrab(world) {
      pulling = null;
      handOn = true;
      grabbed = shown - pointerAlong(world);
    },
    onDrag(world) {
      // the kart can be rolled back along the flat and up the ramp, but not pushed forwards past where it stands
      const u = Math.min(Math.max(0, shown), pointerAlong(world) + grabbed);
      shown = u;
      if (u < 0) model.hold(-u);
      else if (model.phase === 'held') model.hold(0);
    },
    onRelease() {
      handOn = false;
      if (model.phase === 'held') letGo();
      else if (shown < model.u) model.park();
    },
    // a press on the kart while the catch holds it lets it go
    onTap() {
      handOn = false;
      if (model.phase === 'held') letGo();
    },
  });
  hands.add({
    object: rig.grips.flag,
    hint: true,
    enabled: () => !model.moving,
    onGrab(world) {
      flagHeld = true;
      flagGrab = flagShown - alongLine(local(world), rig.tapeZero, X);
    },
    onDrag(world) {
      flagShown = Math.min(STOP.flagMax, Math.max(0, alongLine(local(world), rig.tapeZero, X) + flagGrab));
    },
    onRelease() {
      flagHeld = false;
      if (!model.moveFlag(flagShown)) return;
      refusedFor = 0;
      ctx.sound('tick');
    },
  });

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (digit >= 0) pull(STOP.heights[digit]);
    else if (e.code === 'Space' || e.code === 'Enter') letGo();
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') nudgeFlag(-STOP.flagStep);
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') nudgeFlag(STOP.flagStep);
    else return;
    e.preventDefault();
  };

  const points = () => [...model.runs.values()].sort((a, b) => a.height - b.height).map((r) => ({ speed: r.speed, distance: r.distance }));
  const draw = () => {
    rig.setKart(shown);
    rig.setFlag(flagShown);
    rig.setPoints(points());
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.busy = true;
      hands.start();
      addEventListener('keydown', onKey);
      draw();
    },
    update(dt) {
      refusedFor = Math.max(0, refusedFor - dt);
      if (pulling !== null && model.phase === 'held') {
        // the buttons draw the kart up the ramp smoothly, as a hand would
        const now = -model.u;
        const next = ctx.reducedMotion ? pulling : now + (pulling - now) * (1 - Math.exp(-dt * 6));
        model.hold(Math.abs(next - pulling) < 0.004 ? pulling : next);
      }
      for (const event of model.step(dt)) {
        if (event === 'brakes') ctx.sound('hiss');
        else if (event === 'stopped') ctx.sound(model.solved ? 'ping' : 'tick');
      }
      if (!handOn || model.moving) shown = model.u;
      if (!flagHeld) flagShown += (model.flag - flagShown) * (ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 14));
      draw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (refusedFor > 0 && model.phase === 'held') return refused;
      if (model.solved) return 'Twice the speed, four times the braking distance: the energy in the kinetic store, which the brakes must transfer away, goes as the speed squared.';
      if (model.moving) return model.phase === 'braking' ? 'The brakes are on: 100 N against the motion. Watch where the kart stops on the tape.' : 'The kart speeds up down the ramp. Its brakes come on at the red line.';
      if (model.phase === 'held') {
        const mark = model.mark;
        if (mark !== null && model.needsFlag(mark)) return `Before this run from ${mark.toFixed(2)} m: slide the flag along the tape to where you predict the kart will stop. Then let go.`;
        return mark === null ? 'Pull the kart further up the ramp, to one of the yellow height marks.' : `Holding the kart near the ${mark.toFixed(2)} m mark. Let go.`;
      }
      if (model.runs.size === 0) return 'Take hold of the kart, pull it up the ramp to a yellow height mark and let go. Read where it stops on the tape. Or use the buttons.';
      if (!model.compared) {
        const missing = STOP.pair.filter((h) => !model.runs.has(h)).map((h) => `${h.toFixed(2)} m`);
        return `Pull the kart back and try another height. To compare speeds of 2.0 m/s and 4.0 m/s you need the runs from ${missing.join(' and ')}.`;
      }
      if (model.prediction === null) return 'From 0.80 m the kart was twice as fast as from 0.20 m, and went four times as far. Now pick a height you have not tried, slide the flag to where you predict it will stop, and test it.';
      return 'One more height to try: at least three runs make the curve on the graph.';
    },
    readout() {
      const last = model.last;
      // three tiles, so the panel stays low and the tape stays in view
      let first: SimReadout;
      if (model.phase === 'held') first = { label: 'Kart, 50 kg', value: `${model.height.toFixed(2)} m above the flat track` };
      else if (model.moving) first = { label: 'Kart, 50 kg', value: `${m1(model.speed)}${model.phase === 'braking' ? ', brakes on' : ''}` };
      else first = { label: 'Kart, 50 kg', value: last ? `Let go from ${last.height.toFixed(2)} m: ${m1(last.speed)} at the brake line` : 'At the foot of the ramp' };
      const second: SimReadout = { label: 'Kinetic store, and the brakes\' work', value: last ? `½ × 50 × ${last.speed.toFixed(1)}² = ${last.energy} J. Brakes: 100 N × ${dist(last.distance)} = ${last.energy} J` : 'No run yet' };
      const [slow, fast] = STOP.pair.map((h) => model.runs.get(h));
      const p = model.prediction;
      let third: SimReadout = { label: 'Compare', value: 'Runs from 0.20 m and 0.80 m are needed' };
      if (p && model.solved) third = { label: 'Twice the speed, four times the distance', value: `Your flag: ${dist(p.flag)}. The kart stopped at ${dist(p.distance)}${Math.abs(p.flag - p.distance) < 0.3 ? ': close' : ''}`, tone: 'ok' };
      else if (slow && fast) third = { label: 'Twice the speed, four times the distance', value: `${m1(slow.speed)}: ${dist(slow.distance)}. ${m1(fast.speed)}: ${dist(fast.distance)}` };
      else if (p) third = { label: 'Your flag', value: `At ${dist(p.flag)}; the kart stopped at ${dist(p.distance)}` };
      return [first, second, third];
    },
    controls() {
      const list: SimControl[] = STOP.heights.map((h, i) => ({ id: `pull-${i}`, label: `Pull to ${h.toFixed(2)} m`, disabled: model.moving || pulling === alongFor(h), run: () => pull(h) }));
      list.push({ id: 'release', label: 'Let go', disabled: model.phase !== 'held', run: letGo });
      list.push({ id: 'flag-back', label: 'Flag back', disabled: model.moving || model.flag <= 0, run: () => nudgeFlag(-STOP.flagStep) });
      list.push({ id: 'flag-on', label: 'Flag forward', disabled: model.moving || model.flag >= STOP.flagMax, run: () => nudgeFlag(STOP.flagStep) });
      return list;
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      const at = rig.tags.kart.getWorldPosition(tagAt.kart);
      if (model.phase === 'held') out.push({ id: 'kart', position: at, text: `${model.height.toFixed(2)} m`, sub: 'above the flat track' });
      else if (model.moving) out.push({ id: 'kart', position: at, text: m1(model.speed) });
      else if (model.phase === 'stopped' && model.last) out.push({ id: 'kart', position: at, text: `Stopped at ${dist(model.last.distance)}`, sub: `from ${m1(model.last.speed)}` });
      else out.push({ id: 'kart', position: at, text: 'Kart', sub: `${STOP.mass} kg` });
      out.push({ id: 'flag', position: rig.tags.flag.getWorldPosition(tagAt.flag), text: flagHeld ? dist(Math.round(flagShown / STOP.flagStep) * STOP.flagStep) : model.flag > 0 ? `Flag ${dist(model.flag)}` : 'Flag', sub: model.flag > 0 || flagHeld ? undefined : 'slides along the tape' });
      points().forEach((p, i) => out.push({ id: `point-${i}`, position: rig.tags.points[i].getWorldPosition(tagAt.points[i]), text: dist(p.distance) }));
      return out;
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      rig.setKart(0);
      rig.setFlag(0);
      rig.setPoints([]);
      rig.busy = false;
    },
  };
}
