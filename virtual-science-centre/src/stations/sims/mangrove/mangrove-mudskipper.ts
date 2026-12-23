// A fish on land: the student works the parts of a big model mudskipper by hand (swings its fins so that it pushes
// itself along, presses its eyes in, lifts its gill cover, rolls it in a puddle), leads a small one down its burrow
// with mouthfuls of air for the eggs, and sorts what they found into structures, behaviours and body processes.
// The model (mangrove-mudskipper.model.ts) holds what has been found and sorted; this file reads the hands. There
// is no slider. The sorting is done by dragging cards on a board, for a kind of adaptation is not a thing to handle.
import * as THREE from 'three';
import { clamp, damp } from '../../../core/math';
import { burrowAt, CARD_SIZE, cardHome, cardSlot, cardUnder, columnAt, IDLE_BOARD, IDLE_FISH, IDLE_PANEL, SKIP, type CardPlace, type SkipperRig } from '../../../world/exhibits/mangrove/mangrove-mudskipper';
import { LocalRay, unhint } from '../../../world/mangrove/benchwork';
import { fittedShot } from '../../arrows';
import { Hands, type Handle } from '../../hands';
import type { SimContext, StationSim } from '../types';
import { cardOf, CARDS, KIND_NAME, KINDS, mouthfulsFor, NEST, SkipperBench, STEPS, type Find, type Kind } from './mangrove-mudskipper.model';

