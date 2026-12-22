// Foggy windows station: the student turns the chiller's valve wheel to cool the outer pane, watches mist form
// from the moist air trapped in the gap, and pulls the stopper out of the bleed hole to clear it. Dots show the
// water particles: moving freely as vapour, or stuck to the cold pane as droplets.
// The model (plane-foggy-windows.model.ts) holds the physics; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { canvasTex, glowTex } from '../../../core/textures';
import type { FoggyRig } from '../../../world/exhibits/plane/plane-foggy-windows';
import { FOGGY as F } from '../../data/plane/plane-foggy-windows';
import { alongLine, Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { FogModel } from './plane-foggy-windows.model';
import { cabinShot } from './shot';

/** degrees the pane cools for each radian the valve is opened (anticlockwise): two turns from the cabin's 22 °C to -50 °C */
const DEGREES_PER_RADIAN = (F.cabin - F.coldest) / (2 * Math.PI * 2);
/** how many water particles are drawn */
const DOTS = 150;

const celsius = (t: number) => `${t < -0.5 ? '−' : ''}${Math.abs(Math.round(t))} °C`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FoggyRig;
  const model = new FogModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = cabinShot(ctx.shot, ctx.camera, 1.95);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  const lineAt = new THREE.Vector3();
  const lineDir = new THREE.Vector3();
  let turner: Turner | null = null;
  let grabAt = 0;
  let pull = 0;
  let pullAtGrab = 0;
  let running = false;
  const tagAt = { thermometer: new THREE.Vector3(), hole: new THREE.Vector3(), pane: new THREE.Vector3() };

  const stage = new THREE.Group();
  let mist: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null;
  let dots: THREE.Points | null = null;
  let dotMap: THREE.Texture | null = null;
  let velocity = new Float32Array(0);
  let stuck = 0;
  let alive = 0;
  const P = rig.pane;
  const box = { x0: P.x - P.width / 2 + 0.08, x1: P.x + P.width / 2 - 0.08, y0: P.y - P.height / 2 + 0.08, y1: P.y + P.height / 2 - 0.08, z0: P.outer + 0.02, z1: P.middle - 0.02 };

  const setPlugged = (on: boolean) => {
    if (on === model.plugged) return;
    model.setPlugged(on);
    ctx.sound(on ? 'thud' : model.mist > 0.05 ? 'hiss' : 'pop');
  };

  hands.add({
    object: rig.wheel,
    hint: true,
    onGrab(ray) {
      rig.wheelAxis(centre, axis, zero);
      turner = new Turner(centre, axis, zero);
      turner.grab(ray);
    },
    onDrag(ray) {
      // anticlockwise opens the valve: more cold air, a colder pane
      if (turner) model.chill(-turner.drag(ray) * DEGREES_PER_RADIAN);
    },
  });
  hands.add({
    object: rig.stopper,
    hint: true,
    onGrab(ray) {
      rig.stopperLine(lineAt, lineDir);
      grabAt = alongLine(ray, lineAt, lineDir);
      pullAtGrab = pull;
    },
    onDrag(ray) {
      pull = Math.max(0, Math.min(1, pullAtGrab + (alongLine(ray, lineAt, lineDir) - grabAt) / rig.stopperTravel));
      setPlugged(pull < 0.25);
    },
    onRelease() {
      setPlugged(pull < 0.5);
    },
    onTap() {
      setPlugged(!model.plugged);
    },
  });

  const make = () => {
    // the mist: a film of fine droplets on the cabin side of the outer pane
    const map = canvasTex(256, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = 'rgba(236,244,248,0.5)';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) {
        const r = 0.8 + Math.random() * 2.4;
        c.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.5})`;
        c.beginPath();
        c.arc(Math.random() * w, Math.random() * h, r, 0, Math.PI * 2);
        c.fill();
      }
    });
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 2);
    mist = new THREE.Mesh(new THREE.PlaneGeometry(P.width, P.height), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    mist.position.set(P.x, P.y, P.outer + 0.006);
    mist.renderOrder = 3;
    stage.add(mist);

    const pos = new Float32Array(DOTS * 3);
    velocity = new Float32Array(DOTS * 3);
    for (let i = 0; i < DOTS; i++) {
      pos[i * 3] = box.x0 + Math.random() * (box.x1 - box.x0);
      pos[i * 3 + 1] = box.y0 + Math.random() * (box.y1 - box.y0);
      pos[i * 3 + 2] = box.z0 + Math.random() * (box.z1 - box.z0);
      const a = Math.random() * Math.PI * 2;
      const s = 0.5 + Math.random() * 0.5;
      velocity[i * 3] = Math.cos(a) * s;
      velocity[i * 3 + 1] = Math.sin(a) * s;
      velocity[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dotMap = glowTex(32, [
      [0, 'rgba(255,255,255,1)'],
      [0.55, 'rgba(255,255,255,1)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    dots = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.045, map: dotMap, color: 0x1f6fd0, transparent: true, alphaTest: 0.3, depthWrite: false, sizeAttenuation: true, toneMapped: false }));
    dots.frustumCulled = false;
    dots.renderOrder = 4;
    stage.add(dots);
    stuck = 0;
    alive = DOTS;
  };

  /**
   * The water particles. The first `stuck` of them sit still on the cold pane (droplets), the rest of those
   * alive move freely in the gap (vapour). With the hole open the vapour drifts down to it and leaves.
   */
  const moveDots = (dt: number) => {
    if (!dots) return;
    const attr = dots.geometry.attributes.position as THREE.BufferAttribute;
    const p = attr.array as Float32Array;
    const wantStuck = Math.round(DOTS * model.mist);
    const wantAlive = Math.max(wantStuck, Math.round(DOTS * model.moisture));
    // particles that have left through the hole, or come back with fresh moist air
    for (let i = Math.min(alive, wantAlive); i < Math.max(alive, wantAlive); i++) {
      if (i < wantAlive) {
        p[i * 3] = box.x0 + Math.random() * (box.x1 - box.x0);
        p[i * 3 + 1] = box.y0 + Math.random() * (box.y1 - box.y0);
        p[i * 3 + 2] = box.z0 + Math.random() * (box.z1 - box.z0);
      } else p[i * 3 + 1] = -50;
    }
    alive = wantAlive;
    // particles that have just condensed go to the pane; ones that have just evaporated come off it
    for (let i = Math.min(stuck, wantStuck); i < Math.max(stuck, wantStuck) && i < alive; i++) p[i * 3 + 2] = i < wantStuck ? P.outer + 0.012 : box.z0 + Math.random() * (box.z1 - box.z0);
    stuck = Math.min(wantStuck, alive);
    const speed = ctx.reducedMotion ? 0.1 : 0.42;
    const lo = [box.x0, box.y0, box.z0];
    const hi = [box.x1, box.y1, box.z1];
    for (let i = stuck; i < alive; i++) {
      for (let k = 0; k < 3; k++) {
        let v = p[i * 3 + k] + velocity[i * 3 + k] * speed * dt;
        if (v < lo[k]) {
          v = lo[k] + (lo[k] - v);
          velocity[i * 3 + k] *= -1;
        } else if (v > hi[k]) {
          v = hi[k] - (v - hi[k]);
          velocity[i * 3 + k] *= -1;
        }
        p[i * 3 + k] = Math.min(hi[k], Math.max(lo[k], v));
      }
      if (!model.plugged && !ctx.reducedMotion) {
        // a gentle pull towards the open hole
        p[i * 3] += (rig.hole.x - p[i * 3]) * dt * 0.5;
        p[i * 3 + 1] += (rig.hole.y - p[i * 3 + 1]) * dt * 0.5;
      }
    }
    attr.needsUpdate = true;
  };

  const windowText = (): string => {
    const began = model.onset === null ? '' : `; mist began at ${celsius(model.onset)}`;
    switch (model.weather) {
      case 'clear':
        return model.solved ? 'Clear, with the pane still cold' : `Clear${began}`;
      case 'misting':
        return `Mist is forming${began}`;
      case 'misted':
        return `Misted up${began}`;
      default:
        return 'Clearing: the water is leaving through the hole';
    }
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
      make();
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      model.step(dt);
      rig.setWheel((F.cabin - model.pane) / DEGREES_PER_RADIAN);
      rig.setColumn(model.pane);
      if (hands.held?.object !== rig.stopper) pull += ((model.plugged ? 0 : 1) - pull) * (1 - Math.exp(-dt * 14));
      rig.setStopper(pull);
      if (mist) mist.material.opacity = Math.min(0.92, model.mist * 0.95);
      moveDots(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'The hole cleared the window without warming the pane. Trap moist air again to try once more.';
      if (model.seenMist) return model.plugged ? 'The window has misted up. Now clear it without warming the pane: try the red stopper.' : 'Watch the water particles leave through the hole.';
      if (!model.plugged || model.moisture < 0.5) return 'The gap is dry. Use "Trap moist air again", then chill the pane.';
      return 'Drag the blue wheel round anticlockwise to send cold air over the outer pane, and watch the thermometer. When the window has misted up, try the red stopper.';
    },
    readout() {
      return [
        { label: 'Outer pane', value: celsius(model.pane) },
        { label: 'Window', value: windowText(), tone: model.solved ? ('ok' as const) : undefined },
        { label: 'Bleed hole', value: model.plugged ? (model.moisture > 0.5 ? 'Plugged: moist air is trapped in the gap' : 'Plugged: the air in the gap is dry') : 'Open: the gap exchanges air with the cabin' },
      ];
    },
    controls() {
      return [
        { id: 'colder', label: 'Colder', disabled: model.pane <= F.coldest || model.changing < 0, run: () => model.setAuto(-1) },
        { id: 'warmer', label: 'Warmer', disabled: model.pane >= F.cabin || model.changing > 0, run: () => model.setAuto(1) },
        { id: 'hold', label: 'Hold', disabled: model.changing === 0, run: () => model.setAuto(0) },
        // the dock keeps a button's wording, so one button that names both moves
        { id: 'stopper', label: 'Stopper in or out', run: () => setPlugged(!model.plugged) },
        { id: 'again', label: 'Trap moist air again', disabled: model.moisture > 0.9, run: () => model.trapMoistAir() },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      return [
        { id: 'thermometer', position: rig.tags.thermometer.getWorldPosition(tagAt.thermometer), text: celsius(model.pane), sub: 'outer pane' },
        { id: 'hole', position: rig.tags.hole.getWorldPosition(tagAt.hole), text: model.plugged ? 'Hole plugged' : 'Hole open' },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      if (mist) {
        mist.geometry.dispose();
        mist.material.map?.dispose();
        mist.material.dispose();
        mist = null;
      }
      if (dots) {
        dots.geometry.dispose();
        (dots.material as THREE.Material).dispose();
        dots = null;
      }
      dotMap?.dispose();
      dotMap = null;
      stage.removeFromParent();
      rig.setHighlight(false);
      rig.setStopper(0);
      rig.setWheel(0);
      rig.setColumn(F.cabin);
    },
  };
}
