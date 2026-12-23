// The herb counter. The student slides the brass weight along the steelyard's beam, carries pinches of herbs from
// the trays to the pan (and back, if the pan sinks too far), and tips the pan onto the paper once the beam is
// level. Then the paper goes to the pot, the jug pours, and the fan is dragged to and fro in front of the stove:
// how fast it moves is how hard the charcoal burns. Last, the pot is carried to the strainer and poured.
// Taps, buttons and keys do the same. The model (tcm-herbs.model.ts) holds the physics; this file reads the hand
// and moves the exhibit.
import * as THREE from 'three';
import { SPOT, type Herb, type HerbRig, type Prop } from '../../../world/exhibits/tcm/tcm-herbs';
import { Views, localView } from '../../../world/fair/views';
import { HERBS } from '../../data/tcm/tcm-herbs';
import { Hands, alongLine, onPlane, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { Beam, HerbModel, balancedMass, colourWord, energyToWarm, steamFrom } from './tcm-herbs.model';

/** flowers and berries drawn for one pinch */
const PER_PINCH: Record<Herb, number> = { flowers: 6, berries: 8 };
/** metres on the exhibit for each cm on the real steelyard */
const CM = 0.05;
/** the hand's speed that makes the charcoal burn its hardest, in m/s */
const FAST = 0.6;
/** seconds the pot takes to run through the strainer */
const POUR = 2.8;
const FACING = new THREE.Vector3(0, 0, 1);

type Carried = Exclude<Prop, 'beam' | 'weight'>;
interface Body {
  at: THREE.Vector3;
  rx: number;
  ry: number;
  rz: number;
}
interface Move {
  body: Carried;
  from: Body;
  to: () => Body;
  t: number;
  seconds: number;
  /** how high it is lifted on the way */
  arc: number;
  then?: () => void;
}

const body = (at: THREE.Vector3, rx = 0, ry = 0, rz = 0): Body => ({ at: at.clone(), rx, ry, rz });
const whole = (x: number): string => String(Math.round(x));
const kJ = (joules: number): string => `${whole(joules / 1000)} kJ`;
const cap = (s: string): string => s[0].toUpperCase() + s.slice(1);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as HerbRig;
  const model = new HerbModel();
  const beam = new Beam();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const see = (k: keyof HerbRig['views'], halfWidth: number) => ({ shot: localView(rig.root, rig.views[k]), halfWidth });
  const views = new Views<keyof HerbRig['views'] | 'all'>(ctx.camera, { all: { shot: ctx.shot, halfWidth: 1.5 }, weigh: see('weigh', 0.56), load: see('load', 0.64), boil: see('boil', 0.62), strain: see('strain', 0.63) }, 'all');
  const quick = ctx.reducedMotion;

  const inverse = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const point = new THREE.Vector3();
  const along = new THREE.Vector3();
  /** where the hand took hold, or was last */
  const grabbed = new THREE.Vector3();
  const tagAt: Partial<Record<keyof HerbRig['tags'], THREE.Vector3>> = {};

  const homes: Record<Exclude<Carried, 'pan'>, Body> = {
    paper: body(SPOT.paper),
    jug: body(SPOT.jug),
    fan: body(SPOT.fan, -Math.PI / 2),
    pot: body(SPOT.pot),
    probe: body(SPOT.probe, 0, 0.5, -Math.PI / 2 + 0.04),
  };
  const inPot = body(new THREE.Vector3(SPOT.pot.x + 0.05, SPOT.pot.y + 0.025, SPOT.pot.z - 0.045), 0.1, 0, -0.2);
  const things: Record<Carried, Body> = { pan: body(rig.hung(point)), paper: body(SPOT.paper), jug: body(SPOT.jug), fan: body(SPOT.fan, -Math.PI / 2), pot: body(SPOT.pot), probe: { ...homes.probe, at: homes.probe.at.clone() } };
  const moves: Move[] = [];
  /** something is being tipped or poured: the hand has done its part, and the rest follows by itself */
  let working: Carried | null = null;
  let held: 'weight' | 'pinch' | Carried | null = null;
  /** the pinch in the hand: which herb, and which of its pinches */
  let pinch: { herb: Herb; n: number; from: 'tray' | 'pan' } | null = null;
  let warned = false;
  let dragged = false;
  let onHook = true;
  let running = false;
  let said = '';
  let saidFor = 0;
  let wasRight = false;
  let wasLevel = true;
  let wasBoiling = false;
  let wasStage = model.stage;
  let shownWater = 0;
  let pouring = false;
  /** the fan: how far the hand has moved it since the last frame, where it is in its swing, and seconds of fanning by button */
  let swept = 0;
  let swing = 0;
  let auto = 0;
  let beat = 0;
  let side = 1;
  let grabX = 0;
  let probeIn = false;
  let finished = false;
  const curve: [number, number][] = [];
  let drawn = '';
  let fire: ReturnType<SimContext['voice']> | null = null;
  let bubble: ReturnType<SimContext['voice']> | null = null;

  const local = (world: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return ray.copy(world).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };
  const inPlane = (world: THREE.Ray, z: number): THREE.Vector3 | null => onPlane(local(world), point.set(0, SPOT.top, z), FACING, hit);
  const say = (text: string, wrong = false) => {
    said = text;
    saidFor = 5;
    if (wrong) ctx.sound('wrong');
  };
  const line = (): (typeof HERBS.slip)[number] => HERBS.slip[Math.min(model.line, HERBS.slip.length - 1)];
  const herb = (): Herb => line().id;
  const bits = (h: Herb, n: number, to: 'tray' | 'hand' | 'pan', wait = 0.018) => {
    for (let i = 0; i < PER_PINCH[h]; i++) rig.send(h, n * PER_PINCH[h] + i, to, i * wait);
  };
  const all = (h: Herb, to: 'paper' | 'pot' | 'sieve', seconds: number) => {
    const asked = HERBS.slip.find((x) => x.id === h)!;
    const count = (asked.grams / HERBS.pinch) * PER_PINCH[h];
    for (let i = 0; i < count; i++) rig.send(h, i, to, (i / count) * seconds);
  };

  /* ---------------- things that fly by themselves ---------------- */
  const move = (what: Carried, to: Body | (() => Body), seconds: number, arc = 0, then?: () => void) => {
    const b = things[what];
    for (let i = moves.length - 1; i >= 0; i--) if (moves[i].body === what) moves.splice(i, 1);
    moves.push({ body: what, from: { ...b, at: b.at.clone() }, to: typeof to === 'function' ? to : () => to, t: 0, seconds: quick ? Math.min(seconds, 0.12) : seconds, arc: quick ? 0 : arc, then });
  };
  const stepMoves = (dt: number) => {
    for (const m of [...moves]) {
      m.t = Math.min(1, m.t + dt / m.seconds);
      const k = m.t * m.t * (3 - 2 * m.t);
      const to = m.to();
      const b = things[m.body];
      b.at.lerpVectors(m.from.at, to.at, k);
      b.at.y += Math.sin(Math.PI * k) * m.arc;
      b.rx = m.from.rx + (to.rx - m.from.rx) * k;
      b.ry = m.from.ry + (to.ry - m.from.ry) * k;
      b.rz = m.from.rz + (to.rz - m.from.rz) * k;
      if (m.t >= 1) {
        const i = moves.indexOf(m);
        if (i >= 0) moves.splice(i, 1);
        m.then?.();
      }
    }
  };
  const moving = (what: Carried): boolean => moves.some((m) => m.body === what);

  /* ---------------- weighing ---------------- */
  const free = (): boolean => running && !working && !held;
  const slide = (steps: number) => {
    if (!free() || model.stage !== 'weigh') return;
    model.slide(model.arm + steps * HERBS.notch);
    model.settle();
    saidFor = 0;
    ctx.sound('tick');
  };
  const add = (h: Herb = herb()) => {
    if (!free() || model.stage !== 'weigh') return;
    if (h !== herb()) return say(`The slip is filled one line at a time. Now it is the turn of the ${line().name}.`, true);
    const n = model.pinches;
    if (!model.addPinch()) return say('The pan is full. Put a pinch back in the tray.', true);
    saidFor = 0;
    bits(h, n, 'pan');
    ctx.sound('pop');
  };
  const back = () => {
    if (!free() || !model.putBack()) return;
    saidFor = 0;
    bits(herb(), model.pinches, 'tray');
    ctx.sound('pop');
  };
  const hookBody: Body = body(rig.hung(point));
  const toHook = (): Body => {
    rig.hung(hookBody.at);
    return hookBody;
  };
  const rehang = (seconds: number) =>
    move('pan', toHook, seconds, 0.03, () => {
      onHook = true;
      model.panOff = false;
      working = null;
      ctx.sound('click');
    });
  const tip = () => {
    if (!model.right || working) return;
    const i = model.line;
    working = 'pan';
    held = null;
    onHook = false;
    model.panOff = true;
    const over = body(SPOT.panTips[i]);
    move('pan', over, 0.45, 0.04, () =>
      move('pan', { ...over, rz: -1.05 }, 0.35, 0, () => {
        all(herb(), 'paper', 0.4);
        ctx.sound('splash');
        move('pan', { ...over, rz: -1.15 }, 0.55, 0, () => {
          model.tip();
          if (model.stage === 'weigh') say(`Next, the ${line().name}: ${line().grams} g. Where must the weight hang now?`);
          rehang(0.5);
        });
      }),
    );
  };

  hands.add({
    object: rig.grips.weight,
    enabled: () => model.stage === 'weigh' && !working,
    onGrab(world) {
      held = 'weight';
        saidFor = 0;
      const cm = reach(world);
      grabX = model.arm - cm;
    },
    onDrag(world) {
      const before = Math.round(model.arm / HERBS.notch);
      model.slide(grabX + reach(world));
      if (Math.round(model.arm / HERBS.notch) !== before) ctx.sound('tick');
    },
    onRelease() {
      held = null;
      model.settle();
    },
  });
  /** how far along the beam the pointer is, in cm from the cord */
  const reach = (world: THREE.Ray): number => {
    grabbed.set(SPOT.cord.x, SPOT.cord.y - 0.1, SPOT.cord.z);
    return alongLine(local(world), grabbed, along.set(Math.cos(beam.tilt), Math.sin(beam.tilt), 0)) / CM;
  };

  /** the hand in the plane it carries things in, kept over the counter */
  const carry = (world: THREE.Ray, z: number, minX: number, maxX: number): THREE.Vector3 | null => {
    const p = inPlane(world, z);
    if (!p) return null;
    p.x = THREE.MathUtils.clamp(p.x, minX, maxX);
    p.y = THREE.MathUtils.clamp(p.y, SPOT.top + 0.05, SPOT.top + 0.62);
    return p;
  };
  const overPan = (p: THREE.Vector3): boolean => Math.abs(p.x - things.pan.at.x) < 0.2 && p.y > SPOT.top + 0.12;
  const dropPinch = () => {
    held = null;
    if (!pinch) return;
    const { herb: h, n, from } = pinch;
    pinch = null;
    if (overPan(rig.hand)) {
      model.addPinch();
        saidFor = 0;
      bits(h, n, 'pan');
      ctx.sound('pop');
    } else {
      bits(h, n, 'tray');
      if (from === 'tray') say('Let go of the pinch over the brass pan.');
      else ctx.sound('pop');
    }
  };
  for (const h of ['flowers', 'berries'] as const) {
    hands.add({
      object: rig.grips[h],
      enabled: () => model.stage === 'weigh' && !working,
      onGrab() {
        held = 'pinch';
        warned = false;
      },
      onDrag(world) {
        if (!pinch) {
          if (warned) return;
          if (h !== herb() || model.pinches >= HERBS.maxPinches) {
            warned = true;
            held = null;
            add(h);
            return;
          }
          pinch = { herb: h, n: model.pinches, from: 'tray' };
          bits(h, pinch.n, 'hand', 0);
        }
        const p = carry(world, SPOT.cord.z + 0.08, -1.3, -0.3);
        if (p) rig.hand.copy(p);
      },
      onRelease() {
        if (pinch) dropPinch();
        held = null;
      },
      onTap() {
        add(h);
      },
    });
  }
  hands.add({
    object: rig.grips.pan,
    enabled: () => model.stage === 'weigh' && !working && model.pinches > 0,
    onGrab() {
      held = 'pan';
      warned = false;
    },
    onDrag(world) {
      if (held !== 'pan' && !pinch) return;
      const p = carry(world, SPOT.cord.z + 0.1, -1.3, -0.3);
      if (!p) return;
      if (!pinch && (model.right || !onHook)) {
        // what the slip asks for: the whole pan comes off its hook
        if (onHook) {
          onHook = false;
          model.panOff = true;
          ctx.sound('click');
        }
        things.pan.at.set(p.x, Math.max(p.y - 0.02, SPOT.top + 0.07), SPOT.cord.z + 0.1);
        if (p.x > SPOT.paper.x - 0.2) {
          model.panOff = false;
          tip();
        }
        return;
      }
      // not yet: the fingers take a pinch out
      if (!pinch) {
        model.putBack();
        pinch = { herb: herb(), n: model.pinches, from: 'pan' };
        bits(pinch.herb, pinch.n, 'hand', 0);
      }
      rig.hand.copy(p);
    },
    onRelease() {
      if (pinch) dropPinch();
      if (held === 'pan') held = null;
      if (!onHook && !working) {
        working = 'pan';
        rehang(0.3);
        say('Carry the pan to the paper, to the right of the steelyard, to tip the herbs out.');
      }
    },
    onTap() {
      held = null;
      if (model.right) tip();
      else back();
    },
  });

  /* ---------------- the pot ---------------- */
  const goHome = (what: Exclude<Carried, 'pan'>, seconds = 0.45) => move(what, homes[what], seconds, 0.05, () => (working = working === what ? null : working));
  const herbsIn = () => {
    if (working || model.herbsIn || model.stage !== 'load') return;
    working = 'paper';
    held = null;
    const over = body(SPOT.paperTips);
    move('paper', over, 0.45, 0.06, () =>
      move('paper', { ...over, rz: -0.95 }, 0.35, 0, () => {
        all('flowers', 'pot', 0.5);
        all('berries', 'pot', 0.7);
        move('paper', { ...over, rz: -1.1 }, 0.9, 0, () => {
          model.addHerbs();
          ctx.sound('pop');
          goHome('paper');
        });
      }),
    );
  };
  const wantsJug = (): boolean => model.herbsIn && model.wantsWater;
  const pourWater = () => {
    if (working || !wantsJug()) return;
    working = 'jug';
    held = null;
    const over = body(SPOT.jugTips);
    move('jug', over, 0.45, 0.06, () =>
      move('jug', { ...over, rz: 1.0 }, 0.4, 0, () => {
        pouring = true;
        ctx.sound('splash');
        model.pour();
        move('jug', { ...over, rz: 1.18 }, 1.1, 0, () => {
          pouring = false;
          goHome('jug');
        });
      }),
    );
  };
  /** Carry a thing across the counter: it is lifted clear of the stove as it comes near, and does its work once it is over `x`. */
  const carried = (what: 'paper' | 'jug' | 'pot', ready: () => boolean, x: number, high: number, near: number, work: () => void) => {
    hands.add({
      object: rig.grips[what],
      hint: true,
      enabled: () => ready() && !working,
      onGrab(world) {
        held = what;
        dragged = false;
        const p = inPlane(world, homes[what].at.z + 0.1);
        grabbed.set(p ? things[what].at.x - p.x : 0, p ? things[what].at.y - p.y : 0, 0);
      },
      onDrag(world) {
        if (held !== what) return;
        const p = inPlane(world, homes[what].at.z + 0.1);
        if (!p) return;
        dragged = true;
        const px = THREE.MathUtils.clamp(p.x + grabbed.x, -0.75, 1.3);
        const k = THREE.MathUtils.smoothstep(1 - Math.abs(px - x) / Math.max(0.2, Math.abs(homes[what].at.x - x)), 0, 0.6);
        things[what].at.set(px, Math.max(Math.min(p.y + grabbed.y, SPOT.top + 0.6), homes[what].at.y + (high - homes[what].at.y) * k), homes[what].at.z + 0.1 * (1 - k));
        if (Math.abs(px - x) < near) work();
      },
      onRelease() {
        if (held !== what) return;
        held = null;
        if (!dragged) return;
        working = what;
        goHome(what, 0.35);
        say(what === 'pot' ? 'Carry the pot all the way to the strainer, on the right.' : 'Carry it all the way to the pot, then it will tip.');
      },
      onTap: work,
    });
  };
  carried('paper', () => model.stage === 'load' && !model.herbsIn, SPOT.paperTips.x, SPOT.paperTips.y, 0.13, herbsIn);
  carried('jug', wantsJug, SPOT.jugTips.x, SPOT.jugTips.y, 0.1, pourWater);

  /* ---------------- the fan ---------------- */
  const canFan = (): boolean => ['heat', 'boil', 'simmer'].includes(model.stage) && !model.shut;
  const fanning: Handle = {
    object: rig.grips.fan,
    onGrab(world) {
      held = 'fan';
      const p = inPlane(world, SPOT.fanWorks.z);
      hit.copy(p ?? SPOT.fanWorks);
      grabX = hit.x;
      grabbed.copy(hit);
      swept = 0;
    },
    onDrag(world) {
      if (held !== 'fan') return;
      const p = inPlane(world, SPOT.fanWorks.z);
      if (!p) return;
      const dx = p.x - grabbed.x;
      swept += Math.hypot(dx, p.y - grabbed.y);
      if (Math.abs(dx) > 0.004 && Math.sign(dx) !== side) {
        side = Math.sign(dx);
        if (beat <= 0) {
          ctx.sound('whoosh');
          beat = 0.28;
        }
      }
      swing = THREE.MathUtils.clamp(p.x - grabX, -0.13, 0.13);
      grabbed.copy(p);
    },
    onRelease() {
      if (held === 'fan') held = null;
      swept = 0;
    },
    onTap() {
      auto = Math.max(auto, 0.9);
    },
  };
  // the ring points at the fan until the water has shown that it stays at 100 °C; after that the fan can still be taken, but nothing asks for it
  const asked = (): boolean => model.stage !== 'simmer' || held === 'fan';
  hands.add({ ...fanning, hint: true, enabled: () => canFan() && asked() });
  hands.add({ ...fanning, enabled: () => canFan() && !asked() });

  /* ---------------- straining ---------------- */
  const strain = () => {
    if (working || model.stage !== 'strain') return;
    working = 'pot';
    held = null;
    const over = body(SPOT.potTips);
    move('pot', { ...over, rz: -0.2 }, 0.5, 0.06, () => move('pot', { ...over, rz: -1.0 }, 0.7, 0, () => {
      pouring = true;
      ctx.sound('splash');
      all('flowers', 'sieve', POUR * 0.8);
      all('berries', 'sieve', POUR * 0.9);
      move('pot', { ...over, rz: -1.3 }, quick ? 0.12 : POUR + 0.2, 0);
    }));
  };
  carried('pot', () => model.stage === 'strain', SPOT.potTips.x, SPOT.potTips.y, 0.12, strain);

  const main = () => {
    switch (model.stage) {
      case 'weigh':
        return tip();
      case 'load':
        return model.herbsIn ? pourWater() : herbsIn();
      case 'strain':
        return strain();
      case 'done':
        return;
      default:
        if (model.shut) pourWater();
        else auto = Math.max(auto, 0.9);
    }
  };

  const onKey = (ev: KeyboardEvent) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.code === 'ArrowLeft') slide(-1);
    else if (ev.code === 'ArrowRight') slide(1);
    else if (ev.code === 'ArrowUp') {
      if (!ev.repeat) add();
    } else if (ev.code === 'ArrowDown') {
      if (!ev.repeat) back();
    } else if (ev.code === 'KeyF') main();
    else return;
    ev.preventDefault();
  };

  /* ---------------- each frame ---------------- */
  const stepFan = (dt: number): number => {
    beat = Math.max(0, beat - dt);
    let air = 0;
    const byHand = held === 'fan';
    if (byHand) {
      air = Math.min(1, swept / Math.max(dt, 1e-3) / FAST);
      swept = 0;
    } else if (auto > 0) {
      auto -= dt;
      const was = Math.sin(swingClock * 15);
      swingClock += dt;
      const now = Math.sin(swingClock * 15);
      swing = now * 0.11;
      if (was < 0 !== now < 0 && beat <= 0) {
        ctx.sound('whoosh');
        beat = 0.28;
      }
      air = 1;
    } else swing += (0 - swing) * Math.min(1, dt * 6);
    const at = things.fan;
    const working2 = byHand || auto > 0;
    idle = working2 ? 0 : idle + dt;
    if (working2 || (idle < 0.5 && canFan())) {
      if (moving('fan')) moves.splice(moves.findIndex((m) => m.body === 'fan'), 1);
      const k = quick ? 1 : 1 - Math.exp(-dt * 14);
      at.at.lerp(point.set(SPOT.fanWorks.x + swing, SPOT.fanWorks.y + 0.02, SPOT.fanWorks.z), k);
      at.rx += (-0.12 - at.rx) * k;
      at.ry += (0.75 + swing * 4 - at.ry) * k;
      at.rz += (-0.1 - swing * 2.2 - at.rz) * k;
    } else if (!moving('fan') && at.at.distanceToSquared(SPOT.fan) > 1e-6) move('fan', homes.fan, 0.5, 0.04);
    return canFan() ? air : 0;
  };
  let swingClock = 0;
  let idle = 9;

  const events = () => {
    const stage = model.stage;
    const level = model.level && beam.resting && Math.abs(beam.tilt) < 0.012 && held !== 'weight';
    const right = model.right && level;
    if (right && !wasRight) ctx.sound('ping');
    else if (level && !wasLevel && model.pinches > 0 && stage === 'weigh' && !right) say(`Level, but that is ${model.grams} g. The slip asks for ${line().grams} g: move the weight.`);
    wasRight = right;
    wasLevel = level;
    if (model.boiling && !wasBoiling && canFan()) ctx.sound('hiss');
    wasBoiling = model.boiling;
    if (stage !== wasStage) {
      if (stage === 'simmer' && wasStage === 'boil') {
        ctx.sound('find');
        saidFor = 0;
      }
      if (stage === 'strain') ctx.sound('ping');
      if (stage === 'load' || stage === 'heat') saidFor = 0;
      wasStage = stage;
    }
    // the thermometer goes in once there is water, and comes out before the pot is lifted
    const wantProbe = canFan() && !pouring;
    if (wantProbe !== probeIn && !moving('probe') && working !== 'jug') {
      probeIn = wantProbe;
      move('probe', probeIn ? inPot : homes.probe, 0.6, 0.18);
    }
  };

  const draw = (dt: number) => {
    rig.setBeam(beam.tilt, model.arm);
    if (onHook) {
      rig.hung(things.pan.at);
      things.pan.rx = things.pan.ry = things.pan.rz = 0;
    }
    for (const k of Object.keys(things) as Carried[]) rig.pose(k, things[k].at, things[k].rx, things[k].ry, things[k].rz);
    // the water rises in the pot as the jug pours
    shownWater += THREE.MathUtils.clamp(model.water - shownWater, -dt, (dt * HERBS.water) / 1.1);
    const lit = canFan();
    const boil = !lit || model.water <= 0 ? 0 : model.boiling ? 0.16 + 0.84 * model.glow : Math.max(0, (model.temperature - 72) / 28) * 0.05;
    rig.setPot(shownWater, model.strained, model.colour, boil);
    rig.setGlow(lit || model.stage === 'load' ? 0.12 + 0.88 * model.glow : model.glow * 0.8);
    rig.setStreams(pouring && working === 'jug', pouring && working === 'pot' && model.strained < 1);
    fire?.set(0.05 * model.glow);
    bubble?.set(0.09 * boil, 320 + 260 * boil);
    if (lit && model.pace === HERBS.fast) {
      const last = curve[curve.length - 1];
      if (!last || model.clock - last[0] >= 3) curve.push([model.clock, model.temperature]);
    }
    const key = `${Math.floor(model.temperature)}|${curve.length}|${probeIn}`;
    if (key !== drawn) {
      drawn = key;
      rig.draw({ temperature: model.temperature, curve, on: probeIn });
    }
    rig.step(dt);
  };

  const step = (dt: number) => {
    stepMoves(dt);
    const air = stepFan(dt);
    model.step(dt, air);
    if (pouring && working === 'pot') {
      model.strain(dt / (quick ? 0.8 : POUR));
      if (model.strained >= 1) {
        pouring = false;
        finished = true;
        goHome('pot', 0.8);
      }
    }
    beam.step(dt, model.net, quick);
    events();
    const stage = model.stage;
    const want = stage === 'weigh' || working === 'pan' ? 'weigh' : (stage === 'load' && !model.herbsIn) || working === 'paper' ? 'load' : stage === 'strain' || stage === 'done' ? 'strain' : 'boil';
    if (views.view !== want) views.look(want);
    views.update(dt, quick);
    draw(dt);
  };

  /* ---------------- what the panel says ---------------- */
  const weighing = (): SimReadout[] => {
    const asks = HERBS.slip.map((l, i) => `${l.short} ${l.grams} g${i < model.line ? ' ✓' : ''}`).join(', ');
    const mass = balancedMass(model.arm);
    const level = Math.abs(model.net) < 0.5;
    const state = model.panOff ? 'the pan is off its hook' : level ? (model.pinches ? `level: ${whole(mass)} g in the pan` : 'level: the beam balances the empty pan') : model.net > 0 ? `pan down: more than ${trim(mass)} g in it` : `pan up: less than ${trim(mass)} g in it`;
    return [
      { label: 'The slip asks for', value: cap(asks) },
      { label: model.arm < 0.05 ? `${HERBS.weight} g weight at 0: no moment` : `${HERBS.weight} g at ${model.arm.toFixed(1)} cm balances`, value: model.arm < 0.05 ? `${line().grams} × 5.0 = ${HERBS.weight} × ?` : `${HERBS.weight} × ${model.arm.toFixed(1)} ÷ ${HERBS.panArm.toFixed(1)} = ${trim(mass)} g` },
      { label: 'The beam', value: cap(state), ...(model.right ? { tone: 'ok' as const } : {}) },
    ];
  };
  const trim = (x: number): string => (Math.abs(x - Math.round(x)) < 0.05 ? whole(x) : x.toFixed(1));
  const cooking = (): SimReadout[] => {
    const t = Math.floor(model.temperature + 1e-6);
    // (what has gone is worked from the two masses as they are shown, so that the sum on the panel adds up)
    const gone = model.steam + model.water - Number(model.water.toFixed(2));
    const tea = model.stage === 'strain' || model.stage === 'done';
    const water: SimReadout = { label: model.water > 0 ? `${tea ? 'Herbal tea' : 'Water'}, ${colourWord(model.colour)}` : 'Water', value: model.water <= 0 ? 'None yet' : `${model.water.toFixed(2)} kg${tea ? '' : ` at ${t} °C`}` };
    const clock = model.pace === HERBS.faster ? `time runs ${HERBS.faster} times faster` : `time runs ${HERBS.fast} times faster`;
    if (model.stage === 'load') return [water, { label: 'Herbs', value: model.herbsIn ? 'In the pot' : 'On the paper: 6 g and 12 g' }, { label: 'Fire', value: 'A low glow' }];
    if (model.stage === 'strain' || model.stage === 'done')
      return [
        water,
        { label: 'Boiled away in all', value: `${gone.toFixed(2)} kg turned to steam` },
        { label: 'Strainer', value: model.solved ? 'Residue above, filtrate below' : 'Ready for the pot', ...(model.solved ? { tone: 'ok' as const } : {}) },
      ];
    const power: SimReadout = { label: `Fire (${clock})`, value: model.shut ? 'Shut: too little water' : `${Math.round(model.power / 10) * 10} J each second` };
    if (model.stage === 'heat') {
      // (after a top-up the sum starts again from a different temperature, so only the plain energy is shown)
      if (model.boiled > 0) return [water, power, { label: `Energy to reach ${HERBS.boil} °C again`, value: `${kJ(energyToWarm(model.water, t, HERBS.boil))} more` }];
      const so = kJ(energyToWarm(HERBS.water, HERBS.start, t));
      return [water, power, { label: `E = 0.50 × 4200 × (${t} − ${HERBS.start})`, value: `${so} of ${kJ(energyToWarm(HERBS.water, HERBS.start, HERBS.boil))} to boil` }];
    }
    if (model.stage === 'simmer' && model.gentle) return [water, power, { label: 'Simmering', value: `${Math.floor(model.minutes)} of ${HERBS.simmer} minutes` }];
    return [water, power, { label: `Steam: ${kJ(model.boiled)} ÷ ${whole(HERBS.latent / 1000)} kJ/kg`, value: `${steamFrom(Math.round(model.boiled / 1000) * 1000).toFixed(3)} kg` }];
  };

  return {
    get shot() {
      return views.shot;
    },
    start() {
      running = true;
      rig.setLive(true);
      fire = ctx.voice('noise', 900);
      bubble = ctx.voice('noise', 320);
      hands.start();
      views.look('weigh');
      addEventListener('keydown', onKey);
      draw(0);
    },
    update(dt) {
      saidFor = Math.max(0, saidFor - dt);
      step(dt);
      hands.update(dt);
    },
    get solved() {
      return finished && !working;
    },
    hint() {
      if (saidFor > 0) return said;
      const l = line();
      switch (model.stage) {
        case 'weigh': {
          if (working === 'pan' || !onHook) return 'Tip the herbs onto the paper.';
          if (model.right) return `Level: the moments are equal. Now drag the pan to the paper, to tip the ${l.short} out.`;
          const set = Math.abs(balancedMass(model.arm) - l.grams) < 0.1;
          if (!set) return `${l.grams} g × 5.0 cm = 20 g × ? cm. Work it out, then slide the brass weight to that mark.`;
          if (model.net > 0.5) return 'Too much. Drag a pinch from the pan back to the tray.';
          return model.pinches === 0 ? `Set for ${l.grams} g. Now drag a pinch of ${l.short} from the tray up to the pan.` : 'Still too light. Add another pinch, until the beam is level.';
        }
        case 'load':
          return !model.herbsIn ? 'Drag the paper to the clay pot and tip the herbs in.' : 'Drag the jug to the pot and pour in 0.50 kg of water.';
        case 'heat':
          if (model.shut) return 'The pot is nearly dry. Drag the jug to it and pour in more water.';
          return model.glow < 0.12 ? 'Drag the palm-leaf fan to and fro, to make the charcoal glow and boil the water.' : model.glow < 0.55 ? 'Fan faster: more air makes the charcoal burn harder.' : 'Well fanned! Watch the temperature climb.';
        case 'boil':
          if (model.shut) return 'The pot is nearly dry. Drag the jug to it and pour in more water.';
          return model.glow < 0.5 ? 'It boils at 100 °C. Can you make it hotter? Fan as fast as you can.' : 'Keep fanning, and watch the thermometer and the steam …';
        case 'simmer':
          if (model.shut) return 'The pot is nearly dry. Drag the jug to it and pour in more water.';
          return model.gentle ? 'Still 100 °C on a gentle fire. Watch the water draw the colour out of the herbs.' : 'It stayed at 100 °C: the energy only made more steam. Now stop fanning and let the fire die down.';
        case 'strain':
          return 'The 30 minutes are up. Drag the pot to the strainer and pour.';
        default:
          return 'The water, a solvent, dissolved the colour out of the herbs. The strainer kept the pieces back.';
      }
    },
    readout() {
      return model.stage === 'weigh' ? weighing() : cooking();
    },
    controls(): SimControl[] {
      const busy = !!working || !!held;
      if (model.stage === 'weigh') {
        const heavy = model.net > 0.5 && model.pinches > 0;
        return [
          { id: 'one', label: 'Weight in', disabled: busy || model.arm <= 0, run: () => slide(-1) },
          { id: 'two', label: 'Weight out', disabled: busy || model.arm >= HERBS.maxArm, run: () => slide(1) },
          { id: 'three', label: heavy ? 'Remove a pinch' : 'Add a pinch', disabled: busy, run: () => (heavy ? back() : add()) },
          { id: 'four', label: 'Tip the pan', disabled: busy || !model.right, run: tip },
        ];
      }
      return [
        { id: 'one', label: 'Tip the herbs in', disabled: busy || model.herbsIn, run: herbsIn },
        { id: 'two', label: 'Pour the water', disabled: busy || !wantsJug(), run: pourWater },
        { id: 'three', label: 'Fan the fire', disabled: !canFan() || held === 'fan', run: () => (auto = Math.max(auto, 0.9)) },
        { id: 'four', label: 'Strain the tea', disabled: busy || model.stage !== 'strain', run: strain },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      // (on a phone held upright the help line is hidden, so these tags point at the next thing to take hold of)
      const out: SimLabel[] = [];
      const tag = (id: keyof HerbRig['tags'], text: string, sub?: string) => {
        const at = (tagAt[id] ??= new THREE.Vector3());
        out.push({ id, position: rig.tags[id].getWorldPosition(at), text, sub });
      };
      const still = !held && !working;
      switch (model.stage) {
        case 'weigh': {
          if (views.view !== 'weigh') break;
          const set = Math.abs(balancedMass(model.arm) - line().grams) < 0.1;
          tag('weight', model.arm > 0.05 ? `${model.arm.toFixed(1)} cm` : `${HERBS.weight} g`, set || held === 'weight' ? `${HERBS.weight} g` : 'slide me');
          if (!still || !onHook) break;
          if (model.right) tag('pan', `${model.grams} g`, 'level: drag to the paper');
          else if (model.net > 0.5 && model.pinches > 0 && beam.resting) tag('pan', 'Too much', 'drag a pinch back');
          else if (set && model.pinches < 2) tag(herb(), cap(line().short), 'drag a pinch to the pan');
          break;
        }
        case 'load':
          if (still) tag(model.herbsIn ? 'jug' : 'paper', model.herbsIn ? 'Water' : 'Herbs', 'drag to the pot');
          break;
        case 'heat':
        case 'boil':
        case 'simmer':
          if (model.shut) tag('jug', 'Nearly dry!', 'drag more water in');
          else if (model.stage === 'heat' && idle > 0.6) tag('fan', 'Fan', 'drag to and fro, fast');
          else if (model.stage === 'boil') tag('stove', 'Boiling', 'fan harder: is it hotter?');
          else if (model.stage === 'simmer') tag('stove', model.gentle ? 'Simmering' : 'Still 100 °C', model.gentle ? 'watch the colour' : 'now stop fanning');
          break;
        case 'strain':
          if (still) tag('pot', 'Ready', 'drag to the strainer');
          break;
        default:
          tag('sieve', 'Residue', 'the pieces');
          tag('bowl', 'Filtrate', 'the coloured solution');
      }
      return out;
    },
    stop() {
      if (!running) {
        hands.dispose();
        return;
      }
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      fire?.stop();
      bubble?.stop();
      moves.length = 0;
      rig.setLive(false);
    },
  };
}
