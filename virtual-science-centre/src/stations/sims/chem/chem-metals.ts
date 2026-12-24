// Metals bench: the student drops the four strips into the acid, pushes the bung of the delivery tube into a tube to
// collect its gas over water, lifts the full tube over the lighted splint, hangs the name cards on the order board,
// and then puts clean strips into two other salt solutions. The model (chem-metals.model.ts) holds the rules and the
// numbers; this file reads the hands and moves the exhibit. Every hand action has a button that does the same, and
// nothing needs a slider.
import * as THREE from 'three';
import { smooth } from '../../../core/math';
import { BENCH, type Fill } from '../../../world/chem/glassware';
import { ACID, BLUE, BUNG_OUT, HOSE_END, METAL_LIST, PALE_GREEN, SET as S, gasHeight, type MetalsRig, type MetalsSet } from '../../../world/exhibits/chem/chem-metals';
import { METALS, type Metal } from '../../data/chem/chem-metals';
import type { SimContext, SimLabel, StationSim } from '../types';
import { Bench, benchShot, Mover, type Spot } from './bench';
import { FRESH, MetalsModel, REFILL, displaces, reactsWithAcid } from './chem-metals.model';

/** seconds the tubes take to be rinsed and filled again */
const REFILLING = 1.6;
/** seconds the tube of gas is held over the splint before it goes back */
const HELD = 1.1;
/** how a strip leans in its tube, in radians */
const LEAN = [0.09, -0.08, 0.07, -0.1];
/** bubbles drawn in a tube, by metal, and their size in metres */
const FIZZ: Record<Metal, { n: number; size: number; speed: number }> = { magnesium: { n: 62, size: 0.0056, speed: 1.05 }, zinc: { n: 26, size: 0.0048, speed: 0.8 }, iron: { n: 7, size: 0.004, speed: 0.55 }, copper: { n: 0, size: 0, speed: 0 } };
type Tube = '0' | '1' | '2' | '3';
/** an even spread that looks like chance: the same number for the same bubble every time */
const chance = (j: number, k: number): number => {
  const x = Math.sin(j * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as MetalsRig;
  const model = new MetalsModel();
  const bench = new Bench(ctx, rig.root);
  const fitted = benchShot(ctx, 1.12);
  let set: MetalsSet | null = null;
  let time = 0;
  /** seconds since the tubes began to be refilled, or -1 */
  let refill = -1;
  /** seconds since the gas reached the splint, or -1 */
  let hold = -1;
  let flash = -1;
  let wasSolved = false;
  let wasTimed = false;

  const at = {
    strips: S.strips.map((p) => new Mover(p, 0.02)),
    fresh: S.fresh.map((p) => new Mover(p, 0.02)),
    cards: METAL_LIST.map(() => new Mover(new THREE.Vector3(0, BENCH + 0.3, S.card.z), 0.03)),
    bung: new Mover(S.bung.home, 0.06),
    collect: new Mover(S.collect.home, 0.04),
  };
  /** where a part goes on to once its first hop is over */
  const onward = new Map<Mover, { to: THREE.Vector3; seconds: number; then?: () => void }>();
  const via = (m: Mover, first: THREE.Vector3, to: THREE.Vector3, seconds = 0.3, then?: () => void): void => {
    m.send(first, 0.35);
    onward.set(m, { to, seconds, then });
  };
  const eye = new THREE.Vector3();
  /** the point of the upright plane at z that covers p, seen from the camera */
  const covers = (p: THREE.Vector3, z: number): THREE.Vector3 => {
    rig.root.worldToLocal(eye.copy(ctx.camera.position));
    return p.clone().sub(eye).multiplyScalar((z - eye.z) / (p.z - eye.z)).add(eye);
  };

  const mouth = (i: number) => new THREE.Vector3(S.tubes[i].x, S.tubes[i].y + 0.42, 0);
  const inside = (i: number) => new THREE.Vector3(S.tubes[i].x, S.tubes[i].y + 0.014, 0);
  const onRack = (i: number) => new THREE.Vector3(S.tubes[i].x, S.card.y, S.card.z);
  const joinedAt = (i: number) => new THREE.Vector3(S.tubes[i].x, S.tubes[i].y + S.bung.up, 0);

  /* ---------- the steps, by hand or by button ---------- */
  const drop = (metal: Metal, tube: number): boolean => {
    const why = model.drop(metal, tube);
    if (why) return bench.refuse(why);
    const k = METAL_LIST.indexOf(metal);
    via(at.strips[k], mouth(tube), inside(tube), 0.3, () => ctx.sound(reactsWithAcid(metal) ? 'hiss' : 'tick'));
    at.cards[k].put(onRack(tube));
    return true;
  };
  const join = (tube: number): boolean => {
    const why = model.join(tube);
    if (why) return bench.refuse(why);
    at.bung.send(joinedAt(tube), 0.45);
    at.collect.send(S.collect.home, 0.3);
    wasTimed = false;
    ctx.sound('click');
    return true;
  };
  const test = (): boolean => {
    if (hold >= 0) return false;
    const why = model.whyNoTest();
    if (why) return bench.refuse(why);
    at.collect.send(new THREE.Vector3(S.splint.x, S.splint.y + 0.035, 0), 0.6);
    hold = 0;
    return true;
  };
  const hang = (metal: Metal, slot: number): void => {
    const before = [...model.slots];
    const why = model.rank(metal, slot);
    ctx.sound('click');
    model.slots.forEach((m, i) => {
      if (m && (before[i] !== m || m === metal)) at.cards[METAL_LIST.indexOf(m)].send(S.slots[i], 0.3);
    });
    // a card that has lost its place goes back to its tube
    for (const m of before) if (m && !model.slots.includes(m)) home(m);
    if (why) bench.refuse(why);
    else if (model.ranked) {
      ctx.sound('right');
      bench.say('Right. Copper is last: it is below hydrogen, so it does not react with this acid.', 7);
    }
  };
  const home = (metal: Metal): void => {
    model.unrank(metal);
    const tube = model.acid.indexOf(metal);
    if (tube >= 0) at.cards[METAL_LIST.indexOf(metal)].send(onRack(tube), 0.35);
  };
  const change = (): void => {
    const why = model.change();
    if (why) return void bench.refuse(why);
    refill = 0;
    bench.say('');
    at.bung.send(S.bung.home, 0.5);
    ctx.sound('splash');
  };
  const dip = (k: number, tube: number): boolean => {
    if (refill >= 0) return false;
    const why = model.dip(k, tube);
    if (why) return bench.refuse(why);
    via(at.fresh[k], mouth(tube), inside(tube), 0.3, () => ctx.sound('tick'));
    return true;
  };
  const byMetal = (metal: Metal): void => {
    switch (model.step) {
      case 'drop': {
        const free = model.acid.indexOf(null);
        return void drop(metal, free);
      }
      case 'join':
      case 'collect':
      case 'test':
        return void join(model.acid.indexOf(metal));
      case 'rank': {
        if (model.slots.includes(metal)) return home(metal);
        return hang(metal, model.slots.indexOf(null));
      }
      case 'dip': {
        const k = FRESH.findIndex((m, i) => m === metal && !model.dips.some((d) => d?.strip === i));
        if (k >= 0) dip(k, model.tubeFor(k));
        return;
      }
      default:
    }
  };
  const metalOff = (metal: Metal): boolean => {
    switch (model.step) {
      case 'drop':
        return model.acid.includes(metal);
      case 'join':
      case 'collect':
      case 'test':
        return hold >= 0;
      case 'rank':
        return false;
      case 'dip':
        return refill >= 0 || !FRESH.some((m, i) => m === metal && !model.dips.some((d) => d?.strip === i));
      default:
        return true;
    }
  };
  const verb = (metal: Metal): string => {
    switch (model.step) {
      case 'drop':
        return `Drop ${metal}`;
      case 'join':
      case 'collect':
      case 'test':
        return `${cap(metal)} tube`;
      case 'rank':
        return `${model.slots.includes(metal) ? 'Take' : 'Hang'} ${metal}`;
      default:
        return model.changed ? `Dip ${metal}` : cap(metal);
    }
  };

  /* ---------- what the hands can take hold of ---------- */
  const register = (o: MetalsSet): void => {
    const tubes = (y: number, r = 0.11): Spot<Tube>[] => S.tubes.map((p, i) => ({ id: String(i) as Tube, at: new THREE.Vector3(p.x, p.y + y, 0), r }));
    METAL_LIST.forEach((metal, k) => {
      bench.part<Tube>({
        object: o.strips[k],
        mover: at.strips[k],
        hint: () => model.step === 'drop' && k === model.acid.filter(Boolean).length,
        enabled: () => !model.changed && !model.acid.includes(metal),
        tip: new THREE.Vector3(0, 0.05, 0),
        spots: () => tubes(0.36, 0.17),
        drop(spot) {
          if (!spot || !drop(metal, Number(spot))) at.strips[k].send(S.strips[k]);
        },
        tap: () => void drop(metal, model.acid.indexOf(null)),
      });
      bench.part<Tube>({
        object: o.cards[k],
        mover: at.cards[k],
        hint: () => model.step === 'rank' && !model.slots.includes(metal) && METAL_LIST.findIndex((m) => !model.slots.includes(m)) === k,
        enabled: () => !model.changed && !model.ranked && model.acid.every(Boolean),
        spots: () => S.slots.map((p, i) => ({ id: String(i) as Tube, at: covers(p, at.cards[k].at.z), r: 0.13 })),
        drop(spot) {
          if (spot) hang(metal, Number(spot));
          else home(metal);
        },
        tap: () => (model.slots.includes(metal) ? home(metal) : hang(metal, Math.max(0, model.slots.indexOf(null)))),
      });
    });
    FRESH.forEach((_, k) => {
      bench.part<Tube>({
        object: o.fresh[k].object,
        mover: at.fresh[k],
        hint: () => model.step === 'dip' && refill < 0 && k === FRESH.findIndex((__, i) => !model.dips.some((d) => d?.strip === i)),
        enabled: () => model.changed && refill < 0 && !model.dips.some((d) => d?.strip === k),
        tip: new THREE.Vector3(0, 0.05, 0),
        spots: () => tubes(0.36, 0.17),
        drop(spot) {
          if (!spot || !dip(k, Number(spot))) at.fresh[k].send(S.fresh[k]);
        },
        tap: () => void dip(k, model.tubeFor(k)),
      });
    });
    bench.part<Tube>({
      object: o.bung,
      mover: at.bung,
      hint: () => model.step === 'join',
      enabled: () => !model.changed && hold < 0,
      spots: () => tubes(0.4, 0.13),
      drop(spot) {
        if (spot && join(Number(spot))) return;
        at.bung.send(model.joined >= 0 ? joinedAt(model.joined) : S.bung.home);
      },
      tap: () => bench.say('Drag the bung to the mouth of a tube to collect its gas.', 4),
    });
    bench.part<'splint'>({
      object: o.collect,
      mover: at.collect,
      hint: () => model.step === 'test' && hold < 0,
      enabled: () => !model.changed && !model.popped && hold < 0,
      spots: () => [{ id: 'splint', at: new THREE.Vector3(S.splint.x, S.splint.y + 0.04, 0), r: 0.18 }],
      drop(spot) {
        if (!spot || !test()) at.collect.send(S.collect.home);
      },
      tap: () => void test(),
    });
  };

  /* ---------- moving the exhibit ---------- */
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const blue = new THREE.Color(BLUE);
  const clear = new THREE.Color(ACID);
  const green = new THREE.Color(PALE_GREEN);
  const tone = new THREE.Color();
  const paint = (f: Fill, colour: THREE.Color, alpha: number): void => {
    f.mesh.material.color.copy(colour);
    f.mesh.material.opacity = alpha;
  };

  const pose = (o: MetalsSet, dt: number): void => {
    const salts = model.changed && (refill < 0 || refill > REFILLING / 2);
    /* the tubes and what is in them */
    const k = refill < 0 ? 1 : Math.abs(refill / (REFILLING / 2) - 1);
    o.liquids.forEach((f, i) => {
      f.set(f.vessel.floor, Math.max(f.vessel.floor, S.level * smooth(0, 1, k)));
      if (!salts) return paint(f, clear, 0.2);
      if (REFILL[i] === 'zinc') return paint(f, clear, 0.2);
      const d = model.shown(i);
      const to = model.dips[i]?.metal === 'iron' ? green : clear;
      paint(f, tone.copy(blue).lerp(to, smooth(0.05, 1, d)), 0.78 - 0.54 * d);
    });
    METAL_LIST.forEach((metal, i) => {
      const tube = model.acid.indexOf(metal);
      const s = o.strips[i];
      s.visible = !salts;
      s.rotation.z = tube >= 0 && s.position.y < S.tubes[0].y + 0.1 ? LEAN[tube] : 0;
      o.cards[i].visible = tube >= 0 && (!model.changed || model.ranked);
    });
    o.fresh.forEach(({ object, coat }, i) => {
      object.visible = salts;
      const tube = model.dips.findIndex((d) => d?.strip === i);
      object.rotation.z = tube >= 0 && object.position.y < S.tubes[0].y + 0.1 ? LEAN[tube] : 0;
      const d = tube >= 0 ? model.shown(tube) : 0;
      coat.visible = d > 0.02;
      if (coat.visible) coat.scale.set(1, 1, 0.35 + 0.95 * d);
    });
    for (const s of o.salts) s.visible = salts;
    o.acid.visible = !salts;

    /* the bubbles in the acid, and in the collecting tube */
    let n = 0;
    if (!model.changed)
      model.acid.forEach((metal, i) => {
        if (!metal || !reactsWithAcid(metal) || !at.strips[METAL_LIST.indexOf(metal)].still || onward.has(at.strips[METAL_LIST.indexOf(metal)])) return;
        const z = FIZZ[metal];
        const p = S.tubes[i];
        for (let j = 0; j < z.n; j++, n++) {
          const from = 0.02 + chance(j, 1) * (S.strip.h - 0.03);
          const f = (time * z.speed * (0.8 + 0.4 * chance(j, 4)) + chance(j, 2)) % 1;
          const y = from + f * (S.level - from);
          const w = chance(j, 3) * Math.PI * 2 + Math.sin(time * 3 + j) * 0.35;
          const q = 0.012 + 0.024 * Math.min(1, f * 1.6 + 0.2);
          o.bubbles.set(n, p.x + Math.cos(w) * q, p.y + y, Math.sin(w) * q * 0.8, z.size * (0.7 + 0.5 * f + 0.1 * (j % 4)));
        }
      });
    const running = model.joined >= 0 && model.gasFrom && reactsWithAcid(model.gasFrom) && model.time < METALS.seconds && at.bung.still;
    if (running) {
      const flow = METALS.rate[model.gasFrom!];
      const count = flow > 2 ? 14 : flow > 0.5 ? 6 : 2;
      const top = S.collect.height - 0.02 - gasHeight(model.gas);
      for (let j = 0; j < count; j++, n++) {
        const f = (time * 0.9 + j / count) % 1;
        o.bubbles.set(n, S.collect.home.x + Math.sin(j * 5 + time * 4) * 0.012, S.collect.home.y + 0.02 + f * Math.max(0, top - 0.02), 0, 0.0075);
      }
    }
    for (; n < o.bubbles.count; n++) o.bubbles.set(n, 0, 0, 0, 0);
    o.bubbles.done();

    /* the hose follows the bung */
    a.copy(at.bung.at).add(BUNG_OUT);
    const far = Math.min(1, Math.max(0, (HOSE_END.x - a.x) / 0.8));
    b.set(a.x + 0.035 + 0.12 * far, a.y + 0.01 + 0.04 * far, a.z);
    c.set(HOSE_END.x - 0.025 - 0.05 * far, HOSE_END.y + 0.05 + 0.1 * far, HOSE_END.z);
    o.hose.set(a, b, c, HOSE_END);

    /* the water in the collecting tube: it stays while its mouth is under water */
    const wet = at.collect.at.y < S.collect.home.y + 0.045;
    const high = S.collect.height - 0.012 - gasHeight(wet ? model.gas : 0);
    o.water.visible = wet && high > 0.004;
    o.water.scale.y = Math.max(0.004, high);

    /* the splint, and the pop */
    o.flame.set(0.75, 0, dt, ctx.reducedMotion, 0.055);
    if (flash >= 0) {
      flash += dt;
      const f = Math.min(1, flash / 0.45);
      for (let i = 0; i < o.flash.count; i++) o.flash.set(i, S.splint.x + Math.cos(i * 0.8) * 0.02 * (1 + f), S.splint.y + 0.05 + (i / o.flash.count) * 0.26 * (0.3 + f), 0.02, 0.85 * (1 - f));
      o.flash.done(f < 1);
      if (f >= 1) flash = -1;
    }
    o.draw({
      half: salts ? 'salts' : 'acid',
      slots: model.slots,
      ranked: model.ranked,
      measured: model.measured,
      from: model.gasFrom,
      seconds: model.time,
      gas: model.gas,
      popped: model.popped,
      dips: model.dips.map((d, i) => ({ metal: d?.metal ?? 'magnesium', seen: (d?.t ?? 0) >= 1, reacts: !!d && displaces(d.metal, REFILL[i]) })),
    });
  };

  const task = (): string => {
    const m = model.gasFrom;
    switch (model.step) {
      case 'drop':
        return model.acid.some(Boolean) ? 'Drop the other strips in. One strip to a tube.' : 'Drop each strip of metal into a tube of acid.';
      case 'join':
        if (m && !reactsWithAcid(m)) return 'No gas comes from the copper. Join the delivery tube to another tube.';
        if (m && model.time >= METALS.seconds) return `Only ${model.gas.toFixed(0)} cm³ in ${METALS.seconds} s. Collect from a tube that bubbles faster.`;
        return 'Compare the bubbles. Push the bung into the tube that bubbles fastest.';
      case 'collect':
        return 'The gas pushes the water out of the tube. Wait 10 s.';
      case 'test':
        return `${model.gas.toFixed(0)} cm³ of gas in ${METALS.seconds} s. Hold the tube over the lighted splint.`;
      case 'rank':
        return model.slots.every(Boolean) ? 'The order is not right yet. Move the cards.' : 'It burnt with a "pop": the gas is hydrogen. Hang the cards in order, most reactive first.';
      case 'change':
        return 'The order is right. Rinse the tubes and fill them with two salt solutions.';
      case 'dip':
        if (refill >= 0) return 'Two tubes of copper(II) sulfate and two of zinc sulfate.';
        return 'Put each clean strip into a solution of another metal\'s salt. Which ones react?';
      case 'watch':
        return 'Watch the colour of the solution and the surface of the metal.';
      default:
        return 'Zinc and iron displace copper. Iron and copper do not displace zinc.';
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
      // the clock of the collecting tube starts once the bung is in
      if (model.changed || at.bung.still) model.update(refill >= 0 ? 0 : dt);
      if (refill >= 0 && (refill += dt) > REFILLING) refill = -1;
      for (const [m, next] of onward)
        if (m.still) {
          onward.delete(m);
          m.send(next.to, next.seconds);
          next.then?.();
        }
      if (hold >= 0) {
        hold += dt;
        if (hold > 0.75 && !model.popped) {
          model.pop();
          flash = 0;
          ctx.sound('pop');
        }
        if (hold > 0.75 + HELD) {
          hold = -1;
          at.collect.send(S.collect.home, 0.6);
          at.bung.send(S.bung.home, 0.5);
        }
      }
      if (model.time >= METALS.seconds && !wasTimed) {
        wasTimed = true;
        ctx.sound('ping');
      }
      if (model.solved && !wasSolved) ctx.sound('bell');
      wasSolved = model.solved;
      set.screen.rise(dt);
      bench.step(dt);
      pose(set, dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      switch (model.step) {
        case 'drop':
          return 'Drag the strips from the block on the left. Each has the same size, and each tube holds the same acid.';
        case 'join':
        case 'collect':
          return 'Drag the brown bung to the mouth of a tube. You can collect from the other tubes as well, to compare them.';
        case 'test':
          return 'Drag the tube out of the trough, open end down. Hydrogen is less dense than air, so it stays in.';
        case 'rank':
          return 'Drag each name card from its tube to the board above. The volumes on the screen help.';
        case 'change':
          return 'Potassium and sodium are never put into acid: they react explosively.';
        case 'dip':
        case 'watch':
          return 'A strip cannot show anything in a solution of its own salt, so try it in the other one.';
        default:
          return 'A more reactive metal displaces a less reactive one from a solution of its salt.';
      }
    },
    readout() {
      const list = model.acid.filter(Boolean).length;
      const first = model.changed
        ? { label: 'Strips in the solutions', value: `${model.dips.filter(Boolean).length} of 4` }
        : model.joined >= 0 && model.gasFrom
          ? { label: `Gas from the ${model.gasFrom}`, value: `${(model.time ? (model.gas * Math.floor(model.time)) / model.time : 0).toFixed(0)} cm³ in ${Math.floor(model.time)} s` }
          : model.popped
            ? { label: 'The gas', value: 'hydrogen' }
            : { label: 'Strips in the acid', value: `${list} of 4` };
      return [first, { label: 'Your task', value: bench.note || task(), tone: model.solved ? ('ok' as const) : ('plain' as const) }];
    },
    controls() {
      const s = model.step;
      const full = s === 'rank' && model.slots.every(Boolean);
      const next = s === 'test' || hold >= 0 ? 'Test the gas' : full ? 'Take all back' : s === 'change' ? 'Rinse and refill' : 'Next step';
      return [
        ...METAL_LIST.map((m) => ({ id: m, label: verb(m), disabled: metalOff(m), run: () => byMetal(m) })),
        {
          id: 'next',
          label: next,
          disabled: hold >= 0 || !(s === 'test' || full || s === 'change'),
          run: () => {
            if (s === 'test') test();
            else if (full) for (const m of [...model.slots]) home(m!);
            else change();
          },
        },
      ];
    },
    labels(): SimLabel[] {
      if (!set) return [];
      const list: SimLabel[] = [];
      if (flash >= 0 || (hold > 0.75 && hold < 1.8)) list.push(tag('pop', S.splint.x - 0.02, S.splint.y + 0.5, 0, 'Pop', 'hydrogen'));
      return list;
    },
    stop() {
      bench.dispose();
      set = null;
      rig.end();
    },
  };
}
