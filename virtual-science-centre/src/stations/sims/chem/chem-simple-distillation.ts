// Simple distillation bench: the student tips the boiling chips into the flask, carries the thermometer, the
// condenser and the conical flask to their places, pushes the two water hoses onto the condenser, turns the gas tap,
// and slides the thermometer up and down in its stopper until it shows the steam and not the salt water. The model
// (chem-simple-distillation.model.ts) holds the rules and the numbers; this file reads the hands and moves the
// exhibit. Every hand action has a button that does the same, and nothing needs a slider.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../../../core/math';
import { CONDENSER, THERMOMETER, hang, threadAt } from '../../../world/chem/glassware';
import { SET as S, hoseLine, type DistillationRig, type DistillationSet } from '../../../world/exhibits/chem/chem-simple-distillation';
import { DISTIL } from '../../data/chem/chem-simple-distillation';
import type { SimContext, SimLabel, StationSim } from '../types';
import { Bench, benchShot, Mover, type Spot } from './bench';
import { DistillationModel, type End, type Hose, type Part, type Place } from './chem-simple-distillation.model';

const SPOTS: Record<Place, Spot<Place>> = {
  mouth: { id: 'mouth', at: new THREE.Vector3(S.flask.x, S.flask.y + S.rim + 0.04, 0), r: 0.17 },
  arm: { id: 'arm', at: S.condenser.at, r: 0.22 },
  under: { id: 'under', at: new THREE.Vector3(S.receiver.at.x, S.receiver.at.y + 0.14, 0), r: 0.2 },
  gauze: { id: 'gauze', at: new THREE.Vector3(S.flask.x, S.flask.y + 0.1, 0), r: 0.13 },
};
const NAMES: Record<Part, string> = { chips: 'boiling chips', thermometer: 'thermometer', condenser: 'condenser', receiver: 'conical flask' };
const TIP = 1.1;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as DistillationRig;
  const model = new DistillationModel();
  const bench = new Bench(ctx, rig.root);
  const fitted = benchShot(ctx, 1.2);
  let set: DistillationSet | null = null;
  let time = 0;

  const at = {
    chips: new Mover(S.chips.home, 0.06),
    thermometer: new Mover(S.thermometer.home, 0.1),
    condenser: new Mover(S.condenser.home, 0.05),
    receiver: new Mover(S.receiver.home),
    tap: new Mover(S.tap.home, 0.04),
    drain: new Mover(S.drain.home, 0.04),
  };
  const home: Record<Part, THREE.Vector3> = { chips: S.chips.home, thermometer: S.thermometer.home, condenser: S.condenser.home, receiver: S.receiver.home };
  /** seconds since the chips were tipped, or -1 */
  let tipped = -1;
  let shownBulb = 0;
  let lever = 0;
  let leverHeld = false;
  let wasBoiling = false;
  let wasLit = false;
  let wasSolved = false;

  const bulbAt = (share: number, out: THREE.Vector3): THREE.Vector3 => out.set(S.flask.x, S.flask.y + share * S.arm, 0);
  const _to = new THREE.Vector3();

  /* ---------- the steps, by hand or by button ---------- */
  const install = (part: Part, place: Place = part === 'condenser' ? 'arm' : part === 'receiver' ? 'under' : 'mouth'): boolean => {
    const why = model.put(part, place);
    if (why) return bench.refuse(why);
    if (part === 'chips') {
      at.chips.send(S.chips.over, 0.4);
      tipped = 0;
    } else if (part === 'thermometer') {
      shownBulb = 1.05;
      at.thermometer.send(bulbAt(shownBulb, _to), 0.45);
    } else at[part].send(part === 'condenser' ? S.condenser.at : S.receiver.at);
    ctx.sound('click');
    return true;
  };
  const settleHoses = (): void => {
    for (const h of ['tap', 'drain'] as const) at[h].send(model.hose[h] ? S[model.hose[h]!] : S[h].home, 0.4);
  };
  const ran = (): void => {
    settleHoses();
    if (!model.running) {
      ctx.sound('click');
      return;
    }
    ctx.sound(model.cooled ? 'splash' : 'wrong');
    if (model.cooled) bench.say('Water rises from the lower end and fills the whole jacket.', 5);
    else bench.say('The water runs straight down and out. The jacket does not fill. Change the hoses over.', 8);
  };
  const connect = (hose: Hose, end: End): boolean => {
    const why = model.connect(hose, end);
    if (why) return bench.refuse(why);
    ran();
    return true;
  };
  const connectBoth = (end: End): void => {
    const why = model.connectBoth(end);
    if (why) bench.refuse(why);
    else ran();
  };
  const light = (): void => {
    const why = model.light();
    if (why) {
      bench.refuse(why);
      return;
    }
    ctx.sound('whoosh');
  };
  const refill = (): void => {
    if (model.refill()) {
      ctx.sound('splash');
      bench.say('Fresh salt water: 10 g of salt in 100 cm³ of water.', 5);
    }
  };
  const shift = (by: 1 | -1): void => {
    if (model.shift(by)) ctx.sound('tick');
  };
  const next = (): void => {
    const s = model.step;
    if (s === 'chips' || s === 'thermometer' || s === 'condenser' || s === 'receiver') install(s);
    else if (s === 'heat') light();
    else if (s === 'low') refill();
  };
  const nextLabel = (): string => {
    switch (model.step) {
      case 'chips':
        return 'Add the boiling chips';
      case 'thermometer':
        return 'Put in the thermometer';
      case 'condenser':
        return 'Fit the condenser';
      case 'receiver':
        return 'Stand the flask under it';
      case 'low':
        return 'Fill the flask again';
      case 'done':
        return 'All done';
      default:
        return 'Light the burner';
    }
  };

  /* ---------- what the hands can take hold of ---------- */
  const register = (o: DistillationSet): void => {
    const all = [SPOTS.mouth, SPOTS.arm, SPOTS.under, SPOTS.gauze];
    const carry = (part: Part, object: THREE.Object3D, tip: THREE.Vector3, first: Place, hint = false) =>
      bench.part<Place>({
        object,
        mover: at[part],
        hint,
        enabled: () => !model.set[part],
        tip,
        spots: () => all.map((s) => (s.id === first ? { ...s, r: s.r * 1.3 } : s)),
        drop(spot) {
          if (!spot || !install(part, spot)) at[part].send(home[part]);
        },
        tap: () => void install(part),
      });
    carry('chips', o.chipDish, new THREE.Vector3(0, 0.02, 0), 'mouth', true);
    carry('thermometer', o.thermometer, new THREE.Vector3(0, 0.1, 0), 'mouth', true);
    carry('condenser', o.condenser, new THREE.Vector3(0, 0, 0), 'arm');
    carry('receiver', o.receiver, new THREE.Vector3(0, 0.14, 0), 'under');

    // in its stopper the thermometer slides up and down
    let from = 0;
    let start = 0;
    bench.handle({
      object: o.thermometer,
      enabled: () => model.set.thermometer && !model.solved && at.thermometer.still,
      onGrab(ray) {
        from = bench.at(ray, 0)?.y ?? 0;
        start = model.bulb;
      },
      onDrag(ray) {
        const p = bench.at(ray, 0);
        if (p) model.setBulb(start + (p.y - from) / S.arm);
      },
      onRelease() {
        // near enough to the side arm is beside it
        if (Math.abs(model.bulb - 1) < DISTIL.near) model.setBulb(1);
      },
    }, () => model.boiling && model.zone !== 'arm');

    for (const h of ['tap', 'drain'] as const)
      bench.part<End>({
        object: o.ends[h],
        mover: at[h],
        hint: () => !model.cooled,
        enabled: () => model.set.condenser && !model.lit && !model.solved,
        spots: () => [
          { id: 'low', at: S.low, r: 0.17 },
          { id: 'high', at: S.high, r: 0.17 },
        ],
        drop(end) {
          if (!end || !connect(h, end)) settleHoses();
        },
        tap: () => void bench.say(h === 'tap' ? 'This hose brings cold water from the tap.' : 'This hose takes the water away to the sink.', 5),
      });

    bench.handle({
      object: o.lever,
      enabled: () => !model.lit && !model.solved && model.step !== 'low' && (model.step === 'heat' || model.set.thermometer),
      onDrag(ray) {
        const p = bench.at(ray, S.gas.z);
        if (!p) return;
        leverHeld = true;
        lever = clamp(Math.atan2(-(p.x - S.gas.x), Math.max(0.001, p.y - S.gas.y)) / (Math.PI / 2), 0, 1);
      },
      onRelease() {
        if (!leverHeld) return;
        leverHeld = false;
        if (lever > 0.45) light();
      },
      onTap: light,
    }, () => model.step === 'heat');
  };

  /* ---------- moving the exhibit ---------- */
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const line = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const C = CONDENSER;
  const axis = (t: number, y: number, out: THREE.Vector3): THREE.Vector3 => {
    const [dx, dy] = hang(S.slope, t, y);
    return out.set(S.condenser.at.x + dx, S.condenser.at.y + dy, 0);
  };

  const pose = (o: DistillationSet, dt: number): void => {
    /* the chips: in their dish, falling, and dancing at the bottom of the flask */
    if (tipped >= 0) {
      const was = tipped;
      tipped += dt;
      if (was < 0.75 && tipped >= 0.75) ctx.sound('splash');
      if (was < TIP && tipped >= TIP) at.chips.send(S.chips.home, 0.5);
    }
    const lean = tipped < 0 ? 0 : smooth(0.4, 0.65, tipped) * (1 - smooth(TIP, TIP + 0.4, tipped));
    o.chipDish.rotation.z = -1.1 * lean;
    for (let i = 0; i < o.chips.count; i++) {
      const w = i * 2.4;
      const q = Math.sqrt((i + 0.5) / o.chips.count);
      a.set(at.chips.at.x + Math.cos(w) * q * 0.036, at.chips.at.y + 0.018 + (i % 3) * 0.005, at.chips.at.z + Math.sin(w) * q * 0.03);
      if (tipped >= 0) {
        const f = clamp((tipped - 0.5 - i * 0.012) / 0.32, 0, 1);
        const shake = model.boiling && !ctx.reducedMotion ? Math.abs(Math.sin(time * 9 + i * 2)) * 0.008 : 0;
        b.set(S.flask.x + Math.cos(w) * q * 0.045, S.flask.y + 0.014 + q * q * 0.012 + shake, Math.sin(w) * q * 0.045);
        // through the neck first, then out to its place on the bottom
        const x = f < 0.6 ? S.flask.x : THREE.MathUtils.lerp(S.flask.x, b.x, (f - 0.6) / 0.4);
        if (f > 0) a.set(x, THREE.MathUtils.lerp(S.chips.over.y, b.y, f * f), f < 0.6 ? 0 : b.z * ((f - 0.6) / 0.4));
      }
      o.chips.set(i, a.x, a.y, a.z, 0.0085);
    }
    o.chips.done();

    /* the thermometer in its stopper */
    if (model.set.thermometer && at.thermometer.still) {
      shownBulb += (model.bulb - shownBulb) * damp(bench.hands.held ? 30 : 7, dt);
      at.thermometer.put(bulbAt(shownBulb, a));
    }
    o.thermometer.position.copy(at.thermometer.at);
    o.stopper.position.copy(at.thermometer.at);
    if (model.set.thermometer && at.thermometer.still) o.stopper.position.y = S.flask.y + S.rim;
    else o.stopper.position.y += S.thermometer.stopper;
    a.set(0, THERMOMETER.zero, 0);
    b.set(0, threadAt(model.reading), 0);
    o.thread.set(a, b, 0.0035);

    /* the condenser turns to its slope as it comes near */
    const d = at.condenser.at.distanceTo(S.condenser.at);
    const k = model.set.condenser ? 1 - smooth(0, 0.25, d) : 0;
    o.condenser.rotation.z = -S.slope * (at.condenser.held ? smooth(0.6, 0.1, d) : k);

    /* the hoses, the water in the jacket and the way it moves */
    for (const h of ['tap', 'drain'] as const) {
      const on = at[h].still ? model.hose[h] : null;
      o.ends[h].rotation.z += ((on ? (on === 'low' ? 0 : Math.PI) - S.slope : Math.PI / 2) - o.ends[h].rotation.z) * damp(12, dt);
      o.hoses[h].set(...(hoseLine(h, at[h].at, on ?? (at[h].at.y > S.flask.y + 0.1 ? 'high' : null), line) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]));
    }
    const wet = model.running && at.tap.still && at.drain.still;
    o.jacket.set(wet ? (model.cooled ? 1 : 0.22) : 0, dt);
    for (let i = 0; i < o.flow.count; i++) {
      if (!wet) {
        o.flow.set(i, 0, 0, 0, 0);
        continue;
      }
      const f = (time * (model.cooled ? 0.35 : 1.1) + i / o.flow.count) % 1;
      const w = i * 2.4;
      const t = model.cooled ? C.lowAt + (C.highAt - C.lowAt) * f : C.highAt + (C.lowAt - C.highAt) * f;
      const y = model.cooled ? Math.cos(w) * 0.026 : -0.03;
      o.flow.set(i, t, y, model.cooled ? Math.abs(Math.sin(w)) * 0.026 : 0.004, 0.0042);
    }
    o.flow.done();

    /* the salt water, its bubbles, and the steam */
    o.solution.setShare(model.water / DISTIL.water, 0.102);
    const top = o.solution.top;
    const busy = model.lit ? smooth(60, 100, model.liquid) : 0;
    for (let i = 0; i < o.bubbles.count; i++) {
      const f = (time * (0.9 + (i % 4) * 0.15) + i * 0.37) % 1;
      const w = i * 2.4 + Math.floor(time * 0.9 + i * 0.37);
      const q = 0.055 * Math.sqrt(((i * 7) % 11) / 11);
      const on = i / o.bubbles.count < busy;
      o.bubbles.set(i, Math.cos(w) * q, 0.014 + (top - 0.014) * f, Math.sin(w) * q, on ? 0.003 + 0.005 * f * busy : 0);
    }
    o.bubbles.done();
    const steam = model.boiling;
    for (let i = 0; i < o.steam.count; i++) {
      const f = (time * 0.42 + i / o.steam.count) % 1;
      // up the neck, along the side arm and into the condenser, where it fades as it condenses
      const rise = S.arm - top - 0.02;
      const wob = Math.sin(i * 5.1 + time * 2) * 0.008;
      if (f < 0.45) a.set(S.flask.x + Math.cos(i * 2.4) * 0.05 * (1 - f / 0.45) ** 2 + wob, S.flask.y + top + 0.02 + (rise * f) / 0.45, Math.sin(i * 2.4) * 0.03 * (1 - f / 0.45));
      else {
        const g = (f - 0.45) / 0.55;
        const t = -0.17 + g * 0.58;
        axis(t, 0, a);
      }
      o.steam.set(i, a.x, a.y, a.z + 0.004, 0.5 * Math.min(1, f * 8) * (1 - smooth(0.62, 1, f)));
    }
    o.steam.done(steam);

    /* drops: along the inner tube, then off the tip into the flask */
    const level = o.distillate.setShare(model.distilled / 72, 0.13);
    for (let i = 0; i < o.drops.count; i++) {
      const falling = i >= 9;
      const f = (time * (falling ? 1.7 : 0.4) + (falling ? i / 5 : i / 9)) % 1;
      if (falling) a.copy(S.tip).setY(S.tip.y - 0.004 - (S.tip.y - S.receiver.at.y - level) * f * f);
      else axis(0.2 + 0.54 * f, -0.007, a);
      o.drops.set(i, a.x, a.y, a.z, steam && model.distilled > 0.8 ? (falling ? (i < 12 ? 0.0058 : 0) : 0.0052) : 0, falling ? 1.3 : 0.8);
    }
    o.drops.done();

    if (!leverHeld) lever += ((model.lit ? 1 : 0) - lever) * damp(10, dt);
    o.lever.rotation.z = (lever * Math.PI) / 2;
    o.flame.set(model.lit ? 0.8 : 0, 1, dt, ctx.reducedMotion, 0.07);
    o.draw({ reading: model.reading, readings: model.readings, every: model.every, lit: model.lit, solved: model.solved, salt: DISTIL.salt, water: model.water, distilled: model.distilled });
  };

  const task = (): string => {
    switch (model.step) {
      case 'chips':
        return 'Boiling chips first, then close the flask.';
      case 'thermometer':
      case 'condenser':
      case 'receiver':
        return `Put the ${NAMES[model.step]} in its place.`;
      case 'hoses':
        return model.running ? 'The jacket does not fill. Change the hoses over.' : 'Which end of the condenser gets the tap water?';
      case 'heat':
        return 'Everything is ready. Light the burner.';
      case 'warm':
        return 'The salt water is heating up.';
      case 'boil':
        switch (model.zone) {
          case 'liquid':
            return 'Above 100 °C and still climbing: the bulb is in the salt water. Where should it be?';
          case 'splash':
            return 'Hot salt water splashes onto the bulb. It is still too low.';
          case 'above':
            return 'Too cool: the steam turns off into the side arm below the bulb.';
          default:
            return `A steady 100 °C. Collect ${DISTIL.goal} cm³ of distillate.`;
        }
      case 'low':
        return 'The gas is off: a flask must never boil dry. The thermometer was not right for long enough.';
      default:
        return `You have ${model.distilled.toFixed(0)} cm³ of pure water. All ${DISTIL.salt} g of the salt is still in the flask.`;
    }
  };
  const tags = new Map<string, THREE.Vector3>();
  const tag = (id: string, x: number, y: number, z: number, text: string, sub?: string): SimLabel => {
    let v = tags.get(id);
    if (!v) tags.set(id, (v = new THREE.Vector3()));
    return { id, position: bench.world(x, y, z, v), text, ...(sub ? { sub } : {}) };
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      set = rig.begin();
      register(set);
      bench.hands.start();
      pose(set, 0.001);
    },
    update(dt) {
      if (!set) return;
      time += dt;
      model.update(dt);
      set.screen.rise(dt);
      if (model.boiling && !wasBoiling) ctx.sound('hiss');
      wasBoiling = model.boiling;
      if (wasLit && !model.lit && !model.solved) ctx.sound('wrong');
      wasLit = model.lit;
      if (model.solved && !wasSolved) ctx.sound('bell');
      wasSolved = model.solved;
      bench.step(dt);
      pose(set, dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      switch (model.step) {
        case 'chips':
          return 'Drag the dish of boiling chips to the open mouth of the flask.';
        case 'thermometer':
          return 'Drag the thermometer to the top of the flask.';
        case 'condenser':
          return "Drag the condenser to the flask's side arm.";
        case 'receiver':
          return 'Drag the conical flask under the lower end of the condenser.';
        case 'hoses':
          return 'Drag the end of each hose onto one of the two side tubes of the condenser. The blue hose comes from the tap.';
        case 'heat':
          return 'Turn the yellow lever of the gas tap until it lies along the pipe.';
        case 'warm':
        case 'boil':
          return 'Slide the thermometer up or down in its stopper. Its bulb should measure the steam that goes into the condenser.';
        case 'low':
          return 'Fill the flask again. This time put the bulb beside the side arm before you light the burner.';
        default:
          return 'The water boiled off and condensed. The salt could not, so it stayed behind.';
      }
    },
    readout() {
      return [
        { label: 'Thermometer', value: model.readingText },
        { label: 'Distillate', value: `${model.distilled.toFixed(0)} cm³`, tone: model.solved ? ('ok' as const) : ('plain' as const) },
        { label: 'Your task', value: bench.note || task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      const hoses = model.step === 'hoses';
      return [
        { id: 'next', label: nextLabel(), disabled: hoses || ['warm', 'boil', 'done'].includes(model.step), run: next },
        { id: 'low', label: hoses ? 'Tap water in at the lower end' : 'Lower the thermometer', disabled: hoses ? false : !model.set.thermometer || model.solved || model.bulb <= DISTIL.stops[0] + 0.01, run: () => (model.step === 'hoses' ? connectBoth('low') : shift(-1)) },
        { id: 'high', label: hoses ? 'Tap water in at the upper end' : 'Raise the thermometer', disabled: hoses ? false : !model.set.thermometer || model.solved || model.bulb >= DISTIL.stops[DISTIL.stops.length - 1] - 0.01, run: () => (model.step === 'hoses' ? connectBoth('high') : shift(1)) },
      ];
    },
    labels(): SimLabel[] {
      if (!set) return [];
      const list: SimLabel[] = [];
      if (!model.set.chips) list.push(tag('chips', S.chips.home.x + 0.03, S.chips.home.y + 0.07, S.chips.home.z, 'Boiling chips'));
      if (!model.set.condenser && !at.condenser.held) list.push(tag('condenser', at.condenser.at.x + 0.4, at.condenser.at.y + 0.08, 0.24, 'Condenser'));
      if (model.step === 'hoses') {
        if (!model.hose.tap) list.push(tag('tap', at.tap.at.x - 0.1, at.tap.at.y + 0.05, at.tap.at.z, 'From the tap'));
        if (!model.hose.drain) list.push(tag('drain', at.drain.at.x + 0.13, at.drain.at.y + 0.07, at.drain.at.z, 'To the sink'));
      }
      if (model.solved) {
        list.push(tag('salt', S.flask.x - 0.2, S.flask.y + 0.12, 0, 'Salt water', `${DISTIL.salt} g of salt, still here`));
        list.push(tag('pure', S.receiver.at.x + 0.24, S.receiver.at.y + 0.08, 0, 'Distillate', 'pure water'));
      }
      return list;
    },
    stop() {
      bench.dispose();
      set = null;
      rig.end();
    },
  };
}
