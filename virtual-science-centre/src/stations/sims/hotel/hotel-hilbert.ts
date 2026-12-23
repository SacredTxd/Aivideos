// Hilbert's hotel. The student moves every guest at once, by hand: dragging one guest along the corridor takes all the
// others the same number of rooms on, and the lever on the console sends everyone to twice their room's number. Then
// the bell on the console lets in whoever is waiting in the lobby. Buttons and keys do the same.
// The rules are in hotel-hilbert.model.ts; this file reads the hand and walks the crowd.
import * as THREE from 'three';
import { clamp } from '../../../core/math';
import { DOORS, FACING, GUESTS, LEVER, type Figure, type HilbertRig } from '../../../world/exhibits/hotel/hotel-hilbert';
import { Views, localView } from '../../../world/fair/views';
import { Hands, angleAbout } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { HotelModel, MOST, fromCoach, oddRoom, type Rung, type Stage } from './hotel-hilbert.model';

const ease = (t: number): number => t * t * (3 - 2 * t);
/** seconds a new guest walks to a room, and between one and the next setting off */
const WALK = 1.9;
const GAP = 0.09;
/** seconds the crowd takes over a move made by a button */
const MOVE = 0.7;
const FACE_QUEUE = Math.PI;

/** a guest on the way from the lobby to a room */
interface Newcomer {
  from: number;
  room: number;
  who: number;
  start: number;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as HilbertRig;
  const model = new HotelModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  // on a tall, narrow screen the first doors are shown rather than the whole corridor
  const views = new Views<'all' | 'near'>(ctx.camera, { all: { shot: ctx.shot, halfWidth: 6.2 }, near: { shot: localView(rig.root, rig.nearView), halfWidth: 3.4 } }, ctx.camera.aspect < 1 ? 'near' : 'all');
  const instant = ctx.reducedMotion;

  /** whose clothes the guest of each room wears: it goes with them when they move */
  let who: number[] = Array.from({ length: DOORS * 2 + 2 }, (_, n) => n);
  let nextFace = 101;
  let line: number[] = [];
  const form = () => {
    const n = model.waiting === Infinity ? 18 : model.waiting;
    while (line.length < n) line.push(nextFace++);
  };
  form();

  /** how many rooms on the crowd stands now, with a fraction while it walks, and how far the lever is down */
  let shift = 0;
  let pull = 0;
  /** a move by a button, or the crowd settling at the nearest door after the hand lets go */
  let glide: { what: 'shift' | 'pull'; from: number; to: number; t: number; seconds: number } | null = null;
  let entering: {
    list: Newcomer[];
    t: number;
    /** they come from an endless queue, and the bell took the station on to its next part */
    endless: boolean;
    changed: boolean;
    then: () => void;
  } | null = null;
  let holding: 'guest' | 'lever' | null = null;
  let grabbedAt = 0;
  /** what the last ring of the bell did */
  let last: Rung | null = null;
  let running = false;
  let tickAt = 0;

  const busy = (): boolean => entering !== null || glide !== null;
  const arrive = () => {
    if (!glide) return;
    if (glide.what === 'shift') {
      shift = glide.to;
      model.setShift(shift);
    } else {
      pull = glide.to;
      if (pull === 1 && !model.doubled) model.double();
      if (pull === 0) model.undouble();
    }
    glide = null;
  };
  const go = (what: 'shift' | 'pull', to: number, seconds = MOVE) => {
    const from = what === 'shift' ? shift : pull;
    glide = { what, from, to, t: 0, seconds: instant ? 0.05 : seconds };
    // the hand has already brought it all the way
    if (from === to) arrive();
  };

  const step = (by: number) => {
    if (busy() || holding || model.stage === 'all' || pull > 0) return;
    const to = clamp(model.shift + by, 0, MOST);
    if (to !== model.shift) last = null;
    go('shift', to);
  };
  const throwLever = () => {
    if (busy() || holding || !model.canDouble) return;
    last = null;
    if (pull > 0.5) go('pull', 0);
    else if (shift > 0) {
      // the two moves do not add up: everybody goes home first
      model.setShift(0);
      go('shift', 0, 0.35);
      queued = () => go('pull', 1, 1.7);
    } else go('pull', 1, 1.7);
  };
  let queued: (() => void) | null = null;

