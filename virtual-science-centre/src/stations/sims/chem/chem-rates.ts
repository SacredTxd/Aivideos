// Rates of reaction: the student sets up each run by hand. The flask is dragged to the retort stand (25 °C) or
// into the water bath (45 °C); a bottle of acid is dragged to the flask and let go to pour its 50 cm³; a jar of
// marble is dragged to the flask to tip in 0.50 g, which starts the stop-clock; a tap on the finished flask
// empties it. A prediction for the half portion is made by picking a card on the bench. There is no slider:
// everything that changes is a thing on the bench. Each hand action also has a button.
//
// Time is speeded up: the stop-clock runs 10 times as fast as real time, and the chart recorder says so.
import * as THREE from 'three';
import type { ChartCurve, ItemId, RatesRig } from '../../../world/exhibits/chem/chem-rates';
import { fittedShot } from '../../arrows';
import { RATES } from '../../data/chem/chem-rates';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, StationSim } from '../types';
import { K_BASE, RatesModel, describe, finalVolume, rateConstant, whole, type Run, type Size } from './chem-rates.model';

const ITEMS: ItemId[] = ['acid1', 'acid2', 'chips', 'powder', 'half'];
/** how far the item is tipped over the flask, in radians, and how long the whole pour takes, in s */
const TILT = 1.9;
const POUR = 1.1;
/** the steepest any curve starts: all three factors at once, in cm³/s */
const TOP_RATE = finalVolume(RATES.portion) * K_BASE * RATES.faster ** 3;

