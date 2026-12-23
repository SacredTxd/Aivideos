// Food web station: the student hangs a rope arrow for every feeding link, from the plaque of the organism
// that is eaten to the plaque of the organism that eats it; a wrong arrow drops off and the board says why.
// With the web complete they turn the arrow beside the heron to predict, lift the crabs' plaque off the board
// and watch the bars of the others over four seasons.
// The model (mangrove-food-web.model.ts) holds the links and the changes; this file reads the hands and moves
// the ropes, the plaque, the arrow and the bars. Everything is handled directly, so there is no slider. A
// prediction has nothing in the mangrove to take hold of, so it is made by turning an arrow on the board.
// Each hand action also has a button: an organism's button does what a tap on its plaque does.
import * as THREE from 'three';
import { damp, lerpAngle } from '../../../core/math';
import { BOARD, type WebRig } from '../../../world/exhibits/mangrove/mangrove-food-web';
import { fittedShot } from '../../arrows';
import { WEB } from '../../data/mangrove/mangrove-food-web';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { AS_FOOD, GUESSES, LINKS, NAMES, ORGANISMS, TREND_WORD, WebModel, type Organism, type Trend } from './mangrove-food-web.model';

const Zn = new THREE.Vector3(0, 0, 1);
const ROPE = 0xcdb27a;
const HELD = 0xf2e2b4;
const WRONG = 0xd9412b;
const PREVIEW = LINKS.length;
const DIAL_ANGLE: Record<Trend, number> = { more: Math.PI / 2, same: 0, 'slightly-fewer': -Math.PI / 4, fewer: -Math.PI / 4, none: -Math.PI / 2 };
/** the plaques that carry a tag once the crabs are off */
const TAGGED: Organism[] = ['tree', 'fish', 'kingfisher', 'heron'];

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as WebRig;
  const model = new WebModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.95);
  const B = BOARD;
  let running = false;

  /* ---------- the pointer's ray in the exhibit's own space ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const plane = new THREE.Vector3(0, 0, B.z);
  const onBoard = (ray: THREE.Ray): THREE.Vector3 | null => {
    rig.root.updateWorldMatrix(true, false);
    return onPlane(local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert()), plane, Zn, hit);
  };
  const plaqueAt = (x: number, y: number): Organism | null => ORGANISMS.find((o) => Math.abs(x - B.at[o][0]) < B.pw / 2 + 0.05 && Math.abs(y - B.at[o][1]) < B.ph / 2 + 0.05) ?? null;
  /** a rope's two ends, at the edges of the two plaques */
  const ends = (a: Organism, b: Organism): [number, number, number, number] => {
    const [ax, ay] = B.at[a];
    const [bx, by] = B.at[b];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.min(dx ? (B.pw / 2 + 0.015) / Math.abs(dx) : Infinity, dy ? (B.ph / 2 + 0.015) / Math.abs(dy) : Infinity);
    return [ax + dx * t, ay + dy * t, bx - dx * t, by - dy * t];
  };

  /* ---------- hanging the arrows ---------- */
  /** the organism picked first, by a tap or a button, or null */
  let picked: Organism | null = null;
  let dragFrom: Organism | null = null;
  const dragTo = new THREE.Vector2();
  /** a wrong arrow, shown in red for a moment before it drops */
  let flash: { a: Organism; b: Organism; t: number } | null = null;
  const tryHang = (eaten: Organism, eater: Organism) => {
    const v = model.hang(eaten, eater);
    if (v.ok) ctx.sound(model.complete ? 'bell' : 'thud');
    else {
      ctx.sound('wrong');
      if (eaten !== eater) flash = { a: eaten, b: eater, t: 0.9 };
    }
  };
  const tap = (o: Organism) => {
    if (model.complete) return;
    if (picked === null) {
      picked = o;
      ctx.sound('click');
    } else {
      const from = picked;
      picked = null;
      if (from === o) ctx.sound('click');
      else tryHang(from, o);
    }
  };
  for (const o of ORGANISMS) {
    if (o === 'crab') continue;
    hands.add({
      object: rig.plaques[o],
      hint: o === 'tree',
      enabled: () => !model.complete,
      onGrab() {
        dragFrom = null;
      },
      onDrag(ray) {
        const p = onBoard(ray);
        if (!p) return;
        dragFrom = o;
        picked = null;
        dragTo.set(p.x, p.y);
      },
      onRelease() {
        if (dragFrom === null) return;
        const to = plaqueAt(dragTo.x, dragTo.y);
        dragFrom = null;
        if (to && to !== o) tryHang(o, to);
      },
      onTap: () => tap(o),
    });
  }

  /* ---------- the crabs' plaque: an end of an arrow while the web is built, then the thing to lift off ---------- */
  const zc = B.z - 0.028;
  const crabAt = new THREE.Vector3(B.at.crab[0], B.at.crab[1], zc);
  let crabHeld = false;
  const takeOrReturn = () => {
    if (model.removed && model.finished) {
      model.restore();
      ctx.sound('thud');
    } else if (model.remove()) ctx.sound('pop');
  };
  hands.add({
    object: rig.plaques.crab,
    enabled: () => !model.complete || model.canRemove() || (model.removed && model.finished),
    onGrab() {
      dragFrom = null;
    },
    onDrag(ray) {
      const p = onBoard(ray);
      if (!p) return;
      if (!model.complete) {
        dragFrom = 'crab';
        picked = null;
        dragTo.set(p.x, p.y);
      } else {
        crabHeld = true;
        crabAt.set(p.x, p.y, zc + 0.06);
      }
    },
    onRelease() {
      if (crabHeld) {
        crabHeld = false;
        // let go well away from its peg and it is off the board; let go near the peg and it is back on
        const far = Math.hypot(crabAt.x - B.at.crab[0], crabAt.y - B.at.crab[1]) > 0.3;
        if (far !== model.removed) takeOrReturn();
        return;
      }
      if (dragFrom === null) return;
      const to = plaqueAt(dragTo.x, dragTo.y);
      dragFrom = null;
      if (to && to !== 'crab') tryHang('crab', to);
    },
    onTap() {
      if (!model.complete) tap('crab');
      else takeOrReturn();
    },
  });

  /* ---------- the prediction arrow ---------- */
  let dialNow = Math.PI;
  hands.add({
    object: rig.dial,
    hint: true,
    enabled: () => model.canPredict(),
    onDrag(ray) {
      const p = onBoard(ray);
      if (!p) return;
      const a = Math.atan2(p.y - rig.dial.position.y, p.x - rig.dial.position.x);
      // the arrow clicks to the nearest of the four marks
      let best: Trend = GUESSES[0];
      for (const g of GUESSES) if (Math.abs(lerpAngle(a, DIAL_ANGLE[g], 1) - a) < Math.abs(lerpAngle(a, DIAL_ANGLE[best], 1) - a)) best = g;
      if (best !== model.prediction && model.predict(best)) ctx.sound('tick');
    },
    onTap() {
      if (model.cyclePrediction()) ctx.sound('tick');
    },
  });

  /* ---------- what is shown ---------- */
  const draw = (dt: number) => {
    const k = ctx.reducedMotion ? 1 : damp(12, dt);
    // the seasons run by themselves once the crabs are off: four seasons in a few seconds
    if (model.canRun()) {
      const before = Math.floor(model.season);
      model.run((dt * WEB.seasons) / WEB.seconds);
      if (Math.floor(model.season) > before) ctx.sound(model.finished ? 'bell' : 'tick');
    }
    LINKS.forEach((l, i) => {
      const on = model.hung[i] && !(model.removed && (l.eaten === 'crab' || l.eater === 'crab'));
      if (on) rig.setRope(i, true, ...ends(l.eaten, l.eater), ROPE);
      else rig.setRope(i, false);
    });
    if (flash) {
      flash.t -= dt;
      const drop = Math.max(0, 0.35 - flash.t) * 1.2;
      const [ax, ay, bx, by] = ends(flash.a, flash.b);
      rig.setRope(PREVIEW, true, ax, ay - drop, bx, by - drop, WRONG);
      if (flash.t <= 0) flash = null;
    } else if (dragFrom) rig.setRope(PREVIEW, true, B.at[dragFrom][0], B.at[dragFrom][1], dragTo.x, dragTo.y, HELD);
    else if (picked) rig.setRope(PREVIEW, true, B.at[picked][0], B.at[picked][1] + B.ph / 2, B.at[picked][0] + 0.12, B.at[picked][1] + B.ph / 2 + 0.2, HELD);
    else rig.setRope(PREVIEW, false);

    if (!crabHeld) crabAt.lerp(hit.set(model.removed ? B.out.x : B.at.crab[0], model.removed ? B.out.y : B.at.crab[1], zc), k);
    rig.moveCrab(crabAt.x, crabAt.y, crabAt.z);
    dialNow = lerpAngle(dialNow, model.prediction ? DIAL_ANGLE[model.prediction] : Math.PI, k);
    rig.setDial(dialNow);
    for (const o of ORGANISMS) rig.setBar(o, model.levels[o]);
  };

  const tagAt = new Map<Organism, THREE.Vector3>(TAGGED.map((o) => [o, new THREE.Vector3()]));
  const seasons = (): string => `Season ${Math.floor(model.season)} of ${WEB.seasons}`;
  const happened = (o: Organism): string => (o === 'tree' ? (model.trend('tree') === 'more' ? 'more left uneaten' : 'as at the start') : TREND_WORD[model.trend(o)]);

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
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
      if (!model.complete) return picked ? `${NAMES[picked]} picked. Now pick the organism that eats ${AS_FOOD[picked]}.` : 'Drag a rope from the organism that is eaten to the organism that eats it, or pick one and then the other.';
      if (model.prediction === null) return 'The web is complete. Turn the arrow beside the heron: with no crabs, what will happen to the herons?';
      if (!model.removed) return 'Now lift the crabs’ plaque off the board.';
      if (!model.finished) return 'Four seasons pass in a few seconds. Watch each bar against its start mark.';
      return `${model.matched ? 'As you predicted' : `You predicted ${TREND_WORD[model.prediction]}`}: the herons are ${TREND_WORD[model.trend('heron')]}. They have other food, so they are affected less than the kingfishers. Pick the crabs’ plaque to put it back.`;
    },
    readout() {
      const last = model.last;
      const web = model.complete ? `Complete: ${LINKS.length} feeding links` : last && !last.ok ? last.reason : `${last ? `${last.reason} ` : ''}${model.count} of ${LINKS.length} arrows hung`;
      const guess = model.prediction ? `Herons: ${TREND_WORD[model.prediction]}` : model.complete ? 'Turn the arrow beside the heron' : 'After the web is complete';
      const now = !model.removed ? 'As at the start' : `Crabs removed: ${seasons().toLowerCase()}`;
      return [
        { label: 'Food web', value: web, tone: 'plain' as const },
        { label: 'Your prediction', value: guess, tone: 'plain' as const },
        { label: 'The mangrove', value: now, tone: model.finished ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        ...ORGANISMS.map((o) => ({ id: o, label: NAMES[o], disabled: model.complete, run: () => tap(o) })),
        { id: 'predict', label: 'Turn the heron’s arrow', disabled: !model.canPredict(), run: () => void (model.cyclePrediction() && ctx.sound('tick')) },
        { id: 'crabs', label: model.removed ? 'Put the crabs back' : 'Lift the crabs off', disabled: !(model.canRemove() || (model.removed && model.finished)), run: takeOrReturn },
      ];
    },
    labels(): SimLabel[] {
      if (!running || !model.removed) return [];
      rig.root.updateWorldMatrix(true, false);
      return TAGGED.map((o) => ({
        id: `web-${o}`,
        // the top row's tags stand to the left of their plaques, clear of the title banner; the others above theirs
        position: (o === 'kingfisher' || o === 'heron' ? tagAt.get(o)!.set(B.at[o][0] - B.pw / 2 - (o === 'heron' ? 0.27 : 0.17), B.at[o][1] + 0.12, B.z) : tagAt.get(o)!.set(B.at[o][0] - 0.02, B.at[o][1] + B.ph / 2 + 0.03, B.z)).applyMatrix4(rig.root.matrixWorld),
        text: happened(o),
        sub: o === 'tree' ? 'mangrove leaves' : '',
      }));
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setRope(PREVIEW, false);
      rig.setLive(false);
      rig.moveCrab(B.at.crab[0], B.at.crab[1], zc);
      rig.setDial(Math.PI);
      for (const o of ORGANISMS) rig.setBar(o, 1);
    },
  };
}
