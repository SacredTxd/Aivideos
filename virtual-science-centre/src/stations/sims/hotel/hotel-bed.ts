// The mattress room. The student picks the wooden sleeper up and lays them on each of the three beds. The mattress
// gives way, the screen over the bed shows the pressure under each part of the body, and the backbone shows through:
// green where it is in line, red where it sags. Last, the gold ribbon is hung on the best bed for this sleeper.
// Buttons and keys do the same. The figures are in hotel-bed.model.ts.
import * as THREE from 'three';
import { clamp } from '../../../core/math';
import { LIE, PLACES, TOP, type BedRig } from '../../../world/exhibits/hotel/hotel-bed';
import { Views, localView } from '../../../world/fair/views';
import { Hands, onPlane, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { BEDS, BedModel, WEIGHT, contactArea, hardest, inLine, meanPressure, pressure, sag, type Bed, type Part, type Verdict } from './hotel-bed.model';

const NAME: Record<Bed, string> = { board: 'hard board', medium: 'medium mattress', soft: 'very soft mattress' };
const PART: Record<Part, string> = { head: 'head', shoulders: 'shoulders', back: 'small of the back', hips: 'hips', legs: 'legs', heels: 'heels' };
/** how high the sleeper is carried over the beds */
const CARRY = 0.24;
const REACH = 3.1;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as BedRig;
  const model = new BedModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  // on a tall, narrow screen one bed at a time is shown, the last one together with the stand of the ribbon
  const near = (b: Bed) => ({ shot: localView(rig.root, rig.nearView(b)), halfWidth: b === 'soft' ? 1.36 : 1.12 });
  const tall = () => ctx.camera.aspect < 1;
  const wide = () => (ctx.camera.aspect > 1.9 ? 'low' : 'all');
  // on a low, wide one (a phone on its side) the beds stand higher in the picture, over the panel
  const views = new Views<'all' | 'low' | Bed>(ctx.camera, { all: { shot: ctx.shot, halfWidth: 3.65 }, low: { shot: localView(rig.root, rig.lowView), halfWidth: 3.65 }, board: near('board'), medium: near('medium'), soft: near('soft') }, tall() ? 'board' : wide());

  /** the sleeper: where the middle of the body is, the height of their lowest line, and how far they have sunk in, 0 to 1 */
  const at = { x: PLACES.board, y: TOP };
  let sunk = 1;
  let speed = 0;
  let flight: { from: { x: number; y: number }; to: Bed; t: number } | null = null;
  let holding = false;
  const grab = { x: 0, y: 0 };
  const ribbon = rig.ribbonHome.clone();
  let ribbonTo: THREE.Vector3 = rig.ribbonHome;
  let ribbonHeld = false;
  let verdict: Verdict | null = null;
  let running = false;
  /** seconds until the ribbon goes back to its stand */
  let back = 0;

  const ray = new THREE.Ray();
  const toLocal = new THREE.Matrix4();
  const point = (world: THREE.Ray, z: number): THREE.Vector3 | null => {
    rig.root.updateWorldMatrix(true, false);
    return onPlane(ray.copy(world).applyMatrix4(toLocal.copy(rig.root.matrixWorld).invert()), new THREE.Vector3(0, 0, z), new THREE.Vector3(0, 0, 1), new THREE.Vector3());
  };
  /** the bed a tall screen shows, and the seconds until it may go on to the next one */
  let looking: Bed = 'board';
  let rest = 0;
  /** What is carried to the side of a tall screen takes the view along to the next bed. */
  const follow = (x: number) => {
    const d = x - PLACES[looking];
    const next = BEDS[BEDS.indexOf(looking) + Math.sign(d)];
    if (!tall() || rest > 0 || Math.abs(d) < 0.4 || !next) return;
    looking = next;
    rest = 0.9;
  };
  const nearest = (x: number): Bed => BEDS.reduce((a, b) => (Math.abs(PLACES[b] - x) < Math.abs(PLACES[a] - x) ? b : a));

  const pickUp = () => {
    if (model.on) ctx.sound('whoosh');
    model.lift();
    sunk = speed = 0;
    verdict = null;
  };
  const land = (b: Bed) => {
    at.x = PLACES[b];
    at.y = TOP;
    sunk = b === 'board' ? 1 : 0.02;
    speed = 0;
    const first = !model.tried.has(b);
    model.lay(b);
    ctx.sound('thud');
    if (first) ctx.sound('ping');
  };
  const send = (b: Bed) => {
    if (flight || holding || model.on === b) return;
    pickUp();
    flight = { from: { ...at }, to: b, t: 0 };
  };
  const award = (b: Bed) => {
    if (!model.ready || model.solved) return;
    verdict = model.give(b);
    ribbonTo = rig.ribbonOn(b);
    ctx.sound(verdict === 'best' ? 'right' : 'wrong');
    // on the wrong bed it stays for a moment and then goes back to its stand
    if (verdict !== 'best') back = 1.6;
  };

  const carry: Handle = {
    object: rig.grips.sleeper,
    enabled: () => !flight,
    onGrab(world) {
      const p = point(world, LIE);
      if (!p) return;
      grab.x = at.x - p.x;
      grab.y = at.y - p.y;
    },
    onDrag(world) {
      const p = point(world, LIE);
      if (!p) return;
      if (!holding) {
        holding = true;
        pickUp();
      }
      at.x = clamp(p.x + grab.x, -REACH, REACH);
      at.y = clamp(p.y + grab.y, TOP + 0.02, TOP + 0.75);
      follow(at.x);
    },
    onRelease() {
      if (!holding) return;
      holding = false;
      flight = { from: { ...at }, to: tall() ? looking : nearest(at.x), t: 0.55 };
    },
  };
  hands.add(carry);
  // a small box in the middle of the sleeper has the ring round it, until they have been moved
  hands.add({ ...carry, object: rig.grips.middle, hint: true, enabled: () => !flight && model.tried.size === 1 });
  hands.add({
    object: rig.grips.ribbon,
    hint: true,
    enabled: () => model.ready && !model.solved && !flight,
    onGrab() {
      ribbonHeld = true;
      back = 0;
      model.takeBack();
    },
    onDrag(world) {
      const p = point(world, rig.ribbonHome.z);
      if (!p) return;
      ribbon.set(clamp(p.x, -3.4, 3.7), clamp(p.y, 0.15, 1.7), rig.ribbonHome.z + 0.12);
      if (p.x < PLACES[looking]) follow(p.x);
    },
    onRelease() {
      ribbonHeld = false;
      ribbonTo = rig.ribbonHome;
      const b = tall() ? looking : nearest(ribbon.x);
      if ((tall() || Math.abs(ribbon.x - PLACES[b]) < 1.05) && ribbon.distanceTo(rig.ribbonHome) > 0.3) award(b);
    },
  });

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const digit = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
    if (digit >= 0) send(BEDS[digit]);
    else if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && model.on) {
      const b = BEDS[BEDS.indexOf(model.on) + (e.code === 'ArrowLeft' ? -1 : 1)];
      if (b) send(b);
    } else if (e.code === 'ArrowUp' && model.on) award(model.on);
    else return;
    e.preventDefault();
  };

  const draw = () => {
    rig.setSleeper(at.x, at.y, LIE, model.on, model.on ? sunk : 0);
    rig.setRibbon(ribbon.x, ribbon.y, ribbon.z);
  };
  const labelAt = new THREE.Vector3();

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
      if (flight) {
        flight.t = Math.min(1, flight.t + dt / (ctx.reducedMotion ? 0.05 : 0.95));
        const k = flight.t * flight.t * (3 - 2 * flight.t);
        at.x = flight.from.x + (PLACES[flight.to] - flight.from.x) * k;
        at.y = flight.from.y + (TOP - flight.from.y) * k + Math.sin(Math.PI * k) * CARRY;
        if (flight.t >= 1) {
          const to = flight.to;
          flight = null;
          land(to);
        }
      }
      if (model.on && model.on !== 'board') {
        // the mattress gives way like a well damped spring
        if (ctx.reducedMotion) sunk = 1;
        else
          for (let i = 0; i < 4; i++) {
            speed += ((1 - sunk) * 60 - speed * 11) * (dt / 4);
            sunk += speed * (dt / 4);
          }
      }
      if (back > 0) {
        back -= dt;
        if (back <= 0) {
          model.takeBack();
          ribbonTo = rig.ribbonHome;
        }
      }
      if (!ribbonHeld) ribbon.lerp(ribbonTo, ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 9));
      rig.setScreens(model.tried);
      rest = Math.max(0, rest - dt);
      if (!holding && !ribbonHeld) looking = flight?.to ?? model.ribbon ?? model.on ?? looking;
      views.look(tall() ? looking : wide());
      views.update(dt, ctx.reducedMotion);
      draw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'The spine is in line and no part is pressed hard. Medium is best for this sleeper.';
      if (verdict === 'hard') return `The spine is in line, but the heels are pressed with ${pressure('board', 'heels')} Pa. Look for less.`;
      if (verdict === 'sag') return `The pressure is low, but the hips sink ${Math.round(sag('soft') * 100)} cm further than the shoulders.`;
      if (!model.on) return 'Let go over a bed to lay the sleeper on it.';
      if (model.ready) return 'Which bed presses gently and keeps the spine in line? Hang the ribbon on it.';
      const left = BEDS.filter((b) => !model.tried.has(b));
      if (model.tried.size === 1) return 'On the hard board the sleeper touches in only a few places. Drag them to the next bed.';
      return `Watch the colours and the line of the spine. Now try the ${NAME[left[0]]}.`;
    },
    readout() {
      const b = model.on;
      if (!b) {
        return [
          { label: 'Mean pressure', value: 'Nobody on a bed' },
          { label: 'Pressed the hardest', value: '–' },
          { label: 'Spine', value: '–' },
        ];
      }
      const h = hardest(b);
      const list: SimReadout[] = [
        { label: 'Mean pressure', value: `${WEIGHT} N ÷ ${contactArea(b).toFixed(2)} m² = ${meanPressure(b)} Pa` },
        { label: 'Pressed the hardest', value: `${PART[h][0].toUpperCase()}${PART[h].slice(1)}: ${Math.round(pressure(b, h))} Pa` },
        { label: 'Spine', value: inLine(b) ? 'In line' : `Sags: hips ${Math.round(sag(b) * 100)} cm lower`, ...(model.solved && inLine(b) ? { tone: 'ok' as const } : {}) },
      ];
      return list;
    },
    controls() {
      const still = flight !== null || holding;
      const list: SimControl[] = [
        { id: 'board', label: 'Hard board', disabled: still || model.on === 'board', run: () => send('board') },
        { id: 'medium', label: 'Medium', disabled: still || model.on === 'medium', run: () => send('medium') },
        { id: 'soft', label: 'Very soft', disabled: still || model.on === 'soft', run: () => send('soft') },
        { id: 'ribbon', label: 'Ribbon to this bed', disabled: still || !model.ready || !model.on || model.solved || back > 0, run: () => model.on && award(model.on) },
      ];
      return list;
    },
    labels(): SimLabel[] {
      if (!running || !model.on || sunk < 0.8 || model.on === 'board') return [];
      const b = model.on;
      return [{ id: 'sag', position: rig.root.localToWorld(labelAt.set(at.x + 0.08, TOP + 0.2, LIE + 0.2)), text: inLine(b) ? 'Spine in line' : `Hips ${Math.round(sag(b) * 100)} cm lower` }];
    },
    stop() {
      if (running) removeEventListener('keydown', onKey);
      running = false;
      hands.dispose();
      rig.busy = false;
    },
  };
}
