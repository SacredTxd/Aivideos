// Space radio station: the student cranks the vacuum pump (drag its wheel round), hears the bell fade as the
// air leaves the jar, can turn the red valve to let the air back, and presses the transmitter's key to send a
// radio signal across the jar to the receiver's lamp. Buttons and keys do the same. The model
// (rocket-space-radio.model.ts) holds the physics; this file reads the hand and makes the sound and the waves.
import * as THREE from 'three';
import type { RadioRig } from '../../../world/exhibits/rocket/rocket-space-radio';
import { fittedShot } from '../../arrows';
import { RADIO } from '../../data/rocket/rocket-space-radio';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { RadioModel } from './rocket-space-radio.model';

const TAU = Math.PI * 2;
/** how many wave fronts can be drawn at once */
const FRONTS = 22;
/** the wave fronts are drawn far slower than the waves really travel, so that they can be seen */
const SOUND = { every: 0.3, speed: 0.7, life: 1.5, colour: 0xffd77a };
const RADIO_WAVE = { every: 0.1, speed: 3.6, life: 0.36, colour: 0x6fe3ff };
/** the hammer strikes the gong this many times a second */
const STRIKES = 11;
/** how fast the buttons turn the wheels, in radians a second */
const CRANK_RATE = 13;
const VALVE_RATE = 5;