const smooth = (v: number): number => {
  const x = Math.min(1, Math.max(0, v));
  return x * x * (3 - 2 * x);
};

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as RatesRig;
  const model = new RatesModel();
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.62);
  const hands = new Hands(ctx, ctx.world.dynamic);
  const hit = new THREE.Vector3();
  let running = false;
  let clock = 0;
  /** where the flask is drawn, 0 on the stand to 1 in the bath, and whether a hand is moving it */
  let flaskAt = 0;
  let dragging = false;
  /** the item being poured: where it started from, and how far through the pour it is (0 to 1) */
  let act: { item: ItemId; x: number; y: number; t: number; done: boolean } | null = null;
  let fizz: { set(level: number, freq?: number): void; stop(): void } | null = null;
  let drawn = '';

  const target = (): number => (model.place === 'bath' ? 1 : 0);
  const busy = (): boolean => act !== null || dragging || Math.abs(flaskAt - target()) > 0.01;

  const curveOf = (r: Run, upTo?: number): ChartCurve => ({
    n: r.n,
    colour: r.colour,
    k: r.k,
    final: r.final,
    over: r.over,
    upTo,
    marble: r.setup.mass === RATES.half ? '0.25 g chips' : r.setup.size === 'powder' ? 'powder' : 'chips',
    acid: r.setup.conc.toFixed(1),
    temp: String(r.setup.temp),
  });

  const redraw = (): void => {
    const key = `${model.runs.length}|${model.runs[0]?.n ?? 0}|${Math.floor(model.time)}|${model.over}|${model.message}|${model.factorsFound}|${model.halfTested}`;
    if (key === drawn) return;
    drawn = key;
    const curves = model.runs.map((r) => curveOf(r));
    const s = model.setup;
    if (s && !model.over) {
      const n = (model.runs[model.runs.length - 1]?.n ?? 0) + 1;
      curves.push(curveOf({ n, setup: s, k: rateConstant(s), over: 1e9, final: finalVolume(s.mass), colour: (n - 1) % RATES.keep }, model.time));
    }
    rig.draw({ curves, clock: model.time, volume: model.volume, found: model.found, half: model.halfTested, message: model.message, speed: RATES.speed });
  };

  const layContents = (): void => {
    const m = model.marble;
    rig.setContents({ acid: model.acid !== null, marble: !m ? 'none' : m.mass === RATES.half ? 'half' : m.size, left: model.marbleLeft, bung: m !== null });
  };

  /** Carry an item to the flask and pour it in. The model is asked first, so a wrong step is refused with a reason. */
  const begin = (item: ItemId, x?: number, y?: number): void => {
    const h = rig.home(item);
    if (busy()) {
      rig.setItem(item, h.x, h.y, 0);
      return;
    }
    const acid = item === 'acid1' || item === 'acid2';
    // a step out of order is tried on the model, which refuses it and says why
    const allowed = acid ? model.acid === null : model.acid !== null && model.marble === null && (item !== 'half' || model.prediction !== null);
    if (!allowed) {
      if (acid) model.pour(RATES.acids[0]);
      else model.tip('chips', item === 'half' ? RATES.half : RATES.portion);
      rig.setItem(item, h.x, h.y, 0);
      ctx.sound('wrong');
      redraw();
      return;
    }
    act = { item, x: x ?? h.x, y: y ?? h.y, t: 0, done: false };
    ctx.sound('click');
  };

  const apply = (item: ItemId): void => {
    if (item === 'acid1' || item === 'acid2') {
      model.pour(RATES.acids[item === 'acid1' ? 0 : 1]);
      ctx.sound('splash');
    } else {
      const size: Size = item === 'powder' ? 'powder' : 'chips';
      model.tip(size, item === 'half' ? RATES.half : RATES.portion);
      ctx.sound('tick');
    }
    layContents();
  };

  const moveTo = (place: 'stand' | 'bath'): void => {
    if (model.moveFlask(place)) ctx.sound('click');
  };

  const empty = (): void => {
    if (busy()) return;
    if (model.empty()) {
      ctx.sound('splash');
      layContents();
      rig.setSyringe(0);
    }
  };

  const predict = (card: number): void => {
    if (model.predict(RATES.cards[card])) {
      rig.setPick(card);
      ctx.sound('click');
    }
  };

  /** the pointer's place on the bench's upright plane, in the bench's own space */
  const local = (ray: THREE.Ray): THREE.Vector3 | null => {
    const p = rig.plane();
    if (!onPlane(ray, p.point, p.normal, hit)) return null;
    return rig.toLocal(hit);
  };

  hands.add({
    object: rig.grips.flask,
    enabled: () => act === null,
    onDrag: (ray) => {
      if (model.marble !== null) return;
      const p = local(ray);
      if (!p) return;
      dragging = true;
      flaskAt = rig.fracAt(p.x);
      rig.setFlask(flaskAt);
    },
    onRelease: () => {
      if (!dragging) return;
      dragging = false;
      moveTo(flaskAt > 0.5 ? 'bath' : 'stand');
    },
    // a tap pours a finished flask away; a tap on an empty one carries it across
    onTap: () => {
      if (model.over) empty();
      else if (model.marble === null && !busy()) moveTo(model.place === 'bath' ? 'stand' : 'bath');
    },
  });
  const carried: Partial<Record<ItemId, { x: number; y: number }>> = {};
  for (const item of ITEMS) {
    hands.add({
      object: rig.grips.items[item],
      hint: item === 'acid1' || item === 'chips',
      enabled: () => act === null && !dragging,
      onDrag: (ray) => {
        const p = local(ray);
        if (!p) return;
        const h = rig.home(item);
        const x = Math.min(1.42, Math.max(-1.42, p.x));
        const y = Math.min(2.05, Math.max(h.y, p.y - h.height / 2));
        carried[item] = { x, y };
        rig.setItem(item, x, y, 0);
      },
      onRelease: () => {
        const at = carried[item];
        delete carried[item];
        if (!at) return;
        // let go near the flask: it is poured in; let go anywhere else: it goes back to its place
        const m = rig.mouth();
        if (Math.hypot(at.x - m.x, at.y - m.y) < 0.55) begin(item, at.x, at.y);
        else {
          const h = rig.home(item);
          rig.setItem(item, h.x, h.y, 0);
        }
      },
      onTap: () => begin(item),
    });
  }
  rig.grips.cards.forEach((card, i) => hands.add({ object: card, enabled: () => model.marble?.mass !== RATES.half, onTap: () => predict(i) }));

  const cycle = (): void => {
    const i = model.prediction === null ? -1 : RATES.cards.indexOf(model.prediction as (typeof RATES.cards)[number]);
    predict((i + 1) % RATES.cards.length);
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.effects(true);
      fizz = ctx.voice('noise', 5200);
      fizz.set(0);
      layContents();
      drawn = '';
      redraw();
      hands.start();
    },
    update(dt) {
      if (!running) return;
      clock += dt;
      // the flask settles where it was let go
      if (!dragging && flaskAt !== target()) {
        const step = dt * 2.4;
        flaskAt = Math.abs(target() - flaskAt) <= step ? target() : flaskAt + Math.sign(target() - flaskAt) * step;
        rig.setFlask(flaskAt);
      }
      // an item on its way to the flask, tipped in, and back to its place
      if (act) {
        act.t += dt / POUR;
        const h = rig.home(act.item);
        const m = rig.mouth();
        const px = m.x + Math.sin(TILT) * h.height;
        const py = m.y + 0.08 - Math.cos(TILT) * h.height;
        const go = smooth(act.t / 0.32);
        const back = smooth((act.t - 0.8) / 0.2);
        const tilt = TILT * (smooth((act.t - 0.3) / 0.16) - smooth((act.t - 0.7) / 0.1));
        const x = act.x + (px - act.x) * go + (h.x - px) * back;
        const y = act.y + (py - act.y) * go + (h.y - py) * back;
        rig.setItem(act.item, x, y, tilt);
        const pouring = act.t > 0.44 && act.t < 0.72;
        const acid = act.item === 'acid1' || act.item === 'acid2';
        rig.setStream(pouring ? (acid ? 'acid' : 'bits') : 'none', (act.t - 0.44) / 0.28);
        if (act.t >= 0.6 && !act.done) {
          act.done = true;
          apply(act.item);
        }
        if (act.t >= 1) {
          rig.setItem(act.item, h.x, h.y, 0);
          rig.setStream('none', 0);
          act = null;
        }
      }
      const was = model.running;
      const finished = model.update(dt);
      if (was) {
        layContents();
        rig.setSyringe(model.volume);
      }
      if (finished) ctx.sound(model.justFound.length || (model.marble?.mass === RATES.half && model.prediction === finalVolume(RATES.half)) ? 'right' : 'ping');
      const rate = model.rate / TOP_RATE;
      rig.setBubbles(model.running ? 0.15 + 0.85 * Math.sqrt(rate) : 0, ctx.reducedMotion ? 0.3 : clock);
      fizz?.set(model.running ? 0.015 + 0.07 * Math.sqrt(rate) : 0);
      redraw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Every 0.50 g run ended at 120 cm³, and half the marble gave 60 cm³: the marble is the limiting reactant.';
      if (model.running) return `A model bench: the stop-clock runs ${RATES.speed} times as fast as real time, and the curve is a model curve.${model.place === 'bath' ? ' Gas volumes are at r.t.p.: the small extra volume of the warm gas is ignored.' : ''}`;
      if (model.over) return 'Tap the flask to empty it. Then change one thing only for the next run.';
      if (model.acid === null) return 'Drag a bottle of acid to the flask and let go to pour. Drag the flask into the water bath for 45 °C.';
      if (model.factorsFound === 3) return 'Pick a card to predict the gas from 0.25 g of marble, then drag the small dish to the flask.';
      return 'Drag a jar of marble to the flask and let go: the bung goes in and the clock starts.';
    },
    readout() {
      const s = model.setup;
      const where = model.place === 'bath' ? `in the bath, ${RATES.bathTemp} °C` : `on the stand, ${RATES.roomTemp} °C`;
      const flask = s ? `${describe(s).replace(/^./, (x) => x.toUpperCase())}: ${whole(model.time)} s, ${whole(model.volume)} cm³` : model.acid !== null ? `${model.acid.toFixed(1)} mol/dm³ acid, ${where}` : `Empty, ${where}`;
      const mark = (done: boolean): string => (done ? '✓' : '–');
      const tests = `size ${mark(model.found.size)} · concentration ${mark(model.found.conc)} · temperature ${mark(model.found.temp)} · half portion ${mark(model.halfTested)}`;
      return [
        { label: 'In the flask', value: flask },
        { label: 'Fair tests made', value: tests, tone: model.solved ? 'ok' : 'plain' },
        { label: 'The chart says', value: model.note },
      ];
    },
    controls(): SimControl[] {
      const b = busy();
      const noAcid = model.acid === null;
      const cannotTip = b || noAcid || model.marble !== null;
      return [
        { id: 'move', label: model.place === 'bath' ? 'Flask to the stand' : 'Flask into the bath', disabled: b || model.marble !== null, run: () => moveTo(model.place === 'bath' ? 'stand' : 'bath') },
        { id: 'acid1', label: 'Pour 1.0 mol/dm³', disabled: b || !noAcid, run: () => begin('acid1') },
        { id: 'acid2', label: 'Pour 2.0 mol/dm³', disabled: b || !noAcid, run: () => begin('acid2') },
        { id: 'chips', label: 'Tip in chips', disabled: cannotTip, run: () => begin('chips') },
        { id: 'powder', label: 'Tip in powder', disabled: cannotTip, run: () => begin('powder') },
        { id: 'predict', label: `Predict: ${model.prediction ?? '?'} cm³`, disabled: model.marble?.mass === RATES.half, run: cycle },
        { id: 'half', label: 'Tip in 0.25 g', disabled: cannotTip || model.prediction === null, run: () => begin('half') },
        { id: 'empty', label: 'Empty the flask', disabled: b || noAcid || model.running, run: empty },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      fizz?.stop();
      fizz = null;
      rig.effects(false);
      // leave the bench as the next visitor should find it
      act = null;
      dragging = false;
      flaskAt = 0;
      for (const item of ITEMS) {
        const h = rig.home(item);
        rig.setItem(item, h.x, h.y, 0);
      }
      rig.setContents({ acid: false, marble: 'none', left: 0, bung: false });
      rig.setFlask(0);
      rig.setSyringe(0);
      rig.setPick(null);
    },
  };
}
