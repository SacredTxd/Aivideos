// Optical fibre station, in two parts on one bench.
//
// Part one: the student swings the laser ray box round the protractor ring (drag it, or use the buttons). Its
// ray goes into the semicircular block through the curved face, along a radius, and meets the flat face from
// inside the glass. The refracted ray bends away from the normal and fades as the angle of incidence grows;
// the student presses a brass key when it is about to vanish along the surface (the critical angle), then swings on
// to watch all the light being reflected.
//
// Part two: the student takes the free end of a thick model fibre and carries it round to a receiver. The
// laser's ray is followed along the fibre bounce by bounce; where a bend is too tight the ray meets the wall
// at less than the critical angle and part of it escapes. A second brass key sends pulses of light.
// The model (light-fibre.model.ts) holds the working.
import * as THREE from 'three';
import type { FibreRig } from '../../../world/exhibits/light/light-fibre';
import { fittedShot } from '../../arrows';
import { Hands, onPlane, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { BLOCK, CRITICAL, FIBRE, FibreModel, GLASS, sineOfCritical, type Dock } from './light-fibre.model';
import { Beams, INCIDENT, REFRACTED } from './light-refraction';
import { RAD, rays, type Vec } from './light-refraction.model';

const NORMAL_NEAR: Vec = { x: 0, z: 1 };
const NORMAL_FAR: Vec = { x: 0, z: -1 };
const REFLECTED = 0x7dffb0;
const LAMP = 0x9dffc4;
/** how fast a button carries the fibre's end round, in degrees a second */
const CARRY = 150;
/** how bright the steady ray in the fibre is drawn, against a pulse at 1 */
const STEADY = 0.55;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FibreRig;
  const model = new FibreModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  // on a narrow screen the camera stays under the ceiling
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.05, 4.6);
  const C = rig.centre;
  const O = rig.origin;
  /** where the fibre's bend begins: the free end is carried round this point */
  const E = { x: O.x + FIBRE.lead, z: O.z };
  const inv = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const tags = { i: new THREE.Vector3(), r: new THREE.Vector3(), wall: new THREE.Vector3(), leak: new THREE.Vector3() };
  let beams: Beams | null = null;
  let running = false;
  let drawn = '';
  /** a line that answers the last thing the student did, and how long it stays */
  let said = '';
  let saidFor = 0;
  /** seconds left of the pulse of light that is on its way */
  let pulse = 0;
  /** where a button is carrying the fibre's end to */
  let carry: number | null = null;

  const say = (text: string): void => {
    said = text;
    saidFor = 8;
  };
  /** a button has done a handle's job: its glowing ring is no longer needed */
  const used = (handle: Handle): void => {
    if (!handle.hint) return;
    hands.remove(handle);
    handle.hint = false;
    hands.add(handle);
  };

  /** move the ray box: `move` does it, and this answers with the sounds */
  const swing = (move: () => void): void => {
    const before = model.angle;
    const marks = model.seen.length;
    const beyond = model.beyond;
    move();
    if (model.angle === before) return;
    // what was said about the old angle no longer holds
    said = '';
    if (model.seen.length > marks) ctx.sound('tick');
    if (model.beyond && !beyond) ctx.sound('ping');
  };
  const mark = (): void => {
    const got = model.mark();
    const face = model.face;
    if (got === 'found') {
      ctx.sound('right');
      say(`You marked ${model.i}°. At ${Math.floor(CRITICAL)}° there is still a refracted ray and at ${Math.ceil(CRITICAL)}° there is none, so the critical angle is between them. The board works it out: sin c = 1 ÷ n = 1 ÷ ${GLASS.toFixed(2)} = ${sineOfCritical(GLASS).toFixed(3)}, so c = ${CRITICAL.toFixed(1)}°.`);
    } else if (got === 'again') {
      ctx.sound('click');
      say(`The critical angle is already on the board: ${CRITICAL.toFixed(1)}°.`);
    } else if (got === 'below') {
      ctx.sound('click');
      say(`Not yet: at ${model.i}° the refracted ray still leaves the glass, at ${face.r!.toFixed(1)}° from the normal. Make the angle of incidence bigger until it is almost along the flat face and about to vanish.`);
    } else {
      ctx.sound('click');
      say(`Too far: at ${model.i}° there is no refracted ray left. Come back until it just appears, skimming the flat face.`);
    }
  };
  /** the share of the light that reaches the end of the fibre, in words */
  const share = (): string => (model.percent < 1 && model.light.arriving > 0 ? 'less than 1%' : `${model.percent}%`);
  const docked = (before: Dock | null): void => {
    const d = model.dock;
    if (!d || d === before) return;
    ctx.sound('click');
    if (model.light.arriving >= FIBRE.enough) say(`The end is in receiver ${d} and its lamp is lit: ${share()} of the light arrives. Tap the brass key to send a pulse.`);
    else say(`The end is in receiver ${d}, but its lamp stays dark: ${share()} of the light arrives. Look at the outside of the bend.`);
  };
  const send = (): void => {
    if (pulse > 0) return;
    const got = model.pulse();
    pulse = FIBRE.pulse;
    if (got === 'read') {
      ctx.sound('ping');
      say(`Receiver ${model.dock}'s lamp repeated the pulse: ${model.read} of ${FIBRE.pulses} read.`);
    } else if (got === 'weak') {
      ctx.sound('tick');
      say(`Too dim to read: ${share()} of the pulse reached receiver ${model.dock}. The bend is too tight and light is escaping from it.`);
    } else {
      ctx.sound('tick');
      say('The pulse left the end of the fibre into the air. Carry the end round to a receiver first.');
    }
  };

  /** the pointer's place on the bench top, in the exhibit's own space */
  const onBench = (ray: THREE.Ray): THREE.Vector3 | null => onPlane(ray, point, normal, hit)?.applyMatrix4(inv) ?? null;
  /** how far round from the normal the pointer is, in degrees, the normal pointing at the visitor */
  const pointerAngle = (ray: THREE.Ray): number | null => {
    const at = onBench(ray);
    return at ? Math.atan2(at.x - C.x, at.z - C.z) / RAD : null;
  };
  /**
   * How far the fibre is turned when its end is under the pointer. The free length lies along an arc of a
   * circle, and the straight line from the start of an arc to a point on it leans at half the angle the arc has turned by there.
   */
  const pointerTurn = (ray: THREE.Ray): number | null => {
    const at = onBench(ray);
    if (!at) return null;
    let lean = Math.atan2(at.z - E.z, at.x - E.x) / RAD;
    if (lean < -90) lean = 180;
    // (the hand holds the fibre a little short of its end, where the arc has turned a little less)
    return (Math.max(0, lean) * 2 * FIBRE.free) / (FIBRE.free - rig.grip);
  };
  /** each thing keeps the place under the hand that it was taken hold of by */
  let lead = 0;
  const armHandle = hands.add({
    object: rig.arm,
    hint: true,
    onGrab(ray) {
      lead = (pointerAngle(ray) ?? model.angle) - model.angle;
    },
    onDrag(ray) {
      const a = pointerAngle(ray);
      if (a !== null) swing(() => model.set(a - lead));
    },
  });
  const markHandle = hands.add({ object: rig.keys.mark, hint: true, enabled: () => model.critical === null, onTap: mark });
  let slack = 0;
  const tipHandle = hands.add({
    object: rig.tip,
    hint: true,
    enabled: () => model.blockDone,
    onGrab(ray) {
      carry = null;
      slack = (pointerTurn(ray) ?? model.turn) - model.turn;
    },
    onDrag(ray) {
      const t = pointerTurn(ray);
      if (t === null) return;
      const before = model.dock;
      model.bend(t - slack);
      if (before && !model.dock) said = '';
      docked(before);
    },
  });
  const pulseHandle = hands.add({ object: rig.keys.pulse, hint: true, enabled: () => model.blockDone, onTap: send });

  const draw = (): void => {
    if (!beams) return;
    beams.begin();
    /* the block */
    const a = model.angle * RAD;
    const sx = C.x + Math.sin(a) * BLOCK.source;
    const sz = C.z + Math.cos(a) * BLOCK.source;
    // the normal: a white line at right angles to the flat face, through the point where the ray strikes it
    beams.bar(C.x, C.z - 0.42, C.x, C.z + 0.42, 0.006, 0xffffff, 0.7);
    const R = rays(model.angle, GLASS, 1);
    beams.ray(sx, sz, C.x, C.z);
    // the refracted ray fades as the reflected ray grows: together they carry all the light
    if (R.refracted) beams.ray(C.x, C.z, C.x + R.refracted.x * BLOCK.ring, C.z + R.refracted.z * BLOCK.ring, 1 - R.reflectedShare);
    // (a weak reflected ray is drawn a little brighter than life so that it can be seen)
    beams.ray(C.x, C.z, C.x + R.reflected.x * BLOCK.ring, C.z + R.reflected.z * BLOCK.ring, 0.12 + 0.88 * R.reflectedShare);
    if (model.angle !== 0) {
      beams.fan(C.x, C.z, NORMAL_NEAR, { x: -R.incident.x, z: -R.incident.z }, 0.2, INCIDENT);
      if (R.refracted) beams.fan(C.x, C.z, NORMAL_FAR, R.refracted, 0.2, REFRACTED);
      else beams.fan(C.x, C.z, NORMAL_NEAR, R.reflected, 0.2, REFLECTED);
    }
    /* the fibre */
    const T = model.light;
    const on = pulse > 0 ? 1 : STEADY;
    beams.ray(rig.outlet.x, rig.outlet.z, O.x, O.z, on);
    for (const s of T.path) beams.ray(O.x + s.x0, O.z + s.z0, O.x + s.x1, O.z + s.z1, on * (0.03 + 0.97 * s.power));
    for (const l of T.leaks) {
      if (l.power < 0.004) continue;
      const far = 0.14 + 0.5 * Math.sqrt(l.power);
      beams.ray(O.x + l.x, O.z + l.z, O.x + l.x + l.dir.x * far, O.z + l.z + l.dir.z * far, on * Math.min(1, 0.1 + l.power));
    }
    if (!model.dock && T.out) beams.ray(O.x + T.end.x, O.z + T.end.z, O.x + T.end.x + T.out.x * 0.3, O.z + T.end.z + T.out.z * 0.3, on * T.arriving);
    // the lamp of the receiver the end is plugged into glows with the light that arrives, and flashes with a pulse
    const d = model.dock;
    if (d) beams.bar(rig.lamps[d].x - 0.037, rig.lamps[d].z, rig.lamps[d].x + 0.037, rig.lamps[d].z, 0.074, LAMP, (pulse > 0 ? 1 : 0.4) * Math.min(1, T.arriving + 0.02));
    beams.end();
    rig.setAngle(model.angle);
    rig.setFibre(model.turn);
  };

  const face = (): string => {
    const f = model.face;
    if (f.r === null) return `Angle of incidence ${model.i}°: total internal reflection, no refracted ray`;
    return `Angle of incidence ${model.i}°, angle of refraction ${f.r.toFixed(1)}°`;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      inv.copy(rig.root.matrixWorld).invert();
      point.set(0, rig.beamY, 0).applyMatrix4(rig.root.matrixWorld);
      normal.set(0, 1, 0).transformDirection(rig.root.matrixWorld);
      beams = new Beams(rig.root, ctx.world.dynamic, rig.beamY, 72, 3);
      drawn = '';
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      if (carry !== null) {
        // a button carries the end round at a steady pace, and lets it click in when it gets there
        const before = model.dock;
        const step = CARRY * dt;
        if (Math.abs(carry - model.turn) <= step) {
          model.bend(carry);
          carry = null;
          docked(before);
        } else model.bend(model.turn + Math.sign(carry - model.turn) * step, false);
      }
      pulse = Math.max(0, pulse - dt);
      saidFor = Math.max(0, saidFor - dt);
      const now = `${model.angle},${model.turn},${pulse > 0},${model.seen.length},${model.critical ?? ''},${model.read}`;
      if (now !== drawn) {
        drawn = now;
        draw();
        rig.draw({ seen: model.seen, critical: model.critical, dock: model.dock, percent: model.percent, read: model.read });
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Inside the glass, light that meets the wall at more than the critical angle is totally internally reflected. That is how an optical fibre keeps the light in and carries the pulses to the receiver.';
      if (saidFor > 0 && said) return said;
      if (model.critical === null) {
        if (model.face.r === null) return 'There is no refracted ray now: all the light is reflected inside the glass. Swing the ray box back until the refracted ray just appears, skimming the flat face, and press the brass key there.';
        return 'Drag the ray box round the ring, or use the buttons. The ray goes into the glass and meets the flat face from inside. Watch the refracted ray bend away from the normal: when it is almost along the flat face and about to vanish, press the brass key.';
      }
      if (!model.beyond) return `Now make the angle of incidence bigger still, ${BLOCK.beyond}° or more. Where does the light go?`;
      if (!model.dock) return 'Past the critical angle all the light is reflected: total internal reflection. A fibre uses it. Take the free end of the model fibre and carry it round to a receiver.';
      if (model.light.arriving < FIBRE.enough) return `This bend is too tight. On the outside of the bend the ray meets the wall at less than the critical angle, so part of it is refracted out at every bounce. Carry the end to receiver ${model.dock === 'A' ? 'B' : 'A'}.`;
      return `The ray zigzags along the fibre by total internal reflection and lights the receiver. Tap the brass key to send pulses: ${model.read} of ${FIBRE.pulses} read.`;
    },
    readout(): SimReadout[] {
      const d = model.dock;
      return [
        { label: 'Inside the glass block', value: face() },
        {
          label: 'Critical angle',
          value: model.critical === null ? 'Not found yet' : `About ${model.critical}° by hand. sin c = 1 ÷ ${GLASS.toFixed(2)} = ${sineOfCritical(GLASS).toFixed(3)}, c = ${CRITICAL.toFixed(1)}°`,
        },
        model.solved
          ? { label: 'Model fibre', value: `Signal sent: ${model.read} pulses read at the receiver`, tone: 'ok' as const }
          : { label: 'Model fibre', value: `${d ? `Receiver ${d}` : 'End in the air'}: ${share()} of the light arrives. Pulses read: ${model.read} of ${FIBRE.pulses}` },
      ];
    },
    controls(): SimControl[] {
      const nudge = (by: number) => () => (used(armHandle), swing(() => model.nudge(by)));
      const to = (d: Dock) => () => {
        used(tipHandle);
        carry = FIBRE.docks[d];
      };
      const busy = carry !== null;
      return [
        { id: 'less5', label: `${BLOCK.step}° less`, run: nudge(-BLOCK.step) },
        { id: 'more5', label: `${BLOCK.step}° more`, run: nudge(BLOCK.step) },
        { id: 'less1', label: `${BLOCK.fine}° less`, run: nudge(-BLOCK.fine) },
        { id: 'more1', label: `${BLOCK.fine}° more`, run: nudge(BLOCK.fine) },
        { id: 'mark', label: 'Mark critical angle', disabled: model.critical !== null, run: () => (used(markHandle), mark()) },
        { id: 'toA', label: 'Fibre to A', disabled: !model.blockDone || busy || model.dock === 'A', run: to('A') },
        { id: 'toB', label: 'Fibre to B', disabled: !model.blockDone || busy || model.dock === 'B', run: to('B') },
        { id: 'pulse', label: 'Send a pulse', disabled: !model.blockDone || busy || pulse > 0, run: () => (used(pulseHandle), send()) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const world = rig.root.matrixWorld;
      const y = rig.beamY + 0.1;
      const a = model.angle * RAD;
      const R = rays(model.angle, GLASS, 1);
      const side = model.angle < 0 ? -1 : 1;
      const out: SimLabel[] = [{ id: 'i', position: tags.i.set(C.x + Math.sin(a) * 0.36 + side * 0.12, y, C.z + Math.cos(a) * 0.36 + 0.06).applyMatrix4(world), text: `i = ${model.i}°`, sub: 'angle of incidence' }];
      if (R.refracted) out.push({ id: 'r', position: tags.r.set(C.x + R.refracted.x * 0.36, y, C.z + R.refracted.z * 0.36 - 0.04).applyMatrix4(world), text: `r = ${model.face.r!.toFixed(1)}°`, sub: 'angle of refraction' });
      else out.push({ id: 'r', position: tags.r.set(C.x + R.reflected.x * 0.6 - side * 0.1, y, C.z + R.reflected.z * 0.6 + 0.06).applyMatrix4(world), text: 'Total internal reflection', sub: `angle of reflection ${model.i}°` });
      if (model.blockDone) {
        // in the fibre: the angle of incidence where light first escapes or, if none does, at a bounce that reflects it all
        const T = model.light;
        const kept = T.bounces.find((b) => b.total);
        const lost = T.leaks.find((l) => l.power > 0.004);
        if (lost) out.push({ id: 'wall', position: tags.leak.set(O.x + lost.x + lost.dir.x * 0.2, y, O.z + lost.z + lost.dir.z * 0.2).applyMatrix4(world), text: `i = ${lost.i.toFixed(1)}°`, sub: `less than ${CRITICAL.toFixed(1)}°: light escapes` });
        else if (kept) out.push({ id: 'wall', position: tags.wall.set(O.x + kept.x, y, O.z + kept.z - 0.08).applyMatrix4(world), text: `i = ${kept.i.toFixed(1)}°`, sub: `more than ${CRITICAL.toFixed(1)}°: all reflected` });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      beams?.dispose();
      beams = null;
      rig.setAngle(BLOCK.start);
      rig.setFibre(0);
      rig.draw({ seen: [], critical: null, dock: null, percent: 100, read: 0 });
      rig.setHighlight(false);
    },
  };
}
