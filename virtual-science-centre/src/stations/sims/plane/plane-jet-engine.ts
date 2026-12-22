// Jet engine station: the student pushes the throttle lever and watches the forces on the jet. Arrows show
// the thrust (the air pushing the engine forwards), its third-law partner (the engine pushing the air
// backwards) and the drag; the wind past the model and a speed-time graph show what the speed does.
// The model (plane-jet-engine.model.ts) holds the physics; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { glowTex } from '../../../core/textures';
import type { JetEngineRig } from '../../../world/exhibits/plane/plane-jet-engine';
import { ARROW, fittedShot, ForceArrow } from '../../arrows';
import { JET as J } from '../../data/plane/plane-jet-engine';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { JetModel } from './plane-jet-engine.model';

/** length of an arrow for each kilonewton, in metres */
const ARROW_SCALE = 0.02;
/** how fast the wind's streaks cross the stand, in metres a second for each m/s of flight, and how long they are */
const WIND_SPEED = 0.011;
const WIND_LENGTH = 0.0015;
const STREAKS = 34;
const PUFFS = 44;
const TRACE = { w: 512, h: 168 };

const kN = (newtons: number, places = 0) => `${(newtons / 1000).toFixed(places)} kN`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as JetEngineRig;
  const model = new JetModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.5);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  let turner: Turner | null = null;
  /** where the hand has the lever, 0..1, while it is held */
  let grip = model.thrustKN / J.maxThrust;
  let shownLever = grip;
  let running = false;
  const tagAt = { thrust: new THREE.Vector3(), drag: new THREE.Vector3(), air: new THREE.Vector3() };
  const FORWARDS = new THREE.Vector3(1, 0, 0);
  const BACKWARDS = new THREE.Vector3(-1, 0, 0);

  const stage = new THREE.Group();
  let thrust: ForceArrow | null = null;
  let onAir: ForceArrow | null = null;
  let dragArrow: ForceArrow | null = null;
  let wind: THREE.LineSegments | null = null;
  let exhaust: THREE.Points | null = null;
  let puffMap: THREE.Texture | null = null;
  let puffAge = new Float32Array(0);
  let trace: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null;
  let pen: CanvasRenderingContext2D | null = null;
  let penAt: { x: number; y: number; lap: number } | null = null;
  let sinceSample = 0;
  let hum: { set(level: number, freq?: number): void; stop(): void } | null = null;
  const A = rig.air;

  const setThrust = (value: number) => {
    const before = model.thrustKN;
    model.setThrust(value);
    if (model.thrustKN !== before) ctx.sound('tick');
  };

  hands.add({
    object: rig.lever,
    hint: true,
    onGrab(ray) {
      rig.leverAxis(centre, axis, zero);
      turner = new Turner(centre, axis, zero);
      turner.grab(ray);
      grip = model.thrustKN / J.maxThrust;
    },
    onDrag(ray) {
      if (!turner) return;
      // forward, towards the jet's nose, is clockwise as the visitor sees it
      grip = Math.max(0, Math.min(1, grip - turner.drag(ray) / (rig.leverSwing * 2)));
      setThrust(grip * J.maxThrust);
    },
  });

  const make = () => {
    thrust = new ForceArrow(ARROW.push, 0.024);
    onAir = new ForceArrow(ARROW.plain, 0.024);
    dragArrow = new ForceArrow(ARROW.drag, 0.024);
    stage.add(thrust.object, onAir.object, dragArrow.object);

    // the wind past the model: short streaks that lengthen and quicken with the speed
    const wp = new Float32Array(STREAKS * 6);
    for (let i = 0; i < STREAKS; i++) {
      const x = A[0] + Math.random() * (A[1] - A[0]);
      const y = A[2] + Math.random() * (A[3] - A[2]);
      const z = A[4] + Math.random() * (A[5] - A[4]);
      wp.set([x, y, z, x, y, z], i * 6);
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.BufferAttribute(wp, 3));
    wind = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
    wind.frustumCulled = false;
    stage.add(wind);

    // the air the engine throws backwards
    const pp = new Float32Array(PUFFS * 3);
    puffAge = new Float32Array(PUFFS);
    for (let i = 0; i < PUFFS; i++) {
      pp[i * 3 + 1] = -50;
      puffAge[i] = Math.random();
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    puffMap = glowTex(32, [
      [0, 'rgba(255,255,255,1)'],
      [0.5, 'rgba(255,255,255,0.8)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    exhaust = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.075, map: puffMap, color: 0xffe0b0, transparent: true, opacity: 0.85, depthWrite: false, sizeAttenuation: true, toneMapped: false }));
    exhaust.frustumCulled = false;
    exhaust.renderOrder = 4;
    stage.add(exhaust);

    // the pen of the speed-time graph: a clear sheet over the printed axes
    const canvas = document.createElement('canvas');
    canvas.width = TRACE.w;
    canvas.height = TRACE.h;
    pen = canvas.getContext('2d');
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const G = rig.graph;
    trace = new THREE.Mesh(new THREE.PlaneGeometry(G.x1 - G.x0, G.y1 - G.y0), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
    trace.position.set((G.x0 + G.x1) / 2, (G.y0 + G.y1) / 2, G.z);
    trace.renderOrder = 3;
    stage.add(trace);
    penAt = null;
  };

  /** Add the latest speed to the graph. The paper holds 30 minutes of flight, then the pen starts again from the left. */
  const plot = () => {
    if (!pen || !trace) return;
    const G = rig.graph;
    const minutes = model.time / 60;
    const lap = Math.floor(minutes / G.minutes);
    const x = ((minutes % G.minutes) / G.minutes) * TRACE.w;
    const y = TRACE.h - Math.min(1, model.speed / G.top) * (TRACE.h - 4) - 2;
    if (!penAt || penAt.lap !== lap) {
      pen.clearRect(0, 0, TRACE.w, TRACE.h);
      penAt = { x, y, lap };
    }
    pen.strokeStyle = '#0b6f8c';
    pen.lineWidth = 4;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(penAt.x, penAt.y);
    pen.lineTo(x, y);
    pen.stroke();
    penAt.x = x;
    penAt.y = y;
    trace.material.map!.needsUpdate = true;
  };

  const moveAir = (dt: number) => {
    const slow = ctx.reducedMotion ? 0.3 : 1;
    const u = model.speed * WIND_SPEED * slow;
    if (wind) {
      const attr = wind.geometry.attributes.position as THREE.BufferAttribute;
      const p = attr.array as Float32Array;
      const len = model.speed * WIND_LENGTH;
      for (let i = 0; i < STREAKS; i++) {
        let x = p[i * 6] - u * dt;
        if (x + len < A[0]) {
          x = A[1];
          p[i * 6 + 1] = p[i * 6 + 4] = A[2] + Math.random() * (A[3] - A[2]);
        }
        p[i * 6] = x;
        p[i * 6 + 3] = x + len;
      }
      attr.needsUpdate = true;
    }
    if (exhaust) {
      const attr = exhaust.geometry.attributes.position as THREE.BufferAttribute;
      const p = attr.array as Float32Array;
      const share = model.thrustKN / J.maxThrust;
      const live = Math.round(PUFFS * Math.min(1, share * 1.3));
      // the engine sends the air out of the back faster than it came in at the front
      const out = u + (0.5 + share * 2.4) * slow;
      for (let i = 0; i < PUFFS; i++) {
        if (i >= live) {
          p[i * 3 + 1] = -50;
          continue;
        }
        puffAge[i] += (dt * out) / 1.5;
        if (puffAge[i] >= 1 || p[i * 3 + 1] < -10) {
          puffAge[i] = p[i * 3 + 1] < -10 ? Math.random() : 0;
          p[i * 3 + 1] = rig.nozzle.y + (Math.random() - 0.5) * 0.08;
          p[i * 3 + 2] = rig.nozzle.z + (Math.random() - 0.5) * 0.08;
        }
        p[i * 3] = rig.nozzle.x - puffAge[i] * 1.5;
      }
      attr.needsUpdate = true;
    }
  };

  const resultantText = (): string => {
    const r = model.resultant;
    if (Math.abs(r) < 50) return '0.0 kN: the forces are balanced';
    return `${kN(Math.abs(r), 1)} ${r > 0 ? 'forwards' : 'backwards'}`;
  };
  const speedText = (): string => {
    const v = `${Math.round(model.speed)} m/s`;
    const a = model.acceleration;
    if (model.steady || Math.abs(a) < 0.005) return `${v}, steady`;
    return `${v}, ${a > 0 ? 'speeding up' : 'slowing down'} by ${Math.abs(a).toFixed(2)} m/s each second`;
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
      plot();
      hum = ctx.voice('noise', 400);
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      model.step(dt);
      const share = model.thrustKN / J.maxThrust;
      // in the hand the lever follows the hand; let go, it rests on the whole kilonewton it has reached
      const want = hands.held?.object === rig.lever ? grip : share;
      shownLever += (want - shownLever) * (1 - Math.exp(-dt * 18));
      rig.setLever(shownLever);
      thrust?.set(rig.intake, FORWARDS, model.thrust * 0.001 * ARROW_SCALE);
      onAir?.set(rig.nozzle, BACKWARDS, model.onAir * 0.001 * ARROW_SCALE);
      dragArrow?.set(rig.dragFrom, BACKWARDS, model.drag * 0.001 * ARROW_SCALE);
      moveAir(dt);
      sinceSample += dt;
      if (sinceSample >= 0.2) {
        sinceSample = 0;
        plot();
      }
      hum?.set(0.03 + share * 0.14, 280 + share * 900);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'A steady cruise: thrust and drag are balanced, so the speed stays the same.';
      return 'Drag the yellow throttle lever towards the jet’s nose for more thrust, or use the buttons. Compare the thrust and drag arrows while the speed changes.';
    },
    readout() {
      return [
        { label: 'Thrust, forwards', value: kN(model.thrust) },
        { label: 'Drag, backwards', value: kN(model.drag, 1) },
        { label: 'Resultant force', value: resultantText() },
        { label: 'Speed', value: speedText(), tone: model.solved ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      return [
        { id: 'less', label: 'Less thrust', disabled: model.thrustKN <= 0, run: () => setThrust(model.thrustKN - J.step) },
        { id: 'more', label: 'More thrust', disabled: model.thrustKN >= J.maxThrust, run: () => setThrust(model.thrustKN + J.step) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      return [
        { id: 'thrust', position: rig.tags.thrust.getWorldPosition(tagAt.thrust), text: kN(model.thrust), sub: 'thrust: the air pushes the engine' },
        { id: 'air', position: rig.tags.air.getWorldPosition(tagAt.air), text: kN(model.onAir), sub: 'the engine pushes the air' },
        { id: 'drag', position: rig.tags.drag.getWorldPosition(tagAt.drag), text: kN(model.drag, 1), sub: 'drag' },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      hum?.stop();
      hum = null;
      thrust?.dispose();
      onAir?.dispose();
      dragArrow?.dispose();
      thrust = onAir = dragArrow = null;
      if (wind) {
        wind.geometry.dispose();
        (wind.material as THREE.Material).dispose();
        wind = null;
      }
      if (exhaust) {
        exhaust.geometry.dispose();
        (exhaust.material as THREE.Material).dispose();
        exhaust = null;
      }
      puffMap?.dispose();
      puffMap = null;
      if (trace) {
        trace.geometry.dispose();
        trace.material.map?.dispose();
        trace.material.dispose();
        trace = null;
      }
      pen = null;
      stage.removeFromParent();
      rig.setHighlight(false);
      rig.setLever(J.startThrust / J.maxThrust);
    },
  };
}