  const ring = () => {
    if (busy() || holding) return;
    rig.ding();
    ctx.sound('bell');
    const { doubled, shift: k, stage, waiting } = model;
    const rung = model.ring();
    last = rung;
    if (rung.kind === 'full') return;
    const list: Newcomer[] = [];
    const add = (from: number, room: number, face: number) => {
      if (room <= DOORS) list.push({ from, room, who: face, start: list.length * GAP });
    };
    if (rung.kind === 'some') for (let i = 0; i < rung.entered; i++) add(i, i + 1, line[i] ?? nextFace++);
    else if (rung.kind === 'odd') for (let j = 1; oddRoom(j) <= DOORS; j++) add(j - 1, oddRoom(j), line[j - 1] ?? nextFace++);
    else for (let r = 3, i = 0; r <= DOORS; r += 2) if (fromCoach(r)) add(i, r, line[i++] ?? nextFace++);
    const entered = rung.kind === 'some' ? rung.entered : line.length;
    line = line.slice(entered);
    form();
    entering = {
      list,
      t: 0,
      endless: waiting === Infinity,
      changed: model.stage !== stage,
      then: () => {
        // from now on everyone belongs to the room they are in
        const was = who;
        who = was.map((_, r) => (doubled ? (r % 2 ? -1 : was[r / 2]) : r > k ? was[r - k] : -1));
        for (const n of list) who[n.room] = n.who;
        if (rung.kind === 'some' && rung.spare) {
          // more rooms were freed than were wanted, so the old guests close up
          for (let r = rung.entered + 1; r < who.length; r++) who[r] = who[r + rung.spare] ?? nextFace++;
          shift = rung.spare;
          closing = rung.entered;
          go('shift', 0);
        } else shift = 0;
        if (doubled) go('pull', 0, 0.5);
        lifting = doubled;
        ctx.sound(model.solved ? 'ping' : 'pop');
      },
    };
  };
  /** the first so many rooms stay as they are while everyone past them closes up */
  let closing = 0;
  /** the lever goes back up by itself after the bell, and nobody walks with it */
  let lifting = false;

