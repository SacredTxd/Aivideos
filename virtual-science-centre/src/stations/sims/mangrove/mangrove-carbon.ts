// Carbon table: the student works a handle for each process to move balls of carbon between the air, the
// trees, the animals and the mud, and follows the gold ball round and back to the air by two different routes.
// Then they turn the year crank to run a model year, turn the red arrow to predict what clearing the forest
// will do to the air's count, lift the tree block off the table and turn the crank again.
// The model (mangrove-carbon.model.ts) holds every ball and every count; this file reads the hands and moves
// the handles, the balls, the crank, the arrow and the tree block. Everything is handled directly, so there is
// no slider. A prediction has nothing on the table to take hold of, so it is made by turning an arrow (the
// hall's own device, as on the food web board). Each hand action also has a button; the two respiration
// bellows share one button, and so do the two death-and-waste handles: the button works the one where the
// gold ball is.
import * as THREE from 'three';
import { clamp, damp, lerpAngle, smooth } from '../../../core/math';
import { RIG, slot, type CarbonRig } from '../../../world/exhibits/mangrove/mangrove-carbon';
import { fittedShot } from '../../arrows';
import { CARBON } from '../../data/mangrove/mangrove-carbon';
import { Hands, Turner, alongLine, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { BALLS, CarbonModel, GUESSES, GUESS_WORD, PROCESSES, SAID, START_PLACES, STORE_NAME, airInOut, signed, storeOf, type Move, type Place, type Process } from './mangrove-carbon.model';

const Zn = new THREE.Vector3(0, 0, 1);
const TURN = Math.PI * 2;
const ROUTES_FIRST = 'First follow the gold ball round and back to the air by two different routes.';
const SOUND: Record<Process, 'pop' | 'click' | 'whoosh' | 'thud' | 'hiss'> = {
  photosynthesis: 'pop',
  feeding: 'click',
  'respire-tree': 'whoosh',
  'respire-animal': 'whoosh',
  'death-tree': 'thud',
  'death-animal': 'thud',
  decompose: 'whoosh',
  bury: 'thud',
  burn: 'hiss',
  'air-animal': 'click',
};

/** a ball on the table: where it is, and the hop it is on (t below 0 while it waits its turn) */
interface Ball {
  at: THREE.Vector3;
  from: THREE.Vector3;
  t: number;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as CarbonRig;
  const model = new CarbonModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.62);
  const R = RIG;
  let running = false;

  /* ---------- the pointer's ray in the table's own space ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const plane = new THREE.Vector3(0, 0, 0.04);
  const toLocal = (ray: THREE.Ray): THREE.Ray => {
    rig.table.updateWorldMatrix(true, false);
    return local.copy(ray).applyMatrix4(inverse.copy(rig.table.matrixWorld).invert());
  };
  const onTable = (ray: THREE.Ray): THREE.Vector3 | null => onPlane(toLocal(ray), plane, Zn, hit);

  /* ---------- what the table says ---------- */
  let note = '';
  const say = (text: string) => {
    note = text;
  };
  const refuse = (why: string): false => {
    if (why) say(why);
    ctx.sound('wrong');
    return false;
  };

  /* ---------- the balls ---------- */
  const balls: Ball[] = START_PLACES.map((p, i) => {
    const [u, v] = slot(p, START_PLACES.slice(0, i).filter((x) => x === p).length);
    return { at: new THREE.Vector3(u, v, R.ball), from: new THREE.Vector3(u, v, R.ball), t: 1 };
  });
  const hop = (move: Move, delay = 0) => {
    const b = balls[move.ball];
    b.from.copy(b.at);
    b.t = -delay;
  };

  /* ---------- the handles ---------- */
  const pushed = Object.fromEntries(PROCESSES.map((p) => [p, 0])) as Record<Process, number>;
  /** seconds into the stroke a tap or a button gives a handle, or -1 */
  const stroke = Object.fromEntries(PROCESSES.map((p) => [p, -1])) as Record<Process, number>;
  let held: Process | null = null;
  let heldOff = 0;
  let fired = false;
  const tail = (): string => {
    if (model.outcome === 'new') return ` Route ${model.routes.length}: ${model.routes[model.routes.length - 1]}.${model.routesDone ? ' Now turn the year crank: one turn is one model year.' : ' Now find a different route back to the air.'}`;
    if (model.outcome === 'repeat') return model.routesDone ? '' : ' You have taken that route already: find a different way back to the air.';
    if (model.outcome === 'buried') return ' It stays there, so the gold mark moves to another ball.';
    return '';
  };
  const work = (p: Process): boolean => {
    const done = model.work(p);
    if (!done.ok) return refuse(done.reason);
    hop(done.move);
    say(`${SAID[p]}${tail()}`);
    ctx.sound(model.outcome === 'new' ? 'right' : SOUND[p]);
    return true;
  };
  /** a tap or a button: the handle makes its stroke by itself */
  const press = (p: Process) => {
    stroke[p] = 0;
    work(p);
  };
  /** the handle a shared button works: the one where the gold ball is, or else one that has something to move */
  const pair = (atTree: Process, atAnimal: Process): Process => {
    const gold = model.marked === null ? null : model.balls[model.marked];
    if (gold === 'animal') return atAnimal;
    if (gold === 'tree') return atTree;
    return model.whyNot(atTree) && !model.whyNot(atAnimal) ? atAnimal : atTree;
  };
  const origin = new THREE.Vector3();
  const along = new THREE.Vector3();
  const reach = (p: Process, ray: THREE.Ray): number => {
    const s = R.handles[p];
    return alongLine(toLocal(ray), origin.set(s.u, s.v, 0.035), along.set(s.du, s.dv, 0));
  };
  for (const p of PROCESSES)
    hands.add({
      object: rig.grips.handles[p],
      hint: p === 'photosynthesis',
      onGrab(ray) {
        heldOff = reach(p, ray) - pushed[p] * R.handles[p].travel;
        fired = false;
      },
      onDrag(ray) {
        held = p;
        pushed[p] = clamp((reach(p, ray) - heldOff) / R.handles[p].travel, 0, 1);
        // worked once it has gone most of its travel; it must come back before it works again
        if (pushed[p] > 0.85 && !fired) {
          fired = true;
          work(p);
        } else if (pushed[p] < 0.3) fired = false;
      },
      onRelease() {
        held = null;
      },
      onTap: () => press(p),
    });

  /* ---------- the year crank ---------- */
  let crankAngle = 0;
  /** how far the crank has gone round since the last year, and how much of a turn a tap or a button still owes */
  let turned = 0;
  let owed = 0;
  let turner: Turner | null = null;
  const year = (): boolean => {
    const before = model.yearMode;
    const done = model.crank();
    if (!done.ok) return refuse(done.reason);
    done.moves.forEach((mv, i) => hop(mv, i * 0.16));
    const last = model.last!;
    const { out, back } = airInOut(last.cleared);
    const start = before ? '' : 'Every ball is back at the start. ';
    if (last.cleared)
      say(
        `${model.matched ? 'As you predicted, the air’s count rises.' : `You predicted that the air’s count ${GUESS_WORD[model.prediction!]}, but it rises.`} Year ${last.year}, forest cleared: no photosynthesis, and ${back} balls went to the air: ${CARBON.cleared.burnt + CARBON.cleared.decayed} from the felled trees (burning and decay) and ${CARBON.cleared.fromMud} from the disturbed mud. The air gained ${last.change.air}.`,
      );
    else
      say(
        `${start}Year ${last.year}, forest standing: ${out} balls left the air by photosynthesis and ${back} came back by respiration and decomposition, so the air lost ${-last.change.air}. ${CARBON.standing.buried} was buried: the mud gained ${last.change.mud}.${model.prediction === null ? ' Now turn the red arrow to predict what the air’s count will do each year if the forest is cleared.' : ' Lift the tree block off to clear the forest.'}`,
      );
    ctx.sound(model.solved ? 'bell' : 'tick');
    return true;
  };
  hands.add({
    object: rig.grips.crank,
    onGrab(ray) {
      turner?.grab(ray);
    },
    onDrag(ray) {
      if (!turner || owed) return;
      const d = turner.drag(ray);
      crankAngle += d;
      turned += d;
      if (Math.abs(turned) >= TURN) {
        turned = 0;
        year();
      }
    },
    onTap() {
      if (!owed) owed = TURN;
    },
  });

  /* ---------- the prediction arrow ---------- */
  let arrowNow: number = R.arrow.unset;
  const whyNoGuess = (): string => (!model.routesDone ? ROUTES_FIRST : model.years.standing < 1 ? 'First turn the year crank to see a year with the forest standing.' : 'The forest has been cleared, so the prediction stands.');
  const guessed = () => {
    say(`You predict that the air’s count ${GUESS_WORD[model.prediction!]} each year once the forest is cleared. Lift the tree block off the table to test it.`);
    ctx.sound('tick');
  };
  hands.add({
    object: rig.grips.arrow,
    onDrag(ray) {
      const p = onTable(ray);
      if (!p || !model.canPredict()) return;
      const a = Math.atan2(p.y - R.arrow.v, p.x - R.arrow.u);
      let best = GUESSES[0];
      for (const g of GUESSES) if (Math.abs(lerpAngle(a, R.arrow.angles[g], 1) - a) < Math.abs(lerpAngle(a, R.arrow.angles[best], 1) - a)) best = g;
      if (model.predict(best)) guessed();
    },
    onTap() {
      if (model.cyclePrediction()) guessed();
      else refuse(whyNoGuess());
    },
  });

  /* ---------- the tree block ---------- */
  const tree = { at: new THREE.Vector3(R.tree.on[0], R.tree.on[1], 0), turn: 0, held: false };
  const home = new THREE.Vector3();
  const treeHome = (): THREE.Vector3 => (model.cleared ? home.set(R.tree.off[0], R.tree.off[1], 0) : home.set(R.tree.on[0], R.tree.on[1], 0));
  const lift = (): boolean => {
    if (!model.toggleForest()) return refuse(model.whyNoLift());
    say(model.cleared ? 'The tree block is off: the forest is cleared. Every ball is back at the start. Turn the year crank.' : 'The trees are back, and every ball is back at the start.');
    ctx.sound('thud');
    return true;
  };
  hands.add({
    object: rig.grips.tree,
    onDrag(ray) {
      const p = onTable(ray);
      if (!p) return;
      tree.held = true;
      tree.at.set(p.x, p.y, 0.1);
    },
    onRelease() {
      if (!tree.held) return;
      tree.held = false;
      // carried well away from where it was, it is lifted off (or put back); otherwise it settles where it was
      if (tree.at.distanceTo(treeHome()) > 0.25) lift();
    },
    onTap: () => void lift(),
  });

  /* ---------- what is shown ---------- */
  const rank: Record<Place, number> = { air: 0, tree: 0, animal: 0, litter: 0, buried: 0 };
  const draw = (dt: number) => {
    const k = ctx.reducedMotion ? 1 : damp(12, dt);

    // the handles: held, on a stroke of their own, or springing back
    for (const p of PROCESSES) {
      if (stroke[p] >= 0) {
        stroke[p] += dt;
        pushed[p] = ctx.reducedMotion ? 0 : Math.sin(Math.PI * clamp(stroke[p] / 0.4, 0, 1));
        if (stroke[p] >= 0.4) stroke[p] = -1;
      } else if (held !== p) pushed[p] += (0 - pushed[p]) * k;
      rig.setHandle(p, pushed[p]);
    }

    // the crank: a tap or a button turns it once round by itself
    if (owed > 0) {
      const d = ctx.reducedMotion ? owed : Math.min(owed, dt * 9);
      crankAngle -= d;
      owed -= d;
      if (owed <= 1e-6) {
        owed = 0;
        year();
      }
    }
    rig.setCrank(crankAngle);

    arrowNow = lerpAngle(arrowNow, model.prediction ? R.arrow.angles[model.prediction] : R.arrow.unset, k);
    rig.setArrow(arrowNow);

    if (!tree.held) {
      tree.at.lerp(treeHome(), k);
      tree.turn += ((model.cleared ? Math.PI / 2 : 0) - tree.turn) * k;
    }
    rig.setTree(tree.at.x, tree.at.y, tree.at.z, tree.held ? 0 : tree.turn);

    // every ball goes to its well: the next free one in the store it is in
    for (const p of Object.keys(rank) as Place[]) rank[p] = 0;
    for (let i = 0; i < BALLS; i++) {
      const b = balls[i];
      const [u, v] = slot(model.balls[i], rank[model.balls[i]]++);
      if (b.t < 0) b.t = Math.min(0, b.t + dt);
      else if (b.t < 1) {
        b.t = ctx.reducedMotion ? 1 : Math.min(1, b.t + dt / 0.65);
        const e = smooth(0, 1, b.t);
        b.at.set(b.from.x + (u - b.from.x) * e, b.from.y + (v - b.from.y) * e, R.ball + Math.sin(Math.PI * e) * 0.1);
      } else {
        b.at.x += (u - b.at.x) * k;
        b.at.y += (v - b.at.y) * k;
        b.at.z = R.ball;
      }
      rig.setBall(i, b.at.x, b.at.y, b.at.z, i === model.marked);
    }
  };

  const counts = (): string => `Air ${model.count('air')} · trees ${model.count('tree')} · animals ${model.count('animal')} · mud ${model.count('mud')}`;
  const yearWords = (): string => {
    const last = model.last;
    if (!last) return model.cleared ? 'Forest cleared: turn the year crank' : 'Turn the year crank';
    const c = last.change;
    return `Forest ${last.cleared ? 'cleared' : 'standing'}, year ${last.year}: air ${signed(c.air)}${c.tree ? `, trees ${signed(c.tree)}` : ''}, mud ${signed(c.mud)}`;
  };
  const at = new THREE.Vector3();

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.table.updateWorldMatrix(true, false);
      const w = rig.table.matrixWorld;
      turner = new Turner(new THREE.Vector3(R.crank.u, R.crank.v, 0.04).applyMatrix4(w), new THREE.Vector3(0, 0, 1).transformDirection(w), new THREE.Vector3(1, 0, 0).transformDirection(w));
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
      if (note) return note;
      return 'The gold ball is carbon in the air, in carbon dioxide. Work the handles to take it round the cycle and back to the air. Which process takes carbon dioxide out of the air?';
    },
    readout() {
      const gold = model.marked === null ? null : storeOf(model.balls[model.marked]);
      return [
        { label: 'Balls of carbon (model)', value: counts(), tone: 'plain' as const },
        model.yearMode
          ? { label: 'Model year', value: yearWords(), tone: model.years.cleared >= 1 ? ('ok' as const) : ('plain' as const) }
          : { label: 'Gold ball', value: `In the ${gold ? STORE_NAME[gold] : 'mud'} · routes found: ${model.routes.length} of ${CARBON.routes}`, tone: model.routesDone ? ('ok' as const) : ('plain' as const) },
        { label: 'Your prediction', value: model.prediction ? `Forest cleared: the air’s count ${GUESS_WORD[model.prediction]}` : model.canPredict() ? 'Turn the red arrow' : 'After a model year', tone: 'plain' as const },
      ];
    },
    controls() {
      const one = (id: string, label: string, p: () => Process) => ({ id, label, run: () => press(p()) });
      return [
        one('photosynthesis', 'Photosynthesis', () => 'photosynthesis'),
        one('feeding', 'Feeding', () => 'feeding'),
        one('respire', 'Respiration', () => pair('respire-tree', 'respire-animal')),
        one('death', 'Death and waste', () => pair('death-tree', 'death-animal')),
        one('decompose', 'Decomposition', () => 'decompose'),
        one('bury', 'Burial', () => 'bury'),
        one('burn', 'Burning', () => 'burn'),
        one('air-animal', 'Air into animal', () => 'air-animal'),
        { id: 'crank', label: 'Turn year crank', disabled: !model.routesDone || owed > 0, run: () => void (owed || (owed = TURN)) },
        { id: 'predict', label: 'Turn the arrow', disabled: !model.canPredict(), run: () => void (model.cyclePrediction() ? guessed() : refuse(whyNoGuess())) },
        { id: 'tree', label: model.cleared ? 'Put trees back' : 'Lift trees off', disabled: !!model.whyNoLift(), run: () => void lift() },
      ];
    },
    labels(): SimLabel[] {
      const last = model.last;
      if (!running || !last) return [];
      rig.table.updateWorldMatrix(true, false);
      const w = rig.table.matrixWorld;
      return [{ id: 'carbon-air', position: at.set(0.62, 0.98, 0.03).applyMatrix4(w), text: `Air ${signed(last.change.air)}`, sub: 'this model year' }];
    },
    stop() {
      running = false;
      hands.dispose();
      for (const p of PROCESSES) rig.setHandle(p, 0);
      rig.setCrank(0);
      rig.setArrow(R.arrow.unset);
      rig.setTree(R.tree.on[0], R.tree.on[1], 0, 0);
      const seen: Partial<Record<Place, number>> = {};
      START_PLACES.forEach((p, i) => {
        const r = seen[p] ?? 0;
        seen[p] = r + 1;
        const [u, v] = slot(p, r);
        rig.setBall(i, u, v, R.ball, i === 0);
      });
    },
  };
}
