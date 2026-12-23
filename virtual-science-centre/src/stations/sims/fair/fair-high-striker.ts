// High striker station. The student takes hold of the mallet's head, raises it and swings it down onto the
// pad: the speed of the head as it lands sets the energy the puck gets. Pucks are changed by picking one off
// the rack, and the prediction is made by picking a card. Buttons do the same.
// The model (fair-high-striker.model.ts) holds the physics; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { GUESSES, type StrikerRig } from '../../../world/exhibits/fair/fair-high-striker';
import { STRIKER } from '../../data/fair/fair-high-striker';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { Views, localView } from '../../../world/fair/views';
import { Mallet, StrikerModel, comparedWithStandard, headEnergy, heightFor, reading, type Guess, type Hit } from './fair-high-striker.model';

const kg = (m: number) => `${m.toFixed(1)} kg`;
const high = (h: number) => `${Number.isInteger(h * 10) ? h.toFixed(1) : h.toFixed(2)} m`;
const WORDS: Record<Guess, string> = { half: 'half as high', same: 'just as high', twice: 'twice as high' };
const FACING = new THREE.Vector3(0, 0, 1);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as StrikerRig;
  const model = new StrikerModel();
  const mallet = new Mallet();
  const hands = new Hands(ctx, ctx.world.dynamic);
  // two views: a close one for swinging the mallet, and the whole tower while the puck is in the air
  const views = new Views<'tower' | 'near'>(ctx.camera, { tower: { shot: ctx.shot, halfWidth: 3.6 }, near: { shot: localView(rig.root, rig.nearView), halfWidth: 3.5 } }, 'near');
  /** seconds the whole tower stays in view after the puck is back */
  let linger = 0;
  const toLocal = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const tagAt = { puck: new THREE.Vector3(), pad: new THREE.Vector3(), reached: new THREE.Vector3(), cards: new THREE.Vector3() };
  let running = false;
  let clock = 0;
  /** a swing by button: the mallet is being raised, and will come down with this energy */
  let raising: number | null = null;
  /** the energy of the blow that a button's swing will land, exactly */
  let exact: number | null = null;
  /** the reading of the last blow, whatever came of it */
  let blow: number | null = null;
  let grabOffset = 0;
  let refused = '';
  let refusedFor = 0;

  const local = (world: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    toLocal.copy(rig.root.matrixWorld).invert();
    return ray.copy(world).applyMatrix4(toLocal);
  };
  /** the pointer's angle about the mallet's pivot, measured like the mallet's own: 0 along the pad, positive upwards */
  const pointerAngle = (world: THREE.Ray): number | null => {
    const p = onPlane(local(world), rig.pivot, FACING, hit);
    return p ? Math.atan2(p.y - rig.pivot.y, rig.pivot.x - p.x) : null;
  };
  const refuse = (why: string) => {
    refused = why;
    refusedFor = 5;
    ctx.sound('wrong');
  };
  const land = (energy: number) => {
    blow = energy;
    const result = model.strike(energy);
    if (result === 'hit') {
      ctx.sound('thud');
      views.look('tower');
    }
    else if (result === 'predict') refuse(`First predict: with the same hit, how high will the ${kg(model.puck)} puck go, compared with the 2.0 kg puck? Pick a card on the board.`);
    else if (result === 'weak') ctx.sound('tick');
  };
  const swing = (energy: number) => {
    if (model.flying || raising !== null) return;
    if (model.mustPredict) return refuse(`First predict how high the ${kg(model.puck)} puck will go: pick a card on the board.`);
    raising = energy;
    if (!model.flying) views.look('near');
  };
  const fit = (mass: number) => {
    if (model.fit(mass)) ctx.sound('click');
  };
  const predict = (guess: Guess) => {
    if (model.predict(guess)) ctx.sound('click');
  };

  hands.add({
    object: rig.grips.mallet,
    hint: true,
    enabled: () => raising === null,
    onGrab(world) {
      if (!model.flying) views.look('near');
      linger = 0;
      const a = pointerAngle(world);
      grabOffset = a === null ? 0 : mallet.angle - a;
      mallet.hold(mallet.angle, clock);
    },
    onDrag(world) {
      const a = pointerAngle(world);
      if (a !== null) mallet.hold(a + grabOffset, clock);
    },
    onRelease() {
      mallet.release();
    },
  });
  rig.grips.pucks.forEach((g, i) => hands.add({ object: g, enabled: () => !model.flying && STRIKER.pucks[i] !== model.puck, onTap: () => fit(STRIKER.pucks[i]), onRelease: () => fit(STRIKER.pucks[i]) }));
  rig.grips.cards.forEach((g, i) => hands.add({ object: g, enabled: () => model.mustPredict, onTap: () => predict(GUESSES[i]) }));

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const digit = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
    if (digit >= 0) swing(STRIKER.swings[digit]);
    else return;
    e.preventDefault();
  };

  const draw = () => {
    rig.setMallet(mallet.angle);
    rig.setPuck(STRIKER.pucks.indexOf(model.puck as 1), model.y);
    const last = model.last;
    const shown = last && last.mass === model.puck ? last : null;
    // where this puck turned back, and where the 2.0 kg puck would have with the same hit
    rig.setMarks(shown ? shown.height : null, shown && shown.mass !== STRIKER.standard ? Math.min(STRIKER.bell, heightFor(shown.energy, STRIKER.standard)) : null);
    const p = model.prediction;
    rig.setCard(p ? GUESSES.indexOf(p.guess) : null);
  };

  const told = (h: Hit) => (h.rang ? `rang the bell at ${high(STRIKER.bell)}` : `rose ${high(h.height)}`);

  return {
    get shot() {
      return views.shot;
    },
    start() {
      running = true;
      rig.busy = true;
      hands.start();
      addEventListener('keydown', onKey);
      draw();
    },
    update(dt) {
      clock += dt;
      refusedFor = Math.max(0, refusedFor - dt);
      if (raising !== null) {
        // a swing by button: up to the top, then down
        const next = mallet.angle + (STRIKER.maxAngle - mallet.angle) * (ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 9));
        mallet.hold(Math.min(STRIKER.maxAngle, next + 0.01), clock);
        if (mallet.angle >= STRIKER.maxAngle - 0.02) {
          mallet.swing(raising);
          exact = raising;
          raising = null;
        }
      }
      const speed = mallet.step(dt);
      if (speed !== null) {
        land(exact ?? reading(headEnergy(speed)));
        exact = null;
      }
      for (const event of model.step(dt)) {
        if (event === 'bell') ctx.sound('bell');
        else if (event === 'back') {
          ctx.sound('tick');
          linger = 2.2;
        }
      }
      if (linger > 0 && !model.flying) {
        linger -= dt;
        if (linger <= 0) views.look('near');
      }
      views.update(dt, ctx.reducedMotion);
      draw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (refusedFor > 0) return refused;
      if (model.solved) return 'For the same energy, the height reached is inversely proportional to the mass: mgh stays the same.';
      if (model.flying) return 'Watch how high the puck climbs before it turns back.';
      if (model.mustPredict) return `The ${kg(model.puck)} puck is on the rail. Before you hit it, predict: with the same hit, will it go half as high, just as high or twice as high as the 2.0 kg puck? Pick a card.`;
      if (model.leastRing === null && model.mostShort === null) return 'Take hold of the mallet\'s head, raise it and swing it down fast onto the red pad. The faster the swing, the more energy the puck gets. Or use the buttons.';
      if (model.leastRing === null) return `${model.mostShort} J was not enough. Swing the mallet down faster to ring the bell.`;
      if (model.mostShort === null) return 'The bell rang. Is that the least energy that does it? Try a slower swing and see where the puck stops.';
      if (model.prediction === null) return 'Now pick another puck off the rack: the 1.0 kg or the 4.0 kg one.';
      return `You predicted ${WORDS[model.prediction.guess]}. Swing the mallet to test it.`;
    },
    readout() {
      const last = model.last;
      const now = model.struck;
      const first: SimReadout = now
        ? { label: 'This hit', value: `${now.energy} J to the ${kg(now.mass)} puck: it leaves the pad at ${now.speed.toFixed(1)} m/s` }
        : last
          ? { label: 'Last hit', value: `${last.energy} J: the ${kg(last.mass)} puck ${told(last)}${last.rang ? '' : ` (${last.energy} ÷ (${last.mass.toFixed(1)} × 10))`}` }
          : { label: 'Last hit', value: blow !== null && blow < STRIKER.least ? 'Too gentle to lift the puck' : 'No hit yet' };
      let second: SimReadout = { label: 'To ring the bell with the 2.0 kg puck', value: 'Not found yet' };
      if (model.found) second = { label: 'To ring the bell with the 2.0 kg puck', value: `mgh = 2.0 × 10 × 5.0 = 100 J. ${model.mostShort} J fell short; ${model.leastRing} J rang` };
      else if (model.leastRing !== null) second = { label: 'To ring the bell with the 2.0 kg puck', value: `${model.leastRing} J rang it. Would less do?` };
      else if (model.mostShort !== null) second = { label: 'To ring the bell with the 2.0 kg puck', value: `More than ${model.mostShort} J` };
      const p = model.prediction;
      let third: SimReadout = { label: 'Another puck', value: 'Not tried yet' };
      if (p && p.hit) {
        const would = heightFor(p.hit.energy, STRIKER.standard);
        const truth = comparedWithStandard(p.mass);
        const stopped = p.hit.rang && p.hit.free > STRIKER.bell + 1e-9 ? ` (it would reach ${high(p.hit.free)}, but the bell stops it)` : '';
        // (where either puck would pass the bell, the comparison is of the heights with no bell in the way)
        const open = would > STRIKER.bell + 1e-9 || p.hit.free > STRIKER.bell + 1e-9;
        third = { label: `You predicted ${WORDS[p.guess]}`, value: `${p.hit.energy} J: ${kg(p.mass)} ${told(p.hit)}${stopped}; ${open ? 'with no bell in the way ' : ''}2.0 kg would rise ${high(would)}. For the same energy the ${kg(p.mass)} puck ${open ? 'would go' : 'goes'} ${WORDS[truth]}`, ...(model.solved ? { tone: 'ok' as const } : {}) };
      } else if (p) third = { label: `${kg(p.mass)} puck`, value: `You predicted ${WORDS[p.guess]} as the 2.0 kg puck. Now hit it` };
      else if (model.puck !== STRIKER.standard) third = { label: `${kg(model.puck)} puck`, value: 'Predict first: pick a card' };
      return [first, second, third];
    },
    controls() {
      const busy = model.flying || raising !== null;
      const list: SimControl[] = STRIKER.swings.map((e, i) => ({ id: `swing-${i}`, label: `${['Light', 'Firm', 'Hard'][i]} swing`, disabled: busy || model.mustPredict, run: () => swing(e) }));
      STRIKER.pucks.forEach((mass, i) => list.push({ id: `puck-${i}`, label: `Fit the ${kg(mass)} puck`, disabled: busy || mass === model.puck, run: () => fit(mass) }));
      if (model.mustPredict) GUESSES.forEach((g) => list.push({ id: `predict-${g}`, label: `Predict: ${WORDS[g]}`, run: () => predict(g) }));
      return list;
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      out.push({ id: 'puck', position: rig.tags.puck.getWorldPosition(tagAt.puck), text: model.flying ? high(Math.round(model.y * 10) / 10) : kg(model.puck), sub: model.flying ? undefined : 'puck' });
      if (blow !== null) out.push({ id: 'pad', position: rig.tags.pad.getWorldPosition(tagAt.pad), text: `${blow} J`, sub: 'the last blow' });
      const last = model.last;
      if (views.view === 'tower' && last && last.mass === model.puck && !model.flying) out.push({ id: 'reached', position: rig.tags.reached.getWorldPosition(tagAt.reached), text: last.rang ? 'Rang the bell' : high(last.height), sub: `${last.energy} J` });
      if (model.mustPredict) out.push({ id: 'cards', position: rig.tags.cards.getWorldPosition(tagAt.cards), text: 'How high will it go?', sub: 'pick a card' });
      return out;
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      rig.setMallet(0);
      rig.setPuck(STRIKER.pucks.indexOf(STRIKER.standard), 0);
      rig.setMarks(null, null);
      rig.setCard(null);
      rig.busy = false;
    },
  };
}
