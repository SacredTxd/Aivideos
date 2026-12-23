// Tests for cations station: the student touches a tube to pick it out of the rack, drags a dropper from its
// bottle to over a tube and lets go to squeeze a few drops in (or touches the dropper, for the picked tube),
// then does the same again to add the reagent in excess. The chart on the wall fills in as they go. To name a
// bottle with no label they drag a name card from the board onto it (or touch a card, for the picked bottle).
// The model (chem-ion-tests.model.ts) holds the table of observations and the rules; this file reads the hands,
// moves the exhibit and reports. Every hand action has a button that does the same.
//
// There is no slider and no panel-only control: everything is handled on the bench. The buttons step through
// the tubes and the name cards so that their number never changes. A dropper squeezed over a tube whose test
// is already in excess, or that holds the other reagent, starts a fresh sample: a test never mixes the two.
import * as THREE from 'three';
import type { IonRig } from '../../../world/exhibits/chem/chem-ion-tests';
import { fittedShot } from '../../arrows';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { GOAL, ION_ORDER, IONS, IonBench, KNOWN, LETTERS, REAGENT_ORDER, REAGENTS, SHADES, TUBES, ionIn } from './chem-ion-tests.model';

/** how far the picked tube stands out of the rack, in metres */
const LIFT = 0.05;
/** seconds a precipitate takes to settle */
const SETTLE = 2.5;
/** seconds a dropper takes to reach a tube, to be squeezed, and to go back to its own bottle */
const MOVE = 0.2;
const SQUEEZE = 0.4;
const BACK = 0.2;
const ease = (t: number): number => t * t * (3 - 2 * t);
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const cap = (text: string): string => text[0].toUpperCase() + text.slice(1);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as IonRig;
  const model = new IonBench();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.6);
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const local = new THREE.Vector3();
  const over = new THREE.Vector3();
  const dropAt = new THREE.Vector3();
  const cardAt = new THREE.Vector3();
  const tagAt = LETTERS.map(() => new THREE.Vector3());
  /** where each dropper's tip is, and where it rests in its own bottle, in the bench's own space */
  const home = REAGENT_ORDER.map((_, r) => rig.dropperHome(r, new THREE.Vector3()));
  const tips = home.map((h) => h.clone());
  rig.overTube(0, over);
  const lowest = over.y - 0.06;
  const line = over.z;
  let running = false;
  /** the dropper in the hand, and whether it has been moved */
  let held = -1;
  let moved = false;
  /** a dropper on its way to a tube, being squeezed, or going back */
  let act: { r: number; tube: number; t: number; from: THREE.Vector3; added: boolean } | null = null;
  let pinch = 0;
  /** the name card in the hand */
  let card: { k: number; moved: boolean } | null = null;
  const lift = new Array<number>(TUBES).fill(0);
  const level = Array.from({ length: TUBES }, (_, i) => model.lookOf(i).level);
  const amount = new Array<number>(TUBES).fill(0);
  const settle = new Array<number>(TUBES).fill(0);
  const serial = new Array<number>(TUBES).fill(0);
  const solid = new Array<number>(TUBES).fill(0xffffff);
  let shown = '';
  let charted = 0;
  let wasSolved = false;

  const benchPoint = (ray: THREE.Ray): boolean => {
    rig.plane(point, normal);
    if (!onPlane(ray, point, normal, hit)) return false;
    rig.toBench(hit, local);
    return true;
  };
  const redraw = () => {
    const key = `${running ? model.picked : -1}|${model.unknown}|${model.done.map((d) => d.join('')).join('')}|${model.named.join()}`;
    if (key === shown) return;
    shown = key;
    rig.draw({ picked: running ? model.picked : -1, unknown: model.unknown, done: model.done, named: model.named.map((n) => (n ? IONS[n].name : null)) });
  };
  const squeeze = (r: number, tube: number) => {
    if (act) return;
    model.pick(tube);
    act = { r, tube, t: 0, from: tips[r].clone(), added: false };
  };
  const name = (bottle: number, k: number) => {
    ctx.sound(model.name(bottle, ION_ORDER[k]) ? 'right' : 'wrong');
  };
  const busy = () => act !== null || held >= 0 || card !== null;

  rig.tubes.forEach((object, i) =>
    hands.add({
      object,
      enabled: () => !busy(),
      onTap() {
        // touching the picked tube again pours it away for a fresh sample
        if (model.picked === i && model.samples[i].stage > 0) {
          model.fresh();
          ctx.sound('splash');
        } else {
          model.pick(i);
          ctx.sound('click');
        }
      },
    }),
  );
  REAGENT_ORDER.forEach((_, r) =>
    hands.add({
      object: rig.droppers[r],
      hint: true,
      enabled: () => !act && !card && (held < 0 || held === r),
      onGrab() {
        held = r;
        moved = false;
      },
      onDrag(ray) {
        if (held !== r || !benchPoint(ray)) return;
        moved = true;
        // the hand holds the teat: the tip hangs below it, and cannot go lower than the mouths of the tubes
        tips[r].set(clamp(local.x, -1.42, 1.42), clamp(local.y - 0.22, lowest, 2.1), line);
      },
      onRelease() {
        if (held !== r) return;
        held = -1;
        if (!moved) return;
        // over a tube: squeeze it there. Anywhere else the dropper just goes back to its own bottle.
        const tube = rig.tubeUnder(tips[r]);
        if (tube >= 0) squeeze(r, tube);
      },
      onTap() {
        held = -1;
        squeeze(r, model.picked);
      },
    }),
  );
  rig.cards.forEach((object, k) =>
    hands.add({
      object,
      enabled: () => !act && held < 0 && (card === null || card.k === k),
      onGrab() {
        card = { k, moved: false };
      },
      onDrag(ray) {
        if (!card || !benchPoint(ray)) return;
        card.moved = true;
        cardAt.copy(local);
      },
      onRelease() {
        if (!card) return;
        const c = card;
        card = null;
        if (!c.moved) return;
        const bottle = rig.bottleUnder(cardAt);
        if (bottle >= 0) name(bottle, c.k);
        else model.message = 'Drop the name card on bottle X, Y or Z.';
      },
      onTap() {
        card = null;
        model.card = k;
        if (model.picked >= KNOWN) name(model.picked - KNOWN, k);
        else model.message = 'Drag the card onto the bottle it names, or pick the tube of X, Y or Z first and then touch the card.';
      },
    }),
  );

  // The panel keeps the buttons it is given at the start, so the set never changes: only labels and what is
  // switched off. The labels are kept short, so that the buttons stay in one row and the panel keeps its height.
  const controls = (): SimControl[] => {
    const bottle = model.picked >= KNOWN ? model.picked - KNOWN : -1;
    const cardName = IONS[ION_ORDER[model.card]].name;
    return [
      {
        id: 'tube',
        label: 'Next tube',
        disabled: act !== null,
        run: () => {
          model.next();
          ctx.sound('click');
        },
      },
      // each press squeezes that dropper over the picked tube: a few drops, then in excess
      { id: 'naoh', label: REAGENTS.naoh.short, disabled: act !== null, run: () => squeeze(0, model.picked) },
      { id: 'ammonia', label: REAGENTS.ammonia.short, disabled: act !== null, run: () => squeeze(1, model.picked) },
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
        label: bottle >= 0 ? `${LETTERS[bottle]} is ${cardName}` : `Card: ${cardName}`,
        disabled: act !== null || bottle < 0 || model.named[bottle] !== null,
        run: () => name(bottle, model.card),
      },
    ];
  };

  const show = (dt: number) => {
    const k = Math.min(1, dt * 7);
    for (let i = 0; i < TUBES; i++) {
      const lk = model.lookOf(i);
      const s = model.samples[i];
      if (s.serial !== serial[i]) {
        // the sample changed: a new precipitate starts as a cloud; a fresh sample has none
        serial[i] = s.serial;
        settle[i] = 0;
        if (s.stage === 0) {
          amount[i] = 0;
          level[i] = lk.level;
        }
      }
      lift[i] += ((running && model.picked === i ? LIFT : 0) - lift[i]) * k;
      level[i] += (lk.level - level[i]) * k;
      if (lk.solid) {
        solid[i] = SHADES[lk.solid].hex;
        amount[i] = Math.min(1, amount[i] + dt * 4);
        settle[i] = Math.min(1, settle[i] + dt / SETTLE);
      } else amount[i] = Math.max(0, amount[i] - dt * 2.2);
      rig.setTube(i, lift[i], level[i], SHADES[lk.liquid].hex, amount[i] > 0.01 ? solid[i] : -1, amount[i] * (1 - 0.45 * ease(settle[i])));
    }
    REAGENT_ORDER.forEach((_, r) => rig.setDropper(r, tips[r], act?.r === r ? pinch : 0));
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
      pinch = 0;
      if (act) {
        act.t += dt;
        rig.overTube(act.tube, over);
        over.y += lift[act.tube];
        const tip = tips[act.r];
        if (act.t < MOVE) tip.lerpVectors(act.from, over, ease(act.t / MOVE));
        else if (act.t < MOVE + SQUEEZE) {
          tip.copy(over);
          const u = (act.t - MOVE) / SQUEEZE;
          pinch = Math.sin(u * Math.PI);
          // three drops fall from the tip into the tube
          const fall = (u * 3) % 1;
          rig.setDrop(dropAt.set(over.x, over.y - 0.012 - fall * fall * 0.2, over.z));
          if (!act.added && u >= 0.45) {
            act.added = true;
            // a fresh sample first, if this one already held the other reagent or was already in excess
            if (model.add(REAGENT_ORDER[act.r])) ctx.sound('splash');
            ctx.sound('tick');
          }
        } else if (act.t < MOVE + SQUEEZE + BACK) {
          rig.setDrop(null);
          // back to its own bottle, so that the reagents are never mixed up
          tip.lerpVectors(over, home[act.r], ease((act.t - MOVE - SQUEEZE) / BACK));
        } else {
          rig.setDrop(null);
          tip.copy(home[act.r]);
          act = null;
        }
      }
      REAGENT_ORDER.forEach((_, r) => {
        if (held !== r && act?.r !== r) tips[r].lerp(home[r], Math.min(1, dt * 9));
      });
      rig.setCard(card ? card.k : 0, card?.moved ? cardAt : null);
      show(dt);
      if (model.charted !== charted) {
        charted = model.charted;
        if (charted <= GOAL.known) ctx.sound('ping');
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
      if (model.solved) return 'You filled the chart and named X, Y and Z from your own tests.';
      // what the bench last said, when it is something to act on
      if (model.notice && model.message) return model.message;
      if (model.samples[model.picked].stage === 1) return 'Squeeze the same dropper over the tube again to add the reagent in excess. Does the precipitate dissolve, or stay?';
      if (model.charted < GOAL.known)
        return 'Touch a tube to pick it. Drag a dropper over it and let go (or touch the dropper): a few drops first, then more. Fill the chart for at least four of the labelled tubes, with both reagents.';
      return 'Now test the samples of X, Y and Z in the same way and compare each with your chart. Then drag a name card from the board onto the bottle.';
    },
    readout() {
      const s = model.samples[model.picked];
      const ion = ionIn(model.picked);
      const state = s.stage === 0 || !s.reagent ? ': a fresh sample' : ` + ${s.stage === 1 ? 'a few drops of' : 'excess'} ${REAGENTS[s.reagent].name}`;
      const what = model.picked < KNOWN ? `${cap(IONS[ion].name)}, ${IONS[ion].formula}` : `Bottle ${LETTERS[model.picked - KNOWN]}`;
      return [
        { label: 'Tube picked', value: `${what}${state}` },
        { label: 'What you see', value: model.observation(model.picked) },
        { label: 'Your task', value: model.task, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls,
    labels(): SimLabel[] {
      if (!running) return [];
      // a tag on each bottle once it has its name
      const tags: SimLabel[] = [];
      LETTERS.forEach((letter, j) => {
        const given = model.named[j];
        if (given) tags.push({ id: `bottle-${letter}`, position: rig.bottleTop(j, tagAt[j]), text: letter, sub: IONS[given].name });
      });
      return tags;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.effects(false);
      // set the bench back for the next visitor: fresh samples, droppers in their bottles, an empty chart
      const fresh = new IonBench();
      for (let i = 0; i < TUBES; i++) rig.setTube(i, 0, fresh.lookOf(i).level, SHADES[fresh.lookOf(i).liquid].hex, -1, 0);
      REAGENT_ORDER.forEach((_, r) => rig.setDropper(r, null, 0));
      rig.draw({ picked: -1, unknown: 0, done: fresh.done, named: [null, null, null] });
    },
  };
}
