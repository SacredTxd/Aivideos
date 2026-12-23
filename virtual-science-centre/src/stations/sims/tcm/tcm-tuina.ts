// The tuina bench. The student takes a wooden hand off the frame, sets it on the bag of rice and drags it down:
// the further down, the harder the push, and the dial shows it in newtons. First the palm and then the thumb are
// held at 40 N; last, the rolling hand is dragged left and right with the push kept on. Buttons and keys do the same.
// The model (tcm-tuina.model.ts) holds the physics; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { PLANE_Z, ROLL_RADIUS, SURFACE, sinkOf, type Hollow, type TuinaRig } from '../../../world/exhibits/tcm/tcm-tuina';
import { Views, localView } from '../../../world/fair/views';
import { ARROW, ForceArrow } from '../../arrows';
import { TUINA } from '../../data/tcm/tcm-tuina';
import { Hands, onPlane, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { TOOLS, TuinaModel, dent, isPress, pressure, squareMetres, steady, type Press, type Tool } from './tcm-tuina.model';

const NAME: Record<Tool, string> = { palm: 'palm', elbow: 'elbow', thumb: 'thumb', fist: 'rolling hand' };
const CAP: Record<Press, string> = { palm: 'Palm', elbow: 'Elbow', thumb: 'Thumb' };
/** a pressure in pascals, with a space between the thousands from five figures on */
export const pa = (p: number): string => `${p >= 10_000 ? String(Math.round(p)).replace(/\B(?=(\d{3})+$)/g, '\u00a0') : Math.round(p)}\u00a0Pa`;
const AREA: Record<Press, string> = { palm: '0.010 m²', elbow: '0.0010 m²', thumb: '0.0004 m²' };
const at40 = (t: Press): string => pa(pressure(TUINA.target, TUINA.area[t]));
/** how far below the bag's top the pointer has to go for each newton, in metres */
const PULL = 0.005;
/** the furthest the rolling hand turns to either side, in radians, and how far the pointer goes for it, in metres */
const TURN = 0.62;
const REACH = 0.095;
const FACING = new THREE.Vector3(0, 0, 1);
const DOWN = new THREE.Vector3(0, -1, 0);
/** length of the arrow of the push, in metres for each newton: the same 40 N is always the same length */
const ARROW_PER_N = 0.0036;

interface Flight {
  tool: Tool;
  from: { x: number; y: number };
  to: { x: number; y: number };
  t: number;
  seconds: number;
  then?: () => void;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as TuinaRig;
  const model = new TuinaModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  // the whole frame while a hand is being chosen, and a closer look at the bag while it is being pressed
  const views = new Views<'frame' | 'bag'>(ctx.camera, { frame: { shot: ctx.shot, halfWidth: 0.72 }, bag: { shot: localView(rig.root, rig.nearView), halfWidth: 0.44 } }, 'frame');
  /** seconds the closer look lasts after a hand has held the mark */
  let linger = 0;
  const at = Object.fromEntries(TOOLS.map((t) => [t, { ...rig.home(t) }])) as Record<Tool, { x: number; y: number }>;
  const toLocal = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const plane = new THREE.Vector3(0, 0, PLANE_Z);
  let flights: Flight[] = [];
  let holding: Tool | null = null;
  const grab = { x: 0, y: 0 };
  /** the push asked for, by the hand or by the buttons, and the one the bag feels now */
  let aim = 0;
  let push = 0;
  /** where the rolling hand is asked to be, −1 to 1, and where it is */
  let lean = 0;
  let leaning = 0;
  /** a roll by button: seconds since it began */
  let rolling: number | null = null;
  let missed = 0;
  /** what the last thing held at the mark was, so that the hint can speak about it */
  let last: Press | null = null;
  /** the hollow the last hand left, which fills in slowly */
  let print: Hollow | null = null;
  let crunch: { set(level: number, freq?: number): void; stop(): void } | null = null;
  let running = false;
  const arrow = new ForceArrow(ARROW.push, 0.0085);
  rig.root.add(arrow.object);
  const tail = new THREE.Vector3();
  const tagAt = new THREE.Vector3();
  /** a hand has reached the bag, so the ring that shows what to take first has done its work */
  let landed = false;

  const point = (world: THREE.Ray): THREE.Vector3 | null => {
    rig.root.updateWorldMatrix(true, false);
    return onPlane(ray.copy(world).applyMatrix4(toLocal.copy(rig.root.matrixWorld).invert()), plane, FACING, hit);
  };
  const flying = (tool: Tool): boolean => flights.some((f) => f.tool === tool);
  const fly = (tool: Tool, to: { x: number; y: number }, then?: () => void) => {
    flights = flights.filter((f) => f.tool !== tool);
    flights.push({ tool, from: { ...at[tool] }, to, t: 0, seconds: ctx.reducedMotion ? 0.05 : 0.45, then });
  };
  /** Take whatever is on the bag off it. */
  const clear = (home: boolean) => {
    const t = model.tool;
    if (!t) return;
    if (push > 1) print = { tool: t, x: spot(), depth: dent(t, push) };
    model.fit(null);
    aim = push = lean = leaning = 0;
    rolling = null;
    if (home) fly(t, rig.home(t));
  };
  const settle = (tool: Tool) => {
    if (model.tool && model.tool !== tool) clear(true);
    if (model.tool === tool) return;
    model.fit(tool);
    aim = push = lean = leaning = 0;
    ctx.sound('click');
    landed = true;
  };
  /** where along the bag the hand is touching */
  const spot = (): number => (model.tool === 'fist' ? leaning * TURN * ROLL_RADIUS : model.tool ? at[model.tool].x : 0);
  /** by button: carry a hand to the bag */
  const use = (tool: Tool) => {
    if (holding || model.tool === tool || flying(tool)) return;
    clear(true);
    fly(tool, { x: 0, y: SURFACE }, () => settle(tool));
  };
  const change = (by: number) => {
    if (holding || !model.tool) return;
    aim = Math.min(TUINA.full, Math.max(0, aim + by));
  };
  const rollOnce = () => {
    if (model.tool === 'fist' && rolling === null && !holding) rolling = 0;
  };

  const handle = (tool: Tool): Handle => ({
    object: rig.grips[tool],
    onGrab(world) {
      const p = point(world);
      if (!p) return;
      flights = flights.filter((f) => f.tool !== tool);
      if (model.tool && model.tool !== tool) clear(true);
      holding = tool;
      rolling = null;
      aim = 0;
      // the pointer's height, not the hand's, sets the push: take hold as if the hand were not yet pressing
      grab.x = at[tool].x - p.x;
      grab.y = (model.tool === tool ? SURFACE : at[tool].y) - p.y;
    },
    onDrag(world) {
      const p = point(world);
      if (!p || holding !== tool) return;
      const x = p.x + grab.x;
      const y = p.y + grab.y;
      const on = model.tool === tool;
      const wide = tool === 'fist' ? 0.2 : 0.14;
      if (Math.abs(x) < (on ? wide + 0.04 : 0.13) && y < SURFACE + (on ? 0.03 : 0)) {
        if (!on) settle(tool);
        aim = steady((SURFACE - y) / PULL, tool === 'fist' ? 12 : 7);
        if (tool === 'fist') {
          at.fist.x = 0;
          lean = Math.min(1, Math.max(-1, x / REACH));
        } else at[tool].x = Math.min(0.05, Math.max(-0.05, x));
        return;
      }
      if (on) clear(false);
      at[tool].x = Math.min(0.72, Math.max(-0.72, x));
      // it cannot go down through the bag or the plates
      at[tool].y = Math.min(1.24, Math.max(Math.abs(x) < 0.26 ? SURFACE : 0.95, y));
    },
    onRelease() {
      holding = null;
      aim = 0;
      lean = 0;
      if (model.tool !== tool) fly(tool, rig.home(tool));
    },
  });
  // the palm has a second handle with a ring round it, for as long as no hand has reached the bag
  hands.add({ ...handle('palm'), hint: true, enabled: () => !landed });
  for (const tool of TOOLS) hands.add(handle(tool));

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (digit >= 0) use(TOOLS[digit]);
    else if (e.code === 'ArrowDown') change(e.repeat ? 5 : 10);
    else if (e.code === 'ArrowUp') change(e.repeat ? -5 : -10);
    else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      if (model.tool === 'fist' && !holding) lean = e.code === 'ArrowLeft' ? -1 : 1;
    } else return;
    e.preventDefault();
  };

  /** what the button for the next hand puts on the bag */
  const nextTool = (): Tool => (model.stage === 'palm' ? 'palm' : model.stage === 'thumb' ? 'thumb' : 'fist');

  const draw = () => {
    const t = model.tool;
    const hollows: Hollow[] = print ? [print] : [];
    for (const tool of TOOLS) {
      if (tool !== t) rig.setHand(tool, at[tool].x, at[tool].y);
      else {
        const depth = dent(tool, push);
        hollows.push({ tool, x: spot(), depth });
        rig.setHand(tool, at[tool].x, SURFACE - sinkOf(push) - depth, tool === 'fist' ? leaning * TURN : 0);
      }
    }
    rig.setPush(push);
    rig.setBag(hollows);
    // the push, drawn beside the hand that gives it, with its point at the top of the bag
    const long = push * ARROW_PER_N;
    const x = spot() + (t === 'palm' ? 0.1 : 0.075);
    arrow.set(tail.set(x, SURFACE + 0.01 + long, PLANE_Z + 0.05), DOWN, t ? long : 0);
    rig.tag.position.set(x + 0.075, SURFACE + 0.02 + long * 0.5, PLANE_Z + 0.05);
  };

  return {
    get shot() {
      return views.shot;
    },
    start() {
      running = true;
      rig.busy = true;
      crunch = ctx.voice('noise', 1500);
      hands.start();
      addEventListener('keydown', onKey);
      draw();
    },
    update(dt) {
      missed = Math.max(0, missed - dt);
      for (const f of [...flights]) {
        f.t = Math.min(1, f.t + dt / f.seconds);
        const k = f.t * f.t * (3 - 2 * f.t);
        at[f.tool].x = f.from.x + (f.to.x - f.from.x) * k;
        at[f.tool].y = f.from.y + (f.to.y - f.from.y) * k + Math.sin(Math.PI * k) * 0.1;
        if (f.t < 1) continue;
        flights = flights.filter((x) => x !== f);
        f.then?.();
      }
      const was = push;
      const leant = leaning;
      if (rolling !== null) {
        // a roll by button: out to the right, back to the left and up again
        rolling += dt / 0.44;
        lean = rolling < 0.45 ? 1 : rolling < 0.9 ? -1 : 0;
        if (rolling >= 1) rolling = null;
      }
      if (model.tool) {
        push += (aim - push) * (1 - Math.exp(-dt * 16));
        if (Math.abs(aim - push) < 0.3) push = aim;
        const turn = (lean - leaning) * (1 - Math.exp(-dt * 26));
        leaning += turn;
        at[model.tool].y = SURFACE;
      }
      model.push(push);
      if (model.tool === 'fist' && Math.abs(leaning) > 0.5) {
        const e = model.roll(leaning > 0 ? 1 : -1);
        if (e === 'missed') missed = 2.5;
        else if (e === 'roll') ctx.sound('tick');
        else if (e === 'rolled') ctx.sound('ping');
      }
      for (const e of model.step(dt)) {
        if (e === 'mark' && model.tool !== 'fist') ctx.sound('tick');
        if (e === 'held' && isPress(model.tool)) {
          last = model.tool;
          linger = 1.6;
          ctx.sound('ping');
        }
      }
      linger = Math.max(0, linger - dt);
      const busy = model.tool !== null && push > 3 && (isPress(model.tool) ? !model.done[model.tool] || linger > 0 : !model.solved);
      views.look(busy ? 'bag' : 'frame');
      views.update(dt, ctx.reducedMotion);
      if (print) {
        print.depth *= Math.exp(-dt / 2.2);
        if (print.depth < 0.0004) print = null;
      }
      // the rice shifts and crunches as the push changes and as the hand rolls
      const stir = dt > 0 ? (Math.abs(push - was) * 0.012 + (push > 4 ? Math.abs(leaning - leant) * 0.1 : 0)) / dt : 0;
      crunch?.set(Math.min(0.16, stir * 0.16), 1500);
      draw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      const t = model.tool;
      const n = model.reading;
      if (model.stage === 'done') return `Ten rolls${model.pace ? ` at about ${Math.round(model.pace)} a minute` : ''}. Experts were measured at about ${TUINA.expert[0]} to ${TUINA.expert[1]} a minute.`;
      if (t === 'fist' && model.stage === 'roll') {
        if (missed > 0 || (n > 0 && !model.inBand)) return n > TUINA.target ? 'Too hard: ease off until the needle is near 40 N, then keep rolling.' : 'Push down until the needle is near 40 N, and keep the push on as you roll.';
        if (n === 0) return 'Drag the rolling hand down to push, then drag left and right to roll it over the bag.';
        return model.rolls === 0 ? 'Now roll: drag left and right, and keep the push on.' : `${model.rolls} of ${TUINA.rolls} rolls. Keep the push on and keep it even.`;
      }
      if (isPress(t) && !model.done[t]) {
        if (n === 0) return `Drag the ${NAME[t]} down into the bag to push. Stop when the needle points to 40 N.`;
        if (model.inBand) return `That is ${n} N. Hold it there.`;
        return n < TUINA.target ? `${n} N so far. Drag further down, until the needle is in the green band.` : `${n} N is too hard. Ease off to the green band at 40 N.`;
      }
      if (model.stage === 'palm') return t ? 'Start with the palm: take it from the frame and set it on the bag.' : 'Take the wooden palm from the frame and drag it onto the bag of rice.';
      if (model.stage === 'thumb') return last === 'palm' ? `The palm at 40 N: ${at40('palm')}, and the bag hardly dents. Now give the thumb the same 40 N.` : 'Now the thumb: take it from the frame, and push with the same 40 N.';
      if (last === 'elbow') return `The elbow at 40 N: ${at40('elbow')}, in between the other two. Now take the rolling hand to the bag.`;
      return `The same 40 N, but ${at40('thumb')} and a deep dent. Now take the rolling hand to the bag. You can try the elbow too.`;
    },
    readout() {
      const t = model.tool;
      const n = model.reading;
      const first: SimReadout = { label: 'Push on the bag', value: `${n} N` };
      let second: SimReadout = { label: 'Pressure under the hand', value: 'No hand on the bag yet' };
      if (isPress(t)) second = { label: `Pressure under the ${NAME[t]}`, value: n ? `${n} N ÷ ${AREA[t]} = ${pa(model.pressure)}` : `Area ${TUINA.area[t]} cm² = ${AREA[t]}` };
      else if (t === 'fist' || model.solved) second = { label: 'Your pace', value: model.pace ? `${Math.round(model.pace)} rolls a minute. Experts: about ${TUINA.expert[0]} to ${TUINA.expert[1]}` : `Experts roll about ${TUINA.expert[0]} to ${TUINA.expert[1]} times a minute` };
      const d = model.done;
      const list = (['palm', 'elbow', 'thumb'] as Press[]).filter((x) => d[x]).map((x) => `${CAP[x]} ${at40(x)}`);
      // (on a phone the panel has no room for the help line, so this tile also says what to do next)
      const next = model.stage === 'palm' ? 'Push the palm to 40 N and hold it' : model.stage === 'thumb' ? 'Now the thumb, to 40 N' : '25 times as much! Now the rolling hand';
      let third: SimReadout = { label: list.length ? 'Held at 40 N' : 'Your task', value: [...list, next].join('. ') };
      if (t === 'fist' || model.solved) third = { label: 'Rolls', value: model.stage === 'roll' && model.rolls === 0 ? `Push, then drag left and right: 0 of ${TUINA.rolls}` : `${model.rolls} of ${TUINA.rolls}`, ...(model.solved ? { tone: 'ok' as const } : {}) };
      return [first, second, third];
    },
    controls() {
      const t = model.tool;
      const next = nextTool();
      const list: SimControl[] = [
        { id: 'less', label: 'Ease off', disabled: !t || aim <= 0, run: () => change(-10) },
        { id: 'more', label: 'Push harder', disabled: !t || aim >= TUINA.full, run: () => change(10) },
        { id: 'next', label: next === 'fist' ? 'Rolling hand' : CAP[next], disabled: t === next || flying(next), run: () => use(nextTool()) },
        { id: 'elbow', label: 'Elbow', disabled: t === 'elbow' || flying('elbow'), run: () => use('elbow') },
        { id: 'roll', label: 'Roll', disabled: t !== 'fist', run: rollOnce },
      ];
      return list;
    },
    labels(): SimLabel[] {
      if (!running || !model.tool || model.reading < 4) return [];
      return [{ id: 'push', position: rig.tag.getWorldPosition(tagAt), text: `${model.reading} N` }];
    },
    stop() {
      if (running) removeEventListener('keydown', onKey);
      running = false;
      hands.dispose();
      arrow.dispose();
      crunch?.stop();
      crunch = null;
      for (const tool of TOOLS) rig.setHand(tool, rig.home(tool).x, rig.home(tool).y);
      rig.setPush(0);
      rig.setBag([]);
      rig.busy = false;
    },
  };
}

/** The area of a hand in square metres as the panel writes it, for the unit test. */
export const areaShown = (t: Press): [string, number] => [AREA[t], squareMetres(TUINA.area[t])];
