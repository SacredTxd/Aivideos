// The drag station, in the air: the helicopter takes off with the student at its open door and flies a wide circle round the
// museum. The student hangs a shape on the spring arm, pushes the flying stick to go faster, and reads the drag on the
// newton meter as the arm swings back. Every steady reading goes into their table. The numbers come from
// sky-drag.model.ts. It also runs during the climb to a skydive, on the helicopter as it is.
import * as THREE from 'three';
import { clamp, damp, smooth, TAU } from '../../../core/math';
import type { CameraShot } from '../../../core/types';
import { h } from '../../../ui/dom';
import type { SkyRig } from '../../../world/sky';
import type { DragRig } from '../../../world/exhibits/sky/sky-drag';
import { ARROW, fitShot, ForceArrow } from '../../arrows';
import { DRAG as D, type ShapeId } from '../../data/sky/sky-drag';
import { Hands, onPlane, type Handle } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { DragModel, reading } from './sky-drag.model';
import './sky-drag.css';

/** metres of arrow for each newton, and how much larger than life its head is drawn */
const SCALE = 0.012;
const THICK = 1.5;
/** the flight: this high, on a circle this wide, after a take-off of so many seconds */
const HIGH = 190;
const CIRCLE = 420;
const TAKE_OFF = 6;
/** how far behind its middle each shape ends, in metres */
const BEHIND: Record<ShapeId, number> = { plate: 0.02, ball: 0.18, drop: 0.68, large: 0.02 };
const LINES = 11;
const STEPS = 34;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as DragRig;
  const sky = ctx.world.rigs.sky as SkyRig;
  const { heli } = sky;
  // during the climb to a jump the helicopter is already up: then nothing about its flight changes but its place in the sky
  const aboard = heli.flying;
  if (!aboard) sky.ready = true;
  const model = new DragModel();
  const hands = new Hands(ctx, rig.mount);
  let flying = false;
  let clock = 0;
  /** the shape in the student's hand, and where it is, in the helicopter's space */
  let inHand: ShapeId | null = null;
  const handAt = new THREE.Vector3();
  const spots = Object.fromEntries(D.order.map((id) => [id, { at: rig.hooks[id].at.clone(), turn: rig.hooks[id].turn }])) as Record<ShapeId, { at: THREE.Vector3; turn: number }>;
  const clip = new THREE.Vector3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  let stick = 0;
  let held: number | null = null;

  /* ---- the way it flies: a circle to the left, so that the open door looks in over the museum ---- */
  const from = heli.object.position.clone();
  let turned = 0;
  let start = 0;

  /* ---- the camera flies along: the same view of the door as on the ground ---- */
  const base: CameraShot = { position: ctx.shot.position.clone(), target: ctx.shot.target.clone(), fov: ctx.shot.fov };
  const inHeli = { position: base.position.clone().sub(heli.home0), target: base.target.clone().sub(heli.home0) };
  const shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: base.fov };
  let aspect = 0;
  const local: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: base.fov };
  const follow = (): CameraShot => {
    if (aspect !== ctx.camera.aspect) {
      aspect = ctx.camera.aspect;
      const f = fitShot({ position: inHeli.position, target: inHeli.target, fov: base.fov }, aspect, 2.1);
      local.position.copy(f.position);
      local.target.copy(f.target);
      shot.fov = f.fov;
    }
    // without the helicopter's small swaying, which would tire the eye
    v.set(0, 1, 0);
    const yaw = heli.object.rotation.y;
    shot.position.copy(local.position).applyAxisAngle(v, yaw).add(heli.object.position);
    shot.target.copy(local.target).applyAxisAngle(v, yaw).add(heli.object.position);
    return shot;
  };

  const arrow = new ForceArrow(ARROW.drag, 0.024);
  arrow.object.scale.setScalar(THICK);
  const lines = buildAir();
  let wind: ReturnType<SimContext['voice']> | null = null;
  let rotor: ReturnType<SimContext['voice']> | null = null;

  /* ---- the table of readings ---- */
  const cells = new Map<string, HTMLTableCellElement>();
  const table = h('table', { class: 'drag-table', attrs: { 'data-test': 'drag-table' } }, h('caption', { text: 'Drag in newtons' }));
  table.append(
    h('thead', {}, h('tr', {}, h('td', { class: 'is-blank' }), ...D.order.map((id) => h('th', { attrs: { scope: 'col' } }, D.shapes[id].name, h('small', { text: `${D.shapes[id].area.toFixed(2)} m²` }))))),
    h(
      'tbody',
      {},
      ...D.speeds.map((speed) =>
        h(
          'tr',
          {},
          h('th', { attrs: { scope: 'row' }, text: `${speed} m/s` }),
          ...D.order.map((id) => {
            const td = h('td');
            cells.set(`${id}${speed}`, td);
            return td;
          }),
        ),
      ),
    ),
  );
  const fillTable = (): void => {
    for (const speed of D.speeds)
      for (const id of D.order) {
        const td = cells.get(`${id}${speed}`)!;
        const got = model.of(id, speed);
        td.textContent = got === null ? '' : got.toFixed(1);
        td.classList.toggle('is-taken', got !== null);
        td.classList.toggle('is-wanted', got === null && speed === D.compare);
        td.classList.toggle('is-now', got === null && id === model.shape && speed === model.wanted);
      }
  };
  fillTable();

  const up = (): boolean => flying && (aboard || clock > TAKE_OFF);
  const hang = (id: ShapeId | null): void => {
    if (!up() || id === model.shape) return;
    model.hang(id);
    ctx.sound(id ? 'click' : 'tick');
    fillTable();
  };
  const setGear = (gear: number): void => {
    if (!up()) return;
    const was = model.gear;
    model.setGear(gear);
    if (was !== model.gear) {
      ctx.sound('tick');
      fillTable();
    }
  };

  const shapeHandle = (id: ShapeId): Omit<Handle, 'enabled' | 'hint'> => ({
    object: rig.shapes[id],
    onDrag(ray) {
      // in the upright plane through the shape's place, facing the camera's side of the door
      inHand = id;
      if (model.shape === id) hang(null);
      heli.object.updateWorldMatrix(true, false);
      v.set(0, 0, 1.45).applyMatrix4(heli.object.matrixWorld);
      n.set(0, 0, 1).transformDirection(heli.object.matrixWorld);
      const hit = onPlane(ray, v.clone(), n.clone(), v);
      if (hit) heli.object.worldToLocal(handAt.copy(hit)).setY(handAt.y + rig.drop);
      handAt.set(clamp(handAt.x, -1.6, 2.6), clamp(handAt.y, 0.5, 2.1), handAt.z);
    },
    onRelease() {
      if (inHand !== id) return;
      inHand = null;
      // near the arm it is hung there; dropped anywhere else it goes back to the rack
      if (handAt.distanceTo(rig.clip(clip)) < 0.75) hang(id);
      else if (model.shape === id) hang(null);
    },
    onTap: () => hang(model.shape === id ? null : id),
  });
  const stickHandle: Omit<Handle, 'enabled' | 'hint'> = {
    object: rig.stick,
    onDrag(ray) {
      heli.object.updateWorldMatrix(true, false);
      v.set(0, 0.52, 0.76).applyMatrix4(heli.object.matrixWorld);
      n.set(0, 0, 1).transformDirection(heli.object.matrixWorld);
      const hit = onPlane(ray, v.clone(), n.clone(), v);
      if (!hit) return;
      heli.object.worldToLocal(v.copy(hit));
      held = clamp((-0.34 + 0.2 - v.x) / 0.42, 0, 1);
      setGear(held * (D.speeds.length - 1));
    },
    onRelease: () => (held = null),
  };
  // a ring glows over the first shape until one has been hung, and then over the stick until it has been pushed
  const first = (): boolean => !model.shape && !model.taken.size;
  const second = (): boolean => model.taken.size === 1 && model.gear === 0;
  for (const id of D.order) hands.add({ ...shapeHandle(id), enabled: () => up() && !(id === 'plate' && first()) });
  hands.add({ ...shapeHandle('plate'), hint: true, enabled: () => up() && first() });
  hands.add({ ...stickHandle, enabled: () => up() && !second() });
  hands.add({ ...stickHandle, hint: rig.grip, enabled: () => up() && second() });

  const move = (dt: number): void => {
    const o = heli.object;
    if (!aboard) {
      const k = smooth(0, TAKE_OFF, clock);
      sky.height = Math.max(0.01, HIGH * k * k);
      heli.spin = Math.min(1, 0.3 + clock);
      turned += (dt * model.speed * smooth(1.5, TAKE_OFF, clock)) / CIRCLE;
    } else turned += (dt * model.speed) / CIRCLE;
    // nose to the west at the start, turning left: over the south, the east, the north and back
    const sway = ctx.reducedMotion ? 0 : 1;
    o.position.set(from.x - Math.sin(turned) * CIRCLE, aboard ? from.y : sky.height!, from.z + (1 - Math.cos(turned)) * CIRCLE);
    o.rotation.set(Math.sin(clock * 0.8) * 0.012 * sway, start + turned, 0.03 * (model.speed / 30) + Math.sin(clock * 1.1) * 0.01 * sway);
    o.updateMatrixWorld();
  };

  const place = (dt: number): void => {
    rig.clip(clip);
    for (const id of D.order) {
      const spot = spots[id];
      const onArm = model.shape === id && inHand !== id;
      const to = inHand === id ? handAt : onArm ? clip : rig.hooks[id].at;
      const turn = inHand === id || onArm ? 0 : rig.hooks[id].turn;
      const k = onArm && spot.at.distanceTo(clip) < 0.12 ? 1 : damp(inHand === id ? 24 : 9, dt);
      spot.at.lerp(to, k);
      spot.turn += (turn - spot.turn) * damp(9, dt);
      rig.shapes[id].position.copy(spot.at);
      rig.shapes[id].rotation.y = spot.turn;
    }
  };

  const nextShape = (): ShapeId => {
    // the button hangs a shape that is still to be measured at this speed, if there is one
    const i = model.shape ? D.order.indexOf(model.shape) : -1;
    const round = D.order.map((_, k) => D.order[(i + 1 + k) % D.order.length]);
    return round.find((id) => id !== model.shape && model.of(id, model.wanted) === null) ?? round[0];
  };

  return {
    get shot() {
      return follow();
    },
    get seat() {
      return flying ? heli.seat : null;
    },
    get panel() {
      return flying ? table : null;
    },
    start() {
      if (flying) return;
      flying = true;
      clock = 0;
      start = heli.object.rotation.y;
      heli.flying = true;
      heli.setLever(1);
      rig.mount.add(arrow.object, lines.object);
      wind = ctx.voice('noise', 500);
      rotor = ctx.voice('noise', 240);
      if (!aboard) ctx.sound('whoosh');
      hands.start();
    },
    update(dt) {
      if (!flying) return;
      clock += dt;
      if (up() || aboard) {
        if (model.step(dt)) {
          ctx.sound(model.solved ? 'right' : 'ping');
          fillTable();
        }
      } else model.speed += (model.wanted - model.speed) * damp(1.2, dt);
      move(dt);
      rig.setForce(model.shown);
      const gear = held ?? model.gear / (D.speeds.length - 1);
      stick += (gear - stick) * damp(12, dt);
      rig.setStick(stick);
      place(dt);
      follow();
      const shape = model.shape && spots[model.shape].at.distanceTo(rig.clip(clip)) < 0.3 ? model.shape : null;
      v.copy(clip).y -= rig.drop;
      v.z += 0.03;
      lines.update(dt, v, shape, model.speed, ctx.reducedMotion);
      // the arrow starts where the shape ends, so that a small one can be seen too
      if (shape) v.x += BEHIND[shape];
      arrow.set(v, n.set(1, 0, 0), shape ? (model.shown * SCALE) / THICK : 0);
      wind?.set(0.015 + model.speed * 0.006, 300 + model.speed * 28);
      rotor?.set(0.12 + 0.05 * Math.sin(clock * 29), 230 + 50 * Math.sin(clock * 29));
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (!up()) return 'Taking off. Hold on.';
      if (model.solved) return 'Your table is complete. Compare the shapes at 20 m/s, then compare the two speeds.';
      if (!model.shape && !inHand) return 'Take a shape from the rack behind the door and hang it on the spring arm.';
      if (!model.steady) return 'Wait until the arm is still.';
      if (model.wanted < D.compare && model.left.length) return 'Push the blue flying stick forward to fly at 20 m/s.';
      if (model.wanted > D.compare && model.left.length) return 'Pull the blue flying stick back a little, to fly at 20 m/s.';
      if (model.left.length) return `Hang the next shape on the arm. Still to measure at 20 m/s: ${model.left.map((s) => D.shapes[s].name.toLowerCase()).join(', ')}.`;
      return 'Now pull the stick back and measure one shape at 10 m/s.';
    },
    readout() {
      return [
        { label: 'On the arm', value: model.shape ? D.shapes[model.shape].name : 'Nothing yet' },
        { label: 'Speed through the air', value: `${Math.round(model.speed)}\u00a0m/s` },
        { label: 'Drag', value: reading(model.shape ? model.shown : 0), tone: model.solved ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      return [
        { id: 'slower', label: 'Slower', disabled: !up() || model.gear === 0, run: () => setGear(model.gear - 1) },
        { id: 'shape', label: `Hang ${D.shapes[nextShape()].name.toLowerCase()}`, disabled: !up(), icon: 'none' as const, run: () => hang(nextShape()) },
        { id: 'faster', label: 'Faster', disabled: !up() || model.gear === D.speeds.length - 1, run: () => setGear(model.gear + 1) },
      ];
    },
    labels(): SimLabel[] {
      if (!up() || !model.shape || inHand) return [];
      const at = heli.object.localToWorld(rig.clip(new THREE.Vector3()).add(new THREE.Vector3(BEHIND[model.shape] + model.shown * SCALE + 0.16, -rig.drop - 0.02, 0.03)));
      return [{ id: 'drag', position: at, text: reading(model.shown), sub: 'drag' }];
    },
    stop() {
      if (!aboard && !sky.heli.flying) sky.ready = false;
      hands.dispose();
      if (!flying) return;
      flying = false;
      wind?.stop();
      rotor?.stop();
      wind = rotor = null;
      arrow.dispose();
      lines.dispose();
      rig.setForce(0);
      rig.setStick(0);
      for (const id of D.order) {
        rig.shapes[id].position.copy(rig.hooks[id].at);
        rig.shapes[id].rotation.y = rig.hooks[id].turn;
      }
      if (aboard) {
        heli.object.position.copy(from);
        heli.object.rotation.set(0, start, 0);
        return;
      }
      sky.height = null;
      sky.ready = false;
      heli.home();
      aspect = 0;
      follow();
    },
  };

  /** Thin lines of moving air past the shape: they bend round it, close up smoothly behind the teardrop and swirl behind the others. */
  function buildAir(): { object: THREE.LineSegments; update(dt: number, at: THREE.Vector3, shape: ShapeId | null, speed: number, calm: boolean): void; dispose(): void } {
    const count = LINES * STEPS * 2;
    const p = new Float32Array(count * 3);
    const c = new Float32Array(count * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 4));
    const object = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    object.frustumCulled = false;
    let run = 0;
    const X0 = -1.5;
    const X1 = 1.9;
    return {
      object,
      update(dt, at, shape, speed, calm) {
        run += dt * speed * (calm ? 0.02 : 0.075);
        const half = shape ? Math.sqrt(D.shapes[shape].area / (shape === 'plate' || shape === 'large' ? 4 : Math.PI)) : 0;
        const blunt = shape === 'plate' || shape === 'large' ? 1 : shape === 'ball' ? 0.55 : 0;
        let i = 0;
        for (let l = 0; l < LINES; l++) {
          const s = ((l + 0.5) / LINES - 0.5) * 1.15;
          const point = (k: number): [number, number, number, number] => {
            const x = X0 + (X1 - X0) * (k / STEPS);
            // how far the air is pushed aside here: rising before the shape, and closing up behind it, slowly for a blunt one
            const before = smooth(-0.55, -0.02, x);
            const long = shape === 'drop' ? 0.75 : 0.5 + blunt * 1.5;
            const after = 1 - smooth(shape === 'drop' ? 0.1 : 0.15, long, x);
            const push = half * (1 + blunt * 0.25) * before * after;
            let y = Math.sign(s) * Math.sqrt(s * s + push * push);
            const near = Math.exp(-((Math.abs(s) / Math.max(0.05, half * 1.3)) ** 2));
            if (x > 0.12 && blunt) y += Math.sin(x * 9 - run * 16 + l * 1.9) * 0.085 * blunt * near * smooth(0.1, 0.6, x);
            const dash = 0.5 + 0.5 * Math.sin(TAU * (x * 0.9 - run + ((l * 0.37) % 1)));
            const ends = smooth(X0, X0 + 0.5, x) * (1 - smooth(X1 - 0.7, X1, x));
            return [at.x + x, at.y + y, at.z - 0.02, (0.12 + 0.75 * dash * dash) * ends];
          };
          for (let k = 0; k < STEPS; k++) {
            for (const q of [point(k), point(k + 1)]) {
              p.set([q[0], q[1], q[2]], i * 3);
              c.set([1, 1, 1, q[3]], i * 4);
              i++;
            }
          }
        }
        g.attributes.position.needsUpdate = true;
        g.attributes.color.needsUpdate = true;
      },
      dispose() {
        object.removeFromParent();
        g.dispose();
        (object.material as THREE.Material).dispose();
      },
    };
  }
}

