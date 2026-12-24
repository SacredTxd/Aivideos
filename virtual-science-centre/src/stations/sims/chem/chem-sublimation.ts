// Sublimation bench: the student carries the funnel over the dish, which turns it upside down, pushes the cotton
// wool into its stem, turns the gas tap, slides the burner under the dish and away again to keep the heat gentle,
// lifts the funnel into its cradle when all is cool, and scrapes the crystals off with the spatula. The model
// (chem-sublimation.model.ts) holds the rules and the numbers; this file reads the hands and moves the exhibit.
// Every hand action has a button that does the same, and nothing needs a slider.
import * as THREE from 'three';
import { clamp, damp } from '../../../core/math';
import { SET as S, type SublimationRig, type SublimationSet } from '../../../world/exhibits/chem/chem-sublimation';
import { SUBLIME as F } from '../../data/chem/chem-sublimation';
import type { SimContext, SimLabel, StationSim } from '../types';
import { Bench, benchShot, Mover } from './bench';
import { SublimationModel, rateAt } from './chem-sublimation.model';

/** metres of scraping that take all the crystals off */
const STROKES = 1.5;
const TOP = rateAt(F.triple.t);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as SublimationRig;
  const model = new SublimationModel();
  const bench = new Bench(ctx, rig.root);
  const fitted = benchShot(ctx, 1.12);
  let set: SublimationSet | null = null;

  const at = {
    funnel: new Mover(S.funnel.home, 0.12),
    wool: new Mover(S.wool.home, 0.12),
    spatula: new Mover(S.spatula.home, 0.12),
  };
  type Leg = { to: THREE.Vector3; time: number; gone?: boolean };
  let blade: Leg[] = [];
  /** how far the funnel has turned from lying in its cradle (0) to standing upside down (1) */
  let turned = 0;
  let lever = 0;
  let leverHeld = false;
  let burnerX: number = S.burner.away;
  let aimX: number = S.burner.away;
  let slid = false;
  let wasSolved = false;
  let wasEmpty = false;
  let wasMolten = false;
  let wasLost = false;
  let wasStep = model.step;
  let lastNote = '';
  let violet = 0;
  let past = 0;

  /* ---------- the steps, by hand or by button ---------- */
  const cover = (): boolean => {
    const why = model.cover();
    if (why) return bench.refuse(why);
    at.funnel.send(S.funnel.on, 0.7);
    ctx.sound('click');
    return true;
  };
  const stemTop = (): THREE.Vector3 => S.funnel.on.clone().setY(S.funnel.on.y + S.stem - 0.012);
  const plug = (): boolean => {
    const why = model.plug();
    if (why) return bench.refuse(why);
    at.wool.send(stemTop(), 0.5);
    ctx.sound('click');
    return true;
  };
  const gas = (on: boolean): boolean => {
    const why = model.light(on);
    if (why) return bench.refuse(why);
    ctx.sound(on ? 'whoosh' : 'click');
    return true;
  };
  const slideTo = (x: number): void => {
    aimX = x;
    slid = true;
    ctx.sound('tick');
  };
  const lift = (): boolean => {
    const why = model.lift();
    if (why) return bench.refuse(why);
    at.funnel.send(S.funnel.home, 0.9);
    ctx.sound('click');
    return true;
  };
  const inMouth = (x: number, y: number): THREE.Vector3 => new THREE.Vector3(S.mouth.x + x, S.mouth.y + y, S.mouth.z - 0.03);
  const scrapeByButton = (): void => {
    if (blade.length || !at.spatula.still) return;
    blade = [inMouth(-0.05, 0.05), inMouth(0.06, -0.07), inMouth(-0.06, -0.05), inMouth(0.05, 0.06), inMouth(-0.02, -0.08), inMouth(0.03, 0.05)].map((to, i) => ({ to, time: i ? 0.28 : 0.45 }));
    blade.push({ to: S.spatula.home, time: 0.45 });
  };
  const again = (): void => {
    if (!model.again()) return;
    at.funnel.send(S.funnel.home, 0.7);
    at.wool.send(S.wool.home, 0.7);
    aimX = S.burner.away;
    ctx.sound('click');
    bench.say('A fresh mixture of sand and iodine is in the dish.', 6);
  };
  const next = (): void => {
    switch (model.step) {
      case 'cover':
        return void cover();
      case 'plug':
        return void plug();
      case 'light':
        return void gas(true);
      case 'heat':
        return slideTo(model.near > 0.5 ? S.burner.away : S.burner.under);
      case 'cool':
        if (model.lit) gas(false);
        return;
      case 'lift':
        return void lift();
      case 'scrape':
        return scrapeByButton();
      case 'lost':
        return again();
      default:
    }
  };
  const nextLabel = (): string => {
    switch (model.step) {
      case 'cover':
        return 'Put the funnel over the dish';
      case 'plug':
        return 'Close the stem with cotton wool';
      case 'light':
        return 'Light the burner';
      case 'heat':
        return model.near > 0.5 ? 'Move the burner away' : 'Slide the burner under the dish';
      case 'cool':
        return model.lit ? 'Turn the gas off' : 'Let it cool';
      case 'lift':
        return 'Lift the funnel off';
      case 'scrape':
        return 'Scrape the crystals onto the paper';
      case 'lost':
        return 'Start with a fresh mixture';
      default:
        return 'All done';
    }
  };

  /* ---------- what the hands can take hold of ---------- */
  const register = (o: SublimationSet): void => {
    bench.part<'dish' | 'cradle'>({
      object: o.funnel,
      mover: at.funnel,
      hint: () => model.step === 'cover' || model.step === 'lift',
      enabled: () => !model.lifted && model.step !== 'lost' && at.funnel.still,
      spots: () => [
        { id: 'dish', at: S.funnel.on, r: 0.3 },
        { id: 'cradle', at: S.funnel.home, r: 0.3 },
      ],
      drop(spot) {
        if (!model.covered) {
          if (!(spot === 'dish' && cover())) at.funnel.send(S.funnel.home);
        } else if (spot === 'dish' || !lift()) at.funnel.send(S.funnel.on, 0.4);
      },
      tap: () => void (model.covered ? lift() : cover()),
    });
    bench.part<'stem'>({
      object: o.wool,
      mover: at.wool,
      hint: () => model.step === 'plug',
      enabled: () => !model.plugged && !model.lifted,
      spots: () => [{ id: 'stem', at: stemTop(), r: 0.13 }],
      drop(spot) {
        if (!(spot && plug())) at.wool.send(S.wool.home);
      },
      tap: () => void plug(),
    });

    bench.handle({
      object: o.lever,
      enabled: () => !model.solved && !model.lost,
      onDrag(ray) {
        const p = bench.at(ray, S.gas.z);
        if (!p) return;
        leverHeld = true;
        lever = clamp(Math.atan2(p.x - S.gas.x, Math.max(0.001, p.y - S.gas.y)) / (Math.PI / 2), 0, 1);
      },
      onRelease() {
        if (!leverHeld) return;
        leverHeld = false;
        if (lever > 0.45 !== model.lit) gas(lever > 0.45);
      },
      onTap: () => void gas(!model.lit),
    }, () => model.step === 'light' || (model.step === 'cool' && model.lit));

    let grip = 0;
    bench.handle({
      object: o.burner,
      enabled: () => !model.solved && !model.lost,
      onGrab(ray) {
        grip = burnerX - (bench.at(ray, 0)?.x ?? burnerX);
      },
      onDrag(ray) {
        const p = bench.at(ray, 0);
        if (!p) return;
        burnerX = aimX = clamp(p.x + grip, S.burner.away, S.burner.under + 0.02);
        slid = true;
      },
      onTap: () => slideTo(model.near > 0.5 ? S.burner.away : S.burner.under),
    }, () => model.step === 'heat' && !slid);

    // the blade is worked inside the mouth of the funnel: every centimetre it moves there takes some crystals off
    const last = new THREE.Vector3();
    let inside = false;
    bench.part<never>({
      object: o.spatula,
      mover: at.spatula,
      hint: () => model.step === 'scrape',
      enabled: () => !blade.length && (model.step === 'scrape' || model.step === 'lift' || model.step === 'cool'),
      spots: () => [],
      carry(p) {
        const over = Math.hypot(p.x - S.mouth.x, p.y - S.mouth.y) < 0.17;
        if (over) {
          p.z = S.mouth.z - 0.03;
          if (inside && model.lifted) model.scrape(Math.hypot(p.x - last.x, p.y - last.y) / STROKES);
          else if (!inside && !model.lifted) bench.refuse(model.scrape(0) ?? '');
        }
        inside = over;
        last.copy(p);
      },
      drop() {
        inside = false;
        at.spatula.send(S.spatula.home, 0.45);
      },
      tap: () => (model.lifted ? scrapeByButton() : void bench.refuse(model.scrape(0) ?? '')),
    });
  };

  /* ---------- moving the exhibit ---------- */
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const d = new THREE.Vector3();
  const up = new THREE.Vector3();
  const floor = S.wool.home.y - 0.034;
  const pose = (o: SublimationSet, dt: number): void => {
    /* the funnel lies on its side in the cradle and turns upside down as it leaves it */
    const home = at.funnel.at.distanceTo(S.funnel.home);
    turned += ((home < 0.28 ? 0 : 1) - turned) * damp(9, dt);
    o.funnel.rotation.set(0, S.funnel.turn * (1 - turned), S.funnel.lying + (Math.PI - S.funnel.lying) * turned);
    // the wool goes wherever the funnel goes, once it is in the stem
    if (model.plugged && at.wool.still) {
      o.funnel.updateMatrix();
      o.wool.position.copy(up.set(0, -S.stem + 0.012, 0).applyMatrix4(o.funnel.matrix));
    }

    if (Math.abs(aimX - burnerX) > 1e-4) burnerX += clamp(aimX - burnerX, -0.9 * dt, 0.9 * dt);
    model.move(1 - Math.abs(burnerX - S.burner.under) / 0.2);
    o.burner.position.set(burnerX, floor, 0);
    a.set(S.gas.x + 0.06, S.gas.y, S.gas.z);
    b.set(S.gas.x + 0.2, S.gas.y - 0.02, S.gas.z + 0.02);
    d.set(burnerX - 0.07, floor + 0.034, 0.02);
    c.set(burnerX - 0.2, floor + 0.012, 0.06);
    o.hose.set(a, b, c, d);
    if (!leverHeld) lever += ((model.lit ? 1 : 0) - lever) * damp(10, dt);
    o.lever.rotation.z = (-lever * Math.PI) / 2;
    o.flame.set(model.lit ? 0.55 : 0, 1, dt, ctx.reducedMotion, 0.085);

    if (at.spatula.still && blade.length) {
      if (blade[0].gone) blade.shift();
      const leg = blade[0];
      if (leg) {
        leg.gone = true;
        at.spatula.send(leg.to, leg.time);
      }
    }
    if (blade.length > 1 && blade[0].time < 0.4) model.scrape((dt / (5 * 0.28)) * 1.05);
    const away = at.spatula.at.distanceTo(S.spatula.home) > 0.08;
    o.spatula.rotation.z += ((away ? S.spatula.work : S.spatula.lean) - o.spatula.rotation.z) * damp(12, dt);

    /* violet vapour: as much as leaves the dish, and what has not settled yet */
    violet += (clamp(1.8 * Math.sqrt(model.rate / TOP) - 0.45, 0, 1.3) - violet) * damp(model.rate > 0 ? 2.5 : 0.5, dt);
    past += ((model.molten && model.rate > 0 ? 1 : 0) - past) * damp(3, dt);
    o.mist(dt, Math.min(1, violet), past, ctx.reducedMotion);
    o.crystals(model.iodine / F.iodine, model.deposit / (F.iodine * (1 - F.stays)), model.scraped);

    const s = model.step;
    o.draw({
      phase: s === 'heat' || s === 'cool' || s === 'lost' ? 'heat' : s === 'cover' || s === 'plug' || s === 'light' ? 'start' : 'end',
      temp: model.temp,
      molten: model.molten,
      lost: model.lost,
      iodine: s === 'done' ? model.collected : model.deposit,
      say:
        s === 'lost'
          ? 'Too much vapour got past the cotton wool.'
          : s === 'heat'
            ? model.molten
              ? 'Over 114 °C the iodine melts. Move the burner away.'
              : model.temp < F.gentle[0]
                ? 'Warm it gently. Iodine melts at 114 °C.'
                : 'Solid turns into vapour, and vapour into solid.'
            : s === 'cool'
              ? 'All the iodine has left the sand.'
              : s === 'cover' || s === 'plug' || s === 'light'
                ? 'Both are solids. Only the iodine sublimes.'
                : s === 'done'
                  ? 'A little iodine stayed in the air.'
                  : 'The crystals are on the glass. The sand is in the dish.',
    });
  };

  const task = (): string => {
    switch (model.step) {
      case 'cover':
        return 'Put the funnel upside down over the dish.';
      case 'plug':
        return 'Close the stem of the funnel with the cotton wool.';
      case 'light':
        return 'Turn the gas tap to light the burner.';
      case 'heat':
        if (model.molten) return 'Too hot. The iodine melts and vapour gets out at the top. Move the burner away.';
        if (model.near > 0.3) return model.temp > 100 && model.near > 0.7 ? 'Hot enough. Move the burner away for a moment.' : 'Watch the temperature and the cold glass above.';
        return model.temp < 90 ? 'Slide the burner under the dish.' : 'Violet vapour rises and settles on the cold glass.';
      case 'cool':
        return model.lit ? 'No violet vapour is left. Turn the gas off.' : 'Let the dish and the funnel cool before you touch them.';
      case 'lift':
        return 'Lift the funnel off and lay it in its cradle.';
      case 'scrape':
        return 'Scrape the crystals onto the paper.';
      case 'lost':
        return 'Too much iodine vapour got out. Start with a fresh mixture and heat more gently.';
      default:
        return `${model.collected.toFixed(2)} g of iodine is on the paper, and 4.50 g of sand is in the dish.`;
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
      model.update(dt);
      set.screen.rise(dt);
      if (model.empty && !wasEmpty && !model.lost) ctx.sound('bell');
      wasEmpty = model.empty;
      if (model.molten && !wasMolten) ctx.sound('wrong');
      wasMolten = model.molten;
      if (model.lost && !wasLost) {
        ctx.sound('wrong');
        model.light(false);
        aimX = S.burner.away;
      }
      wasLost = model.lost;
      const step = model.step;
      // a line said about the last step goes when the next one begins
      if (step !== wasStep && bench.note === lastNote) bench.say('', 0);
      lastNote = bench.note;
      wasStep = step;
      if (model.solved && !wasSolved) {
        ctx.sound('bell');
        bench.say('', 0);
      }
      wasSolved = model.solved;
      bench.step(dt);
      pose(set, dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      switch (model.step) {
        case 'cover':
          return 'Drag the funnel from its cradle to the dish.';
        case 'plug':
          return 'Drag the cotton wool to the top of the stem.';
        case 'light':
          return 'Turn the yellow lever of the gas tap until it lies along the pipe.';
        case 'heat':
          return 'Drag the burner under the dish and away again. Keep the temperature in the green range.';
        case 'cool':
          return model.lit ? 'Turn the yellow lever upright again.' : 'It cools by itself.';
        case 'lift':
          return 'Drag the funnel to its cradle on the right.';
        case 'scrape':
          return 'Drag the spatula to and fro inside the funnel.';
        case 'lost':
          return 'Press the button to start with a fresh mixture.';
        default:
          return 'Two solids, separated because only one of them sublimes.';
      }
    },
    readout() {
      const s = model.step;
      return [
        { label: 'Temperature in the dish', value: `${model.temp.toFixed(0)} °C${model.molten ? ', the iodine is melting' : ''}` },
        { label: 'Iodine', value: s === 'scrape' || s === 'done' ? `${model.collected.toFixed(2)} g on the paper` : `${model.iodine.toFixed(2)} g in the sand, ${model.deposit.toFixed(2)} g on the glass`, tone: model.solved ? ('ok' as const) : ('plain' as const) },
        { label: 'Your task', value: bench.note || task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      const s = model.step;
      return [
        { id: 'next', label: nextLabel(), disabled: s === 'done' || (s === 'cool' && !model.lit) || (s === 'scrape' && blade.length > 0), run: next },
        // the panel makes its buttons once, so this one is there from the start
        { id: 'gas', label: 'Turn the gas off', disabled: s !== 'heat', run: () => void gas(false) },
      ];
    },
    labels(): SimLabel[] {
      if (!set) return [];
      const list: SimLabel[] = [];
      const s = model.step;
      if (s === 'cover' && at.funnel.still) list.push(tag('mix', S.dish.x, S.dish.y + 0.17, 0.1, 'Sand and iodine'));
      if (s === 'plug' && at.wool.still) list.push(tag('wool', S.wool.home.x, S.wool.home.y + 0.1, S.wool.home.z, 'Cotton wool'));
      if (s === 'light') list.push(tag('gas', S.gas.x + 0.02, S.gas.y + 0.13, S.gas.z, 'Gas tap'));
      if (s === 'done') {
        list.push(tag('iodine', S.paper.x - 0.02, S.paper.y + 0.1, S.paper.z + 0.1, 'Iodine', `${model.collected.toFixed(2)} g`));
        list.push(tag('sand', S.dish.x, S.dish.y + 0.15, 0.1, 'Sand', '4.50 g'));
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
