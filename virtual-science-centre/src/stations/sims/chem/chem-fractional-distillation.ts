// Fractional distillation bench: the student carries the column, the thermometer and the condenser to their places,
// turns the gas tap and the collar of the burner's air hole by hand to keep the top of the column at 78 °C, and
// changes the flask when the temperature begins to rise. The model (chem-fractional-distillation.model.ts) holds the
// rules and the numbers; this file reads the hands and moves the exhibit. Every hand action has a button that does
// the same, and nothing needs a slider.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../../../core/math';
import { COLLAR_SHUT, COLUMN, CONDENSER, THERMOMETER, hang, threadAt } from '../../../world/chem/glassware';
import { SET as S, type FractionsRig, type FractionsSet } from '../../../world/exhibits/chem/chem-fractional-distillation';
import { FRACTIONS } from '../../data/chem/chem-fractional-distillation';
import type { SimContext, SimLabel, StationSim } from '../types';
import { Bench, benchShot, Mover, type Spot } from './bench';
import { FractionsModel, type Part, type Place } from './chem-fractional-distillation.model';

const SPOTS: Record<Place, Spot<Place>> = {
  rim: { id: 'rim', at: S.column.at, r: 0.17 },
  head: { id: 'head', at: S.head, r: 0.17 },
  arm: { id: 'arm', at: S.condenser.at, r: 0.17 },
  under: { id: 'under', at: new THREE.Vector3(S.first.at.x, S.first.at.y + 0.14, 0), r: 0.18 },
};
const BELONGS: Record<Part, Place> = { column: 'rim', thermometer: 'head', condenser: 'arm' };
const STEP = 0.1;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FractionsRig;
  const model = new FractionsModel();
  const bench = new Bench(ctx, rig.root);
  const fitted = benchShot(ctx, 1.2);
  let set: FractionsSet | null = null;
  let time = 0;

  const at = {
    column: new Mover(S.column.home, 0.1),
    thermometer: new Mover(S.thermometer.home, 0.12),
    condenser: new Mover(S.condenser.home, 0.1),
    first: new Mover(S.first.at),
    second: new Mover(S.second.home),
  };
  const place: Record<Part, THREE.Vector3> = { column: S.column.at, thermometer: S.thermometer.at, condenser: S.condenser.at };
  let lever = 0;
  let leverHeld = false;
  let collar = 0;
  let collarHeld = false;
  let wasLit = false;
  let wasBoiling = false;
  let wasSpoiled = false;
  let wasSolved = false;
  let wasStep = model.step;

  /* ---------- the steps, by hand or by button ---------- */
  const install = (part: Part, where: Place = BELONGS[part]): boolean => {
    const why = model.put(part, where);
    if (why) return bench.refuse(why);
    at[part].send(place[part], 0.6);
    ctx.sound('click');
    if (part === 'condenser') bench.say('The condenser is on, with cold water going in at its lower end.', 5);
    return true;
  };
  const setGas = (to: number): boolean => {
    const why = model.setGas(to);
    return why ? bench.refuse(why) : true;
  };
  const change = (): boolean => {
    const why = model.change();
    if (why) return bench.refuse(why);
    at.first.send(S.first.done, 0.6);
    at.second.send(S.second.at, 0.7);
    ctx.sound('click');
    bench.say('The first flask has the ethanol. Water needs more heat to reach the top, so turn the gas up.', 8);
    return true;
  };
  const again = (): void => {
    if (!model.again()) return;
    at.first.send(S.first.at);
    at.second.send(S.second.home);
    ctx.sound('splash');
    bench.say('Everything is back in the round flask. Use a smaller flame, or change the flask sooner.', 7);
  };
  const next = (): void => {
    const s = model.step;
    if (s === 'column' || s === 'thermometer' || s === 'condenser') install(s);
    else if (s === 'spoiled') again();
    else change();
  };
  const nextLabel = (): string => {
    switch (model.step) {
      case 'column':
        return 'Put the column on the flask';
      case 'thermometer':
        return 'Put in the thermometer';
      case 'condenser':
        return 'Fit the condenser';
      case 'spoiled':
        return 'Pour it back and try again';
      case 'done':
        return 'All done';
      default:
        return 'Change the flask';
    }
  };
  const gasBy = (d: number): void => {
    if (setGas(Math.round((model.gas + d) / STEP) * STEP)) ctx.sound('tick');
  };
  const flipAir = (): void => {
    model.setAir(model.air > 0.5 ? 0 : 1);
    ctx.sound('tick');
  };

  /* ---------- what the hands can take hold of ---------- */
  const register = (o: FractionsSet): void => {
    const all = Object.values(SPOTS);
    const carry = (part: Part, object: THREE.Object3D, home: THREE.Vector3, tip: THREE.Vector3, hint: () => boolean) =>
      bench.part<Place>({
        object,
        mover: at[part],
        hint,
        enabled: () => !model.set[part],
        tip,
        spots: () => all.map((s) => (s.id === BELONGS[part] ? { ...s, r: s.r * 1.4 } : s)),
        drop(spot) {
          if (!spot || !install(part, spot)) at[part].send(home);
        },
        tap: () => void install(part),
      });
    carry('column', o.column, S.column.home, new THREE.Vector3(0, 0, 0), () => model.step === 'column');
    carry('thermometer', o.thermometer, S.thermometer.home, new THREE.Vector3(0, 0.08, 0), () => model.step === 'thermometer');
    carry('condenser', o.condenser, S.condenser.home, new THREE.Vector3(0, 0, 0), () => model.step === 'condenser');

    for (const i of [0, 1] as const) {
      const key = i ? 'second' : 'first';
      bench.part<'under' | 'away'>({
        object: o.flasks[i],
        mover: at[key],
        hint: () => i === 1 && model.step === 'change',
        enabled: () => model.under === 0 && !model.solved && (i === 1 ? model.set.condenser : model.spoiled),
        tip: new THREE.Vector3(0, 0.14, 0),
        spots: () => [i ? { id: 'under' as const, at: SPOTS.under.at, r: 0.26 } : { id: 'away' as const, at: new THREE.Vector3(S.flask.x, S.flask.y + 0.3, 0), r: 0.35 }],
        drop(spot) {
          if (spot === 'away') again();
          else if (!(spot === 'under' && change())) at[key].send(i ? S.second.home : S.first.at);
        },
        tap: () => void (i ? change() : again()),
      });
    }

    // the lever goes over to the left and down; it turns slower than the hand moves, so that a small flame can be set
    const held = new THREE.Vector3();
    let gasFrom = 0;
    bench.handle(
      {
        object: o.lever,
        enabled: () => !model.solved && !model.spoiled,
        onGrab(ray) {
          const p = bench.at(ray, S.gas.z);
          if (p) held.copy(p);
          gasFrom = model.gas;
        },
        onDrag(ray) {
          const p = bench.at(ray, S.gas.z);
          if (!p) return;
          const to = clamp(gasFrom + (held.x - p.x + held.y - p.y) / 0.22, 0, 1);
          leverHeld = true;
          // while something is missing the lever will not stay open: the reason is given once, on letting go
          if (model.lit || !model.setGas(to)) lever = to;
          else lever = Math.min(to, 0.12);
          if (model.lit) model.setGas(to);
        },
        onRelease() {
          if (!leverHeld) return;
          leverHeld = false;
          if (!model.lit && lever > 0.05) setGas(lever);
        },
        onTap: () => gasBy(STEP),
      },
      () => model.step === 'light' || (model.lit && model.heat < FRACTIONS.heat.low && model.air > 0.5),
    );
    let from = 0;
    let start = 0;
    bench.handle(
      {
        object: o.collar,
        enabled: () => !model.solved && !model.spoiled && model.set.condenser,
        onGrab(ray) {
          from = bench.at(ray, 0.02)?.x ?? 0;
          start = model.air;
        },
        onDrag(ray) {
          const p = bench.at(ray, 0.02);
          if (!p) return;
          collarHeld = true;
          model.setAir(start + (p.x - from) / 0.1);
        },
        onRelease() {
          if (collarHeld) model.setAir(model.air > 0.7 ? 1 : model.air < 0.3 ? 0 : model.air);
          collarHeld = false;
        },
        onTap: flipAir,
      },
      () => model.lit && model.air < 0.5,
    );
  };

  /* ---------- moving the exhibit ---------- */
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const C = CONDENSER;
  const axis = (t: number, y: number, out: THREE.Vector3): THREE.Vector3 => {
    const [dx, dy] = hang(S.slope, t, y);
    return out.set(S.condenser.at.x + dx, S.condenser.at.y + dy, 0);
  };
  const near = (m: Mover, there: THREE.Vector3, r: number): number => smooth(r, 0, Math.hypot(m.at.x - there.x, m.at.y - there.y));

  const pose = (o: FractionsSet, dt: number): void => {
    /* the parts turn upright, or to their slope, as they come near their places */
    o.column.rotation.z = (-Math.PI / 2) * (1 - (model.set.column ? near(at.column, S.column.at, 0.5) : at.column.held ? near(at.column, S.column.at, 0.5) : 0));
    o.condenser.rotation.z = -S.slope * (model.set.condenser || at.condenser.held ? near(at.condenser, S.condenser.at, 0.4) : 0);
    o.stopper.position.copy(at.thermometer.at);
    o.stopper.position.y += model.set.thermometer && at.thermometer.still ? COLUMN.rim - COLUMN.arm : S.thermometer.stopper;
    a.set(0, THERMOMETER.zero * S.thermometer.size, 0);
    b.set(0, threadAt(model.top) * S.thermometer.size, 0);
    o.thread.set(a, b, 0.0038);
    const ready = model.set.condenser && at.condenser.still;
    o.hoses.tap.mesh.visible = o.hoses.drain.mesh.visible = ready;

    /* the burner */
    if (!leverHeld) lever += (model.gas - lever) * damp(12, dt);
    o.lever.rotation.z = (lever * Math.PI) / 2;
    collar += (model.air - collar) * damp(collarHeld ? 40 : 10, dt);
    o.collar.rotation.y = COLLAR_SHUT * (1 - collar);
    o.flame.set(model.gas, model.air, dt, ctx.reducedMotion, 0.066);

    /* the water in the condenser */
    o.jacket.set(ready ? 1 : 0, dt);
    for (let i = 0; i < o.flow.count; i++) {
      const f = (time * 0.35 + i / o.flow.count) % 1;
      const w = i * 2.4;
      o.flow.set(i, C.lowAt + (C.highAt - C.lowAt) * f, Math.cos(w) * 0.026, Math.abs(Math.sin(w)) * 0.026, ready ? 0.0042 : 0);
    }
    o.flow.done();

    /* the mixture and its bubbles */
    const inside = model.left.ethanol + model.left.water;
    o.mixture.setShare(inside / (FRACTIONS.ethanol + FRACTIONS.water), 0.102);
    const top = o.mixture.top;
    const busy = model.lit ? smooth(50, FRACTIONS.flaskBoils, model.liquid) * (0.35 + 0.65 * model.heat) : 0;
    for (let i = 0; i < o.bubbles.count; i++) {
      const f = (time * (0.9 + (i % 4) * 0.15) + i * 0.37) % 1;
      const w = i * 2.4 + Math.floor(time * 0.9 + i * 0.37);
      const q = 0.055 * Math.sqrt(((i * 7) % 11) / 11);
      o.bubbles.set(i, Math.cos(w) * q, 0.014 + (top - 0.014) * f, Math.sin(w) * q, i / o.bubbles.count < busy ? 0.003 + 0.005 * f : 0);
    }
    o.bubbles.done();

    /* vapour: up the column as far as it has climbed, and on into the condenser once it gets through */
    const base = S.column.at.y;
    const tall = COLUMN.arm;
    const through = model.rate > 0;
    const main = 38;
    for (let i = 0; i < o.vapour.count; i++) {
      if (i < main) {
        const f = (time * 0.22 + i / main) % 1;
        const y = f * 1.12 - 0.12;
        const on = model.boiling && y < model.front;
        const wide = y < 0.05 ? 0.02 : y > 0.82 ? 0.012 : 0.03;
        o.vapour.set(i, S.flask.x + Math.sin(i * 5.3 + time) * wide, base + y * tall, 0.02, on ? 0.55 * smooth(0, 0.1, model.front - y + 0.02) : 0);
      } else {
        const f = (time * 0.45 + (i - main) / (o.vapour.count - main)) % 1;
        axis(-0.17 + f * 0.6, 0, a);
        o.vapour.set(i, a.x, a.y, 0.004, through ? 0.5 * (1 - smooth(0.55, 1, f)) * Math.min(1, model.rate) : 0);
      }
    }
    o.vapour.done(model.boiling);

    /* what condenses on the beads runs back down the column */
    for (let i = 0; i < o.reflux.count; i++) {
      const f = (time * (0.3 + (i % 3) * 0.07) + i * 0.39) % 1;
      const y = COLUMN.from + (COLUMN.to - COLUMN.from) * (1 - f);
      const w = i * 2.4;
      const on = model.boiling && y / tall < model.front;
      o.reflux.set(i, S.flask.x + Math.cos(w) * 0.036, base + y, Math.abs(Math.sin(w)) * 0.036, on ? 0.0048 : 0, 1.4);
    }
    o.reflux.done();

    /* the two flasks and the drops that fall into them */
    const levels = model.flasks.map((c, i) => o.fills[i].setShare((c.ethanol + c.water) / 72, 0.13));
    const catching = model.under ? at.second : at.first;
    for (let i = 0; i < o.drops.count; i++) {
      const falling = i >= 9;
      const f = (time * (falling ? 1.5 : 0.4) + (falling ? i / 5 : i / 9)) % 1;
      if (falling) a.copy(S.tip).setY(S.tip.y - 0.004 - (S.tip.y - catching.at.y - levels[model.under]) * f * f);
      else axis(0.2 + 0.54 * f, -0.007, a);
      const some = falling ? i < 10 + model.rate * 2 && catching.still : i < 3 + model.rate * 4;
      o.drops.set(i, a.x, a.y, a.z, through && some ? 0.0055 : 0, falling ? 1.3 : 0.8);
    }
    o.drops.done();

    o.draw({ reading: model.top, readings: model.readings, every: model.every, done: model.solved ? { first: model.share(0), second: model.share(1) } : null });
  };

  const task = (): string => {
    const h = FRACTIONS.heat;
    switch (model.step) {
      case 'column':
        return 'Stand the column of glass beads on the round flask.';
      case 'thermometer':
        return 'Put the thermometer in at the top of the column.';
      case 'condenser':
        return "Fit the condenser to the column's side arm.";
      case 'light':
        return 'The air hole is shut. Open the gas tap to light the burner.';
      case 'warm':
        if (model.air < 0.5) return 'A yellow flame is cooler and leaves soot. Open the air hole.';
        if (model.heat < h.low) return 'The flame is too low. The vapour condenses in the column and runs back.';
        return model.boiling ? 'The vapour is climbing the column.' : 'The mixture is heating up.';
      case 'ethanol':
        if (model.heat < h.low) return model.lit ? 'No vapour reaches the top now. Turn the gas up a little.' : 'The burner is out. Light it again.';
        if (model.heat > h.high && model.left.ethanol > FRACTIONS.tail) return 'Above 78 °C: water vapour is reaching the top too. Turn the gas down.';
        return model.left.ethanol > FRACTIONS.nearly ? 'A steady 78 °C. Ethanol is distilling over.' : 'The ethanol has almost run out. Watch the temperature.';
      case 'change':
        return 'The temperature is rising: water is on its way. Change the flask.';
      case 'water':
        return model.heat < h.low ? 'The flame is too low for the water to reach the top.' : `Collect ${FRACTIONS.second} cm³ of the second liquid. What temperature does it settle at?`;
      case 'spoiled':
        return 'Too much water has come over into the first flask. Pour it back and start again.';
      default:
        return 'Two flat parts on the graph: 78 °C for ethanol and 100 °C for water.';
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
      if (model.lit && !wasLit) ctx.sound('whoosh');
      wasLit = model.lit;
      if (model.boiling && !wasBoiling) ctx.sound('hiss');
      wasBoiling = model.boiling;
      if (model.spoiled && !wasSpoiled) ctx.sound('wrong');
      wasSpoiled = model.spoiled;
      if (model.step === 'change' && wasStep !== 'change') ctx.sound('ping');
      wasStep = model.step;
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
        case 'column':
          return 'Drag the column onto the neck of the round flask.';
        case 'thermometer':
          return 'Drag the thermometer to the top of the column.';
        case 'condenser':
          return 'Drag the condenser to the side arm at the top of the column.';
        case 'light':
          return 'Turn the yellow lever of the gas tap a little towards the pipe.';
        case 'change':
          return 'Drag the empty conical flask under the condenser.';
        case 'spoiled':
          return 'Drag the flask back to the round flask, or press the button.';
        case 'done':
          return 'Ethanol has the lower boiling point, so it came over first.';
        default:
          return 'Turn the lever for more or less gas. Turn the collar at the foot of the burner to open or shut the air hole.';
      }
    },
    readout() {
      return [
        { label: 'Top of the column', value: model.topText },
        { label: model.under ? 'Second flask' : 'First flask', value: model.flaskText(model.under) },
        { label: 'Your task', value: bench.note || task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      const s = model.step;
      const ready = model.set.condenser && !model.solved && !model.spoiled;
      return [
        { id: 'next', label: nextLabel(), disabled: !['column', 'thermometer', 'condenser', 'change', 'spoiled'].includes(s), run: next },
        { id: 'less', label: 'Less gas', disabled: !ready || !model.lit, run: () => gasBy(-STEP) },
        { id: 'more', label: model.lit ? 'More gas' : 'Light the burner', disabled: !ready || model.gas >= 0.99, run: () => gasBy(STEP) },
        { id: 'air', label: model.air > 0.5 ? 'Shut the air hole' : 'Open the air hole', disabled: !ready, run: flipAir },
      ];
    },
    labels(): SimLabel[] {
      if (!set) return [];
      const list: SimLabel[] = [];
      if (model.step === 'column') list.push(tag('mixture', S.flask.x, S.flask.y + 0.32, 0, 'Ethanol and water', '40 cm³ and 60 cm³'));
      if (model.step === 'column' && !at.column.held) list.push(tag('column', S.column.home.x + 0.24, S.column.home.y + 0.06, S.column.home.z, 'Column', 'glass beads'));
      if (model.lit && !model.solved && !model.spoiled) list.push(tag('gas', S.gas.x + 0.02, S.gas.y + 0.09, S.gas.z, `Gas ${Math.round(model.gas * 100)}% open`, model.flameText));
      if (model.solved || model.under === 1) {
        list.push(tag('one', S.first.done.x, S.first.done.y + 0.29, S.first.done.z, 'First flask', 'ethanol'));
        list.push(tag('two', S.first.at.x - 0.17, S.first.at.y + 0.06, 0, 'Second flask', 'mostly water'));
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
