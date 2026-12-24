// The villi station: the student pours a jug of digested food over a model of the wall of the small intestine, then
// builds the wall up by hand and pours the same meal again: the red ring pulls up the folds, a mat of villi is
// carried down from the shelf and set on them, and a comb of microvilli is fitted to the cells in the magnifier. One
// hundred particles run over each wall, and a tube collects those that are absorbed. In the end the student
// carries a glucose molecule, an amino acid, and fatty acids with glycerol into the vessels of a villus.
// The model (body-villi.model.ts) holds the working; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { rng } from '../../../core/math';
import { PARTICLES, VILLUS, type VilliRig } from '../../../world/exhibits/body/body-villi';
import { fittedShot } from '../../arrows';
import { Hands, alongLine, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { FOODS, PASSING, percentOf, surfaceOf, times, VilliModel, type Food, type Way } from './body-villi.model';

/** seconds a button takes to carry a thing to its place, and that the jug is tipped */
const CARRY = 0.7;
const TIPPED = 1.1;
const TIP = 1.95;

const NAMES: Record<Food, string> = { glucose: 'Glucose', amino: 'Amino acid', fat: 'Fatty acids and glycerol' };
/** where each particle waits in the space of the intestine, beside the villus (exhibit's own space) */
const WAITS: Record<Food, [number, number]> = { glucose: [0.71, 2.0], amino: [0.71, 1.5], fat: [1.41, 1.72] };

type Prop = 'jug' | 'mat' | 'brush';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as VilliRig;
  const model = new VilliModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.62);
  const R = rng(404);
  /** each particle of the meal: when it is poured, where across the wall it runs, and where it would be absorbed */
  const drops = Array.from({ length: PARTICLES }, (_, i) => ({ late: 0.9 * R(), z: R(), at: 0.08 + 0.84 * R(), lift: R(), order: i }));
  // which of them are absorbed when only some are: a fixed shuffled order
  for (let i = drops.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [drops[i].order, drops[j].order] = [drops[j].order, drops[i].order];
  }

  const at: Record<Prop, THREE.Vector3> = { jug: rig.rest.jug.clone(), mat: rig.rest.mat.clone(), brush: rig.rest.brush.clone() };
  /** what a button is carrying to its place, and how far it has got (0 to 1) */
  let carried: { what: Prop; t: number } | null = null;
  let held: Prop | null = null;
  const grabbed = new THREE.Vector3();
  const [p, q] = [new THREE.Vector3(), new THREE.Vector3()];
  let folds = 0;
  let foldTo: number | null = null;
  let villi = 0;
  let fuzz = 0;
  let tilt = 0;
  let pouring = 0;
  let foldGrab = 0;
  let running = false;
  let nudge = '';
  let last = '';
  /** the particle being sorted by hand, and the way a sorted one takes */
  let dragging: Food | null = null;
  const token: Record<Food, { at: THREE.Vector3; going: { way: Way; t: number; right: boolean; from: THREE.Vector3 } | null }> = {
    glucose: { at: new THREE.Vector3(...WAITS.glucose, 0), going: null },
    amino: { at: new THREE.Vector3(...WAITS.amino, 0), going: null },
    fat: { at: new THREE.Vector3(...WAITS.fat, 0), going: null },
  };
  /** the depth at which the particles are carried: in front of the villus */
  const FACE = VILLUS.z + 0.1;

  /** the pointer on an upright plane at depth z, in the exhibit's own space */
  const point = (ray: THREE.Ray, z: number): THREE.Vector3 | null => {
    rig.toWorld(p.set(0, 1.5, z));
    const hit = onPlane(ray, p, rig.front, q);
    return hit ? rig.toLocal(hit) : null;
  };

  const startPour = (): boolean => {
    if (!model.pour()) return false;
    nudge = '';
    pouring = TIPPED;
    ctx.sound('splash');
    return true;
  };
  /** the wall is one step further: take what was carried off its hook */
  const fit = (what: 'folds' | 'mat' | 'brush'): void => {
    if (!model.build()) return;
    nudge = '';
    ctx.sound('pop');
    if (what === 'folds') foldTo = 1;
  };
  const wants = (what: Prop): boolean => (what === 'jug' ? model.canPour : model.canBuild && model.stage === (what === 'mat' ? 1 : 2));

  const carry = (what: Prop) => {
    hands.add({
      object: rig.grips[what],
      hint: true,
      enabled: () => wants(what),
      onGrab(ray) {
        held = what;
        carried = null;
        const hit = point(ray, at[what].z);
        grabbed.copy(hit ?? at[what]).sub(at[what]);
      },
      onDrag(ray) {
        if (held !== what) return;
        // it comes forward as it leaves the shelf, so that nothing stands in its way
        const hit = point(ray, rig.goal[what].z);
        if (!hit) return;
        at[what].set(THREE.MathUtils.clamp(hit.x - grabbed.x, -1.6, 1.5), THREE.MathUtils.clamp(hit.y - grabbed.y, 1.12, 2.4), rig.goal[what].z);
        const w = rig.wall;
        if (what === 'jug') {
          at.jug.y = Math.max(at.jug.y, 1.52);
          if (at.jug.x > w.x0 - 0.1 && at.jug.x < w.x1 - 0.1 && at.jug.y < 1.86) startPour();
        } else if (what === 'mat') {
          if (at.mat.x > w.x0 && at.mat.x < w.x1 && at.mat.y < rig.goal.mat.y + 0.12) {
            held = null;
            fit('mat');
          }
        } else if (at.brush.distanceTo(rig.goal.brush) < 0.13) {
          held = null;
          fit('brush');
        }
      },
      onRelease() {
        if (held === what) held = null;
      },
      onTap: () => send(what),
    });
  };
  /** a button does what the hand would do */
  const send = (what: Prop): void => {
    if (!wants(what) || carried) return;
    nudge = '';
    ctx.sound('click');
    carried = { what, t: 0 };
  };
  for (const what of ['jug', 'mat', 'brush'] as const) carry(what);

  hands.add({
    object: rig.grips.fold,
    hint: true,
    enabled: () => model.stage === 0 && model.canBuild,
    onGrab(ray) {
      foldTo = null;
      rig.toWorld(p.set((rig.wall.x0 + rig.wall.x1) / 2, rig.wall.y, rig.wall.z1));
      grabbed.copy(p);
      foldGrab = alongLine(ray, grabbed, rig.up) - folds * rig.lift;
    },
    onDrag(ray) {
      if (model.stage !== 0) return;
      folds = THREE.MathUtils.clamp((alongLine(ray, grabbed, rig.up) - foldGrab) / rig.lift, 0, 1);
      if (folds > 0.97) fit('folds');
    },
    onRelease() {
      // let go half way, it sinks back
      if (model.stage === 0) foldTo = 0;
    },
    onTap() {
      fit('folds');
    },
  });

  const sorting = (food: Food): boolean => model.allPoured && !model.sorted[food] && !token[food].going;
  const middle = VILLUS.x;
  /** where a place is: in the space outside, in the epithelium, or in one of the vessels */
  const where = (v: THREE.Vector3): 'lumen' | 'epithelium' | 'tissue' | Way => {
    const dx = Math.abs(v.x - middle);
    const round = VILLUS.tip - VILLUS.half;
    const out = v.y > round ? Math.hypot(dx, v.y - round) : dx;
    if (out > VILLUS.half) return 'lumen';
    if (out > VILLUS.half - VILLUS.skin) return 'epithelium';
    if (dx < VILLUS.lacteal + 0.022 && v.y < VILLUS.lactealTip + 0.03) return 'lacteal';
    return Math.abs(dx - VILLUS.loop) < 0.055 || (v.y > 2.05 && out > 0.05) ? 'capillary' : 'tissue';
  };
  const deliver = (food: Food, way: Way): void => {
    const right = model.put(food, way);
    ctx.sound(right ? 'ping' : 'wrong');
    nudge = right ? '' : food === 'fat' ? 'Fats do not go into the blood capillaries here. Try the wide vessel in the middle.' : `${food === 'glucose' ? 'Glucose does' : 'Amino acids do'} not go into the lacteal. Try the capillaries on both sides of it.`;
    token[food].going = { way, t: 0, right, from: token[food].at.clone() };
  };
  const addTokens = (): void => {
    for (const food of FOODS) {
      hands.add({
        object: rig.tokens![food],
        hint: true,
        enabled: () => sorting(food),
        onGrab: () => (dragging = food),
        onDrag(ray) {
          const hit = point(ray, FACE);
          if (!hit || dragging !== food) return;
          token[food].at.set(THREE.MathUtils.clamp(hit.x, 0.62, 1.48), THREE.MathUtils.clamp(hit.y, 0.98, 2.42), FACE);
        },
        onRelease() {
          if (dragging !== food) return;
          dragging = null;
          const place = where(token[food].at);
          if (place === 'capillary' || place === 'lacteal') deliver(food, place);
          else if (place === 'epithelium') nudge = 'It is in the epithelium, which is only one cell thick. Take it on into one of the vessels.';
          else if (place === 'tissue') nudge = 'It is through the epithelium, which is only one cell thick. Now take it into one of the vessels.';
          else token[food].at.set(...WAITS[food], FACE);
        },
      });
    }
  };
  /** the buttons sort the particles in order: glucose, amino acid, fat */
  const sendToken = (way: Way): void => {
    const food = FOODS.find(sorting);
    if (food) deliver(food, way);
  };

  const task = (): string => {
    if (model.passing !== null) return 'The meal is passing. Watch how many particles go through the wall.';
    if (model.solved) return 'Folds, villi and microvilli give the wall a very large surface. Glucose and amino acids go into the blood, and fats into the lacteal.';
    if (model.allPoured) {
      const n = model.left.length;
      return n === 3 ? 'Carry the three particles beside the villus through its wall. Which vessel does each go into?' : `${NAMES[FOODS.find((f) => model.sorted[f])!]} sorted. ${n} more to go.`.replace(/^.*sorted\. 1 more to go\.$/, 'One more to go.');
    }
    switch (model.stage) {
      case 0:
        return model.canPour ? 'Pour the jug of digested food over the flat wall.' : 'Only 2 particles in 100 went through. Pull the red ring up to fold the wall.';
      case 1:
        return model.canPour ? 'The same meal again: pour it over the folds.' : 'A little more. Carry the mat of villi down from the shelf and set it on the folds.';
      case 2:
        return model.canPour ? 'Pour the same meal over the villi.' : 'Better. Now fit the microvilli to the cells in the magnifier.';
      default:
        return 'Every cell of every villus has microvilli now. Pour the meal once more.';
    }
  };

  /** the particles of the meal, where they are `t` seconds after the jug was tipped */
  const flow = (t: number | null): void => {
    const w = rig.wall;
    const taken = percentOf(model.stage);
    const above = 0.015 + 0.075 * villi;
    const from = rig.goal.jug.x + 0.16;
    const pace = PASSING - 1.3;
    for (const [i, d] of drops.entries()) {
      const u = t === null ? -1 : (t - 0.25 - d.late) / pace;
      if (u < 0) {
        rig.particle(i, 0, 0, 0, 0);
        continue;
      }
      const z = w.z0 + 0.04 + (w.z1 - w.z0 - 0.06) * d.z;
      const absorbed = d.order < taken;
      const go = absorbed ? Math.min(u, d.at) : Math.min(u, 1);
      const x = from + (w.x1 - from) * go;
      const y = rig.surface(x) + above * (0.75 + 0.5 * d.lift);
      const after = (u - go) * pace;
      if (absorbed) rig.particle(i, x, y - 0.3 * after, z, Math.max(0, 1 - after * 1.6));
      // the rest runs off the end and is carried on along the intestine
      else rig.particle(i, x + 0.1 * Math.min(1, after * 3), Math.max(0.9, y - 1.6 * after * after - 0.2 * after), z, after > 0.5 ? 0 : 1);
    }
    rig.particlesDone();
  };

  /** the way out: down the lacteal, or with the blood, which comes up on the left, passes the tip and leaves on the right */
  const path = (way: Way, from: THREE.Vector3): THREE.Vector3[] => {
    const y = THREE.MathUtils.clamp(from.y, 1.05, 1.9);
    const L = VILLUS.loop;
    const down = VILLUS.foot + 0.02;
    const list: [number, number][] = way === 'lacteal' ? [[0, y], [0, down]] : from.x > middle ? [[L, y], [L, down]] : [[-L, y], [-L, 2.04], [-L * 0.62, 2.16], [0, 2.195], [L * 0.62, 2.16], [L, 2.04], [L, down]];
    return list.map(([x, h]) => new THREE.Vector3(middle + x, h, FACE));
  };
  /** the point `far` metres along a line of points, or false past its end */
  const along = (line: THREE.Vector3[], far: number, out: THREE.Vector3): boolean => {
    for (let i = 1; i < line.length; i++) {
      const d = line[i].distanceTo(line[i - 1]);
      if (far <= d) {
        out.lerpVectors(line[i - 1], line[i], far / d);
        return true;
      }
      far -= d;
    }
    return false;
  };

  const showTokens = (dt: number): void => {
    for (const food of FOODS) {
      const t = token[food];
      if (!model.allPoured) {
        rig.setToken(food, null);
        continue;
      }
      if (t.going) {
        t.going.t += dt / 0.9;
        const k = t.going.t;
        if (t.going.right) {
          // into the vessel, and then away along it
          const way = path(t.going.way, t.going.from);
          if (k < 1) t.at.lerpVectors(t.going.from, way[0], THREE.MathUtils.smoothstep(k, 0, 1));
          else if (!along(way, (k - 1) * 0.6, t.at)) {
            rig.setToken(food, null);
            continue;
          }
        } else {
          t.at.lerpVectors(t.going.from, p.set(...WAITS[food], FACE), THREE.MathUtils.smoothstep(k, 0, 1));
          if (k >= 1) t.going = null;
        }
      } else if (dragging !== food && where(t.at) === 'lumen') t.at.set(...WAITS[food], FACE);
      rig.setToken(food, t.at, where(t.at) !== 'lumen');
    }
  };

  /** the exhibit as it stands before anyone has touched it */
  const reset = (): void => {
    rig.setFolds(0);
    rig.setVilli(0);
    rig.setMicrovilli(0);
    rig.setJug(rig.rest.jug, 0, false);
    rig.setMat(rig.rest.mat);
    rig.setBrush(rig.rest.brush);
    for (let i = 0; i < 4; i++) rig.setTube(i, 0);
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      reset();
      rig.effects(true);
      addTokens();
      hands.start();
      flow(null);
      showTokens(0);
    },
    update(dt) {
      model.update(dt);
      const state = `${model.stage} ${model.passing !== null} ${model.solved}`;
      if (state !== last) {
        if (last && model.solved) ctx.sound('right');
        last = state;
      }
      // a thing sent by a button goes to its place and does what it is for
      if (carried) {
        const { what } = carried;
        carried.t += dt / CARRY;
        at[what].lerpVectors(rig.rest[what], rig.goal[what], THREE.MathUtils.smoothstep(carried.t, 0, 1));
        if (carried.t >= 1) {
          if (what === 'jug') startPour();
          else fit(what);
          carried = null;
        }
      }
      if (pouring > 0) pouring -= dt;
      const busy = (what: Prop): boolean => held === what || carried?.what === what || (what === 'jug' && pouring > 0);
      if (!busy('jug')) at.jug.lerp(rig.rest.jug, 1 - Math.exp(-7 * dt));
      for (const what of ['mat', 'brush'] as const) if (!busy(what)) at[what].lerp(rig.rest[what], 1 - Math.exp(-9 * dt));
      tilt += THREE.MathUtils.clamp((pouring > 0.15 ? TIP : 0) - tilt, -dt * 7, dt * 7);
      rig.setJug(at.jug, tilt, tilt > TIP - 0.25 && pouring > 0);
      rig.setMat(model.stage >= 2 ? null : at.mat);
      rig.setBrush(model.stage >= 3 ? null : at.brush);

      if (foldTo !== null) {
        folds += THREE.MathUtils.clamp(foldTo - folds, -dt * 1.6, dt * 1.6);
        if (folds === foldTo) foldTo = null;
      }
      rig.setFolds(folds);
      villi = THREE.MathUtils.clamp(villi + (model.stage >= 2 ? dt * 2 : 0), 0, 1);
      rig.setVilli(villi);
      fuzz = THREE.MathUtils.clamp(fuzz + (model.stage >= 3 ? dt * 2 : 0), 0, 1);
      rig.setMicrovilli(fuzz);

      flow(model.passing);
      for (let i = 0; i < 4; i++) rig.setTube(i, i === model.stage ? model.absorbed : (model.results[i] ?? 0));
      showTokens(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (nudge) return nudge;
      return model.allPoured ? 'Drag each particle through the epithelium and let go of it in the vessel where it belongs.' : 'Drag the jug down over the wall to pour. Drag the red ring, the villi and the microvilli to build the wall up.';
    },
    readout() {
      return [
        { label: 'Surface of this wall', value: model.stage === 0 ? '1 (the flat wall)' : `${times(surfaceOf(model.stage))} times the flat wall` },
        { label: 'Absorbed from this meal', value: model.canPour ? 'not poured yet' : `${Math.round(model.absorbed)}%` },
        { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls(): SimControl[] {
      const asks = model.allPoured && FOODS.some(sorting);
      const next = ['Pull up folds', 'Set the villi', 'Fit microvilli', 'Wall finished'][model.stage];
      return [
        { id: 'pour', label: 'Pour the meal', disabled: !model.canPour || !!carried, run: () => send('jug') },
        { id: 'build', label: next, disabled: !model.canBuild || !!carried, run: () => (model.stage === 0 ? fit('folds') : send(model.stage === 1 ? 'mat' : 'brush')) },
        { id: 'capillary', label: 'Into the capillary', disabled: !asks, run: () => sendToken('capillary') },
        { id: 'lacteal', label: 'Into the lacteal', disabled: !asks, run: () => sendToken('lacteal') },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      for (let i = 0; i < 4; i++) {
        const v = i === model.stage && model.passing !== null ? Math.round(model.absorbed) : model.results[i];
        if (v !== null) out.push({ id: `tube-${i}`, position: rig.tubeEnd(i, new THREE.Vector3()), text: `${v}%` });
      }
      if (model.allPoured) {
        for (const food of FOODS) if (sorting(food)) out.push({ id: food, position: rig.toWorld(token[food].at.clone().add(q.set(0, 0.06, 0))), text: food === 'fat' && where(token.fat.at) !== 'lumen' ? 'Fat' : NAMES[food] });
        out.push({ id: 'lacteal', position: rig.toWorld(new THREE.Vector3(middle, 1.12, FACE)), text: 'Lacteal' });
        out.push({ id: 'capillaries', position: rig.toWorld(new THREE.Vector3(middle, VILLUS.tip + 0.02, FACE)), text: 'Capillaries', sub: 'on both sides of the lacteal' });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.effects(false);
      rig.setLive(false);
      // a finished wall stays as it is while the student reads on; the next start begins with the flat one again
      if (!model.solved) reset();
    },
  };
}
