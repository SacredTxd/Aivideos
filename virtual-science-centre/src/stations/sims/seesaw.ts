// Seesaw station. The student pushes the 300 N crate along the beam until it balances the 150 N crate, or sits on the
// beam and is one of the loads: their character takes a seat on the west side, they type their mass (a weight cannot
// be handled, so that is the one figure with a field), and they move themselves and the sandbags by hand.
// Everything is dragged with the mouse or a finger; the buttons and keys do the same. The models (seesawModel.ts and
// seesawRider.ts) hold the physics. This file handles the pointer, the camera view, and the arrows and tags that
// show each weight.
import * as THREE from 'three';
import { clamp, smooth } from '../../core/math';
import type { CameraShot, SeesawRide, SeesawRig } from '../../core/types';
import { ARROW, ForceArrow } from '../arrows';
import { SEESAW, SEESAW_RIDE as RIDE } from '../data/campus';
import { Hands, onPlane } from '../hands';
import { createMassField, type MassField } from './seesawMass';
import { SeesawModel } from './seesawModel';
import { RiderModel } from './seesawRider';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from './types';

const fmt = (n: number, dp = 1) => n.toFixed(dp);
/** a moment in N m, with a decimal only where it has one */
const nm = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
/** metres either side of the pivot that must stay in view */
const VIEW_HALF_WIDTH = 2.95;
/**
 * Arrow length in metres for each newton of weight. The 300 N arrow stops at the beam's tick marks, so it never
 * covers the decimal point of the distance printed below them.
 */
const ARROW_SCALE = 0.38 / 300;
/** with the student on the beam the heavier side's arrow has this length, and the other is drawn to the same scale */
const RIDE_ARROW = 0.42;
/** a person on the beam is taller than a crate: the view goes up by this many metres so that their head and tag stay in it */
const HEADROOM = 0.24;
const DOWN = new THREE.Vector3(0, -1, 0);
/** seconds to get onto the seat */
const CLIMB = 0.6;
/** pulled this far off the line of the beam, the top sandbag comes away in the student's hand (metres) */
const LIFT = 0.45;
/** where the spare sandbag lies, in front of the beam: how far south of it, in metres */
const FRONT = 1.05;

/** The hall's shot as it is on a wide screen; on a narrow one a wider lens from further back and a little higher. */
export function fitShot(base: CameraShot, aspect: number): CameraShot {
  const fov = base.fov ?? 60;
  const toCam = base.position.clone().sub(base.target);
  const dist = toCam.length();
  const t0 = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  if (t0 * aspect * dist >= VIEW_HALF_WIDTH) return base;
  const t1 = Math.min(Math.tan(THREE.MathUtils.degToRad(31)), VIEW_HALF_WIDTH / (aspect * dist));
  const d1 = Math.min(dist * 1.55, VIEW_HALF_WIDTH / (t1 * aspect));
  const yaw = Math.atan2(toCam.x, toCam.z);
  const elev = Math.atan2(toCam.y, Math.hypot(toCam.x, toCam.z)) + (d1 / dist - 1) * 0.3;
  const position = new THREE.Vector3(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev)).multiplyScalar(d1).add(base.target);
  return { position, target: base.target, fov: THREE.MathUtils.radToDeg(Math.atan(t1) * 2) };
}

