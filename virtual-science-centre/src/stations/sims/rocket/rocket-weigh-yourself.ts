// Weigh yourself station: the student picks up the 5 kg mass and carries it (drag it, or use the buttons or
// the arrow keys) to the newton meter and the beam balance of each gravity bay. The model
// (rocket-weigh-yourself.model.ts) holds the physics of the spring and the beam; this file reads the hand,
// moves the mass and fills in the results boards.
import * as THREE from 'three';
import { MASS, type WeighRig } from '../../../world/exhibits/rocket/rocket-weigh-yourself';
import { ARROW, ForceArrow, fittedShot } from '../../arrows';
import { WEIGH } from '../../data/rocket/rocket-weigh-yourself';
import { Hands } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { WeighModel, weightOf, type Place } from './rocket-weigh-yourself.model';

/** metres of arrow for each newton */
const ARROW_SCALE = 0.012;
/** the arrow is drawn this many times thicker than a bench-top arrow, to be seen across three bays */
const ARROW_SIZE = 2.6;
/** seconds the mass takes to travel to where it is set down */
const TRAVEL = 0.55;
const PLACES: readonly Place[] = ['shelf', 'hook', 'pan'];

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as WeighRig;
  const worlds = WEIGH.worlds;
  let model = new WeighModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 4.5);
  const pos = rig.mass.position;
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const grip = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const tag = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const local = new THREE.Ray();
  const inverse = new THREE.Matrix4();
  const DOWN = new THREE.Vector3(0, -1, 0);
  let arrow: ForceArrow | null = null;
  let running = false;
  let carrying: 'held' | 'moving' | null = null;
  let origin: { bay: number; place: Place } = { bay: 0, place: 'shelf' };
  let target: { bay: number; place: Place } = { bay: 0, place: 'shelf' };
  let u = 0;
  let shown = -1;
  const posed = [
    [NaN, NaN],
    [NaN, NaN],
    [NaN, NaN],
  ];

  /** which bay a point of the exhibit is in */
  const bayAt = (x: number) => Math.max(0, Math.min(worlds.length - 1, Math.round((x - worlds[0].x) / (worlds[1].x - worlds[0].x))));
  const slot = (bay: number, place: Place, out: THREE.Vector3) => rig.slot(bay, place, model.stretch[bay], model.tilt[bay], out);

  const go = (bay: number, place: Place) => {
    target = { bay, place };
    from.copy(pos);
    u = 0;
    carrying = 'moving';
    model.put(bay, null);
  };

  /** the pointer's ray, in the exhibit's own space, where it crosses the plane the mass is carried in */
  const onCarryPlane = (ray: THREE.Ray, out: THREE.Vector3): boolean => {
    rig.root.updateWorldMatrix(true, false);
    local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
    if (Math.abs(local.direction.z) < 1e-5) return false;
    const t = (rig.carryZ - local.origin.z) / local.direction.z;
    if (t <= 0) return false;
    local.at(t, out);
    return true;
  };

  hands.add({
    object: rig.mass,
    hint: true,
    enabled: () => carrying !== 'moving',
    onGrab(ray) {
      if (model.place) origin = { bay: model.bay, place: model.place };
      model.put(model.bay, null);
      carrying = 'held';
      grip.set(0, 0, 0);
      if (onCarryPlane(ray, hit)) grip.set(pos.x - hit.x, pos.y - hit.y, 0);
      ctx.sound('click');
    },
    onDrag(ray) {
      if (carrying !== 'held' || !onCarryPlane(ray, hit)) return;
      const [left, right, bottom, top] = rig.reach;
      pos.set(Math.max(left, Math.min(right, hit.x + grip.x)), Math.max(bottom, Math.min(top, hit.y + grip.y)), rig.carryZ);
      model.put(bayAt(pos.x), null);
    },
    onRelease() {
      if (carrying !== 'held') return;
      // set it down on the nearest hook, pan or shelf; too far from all of them, it goes back where it came from
      let best: { bay: number; place: Place } | null = null;
      let near = 0.6;
      for (let bay = 0; bay < worlds.length; bay++) {
        for (const place of PLACES) {
          slot(bay, place, to);
          const d = Math.hypot(to.x - pos.x, to.y - pos.y);
          if (d < near) {
            near = d;
            best = { bay, place };
          }
        }
      }
      const next = best ?? origin;
      go(next.bay, next.place);
    },
  });

  const carry = (place: Place, bay = model.bay) => {
    if (carrying) return;
    ctx.sound('click');
    go(bay, place);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') carry('shelf', (model.bay + 1) % worlds.length);
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') carry('shelf', (model.bay + worlds.length - 1) % worlds.length);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') carry('hook');
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') carry('pan');
    else return;
    e.preventDefault();
  };

  const poseAll = (force = false) => {
    for (let i = 0; i < worlds.length; i++) {
      if (!force && Math.abs(posed[i][0] - model.stretch[i]) < 1e-5 && Math.abs(posed[i][1] - model.tilt[i]) < 1e-5) continue;
      posed[i][0] = model.stretch[i];
      posed[i][1] = model.tilt[i];
      rig.pose(i, model.stretch[i], model.tilt[i]);
    }
  };

  const reset = () => {
    model = new WeighModel();
    carrying = null;
    origin = { bay: 0, place: 'shelf' };
    slot(0, 'shelf', pos);
    poseAll(true);
    rig.drawBoard(model.weights, model.masses);
    shown = 0;
  };

  /** the weight of the mass where it is now, in newtons */
  const weightHere = () => weightOf(WEIGH.mass, worlds[model.bay].g);

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      reset();
      arrow = new ForceArrow(ARROW.weight);
      arrow.object.scale.setScalar(ARROW_SIZE);
      ctx.world.dynamic.add(arrow.object);
      rig.setHighlight(true);
      hands.start();
      addEventListener('keydown', onKey);
    },
    update(dt) {
      model.step(dt);
      poseAll();
      if (carrying === 'moving') {
        u = Math.min(1, u + dt / (ctx.reducedMotion ? 0.01 : TRAVEL));
        slot(target.bay, target.place, to);
        const k = u * u * (3 - 2 * u);
        pos.lerpVectors(from, to, k);
        pos.y += Math.sin(Math.PI * u) * 0.22;
        if (u >= 1) {
          carrying = null;
          model.put(target.bay, target.place);
          origin = target;
          ctx.sound('tick');
        }
      } else if (!carrying && model.place) {
        slot(model.bay, model.place, pos);
      }
      if (model.measurements !== shown) {
        shown = model.measurements;
        rig.drawBoard(model.weights, model.masses);
        ctx.sound('ping');
      }

      /* the weight of the mass, drawn from its centre: it changes with the bay, wherever the mass rests */
      rig.root.updateWorldMatrix(true, false);
      centre.set(pos.x, pos.y + MASS.height / 2, pos.z + MASS.radius).applyMatrix4(rig.root.matrixWorld);
      arrow?.set(centre, DOWN, (weightHere() * ARROW_SCALE) / ARROW_SIZE);
      tag.set(pos.x + 0.5, pos.y + MASS.height * 0.1, pos.z + MASS.radius).applyMatrix4(rig.root.matrixWorld);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag the mass to a hook, a pan or a shelf, or use the buttons or the arrow keys.';
    },
    readout() {
      const world = worlds[model.bay];
      const onHook = !carrying && model.place === 'hook';
      const onPan = !carrying && model.place === 'pan';
      return [
        { label: 'Bay', value: `${world.name}: g = ${world.g} N/kg` },
        { label: 'Newton meter', value: onHook ? `${model.meterReading(model.bay).toFixed(1)} N` : 'Nothing on its hook' },
        { label: 'Beam balance', value: onPan ? (model.balanced(model.bay) ? `Level: ${WEIGH.standard.toFixed(1)} kg` : 'Swinging') : 'Nothing on its pan' },
        model.solved
          ? { label: 'Results board', value: 'All 6 readings taken', tone: 'ok' as const }
          : { label: 'Results board', value: `${model.measurements} of 6 readings` },
      ];
    },
    controls() {
      const busy = carrying !== null;
      const next = worlds[(model.bay + 1) % worlds.length];
      return [
        { id: 'hook', label: 'Hang on the newton meter', disabled: busy || model.place === 'hook', run: () => carry('hook') },
        { id: 'pan', label: 'Put on the beam balance', disabled: busy || model.place === 'pan', run: () => carry('pan') },
        { id: 'next', label: `Carry to the ${next.name} bay`, disabled: busy, run: () => carry('shelf', (model.bay + 1) % worlds.length) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      return [{ id: 'weight', position: tag, text: 'Weight', sub: `${weightHere().toFixed(1)} N` }];
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      arrow?.dispose();
      arrow = null;
      rig.setHighlight(false);
      // the readings stay on the boards while the student reads on; the next visit starts afresh
      carrying = null;
      if (model.place) slot(model.bay, model.place, pos);
      else slot(origin.bay, origin.place, pos);
    },
  };
}