  /* ---- the hands ---- */
  rig.grips.guests.forEach((object, i) => {
    hands.add({
      object,
      hint: i === 0,
      enabled: () => !busy() && model.stage !== 'all' && pull === 0,
      onGrab(ray) {
        holding = 'guest';
        grabbedAt = rig.doorAt(ray) - shift;
      },
      onDrag(ray) {
        if (holding !== 'guest') return;
        last = null;
        const to = clamp(rig.doorAt(ray) - grabbedAt, 0, MOST);
        if (Math.round(to) !== Math.round(shift)) ctx.sound('tick');
        shift = to;
        model.setShift(shift);
      },
      onRelease() {
        holding = null;
        go('shift', Math.round(shift), 0.2);
      },
    });
  });
  const leverAxis = new THREE.Vector3();
  const leverAt = new THREE.Vector3();
  const upright = new THREE.Vector3(0, 1, 0);
  /** how far down the pointer holds the lever, 0 to 1 */
  const leverTo = (ray: THREE.Ray): number | null => {
    rig.root.updateWorldMatrix(true, false);
    leverAt.copy(rig.pivot).applyMatrix4(rig.root.matrixWorld);
    leverAxis.set(-1, 0, 0).transformDirection(rig.root.matrixWorld);
    const a = angleAbout(ray, leverAt, leverAxis, upright);
    return a === null ? null : (a - LEVER.up) / (LEVER.down - LEVER.up);
  };
  hands.add({
    object: rig.grips.lever,
    enabled: () => !busy() && model.canDouble && shift === 0,
    onGrab(ray) {
      holding = 'lever';
      grabbedAt = (leverTo(ray) ?? 0) - pull;
    },
    onDrag(ray) {
      const to = leverTo(ray);
      if (to === null || holding !== 'lever') return;
      last = null;
      pull = clamp(to - grabbedAt, 0, 1);
      model.undouble();
    },
    onRelease() {
      holding = null;
      go('pull', pull > 0.45 ? 1 : 0, 0.4);
    },
    onTap: () => {
      glide = null;
      throwLever();
    },
  });
  hands.add({ object: rig.grips.bell, hint: true, enabled: () => !busy() && model.moved && model.stage !== 'all', onTap: ring });

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.code === 'ArrowRight') step(1);
    else if (e.code === 'ArrowLeft') step(-1);
    else if (e.code === 'ArrowDown') throwLever();
    else if (e.code === 'ArrowUp') ring();
    else return;
    e.preventDefault();
  };

  /* ---- drawing the crowd ---- */
  const pool: Figure[] = Array.from({ length: GUESTS }, () => ({ x: 0, y: 0, z: 0, size: 1, yaw: 0, who: 0, badge: 0, sway: 0 }));
  const crowd: Figure[] = [];
  const at = new THREE.Vector3();
  const to = new THREE.Vector3();
  /** out of the doorway while on the move: nothing at a door, all the way within a quarter of the walk */
  const outOf = (part: number): number => ease(clamp(Math.min(part, 1 - part) / 0.24, 0, 1));
  const put = (p: THREE.Vector3, size: number, yaw: number, face: number, badge: number, stride: number) => {
    if (crowd.length >= GUESTS || size < 0.012) return;
    const f = pool[crowd.length];
    f.x = p.x;
    f.z = p.z;
    f.y = p.y + Math.abs(Math.sin(stride)) * 0.05 * size;
    f.size = size;
    f.yaw = yaw;
    f.who = face;
    f.badge = badge;
    f.sway = Math.sin(stride) * 0.07;
    crowd.push(f);
  };
  const draw = () => {
    crowd.length = 0;
    // while the lever goes back up the crowd stays where it is
    const t = lifting ? 0 : pull;
    const walk = entering ? 0 : shift - Math.floor(shift);
    const out = outOf(walk);
    const outT = outOf(t);
    for (let n = 1; n <= DOORS; n++) {
      if (who[n] === undefined || who[n] < 0) continue;
      const still = closing > 0 && n <= closing;
      const u = t > 0 ? n * (1 + t) : still ? n : n + shift;
      const o = still ? 0 : Math.max(out, outT);
      if (u > DOORS + 4) break;
      const size = rig.spot(u, o, at);
      const moving = o > 0.01 ? u * 6 : 0;
      // the badge shows the room they woke up in
      put(at, size, FACING + (o > 0.5 ? 0.9 * (o - 0.5) * 2 : 0), who[n], n, moving);
    }
    if (entering) {
      for (const g of entering.list) {
        const k = clamp((entering.t - g.start) / (instant ? 0.05 : WALK), 0, 1);
        const s0 = rig.queue(g.from, entering.endless, at);
        if (k <= 0) {
          put(at, s0, FACE_QUEUE, g.who, 0, 0);
          continue;
        }
        // across the lobby to the corridor's mouth, then along it past the doors, and in
        const MOUTH = 0.32;
        const s1 = rig.spot(0.1, 1, to);
        if (k < MOUTH) {
          const j = ease(k / MOUTH);
          at.lerp(to, j);
          at.x += Math.sin(Math.PI * j) * 0.7;
          put(at, s0 + (s1 - s0) * j, FACE_QUEUE, g.who, 0, k * 26);
          continue;
        }
        const j = (k - MOUTH) / (1 - MOUTH);
        const along = clamp(j / 0.86, 0, 1);
        const u = 0.1 + (g.room - 0.1) * (1 - (1 - along) ** 1.6);
        const o = 1 - ease(clamp((j - 0.8) / 0.2, 0, 1));
        const size = rig.spot(u, o, at);
        put(at, size, o > 0.5 ? FACE_QUEUE - 0.4 : FACING, g.who, k === 1 ? g.room : 0, j < 1 ? k * 26 : 0);
      }
    }
    // whoever still waits; the next lot comes in only when the last one has gone up
    if (model.waiting > 0 && !entering?.changed)
      for (let j = 0; j < line.length; j++) {
        const size = rig.queue(j + (entering?.list.length ?? 0), model.waiting === Infinity, at);
        put(at, size, FACE_QUEUE, line[j], 0, 0);
      }
    rig.setCrowd(crowd);
    rig.setLever(pull);
    const here = new Set<number>();
    if (entering) for (const g of entering.list) if (entering.t - g.start >= (instant ? 0.05 : WALK) * 0.94) here.add(g.room);
    const k = Math.round(shift);
    const doubled = !lifting && t > 0.92;
    const free = (r: number): boolean => {
      if (here.has(r)) return false;
      if (doubled) return r % 2 === 1;
      if (closing > 0) return r > closing && r <= closing + k;
      return r <= k || who[r] < 0;
    };
    rig.setFree(free);
    rig.setSign(free(1) || free(2) || free(3) || (k > 0 && !entering));
    // the boxes to take hold of go with the first four guests
    rig.grips.guests.forEach((g, i) => {
      const s = rig.spot(i + 1 + shift, out, at);
      g.position.set(at.x, at.y + 0.68 * s, at.z);
      g.scale.setScalar(s);
    });
  };

  const freeText = (): string => {
    if (model.doubled) return '1, 3, 5 … every odd room';
    if (model.stage === 'all') return '1, 15, 21 … and endlessly many more';
    if (!model.shift) return 'None: the hotel is full';
    return Array.from({ length: model.shift }, (_, i) => i + 1).join(', ');
  };
  const waitText = (s: Stage): string => {
    if (s === 'one') return '1 guest';
    if (s === 'five') return model.waiting === 1 ? '1 guest' : `${model.waiting} guests`;
    if (s === 'coach') return 'Guests 1, 2, 3 … without end';
    if (s === 'done') return 'Nobody. Extra: endless coaches';
    return 'Nobody';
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
      if (glide) {
        glide.t = Math.min(1, glide.t + dt / glide.seconds);
        const v = glide.from + (glide.to - glide.from) * ease(glide.t);
        if (glide.what === 'shift') shift = v;
        else pull = v;
        tickAt -= dt;
        if (tickAt <= 0 && !lifting) {
          ctx.sound('tick');
          tickAt = 0.16;
        }
        if (glide.t >= 1) {
          arrive();
          closing = 0;
          if (pull === 0) lifting = false;
          queued?.();
          queued = null;
        }
      }
      if (entering) {
        entering.t += dt;
        const end = (entering.list[entering.list.length - 1]?.start ?? 0) + (instant ? 0.05 : WALK);
        if (entering.t >= end) {
          const then = entering.then;
          entering = null;
          then();
        }
      }
      views.look(ctx.camera.aspect < 1 ? 'near' : 'all');
      views.update(dt, ctx.reducedMotion);
      draw();
      hands.update(dt);
    },
    get solved() {
      return model.solved && !entering;
    },
    hint() {
      const s = model.stage;
      if (entering) return 'In they go, each to a free room.';
      if (last?.kind === 'full' && !model.moved && s !== 'all') return 'No room is free, so nobody can go in. Move the guests first.';
      if (s === 'all') return 'Endlessly many endless coaches are in, and rooms 1, 15 and 21 are still empty.';
      if (model.doubled) return s === 'done' ? 'The odd rooms are free. Ring: coach 1 gets 3, 9, 27 …, coach 2 gets 5, 25, 125 ….' : 'Guest 7 is in room 14 now, and every odd room is free. Ring the bell.';
      if (s === 'done') return 'Everyone is in. Extra: endlessly many endless coaches. Pull the lever and ring.';
      if (s === 'coach') {
        if (model.shift) return `${model.shift === 1 ? 'Room 1 is' : `Rooms 1 to ${model.shift} are`} free. Is that enough for a line without an end?`;
        if (model.trickle) return `${model.trickle} more ${model.trickle === 1 ? 'guest is' : 'guests are'} in, but the line is as long as before. Try the red lever.`;
        return 'An endless coach has come. Drag guests, or pull the lever to double room numbers.';
      }
      const need = model.waiting;
      if (model.shift && last?.kind !== 'some') return model.shift >= need ? `${model.shift === 1 ? 'Room 1 is' : `Rooms 1 to ${model.shift} are`} free, and everyone still has a room. Ring the bell.` : `${model.shift === 1 ? 'Room 1 is' : `Rooms 1 to ${model.shift} are`} free. ${need} guests are waiting.`;
      if (s === 'five') return last?.kind === 'some' && model.waiting === 5 ? 'Everyone has a room. Now 5 more guests are here. Move everyone on again.' : `${need} ${need === 1 ? 'guest is' : 'guests are'} still waiting. Drag a guest along the corridor to move everyone.`;
      return 'Drag guest 1 to the next door. Everyone else moves on by one room too.';
    },
    readout() {
      const s = model.stage;
      let rule = 'Nobody has moved';
      if (model.doubled) rule = 'Room n → room 2n';
      else if (model.shift) rule = `Room n → room n + ${model.shift}`;
      else if (s === 'all') rule = 'Coach 1: 3, 9, 27 … Coach 2: 5, 25, 125 …';
      const list: SimReadout[] = [
        { label: 'The move', value: rule },
        { label: 'Free rooms', value: freeText() },
        { label: 'Waiting in the lobby', value: waitText(s), ...(model.solved ? { tone: 'ok' as const } : {}) },
      ];
      return list;
    },
    controls() {
      const still = busy() || holding !== null;
      const list: SimControl[] = [
        { id: 'back', label: '1 back', disabled: still || model.shift === 0, run: () => step(-1) },
        { id: 'on', label: 'All move 1 on', disabled: still || model.stage === 'all' || pull > 0 || model.shift >= MOST, run: () => step(1) },
        { id: 'double', label: pull > 0.5 ? 'Lever up' : 'Pull the lever', disabled: still || !model.canDouble, run: throwLever },
        { id: 'bell', label: 'Ring the bell', disabled: still || model.stage === 'all', run: ring },
      ];
      return list;
    },
    labels(): SimLabel[] {
      if (!running || entering || lifting) return [];
      const tag = (id: string, n: number, u: number): SimLabel => {
        const s = rig.spot(u, 0.5, at);
        at.y += 2.95 * s; // over the number of the door
        const room = Math.round(u);
        return { id, position: rig.root.localToWorld(at.clone()), text: `Guest ${n}`, sub: room === n ? `room ${n}` : `room ${n} → ${room}` };
      };
      if (pull > 0) return [tag('g1', 1, 1 + pull), tag('g7', 7, 7 * (1 + pull))];
      if (shift > 0.02 && !closing) return [tag('g1', 1, 1 + shift)];
      return [];
    },
    stop() {
      if (running) removeEventListener('keydown', onKey);
      running = false;
      hands.dispose();
      rig.busy = false;
    },
  };
}
