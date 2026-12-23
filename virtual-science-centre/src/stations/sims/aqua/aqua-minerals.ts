// The mineral bench: the student pours sea salt from a scoop onto the dish of a balance, tips it into the measuring
// cylinder, stirs with the rod and floats the hydrometer; takes droppers of reagent from the shelf to four samples of
// the top-up solution; and pushes the handle of the dosing cylinder. The numbers and the tests are in the model
// (aqua-minerals.model.ts); this file reads the hands and moves the exhibit. Everything is handled directly, so there is
// no slider. Each hand action also has a button.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from '../../../core/math';
import { DROPPER_Y, IDLE_SCREEN, RIG, WATER, bottleX, type AquaMineralsRig } from '../../../world/exhibits/aqua/aqua-minerals';
import { AQUA_MINERALS } from '../../data/aqua/aqua-minerals';
import { Hands } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { AquaMineralsModel, REAGENTS, TESTS, massToAdd, rise, saltFor, type Reagent } from './aqua-minerals.model';
import { LocalRay, benchShot, hop, mover, send, small } from './carry';

const SEA = 0xc4e6f2;
const SOLUTION = 0xd9edf4;
const WHITE = 0xf8f9f7;
const M = AQUA_MINERALS;
/** grams a second that run off the scoop: at the near edge of the dish, and well over it */
const POUR = [3, 22] as const;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as AquaMineralsRig;
  const model = new AquaMineralsModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = benchShot(ctx, 2.3);
  const R = RIG;
  const T = R.top;
  const { tub: U, balance: B, jug: J, dose: D } = R;
  const ray3 = new LocalRay(rig.root);
  const still = ctx.reducedMotion;
  let running = false;
  let clock = 0;

  const scoop = mover(U.x + 0.02, T + U.h + 0.045, U.z);
  let load: number = M.scoop;
  let pouring = 0;
  const dish = mover(B.x, B.y, B.z);
  /** the dish on its way to the cylinder, and what lies on it meanwhile */
  let tipping: { t: number; grams: number } | null = null;
  const jug = mover(J.x, T, J.z);
  let emptying: { t: number } | null = null;
  let stirFor = 0;
  let rodX = -0.045;
  let rodZ = 0;
  let rodHeld = false;
  const float = mover(R.float.x, R.float.y, R.float.z);
  let floating = false;
  let floatedAt = 0;
  const droppers = REAGENTS.map((_, i) => mover(bottleX(i), DROPPER_Y, R.shelf.z));
  let testing: { r: Reagent; i: number; t: number } | null = null;
  /** how far each tube has turned cloudy */
  const cloud = [0, 0, 0, 0];
  let doseTo: number | null = null;
  /** the reagent that was used last */
  let lastTest: Reagent | null = null;
  /** what the student is busy with, so that the hint is about it */
  let focus: 'salt' | 'test' | 'dose' = 'salt';
  let message = '';
  let toldSalt = false;
  let toldDone = false;

  /* ---------- the steps ---------- */
  const add = (grams: number): void => {
    if (tipping) return;
    focus = 'salt';
    model.addSalt(grams);
    message = '';
    ctx.sound('tick');
  };
  const tip = (): boolean => {
    if (tipping || emptying || model.dish < 0.05) return false;
    focus = 'salt';
    tipping = { t: 0, grams: model.dish };
    send(dish);
    lift();
    message = '';
    return true;
  };
  const empty = (): void => {
    if (emptying || tipping) return;
    emptying = { t: 0 };
    lift();
    message = '';
    ctx.sound('whoosh');
  };
  /** take the hydrometer out of the cylinder */
  const lift = (): void => {
    if (!floating) return;
    floating = false;
    send(float);
  };
  const stir = (): void => {
    lift();
    stirFor = 3;
    message = '';
    ctx.sound('whoosh');
  };
  const putFloat = (on: boolean): void => {
    if (on === floating || tipping || emptying) return;
    if (on) {
      floating = true;
      stirFor = 0;
      send(float);
      ctx.sound('splash');
    } else lift();
  };
  const test = (r: Reagent, i: number): boolean => {
    if (testing) return false;
    focus = 'test';
    const e = model.test(r, i);
    if (e !== true) {
      message =
        e === 'used' ? 'This tube already has a reagent in it. Use a fresh sample.'
        : e === 'done' ? `You have already tested with ${TESTS[r].name}.`
        : e === 'acid' ? `The test with ${TESTS[r].name} needs dilute nitric acid in the sample, so that carbonate ions cannot give a precipitate too. Use a tube marked HNO₃.`
        : `This tube contains acid, which would react with ${TESTS[r].name}. Use a tube without acid.`;
      if (e !== 'done') ctx.sound('wrong');
      return false;
    }
    testing = { r, i, t: 0 };
    lastTest = r;
    send(droppers[REAGENTS.indexOf(r)]);
    message = '';
    return true;
  };
  const push = (volume: number): void => {
    focus = 'dose';
    message = '';
    model.dose(volume);
  };
  const refill = (): void => {
    focus = 'dose';
    model.undo();
    doseTo = null;
    message = 'Part of the tank water has been changed and the cylinder is full again.';
    ctx.sound('splash');
  };

  /* ---------- the hands ---------- */
  const at = (ray: THREE.Ray): THREE.Vector3 | null => ray3.at(ray, R.carryZ);
  hands.add({
    object: rig.grips.scoop,
    hint: true,
    enabled: () => !tipping,
    onDrag(ray) {
      const p = at(ray);
      if (!p) return;
      scoop.held = true;
      scoop.at.set(p.x - 0.05, Math.max(T + 0.18, p.y), R.balance.z + 0.02);
    },
    onRelease() {
      scoop.held = false;
      send(scoop);
    },
    onTap: () => add(M.steps[0]),
  });
  hands.add({
    object: rig.grips.dish,
    enabled: () => model.dish > 0.05 && !tipping && !scoop.held,
    onDrag(ray) {
      const p = at(ray);
      if (!p) return;
      dish.held = true;
      dish.at.set(p.x, Math.max(B.y, p.y - 0.03), R.carryZ);
    },
    onRelease() {
      if (!dish.held) return;
      dish.held = false;
      send(dish);
      if (Math.abs(dish.at.x - J.x) < 0.22) tip();
      else if (Math.abs(dish.at.x - U.x) < 0.25) {
        model.emptyDish();
        ctx.sound('whoosh');
      }
    },
  });
  hands.add({
    object: rig.grips.jug,
    enabled: () => !tipping && !emptying && model.solid + model.dissolved > 0,
    onDrag(ray) {
      const p = at(ray);
      if (!p) return;
      lift();
      jug.held = true;
      jug.at.set(p.x, Math.max(T, p.y - 0.1), J.z);
    },
    onRelease() {
      if (!jug.held) return;
      jug.held = false;
      send(jug);
      if (Math.abs(jug.at.x - J.x) > 0.2 || jug.at.y > T + 0.25) empty();
    },
  });
  let last: THREE.Vector3 | null = null;
  let speed = 0;
  hands.add({
    object: rig.grips.rod,
    enabled: () => !tipping && !emptying,
    onGrab(ray) {
      const p = at(ray);
      last = p ? p.clone() : null;
      rodHeld = true;
      stirFor = 0;
      lift();
    },
    onDrag(ray) {
      const p = at(ray);
      if (!p || !last) return;
      const way = Math.hypot(p.x - last.x, p.y - last.y);
      speed = Math.min(0.4, speed + way);
      last.copy(p);
      rodX = clamp(p.x - J.x, -0.05, 0.05);
      rodZ = clamp((T + J.h + 0.14 - p.y) * 0.8, -0.045, 0.045);
    },
    onRelease() {
      rodHeld = false;
      last = null;
    },
    onTap() {
      rodHeld = false;
      stir();
    },
  });
  hands.add({
    object: rig.grips.float,
    enabled: () => !tipping && !emptying,
    onDrag(ray) {
      const p = at(ray);
      if (!p) return;
      float.held = true;
      floating = false;
      float.at.set(p.x, Math.max(T + 0.03, p.y - 0.15), J.z);
    },
    onRelease() {
      if (!float.held) return;
      float.held = false;
      send(float);
      if (Math.abs(float.at.x - J.x) < 0.14) putFloat(true);
    },
    onTap: () => putFloat(!floating),
  });
  REAGENTS.forEach((r, k) =>
    hands.add({
      object: rig.grips.droppers[k],
      enabled: () => !testing && !model.tubes.includes(r),
      onDrag(ray) {
        const p = at(ray);
        if (!p) return;
        droppers[k].held = true;
        droppers[k].at.set(p.x, Math.max(T + 0.1, p.y - 0.12), R.carryZ);
      },
      onRelease() {
        const m = droppers[k];
        if (!m.held) return;
        m.held = false;
        send(m);
        const i = R.tubes.findIndex((x) => Math.abs(x - m.at.x) < 0.12);
        if (i >= 0 && m.at.y < R.shelf.y + 0.05) test(r, i);
      },
      onTap() {
        const n = model.tubes.findIndex((t, i) => !t && TESTS[r].acid === i >= 2);
        if (n >= 0) test(r, n);
      },
    }),
  );
  let grabY = 0;
  let grabDose = 0;
  hands.add({
    object: rig.grips.plunger,
    enabled: () => model.tested,
    onGrab(ray) {
      const p = ray3.at(ray, D.z);
      grabY = p?.y ?? 0;
      grabDose = model.dosed;
      doseTo = null;
    },
    onDrag(ray) {
      const p = ray3.at(ray, D.z);
      if (!p) return;
      const want = grabDose + ((grabY - p.y) / D.h) * M.cylinder;
      if (want > model.dosed) push(want - model.dosed);
      else if (want < grabDose - 1 && model.dosed > 0) {
        refill();
        grabDose = 0;
        grabY = p.y;
      }
    },
  });

  /* ---------- what is shown ---------- */
  const to = new THREE.Vector3();
  let stamp = '';
  const screen = (): void => {
    const view = {
      balance: `${(tipping && tipping.t > 0.1 ? 0 : model.dish).toFixed(1)} g`,
      hydrometer: model.reading ?? '',
      right: model.salted,
      tubes: model.tubes.map((r, i) => (r && testing?.i === i && testing.t < 0.75 ? null : r)),
      calcium: model.calcium.toFixed(2),
      level: Math.round(model.calcium * 500) / 500,
      added: model.dosed > 0.02 ? `Added: ${model.dosed.toFixed(1)} dm³` : '',
      known: model.tested,
    };
    const key = JSON.stringify(view);
    if (key === stamp) return;
    stamp = key;
    rig.draw(view);
  };

  const draw = (dt: number): void => {
    clock += dt;
    // the scoop: held over the dish it tips, and the salt runs off faster the further it is over it
    const reach = scoop.held ? clamp((scoop.at.x - (B.x - 0.13)) / 0.22, 0, 1) : 0;
    const over = scoop.held && scoop.at.x > B.x - 0.13 && scoop.at.x < B.x + 0.32;
    pouring = 0;
    if (over && load > 0 && model.dish < M.most) {
      pouring = Math.min(load, lerp(POUR[0], POUR[1], reach) * dt);
      load -= pouring;
      focus = 'salt';
      model.addSalt(pouring);
      message = '';
    } else if (!over && scoop.at.x < U.x + 0.25) load = M.scoop;
    to.set(U.x + 0.02, T + U.h + 0.045, U.z);
    hop(scoop, to, dt, still, 0.06, 0.4);
    // its open end points at the dish when it comes from the left
    rig.setScoop(scoop.at.x, scoop.at.y, scoop.at.z, over ? 0.35 + 0.5 * reach : 0, load / M.scoop);
    if (over && load > 0) rig.cloudy.set(WATER.drop, scoop.at.x - 0.075, B.y + 0.02, scoop.at.z, 0.006 + 0.006 * reach, Math.max(0.01, scoop.at.y - B.y - 0.06), WHITE);
    else if (!testing) rig.cloudy.hide(WATER.drop);

    // the dish: to the mouth of the cylinder, tipped, and back
    let lean = 0;
    let grams = model.dish;
    if (tipping) {
      const was = tipping.t;
      tipping.t += dt / 1.5;
      lean = smooth(0.4, 0.55, tipping.t) * (1 - smooth(0.7, 0.8, tipping.t)) * -1.5;
      grams = tipping.grams * (1 - smooth(0.45, 0.68, tipping.t));
      if (was < 0.68 && tipping.t >= 0.68) {
        model.tip();
        ctx.sound('splash');
      }
      if (was < 0.75 && tipping.t >= 0.75) send(dish);
      if (tipping.t >= 1) tipping = null;
    }
    if (tipping && tipping.t < 0.75) to.set(J.x - 0.1, T + J.h + 0.06, J.z);
    else to.set(B.x, B.y, B.z);
    hop(dish, to, dt, still, 0.1, 0.5);
    rig.setDish(dish.at.x, dish.at.y, dish.at.z, lean, tipping && tipping.t >= 0.68 ? 0 : grams);

    // the cylinder: emptied out of sight behind the bench and filled again
    let tilt = 0;
    let level = 1;
    if (emptying) {
      const was = emptying.t;
      emptying.t += dt / 1.6;
      tilt = smooth(0, 0.3, emptying.t) * (1 - smooth(0.55, 0.75, emptying.t)) * 1.7;
      level = emptying.t < 0.55 ? 1 - smooth(0.2, 0.5, emptying.t) : smooth(0.75, 1, emptying.t);
      if (was < 0.5 && emptying.t >= 0.5) {
        model.emptyJug();
        ctx.sound('splash');
      }
      if (emptying.t >= 1) emptying = null;
    }
    to.set(J.x, T + (tilt > 0.02 ? 0.14 : 0), J.z);
    hop(jug, to, dt, still, 0.02, 0.4);
    rig.setJug(jug.at.x, jug.at.y, tilt);
    rig.setHeap(model.solid);
    const flat = tilt < 0.05;
    if (flat) rig.clear.set(WATER.jug, jug.at.x, jug.at.y + 0.012, J.z, J.r - 0.004, level * J.water, SEA);
    else rig.clear.hide(WATER.jug);

    // stirring: by hand, or on its own after the button
    if (stirFor > 0) {
      stirFor -= dt;
      rodX = Math.cos(clock * 9) * 0.045;
      rodZ = Math.sin(clock * 9) * 0.04;
      model.stir(1, dt);
    } else if (rodHeld) {
      const now = Math.min(speed, 1.4 * dt);
      speed -= now;
      model.stir(dt ? clamp(now / dt / 0.45, 0, 1.6) : 0, dt);
    } else {
      speed = 0;
      rodX = lerp(rodX, -0.045, damp(6, dt));
      rodZ = lerp(rodZ, 0, damp(6, dt));
    }
    if (emptying || jug.held || Math.abs(jug.at.x - J.x) > 0.02) rig.setRod(9, 0);
    else rig.setRod(rodX, rodZ);

    // the hydrometer: it bobs, settles and is read
    if (floating) to.set(J.x + 0.015, T + 0.012 + J.water - R.float.length - 0.042 + rise(model.density) + (still ? 0 : 0.012 * Math.sin(clock * 7) * Math.max(0, 1 - Math.max(0, clock - floatedAt) / 1.6)), J.z + 0.02);
    else {
      to.set(R.float.x, R.float.y, R.float.z);
      floatedAt = clock;
    }
    const before = float.t;
    hop(float, to, dt, still, 0.34, 0.7);
    rig.setFloat(float.at.x, float.at.y, float.at.z);
    if (floating && before < 1 && float.t >= 1) {
      model.float();
      if (model.salted && !toldSalt) {
        toldSalt = true;
        ctx.sound('right');
      } else ctx.sound('ping');
    }

    // the tests: three drops, then more
    let fall = -1;
    if (testing) {
      const was = testing.t;
      testing.t += dt / 2.1;
      const k = REAGENTS.indexOf(testing.r);
      for (const mark of [0.4, 0.52, 0.64]) {
        if (was < mark && testing.t >= mark) ctx.sound('pop');
        if (testing.t > mark - 0.09 && testing.t < mark) fall = (testing.t - mark + 0.09) / 0.09;
      }
      if (was < 0.75 && testing.t >= 0.75) {
        send(droppers[k]);
        ctx.sound(model.tested ? 'right' : 'ping');
      }
      if (fall >= 0) rig.cloudy.set(WATER.drop, R.tubes[testing.i], lerp(R.tubeY + 0.27, R.tubeY + 0.16, fall), R.tubeZ, 0.006, 0.013, SOLUTION);
      else rig.cloudy.hide(WATER.drop);
      if (testing.t >= 1) testing = null;
    }
    droppers.forEach((m, k) => {
      if (testing && testing.t < 0.75 && REAGENTS[k] === testing.r) to.set(R.tubes[testing.i], R.tubeY + 0.27, R.tubeZ);
      else to.set(bottleX(k), DROPPER_Y, R.shelf.z);
      hop(m, to, dt, still, 0.14, 0.5);
      rig.setDropper(k, m.at.x, m.at.y, m.at.z);
    });
    R.tubes.forEach((x, i) => {
      const r = model.tubes[i];
      const here = testing?.i === i ? testing.t : 1;
      const full = R.tube.fill + (r ? 0.025 * smooth(0.35, 0.7, here) : 0);
      const [y, w] = [R.tubeY + 0.014, R.tube.r - 0.004];
      if (r && TESTS[r].precipitate && here > 0.4) {
        cloud[i] = Math.min(1, cloud[i] + dt * 1.2);
        // the precipitate forms at the top, where the drops fall in, and spreads down
        const h = full * cloud[i];
        rig.cloudy.set(WATER.tube + i, x, y + full - h, R.tubeZ, w, h, WHITE);
        rig.clear.set(WATER.tube + i, x, y, R.tubeZ, w, full - h, SOLUTION);
      } else {
        rig.cloudy.hide(WATER.tube + i);
        rig.clear.set(WATER.tube + i, x, y, R.tubeZ, w, full, SOLUTION);
      }
    });

    // the dosing cylinder
    if (doseTo !== null) {
      const more = Math.min(doseTo - model.dosed, dt * 1.6);
      push(more);
      if (doseTo - model.dosed < 1e-6) {
        model.dosed = Math.round(model.dosed * 1000) / 1000;
        doseTo = null;
      }
    }
    model.update(dt);
    rig.setPlunger(model.dosed);
    rig.clear.set(WATER.dose, D.x, D.y, D.z, D.r - 0.003, D.h * (1 - model.dosed / M.cylinder), SOLUTION);
    if (model.solved && !toldDone) {
      toldDone = true;
      ctx.sound('bell');
    }
    screen();
  };

  const cap = (t: string): string => t[0].toUpperCase() + t.slice(1);
  const need = saltFor(M.jug);
  const tooSalty = (): boolean => model.reading !== null && Number(model.reading) > M.density && !model.solid;
  const controls = (): SimControl[] => {
    const next = model.nextTest;
    const over = model.calcium > M.wanted + 0.005;
    const heavy = model.dish >= 80;
    return [
      { id: 'ten', label: heavy ? 'Empty the dish' : `Salt + ${M.steps[0]} g`, disabled: !!tipping || model.salted, run: () => (heavy ? model.emptyDish() : add(M.steps[0])) },
      { id: 'one', label: `Salt + ${M.steps[1]} g`, disabled: !!tipping || model.salted, run: () => add(M.steps[1]) },
      { id: 'tip', label: tooSalty() ? 'Empty the cylinder' : 'Tip salt in', disabled: !!tipping || !!emptying || (!tooSalty() && model.dish < 0.05), run: () => (tooSalty() ? empty() : void tip()) },
      { id: 'stir', label: 'Stir', disabled: !model.solid || stirFor > 0 || !!tipping || !!emptying, run: stir },
      { id: 'float', label: floating ? 'Hydrometer out' : 'Hydrometer in', disabled: !!tipping || !!emptying, run: () => putFloat(!floating) },
      { id: 'test', label: next ? `Test: ${TESTS[next.r].formula}` : 'Tests done', disabled: !next || !!testing, run: () => void (next && test(next.r, next.i)) },
      { id: 'dose', label: over ? 'Start the dose again' : `Dose + ${M.dose} dm³`, disabled: !model.tested || !!testing || doseTo !== null || model.dosedRight, run: () => (over ? refill() : (doseTo = Math.min(M.cylinder, model.dosed + M.dose))) },
    ];
  };
  const tag = { salt: new THREE.Vector3(), jug: new THREE.Vector3(), samples: new THREE.Vector3(), dose: new THREE.Vector3(), bottle: new THREE.Vector3(), float: new THREE.Vector3() };

  const saltHint = (): string => {
    if (model.solid > 0) return stirFor > 0 || rodHeld ? 'The salt dissolves.' : 'There is still solid salt at the bottom. Stir until it has all dissolved.';
    if (model.reading === null) {
      if (model.dissolved > 0) return 'All the salt has dissolved. Float the hydrometer in the cylinder to check the density.';
      if (model.dish < 0.05) return 'Pour salt from the scoop onto the dish of the balance. There are 35 g in every kg of sea water, and 1 dm³ has a mass of 1.025 kg. How much do 2.0 dm³ need?';
      return Math.abs(model.dish - need) < 1.3 ? 'Tip the dish into the measuring cylinder.' : `The dish holds ${model.dish.toFixed(1)} g. One dm³ of sea water contains 35.9 g of salts. How much do 2.0 dm³ need? Then tip the dish into the cylinder.`;
    }
    return tooSalty()
      ? `The hydrometer shows ${model.reading}: too much salt. It cannot be taken out again, so empty the cylinder and start with fresh water.`
      : `The hydrometer shows ${model.reading}, and sea water has 1.025. There is not enough salt yet. ${model.dissolved > 0 ? 'Weigh a little more and add it.' : 'Weigh the salt and add it.'}`;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.live(true);
      hands.start();
      draw(0);
    },
    update(dt) {
      draw(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (message) return message;
      if (model.solved) return 'The sea water is right, and the corals have enough calcium ions again.';
      if (testing) return `${cap(TESTS[testing.r].name)}: ${testing.t > 0.6 ? TESTS[testing.r].seen : 'a few drops first, then more'}.`;
      // about the part the student is busy with, or else the first one that is not finished
      const now = focus === 'test' && !model.tested ? 'test' : focus === 'dose' && model.tested && !model.dosedRight ? 'dose' : !model.salted ? 'salt' : !model.tested ? 'test' : 'dose';
      if (now === 'salt') return saltHint();
      if (now === 'test') return lastTest ? `${cap(TESTS[lastTest].seen)}: ${TESTS[lastTest].means}. Test the other samples.` : 'The sea water is right. Now the top-up solution: its label is lost, so test it before it goes into the tank. Take a dropper from the shelf to a sample.';
      if (model.dosed === 0) return 'Calcium ions and chloride ions, no sulfate: it is calcium chloride. Work out how much the tank needs, then push the red handle down.';
      if (!model.settled) return 'The solution mixes with the water of the tank.';
      if (model.calcium > M.wanted) return `${model.calcium.toFixed(2)} g/dm³ is too much: solid calcium carbonate could form on pumps and pipes. Pull the handle up to start again.`;
      return `Each dm³ needs ${(M.wanted - M.now).toFixed(2)} g more than at the start, and there are ${M.tank} dm³. That is ${massToAdd(M.tank, M.now, M.wanted).toFixed(0)} g of calcium ions. How many dm³ of the solution contain that?`;
    },
    readout() {
      const seen = REAGENTS.filter((r) => model.tubes.includes(r) && !(testing?.r === r && testing.t < 0.75));
      const ions = [seen.includes('naoh') && seen.includes('ammonia') ? 'Ca²⁺' : '', seen.includes('silver') ? 'Cl⁻' : '', seen.includes('barium') ? 'no SO₄²⁻' : ''].filter(Boolean);
      return [
        { label: `Sea water: ${M.jug.toFixed(1)} dm³`, value: model.reading ? `${model.reading} kg/dm³` : `${model.dish.toFixed(1)} g on the dish`, tone: model.salted ? ('ok' as const) : ('plain' as const) },
        { label: 'Top-up solution', value: ions.length ? ions.join(', ') : 'not known', tone: model.tested ? ('ok' as const) : ('plain' as const) },
        { label: 'Calcium ions in the tank', value: `${model.calcium.toFixed(2)} g/dm³`, tone: model.dosedRight ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls,
    labels(): SimLabel[] {
      if (!running) return [];
      const f = T + 0.005;
      if (small(ctx))
        return [
          { id: 'aqm-salt', position: ray3.world(tag.salt, U.x, f, -0.36), text: 'Salts' },
          { id: 'aqm-samples', position: ray3.world(tag.samples, 0.07, f, -0.36), text: 'Samples' },
          { id: 'aqm-dose', position: ray3.world(tag.dose, D.x, f, -0.36), text: 'Dose' },
        ];
      return [
        { id: 'aqm-salt', position: ray3.world(tag.salt, U.x, f, -0.36), text: 'Sea salts' },
        { id: 'aqm-jug', position: ray3.world(tag.jug, J.x, f, -0.36), text: '2.0 dm³' },
        { id: 'aqm-float', position: ray3.world(tag.float, R.float.x + 0.02, f, -0.36), text: 'Hydrometer' },
        { id: 'aqm-samples', position: ray3.world(tag.samples, 0.07, f, -0.36), text: 'Samples of the top-up solution' },
        { id: 'aqm-dose', position: ray3.world(tag.dose, D.x, f, -0.36), text: 'Dose (dm³)' },
        { id: 'aqm-bottle', position: ray3.world(tag.bottle, R.bottle.x + 0.05, f, -0.36), text: 'Top-up', sub: model.tested ? 'calcium chloride' : 'label lost' },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      rig.live(false);
      rig.setScoop(U.x + 0.02, T + U.h + 0.045, U.z, 0, 1);
      rig.setDish(B.x, B.y, B.z, 0, 0);
      rig.setJug(J.x, T, 0);
      rig.setHeap(0);
      rig.setRod(-0.045, 0);
      rig.setFloat(R.float.x, R.float.y, R.float.z);
      REAGENTS.forEach((_, i) => rig.setDropper(i, bottleX(i), DROPPER_Y, R.shelf.z));
      rig.setPlunger(0);
      rig.draw(IDLE_SCREEN);
    },
  };
}