export function createSeesawSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as SeesawRig;
  const model = new SeesawModel(rig.maxTilt);
  const rider = new RiderModel(model.beam);
  const hands = new Hands(ctx, ctx.world.dynamic);
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const origin = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  /** the tag's place over each load: west (the heavy crate, or the student) and east (the light crate, or the sandbags) */
  const over = { west: new THREE.Vector3(), east: new THREE.Vector3() };
  const arrows = { west: new ForceArrow(ARROW.weight), east: new ForceArrow(ARROW.push) };
  let running = false;
  let shotFor = 0;
  let shot: CameraShot = ctx.shot;
  /** the view in use, the same object throughout: `shot`, raised a little while the student sits on the beam */
  const live: CameraShot = { position: ctx.shot.position.clone(), target: ctx.shot.target.clone(), fov: ctx.shot.fov };
  let raised = 0;
  let back = 1;
  let lift = HEADROOM;
  const aim = () => {
    live.target.copy(shot.target).y += lift * raised;
    live.position.copy(shot.position).sub(shot.target).multiplyScalar(1 + (back - 1) * raised).add(live.target);
    live.fov = shot.fov;
  };
  /**
   * On a laptop the panel (about 325 px) and the question (75 px, and a tag below it) leave little height in a low
   * window. The camera then stands further back and looks a little higher, so that everything from the spare sandbag to
   * the student's head, 2.33 m of picture, fits in between. A phone's panel is laid out to leave room.
   */
  const standBack = () => {
    const { clientWidth: w, clientHeight: h } = ctx.canvas;
    const metre = h * 0.194; // pixels to the metre at the beam, from the usual place
    const fits = (h - 445) / 2.33;
    back = w > 820 && h > 480 ? clamp(metre / fits, 1, 1.8) : 1;
    lift = back > 1 ? Math.max(HEADROOM, ((h - 335) / 2) * (back / metre) - 1.3) : HEADROOM;
  };

  /** the seat and the sandbags, while the experiment runs */
  let ride: SeesawRide | null = null;
  let field: MassField | null = null;
  /** put the cursor in the field as soon as it is on the page */
  let toField = false;
  let seated = false;
  /** the student has balanced the beam from the seat: they may go on whatever they try next */
  let rode = false;
  /** …and has it level just now */
  let level = false;
  /** the student has moved something since they sat down, so the opening line has done its work */
  let tried = false;
  /** 0 = standing beside the beam, 1 = on the seat */
  let climb = 0;
  const mount = new THREE.Object3D();

  /** where the crate and the sandbags are drawn while held: they follow the pointer and settle on a mark when let go */
  const held = { crate: model.heavyDistance, bags: rider.bagsAt, seat: rider.seat };
  const shown = { ...held };
  let grabOffset = 0;
  let grabY = 0;
  let lifted = false;
  const inHand = new THREE.Vector3();

  /** where the pointer is on an upright plane along the beam, in the seesaw's own space; z = 0 is through the beam */
  const pointer = (ray: THREE.Ray, z = 0): THREE.Vector3 | null => {
    rig.root.updateWorldMatrix(true, false);
    origin.set(0, 0, z).applyMatrix4(rig.root.matrixWorld);
    normal.set(0, 0, 1).applyQuaternion(rig.root.getWorldQuaternion(quat));
    const hit = onPlane(ray, origin, normal, v);
    return hit ? rig.root.worldToLocal(hit) : null;
  };

  /* ---------- the crates ---------- */
  hands.add({
    object: rig.crates.heavy,
    enabled: () => !seated,
    onGrab(ray) {
      grabOffset = model.heavyDistance + (pointer(ray)?.x ?? -model.heavyDistance);
      held.crate = model.heavyDistance;
    },
    onDrag(ray) {
      const p = pointer(ray);
      if (!p) return;
      held.crate = clamp(grabOffset - p.x, SEESAW.heavyMin, SEESAW.heavyMax);
      model.setHeavy(held.crate);
    },
  });

  /* ---------- the student and the sandbags ---------- */
  const sit = () => {
    if (!ride || seated) return;
    seated = true;
    climb = ctx.reducedMotion ? 1 : 0;
    tried = false;
    ride.setSeated(true);
    rig.setHighlight(null);
    shown.seat = rider.seat;
    shown.bags = rider.bagsAt;
    field ??= createMassField(() => rider.kg, (kg) => rider.setMass(kg));
    ctx.sound('pop');
    pose(0);
    // on a computer the student can type at once; on a phone that would bring the keyboard up over the seesaw
    toField = !coarse;
  };
  const getOff = () => {
    if (!ride || !seated) return;
    seated = false;
    ride.setSeated(false);
    rig.setHighlight('heavy');
    shown.crate = model.heavyDistance;
    ctx.sound('pop');
    pose(0);
  };
  const seatTo = (move: () => void) => {
    const from = rider.seat;
    move();
    if (rider.seat === from) return;
    tried = true;
    ctx.sound('tick');
  };
  const bagsTo = (move: () => void) => {
    const from = rider.bagsAt;
    move();
    if (rider.bagsAt !== from) tried = true;
  };
  const setCount = (n: number) => {
    if (n === rider.bags) return;
    rider.setCount(n);
    tried = true;
    ctx.sound('thud');
  };
  /** a sandbag in the student's hand: it comes forward from the beam to where it lies on the ground as it goes down */
  const carry = (ray: THREE.Ray) => {
    const low = pointer(ray, FRONT);
    if (!low || !ride) return;
    const z = FRONT * (1 - smooth(0.1, 0.8, low.y));
    const at = pointer(ray, z);
    if (!at) return;
    inHand.set(clamp(at.x, -2.6, 2.6), clamp(at.y, 0.11, 2), z + 0.02);
    ride.carry(inHand);
  };
  /** let go of the bag in hand: over the east half of the beam it goes on with the other, anywhere else back to the ground */
  const putDown = () => {
    lifted = false;
    ride?.carry(null);
    const beamTop = rig.pivotHeight - Math.tan(model.tilt) * inHand.x;
    if (inHand.x > 0.1 && inHand.y > beamTop - 0.25 && inHand.y < beamTop + 1.1) setCount(2);
    else ctx.sound('thud');
  };
  const addRideHandles = (r: SeesawRide) => {
    hands.add({ object: r.grips.chair, enabled: () => !seated, hint: true, onRelease: (meant) => meant && sit() });
    hands.add({
      object: r.grips.rider,
      enabled: () => seated,
      // the ring goes round the seat, not over the student's face
      hint: r.grips.chair,
      onGrab(ray) {
        held.seat = rider.seat;
        grabOffset = rider.seat + (pointer(ray)?.x ?? -rider.seat);
      },
      onDrag(ray) {
        const p = pointer(ray);
        if (!p) return;
        held.seat = grabOffset - p.x;
        seatTo(() => rider.setSeat(held.seat));
      },
    });
    hands.add({
      object: r.grips.stack,
      enabled: () => seated,
      hint: true,
      onGrab(ray) {
        const p = pointer(ray);
        held.bags = rider.bagsAt;
        grabOffset = p ? rider.bagsAt - p.x : 0;
        grabY = p?.y ?? 0;
      },
      onDrag(ray) {
        if (lifted) return carry(ray);
        const p = pointer(ray);
        if (!p) return;
        if (rider.bags > 1 && Math.abs(p.y - grabY) > LIFT) {
          lifted = true;
          setCount(1);
          ride?.setBags(1, shown.bags);
          return carry(ray);
        }
        held.bags = clamp(p.x + grabOffset, RIDE.bagMin, RIDE.bagMax);
        bagsTo(() => rider.setBags(held.bags));
      },
      onRelease: () => lifted && putDown(),
    });
    hands.add({
      object: r.grips.spare,
      enabled: () => seated && rider.bags < RIDE.bags,
      onDrag(ray) {
        lifted = true;
        carry(ray);
      },
      onRelease: () => lifted && putDown(),
      // a tap puts it on the beam as well
      onTap: () => setCount(2),
    });
  };

  /* ---------- drawing ---------- */
  /** the arrows start in the middle of each load and hang just in front of it, as the station's diagram draws them */
  const measureCrates = () => {
    for (const [k, side] of [['heavy', 'west'], ['light', 'east']] as const) {
      rig.crates[k].updateWorldMatrix(true, true);
      box.setFromObject(rig.crates[k]);
      box.getCenter(v);
      // the far top edge: from the camera's raised view this is the top of the crate's outline
      over[side].set(v.x, box.max.y, box.min.z);
      arrows[side].set(v.setZ(box.max.z + 0.05), DOWN, (k === 'heavy' ? SEESAW.heavyN : SEESAW.lightN) * ARROW_SCALE);
    }
  };
  const measureRide = (r: SeesawRide) => {
    const scale = RIDE_ARROW / Math.max(rider.weight, rider.load);
    // the student's weight acts straight down through the middle of the seat, the sandbags' through their middle
    r.place.updateWorldMatrix(true, false);
    arrows.west.set(v.set(0.3, 0.68, 0).applyMatrix4(r.place.matrixWorld), DOWN, rider.weight * scale);
    over.west.set(0, 1.36, -0.04).applyMatrix4(r.place.matrixWorld);
    r.grips.stack.updateWorldMatrix(true, true);
    box.setFromObject(r.grips.stack);
    box.getCenter(v);
    over.east.set(v.x, box.max.y + 0.03, v.z);
    arrows.east.set(v.setZ(box.max.z + 0.05), DOWN, rider.load * scale);
  };
  /** Draw the seesaw as the models have it. */
  const pose = (dt: number) => {
    const ease = (from: number, to: number, holding: boolean) => (ctx.reducedMotion || !dt ? to : from + (to - from) * (1 - Math.exp(-dt * (holding ? 30 : 14))));
    rig.setTilt(model.tilt);
    const up = seated ? 1 : 0;
    if (raised !== up) {
      raised = ctx.reducedMotion || Math.abs(up - raised) < 0.002 ? up : raised + (up - raised) * (1 - Math.exp(-dt * 6));
      aim();
    }
    if (!seated || !ride) {
      // held: the crate follows the pointer. Let go: it slides to the nearest mark.
      const holding = hands.held?.object === rig.crates.heavy;
      shown.crate = ease(shown.crate, holding ? held.crate : model.heavyDistance, holding);
      rig.setCrate('heavy', shown.crate);
      measureCrates();
      return;
    }
    // the seat clicks from mark to mark: while held it only leans a little towards the pointer
    const pulling = hands.held?.object === ride.grips.rider;
    shown.seat = ease(shown.seat, rider.seat + (pulling ? clamp((held.seat - rider.seat) * 0.3, -0.06, 0.06) : 0), pulling);
    const sliding = hands.held?.object === ride.grips.stack && !lifted;
    shown.bags = ease(shown.bags, sliding ? held.bags : rider.bagsAt, sliding);
    ride.setSeat(shown.seat);
    ride.setBags(rider.bags, shown.bags);
    measureRide(ride);
    // getting on: up from behind the beam and over onto the seat
    climb = Math.min(1, climb + dt / CLIMB);
    const u = smooth(0, 1, climb);
    ride.place.matrixWorld.decompose(mount.position, mount.quaternion, mount.scale);
    mount.position.z -= 0.75 * (1 - u);
    mount.position.y = mount.position.y * u + rig.root.position.y * (1 - u) + 0.35 * Math.sin(Math.PI * u);
  };

  /* ---------- keys ---------- */
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement | null)?.tagName ?? '')) return;
    if (!seated) {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') model.nudge(1);
      else if (e.code === 'KeyD' || e.code === 'ArrowRight') model.nudge(-1);
      else if (e.code === 'KeyS' && ride && !e.repeat) sit();
      else return;
    } else if (e.code === 'KeyA') seatTo(() => rider.nudgeSeat(1));
    else if (e.code === 'KeyD') seatTo(() => rider.nudgeSeat(-1));
    else if (e.code === 'ArrowLeft') bagsTo(() => rider.nudgeBags(-1));
    else if (e.code === 'ArrowRight') bagsTo(() => rider.nudgeBags(1));
    else if (e.code === 'KeyB' && !e.repeat) setCount(rider.bags === 1 ? 2 : 1);
    else if (e.code === 'KeyS' && !e.repeat) getOff();
    // a digit goes straight to the field for the mass
    else if (/^[0-9]$/.test(e.key)) return field?.focus();
    else return;
    e.preventDefault();
  };

  /** What to try next, from where the student sits and what is on the beam. It never says anything about their mass. */
  const advice = (): string => {
    if (rider.balanced) {
      return rider.weight > rider.load
        ? 'Balanced: a lighter load balances you because it is further from the pivot. Move your seat, then find the new place.'
        : 'Balanced. Move your seat to another mark, work out the new place for the load, then test it.';
    }
    if (!tried) return coarse ? 'Set your mass. Then drag yourself or the sandbag along the beam until it is level.' : 'Type your mass and press Enter. Then drag yourself (or press A and D) and the sandbag (or press ← and →) until the beam is level.';
    const where = `You sit ${fmt(rider.seat)} m from the pivot.`;
    const [one, them, turn] = rider.bags > 1 ? ['Two sandbags', 'they are', 'turn'] : ['One sandbag', 'it is', 'turns'];
    if (rider.reach === 'past the end') return `${where} ${one} cannot balance that, even at the end of the beam. Sit closer to the pivot${rider.bags < RIDE.bags ? ', or add a sandbag' : ''}.`;
    if (rider.reach === 'too near the pivot') return `${where} ${one} ${turn} the beam clockwise even when ${them} close to the pivot. Sit further out${rider.bags > 1 ? ', or take a sandbag off' : ''}.`;
    return `${where} Where must the ${rider.load} N load go to balance you? Work it out, then slide it there.`;
  };

  return {
    get shot() {
      if (shotFor !== ctx.camera.aspect) {
        shotFor = ctx.camera.aspect;
        shot = fitShot(ctx.shot, shotFor);
        standBack();
        aim();
      }
      return live;
    },
    start() {
      running = true;
      rig.setCrate('light', SEESAW.lightDistance);
      rig.setCrate('heavy', model.heavyDistance);
      rig.setHighlight('heavy');
      ctx.world.dynamic.add(arrows.west.object, arrows.east.object);
      ride = rig.openRide?.() ?? null;
      if (ride) addRideHandles(ride);
      hands.start();
      pose(0);
      addEventListener('keydown', onKey);
    },
    update(dt) {
      if (seated) {
        // nobody's weight is on the beam until they are on the seat
        if (climb >= 1) rider.step(dt);
        if (rider.solved && !level && rode) ctx.sound('right'); // (the station itself sounds the first one)
        level = rider.solved;
        rode ||= level;
      } else model.step(dt);
      pose(dt);
      hands.update(dt);
      if (toField && field?.element.isConnected) {
        toField = false;
        field.focus();
      }
    },
    get solved() {
      return rode || (!seated && model.solved);
    },
    get seat() {
      return seated ? mount : null;
    },
    get panel() {
      return seated ? (field?.element ?? null) : null;
    },
    hint() {
      if (seated) return advice();
      const push = coarse ? 'Drag the big crate along the beam, or use the buttons.' : 'Drag the big crate along the beam, or use the buttons or the A and D keys.';
      return ride ? `${push} Or take the yellow seat and be one of the loads yourself.` : push;
    },
    readout(): SimReadout[] {
      // (one line while seated: the panel must not grow over the spare sandbag)
      const beam = (balanced: boolean, resultant: number): SimReadout =>
        balanced ? { label: 'Beam', value: seated ? 'Balanced: equal moments' : 'Balanced: the moments are equal', tone: 'ok' } : { label: 'Beam', value: resultant > 0 ? 'Turns clockwise' : 'Turns anticlockwise' };
      if (seated)
        return [
          { label: 'Anticlockwise moment', value: `${rider.weight} N × ${fmt(rider.seat)} m = ${nm(rider.anticlockwise)} N m` },
          beam(rider.balanced, rider.resultant),
          { label: 'Clockwise moment', value: `${rider.load} N × ${fmt(rider.bagsAt, 2)} m = ${nm(rider.clockwise)} N m` },
        ];
      return [
        { label: 'Anticlockwise moment', value: `${SEESAW.heavyN} N × ${fmt(model.heavyDistance)} m = ${fmt(model.anticlockwise, 0)} N m` },
        beam(model.balanced, model.resultant),
        { label: 'Clockwise moment', value: `${SEESAW.lightN} N × ${fmt(SEESAW.lightDistance)} m = ${fmt(model.clockwise, 0)} N m` },
      ];
    },
    controls(): SimControl[] {
      if (seated)
        return [
          { id: 'you-out', label: 'You: out', icon: 'left', disabled: !rider.canSeat(1), run: () => seatTo(() => rider.nudgeSeat(1)) },
          { id: 'you-in', label: 'You: in', icon: 'right', disabled: !rider.canSeat(-1), run: () => seatTo(() => rider.nudgeSeat(-1)) },
          { id: 'get-off', label: 'Get off', icon: 'none', run: getOff },
          { id: 'load-in', label: 'Load: in', icon: 'left', disabled: !rider.canBags(-1), run: () => bagsTo(() => rider.nudgeBags(-1)) },
          { id: 'load-out', label: 'Load: out', icon: 'right', disabled: !rider.canBags(1), run: () => bagsTo(() => rider.nudgeBags(1)) },
          { id: 'bag', label: rider.bags < RIDE.bags ? 'Add a sandbag' : 'Take one off', icon: 'none', run: () => setCount(rider.bags < RIDE.bags ? rider.bags + 1 : 1) },
        ];
      const crate: SimControl[] = [
        { id: 'out', label: 'Away from the pivot', icon: 'left', disabled: model.heavyDistance >= SEESAW.heavyMax - 1e-6, run: () => model.nudge(1) },
        { id: 'in', label: 'Towards the pivot', icon: 'right', disabled: model.heavyDistance <= SEESAW.heavyMin + 1e-6, run: () => model.nudge(-1) },
      ];
      return ride ? [{ id: 'sit', label: 'Sit on the seesaw', main: true, run: sit }, ...crate] : crate;
    },
    labels(): SimLabel[] {
      if (!running) return [];
      if (seated)
        return [
          { id: 'heavy', position: over.west, text: `You: ${rider.weight} N`, sub: `${fmt(rider.seat)} m from the pivot` },
          { id: 'light', position: over.east, text: `${rider.load} N`, sub: `${fmt(rider.bagsAt, 2)} m from the pivot` },
        ];
      return [
        { id: 'heavy', position: over.west, text: `${SEESAW.heavyN} N`, sub: `${fmt(model.heavyDistance)} m from the pivot` },
        { id: 'light', position: over.east, text: `${SEESAW.lightN} N`, sub: `${fmt(SEESAW.lightDistance)} m from the pivot` },
      ];
    },
    stop() {
      if (!running) return;
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      // the student's number goes with them, and the seesaw is left with the crates on their marks
      seated = false;
      rider.forget();
      field?.element.remove();
      field = null;
      ride?.close();
      ride = null;
      rig.setHighlight(null);
      rig.setCrate('heavy', model.heavyDistance);
      model.beam.rest(model.resultant, model.balanced);
      rig.setTilt(model.tilt);
      for (const a of Object.values(arrows)) a.dispose();
    },
  };
}
