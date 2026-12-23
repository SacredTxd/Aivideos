// The pulse table. The student carries the model hand to the wrist and lays its three fingers down: over the artery
// they feel a beat, anywhere else they do not. Pushing the hand down presses harder. At the pressure where the beat
// is clearest they start the stopwatch, count, and turn the brass dial to the rate. Then the wooden runner is pushed
// up the stairs, the beat quickens under the fingers, and they count again. Taps, buttons and keys do the same.
// The model (tcm-pulse.model.ts) holds the numbers; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import type { PulseRig } from '../../../world/exhibits/tcm/tcm-pulse';
import { Views, localView } from '../../../world/fair/views';
import { PULSE } from '../../data/tcm/tcm-pulse';
import { Hands, Turner, onPlane, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { DEPTH, PRESSES, PulseModel, perBreath, speedWord, type Press, type Under } from './tcm-pulse.model';

/** metres the hand sinks from the lightest touch to the hardest, and how far the pointer moves for that */
const SINK = 0.02;
const PULL = 0.11;
/** how high the hand is carried over the wrist */
const LIFT = 0.075;
/** the trace on the screen: samples, and seconds between them */
const SAMPLES = 160;
const EVERY = 0.025;
/** the places a button moves the fingers to, in cm from the middle of the wrist towards the thumb */
const ACROSS: readonly number[] = [-1.8, 0, PULSE.artery, 2.7];
/** turns of the dial: this many beats per minute for one full turn */
const PER_TURN = 50;

const NOTHING: Record<Exclude<Under, 'artery'>, string> = {
  bone: 'Nothing beats here. This is the edge of the bone. Try a little nearer the middle of the wrist.',
  tendons: 'Nothing beats here. These cords are tendons, which pull on the fingers. Try nearer the thumb.',
  little: 'No clear beat. The artery on the side of the little finger lies deeper. Try the side of the thumb.',
  hand: 'Too near the palm. Move back over the wrist, beside the bump of the bone.',
  muscle: 'Too far up the arm. Here the artery dives under muscle. Move towards the hand.',
  off: 'The fingers are beside the wrist. Lay them on it, on the side of the thumb.',
};

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as PulseRig;
  const model = new PulseModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const see = (k: keyof PulseRig['views'], halfWidth: number) => ({ shot: localView(rig.root, rig.views[k]), halfWidth });
  const views = new Views<keyof PulseRig['views'] | 'all'>(ctx.camera, { all: { shot: ctx.shot, halfWidth: 1 }, reach: see('reach', 0.54), short: see('short', 0.5), feel: see('feel', 0.6), set: see('set', 0.7), climb: see('climb', 0.56), why: see('why', 0.55) }, 'all');
  const quick = ctx.reducedMotion;

  const inverse = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const point = new THREE.Vector3();
  const target = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const FACING = new THREE.Vector3(0, 0, 1);

  /** the hand on show: where its middle finger is, its turn and lean */
  const hand = { at: rig.rest.at.clone(), turn: rig.rest.turn, lean: 0 };
  let where: 'rest' | 'carried' | 'down' = 'rest';
  /** pointer to finger while it is carried; picked up from the table, the pointer comes to sit behind the fingers */
  const offset = new THREE.Vector3();
  let settling = false;
  let pressing: { x: number; y: number; depth: number } | null = null;
  let depth: number = DEPTH.light;
  const trace: number[] = new Array(SAMPLES).fill(0);
  let since = 0;
  let head = -1;
  let running = false;
  let said = '';
  let saidFor = 0;
  let pushed = 0;
  let hop = 0;
  let shown = 0;
  let auto = false;
  let picked: { index: number; right: boolean } | null = null;
  let turner: Turner | null = null;
  let turned = 0;
  let wasStage = model.stage;
  let thump: ReturnType<SimContext['voice']> | null = null;
  let drawIn = 0;
  let tried = false;

  const local = (world: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return ray.copy(world).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };
  const say = (text: string, wrong = false, seconds = 6) => {
    said = text;
    saidFor = seconds;
    if (wrong) ctx.sound('wrong');
  };
  const feeling = (): boolean => model.stage === 'feel' || model.stage === 'count' || model.stage === 'set';

  /* ---------------- the hand ---------------- */
  /** Lay the fingers down at a place on the wrist; near the artery they settle into the groove over it. */
  const lay = (along: number, across: number) => {
    const before = model.under;
    model.place = { along, across };
    if (model.under === 'artery') model.place = { along: PULSE.guan, across: PULSE.artery };
    where = 'down';
    tried = true;
    if (model.under !== 'artery') say(NOTHING[model.under], false, 8);
    else {
      saidFor = 0;
      if (before !== 'artery') ctx.sound('find');
    }
  };
  const lift = () => {
    where = 'carried';
    model.place = null;
    depth = model.depth = DEPTH.light;
    saidFor = 0;
  };
  const press = (to: Press) => {
    depth = DEPTH[to];
    saidFor = 0;
    ctx.sound('tick');
  };
  const nudge = (way: 1 | -1) => {
    if (model.stage !== 'feel') return;
    const now = model.place?.across;
    if (now === undefined) return lay(PULSE.guan, ACROSS[1]);
    let i = ACROSS.reduce((best, x, k) => (Math.abs(x - now) < Math.abs(ACROSS[best] - now) ? k : best), 0);
    i = Math.min(ACROSS.length - 1, Math.max(0, i + way));
    depth = model.depth = DEPTH.light;
    lay(PULSE.guan, ACROSS[i]);
  };
  const harder = () => {
    if (where !== 'down') return nudge(1);
    press(PRESSES[(PRESSES.indexOf(model.press) + 1) % PRESSES.length]);
  };

  const carryTo = (world: THREE.Ray) => {
    const p = onPlane(local(world), point.set(0, rig.rest.at.y + 0.2, 0), UP, hit);
    if (!p) return;
    target.set(THREE.MathUtils.clamp(p.x + offset.x, -0.5, 0.5), 0, THREE.MathUtils.clamp(p.z + offset.z, -0.62, -0.1));
    const w = rig.toWrist(target.x, target.z);
    rig.onWrist(w.along, w.across, point);
    target.y = Math.max(point.y, rig.rest.at.y + 0.1) + LIFT;
  };
  const feel: Omit<Handle, 'enabled'> = {
    object: rig.grips.hand,
    onGrab(world) {
      saidFor = 0;
      if (where === 'down' && model.under === 'artery') {
        // on the artery the hand is pushed down, or eased off; pulled well aside it comes away
        const p = onPlane(local(world), point.copy(hand.at), FACING, hit);
        pressing = p ? { x: p.x, y: p.y, depth } : null;
        return;
      }
      const p = onPlane(local(world), point.set(0, rig.rest.at.y + 0.2, 0), UP, hit);
      offset.set(p ? hand.at.x - p.x : 0, 0, p ? hand.at.z - p.z : 0);
      settling = where === 'rest';
    },
    onDrag(world) {
      if (pressing) {
        const p = onPlane(local(world), point.copy(hand.at), FACING, hit);
        if (!p) return;
        const down = pressing.y - p.y;
        if (Math.abs(p.x - pressing.x) > 0.09 || down < -0.16) {
          if (model.stage === 'set') return;
          pressing = null;
          const q = onPlane(local(world), point.set(0, rig.rest.at.y + 0.2, 0), UP, hit);
          offset.set(q ? hand.at.x - q.x : 0, 0, q ? hand.at.z - q.z : 0);
          lift();
          return;
        }
        const was = model.press;
        depth = THREE.MathUtils.clamp(pressing.depth + (down / PULL) * 0.7, DEPTH.light, DEPTH.hard);
        model.depth = depth;
        if (model.press !== was) ctx.sound('tick');
        return;
      }
      if (where !== 'carried') lift();
      carryTo(world);
    },
    onRelease() {
      if (pressing) {
        pressing = null;
        depth = DEPTH[model.press];
        return;
      }
      if (where !== 'carried') return;
      const w = rig.toWrist(target.x, target.z);
      lay(w.along, w.across);
      if (model.under === 'off') say(NOTHING.off, false, 8);
    },
    onTap() {
      if (where === 'rest' || model.under !== 'artery') nudge(1);
      else harder();
    },
  };
  // a ring shows the hand while it lies on the table; after that it can still be taken, without one
  hands.add({ ...feel, hint: true, enabled: () => feeling() && where === 'rest' });
  hands.add({ ...feel, enabled: () => feeling() && where !== 'rest' });

  /* ---------------- the stopwatch and the dial ---------------- */
  const startClock = () => {
    pushed = 1;
    if (model.stage === 'set') model.again();
    if (model.stage !== 'feel') return;
    if (model.under !== 'artery') return say(where === 'down' ? 'There is no beat to count here. Find the artery first.' : 'Lay the three fingers on the wrist first, and find the beat.', true);
    if (!model.start()) return say(`The beat is ${model.press === 'light' ? 'faint: press a little harder' : 'nearly gone: the artery is squeezed shut, so ease off'}. Count where it is clearest.`, true);
    ctx.sound('click');
    say(`Count every beat until the red hand has gone ${model.window === 30 ? 'once' : 'half way'} round: ${model.window} s.`, false, 5);
  };
  hands.add({ object: rig.grips.clock, hint: true, enabled: () => model.stage === 'feel' && model.clear, onTap: startClock });
  hands.add({ object: rig.grips.clock, enabled: () => model.stage === 'set' || (model.stage === 'feel' && !model.clear), onTap: startClock });

  const turn = (by: number) => {
    if (model.stage !== 'set') return;
    model.turn(by);
    saidFor = 0;
    ctx.sound('tick');
  };
  const check = () => {
    const body = model.body;
    const n = Math.round(model.beatsInWindow);
    const s = model.window;
    const v = model.check();
    if (!v) return;
    if (v === 'right') {
      ctx.sound('right');
      say(`Yes. ${n} beats in ${s} s, and ${n} × ${60 / s} = ${PULSE[body]} beats per minute. Tradition calls this speed ${speedWord(PULSE[body])}.`, false, 9);
    } else if (v === 'count') say(`${model.dial} is about the count in ${s} s. A rate is for one minute, 60 s. How many times does ${s} s fit into 60 s?`, true, 10);
    else say(`Too ${v}. Multiply your count by ${60 / s}. Not sure of the count? Press the stopwatch to count again.`, true, 10);
  };
  hands.add({
    object: rig.grips.dial,
    hint: true,
    enabled: () => model.stage === 'set',
    onGrab(world) {
      rig.root.updateWorldMatrix(true, false);
      const d = rig.dialAxis;
      turner = new Turner(d.centre.clone().applyMatrix4(rig.root.matrixWorld), d.axis.clone().transformDirection(rig.root.matrixWorld), d.zero.clone().transformDirection(rig.root.matrixWorld));
      turner.grab(world);
      turned = 0;
    },
    onDrag(world) {
      if (!turner) return;
      // clockwise turns the number up
      turned -= (turner.drag(world) / (Math.PI * 2)) * PER_TURN;
      const whole = Math.trunc(turned);
      if (!whole) return;
      turned -= whole;
      turn(whole);
    },
    onRelease() {
      turner = null;
    },
    onTap: check,
  });

  /* ---------------- the runner ---------------- */
  const climb = (to: number) => {
    const was = Math.floor(model.climbed * 6 + 1e-6);
    model.climb(to);
    if (Math.floor(model.climbed * 6 + 1e-6) !== was) {
      ctx.sound('tick');
      hop = 1;
    }
  };
  hands.add({
    object: rig.grips.runner,
    hint: true,
    enabled: () => model.stage === 'climb',
    onGrab() {
      auto = false;
      saidFor = 0;
    },
    onDrag(world) {
      const p = onPlane(local(world), rig.runnerAt(model.climbed, point), FACING, hit);
      // the runner takes the stairs one after another, however fast the hand goes
      if (p) climb(Math.min(rig.upStairs(p.x), model.climbed + 0.05));
    },
    onTap() {
      auto = true;
    },
  });

  /* ---------------- the reason ---------------- */
  const choose = (i: number) => {
    if (model.stage !== 'why') return;
    const right = model.explain(i);
    picked = { index: i, right };
    drawIn = 0;
    if (right) ctx.sound('right');
    else say(i === 0 ? 'The heart does not make blood. It pumps the blood that is already there. Try another reason.' : 'An artery does not squeeze the blood along by itself. The push comes from the heart. Try another reason.', true, 9);
  };
  rig.grips.reasons.forEach((object, i) => hands.add({ object, enabled: () => model.stage === 'why', onTap: () => choose(i) }));

  const main = () => {
    if (model.stage === 'feel') startClock();
    else if (model.stage === 'set') check();
    else if (model.stage === 'climb') auto = true;
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (/^Arrow(Up|Down|Left|Right)$/.test(ev.code)) {
      const way = ev.code.slice(5);
      if (model.stage === 'set') turn({ Up: 10, Down: -10, Left: -1, Right: 1 }[way] ?? 0);
      else if (way === 'Up') nudge(-1);
      else if (way === 'Down') nudge(1);
    } else if (ev.code === 'KeyP') {
      if (model.stage === 'feel' && !ev.repeat) harder();
    } else if (ev.code === 'KeyF') {
      if (!ev.repeat) main();
    } else return;
    ev.preventDefault();
  };

  /* ---------------- each frame ---------------- */
  const stepHand = (dt: number) => {
    const k = quick ? 1 : 1 - Math.exp(-dt * 14);
    // the hand follows its pressure with a little lag, so a button press is felt as a push
    if (where === 'down' && !pressing) model.depth += (depth - model.depth) * k;
    let turnTo = 0;
    let leanTo = 0;
    if (where === 'rest') {
      point.copy(rig.rest.at);
      turnTo = rig.rest.turn;
    } else if (where === 'carried') {
      point.copy(target);
      if (settling) {
        offset.x += (0 - offset.x) * (quick ? 1 : 1 - Math.exp(-dt * 5));
        offset.z += (-0.1 - offset.z) * (quick ? 1 : 1 - Math.exp(-dt * 5));
      }
      leanTo = 0.12;
    } else if (model.place) {
      rig.onWrist(model.place.along, model.place.across, point);
      point.y -= (model.depth - DEPTH.light) * SINK - 0.002;
      // the fingertips are nudged up by each beat
      point.y += model.push * 0.006;
      leanTo = -0.05 * model.depth;
    }
    hand.at.lerp(point, k);
    hand.turn += (turnTo - hand.turn) * k;
    hand.lean += (leanTo - hand.lean) * k;
    rig.setHand(hand.at, hand.turn, hand.lean);
  };

  const step = (dt: number) => {
    if (auto && model.stage === 'climb') climb(model.climbed + dt / (quick ? 0.5 : 2.4));
    const before = model.stage;
    const began = model.step(dt);
    if (began && model.felt > 0.05) head = 0;
    else if (began) head = 0;
    // the bulge crosses the window in about a third of a second: slower than life, so that it can be seen
    if (head >= 0) head += dt * 3.2;
    if (head > 2) head = -1;
    rig.setBeat(head < 0 ? -1 : head, head < 0 ? 0 : 0.85 + 0.35 * model.climbed);
    // the blood itself moves on far more slowly, a little faster just after each beat
    const p = model.phase % 1;
    rig.flow(dt * (0.02 + 0.11 * Math.exp(-(((p - 0.2) / 0.16) ** 2))) * (model.rate / PULSE.rest));

    since += dt;
    while (since >= EVERY) {
      since -= EVERY;
      trace.shift();
      trace.push(model.push);
    }
    thump?.set(Math.min(0.34, model.push * 0.26), 58 + 14 * model.push);
    stepHand(dt);

    shown += (model.climbed - shown) * (quick ? 1 : 1 - Math.exp(-dt * 16));
    hop = Math.max(0, hop - dt * 5);
    rig.setRunner(model.stage === 'climb' ? model.climbed : shown, Math.sin(Math.PI * hop) * 0.012);
    pushed = Math.max(0, pushed - dt * 4);
    rig.setClock(model.clock.t / 30, pushed);
    rig.setDial((-(model.dial - PULSE.dial.start) / PER_TURN) * Math.PI * 2);

    if (before === 'count' && model.stage === 'set') {
      ctx.sound('bell');
      saidFor = 0;
    } else if (before === 'count' && model.stage === 'feel') say('The fingers lost the beat, so the count has stopped. Find it again.', true);
    if (model.stage !== wasStage) {
      if (wasStage === 'climb') {
        auto = false;
        ctx.sound('ping');
        saidFor = 0;
      }
      wasStage = model.stage;
      drawIn = 0;
    }
    const want = model.stage === 'set' ? 'set' : model.stage === 'climb' ? 'climb' : model.stage === 'why' || model.stage === 'done' ? 'why' : where === 'down' ? 'feel' : ctx.camera.aspect < 0.9 ? 'reach' : ctx.camera.aspect > 1.9 ? 'short' : 'feel';
    if (views.view !== want) views.look(want);
    views.update(dt, quick);

    drawIn -= dt;
    if (drawIn <= 0) {
      drawIn = 1 / 15;
      paint();
    }
  };
  const paint = () =>
    rig.draw({
      mode: model.stage === 'why' || model.stage === 'done' ? 'why' : 'feel',
      trace,
      heading: where !== 'down' ? 'What the fingertips feel' : model.under !== 'artery' ? 'Nothing beats here' : model.press === 'medium' ? 'A clear beat' : model.press === 'light' ? 'A faint beat' : 'Hardly any beat',
      rates: model.found,
      dial: model.stage === 'set' || model.found.rest !== null ? model.dial : null,
      picked,
    });

  /* ---------------- what the panel says ---------------- */
  const UNDER: Record<Under, string> = { artery: 'Radial artery', bone: 'Bone', tendons: 'Tendons', little: 'Little finger side', hand: 'Edge of the palm', muscle: 'Muscle', off: 'Not on the wrist' };
  const rateOf = (b: 'rest' | 'stairs'): string => (model.found[b] === null ? '?' : `${model.found[b]}`);

  return {
    get shot() {
      return views.shot;
    },
    start() {
      running = true;
      rig.setLive(true);
      thump = ctx.voice('sine', 60);
      hands.start();
      views.look('feel');
      addEventListener('keydown', onKey);
      paint();
    },
    update(dt) {
      saidFor = Math.max(0, saidFor - dt);
      step(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (saidFor > 0) return said;
      switch (model.stage) {
        case 'feel':
          if (where === 'rest') return 'Drag the hand to the wrist and lay its three fingers down. Where can you feel a beat?';
          if (where === 'carried') return 'The middle finger goes on guan, beside the bump of the bone on the thumb side.';
          if (model.under !== 'artery') return NOTHING[model.under];
          if (model.press === 'light') return 'A light touch, and a faint beat. Push the hand down: how hard must you press to feel it best?';
          if (model.press === 'hard') return 'Pressed hard, the artery is squeezed shut and the beat fades. Ease off a little.';
          return model.body === 'rest' ? 'Here the beat is clearest. Press the stopwatch and count for 30 s.' : 'The beat is faster and stronger now. Count at once, for 15 s: a real pulse soon slows down again.';
        case 'count':
          return `Count every beat: ${Math.floor(model.clock.t)} s of ${model.window} s.`;
        case 'set':
          return `You counted for ${model.window} s. Work out the beats in 60 s, turn the dial to that number, then tap it to check.`;
        case 'climb':
          return 'Now drag the wooden runner up the stairs, and watch what happens under the fingers.';
        case 'why':
          return 'The pulse has become faster and stronger. Press the best reason on the screen.';
        default:
          return `Yes. Working muscles respire faster and need more oxygen and glucose, so the pulse rate rose by ${PULSE.stairs - PULSE.rest} beats per minute.`;
      }
    },
    readout(): SimReadout[] {
      const down = where === 'down';
      const s = model.stage;
      const clock: SimReadout =
        s === 'count'
          ? { label: 'Stopwatch', value: model.clock.state === 'armed' ? 'Ready …' : `${Math.floor(model.clock.t)} s of ${model.window} s` }
          : s === 'set'
            ? { label: 'Your dial', value: `${model.dial} beats per minute` }
            : { label: 'Rate at rest, after the stairs', value: `${rateOf('rest')}, ${rateOf('stairs')} beats per minute`, ...(model.found.stairs !== null ? { tone: 'ok' as const } : {}) };
      const breath: SimReadout =
        s === 'why' || s === 'done'
          ? { label: 'In the words of tradition', value: `${speedWord(PULSE.rest)}, then ${speedWord(PULSE.stairs)}` }
          : model.found.rest !== null && s === 'climb'
            ? { label: `With ${PULSE.breaths} breaths a minute`, value: `${PULSE.rest} ÷ ${PULSE.breaths} = ${perBreath(PULSE.rest, PULSE.breaths)} beats to a breath` }
            : { label: 'Pressure', value: down ? `${model.press[0].toUpperCase()}${model.press.slice(1)}` : 'None' };
      return [{ label: 'Under the middle finger', value: down ? UNDER[model.under] : 'Nothing yet', ...(down && model.under === 'artery' ? { tone: 'ok' as const } : {}) }, breath, clock];
    },
    controls(): SimControl[] {
      const s = model.stage;
      if (s === 'set')
        return [
          { id: 'one', label: '1 less', run: () => turn(-1) },
          { id: 'two', label: '1 more', run: () => turn(1) },
          { id: 'three', label: '10 more', run: () => turn(10) },
          { id: 'four', label: 'Check the rate', run: check },
          { id: 'five', label: 'Recount', run: startClock },
        ];
      if (s === 'why' || s === 'done') return [...(['one', 'two', 'three'] as const).map((id, i) => ({ id, label: `Reason ${'ABC'[i]}`, disabled: s === 'done', run: () => choose(i) })), { id: 'four', label: 'Run upstairs', disabled: true, run: () => {} }, { id: 'five', label: 'Recount', disabled: true, run: () => {} }];
      const feel = s === 'feel';
      const at = model.place?.across ?? 0;
      return [
        { id: 'one', label: 'Little finger side', disabled: !feel || (where === 'down' && at <= ACROSS[0] + 0.1), run: () => nudge(-1) },
        { id: 'two', label: where === 'down' ? 'Thumb side' : 'Lay hand down', disabled: !feel || at >= ACROSS[3] - 0.1, run: () => nudge(1) },
        { id: 'three', label: model.press === 'hard' ? 'Ease right off' : 'Press harder', disabled: !feel || where !== 'down', run: harder },
        { id: 'four', label: s === 'climb' ? 'Run upstairs' : 'Stopwatch', disabled: s === 'count' || auto, run: main },
        { id: 'five', label: 'Recount', disabled: true, run: () => {} },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      const at = (o: THREE.Object3D): THREE.Vector3 => o.getWorldPosition(new THREE.Vector3());
      const onArm = (along: number, across: number, up: number): THREE.Vector3 => {
        const p = rig.onWrist(along, across, new THREE.Vector3());
        p.y += up;
        return rig.root.localToWorld(p);
      };
      switch (model.stage) {
        case 'feel':
          if (where === 'rest') out.push({ id: 'hand', position: rig.root.localToWorld(rig.rest.at.clone().add(new THREE.Vector3(-0.1, 0.14, 0))), text: 'Three fingers', sub: 'drag to the wrist' });
          else if (where === 'carried') out.push({ id: 'guan', position: onArm(PULSE.guan, 0.2, 0.03), text: 'guan 关', sub: 'beside the bump' });
          else if (model.under !== 'artery') out.push({ id: 'none', position: onArm(model.place!.along, model.place!.across - 1.2, 0.09), text: model.under === 'off' ? 'Beside the wrist' : 'No beat', sub: 'move the hand' });
          else {
            if (model.clear) out.push({ id: 'places', position: onArm(PULSE.guan, PULSE.artery - 2.4, 0.05), text: '尺 关 寸', sub: 'chi, guan, cun' }, { id: 'clock', position: at(rig.tags.clock), text: 'Stopwatch', sub: 'press to count' });
            else out.push({ id: 'press', position: onArm(PULSE.guan, PULSE.artery - 1.2, 0.12), text: model.press === 'light' ? 'Faint' : 'Squeezed shut', sub: model.press === 'light' ? 'push down' : 'ease off' });
          }
          if (!tried) out.push({ id: 'window', position: at(rig.tags.window), text: 'Radial artery', sub: 'where does it go?' });
          break;
        case 'count':
          out.push({ id: 'clock', position: at(rig.tags.clock), text: `${Math.floor(model.clock.t)} s`, sub: 'count the beats' });
          break;
        case 'set':
          out.push({ id: 'dial', position: at(rig.tags.dial), text: 'Beats in 60 s?', sub: 'turn, then tap to check' });
          break;
        case 'climb':
          out.push({ id: 'runner', position: rig.root.localToWorld(rig.runnerAt(model.climbed, new THREE.Vector3()).add(new THREE.Vector3(0, 0.25, 0))), text: 'Runner', sub: model.climbed > 0 ? `${Math.round(model.rate)} per minute` : 'drag up the stairs' });
          break;
        default:
      }
      return out;
    },
    stop() {
      running = false;
      thump?.stop();
      thump = null;
      removeEventListener('keydown', onKey);
      hands.dispose();
      rig.setLive(false);
    },
  };
}

