// Separating funnel bench: the student hangs the funnel in its ring, slides a beaker under it, pulls the stopper
// out, turns the tap by hand and shuts it just as the boundary reaches it, then lifts the funnel out and pours the
// oil from the top into the clean beaker. The model (chem-separating-funnel.model.ts) holds the rules and the
// numbers; this file reads the hands and moves the exhibit. Every hand action has a button that does the same, and
// nothing needs a slider.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../../../core/math';
import { SEPARATOR, lipOf, tippedLevel, tippedVolume } from '../../../world/chem/glassware';
import { FULL, OIL, SET as S, WATER, heightOf, type FunnelRig, type FunnelSet, type FunnelView } from '../../../world/exhibits/chem/chem-separating-funnel';
import { SEPARATE } from '../../data/chem/chem-separating-funnel';
import type { SimContext, SimLabel, StationSim } from '../types';
import { Bench, benchShot, Mover, type Spot } from './bench';
import { FunnelModel } from './chem-separating-funnel.model';

type At = 'ring' | 'under' | 'clean' | 'used';
const SPOTS: Record<At, Spot<At>> = {
  ring: { id: 'ring', at: new THREE.Vector3(S.funnel.ring.x, S.funnel.ring.y + 0.2, 0), r: 0.24 },
  under: { id: 'under', at: new THREE.Vector3(S.first.under.x, S.first.under.y + 0.09, 0), r: 0.17 },
  clean: { id: 'clean', at: new THREE.Vector3(S.second.x, S.second.y + 0.28, 0), r: 0.34 },
  used: { id: 'used', at: new THREE.Vector3(S.first.under.x, S.first.under.y + 0.1, 0), r: 0.16 },
};
const TURN = 0.12;
/** seconds to pour the oil out */
const POUR = 3.9;
/** m³ of the drawn funnel for each cm³ of liquid */
const UNIT = tippedVolume(SEPARATOR, 0.001, FULL) / 100;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FunnelRig;
  const model = new FunnelModel();
  const bench = new Bench(ctx, rig.root);
  const fitted = benchShot(ctx, 1.12);
  let set: FunnelSet | null = null;

  const at = { funnel: new Mover(S.funnel.home, 0.1), first: new Mover(S.first.home, 0.02), stopper: new Mover(new THREE.Vector3(S.funnel.home.x, S.funnel.home.y + S.rim, 0), 0.08) };
  let shownTap = 0;
  let turning = false;
  /** seconds since the pouring began, or -1, the oil that was in the funnel then, and what is left of it */
  let pour = -1;
  let start = 0;
  let left = 0;
  let wasHeld = false;
  let wasSpoiled = false;
  let wasSolved = false;
  let wasSettled = false;

  /* ---------- the steps, by hand or by button ---------- */
  const hang = (): boolean => {
    const why = model.put('funnel', 'ring');
    if (why) return bench.refuse(why);
    at.funnel.send(S.funnel.ring, 0.6);
    ctx.sound('click');
    return true;
  };
  const slide = (): boolean => {
    const why = model.put('beaker', 'under');
    if (why) return bench.refuse(why);
    at.first.send(S.first.under);
    ctx.sound('click');
    return true;
  };
  const unstop = (): boolean => {
    const why = model.unstop();
    if (why) return bench.refuse(why);
    at.stopper.send(S.stopper.off, 0.7);
    ctx.sound('pop');
    return true;
  };
  const turn = (to: number): boolean => {
    const why = model.turn(to);
    return why ? bench.refuse(why) : true;
  };
  const pourOut = (): boolean => {
    if (pour >= 0) return false;
    const why = model.whyNoPour();
    if (why) return bench.refuse(why);
    start = left = model.oil;
    pour = 0;
    at.funnel.send(S.funnel.pour, 0.9);
    return true;
  };
  const again = (): void => {
    if (!model.again()) return;
    at.stopper.send(new THREE.Vector3(S.funnel.ring.x, S.funnel.ring.y + S.rim, 0), 0.5);
    ctx.sound('splash');
    bench.say('Both liquids are back in the funnel and shaken. Turn the tap down sooner this time.', 7);
  };
  const next = (): void => {
    switch (model.step) {
      case 'ring':
        return void hang();
      case 'beaker':
        return void slide();
      case 'stopper':
        return void unstop();
      case 'spoiled':
        return again();
      case 'pour':
        return void pourOut();
      default:
    }
  };
  const nextLabel = (): string => {
    switch (model.step) {
      case 'ring':
        return 'Hang the funnel in the ring';
      case 'beaker':
        return 'Put a beaker under it';
      case 'settle':
      case 'stopper':
        return 'Take out the stopper';
      case 'spoiled':
        return 'Pour it back and try again';
      case 'done':
        return 'All done';
      default:
        return 'Pour the oil out of the top';
    }
  };
  const tapBy = (d: number): void => {
    if (turn(model.tap + d)) ctx.sound('tick');
  };

  /* ---------- what the hands can take hold of ---------- */
  const register = (o: FunnelSet): void => {
    bench.part<At>({
      object: o.funnel,
      mover: at.funnel,
      hint: () => model.step === 'ring' || model.step === 'pour',
      enabled: () => pour < 0 && !model.solved && (!model.set.funnel || model.step === 'pour' || model.step === 'spoiled'),
      tip: new THREE.Vector3(0, 0.2, 0),
      spots: () => (model.set.funnel ? [SPOTS.clean, SPOTS.used] : [SPOTS.ring, SPOTS.under, SPOTS.clean]),
      drop(spot) {
        if (!model.set.funnel) {
          if (spot === 'ring' && hang()) return;
          if (spot && spot !== 'ring') bench.refuse(model.put('funnel', 'under') ?? '');
          at.funnel.send(S.funnel.home);
          return;
        }
        if (spot === 'clean' && model.step === 'pour' && pourOut()) return;
        if (spot === 'used' && model.step === 'pour') bench.refuse('That beaker has the water in it. Use the clean one.');
        at.funnel.send(S.funnel.ring);
      },
      tap() {
        if (!model.set.funnel) hang();
        else if (model.spoiled) again();
        else pourOut();
      },
    });
    bench.part<At>({
      object: o.first,
      mover: at.first,
      hint: () => model.step === 'beaker',
      enabled: () => !model.set.beaker || model.spoiled,
      tip: new THREE.Vector3(0, 0.09, 0),
      spots: () => (model.spoiled ? [{ ...SPOTS.ring, r: 0.34 }] : [SPOTS.under, SPOTS.ring]),
      drop(spot) {
        if (model.spoiled) {
          if (spot) again();
          at.first.send(S.first.under);
        } else if (!(spot === 'under' && slide())) {
          if (spot === 'ring') bench.refuse(model.put('beaker', 'ring') ?? '');
          at.first.send(S.first.home);
        }
      },
      tap: () => void (model.spoiled ? again() : slide()),
    });
    // the stopper comes out when it is pulled up or away
    bench.part<At>({
      object: o.stopper,
      mover: at.stopper,
      hint: () => model.step === 'stopper',
      enabled: () => model.stopper && model.set.funnel && at.funnel.still && !model.spoiled,
      spots: () => [],
      drop() {
        const d = Math.hypot(at.stopper.at.x - S.funnel.ring.x, at.stopper.at.y - S.funnel.ring.y - S.rim);
        if (d < 0.04 || !unstop()) at.stopper.send(new THREE.Vector3(S.funnel.ring.x, S.funnel.ring.y + S.rim, 0), 0.3);
      },
      tap: () => void unstop(),
    });
    // the tap turns with the hand: a quarter turn from across the stem to along it
    let ref = 0;
    let from = 0;
    let warned = false;
    const angle = (ray: THREE.Ray): number | null => {
      const p = bench.at(ray, 0.036);
      return p ? Math.atan2(p.y - S.funnel.ring.y, p.x - S.funnel.ring.x) : null;
    };
    bench.handle(
      {
        object: o.key,
        enabled: () => model.set.funnel && at.funnel.still && pour < 0 && !model.solved && !model.spoiled,
        onGrab(ray) {
          ref = angle(ray) ?? 0;
          from = model.tap;
          warned = false;
        },
        onDrag(ray) {
          const a = angle(ray);
          if (a === null) return;
          turning = true;
          let d = a - ref;
          if (d > Math.PI) d -= Math.PI * 2;
          if (d < -Math.PI) d += Math.PI * 2;
          // either way round opens a shut tap; after that the same way opens it further
          const side = Math.cos(ref) >= 0 ? 1 : -1;
          const to = clamp(from + (side * d) / (Math.PI / 2), 0, 1);
          const why = warned && model.tap === 0 ? null : model.turn(to);
          if (why) {
            warned = true;
            bench.refuse(why);
          }
        },
        onRelease() {
          turning = false;
        },
        onTap: () => tapBy(model.tap > 0 ? -1 : TURN * 2),
      },
      () => model.step === 'drain' && model.tap === 0,
    );
  };

  /* ---------- moving the exhibit ---------- */
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const spin = new THREE.Vector3(0, 0, 1);
  const cloud = new THREE.Color(0xc9b777);
  const c = new THREE.Color();
  const share = (cm: number): number => 0.008 + 0.105 * (cm / 72);

  const pose = (o: FunnelSet, dt: number): void => {
    /* pouring the oil out: the funnel tips over the clean beaker and goes back to its ring */
    let tip = 0;
    if (pour >= 0) {
      pour += dt;
      tip = (1.45 * smooth(0.6, 1.4, pour) + 0.65 * smooth(1.35, 3.1, pour)) * (1 - smooth(3.15, POUR, pour));
      const before = left;
      // it holds only what lies below its lip, so the rest runs out
      left = pour > 3.1 ? 0 : tip > 0.5 ? Math.min(left, tippedVolume(SEPARATOR, tip, lipOf(SEPARATOR, tip)) / UNIT) : left;
      if (left < start && before === start) ctx.sound('splash');
      if (left <= 0 && model.oil > 0) model.pour();
      if (pour >= POUR) {
        pour = -1;
        at.funnel.send(S.funnel.ring, 0.7);
      }
    }
    o.funnel.rotation.z = -tip;
    // the lip stays over the clean beaker
    if (pour >= 0) o.funnel.position.x += smooth(0.7, 1.45, tip) * (S.second.x - 0.03 - S.funnel.pour.x - SEPARATOR.top * Math.sin(tip));
    if (model.stopper && !at.stopper.held && at.stopper.still) at.stopper.put(a.copy(at.funnel.at).setY(at.funnel.at.y + S.rim));
    o.stopper.position.copy(at.stopper.at);
    o.second.position.copy(S.second);
    shownTap += (model.tap - shownTap) * damp(turning ? 40 : 14, dt);
    o.key.rotation.z = (shownTap * Math.PI) / 2;

    /* the two layers, which start as one cloudy mixture */
    const oil = pour >= 0 ? left : model.oil;
    const edge = heightOf(model.water);
    const top = heightOf(model.water + oil);
    const s = smooth(0.25, 1, model.settled);
    // tipped over, the little water that is left is lost to sight under the oil
    const under = model.water > 0 && tip < 0.02 ? edge : SEPARATOR.floor;
    o.fills.water.set(SEPARATOR.floor, under);
    if (tip > 0.05 && oil > 0) o.fills.oil.tip(tippedLevel(SEPARATOR, tip, oil * UNIT), -tip);
    else o.fills.oil.set(under, oil > 0 ? top : 0);
    o.fills.water.mesh.material.color.copy(cloud).lerp(c.setHex(WATER), s);
    o.fills.oil.mesh.material.color.copy(cloud).lerp(c.setHex(OIL), s);
    o.fills.water.mesh.material.opacity = 0.92 - 0.32 * s;
    o.fills.oil.mesh.material.opacity = 0.92 - 0.14 * s;
    for (let i = 0; i < o.drops.count; i++) {
      // each drop drifts to its own layer: oil drops up, water drops down
      const isOil = i % 2 === 0;
      const w = i * 3.58 + (i % 5);
      const y0 = SEPARATOR.floor + 0.02 + ((i * 0.754877) % 1) ** 0.6 * (top - SEPARATOR.floor - 0.03);
      const goal = isOil ? top - 0.008 : SEPARATOR.floor + 0.05;
      const f = clamp(model.settled * 1.25 - ((i * 0.37) % 1) * 0.25, 0, 1);
      const y = y0 + (goal - y0) * f;
      const q = SEPARATOR.radius(y) * 0.86 * Math.sqrt((((i * 7) % 13) + 0.5) / 13);
      const wrong = isOil ? y < edge : y > edge;
      o.drops.set(i, Math.cos(w) * q, y, Math.sin(w) * q, model.settled < 1 ? (wrong ? 0.0065 : 0.0065 * (1 - f)) * (0.7 + ((i * 5) % 4) * 0.2) : 0);
    }
    o.drops.done();

    /* what runs out of the stem, and what the beakers hold */
    const flow = model.flow;
    const one = model.first;
    const lowTop = share(one.water);
    o.fills.firstWater.set(0.008, one.water > 0.05 ? lowTop : 0.008);
    o.fills.firstOil.set(one.water > 0.05 ? lowTop : 0.008, one.oil > 0.05 ? Math.max(lowTop + 0.003, share(one.water + one.oil)) : 0);
    if (flow > 0.02) {
      a.copy(S.funnel.ring).setY(S.funnel.ring.y - SEPARATOR.stem);
      b.copy(S.first.under).setY(S.first.under.y + share(one.water + one.oil));
      o.stream.set(a, b, 0.0022 + 0.0065 * Math.sqrt(flow / SEPARATE.flow));
      o.stream.mesh.material.color.setHex(model.water > 0 ? WATER : OIL);
    } else o.stream.hide();
    const got = pour >= 0 ? start - left : model.second;
    o.fills.second.set(0.008, got > 0.1 ? share(got) : 0.008);
    if (pour >= 0 && left > 0 && left < start) {
      a.set(0.02, SEPARATOR.top, 0).applyAxisAngle(spin, -tip).add(o.funnel.position);
      b.set(Math.min(a.x + 0.02, S.second.x + 0.03), S.second.y + share(got), 0);
      o.pouring.set(a, b, 0.008);
    } else o.pouring.hide();

    const view: FunnelView['step'] = model.solved ? 'done' : model.settled < 1 ? 'wait' : model.water <= 0 && (model.tap > 0 || model.spoiled) ? 'oil' : model.step === 'pour' || pour >= 0 ? 'shut' : model.water < 12 ? 'near' : 'run';
    o.draw({ water: model.water, oil, tap: shownTap < 0.02 ? 0 : shownTap, settled: model.settled >= 1, step: view });
  };

  const task = (): string => {
    switch (model.step) {
      case 'ring':
        return 'Just shaken. Hang the funnel in the ring of the stand.';
      case 'beaker':
        return 'Put a beaker under the stem before anything runs out.';
      case 'settle':
        return 'Let it stand. Which liquid goes to the bottom?';
      case 'stopper':
        if (model.held) return 'The flow has stopped. No air can get in at the top. Take the stopper out.';
        return 'Two clear layers. Stopper out first, then the tap.';
      case 'drain':
        if (model.tap === 0) return model.water === SEPARATE.water ? 'Open the tap and run off the lower layer.' : `There is still ${model.water.toFixed(model.water < 9.95 ? 1 : 0)} cm³ of water left. Open the tap a little.`;
        if (model.water <= 0) return 'Shut the tap. Oil is coming through.';
        return model.water <= SEPARATE.left ? 'Shut the tap now.' : model.water < 12 ? 'The boundary is near. Turn the tap down, then shut it.' : 'Watch the boundary between the two layers.';
      case 'spoiled':
        return 'The tap was shut too late, and oil ran into the water. Pour it back and start again.';
      case 'pour':
        return 'Now pour the oil out of the top, into the clean beaker.';
      default:
        return `${model.first.water.toFixed(0)} cm³ of water in one beaker and ${model.second.toFixed(0)} cm³ of oil in the other.`;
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
      if (model.settled >= 1 && !wasSettled) ctx.sound('ping');
      wasSettled = model.settled >= 1;
      if (model.held && !wasHeld) ctx.sound('thud');
      wasHeld = model.held;
      if (model.spoiled && !wasSpoiled) ctx.sound('wrong');
      wasSpoiled = model.spoiled;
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
        case 'ring':
          return 'Drag the separating funnel to the ring of the stand.';
        case 'beaker':
          return 'Drag the near beaker under the stem of the funnel.';
        case 'settle':
          return 'Drops of oil rise and drops of water sink.';
        case 'stopper':
          return 'Drag the blue stopper up and off.';
        case 'drain':
          return 'Turn the blue key of the tap: across the stem is shut, along the stem is open. Watch the close-up.';
        case 'spoiled':
          return 'Drag the beaker back up to the funnel, or press the button.';
        case 'pour':
          return 'Drag the funnel to the clean beaker on the right.';
        default:
          return 'The denser liquid was the lower layer, so it ran out first.';
      }
    },
    readout() {
      return [
        { label: 'Tap', value: model.tapText },
        { label: 'Beaker under the tap', value: model.beakerText },
        { label: 'Your task', value: bench.note || task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      const s = model.step;
      const tap = s === 'drain' || s === 'stopper';
      return [
        { id: 'next', label: nextLabel(), disabled: ['settle', 'drain', 'done'].includes(s) || pour >= 0, run: next },
        { id: 'open', label: model.tap > 0 ? 'Open the tap more' : 'Open the tap', disabled: !tap || model.tap >= 1, run: () => tapBy(TURN) },
        { id: 'close', label: 'Turn it down', disabled: model.tap <= 0, run: () => tapBy(-TURN) },
        { id: 'shut', label: 'Shut the tap', disabled: model.tap <= 0, run: () => tapBy(-1) },
      ];
    },
    labels(): SimLabel[] {
      if (!set) return [];
      const list: SimLabel[] = [];
      const f = at.funnel.at;
      if (model.step === 'ring' && !at.funnel.held) list.push(tag('mix', f.x + 0.26, f.y + 0.36, 0, 'Oil and water', 'just shaken'));
      if (model.settled >= 1 && model.set.funnel && pour < 0 && !model.solved && at.funnel.still) {
        const edge = heightOf(model.water);
        const top = heightOf(model.water + model.oil);
        list.push(tag('oil', f.x - 0.25, f.y + (edge + top) / 2 + 0.02, 0, 'Oil', `${SEPARATE.rho.oil.toFixed(2)} g/cm³`));
        if (model.water > 14) list.push(tag('water', f.x - 0.25, f.y + Math.min(edge / 2 + 0.02, (edge + top) / 2 - 0.12), 0, 'Water', `${SEPARATE.rho.water.toFixed(2)} g/cm³`));
      }
      if (model.step === 'pour' && pour < 0) list.push(tag('clean', S.second.x + 0.02, S.second.y + 0.2, 0, 'Clean beaker'));
      if (model.solved) {
        list.push(tag('one', S.first.under.x - 0.2, S.first.under.y + 0.05, 0, 'Water', `${model.first.water.toFixed(0)} cm³`));
        list.push(tag('two', S.second.x + 0.2, S.second.y + 0.05, 0, 'Oil', `${model.second.toFixed(0)} cm³`));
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
