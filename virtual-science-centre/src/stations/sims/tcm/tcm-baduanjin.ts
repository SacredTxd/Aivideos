// The tilting board. The student lifts the red handle and the board tilts, until the wooden figure goes over and
// lands on the mat; it then stands itself up again. On a level board its feet can be dragged apart into the horse
// stance, it can be turned side on by dragging its body, and side on its heels can be lifted. Buttons and keys do the same.
// The model (tcm-baduanjin.model.ts) holds the physics; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { FIGURE_Z, HINGE, STAND_X, type BaduanjinRig, type Figure } from '../../../world/exhibits/tcm/tcm-baduanjin';
import { Views, localView } from '../../../world/fair/views';
import { STANCE } from '../../data/tcm/tcm-baduanjin';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { BoardModel, degrees, toppleAngle, working, type Facing, type Stand } from './tcm-baduanjin.model';

const RAD = Math.PI / 180;
const K = STANCE.scale;
const NAME: Record<Stand, string> = { together: 'Feet together', horse: 'Horse stance', flat: 'Side on, feet flat', toes: 'On its toes' };
const ORDER: Stand[] = ['together', 'horse', 'flat', 'toes'];
const HANDLE_Z = 0.015;
const FACING = new THREE.Vector3(0, 0, 1);
/** how far a drag across the body turns it side on, and how far up a drag lifts its heels, in metres */
const TURN_BY = 0.2;
const LIFT_BY = 0.07;
/** seconds the figure lies on the mat before it stands up again, and seconds that takes */
const LIE = 1.5;
const RISE = 1.1;