/** how far the hand moves for one full stroke of the fins, to roll the fish over, and to press the eyes in (metres) */
const STROKE = 0.17;
const ROLL = 0.2;
const PRESS = 0.05;
const OVER = 1.85;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as SkipperRig;
  const model = new SkipperBench();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.8);
  const local = new LocalRay(rig.root);
  const B = SKIP;

  /* ---- the big fish ---- */
  let swing = 0;
  let blink = 0;
  let gill = 0;
  let roll = 0;
  let holding: 'fin' | 'eyes' | 'gill' | 'body' | null = null;
  /** a movement given by a button: how far it has run, 0 to 1 */
  const run = { fin: -1, eyes: -1, gill: -1, body: -1, air: -1 };
  let from = 0;
  let base = 0;
  // each part has a ring over it until it has been worked
  const rings: Partial<Record<Find, Handle>> = {};
  /** a button starts a movement */
  const begin = (key: Find, start: () => void) => (): void => {
    const h = rings[key];
    if (h) rings[key] = unhint(hands, h);
    start();
  };
  const cheer = (isNew: boolean): void => {
    if (isNew) ctx.sound('find');
  };
  const setSwing = (v: number): void => {
    const moved = model.along;
    cheer(model.fins(v));
    swing = v;
    if (Math.floor(model.along * STEPS + 0.02) > Math.floor(moved * STEPS + 0.02)) ctx.sound('thud');
  };
  let blinked = false;
  const setBlink = (v: number): void => {
    blink = v;
    if (v > 0.9 && !blinked) {
      blinked = true;
      ctx.sound('pop');
      cheer(model.blink());
    } else if (v < 0.4) blinked = false;
  };
  let lifted = false;
  const setGill = (v: number): void => {
    gill = v;
    if (v > 0.8 && !lifted) {
      lifted = true;
      ctx.sound('open');
      cheer(model.gill());
    } else if (v < 0.3) lifted = false;
  };
  let rolled = false;
  const setRoll = (v: number): void => {
    roll = v;
    if (Math.abs(v) > 0.86 * OVER && !rolled) {
      rolled = true;
      ctx.sound('splash');
      cheer(model.roll());
    } else if (Math.abs(v) < 0.5) rolled = false;
  };
  rings.fins = hands.add({
    object: rig.fin,
    hint: true,
    onGrab(ray) {
      const p = local.onZ(ray, B.z);
      from = p ? p.x : 0;
      base = swing;
      holding = 'fin';
      run.fin = -1;
    },
    onDrag(ray) {
      const p = local.onZ(ray, B.z);
      if (!p) return;
      // back is to the left. At the end of a stroke the hand can turn round at once
      const v = base + (from - p.x) / STROKE;
      if (v > 1 || v < 0) {
        from = p.x;
        base = clamp(v, 0, 1);
      }
      setSwing(clamp(v, 0, 1));
    },
    onRelease: () => (holding = null),
    onTap: () => (run.fin = 0),
  });
  rings.eyes = hands.add({
    object: rig.eyes,
    onGrab(ray) {
      const p = local.onZ(ray, B.z);
      from = p ? p.y : 0;
      holding = 'eyes';
    },
    onDrag(ray) {
      const p = local.onZ(ray, B.z);
      if (p) setBlink(clamp((from - p.y) / PRESS, 0, 1));
    },
    onRelease: () => (holding = null),
    onTap: () => (run.eyes = 0),
  });
  rings.gills = hands.add({
    object: rig.gill,
    onGrab(ray) {
      const p = local.onZ(ray, B.z);
      from = p ? p.y : 0;
      holding = 'gill';
    },
    onDrag(ray) {
      const p = local.onZ(ray, B.z);
      if (p) setGill(clamp((p.y - from) / 0.08, 0, 1));
    },
    onRelease: () => (holding = null),
    onTap: () => (run.gill = 0),
  });
  hands.add({
    object: rig.body,
    enabled: () => model.atPuddle,
    onGrab(ray) {
      const p = local.onZ(ray, B.z);
      from = p ? p.y : 0;
      holding = 'body';
    },
    onDrag(ray) {
      const p = local.onZ(ray, B.z);
      if (p) setRoll(clamp((from - p.y) / ROLL, -1, 1) * OVER);
    },
    onRelease: () => (holding = null),
    onTap: () => (run.body = 0),
  });

  /* ---- the small fish: led along its burrow, which it cannot leave ---- */
  let t = 0;
  let goal = 0;
  let heading = 1;
  let leading = false;
  const spot = new THREE.Vector3();
  const nearest = (x: number, y: number): number => {
    // only the stretch near the fish is looked at, so it cannot jump through the mud
    let best = goal;
    let d = Infinity;
    for (let k = Math.max(0, goal - 0.22); k <= Math.min(1, goal + 0.22) + 1e-6; k += 0.01) {
      burrowAt(k, spot);
      const e = Math.hypot(spot.x - x, spot.y - y);
      if (e < d) [d, best] = [e, k];
    }
    return best;
  };
  rings.air = hands.add({
    object: rig.small,
    hint: true,
    onGrab() {
      leading = true;
      run.air = -1;
    },
    onDrag(ray) {
      const p = local.onZ(ray, B.nest.z + 0.035);
      if (p) goal = nearest(p.x, p.y);
    },
    onRelease: () => (leading = false),
    onTap: () => (run.air = 0),
  });
  const swim = (dt: number): void => {
    if (run.air >= 0) {
      // out for air if it has none, then down with it and back up
      const target = model.carrying ? 1 : 0;
      goal = target;
      if (model.carrying) run.air = 0.5;
      else if (run.air >= 0.5 && t < 0.04) run.air = -1;
    }
    const d = clamp(goal - t, -dt * 1.15, dt * 1.15);
    if (Math.abs(d) > 1e-4) heading = Math.sign(d);
    t = clamp(t + d, 0, 1);
    // back at the mouth of the burrow it turns to go in again, ready for the next trip
    if (t < 0.02 && !leading) heading = 1;
    if (t < 0.045 && (leading || run.air === 0) && model.gulp()) ctx.sound('pop');
    if (t > 0.95 && model.carrying) {
      model.give();
      ctx.sound(model.trips === NEST.trips ? 'find' : 'bell');
      if (run.air < 0 && !leading) goal = 0;
    }
  };

  /* ---- the cards ---- */
  const places: Partial<Record<Find, CardPlace>> = {};
  let card: Find | null = null;
  const off = { x: 0, y: 0 };
  const pixel = (ray: THREE.Ray): { x: number; y: number } | null => {
    const p = local.onZ(ray, B.back + 0.094);
    return p ? { x: (p.x - B.board.x + B.board.w / 2) * 1000, y: (B.board.y + B.board.h / 2 - p.y) * 1000 } : null;
  };
  const rest = (id: Find): CardPlace => {
    const kind = model.sorted.get(id);
    if (!kind) return cardHome(id);
    return cardSlot(kind, [...model.sorted].filter(([, k]) => k === kind).findIndex(([i]) => i === id));
  };
  const place = (id: Find, kind: Kind): void => {
    ctx.sound(model.place(id, kind) ? 'right' : 'wrong');
  };
  hands.add({
    object: rig.board,
    enabled: () => model.found.size > model.sorted.size,
    onGrab(ray) {
      const p = pixel(ray);
      const id = p && cardUnder(p.x, p.y, places);
      card = id && !model.sorted.has(id) ? id : null;
      if (card && p) {
        off.x = places[card]!.x - p.x;
        off.y = places[card]!.y - p.y;
      }
    },
    onDrag(ray) {
      const p = pixel(ray);
      if (card && p) places[card] = { x: clamp(p.x + off.x, 0, 1300 - CARD_SIZE.w), y: clamp(p.y + off.y, 0, 780 - CARD_SIZE.h) };
    },
    onRelease() {
      if (!card) return;
      const p = places[card]!;
      const kind = columnAt(p.x + CARD_SIZE.w / 2, p.y + CARD_SIZE.h / 2);
      if (kind) place(card, kind);
      card = null;
    },
  });

  /** in the puddle, the eyes and the gill cover get their rings if they have not been worked yet */
  let pointed = false;
  const point = (): void => {
    pointed = true;
    for (const id of ['eyes', 'gills'] as const) {
      const h = rings[id];
      if (!h || model.found.has(id)) continue;
      hands.remove(h);
      rings[id] = hands.add({ ...h, hint: true });
    }
  };

  /* ---- what is shown ---- */
  let boardStamp = '';
  let panelStamp = '';
  let nestStamp = '';
  const show = (dt: number): void => {
    const still = ctx.reducedMotion || !dt;
    rig.setFish({ x: B.from + (B.to - B.from) * model.along, swing, blink, gill, roll, wet: model.wet });
    rig.setSmall(t, heading, model.carrying);
    let moving = '';
    for (const c of CARDS) {
      if (!model.found.has(c.id)) continue;
      const to = rest(c.id);
      const at = (places[c.id] ??= { ...to });
      if (card !== c.id) {
        const k = still ? 1 : damp(12, dt);
        at.x += (to.x - at.x) * k;
        at.y += (to.y - at.y) * k;
        if (Math.hypot(to.x - at.x, to.y - at.y) < 1) Object.assign(at, to);
      }
      moving += `${at.x.toFixed(0)},${at.y.toFixed(0)};`;
    }
    const next = model.next?.id ?? null;
    const b = `${moving}${card}${next}${model.wrong?.id}${model.wrong?.kind}`;
    if (b !== boardStamp) {
      boardStamp = b;
      rig.drawBoard({ at: places, held: card, next, wrong: model.wrong, sorted: model.sorted.size });
    }
    const p = `${model.last}${(model.wet * 20).toFixed(0)}`;
    if (p !== panelStamp) {
      panelStamp = p;
      rig.drawPanel({ last: model.last, wet: model.wet });
    }
    const n = `${model.trips}`;
    if (n !== nestStamp) {
      nestStamp = n;
      rig.drawNest(model.trips, model.pocket);
    }
  };
  /** one run of a movement given by a button: there and back in this many seconds */
  const play = (key: 'fin' | 'eyes' | 'gill' | 'body', seconds: number, dt: number, set: (v: number) => void, hold = 0): void => {
    if (run[key] < 0) return;
    run[key] = Math.min(1, run[key] + dt / seconds);
    const f = run[key];
    const a = (1 - hold) / 2;
    set(f < a ? f / a : f < a + hold ? 1 : Math.max(0, (1 - f) / a));
    if (f >= 1) run[key] = -1;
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
      play('fin', 0.6, dt, setSwing);
      play('eyes', 0.8, dt, setBlink, 0.3);
      play('gill', 1.6, dt, setGill, 0.5);
      play('body', 1.5, dt, (v) => setRoll(v * OVER), 0.3);
      // let go, everything comes back to rest. The fins stay where they are
      if (holding !== 'eyes' && run.eyes < 0 && blink > 0) setBlink(Math.max(0, blink - dt * 5));
      if (holding !== 'gill' && run.gill < 0 && gill > 0) setGill(Math.max(0, gill - dt * 2));
      if (holding !== 'body' && run.body < 0 && roll !== 0) setRoll(Math.abs(roll) < dt * 4 ? 0 : roll - Math.sign(roll) * dt * 4);
      swim(dt);
      if (model.atPuddle && !pointed && !hands.held && run.fin < 0) point();
      model.tick(dt);
      show(dt);
      if (model.solved && !before) ctx.sound('bell');
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Structures, behaviours and body processes work together. Without a wet skin or a burrow, even the best fins would not keep a fish alive on land.';
      if (model.wrong) return cardOf(model.wrong.id).why;
      if (!model.found.has('fins')) return 'Swing the front fins of the big fish back and forward, and watch what the body does.';
      if (!model.atPuddle) return 'Swing the fins again until the fish is in the puddle. Try its eyes and its gill cover too.';
      if (!model.found.has('roll')) return 'The skin of the fish is drying out. Drag its body to roll it over in the puddle, and watch the oxygen.';
      if (!model.found.has('eyes')) return 'Push the eyes of the big fish down with your finger.';
      if (!model.found.has('gills')) return 'Lift the gill cover, just behind the head. What does it hold?';
      if (!model.found.has('air')) return model.carrying ? 'It has a mouthful of air. Lead it down the burrow to the eggs.' : `Lead the small fish between the open air and its eggs, ${NEST.trips} times. It takes a mouthful of air at the top.`;
      return `Sort the cards by hand or with the last three buttons. Is “${model.next?.name ?? ''}” a part of its body, something it does, or a process inside it?`;
    },
    readout() {
      return [
        { label: 'Skin', value: model.wet > 0.7 ? 'Wet, much oxygen gets in' : model.wet > 0.4 ? 'Drying, less oxygen gets in' : 'Too dry, little oxygen gets in', tone: model.wet > 0.7 ? 'ok' : 'plain' },
        { label: 'Air for the eggs', value: `${model.trips} of ${NEST.trips} mouthfuls`, tone: model.trips >= mouthfulsFor(NEST.use) - 1e-9 ? 'ok' : 'plain' },
        { label: 'Cards', value: `${model.found.size} of ${CARDS.length} found, ${model.sorted.size} sorted`, tone: model.solved ? 'ok' : 'plain' },
      ];
    },
    controls() {
      return [
        { id: 'fins', label: 'Swing the fins', disabled: model.atPuddle || run.fin >= 0, run: begin('fins', () => (run.fin = 0)) },
        { id: 'eyes', label: 'Push the eyes in', disabled: run.eyes >= 0, run: begin('eyes', () => (run.eyes = 0)) },
        { id: 'gill', label: 'Lift the gill cover', disabled: run.gill >= 0, run: begin('gills', () => (run.gill = 0)) },
        { id: 'roll', label: 'Roll in the puddle', disabled: !model.atPuddle || run.body >= 0, run: () => void (run.body = 0) },
        { id: 'air', label: 'Carry air to the eggs', disabled: run.air >= 0, run: begin('air', () => (run.air = 0)) },
        // these three sort the next card, the one that is lit on the board
        ...KINDS.map((k) => ({ id: k, label: KIND_NAME[k], disabled: !model.next, run: () => model.next && place(model.next.id, k) })),
      ];
    },
    labels: () => [],
    stop() {
      hands.dispose();
      rig.setFish(IDLE_FISH);
      rig.setSmall(0, 1, false);
      rig.drawNest(0, 0.22);
      rig.drawBoard(IDLE_BOARD);
      rig.drawPanel(IDLE_PANEL);
    },
  };
}
