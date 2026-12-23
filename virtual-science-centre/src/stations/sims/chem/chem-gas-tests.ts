// Tests for gases station: the student makes each gas by hand (drags the dish of zinc granules, of marble
// chips or of manganese(IV) oxide to its tube and lets go, or moves the beaker of hot water to the ammonia
// tube), then carries a test to the mouth of the tube (drags a lighted splint, a glowing splint, the tube of
// limewater or the damp red litmus paper there and lets go). For a jar of mystery gas they lift the stopper
// (touch it) before the test, and when the tests have told them what it is they drag a name card onto the jar.
// Touching a tube or jar picks it; touching a dish, a test or a card uses it on the picked one. The model
// (chem-gas-tests.model.ts) holds the table of results and the rules; this file reads the hands, moves the
// exhibit and reports. Every hand action has a button that does the same.
//
// There is no slider and no panel-only control: everything is handled on the bench.
import * as THREE from 'three';
import type { GasRig } from '../../../world/exhibits/chem/chem-gas-tests';
import { fittedShot } from '../../arrows';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { GAS_ORDER, GASES, GasBench, JARS, type Result, TOOL_ORDER, TOOLS, TUBES } from './chem-gas-tests.model';

/** seconds: a dish to its tube, its contents falling in, and the dish going back */
const CARRY = 0.25;
const FALL = 0.3;
/** seconds: a test to the mouth of a tube, what it shows there, and the test going back */
const REACH = 0.25;
const SHOW = 1.1;
const LIMEWATER = 2;
const ease = (t: number): number => t * t * (3 - 2 * t);
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as GasRig;
  const model = new GasBench();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.6);
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const local = new THREE.Vector3();
  const goal = new THREE.Vector3();
  const cardAt = new THREE.Vector3();
  const tagAt = JARS.map(() => new THREE.Vector3());
  /** where each dish (or the beaker) and each test is, and where it rests, in the bench's own space */
  const dishHome = GAS_ORDER.map((_, g) => rig.starterHome(g, new THREE.Vector3()));
  const dish = dishHome.map((h) => h.clone());
  const toolHome = TOOL_ORDER.map((_, t) => rig.toolHome(t, new THREE.Vector3()));
  const tool = toolHome.map((h) => h.clone());
  const line = toolHome[0].z;
  let running = false;
  let time = 0;
  /** what is in the hand: a dish, a test or a name card, and whether it has been moved */
  let held: { kind: 'dish' | 'tool' | 'card'; i: number; moved: boolean } | null = null;
  /** a dish on its way to its tube, tipping in, and going back */
  let pour: { g: number; t: number; from: THREE.Vector3; done: boolean } | null = null;
  /** how far each dish's contents have fallen into the tube (0 in the dish, 1 gone) */
  const fall = [0, 0, 0, 0];
  /** a test on its way to a source, showing its result, and going back */
  let trial: { tool: number; source: number; t: number; from: THREE.Vector3; result: Result | null; begun: boolean } | null = null;
  /** each test's state: the lighted splint's flame, the glowing splint's glow and its flame, the limewater's milkiness, the litmus paper's blueness */
  const a = [1, 1, 0, 0];
  let relit = 0;
  const lift = [0, 0];
  let shown = '';
  let identified = 0;
  let wasSolved = false;

  const benchPoint = (ray: THREE.Ray): boolean => {
    rig.plane(point, normal);
    if (!onPlane(ray, point, normal, hit)) return false;
    rig.toBench(hit, local);
    return true;
  };
  const redraw = () => {
    const key = `${running ? model.picked : -1}|${model.made.join()}|${model.tests.map((t) => t.map(Number).join('')).join('')}|${model.named.join()}`;
    if (key === shown) return;
    shown = key;
    rig.draw({ picked: running ? model.picked : -1, made: model.made, tests: model.tests, named: model.named.map((n) => (n ? GASES[n].name : null)) });
  };
  const busy = () => pour !== null || trial !== null || held !== null;
  const startPour = (g: number) => {
    if (pour || trial || model.made[g]) return;
    model.pick(g);
    pour = { g, t: 0, from: dish[g].clone(), done: false };
  };
  const startTrial = (t: number, source: number) => {
    if (pour || trial) return;
    model.pick(source);
    if (!model.ready(source)) {
      // the model says what is missing
      model.test(source, TOOL_ORDER[t]);
      ctx.sound('thud');
      return;
    }
    trial = { tool: t, source, t: 0, from: tool[t].clone(), result: null, begun: false };
  };
  const liftStopper = (jar: number) => {
    model.pick(TUBES + jar);
    if (model.lift(jar)) ctx.sound('open');
  };
  const name = (jar: number, k: number) => {
    ctx.sound(model.name(jar, GAS_ORDER[k]) ? 'right' : 'wrong');
  };

  rig.sources.forEach((object, s) =>
    hands.add({
      object,
      enabled: () => !busy(),
      onTap() {
        model.pick(s);
        ctx.sound('click');
      },
    }),
  );
  rig.starters.forEach((object, g) =>
    hands.add({
      object,
      hint: true,
      enabled: () => !pour && !trial && !model.made[g] && (held === null || (held.kind === 'dish' && held.i === g)),
      onGrab() {
        held = { kind: 'dish', i: g, moved: false };
      },
      onDrag(ray) {
        if (!held || held.kind !== 'dish' || held.i !== g || !benchPoint(ray)) return;
        held.moved = true;
        dish[g].set(clamp(local.x, -1.42, 1.42), clamp(local.y - 0.03, dishHome[g].y, 2.1), line);
      },
      onRelease() {
        if (!held || held.kind !== 'dish' || held.i !== g) return;
        const was = held;
        held = null;
        if (!was.moved) return;
        const over = rig.sourceUnder(dish[g]);
        if (over === g) startPour(g);
        else if (over >= 0) {
          model.message = `That is not its tube: use the ${GASES[GAS_ORDER[g]].start} at the ${GASES[GAS_ORDER[g]].name.toLowerCase()} tube.`.replace('a spatula of ', '').replace('a beaker of ', '');
          model.notice = true;
        }
      },
      onTap() {
        held = null;
        startPour(g);
      },
    }),
  );
  rig.tools.forEach((object, t) =>
    hands.add({
      object,
      hint: true,
      enabled: () => !pour && !trial && (held === null || (held.kind === 'tool' && held.i === t)),
      onGrab() {
        held = { kind: 'tool', i: t, moved: false };
      },
      onDrag(ray) {
        if (!held || held.kind !== 'tool' || held.i !== t || !benchPoint(ray)) return;
        held.moved = true;
        tool[t].set(clamp(local.x, -1.42, 1.42), clamp(local.y, toolHome[2].y + 0.1, 2.1), line);
      },
      onRelease() {
        if (!held || held.kind !== 'tool' || held.i !== t) return;
        const was = held;
        held = null;
        if (!was.moved) return;
        // at the mouth of a tube or a jar: the test is done there. Anywhere else it goes back to the block.
        const over = rig.sourceUnder(tool[t]);
        if (over >= 0) startTrial(t, over);
      },
      onTap() {
        held = null;
        startTrial(t, model.picked);
      },
    }),
  );
  rig.stoppers.forEach((object, j) =>
    hands.add({
      object,
      hint: true,
      enabled: () => !busy() && !model.open[j],
      onTap: () => liftStopper(j),
      onRelease() {
        // pulling the stopper up lifts it too
        if (!model.open[j] && !pour && !trial) liftStopper(j);
      },
    }),
  );
  rig.cards.forEach((object, k) =>
    hands.add({
      object,
      enabled: () => !pour && !trial && (held === null || (held.kind === 'card' && held.i === k)),
      onGrab() {
        held = { kind: 'card', i: k, moved: false };
      },
      onDrag(ray) {
        if (!held || held.kind !== 'card' || !benchPoint(ray)) return;
        held.moved = true;
        cardAt.copy(local);
      },
      onRelease() {
        if (!held || held.kind !== 'card') return;
        const was = held;
        held = null;
        if (!was.moved) return;
        const over = rig.sourceUnder(cardAt);
        if (over >= TUBES) name(over - TUBES, was.i);
        else {
          model.message = 'Drop the name card on jar P or jar Q.';
          model.notice = true;
        }
      },
      onTap() {
        held = null;
        model.card = k;
        if (model.picked >= TUBES) name(model.picked - TUBES, k);
        else {
          model.message = 'Drag the card onto the jar it names, or pick jar P or Q first and then touch the card.';
          model.notice = true;
        }
      },
    }),
  );

  // The panel keeps the buttons it is given at the start, so the set never changes: only labels and what is
  // switched off. The labels are kept short, so that the buttons stay in two rows.
  const controls = (): SimControl[] => {
    const jar = model.picked >= TUBES ? model.picked - TUBES : -1;
    const cardName = GASES[GAS_ORDER[model.card]].name;
    const moving = pour !== null || trial !== null;
    return [
      {
        id: 'next',
        label: 'Next tube',
        disabled: moving,
        run: () => {
          model.next();
          ctx.sound('click');
        },
      },
      {
        id: 'make',
        label: jar >= 0 ? 'Lift stopper' : 'Make the gas',
        disabled: moving || (jar >= 0 ? model.open[jar] : model.made[model.picked]),
        run: () => (jar >= 0 ? liftStopper(jar) : startPour(model.picked)),
      },
      ...TOOL_ORDER.map((id, t) => ({ id, label: TOOLS[id].short, disabled: moving, run: () => startTrial(t, model.picked) })),
      {
        id: 'card',
        label: 'Next card',
        run: () => {
          model.nextCard();
          ctx.sound('click');
        },
      },
      {
        id: 'name',
        label: jar >= 0 ? `${JARS[jar]} is ${cardName}` : `Card: ${cardName}`,
        disabled: moving || jar < 0 || model.named[jar] !== null,
        run: () => name(jar, model.card),
      },
    ];
  };

  /** Put every moving part where the model and the animations say. */
  const show = (dt: number) => {
    for (let g = 0; g < TUBES; g++) {
      rig.setTube(g, model.made[g] && fall[g] >= 1);
      rig.setStarter(g, dish[g], GAS_ORDER[g] === 'ammonia' ? 0 : fall[g]);
    }
    for (let j = 0; j < JARS.length; j++) {
      // the stopper stays off while a test is at the jar's mouth, then goes back on
      const up = model.open[j] || trial?.source === TUBES + j;
      lift[j] += ((up ? 1 : 0) - lift[j]) * Math.min(1, dt * 9);
      rig.setStopper(j, lift[j]);
    }
    TOOL_ORDER.forEach((_, t) => {
      const inHand = (held?.kind === 'tool' && held.i === t && held.moved) || trial?.tool === t;
      rig.setTool(t, tool[t], inHand, a[t], t === 1 ? relit : 0);
    });
    rig.setPicked(running ? model.picked : -1);
    rig.setBubbles(
      time,
      model.made.map((m, g) => m && fall[g] >= 1),
      trial?.tool === LIMEWATER && trial.begun && trial.result ? tool[LIMEWATER] : null,
    );
    rig.setCard(held?.kind === 'card' ? held.i : 0, held?.kind === 'card' && held.moved ? cardAt : null);
  };

  /** What a test shows at the mouth of the tube, `u` of the way through (0 to 1). */
  const effect = (t: number, r: Result, u: number) => {
    if (t === 0) a[0] = r.effect === 'pop' ? (u < 0.14 ? 3.2 : 0) : r.effect === 'out' ? Math.max(0, 1 - u * 4) : 1.9 + 0.15 * Math.sin(time * 30);
    else if (t === 1) relit = r.effect === 'relight' ? Math.min(1.3, u * 5) : 0;
    else a[t] = r.positive ? Math.min(1, u * 1.8) : 0;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.effects(true);
      hands.start();
      show(1);
      redraw();
    },
    update(dt) {
      time += dt;
      if (pour) {
        pour.t += dt;
        const g = pour.g;
        const beaker = GAS_ORDER[g] === 'ammonia';
        rig.starterAt(g, goal);
        if (pour.t < CARRY) dish[g].lerpVectors(pour.from, goal, ease(pour.t / CARRY));
        else if (beaker || pour.t < CARRY + FALL) {
          dish[g].copy(goal);
          if (!pour.done) {
            pour.done = true;
            model.make(g);
            ctx.sound(beaker ? 'hiss' : 'splash');
          }
          // the beaker stays round the tube; a dish's contents fall in
          if (beaker) {
            fall[g] = 1;
            pour = null;
          } else fall[g] = Math.min(0.999, (pour.t - CARRY) / FALL);
        } else if (pour.t < CARRY + FALL + CARRY) {
          if (fall[g] < 1) ctx.sound('hiss');
          fall[g] = 1;
          dish[g].lerpVectors(goal, dishHome[g], ease((pour.t - CARRY - FALL) / CARRY));
        } else {
          fall[g] = 1;
          dish[g].copy(dishHome[g]);
          pour = null;
        }
      }
      if (trial) {
        trial.t += dt;
        const t = trial.tool;
        rig.mouth(trial.source, goal);
        // the limewater is held beside the mouth; the others at it
        if (t === LIMEWATER) goal.x += 0.09;
        if (trial.t < REACH) tool[t].lerpVectors(trial.from, goal, ease(trial.t / REACH));
        else if (trial.t < REACH + SHOW) {
          tool[t].copy(goal);
          if (!trial.begun) {
            trial.begun = true;
            trial.result = model.test(trial.source, TOOL_ORDER[t]);
            const e = trial.result?.effect;
            ctx.sound(e === 'pop' ? 'pop' : e === 'relight' || e === 'brighter' ? 'whoosh' : e === 'out' ? 'hiss' : e === 'milky' || e === 'blue' ? 'find' : 'tick');
          }
          if (trial.result) effect(t, trial.result, (trial.t - REACH) / SHOW);
        } else if (trial.t < REACH + SHOW + REACH) tool[t].lerpVectors(goal, toolHome[t], ease((trial.t - REACH - SHOW) / REACH));
        else {
          // a fresh splint, fresh limewater and fresh litmus paper for the next test
          tool[t].copy(toolHome[t]);
          a[0] = 1;
          a[1] = 1;
          a[2] = 0;
          a[3] = 0;
          relit = 0;
          trial = null;
        }
      }
      // whatever is let go of goes back to its place
      GAS_ORDER.forEach((_, g) => {
        if (pour?.g !== g && !(held?.kind === 'dish' && held.i === g) && !(model.made[g] && GAS_ORDER[g] === 'ammonia')) dish[g].lerp(dishHome[g], Math.min(1, dt * 9));
      });
      TOOL_ORDER.forEach((_, t) => {
        if (trial?.tool !== t && !(held?.kind === 'tool' && held.i === t)) tool[t].lerp(toolHome[t], Math.min(1, dt * 9));
      });
      show(dt);
      if (model.identifiedCount !== identified) {
        identified = model.identifiedCount;
        ctx.sound('right');
      }
      if (model.solved && !wasSolved) {
        wasSolved = true;
        ctx.sound('bell');
      }
      redraw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'You made four gases, found the test for each, and named jars P and Q from your own tests.';
      // what the bench last said, when it is something to act on
      if (model.notice && model.message) return model.message;
      if (model.identifiedCount < TUBES)
        return "Make a gas: drag the dish beside a tube to its mouth (for ammonia, the beaker of hot water). Then drag a test to the tube's mouth and find the one that identifies each gas.";
      return 'Now the jars: touch a stopper to lift it, bring a test to the mouth of the jar, and choose tests until only one gas fits. Then drag a name card onto the jar.';
    },
    readout() {
      const s = model.picked;
      return [
        { label: 'Picked', value: model.describe(s) },
        { label: 'What you see', value: model.observation(s) },
        { label: 'Your task', value: model.task, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls,
    labels(): SimLabel[] {
      if (!running) return [];
      // a tag on each jar once it has its name
      const tags: SimLabel[] = [];
      JARS.forEach((letter, j) => {
        const given = model.named[j];
        // the formula keeps the two tags from running into each other; the chart gives the name in full
        if (given) tags.push({ id: `jar-${letter}`, position: rig.jarFront(j, tagAt[j]), text: letter, sub: GASES[given].formula });
      });
      return tags;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.effects(false);
      // set the bench back for the next visitor: nothing added, stoppers on, splints unlit, an empty chart
      for (let g = 0; g < TUBES; g++) {
        rig.setTube(g, false);
        rig.setStarter(g, dishHome[g], 0);
      }
      for (let j = 0; j < JARS.length; j++) rig.setStopper(j, 0);
      TOOL_ORDER.forEach((_, t) => rig.setTool(t, toolHome[t], false, 0, 0));
      rig.setPicked(-1);
      const fresh = new GasBench();
      rig.draw({ picked: -1, made: fresh.made, tests: fresh.tests, named: [null, null] });
    },
  };
}