const ease = (t: number): number => t * t * (3 - 2 * t);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as BaduanjinRig;
  const model = new BoardModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const views = new Views<'stand' | 'fall'>(ctx.camera, { stand: { shot: ctx.shot, halfWidth: 0.76 }, fall: { shot: localView(rig.root, rig.fallView), halfWidth: 1.0 } }, 'stand');
  const shown: Figure = { apart: 0, heels: 0, turned: 0 };
  /** the tilt asked for, by the hand or by the buttons, in degrees */
  let aim = 0;
  let phase: 'up' | 'falling' | 'lying' | 'rising' = 'up';
  /** how far over it has gone about the edge of its base, how fast, and where it comes to rest, in radians */
  let over = 0;
  let speed = 0;
  let rest = 0;
  let clock = 0;
  let from = { over: 0, tilt: 0 };
  let held: 'handle' | 'feet' | 'body' | null = null;
  /** while the body is being dragged, how far round it has been brought */
  let twist: number | null = null;
  /** a pose asked for by button while the board was tilted: done once the board is level */
  let next: (() => void) | null = null;
  let running = false;
  const toLocal = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const plane = new THREE.Vector3();
  const tagAt = new THREE.Vector3();
  const grab = { x: 0, y: 0, side: 1, value: 0 };

  const point = (world: THREE.Ray, z: number): THREE.Vector3 | null => {
    rig.root.updateWorldMatrix(true, false);
    return onPlane(ray.copy(world).applyMatrix4(toLocal.copy(rig.root.matrixWorld).invert()), plane.set(0, 0, z), FACING, hit);
  };
  /** the angle of a point about the hinge, in degrees above the level */
  const angleOf = (p: THREE.Vector3): number => Math.atan2(p.y - HINGE.y, Math.max(0.05, HINGE.x - p.x)) / RAD;

  const lower = () => {
    aim = 0;
  };
  /** Do something to the figure, once the board is level. */
  const whenLevel = (act: () => void) => {
    if (phase !== 'up' || held) return;
    if (model.level) act();
    else {
      lower();
      next = act;
    }
  };
  const tiltBy = (by: number) => {
    if (phase !== 'up' || held) return;
    next = null;
    aim = Math.min(STANCE.most, Math.max(0, aim + by));
  };
  /** one press of the button: small steps for a narrow base, larger ones for a wide one */
  const step = (): number => (model.critical > 15 ? 3 : 1);
  const feet = (apart: number) => whenLevel(() => {
    if (model.facing === 'side') model.turn('front');
    if (model.spread(apart)) ctx.sound('tick');
  });
  const turn = (to: Facing) => whenLevel(() => {
    if (model.turn(to)) ctx.sound('tick');
  });
  const heels = (up: boolean) => whenLevel(() => {
    if (model.facing === 'front') model.turn('side');
    if (model.lift(up)) ctx.sound('tick');
  });

  hands.add({
    object: rig.grips.handle,
    hint: true,
    enabled: () => phase === 'up',
    onGrab(world) {
      const p = point(world, HANDLE_Z);
      if (!p) return;
      held = 'handle';
      next = null;
      grab.value = model.angle - angleOf(p);
    },
    onDrag(world) {
      const p = point(world, HANDLE_Z);
      if (p && held === 'handle' && phase === 'up') aim = Math.min(STANCE.most, Math.max(0, angleOf(p) + grab.value));
    },
    onRelease() {
      // the board is held up by the hand: let go, and it sinks back
      if (held === 'handle' && phase === 'up') lower();
      held = null;
    },
  });
  hands.add({
    object: rig.grips.feet,
    enabled: () => phase === 'up' && model.level && aim < 0.5,
    onGrab(world) {
      const p = point(world, FIGURE_Z);
      if (!p) return;
      held = 'feet';
      grab.x = p.x;
      grab.y = p.y;
      grab.side = p.x < HINGE.x + STAND_X ? -1 : 1;
      grab.value = model.apart;
    },
    onDrag(world) {
      const p = point(world, FIGURE_Z);
      if (!p || held !== 'feet') return;
      if (model.facing === 'side') {
        const up = p.y - grab.y;
        if (model.lift(model.heels ? up > -LIFT_BY * 0.5 : up > LIFT_BY * 0.5)) {
          ctx.sound('tick');
          grab.y = p.y;
        }
        return;
      }
      const was = model.apart;
      // a foot goes 0.35 m out for a life-size person
      model.spread(grab.value + (grab.side * (p.x - grab.x)) / (0.35 * K));
      if (model.apart !== was && (model.apart === 1 || model.apart === 0)) ctx.sound('tick');
    },
    onRelease() {
      held = null;
    },
  });
  hands.add({
    object: rig.grips.body,
    enabled: () => phase === 'up' && model.level && aim < 0.5,
    onGrab(world) {
      const p = point(world, FIGURE_Z);
      if (!p) return;
      held = 'body';
      grab.x = p.x;
      grab.value = model.facing === 'side' ? 1 : 0;
      twist = grab.value;
    },
    onDrag(world) {
      const p = point(world, FIGURE_Z);
      if (p && held === 'body') twist = Math.min(1, Math.max(0, grab.value + (p.x - grab.x) / TURN_BY));
    },
    onRelease() {
      held = null;
      if (twist !== null && model.turn(twist > 0.5 ? 'side' : 'front')) ctx.sound('tick');
      twist = null;
    },
  });

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'ArrowUp') tiltBy(step());
    else if (e.code === 'ArrowDown') tiltBy(-step());
    else if (e.code === 'ArrowRight') feet(1);
    else if (e.code === 'ArrowLeft') feet(0);
    else if (e.code === 'KeyT') turn(model.facing === 'front' ? 'side' : 'front');
    else if (e.code === 'KeyH') heels(!model.heels);
    else return;
    e.preventDefault();
  };

  const topple = () => {
    phase = 'falling';
    over = 0;
    speed = 0.12;
    clock = 0;
    aim = model.angle;
    next = null;
    rest = rig.landing(model.angle * RAD, shown);
    ctx.sound('whoosh');
  };
  const land = () => {
    phase = 'lying';
    clock = 0;
    ctx.sound('thud');
    if (model.last?.stand) ctx.sound('ping');
  };

  const draw = () => {
    rig.set((phase === 'rising' ? from.tilt * (1 - ease(Math.min(1, clock / RISE))) : model.angle) * RAD, shown, over);
    rig.setStrip(phase === 'falling' || phase === 'lying' ? 'out' : phase === 'up' && model.reach > 0.7 ? 'near' : 'safe');
    rig.setPins(ORDER.map((s) => model.fell[s]));
  };

  /** what to do next, in a few words: the last tile says it, as a phone has no room for the help line */
  const task = (): string => {
    if (model.stage === 'together') return 'Lift the red handle until the figure topples';
    if (model.stage === 'horse') return model.stand === 'horse' ? 'Now tilt again' : 'Now drag its feet wide apart';
    if (model.stage === 'toes') return model.facing === 'front' ? 'Now turn it side on' : model.heels ? 'Now tilt again, gently' : 'Now lift its heels';
    return '';
  };

  return {
    get shot() {
      return views.shot;
    },
    start() {
      running = true;
      rig.busy = true;
      hands.start();
      addEventListener('keydown', onKey);
      draw();
    },
    update(dt) {
      if (phase === 'up') {
        const to = aim + (model.angle - aim) * Math.exp(-dt * (held === 'handle' ? 16 : 7));
        const e = model.tilt(Math.abs(aim - to) < 0.04 ? aim : to);
        if (e === 'edge') ctx.sound('tick');
        if (e === 'topple') topple();
        else if (next && model.level) {
          model.tilt(0);
          aim = 0;
          next();
          next = null;
        }
      } else if (phase === 'falling') {
        // a stiff body turning about the edge of its base, starting almost in balance
        const r = Math.hypot(model.half, model.height) * K;
        speed += ((10 * Math.sin(over + 0.02)) / (1.3 * r)) * dt;
        over += speed * dt;
        if (ctx.reducedMotion || over >= rest) {
          over = rest;
          land();
        }
      } else if (phase === 'lying') {
        clock += dt;
        // one small bounce on the mat
        over = rest - (ctx.reducedMotion ? 0 : Math.max(0, Math.sin((clock / 0.26) * Math.PI)) * (clock < 0.26 ? 0.05 : 0));
        if (clock > LIE && held !== 'handle') {
          phase = 'rising';
          from = { over: rest, tilt: model.angle };
          clock = 0;
        }
      } else {
        clock += dt;
        over = from.over * (1 - ease(Math.min(1, clock / RISE)));
        if (clock >= RISE) {
          over = 0;
          aim = 0;
          model.right();
          phase = 'up';
        }
      }
      // the pose follows the model; it is held as it was while the figure falls and lies
      const k = ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 11);
      const near = (now: number, to: number) => (Math.abs(to - now) < 0.002 ? to : now + (to - now) * k);
      const turned = twist ?? (model.facing === 'side' ? 1 : 0);
      shown.apart = near(shown.apart, twist !== null && twist > 0.05 ? 0 : model.apart);
      shown.turned = near(shown.turned, turned);
      shown.heels = near(shown.heels, model.heels && turned > 0.6 ? 1 : 0);
      views.look(phase === 'falling' || phase === 'lying' ? 'fall' : 'stand');
      views.update(dt, ctx.reducedMotion);
      draw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      const last = model.last;
      if (phase === 'falling' || phase === 'lying') return `Over it goes, at ${degrees(model.angle)}. The line of action of its weight passed outside the base.`;
      if (model.angle > 0.5 && model.reach > 0.7) return 'The strip has turned orange: the plumb line is almost at the edge of the base. A little more.';
      if (model.stage === 'together') return model.stand === 'together' ? 'Drag the red handle up to tilt the board. Watch the plumb line move across the base.' : 'Bring its feet together first, facing you, and tilt the board.';
      if (model.stage === 'horse') {
        if (model.stand === 'horse') return 'The horse stance: a wide base, and the hips have sunk. Lift the red handle and see how far it goes.';
        if (model.facing === 'side') return 'Turn it to face you again, then drag its feet wide apart.';
        return `It fell at ${degrees(model.fell.together ?? 0)}. Now drag its feet as wide apart as they go, into the horse stance.`;
      }
      if (model.stage === 'toes') {
        if (model.facing === 'front') return `The horse stance held on to ${degrees(model.fell.horse ?? 0)}. Now drag its body across to turn it side on.`;
        if (!model.heels) return last?.stand === 'flat' ? `Flat feet: ${degrees(last.angle)}. Now drag its heels up, as in the last Baduanjin movement.` : 'Drag its heels up, as in the last Baduanjin movement. You can tilt it with flat feet first.';
        return 'Up on its toes, the base is tiny. Lift the red handle gently.';
      }
      return `On its toes it fell at only ${degrees(model.fell.toes ?? 0)}. A wide base and a low centre of gravity are hardest to topple.`;
    },
    readout() {
      const down = phase !== 'up';
      const first: SimReadout = { label: 'Tilt of the board', value: phase === 'rising' ? '0°' : model.angle < 0.05 ? '0°' : degrees(model.angle) };
      const second: SimReadout = down && model.last
        ? { label: 'Half the base ÷ height of centre of gravity', value: `${working(model.half, model.height)}, so it fell at ${degrees(model.last.angle)}` }
        : { label: 'If life size', value: `Half the base ${model.half.toFixed(2)} m, centre of gravity ${model.height.toFixed(2)} m up` };
      const list = ORDER.filter((s) => model.fell[s] !== null).map((s) => `${NAME[s]} ${degrees(model.fell[s] ?? 0)}`);
      const third: SimReadout = { label: list.length ? 'Toppled at' : 'Your task', value: (model.solved ? list : [...list, task()]).join('. '), ...(model.solved ? { tone: 'ok' as const } : {}) };
      return [first, second, third];
    },
    controls() {
      const up = phase === 'up';
      const apart = model.apart > 0.5;
      const side = model.facing === 'side';
      const list: SimControl[] = [
        { id: 'lower', label: 'Lower', disabled: !up || aim <= 0, run: () => tiltBy(-step()) },
        { id: 'tilt', label: 'Tilt more', disabled: !up, run: () => tiltBy(step()) },
        { id: 'feet', label: apart ? 'Feet together' : 'Feet apart', disabled: !up, run: () => feet(model.apart > 0.5 ? 0 : 1) },
        { id: 'turn', label: side ? 'Turn to front' : 'Turn side on', disabled: !up, run: () => turn(model.facing === 'side' ? 'front' : 'side') },
        { id: 'heels', label: model.heels ? 'Heels down' : 'Heels up', disabled: !up, run: () => heels(!model.heels) },
      ];
      return list;
    },
    labels(): SimLabel[] {
      if (!running) return [];
      // the name of the quartered disc, until the figure has gone over once
      return phase === 'up' && model.stage === 'together' ? [{ id: 'centre', position: rig.tag.getWorldPosition(tagAt), text: 'Centre of gravity' }] : [];
    },
    stop() {
      if (running) removeEventListener('keydown', onKey);
      running = false;
      hands.dispose();
      rig.set(0, { apart: 0, heels: 0, turned: 0 }, 0);
      rig.setStrip('safe');
      rig.setPins([null, null, null, null]);
      rig.busy = false;
    },
  };
}

/** The four angles as the panel writes them, for the unit test. */
export const fallsAt = (s: Stand): string => degrees(toppleAngle(STANCE[s].half, STANCE[s].height));
