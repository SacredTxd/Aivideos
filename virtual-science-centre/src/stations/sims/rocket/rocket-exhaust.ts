// Exhaust station: the student pulls the firing lever to send a model rocket along a track in a clear
// chamber, cranks the vacuum pump (drag its wheel round) to take the air out, and fires it again. Light gates
// time both runs. While the model's valve is open two arrows show the pair of forces: the force of the rocket
// on the gas, drawn on the gas, and the force of the gas on the rocket, drawn on the rocket. Buttons and keys
// do the same as the hand. The model (rocket-exhaust.model.ts) holds the physics; this file reads the hand
// and draws the air, the gas and the arrows.
import * as THREE from 'three';
import { MODEL, PLACES, TUBE, type ExhaustRig } from '../../../world/exhibits/rocket/rocket-exhaust';
import { ARROW, ForceArrow, fittedShot } from '../../arrows';
import { EXHAUST } from '../../data/rocket/rocket-exhaust';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { ExhaustModel } from './rocket-exhaust.model';

const TAU = Math.PI * 2;
/** dots that stand for the air in the chamber, and puffs of the model's gas */
const AIR = 70;
const PUFFS = 26;
/** the gas is drawn leaving far slower than it really does (200 m/s), so that it can be seen */
const PUFF = { every: 0.035, speed: 1.5, life: 0.5 };
/** how fast the buttons turn the wheels, in radians a second */
const CRANK_RATE = 13;
const VALVE_RATE = 5;
/** an arrow this long, in metres, stands for the 0.2 N force */
const ARROW_LENGTH = 0.42;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as ExhaustRig;
  let model = new ExhaustModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.25);
  const crankTurner = new Turner(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  const valveTurner = new Turner(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  const leverTurner = new Turner(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  const gaugeTag = new THREE.Vector3();
  const displayTag = new THREE.Vector3();
  const rocketTag = new THREE.Vector3();
  const gasTag = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const from = new THREE.Vector3();
  const FORWARDS = new THREE.Vector3(1, 0, 0);
  const BACKWARDS = new THREE.Vector3(-1, 0, 0);
  const c = new THREE.Color();
  /** the air: where each dot is and how it is moving, in the exhibit's own space */
  const air = Array.from({ length: AIR }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  const puffs: { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number }[] = [];
  let dots: THREE.InstancedMesh | null = null;
  let onRocket: ForceArrow | null = null;
  let onGas: ForceArrow | null = null;
  let hiss: ReturnType<SimContext['voice']> | null = null;
  let running = false;
  let crankAngle = 0.6;
  /** radians the buttons have still to turn the pump's wheel */
  let crankOwed = 0;
  let strokes = 0;
  let valveAngle = 0;
  let valveGoal: number | null = null;
  /** the lever: how far the hand has pulled it, whether the hand holds it, and how long a button press keeps it over */
  let leverPull = 0;
  let leverHeld = false;
  let leverFired = false;
  let leverTimer = 0;
  let leverShown = 0;
  let sincePuff = 0;
  let wasThrusting = false;

  /** Turn the pump's wheel by an angle: it works whichever way the wheel is turned. */
  const pump = (radians: number) => {
    crankAngle += radians;
    model.crank(Math.abs(radians) / TAU);
    const now = Math.floor(Math.abs(crankAngle - 0.6) / Math.PI);
    if (now !== strokes) {
      strokes = now;
      ctx.sound('tick');
    }
  };
  const setValve = (angle: number) => {
    const before = model.valve;
    valveAngle = Math.max(0, Math.min(Math.PI, angle));
    model.valve = valveAngle / Math.PI;
    if (before <= 0.02 && model.valve > 0.02 && model.air < 0.9) ctx.sound('hiss');
  };
  const fire = () => {
    if (model.fire()) ctx.sound('whoosh');
  };

  hands.add({
    object: rig.lever,
    hint: true,
    enabled: () => model.phase === 'ready',
    onGrab(ray) {
      rig.frame('lever', leverTurner.centre, leverTurner.axis, leverTurner.zero);
      leverTurner.grab(ray);
      leverHeld = true;
      leverFired = false;
      leverPull = 0;
    },
    onDrag(ray) {
      // pulled to the right: clockwise as the visitor sees it
      leverPull = Math.max(0, Math.min(1, leverPull - leverTurner.drag(ray) / 1.2));
      if (leverPull > 0.8 && !leverFired) {
        leverFired = true;
        fire();
      }
    },
    onRelease() {
      leverHeld = false;
      leverPull = 0;
    },
    // a tap pulls it for you
    onTap() {
      controlFire();
    },
  });
  hands.add({
    object: rig.crank,
    hint: true,
    onGrab(ray) {
      rig.frame('crank', crankTurner.centre, crankTurner.axis, crankTurner.zero);
      crankTurner.grab(ray);
      crankOwed = 0;
    },
    onDrag(ray) {
      pump(crankTurner.drag(ray));
    },
  });
  hands.add({
    object: rig.valve,
    onGrab(ray) {
      rig.frame('valve', valveTurner.centre, valveTurner.axis, valveTurner.zero);
      valveTurner.grab(ray);
      valveGoal = null;
    },
    onDrag(ray) {
      setValve(valveAngle + valveTurner.drag(ray));
    },
    // a tap opens it fully, or shuts it
    onTap() {
      valveGoal = valveAngle > Math.PI / 2 ? 0 : Math.PI;
    },
  });

  const controlCrank = () => {
    crankOwed += TAU;
  };
  const controlValve = () => {
    valveGoal = (valveGoal ?? valveAngle) > Math.PI / 2 ? 0 : Math.PI;
    ctx.sound('click');
  };
  function controlFire(): void {
    if (model.phase !== 'ready') return;
    leverTimer = 0.45;
    fire();
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'KeyD' || e.code === 'KeyW') {
      if (crankOwed < TAU) controlCrank();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      if (!e.repeat) controlValve();
    } else if (e.code === 'KeyF') {
      if (!e.repeat) controlFire();
    } else return;
    e.preventDefault();
  };

  /** A place in the exhibit's own space, as a world position. */
  const toWorld = (out: THREE.Vector3, x: number, y: number, z: number) => rig.root.localToWorld(out.set(x, y, z));

  const scatter = () => {
    const r = TUBE.radius - 0.035;
    for (const d of air) {
      const a = Math.random() * TAU;
      const k = Math.sqrt(Math.random()) * r;
      d.x = TUBE.x0 + 0.06 + Math.random() * (TUBE.x1 - TUBE.x0 - 0.12);
      d.y = TUBE.y + Math.sin(a) * k;
      d.z = TUBE.z + Math.cos(a) * k;
      const b = Math.random() * TAU;
      const up = Math.random() * 2 - 1;
      const flat = Math.sqrt(1 - up * up);
      d.vx = Math.cos(b) * flat * 0.3;
      d.vy = up * 0.3;
      d.vz = Math.sin(b) * flat * 0.3;
    }
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      model = new ExhaustModel();
      crankOwed = 0;
      valveAngle = 0;
      valveGoal = null;
      leverPull = leverShown = leverTimer = 0;
      leverHeld = false;
      wasThrusting = false;
      puffs.length = 0;
      scatter();
      rig.root.updateWorldMatrix(true, false);
      toWorld(gaugeTag, ...PLACES.gauge);
      toWorld(displayTag, ...PLACES.display);
      // the air and the gas: small balls in one mesh, made here and freed in stop()
      dots = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), AIR + PUFFS);
      dots.count = 0;
      dots.frustumCulled = false;
      dots.castShadow = false;
      dots.renderOrder = 2;
      rig.root.add(dots);
      onRocket = new ForceArrow(ARROW.push, 0.014);
      onGas = new ForceArrow(ARROW.drag, 0.014);
      onRocket.object.visible = onGas.object.visible = false;
      rig.root.add(onRocket.object, onGas.object);
      hiss = ctx.voice('noise', 2600);
      rig.setHighlight(true);
      hands.start();
      addEventListener('keydown', onKey);
    },
    update(dt) {
      /* the hand on the wheels and the lever, or the buttons */
      if (crankOwed > 0) {
        const turn = Math.min(crankOwed, dt * CRANK_RATE);
        crankOwed -= turn;
        pump(-turn);
      }
      if (valveGoal !== null) {
        const step = dt * VALVE_RATE;
        if (Math.abs(valveGoal - valveAngle) <= step) {
          setValve(valveGoal);
          valveGoal = null;
        } else setValve(valveAngle + Math.sign(valveGoal - valveAngle) * step);
      }
      leverTimer = Math.max(0, leverTimer - dt);
      const leverGoal = leverHeld ? leverPull : leverTimer > 0 ? 1 : 0;
      leverShown += (leverGoal - leverShown) * (1 - Math.exp(-dt * 22));

      const had = model.last;
      model.step(dt);
      if (model.last !== had) ctx.sound('ping');
      if (wasThrusting && !model.thrusting) ctx.sound('thud');
      wasThrusting = model.thrusting;

      /* the exhibit follows */
      rig.setCrank(crankAngle);
      rig.setValve(valveAngle);
      rig.setGauge(model.air);
      rig.setLever(leverShown);
      rig.setModel(model.x);
      // sound needs a medium: with the air pumped out, far less of the hiss reaches you
      hiss?.set(model.thrusting ? 0.22 * (0.12 + 0.88 * model.air) : 0);

      /* the pair of forces, while the model's valve is open */
      const cx = MODEL.x + model.x;
      const nozzle = cx + MODEL.nozzle;
      if (onRocket && onGas) {
        const on = model.thrusting ? ARROW_LENGTH : 0;
        // the force of the gas on the rocket: drawn on the rocket, pointing the way it flies
        onRocket.set(from.set(cx, MODEL.y, MODEL.z), FORWARDS, on);
        // the force of the rocket on the gas: drawn on the gas behind the nozzle, pointing backwards, the same length
        onGas.set(from.set(nozzle - 0.05, MODEL.y, MODEL.z), BACKWARDS, on);
      }
      toWorld(rocketTag, cx + 0.5, MODEL.y + 0.33, MODEL.z);
      toWorld(gasTag, nozzle - 0.42, MODEL.y + 0.33, MODEL.z);

      /* the air in the chamber and the model's gas */
      if (dots) {
        let n = 0;
        const shown = Math.round(AIR * model.air);
        const r = TUBE.radius - 0.03;
        for (let i = 0; i < shown; i++) {
          const d = air[i];
          if (!ctx.reducedMotion) {
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.z += d.vz * dt;
            if (d.x < TUBE.x0 + 0.05 || d.x > TUBE.x1 - 0.05) {
              d.vx = -d.vx;
              d.x = Math.max(TUBE.x0 + 0.05, Math.min(TUBE.x1 - 0.05, d.x));
            }
            const oy = d.y - TUBE.y;
            const oz = d.z - TUBE.z;
            const far = Math.hypot(oy, oz);
            if (far > r) {
              // bounce off the wall of the tube: turn the velocity back about the wall's normal
              const ny = oy / far;
              const nz = oz / far;
              const out = d.vy * ny + d.vz * nz;
              if (out > 0) {
                d.vy -= 2 * out * ny;
                d.vz -= 2 * out * nz;
              }
              d.y = TUBE.y + ny * r;
              d.z = TUBE.z + nz * r;
            }
          }
          m.compose(p.set(d.x, d.y, d.z), q.identity(), s.setScalar(0.011));
          dots.setMatrixAt(n, m);
          dots.setColorAt(n, c.setHex(0x9cc4dc));
          n++;
        }
        sincePuff += dt;
        if (model.thrusting && sincePuff >= PUFF.every && puffs.length < PUFFS) {
          sincePuff = 0;
          puffs.push({ x: nozzle, y: MODEL.y, z: MODEL.z, vx: model.v - PUFF.speed, vy: (Math.random() - 0.5) * 0.22, vz: (Math.random() - 0.5) * 0.22, age: 0 });
        }
        for (let i = puffs.length - 1; i >= 0; i--) {
          const f = puffs[i];
          f.age += dt;
          if (f.age >= PUFF.life || f.x < TUBE.x0 + 0.05) {
            puffs.splice(i, 1);
            continue;
          }
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.z += f.vz * dt;
          const k = f.age / PUFF.life;
          m.compose(p.set(f.x, f.y, f.z), q.identity(), s.setScalar((0.02 + 0.035 * k) * (1 - k * k)));
          dots.setMatrixAt(n, m);
          dots.setColorAt(n, c.setHex(0xfff4dc));
          n++;
        }
        dots.count = n;
        dots.instanceMatrix.needsUpdate = true;
        if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'The same time and the same acceleration, with air and without. The air is not part of the pair of forces.';
      if (model.phase !== 'ready') return model.thrusting ? 'Watch the two arrows: one force on the gas, one on the rocket.' : 'The model is drawn back to the start.';
      if (!model.withAir && !model.withoutAir) return 'Pull the firing lever to the right, or tap it, and watch the two arrows. Or use the buttons.';
      if (!model.withoutAir) return model.pumpedOut ? 'The air is out. Pull the firing lever again.' : 'Now drag the pump wheel round and round until the gauge is near zero, then fire again.';
      return model.air >= EXHAUST.full ? 'The air is back. Pull the firing lever again.' : 'Turn the red valve to let the air back in, then fire again.';
    },
    readout() {
      const run = (r: typeof model.withAir, none: string) => (r ? `${r.time.toFixed(2)} s, so a = ${r.acceleration.toFixed(2)} m/s²` : none);
      return [
        { label: 'Air pressure in the chamber', value: `${model.pressure.toFixed(1)} kPa` },
        { label: 'Run with air', value: run(model.withAir, 'Not timed yet') },
        { label: 'Run with the air pumped out', value: run(model.withoutAir, model.pumpedOut ? 'Now fire the model' : 'Not timed yet') },
        model.solved
          ? { label: 'What the air changed', value: 'Nothing: same acceleration', tone: 'ok' as const }
          : { label: 'What the air changed', value: 'Time both runs to find out' },
      ];
    },
    controls() {
      const open = (valveGoal ?? valveAngle) > Math.PI / 2;
      return [
        { id: 'fire', label: 'Pull the firing lever', disabled: model.phase !== 'ready', run: controlFire },
        { id: 'crank', label: 'Crank the pump', disabled: model.air <= EXHAUST.floor + 1e-6, run: controlCrank },
        { id: 'valve', label: open ? 'Shut the air valve' : 'Let the air back in', run: controlValve },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      // the gauge's tag makes way for the arrows' tags while the model's valve is open
      if (!model.thrusting) out.push({ id: 'gauge', position: gaugeTag, text: `${model.pressure.toFixed(0)} kPa` });
      if (model.thrusting) {
        out.push({ id: 'timer', position: displayTag, text: `${model.clock.toFixed(2)} s` });
        out.push({ id: 'on-rocket', position: rocketTag, text: 'Force of gas on rocket', sub: `${EXHAUST.force} N forwards` });
        out.push({ id: 'on-gas', position: gasTag, text: 'Force of rocket on gas', sub: `${EXHAUST.force} N backwards` });
      } else if (model.last) {
        const r = model.last;
        out.push({ id: 'timer', position: displayTag, text: `${r.time.toFixed(2)} s`, sub: `from rest, final speed = 2 × average speed = ${((2 * EXHAUST.gates) / r.time).toFixed(2)} m/s; a = ${((2 * EXHAUST.gates) / r.time).toFixed(2)} m/s ÷ ${r.time.toFixed(2)} s = ${r.acceleration.toFixed(2)} m/s²` });
      } else out.push({ id: 'timer', position: displayTag, text: '0.00 s' });
      return out;
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      hiss?.stop();
      hiss = null;
      onRocket?.dispose();
      onGas?.dispose();
      onRocket = onGas = null;
      if (dots) {
        dots.removeFromParent();
        dots.geometry.dispose();
        (dots.material as THREE.Material).dispose();
        dots.dispose();
        dots = null;
      }
      puffs.length = 0;
      rig.setHighlight(false);
      rig.setLever(0);
      rig.setModel(0);
      rig.setValve(0);
      rig.setGauge(1);
    },
  };
}
