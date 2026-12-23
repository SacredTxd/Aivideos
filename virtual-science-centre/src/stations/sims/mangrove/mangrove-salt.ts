// Living in salt water: the student presses seawater through a cut piece of root and reads how much salt comes
// through, puts two leaves under a lens to see where the salt and the water go, and drops seedlings at low and at
// high tide. The model (mangrove-salt.model.ts) holds the pump, the readings and the landings; this file reads the
// hands. The roots, the lever, the leaves, the gate and the seedlings are all handled, so there is no slider.
import * as THREE from 'three';
import { clamp, damp } from '../../../core/math';
import { BRINE, DARTS, IDLE_SALT, leafHome, rootHome, type SaltRig } from '../../../world/exhibits/mangrove/mangrove-salt';
import { LocalRay, unhint } from '../../../world/mangrove/benchwork';
import { fittedShot } from '../../arrows';
import { Hands, type Handle } from '../../hands';
import type { SimContext, StationSim } from '../types';
import { LANDING_WORD, PUMP, SaltModel, TREE_NAME, TREES, type Landing, type Tree } from './mangrove-salt.model';

/** A seedling on its way down or lying where it came to rest. */
interface Dart {
  x: number;
  y: number;
  v: number;
  turn: number;
  z: number;
  /** a small sway to one side as it falls, so they do not all land on one spot */
  land: number;
  /** what it does when it lands, and once it has */
  way: Landing;
  down: boolean;
  age: number;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as SaltRig;
  const model = new SaltModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.8);
  const local = new LocalRay(rig.root);
  const B = BRINE;

  /* ---- the root pieces and the leaves: in their place, in the hand, or where they are used ---- */
  const roots = TREES.map((t) => ({ t, at: new THREE.Vector3(...rootHome(t)), held: false }));
  const leaves = TREES.map((t) => ({ t, at: new THREE.Vector3(...leafHome(t)), held: false }));
  // the first thing to try at each part of the bench has a ring over it until it has been used
  const rings: Partial<Record<'root' | 'leaf' | 'dart', Handle>> = {};
  const used = (key: keyof typeof rings): void => {
    const h = rings[key];
    if (h) rings[key] = unhint(hands, h);
  };
  const fit = (t: Tree): void => {
    used('root');
    if (model.fit(t)) ctx.sound('click');
  };
  const look = (t: Tree | null): void => {
    used('leaf');
    if (model.look(t)) ctx.sound(t ? 'find' : 'click');
  };
  const grab = new THREE.Vector2();
  for (const r of roots) {
    const h = hands.add({
      object: rig.roots[r.t],
      hint: r.t === 'apiapi',
      enabled: () => model.root !== r.t,
      onGrab(ray) {
        const p = local.onZ(ray, B.carryZ);
        if (p) grab.set(r.at.x - p.x, r.at.y - p.y).multiplyScalar(0.5);
      },
      onDrag(ray) {
        const p = local.onZ(ray, B.carryZ);
        if (!p) return;
        r.held = true;
        r.at.set(p.x + grab.x, Math.max(B.top + 0.05, p.y + grab.y), B.carryZ);
      },
      onRelease() {
        if (!r.held) return;
        r.held = false;
        if (Math.abs(r.at.x - B.pump.x) < 0.17 && r.at.y > B.top + 0.1) fit(r.t);
        else ctx.sound('click');
      },
      onTap: () => fit(r.t),
    });
    rings.root ??= h;
  }
  for (const l of leaves) {
    const h = hands.add({
      object: rig.leaves[l.t],
      hint: l.t === 'apiapi',
      onGrab(ray) {
        const p = local.onZ(ray, B.carryZ);
        if (p) grab.set(l.at.x - p.x, l.at.y - p.y).multiplyScalar(0.5);
      },
      onDrag(ray) {
        const p = local.onZ(ray, B.carryZ);
        if (!p) return;
        l.held = true;
        l.at.set(p.x + grab.x, Math.max(B.top + 0.03, p.y + grab.y), B.carryZ);
      },
      onRelease() {
        if (!l.held) return;
        l.held = false;
        if (Math.abs(l.at.x - B.lens.x) < 0.14) look(l.t);
        else if (model.leaf === l.t) look(null);
        else ctx.sound('click');
      },
      onTap: () => look(model.leaf === l.t ? null : l.t),
    });
    rings.leaf ??= h;
  }

  /* ---- the lever: up fills the pump, and each push down is a stroke ---- */
  const { up, down } = B.lever;
  let angle: number = up;
  let pulling = false;
  let armed = true;
  let auto = 0;
  const press = (): void => {
    if (angle < down + 0.12 && armed) {
      armed = false;
      if (model.pump()) ctx.sound('thud');
      else ctx.sound('click');
    } else if (angle > up - 0.35) armed = true;
  };
  hands.add({
    object: rig.lever,
    onGrab: () => (pulling = true),
    onDrag(ray) {
      const p = local.onZ(ray, B.pump.z + 0.035);
      if (!p) return;
      angle = clamp(Math.atan2(p.y - B.lever.y, Math.max(0.02, B.lever.x - p.x)), down, up);
      press();
    },
    onRelease: () => (pulling = false),
    onTap: () => (auto = 1),
  });

  /* ---- the gate ---- */
  let gate = 0;
  let gateGoal = 0;
  let water = 0;
  let gateGrab = 0;
  hands.add({
    object: rig.gate,
    onGrab(ray) {
      const p = local.onZ(ray, B.tank.z);
      gateGrab = (p ? p.y : 0) - gate * B.gate.travel;
    },
    onDrag(ray) {
      const p = local.onZ(ray, B.tank.z);
      if (p) gate = gateGoal = clamp((p.y - gateGrab) / B.gate.travel, 0, 1);
    },
    onTap: () => (gateGoal = gateGoal > 0.5 ? 0 : 1),
  });

  /* ---- the seedlings ---- */
  const U = B.bough;
  const mud = B.tank.mud;
  const darts: (Dart | null)[] = Array.from({ length: DARTS }, () => null);
  let next = 0;
  /** the ripe one on the bough: how far it is pulled out of its fruit, or 1 while a new one grows */
  let pulled = 0;
  let grown = 1;
  let turnCount = 0;
  const letGo = (): void => {
    if (grown < 1) return;
    const way = model.drop();
    turnCount++;
    // the places are spread out so the fallen ones do not lie through each other
    const z = U.z - 0.06 + 0.045 * ((turnCount % 3) - 1);
    darts[next] = { x: U.x, y: U.y - pulled * 0.04, v: 0, turn: 0, z, land: U.x + 0.055 * (((turnCount * 2) % 5) - 2), way, down: false, age: 0 };
    next = (next + 1) % DARTS;
    grown = 0;
    pulled = 0;
    ctx.sound('pop');
  };
  let pullFrom = 0;
  rings.dart = hands.add({
    object: rig.dart,
    hint: true,
    enabled: () => grown >= 1,
    onGrab(ray) {
      const p = local.onZ(ray, U.z);
      pullFrom = p ? p.y : U.y;
    },
    onDrag(ray) {
      const p = local.onZ(ray, U.z);
      if (!p) return;
      pulled = clamp((pullFrom - p.y) / 0.07, 0, 1);
      if (pulled >= 1) letGo();
    },
    onRelease: () => (pulled = 0),
    onTap: letGo,
  });
  const moveDarts = (dt: number): void => {
    const surface = mud + water * B.high;
    for (const [i, d] of darts.entries()) {
      if (!d) continue;
      d.age += dt;
      const side = i % 2 ? -1 : 1;
      if (!d.down) {
        d.v += 10 * dt;
        d.y -= d.v * dt;
        d.x = d.land + (U.x - d.land) * clamp((d.y - B.dart - mud) / (U.y - B.dart - mud), 0, 1);
        const deep = d.way === 'stands' ? 0.045 : d.way === 'flat' ? 0.012 : -water * B.high * 0.45;
        if (d.y - B.dart <= mud - deep) {
          d.y = mud - deep + B.dart;
          d.x = d.land;
          d.down = true;
          d.age = 0;
          ctx.sound(d.way === 'floats' ? 'splash' : 'thud');
        }
      } else if (d.way === 'flat') {
        // it topples and comes to rest on its side
        const f = Math.min(1, d.age / 0.55);
        d.turn = side * f * f * 1.5;
        d.y = mud + Math.cos(d.turn) * B.dart + 0.012 * f;
        d.x = d.land - Math.sin(d.turn) * B.dart * 0.5 * f;
      } else if (d.way === 'floats') {
        // it bobs up, lies over and drifts off along the tank
        const f = Math.min(1, d.age / 1.1);
        d.turn = side * f * 1.35;
        d.y = surface + Math.sin(d.age * 2.4) * 0.004 + Math.cos(d.turn) * B.dart * 0.5;
        d.x = Math.min(d.land + 0.1 * Math.max(0, d.age - 0.6), B.tank.x + B.tank.half - 0.16) - Math.sin(d.turn) * B.dart * 0.5;
        if (d.age > 5.5) darts[i] = null;
      }
      if (d.way !== 'floats' && d.down && water > 0.2 && model.tide > 0.5 && d.way === 'flat') {
        d.way = 'floats';
        d.age = 0.6;
      }
      const at = darts[i];
      rig.setDart(i, at ? [at.x, at.y, at.z] : null, at ? at.turn : 0);
    }
  };

  /* ---- what is shown ---- */
  const goal = new THREE.Vector3();
  let stamp = '';
  const show = (dt: number): void => {
    const still = ctx.reducedMotion || !dt;
    const k = still ? 1 : damp(12, dt);
    for (const r of roots) {
      if (!r.held) {
        if (model.root === r.t) goal.set(B.pump.x, B.pump.collar, B.pump.z);
        else goal.set(...rootHome(r.t));
        r.at.lerp(goal, k);
      }
      rig.setRoot(r.t, r.at.x, r.at.y, r.at.z);
    }
    for (const l of leaves) {
      if (!l.held) {
        if (model.leaf === l.t) goal.set(B.lens.x, B.leafY, B.lensZ);
        else goal.set(...leafHome(l.t));
        l.at.lerp(goal, k);
      }
      rig.setLeaf(l.t, l.at.x, l.at.y, l.at.z);
    }
    rig.setLever(angle);
    rig.setDial(model.pressure);
    rig.setSap(model.tube);
    gate += (gateGoal - gate) * k;
    water += (gate - water) * (still ? 1 : damp(2.4, dt));
    rig.setGate(gate);
    rig.setWater(water);
    const now = `${model.root}${Math.floor(model.tube * 20)}${model.leaf}${Object.keys(model.sap).length}`;
    if (now !== stamp) {
      stamp = now;
      rig.draw({ sap: model.sap, root: model.root, tube: model.tube, leaf: model.leaf });
    }
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      hands.start();
      show(0);
    },
    update(dt) {
      const before = model.solved;
      if (auto > 0) {
        // a press of the button runs one stroke, down and up again
        auto = Math.max(0, auto - dt / 0.7);
        angle = down + (up - down) * Math.abs(auto * 2 - 1);
        press();
        if (auto === 0) {
          angle = up;
          armed = true;
        }
      } else if (!pulling && angle < up) angle = Math.min(up, angle + dt * 2.4);
      if (!pulling && angle > up - 0.35) armed = true;
      if (model.tick(dt)) ctx.sound('ping');
      model.tide = water;
      if (grown < 1) grown = Math.min(1, grown + dt / 0.9);
      moveDarts(dt);
      show(dt);
      // the ripe seedling on the bough grows back
      const g = grown < 1 ? grown * grown : 1;
      rig.setRipe(g, U.y - pulled * 0.04);
      if (model.solved && !before) ctx.sound('bell');
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'You have found three ways to live in salt water: roots that keep salt out, leaves that push salt out or save water, and seedlings that start to grow on the tree.';
      const r = model.root;
      if (r && model.sap[r] === undefined) {
        if (model.pressure <= PUMP.need) return `Push the lever down again and again. Water starts to come through the root only above ${PUMP.need} times the pressure of the air.`;
        return 'Water is coming through the root. Keep the pressure up until the tube of sap is full.';
      }
      if (model.leaf && !model.leavesDone) return model.leaf === 'apiapi' ? 'White crystals of salt lie on the api-api leaf. The arrows show where it came from. Now look at the bakau leaf.' : 'There is no salt on the bakau leaf. See how it saves water. Now look at the api-api leaf.';
      if (model.last && !model.dropsDone) {
        if (!model.high && model.low >= 2) return `${LANDING_WORD[model.last]}. Now lift the gate, let the tide in and drop another.`;
        if (model.low < 2 && model.high) return 'Let the tide out and drop two seedlings on the bare mud.';
        return `${LANDING_WORD[model.last]}. Drop another one and see if it does the same.`;
      }
      if (!model.rootsDone) return r ? 'Read the salt in the sap on the screen. Now test the other root in the pump.' : 'Drag a piece of root into the pump, or tap it. Then work the lever by hand.';
      if (!model.leavesDone) return 'Drag a leaf under the lens and see what it does with salt and water.';
      return 'Pull the ripe seedling off the bough. Try it at low tide and again at high tide.';
    },
    readout() {
      const r = model.root;
      return [
        { label: 'Pump', value: r ? `${TREE_NAME[r]} root, ${Math.round(model.pressure)} × air pressure` : 'No root in the pump' },
        { label: 'Salt in the sap', value: TREES.map((t) => `${TREE_NAME[t]} ${model.sap[t] === undefined ? '?' : `${model.sap[t]} g/dm³`}`).join(', '), tone: model.rootsDone ? 'ok' : 'plain' },
        { label: 'Seedling', value: model.last ? LANDING_WORD[model.last] : 'On the bough', tone: model.dropsDone ? 'ok' : 'plain' },
      ];
    },
    controls() {
      return [
        ...TREES.map((t) => ({ id: `root-${t}`, label: `${TREE_NAME[t]} root`, disabled: model.root === t, run: () => fit(t) })),
        { id: 'pump', label: 'Push the lever', disabled: !model.root || auto > 0, run: () => void (auto = 1) },
        ...TREES.map((t) => ({ id: `leaf-${t}`, label: `${TREE_NAME[t]} leaf`, disabled: model.leaf === t, run: () => look(t) })),
        { id: 'drop', label: 'Drop a seedling', disabled: grown < 1, run: () => (used('dart'), letGo()) },
        { id: 'tide', label: gateGoal > 0.5 ? 'Let the tide out' : 'Let the tide in', run: () => void (gateGoal = gateGoal > 0.5 ? 0 : 1) },
      ];
    },
    labels: () => [],
    stop() {
      hands.dispose();
      for (const t of TREES) {
        rig.setRoot(t, ...rootHome(t));
        rig.setLeaf(t, ...leafHome(t));
      }
      rig.setLever(up);
      rig.setDial(0);
      rig.setSap(0);
      rig.setGate(0);
      rig.setWater(0);
      for (let i = 0; i < DARTS; i++) rig.setDart(i, null);
      rig.setRipe(1, U.y);
      rig.draw(IDLE_SALT);
    },
  };
}
