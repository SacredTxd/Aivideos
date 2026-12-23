// Pendulum station: the student pulls the ball aside and lets it go, times ten swings with the stop-clock on the right,
// lifts another ball from the rack onto the string and winds the winch to change the string's length. All of it is
// done on the exhibit itself; the buttons do the same. The model (main-pendulum.model.ts) holds the physics.
import * as THREE from 'three';
import type { CameraShot } from '../../../core/types';
import type { PendulumRig } from '../../../world/exhibits/main/main-pendulum';
import { fittedShot } from '../../arrows';
import { Hands, onPlane, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { LENGTHS, MASSES, PendulumModel, PULLS, SWINGS } from './main-pendulum.model';

/** how far the clamp moves for one turn of the winch, in metres */
const PER_TURN = 1;
/** the biggest pull, in degrees: the marks beside the ball */
const WIDE = PULLS[1];
const RAD = Math.PI / 180;

/** The same view from a few steps further back, a little wider. */
function lowShot({ position, target }: CameraShot): CameraShot {
  const back = position.clone().sub(target).setY(0).normalize().multiplyScalar(2.3);
  return { position: position.clone().add(back), target, fov: 62 };
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as PendulumRig;
  const model = new PendulumModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 4.6);
  // on a phone held sideways the panel takes the lower half of the picture: step back, so that the board, the clock
  // and the ball all stand above it
  const sideways = lowShot(ctx.shot);
  const toLocal = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const FACING = new THREE.Vector3(0, 0, 1);
  const PLANE = new THREE.Vector3(0, 0, 0);
  /** where a ball lifted from the rack is carried: just in front of the string */
  const FRONT = new THREE.Vector3(0, 0, 0.26);
  const winch = new Turner(rig.crankAt, FACING, UP);
  let running = false;
  let turned = 0;
  /** degrees between the pointer and the ball when it was taken, so it does not jump */
  let offset = 0;
  /** a press on the sweep has caught the ball and draws it to the hand */
  let reaching: number | null = null;
  /** what the buttons are doing: pulling to a mark (degrees) or winding to a length (metres) */
  let pulling: number | null = null;
  let winding: number | null = null;
  /** the ball from the rack that is in the hand, and the one that was last let go */
  let carried = -1;
  let taken = -1;
  let ticks = 0;
  let marks: THREE.InstancedMesh | null = null;
  let markMaterial: THREE.MeshBasicMaterial | null = null;
  const at = { bob: new THREE.Vector3(), clock: new THREE.Vector3(), crank: new THREE.Vector3(), balls: MASSES.map(() => new THREE.Vector3()), marks: [new THREE.Vector3(), new THREE.Vector3()] };
  const m4 = new THREE.Matrix4();

  const local = (world: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    toLocal.copy(rig.root.matrixWorld).invert();
    return ray.copy(world).applyMatrix4(toLocal);
  };
  /** the angle the string would need to reach the pointer, in degrees */
  const pointerAngle = (world: THREE.Ray): number | null => {
    const p = onPlane(local(world), PLANE, FACING, hit);
    return p ? Math.atan2(p.x, Math.max(0.2, rig.bobY + model.length - p.y)) / RAD : null;
  };
  const busyWinding = (): boolean => winding !== null || hands.held?.object === rig.crank;
  /** The four little rings that mark 5° and 10° either side stand where the ball goes with this string. */
  const placeMarks = (): void => {
    if (!marks) return;
    [-WIDE, -PULLS[0], PULLS[0], WIDE].forEach((deg, i) => {
      const a = deg * RAD;
      m4.makeTranslation(model.length * Math.sin(a), rig.bobY + model.length * (1 - Math.cos(a)), 0);
      marks!.setMatrixAt(i, m4);
    });
    marks.instanceMatrix.needsUpdate = true;
    marks.computeBoundingSphere();
  };
  const change = (): void => {
    rig.setLength(model.length);
    placeMarks();
  };
  const swap = (index: number): void => {
    model.setMass(MASSES[index]);
    rig.hang(index);
    ctx.sound('click');
  };

  const release = (): void => {
    const was = model.state;
    model.release();
    if (was === 'held' && model.state === 'swinging') ctx.sound('whoosh');
    ticks = 0;
  };
  hands.add({
    object: rig.grip,
    hint: true,
    enabled: () => !busyWinding(),
    onGrab(world) {
      pulling = null;
      const a = pointerAngle(world);
      const now = model.angle;
      model.hold(now);
      offset = a === null ? 0 : now - a;
    },
    onDrag(world) {
      const a = pointerAngle(world);
      if (a !== null) model.hold(a + offset);
    },
    onRelease: release,
  });
  // a press and drag anywhere in the ball's sweep catches it, which is easier than hitting a moving ball
  hands.add({
    object: rig.zone,
    enabled: () => !busyWinding(),
    onDrag(world) {
      if (reaching === null) {
        pulling = null;
        model.hold(model.angle);
      }
      reaching = pointerAngle(world) ?? reaching ?? model.angle;
    },
    onRelease() {
      if (reaching === null) return;
      model.hold(reaching);
      reaching = null;
      release();
    },
  });
  // the balls on the rack stand close together, so the whole rack is one thing to press: the ball nearest to the
  // finger is the one that is taken
  hands.add({
    object: rig.rack,
    onGrab(world) {
      const p = onPlane(local(world), PLANE, FACING, hit);
      carried = -1;
      MASSES.forEach((mass, i) => {
        if (mass === model.mass || !p) return;
        if (carried < 0 || Math.abs(rig.balls[i].position.x - p.x) < Math.abs(rig.balls[carried].position.x - p.x)) carried = i;
      });
    },
    onDrag(world) {
      const p = carried < 0 ? null : onPlane(local(world), FRONT, FACING, hit);
      if (p) rig.carry(carried, p);
    },
    onRelease() {
      taken = carried;
      carried = -1;
      if (taken < 0) return;
      // near the string it is hung up; anywhere else it goes back to its cup
      const p = rig.balls[taken].position;
      if (Math.hypot(p.x, p.y - rig.bobY) < 0.62 && p.z > 0.1) swap(taken);
      else rig.carry(taken, null);
    },
    onTap() {
      if (taken >= 0 && MASSES[taken] !== model.mass) swap(taken);
    },
  });
  hands.add({
    object: rig.crank,
    hint: true,
    onGrab(world) {
      winding = null;
      winch.grab(local(world));
    },
    onDrag(world) {
      const by = winch.drag(local(world));
      const before = model.length;
      // clockwise winds the clamp up
      model.setLength(model.length - (by / (Math.PI * 2)) * PER_TURN);
      if (model.length !== before) {
        turned += by;
        rig.setCrank(turned);
        change();
      }
    },
    onRelease() {
      model.settle();
      change();
    },
  });
  const press = (): void => {
    const wasTiming = model.timing;
    const run = model.press();
    ctx.sound(run ? 'bell' : 'click');
    if (run) rig.setResults(model.runs, model.found);
    if (!wasTiming) ticks = 0;
  };
  hands.add({ object: rig.clock, hint: true, enabled: () => model.state === 'swinging', onTap: press });

  const letGoFrom = (deg: number): void => {
    model.hold(model.angle);
    pulling = -deg;
  };
  const step = (by: 1 | -1): number | null => {
    const from = winding ?? model.length;
    const i = (LENGTHS as readonly number[]).indexOf(from);
    return LENGTHS[i + by] ?? null;
  };
  const wind = (by: 1 | -1): void => {
    const to = step(by);
    if (to !== null) winding = to;
  };
  /** What a new experiment could change next, once a timing is on the board. */
  const advice = (): string => {
    const { found, last } = model;
    if (!last) return 'Pull the ball to the 10° mark and let go. Press the stop-clock to start it, count ten swings, and press it again.';
    if (model.mixed) return 'You changed more than one thing since your other timings. Change only one thing at a time.';
    if (!found.has('mass')) return 'Now hang another ball on the string. Keep the same length and the same pull, and time ten swings again.';
    if (!found.has('length')) return 'Now turn the winch to change the length of the string. Keep the same ball, and time ten swings again.';
    return 'Only the length of the string changed the time of a swing.';
  };

  return {
    get shot() {
      return ctx.camera.aspect > 1.9 && window.innerHeight < 480 ? sideways : fitted.get();
    },
    start() {
      running = true;
      rig.busy = true;
      rig.setHighlight(true);
      markMaterial = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
      marks = new THREE.InstancedMesh(new THREE.TorusGeometry(0.235, 0.011, 6, 32), markMaterial, 4);
      marks.renderOrder = 5;
      rig.root.add(marks);
      rig.hang(MASSES.indexOf(model.mass as (typeof MASSES)[number]));
      rig.setResults(model.runs, model.found);
      rig.setClock(0, 0, false);
      rig.setAngle(0);
      change();
      hands.start();
    },
    update(dt) {
      if (pulling !== null && model.state === 'held') {
        // the buttons draw the ball aside smoothly, as a hand would, and then let it go
        const next = model.angle + (pulling - model.angle) * (1 - Math.exp(-dt * 7));
        if (Math.abs(next - pulling) < 0.1) {
          model.hold(pulling);
          pulling = null;
          release();
        } else model.hold(next);
      } else if (reaching !== null && model.state === 'held') model.hold(ctx.reducedMotion ? reaching : model.angle + (reaching - model.angle) * (1 - Math.exp(-dt * 14)));
      if (winding !== null) {
        const by = Math.sign(winding - model.length) * Math.min(Math.abs(winding - model.length), dt * 2.2);
        model.setLength(model.length + by);
        turned -= (by / PER_TURN) * Math.PI * 2;
        if (Math.abs(winding - model.length) < 1e-6) {
          model.settle();
          winding = null;
        }
        rig.setCrank(turned);
        change();
      }
      model.step(dt);
      if (model.timing && model.swings > ticks) {
        ticks = model.swings;
        ctx.sound('tick');
      }
      rig.setAngle(model.angle);
      rig.setClock(model.clock, model.swings, model.timing);
      if (marks) marks.visible = model.state !== 'swinging' && !busyWinding();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Only the length of the string changed the time of a swing.';
      if (model.state === 'held') return 'Let go at the 5° mark or the 10° mark. One swing is there and back again.';
      if (model.timing) return `Count ${SWINGS} swings, there and back each time, then press the stop-clock again.`;
      if (model.slip === 'early') return `You stopped the clock before the end of swing ${SWINGS}. Press it to start again.`;
      if (model.slip === 'late') return `You stopped the clock after the end of swing ${SWINGS}. Press it to start again.`;
      if (model.state === 'swinging' && !model.last) return 'Press the stop-clock as the ball reaches one end of its swing. The window under it counts the swings.';
      return advice();
    },
    readout() {
      const r = model.last;
      const tiles: ReturnType<StationSim['readout']> = [
        { label: 'Pendulum', value: `${model.mass} kg ball, ${model.length.toFixed(2)} m string` },
        { label: 'Stop-clock', value: `${model.clock.toFixed(1)} s, ${model.swings} ${model.swings === 1 ? 'swing' : 'swings'}` },
      ];
      if (model.solved) tiles.push({ label: 'What sets the time', value: 'The length of the string', tone: 'ok' });
      else tiles.push({ label: 'One swing', value: r ? `${r.ten.toFixed(1)} s ÷ ${SWINGS} = ${r.one.toFixed(2)} s` : 'Not timed yet' });
      return tiles;
    },
    controls() {
      const moving = pulling !== null || winding !== null;
      return [
        { id: 'pull10', label: 'Let go from 10°', disabled: moving, run: () => letGoFrom(WIDE) },
        { id: 'pull5', label: 'Let go from 5°', disabled: moving, run: () => letGoFrom(PULLS[0]) },
        { id: 'clock', label: model.timing ? 'Stop the clock' : 'Start the clock', disabled: model.state !== 'swinging', run: press },
        { id: 'skip', label: `Skip to swing ${SWINGS - 1}`, disabled: !model.timing || model.swings >= SWINGS - 1, run: () => void (model.skip() && (ticks = model.swings)) },
        { id: 'ball', label: 'Next ball', disabled: moving, run: () => swap((MASSES.indexOf(model.mass as (typeof MASSES)[number]) + 1) % MASSES.length) },
        { id: 'longer', label: 'Longer string', disabled: pulling !== null || step(1) === null, run: () => wind(1) },
        { id: 'shorter', label: 'Shorter string', disabled: pulling !== null || step(-1) === null, run: () => wind(-1) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      const a = model.angle * RAD;
      const bob = rig.root.localToWorld(at.bob.set(model.length * Math.sin(a), rig.bobY + model.length * (1 - Math.cos(a)) + 0.3, 0));
      if (model.state === 'held') out.push({ id: 'bob', position: bob, text: `${Math.abs(model.angle).toFixed(0)}°` });
      else if (model.state === 'rest') out.push({ id: 'bob', position: bob, text: `${model.mass} kg`, sub: model.last ? undefined : 'pull it aside' });
      if (model.state !== 'swinging')
        MASSES.forEach((mass, i) => {
          if (mass === model.mass || i === carried) return;
          out.push({ id: `ball-${i}`, position: rig.balls[i].getWorldPosition(at.balls[i]).add(LIFT), text: `${mass} kg` });
        });
      out.push({ id: 'crank', position: rig.tags.crank.getWorldPosition(at.crank), text: `${model.length.toFixed(2)} m`, sub: 'winch' });
      if (model.state === 'swinging' && !model.timing && !model.last) out.push({ id: 'clock', position: rig.tags.clock.getWorldPosition(at.clock), text: 'Stop-clock', sub: 'press to start' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      marks?.removeFromParent();
      marks?.geometry.dispose();
      marks?.dispose();
      markMaterial?.dispose();
      marks = null;
      markMaterial = null;
      rig.setHighlight(false);
      rig.setResults([], new Set());
      rig.setClock(0, 0, false);
      rig.setAngle(0);
      rig.setLength(LENGTHS[2]);
      rig.hang(0);
      rig.setCrank(0);
      rig.busy = false;
    },
  };
}
const LIFT = new THREE.Vector3(0, 0.26, 0);
