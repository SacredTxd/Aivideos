// Oxygen masks station: the student pushes the blue lever up to take the rig to cruising height, pulls the
// red handle to let the cabin air out, and pulls a dropped mask down onto the passenger's face. A jar shows
// the particles in one breath, with the oxygen molecules in red, and two gauges show the cabin pressure and
// the oxygen in the passenger's blood.
// The model (plane-oxygen-masks.model.ts) holds the numbers; this file reads the hand and moves the exhibit.
// Time on this rig: the climb is speeded up (3 s); the fall of the blood oxygen runs in real time.
import * as THREE from 'three';
import { glowTex } from '../../../core/textures';
import type { OxygenMasksRig } from '../../../world/exhibits/plane/plane-oxygen-masks';
import { MASKS as M } from '../../data/plane/plane-oxygen-masks';
import { alongLine, Hands } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { dotsIn, isOxygen, MaskModel, oxygenDots } from './plane-oxygen-masks.model';
import { cabinShot } from './shot';

const OXYGEN = new THREE.Color(0xe0463c);
const OTHER = new THREE.Color(0x7f9fc4);
const kPa = (p: number) => `${Math.round(p)} kPa`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as OxygenMasksRig;
  const model = new MaskModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = cabinShot(ctx.shot, ctx.camera, 1.95);
  const lineAt = new THREE.Vector3();
  const lineDir = new THREE.Vector3();
  let grabAt = 0;
  let running = false;
  // where the lever, the handle and the mask are drawn: they follow the hand, then settle where the model says
  let leverShown = 0;
  let leverAtGrab = 0;
  let handleShown = 0;
  let fitShown = 0;
  const tagAt = { jar: new THREE.Vector3(), cabin: new THREE.Vector3(), blood: new THREE.Vector3(), mask: new THREE.Vector3(), passenger: new THREE.Vector3() };

  // the dots of the breath live in a stage that sits exactly where the exhibit does
  const stage = new THREE.Group();
  const most = dotsIn(M.ground);
  let dots: THREE.Points | null = null;
  let dotMap: THREE.Texture | null = null;
  let velocity = new Float32Array(0);
  let shown = 0;
  let share = -1;

  const setFlying = (on: boolean) => {
    if (on === model.flying) return;
    model.setFlying(on);
    ctx.sound(on ? 'whoosh' : 'click');
  };
  const pull = () => {
    if (model.pullHandle()) ctx.sound('hiss');
  };
  const fit = () => {
    if (model.fitMask()) ctx.sound('click');
  };

  hands.add({
    object: rig.lever,
    hint: true,
    onGrab(ray) {
      rig.leverLine(lineAt, lineDir);
      grabAt = alongLine(ray, lineAt, lineDir);
      leverAtGrab = leverShown;
    },
    onDrag(ray) {
      leverShown = Math.max(0, Math.min(1, leverAtGrab + (alongLine(ray, lineAt, lineDir) - grabAt) / rig.leverTravel));
      if (leverShown > 0.7) setFlying(true);
      else if (leverShown < 0.3) setFlying(false);
    },
    onTap() {
      setFlying(!model.flying);
    },
  });
  hands.add({
    object: rig.handle,
    hint: true,
    enabled: () => model.flying && model.settled && !model.leaking,
    onGrab(ray) {
      rig.handleLine(lineAt, lineDir);
      grabAt = alongLine(ray, lineAt, lineDir);
    },
    onDrag(ray) {
      handleShown = Math.max(0, Math.min(1, (alongLine(ray, lineAt, lineDir) - grabAt) / rig.handleTravel));
      if (handleShown > 0.7) pull();
    },
    onTap: pull,
  });
  hands.add({
    object: rig.mask,
    hint: true,
    enabled: () => model.maskReady && !model.maskOn && !model.out,
    onGrab(ray) {
      rig.maskLine(lineAt, lineDir);
      grabAt = alongLine(ray, lineAt, lineDir);
    },
    onDrag(ray) {
      fitShown = Math.max(0, Math.min(1, (alongLine(ray, lineAt, lineDir) - grabAt) / rig.maskTravel));
      if (fitShown > 0.75) fit();
    },
    onTap: fit,
  });

  const makeDots = () => {
    const b = rig.jar;
    const pos = new Float32Array(most * 3);
    const col = new Float32Array(most * 3);
    velocity = new Float32Array(most * 3);
    for (let i = 0; i < most; i++) {
      pos[i * 3] = b[0] + Math.random() * (b[1] - b[0]);
      pos[i * 3 + 1] = -50;
      pos[i * 3 + 2] = b[4] + Math.random() * (b[5] - b[4]);
      const a = Math.random() * Math.PI * 2;
      const s = 0.5 + Math.random() * 0.5;
      velocity[i * 3] = Math.cos(a) * s;
      velocity[i * 3 + 1] = Math.sin(a) * s;
      velocity[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    dotMap = glowTex(32, [
      [0, 'rgba(255,255,255,1)'],
      [0.6, 'rgba(255,255,255,1)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    dots = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.075, map: dotMap, vertexColors: true, transparent: true, alphaTest: 0.3, depthWrite: false, sizeAttenuation: true, toneMapped: false }));
    dots.frustumCulled = false;
    stage.add(dots);
    shown = 0;
    share = -1;
  };

  /** Show one dot for each kilopascal, colour the oxygen's share of them red, and keep them all moving. */
  const moveDots = (dt: number) => {
    if (!dots) return;
    const pos = dots.geometry.attributes.position as THREE.BufferAttribute;
    const p = pos.array as Float32Array;
    const b = rig.jar;
    const want = Math.min(most, model.dots);
    for (let i = Math.min(want, shown); i < Math.max(want, shown); i++) p[i * 3 + 1] = i < want ? b[2] + Math.random() * (b[3] - b[2]) : -50;
    shown = want;
    if (share !== model.oxygenShare) {
      share = model.oxygenShare;
      const col = dots.geometry.attributes.color as THREE.BufferAttribute;
      for (let i = 0; i < most; i++) {
        const c = isOxygen(i, share) ? OXYGEN : OTHER;
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    }
    const speed = ctx.reducedMotion ? 0.06 : 0.3;
    for (let i = 0; i < want; i++) {
      for (let k = 0; k < 3; k++) {
        const lo = b[k * 2];
        const hi = b[k * 2 + 1];
        let v = p[i * 3 + k] + velocity[i * 3 + k] * speed * dt;
        if (v < lo) {
          v = lo + (lo - v);
          velocity[i * 3 + k] *= -1;
        } else if (v > hi) {
          v = hi - (v - hi);
          velocity[i * 3 + k] *= -1;
        }
        p[i * 3 + k] = Math.min(hi, Math.max(lo, v));
      }
    }
    pos.needsUpdate = true;
  };

  const ease = (from: number, to: number, dt: number, rate: number) => from + (to - from) * (1 - Math.exp(-dt * rate));
  const where = (): string => {
    if (!model.flying) return model.settled ? ' on the ground' : ', air let back in';
    if (!model.leaking) return model.settled ? ' at cruising height' : ', climbing';
    return model.settled ? ', as outside' : ', air rushing out';
  };
  const blood = (): string => {
    const pct = `${Math.round(model.blood)}%`;
    if (model.out) return `${pct}: passed out`;
    if (model.maskOn) return model.saved ? `${pct}: safe, mask on` : `${pct}, rising`;
    if (model.leaking) return `${pct}, falling for ${Math.floor(model.sinceLeak)} s`;
    return pct;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      stage.matrix.copy(rig.root.matrixWorld);
      stage.matrix.decompose(stage.position, stage.quaternion, stage.scale);
      ctx.world.dynamic.add(stage);
      makeDots();
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      const wasDown = model.masksDown;
      const wasOut = model.out;
      const wasSaved = model.saved;
      model.step(dt);
      if (!wasDown && model.masksDown) ctx.sound('open');
      if (!wasOut && model.out) ctx.sound('wrong');
      if (!wasSaved && model.saved) ctx.sound('ping');

      // the lever and the handle follow the hand while held, then settle where the model has them
      if (hands.held?.object !== rig.lever) leverShown = ease(leverShown, model.flying ? 1 : 0, dt, 12);
      if (model.leaking) handleShown = ease(handleShown, 1, dt, 14);
      else if (hands.held?.object !== rig.handle) handleShown = ease(handleShown, 0, dt, 10);
      if (model.maskOn) fitShown = ease(fitShown, 1, dt, 10);
      else if (hands.held?.object !== rig.mask) fitShown = ease(fitShown, 0, dt, 8);
      rig.setLever(leverShown);
      rig.setHandle(handleShown);
      const t = model.sinceDrop;
      const swing = ctx.reducedMotion || !model.masksDown ? 0 : 0.2 * Math.exp(-t) * Math.sin(t * 4.5);
      rig.setMask(model.masksDown ? Math.min(1, t / M.dropTime) : 0, fitShown, swing);
      rig.setCabinNeedle(model.cabin / 110);
      rig.setBloodNeedle(model.blood / 100);
      moveDots(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.out) return 'The needle reached the red band: the passenger passed out. Pull the blue lever down to Ground and try again.';
      if (model.solved && model.maskOn) return `In time. The cabin air is still 21% oxygen, but a breath of it holds ${oxygenDots(model.cabin, M.oxygenInAir)} oxygen dots, not ${oxygenDots(M.ground, M.oxygenInAir)}. The mask gives ${model.oxygen}.`;
      if (model.maskOn) return `Through the mask, ${model.oxygen} of the ${model.dots} dots are oxygen. Watch the blood oxygen climb back.`;
      if (model.leaking && model.maskReady) return `Only ${model.oxygen} oxygen dots in a breath now. Pull the yellow mask down onto the passenger before the needle reaches the red band.`;
      if (model.leaking) return 'The cabin air rushes out. Watch the jar and the two gauges.';
      if (model.flying && model.settled) return `Cruising: ${model.oxygen} oxygen dots in ${model.dots}, and the needle stays in the green band. Now pull the red handle.`;
      if (model.flying) return 'Climbing: the cabin pressure falls to 75 kPa.';
      if (model.solved) return 'Mask fitted in time. Push the blue lever up to run the rig again.';
      return `On the ground: ${model.oxygen} oxygen dots in ${model.dots}. Push the blue lever up to cruising height and count again.`;
    },
    readout() {
      return [
        { label: 'Cabin air', value: `${kPa(model.cabin)}${where()}` },
        { label: model.maskOn ? 'One breath through the mask' : 'One breath of cabin air', value: `${model.oxygen} oxygen dots in ${model.dots} (about ${Math.round(model.oxygenShare * 100)}% oxygen)` },
        { label: 'Blood oxygen', value: blood(), tone: model.saved && model.maskOn ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      return [
        { id: 'lever', label: model.flying ? 'Land' : 'Climb', run: () => setFlying(!model.flying) },
        { id: 'handle', label: 'Pull handle', disabled: !(model.flying && model.settled && !model.leaking), run: pull },
        { id: 'mask', label: 'Fit mask', disabled: !(model.maskReady && !model.maskOn && !model.out), run: fit },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const list: SimLabel[] = [
        { id: 'jar', position: rig.tags.jar.getWorldPosition(tagAt.jar), text: `${model.oxygen} oxygen`, sub: `in ${model.dots} dots` },
        { id: 'cabin', position: rig.tags.cabin.getWorldPosition(tagAt.cabin), text: kPa(model.cabin) },
        { id: 'blood', position: rig.tags.blood.getWorldPosition(tagAt.blood), text: `${Math.round(model.blood)}%` },
      ];
      if (model.out) list.push({ id: 'passenger', position: rig.tags.passenger.getWorldPosition(tagAt.passenger), text: 'Passed out', sub: 'too little oxygen in the blood' });
      else if (model.maskOn) list.push({ id: 'passenger', position: rig.tags.passenger.getWorldPosition(tagAt.passenger), text: 'Mask on', sub: 'extra oxygen in each breath' });
      else if (model.maskReady) list.push({ id: 'mask', position: rig.tags.mask.getWorldPosition(tagAt.mask), text: 'Pull a mask down', sub: 'onto the passenger' });
      return list;
    },
    stop() {
      running = false;
      hands.dispose();
      if (dots) {
        dots.geometry.dispose();
        (dots.material as THREE.Material).dispose();
        dots = null;
      }
      dotMap?.dispose();
      dotMap = null;
      stage.removeFromParent();
      rig.setHighlight(false);
      rig.setLever(0);
      rig.setHandle(0);
      rig.setMask(0, 0, 0);
      rig.setCabinNeedle(M.ground / 110);
      rig.setBloodNeedle(0.975);
    },
  };
}