interface Front {
  radio: boolean;
  age: number;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as RadioRig;
  let model = new RadioModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.8);
  const crankTurner = new Turner(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  const valveTurner = new Turner(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  const bell = new THREE.Vector3();
  const aerial = new THREE.Vector3();
  const gaugeTag = new THREE.Vector3();
  const bellTag = new THREE.Vector3();
  const front = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  const fronts: Front[] = [];
  let rings: THREE.InstancedMesh | null = null;
  let tone: ReturnType<SimContext['voice']> | null = null;
  let overtone: ReturnType<SimContext['voice']> | null = null;
  let running = false;
  let crankAngle = 0.6;
  /** radians the buttons have still to turn the pump's wheel */
  let crankOwed = 0;
  let strokes = 0;
  let valveAngle = 0;
  let valveGoal: number | null = null;
  let keyHand = false;
  let keyTimer = 0;
  let keyShown = 0;
  let strike = 0;
  let sinceSound = 0;
  let sinceRadio = 0;
  let wasLit = false;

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
  hands.add({
    object: rig.key,
    hint: true,
    onGrab() {
      keyHand = true;
      ctx.sound('click');
    },
    onRelease() {
      keyHand = false;
    },
  });

  const controlCrank = () => {
    crankOwed += TAU;
  };
  const controlValve = () => {
    valveGoal = (valveGoal ?? valveAngle) > Math.PI / 2 ? 0 : Math.PI;
    ctx.sound('click');
  };
  const controlKey = () => {
    keyTimer = 0.8;
    ctx.sound('click');
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'KeyD' || e.code === 'KeyW') {
      if (crankOwed < TAU) controlCrank();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      if (!e.repeat) controlValve();
    } else if (e.code === 'KeyK') {
      if (!e.repeat) controlKey();
    } else return;
    e.preventDefault();
  };

  const emit = (radio: boolean) => {
    if (fronts.length < FRONTS) fronts.push({ radio, age: 0 });
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      model = new RadioModel();
      crankOwed = 0;
      valveAngle = 0;
      valveGoal = null;
      keyHand = false;
      keyTimer = 0;
      keyShown = 0;
      wasLit = false;
      fronts.length = 0;
      rig.point('bell', bell);
      rig.point('aerial', aerial);
      rig.point('gauge', gaugeTag);
      rig.point('jar', bellTag);
      rig.front(front);
      rig.root.getWorldQuaternion(q);
      // wave fronts: thin rings that grow, made here and freed in stop()
      const mat = new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false });
      rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.965, 1, 64), mat, FRONTS);
      rings.count = 0;
      rings.frustumCulled = false;
      rings.renderOrder = 5;
      ctx.world.dynamic.add(rings);
      tone = ctx.voice('triangle', 1850);
      overtone = ctx.voice('sine', 2790);
      rig.setHighlight(true);
      hands.start();
      addEventListener('keydown', onKey);
    },
    update(dt) {
      /* the hand on the wheels, or the buttons */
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
      keyTimer = Math.max(0, keyTimer - dt);
      model.key(keyHand || keyTimer > 0);
      model.step(dt);

      /* the exhibit follows */
      rig.setCrank(crankAngle);
      rig.setValve(valveAngle);
      rig.setGauge(model.pressure / 100);
      keyShown += ((model.keyDown ? 1 : 0) - keyShown) * (1 - Math.exp(-dt * 30));
      rig.setKey(keyShown);
      if (model.lamp !== wasLit) {
        wasLit = model.lamp;
        rig.setLamp(wasLit);
        if (wasLit) ctx.sound('ping');
      }

      /* the bell goes on ringing whatever the air does: the hammer strikes, and what you hear follows the air left */
      strike += dt * STRIKES;
      const beat = strike - Math.floor(strike);
      rig.setHammer(ctx.reducedMotion ? 0 : beat < 0.5 ? 1 - beat * 4 : -1 + (beat - 0.5) * 4);
      const ring = 0.5 + 0.5 * Math.exp(-beat * 3.5);
      tone?.set(0.34 * model.loudness * ring);
      overtone?.set(0.16 * model.loudness * ring);

      /* wave fronts */
      sinceSound += dt;
      if (sinceSound >= SOUND.every) {
        sinceSound = 0;
        emit(false);
      }
      sinceRadio += dt;
      if (model.keyDown && sinceRadio >= RADIO_WAVE.every) {
        sinceRadio = 0;
        emit(true);
      }
      if (rings) {
        let n = 0;
        for (let i = fronts.length - 1; i >= 0; i--) {
          const f = fronts[i];
          const kind = f.radio ? RADIO_WAVE : SOUND;
          f.age += dt;
          if (f.age >= kind.life) {
            fronts.splice(i, 1);
            continue;
          }
          const k = f.age / kind.life;
          const radius = 0.03 + f.age * kind.speed;
          p.copy(f.radio ? aerial : bell).addScaledVector(front, f.radio ? 0.12 : 0.1);
          m.compose(p, q, s.set(radius, radius, radius));
          rings.setMatrixAt(n, m);
          // a sound wave front is only as bright as the sound is loud; a radio wave does not care about the air
          const bright = (f.radio ? 0.7 : 0.9 * model.loudness) * (1 - k) ** 1.3;
          rings.setColorAt(n, c.setHex(kind.colour).multiplyScalar(bright));
          n++;
        }
        rings.count = n;
        rings.instanceMatrix.needsUpdate = true;
        if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag the pump wheel round and round. Turn the red valve to let the air back. Hold the key down to send. Or use the buttons.';
    },
    readout() {
      const loud = Math.round(model.loudness * 100);
      return [
        { label: 'Air pressure in the jar', value: `${model.pressure.toFixed(1)} kPa` },
        { label: 'Sound of the bell', value: model.quiet ? `Hardly heard: ${loud}% as loud` : `${loud}% as loud as at the start` },
        { label: 'Receiver lamp', value: model.lamp ? 'Lit: signal received' : 'Off' },
        model.solved
          ? { label: 'Radio signal across the vacuum', value: 'Received', tone: 'ok' as const }
          : { label: 'Radio signal across the vacuum', value: model.quiet ? 'Now press the key' : 'Pump the air out first' },
      ];
    },
    controls() {
      const open = (valveGoal ?? valveAngle) > Math.PI / 2;
      return [
        { id: 'crank', label: 'Crank the pump', disabled: model.air <= RADIO.floor + 1e-6, run: controlCrank },
        { id: 'valve', label: open ? 'Shut the air valve' : 'Let the air back in', run: controlValve },
        { id: 'key', label: 'Press the key', run: controlKey },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [{ id: 'gauge', position: gaugeTag, text: `${model.pressure.toFixed(0)} kPa` }];
      if (model.quiet) out.push({ id: 'bell', position: bellTag, text: 'The hammer is still striking', sub: 'but the sound cannot get out' });
      if (model.keyDown) out.push({ id: 'radio', position: aerial, text: 'Radio waves', sub: 'need no medium' });
      return out;
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      tone?.stop();
      overtone?.stop();
      tone = overtone = null;
      if (rings) {
        rings.removeFromParent();
        rings.geometry.dispose();
        (rings.material as THREE.Material).dispose();
        rings.dispose();
        rings = null;
      }
      fronts.length = 0;
      rig.setHighlight(false);
      rig.setLamp(false);
      rig.setKey(0);
      rig.setHammer(0);
    },
  };
}
