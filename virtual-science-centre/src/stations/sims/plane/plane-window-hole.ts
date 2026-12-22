// Window hole station: the student turns the pump's hand wheel to take the plane up and down (the pump thins
// the outside air), and pushes a stopper into the bleed hole or pulls it out. Arrows show the resultant force
// of the air on the outer and middle panes, and dots show the air's particles in each space.
// The model (plane-window-hole.model.ts) holds the physics; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { glowTex } from '../../../core/textures';
import type { Chamber, WindowHoleRig } from '../../../world/exhibits/plane/plane-window-hole';
import { ARROW, ForceArrow } from '../../arrows';
import { WINDOW_HOLE as W } from '../../data/plane/plane-window-hole';
import { alongLine, Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { forceShown, WindowModel } from './plane-window-hole.model';
import { cabinShot } from './shot';

/** metres climbed for each radian the wheel is turned clockwise: two and a half turns from the ground to cruise */
const METRES_PER_RADIAN = W.cruise / (2.5 * Math.PI * 2);
/** particles drawn in a space at sea-level pressure, for each cubic metre of the model */
const DOTS = 420;
/** length of an arrow for each kilopascal of pressure difference, in metres */
const ARROW_SCALE = 0.0075;

interface Cloud {
  box: Chamber;
  from: number;
  count: number;
  shown: number;
}

const kPa = (p: number) => `${Math.round(p)} kPa`;
/** a whole number with thin gaps between the thousands, as the syllabus writes them: 11 000 */
const spaced = (n: number) => Math.round(n).toLocaleString('en-GB').replace(/,/g, '\u2009');

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as WindowHoleRig;
  const model = new WindowModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = cabinShot(ctx.shot, ctx.camera, 1.95);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  const lineAt = new THREE.Vector3();
  const lineDir = new THREE.Vector3();
  let turner: Turner | null = null;
  let grabAt = 0;
  let pull = 1; // where the stopper is: 0 in the hole, 1 right out. A window's hole is open, so it starts out
  let pullAtGrab = 0;
  let running = false;
  const tagAt = { outside: new THREE.Vector3(), gap: new THREE.Vector3(), cabin: new THREE.Vector3(), hole: new THREE.Vector3() };

  // everything made for the experiment lives in a stage that sits exactly where the exhibit does
  const stage = new THREE.Group();
  let outer: ForceArrow | null = null;
  let middle: ForceArrow | null = null;
  let dots: THREE.Points | null = null;
  let dotMap: THREE.Texture | null = null;
  let velocity = new Float32Array(0);
  const clouds: Record<'outside' | 'gap' | 'inner' | 'cabin', Cloud> = {
    outside: { box: rig.chambers.outside, from: 0, count: 0, shown: 0 },
    gap: { box: rig.chambers.gap, from: 0, count: 0, shown: 0 },
    inner: { box: rig.chambers.inner, from: 0, count: 0, shown: 0 },
    cabin: { box: rig.chambers.cabin, from: 0, count: 0, shown: 0 },
  };
  const dirOut = new THREE.Vector3(-1, 0, 0);
  const dirIn = new THREE.Vector3(1, 0, 0);

  const setPlugged = (on: boolean) => {
    if (on === model.plugged) return;
    const hiss = !on && Math.abs(model.middleLoad) > 2;
    model.setPlugged(on);
    ctx.sound(hiss ? 'hiss' : on ? 'thud' : 'pop');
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
      // clockwise, as the visitor sees it, pumps air out: the plane climbs
      if (turner) model.climb(-turner.drag(ray) * METRES_PER_RADIAN);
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
      // the hole is sealed only while the stopper is nearly home
      setPlugged(pull < 0.25);
    },
    onRelease() {
      setPlugged(pull < 0.5);
    },
    onTap() {
      setPlugged(!model.plugged);
    },
  });

  const makeDots = () => {
    const names = ['outside', 'gap', 'inner', 'cabin'] as const;
    let total = 0;
    for (const n of names) {
      const b = clouds[n].box;
      clouds[n].from = total;
      clouds[n].count = Math.max(6, Math.round((b[1] - b[0]) * (b[3] - b[2]) * (b[5] - b[4]) * DOTS));
      clouds[n].shown = 0;
      total += clouds[n].count;
    }
    const pos = new Float32Array(total * 3);
    const col = new Float32Array(total * 3);
    velocity = new Float32Array(total * 3);
    const c = new THREE.Color();
    for (const n of names) {
      const { box: b, from, count } = clouds[n];
      c.set(n === 'outside' ? 0xffffff : n === 'gap' ? 0x7a4fd0 : 0xd0661f);
      for (let i = from; i < from + count; i++) {
        pos[i * 3] = b[0] + Math.random() * (b[1] - b[0]);
        pos[i * 3 + 1] = -50;
        pos[i * 3 + 2] = b[4] + Math.random() * (b[5] - b[4]);
        const a = Math.random() * Math.PI * 2;
        const s = 0.5 + Math.random() * 0.5;
        velocity[i * 3] = Math.cos(a) * s;
        velocity[i * 3 + 1] = Math.sin(a) * s;
        velocity[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    dotMap = glowTex(32, [
      [0, 'rgba(255,255,255,1)'],
      [0.6, 'rgba(255,255,255,1)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    dots = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.04, map: dotMap, vertexColors: true, transparent: true, alphaTest: 0.3, depthWrite: false, sizeAttenuation: true, toneMapped: false }));
    dots.frustumCulled = false;
    stage.add(dots);
  };

  /** Show as many dots in a space as its pressure asks for, and move them: gas particles in constant random motion. */
  const moveDots = (dt: number) => {
    if (!dots) return;
    const pos = dots.geometry.attributes.position as THREE.BufferAttribute;
    const p = pos.array as Float32Array;
    const want = { outside: model.outside, gap: model.gap, inner: model.cabin, cabin: model.cabin };
    const speed = ctx.reducedMotion ? 0.12 : 0.55;
    for (const n of ['outside', 'gap', 'inner', 'cabin'] as const) {
      const cl = clouds[n];
      const b = cl.box;
      const show = Math.min(cl.count, Math.round((cl.count * want[n]) / W.seaLevel));
      for (let i = cl.from + Math.min(show, cl.shown); i < cl.from + Math.max(show, cl.shown); i++) p[i * 3 + 1] = i < cl.from + show ? b[2] + Math.random() * (b[3] - b[2]) : -50;
      cl.shown = show;
      for (let i = cl.from; i < cl.from + show; i++) {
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
    }
    pos.needsUpdate = true;
  };

  /** A pane's tile: the working, the force and the way it pushes. The dock keeps a tile's label, so all of it is in the value. */
  const paneForce = (load: number, inwards: string): string => {
    const whole = Math.round(Math.abs(load));
    if (whole === 0) return 'No resultant force';
    return `${whole} kPa × ${W.paneArea.toFixed(2)} m² = ${spaced(forceShown(Math.abs(load)))} N ${load > 0 ? 'outwards' : inwards}`;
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
      outer = new ForceArrow(ARROW.pressure, 0.022);
      middle = new ForceArrow(ARROW.pressure, 0.022);
      stage.add(outer.object, middle.object);
      makeDots();
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      model.step(dt);
      rig.setWheel(-model.altitude / METRES_PER_RADIAN);
      rig.setNeedle(model.altitude / W.cruise);
      // the stopper follows the hand; let go, it slides home or right out
      if (hands.held?.object !== rig.stopper) pull += ((model.plugged ? 0 : 1) - pull) * (1 - Math.exp(-dt * 14));
      rig.setStopper(pull);
      outer?.set(rig.panes.outer, model.outerLoad >= 0 ? dirOut : dirIn, Math.min(0.72, Math.abs(model.outerLoad) * ARROW_SCALE));
      middle?.set(rig.panes.middle, model.middleLoad >= 0 ? dirOut : dirIn, Math.min(0.72, Math.abs(model.middleLoad) * ARROW_SCALE));
      moveDots(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'You have found what the hole does. Pull the stopper out to see the gap match the cabin again.';
      if (model.seenCruise) return model.plugged ? 'The stopper is in. Now change the height and watch the middle pane.' : 'Now push the red stopper into the hole, then change the height. Watch the middle pane.';
      return 'Drag the yellow wheel round clockwise to climb to 11 000 m and see which pane the air pushes on. Then push the red stopper into the hole and change the height again.';
    },
    readout() {
      return [
        { label: 'Height', value: `${spaced(Math.round(model.altitude / 100) * 100)} m` },
        { label: 'Force on the outer pane', value: paneForce(model.outerLoad, 'inwards') },
        { label: 'Force on the middle pane', value: paneForce(model.middleLoad, 'towards the cabin'), tone: model.solved ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      return [
        { id: 'climb', label: 'Climb', disabled: model.altitude >= W.cruise || model.climbing > 0, run: () => model.setAuto(1) },
        { id: 'descend', label: 'Descend', disabled: model.altitude <= 0 || model.climbing < 0, run: () => model.setAuto(-1) },
        { id: 'hold', label: 'Hold this height', disabled: model.climbing === 0, run: () => model.setAuto(0) },
        // the dock keeps a button's wording, so one button that names both moves
        { id: 'stopper', label: 'Stopper in or out', run: () => setPlugged(!model.plugged) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      return [
        { id: 'outside', position: rig.tags.outside.getWorldPosition(tagAt.outside), text: kPa(model.outside), sub: 'outside air' },
        { id: 'gap', position: rig.tags.gap.getWorldPosition(tagAt.gap), text: kPa(model.gap), sub: 'air gap' },
        { id: 'cabin', position: rig.tags.cabin.getWorldPosition(tagAt.cabin), text: kPa(model.cabin), sub: 'cabin' },
        { id: 'hole', position: rig.tags.hole.getWorldPosition(tagAt.hole), text: model.plugged ? 'Hole plugged' : 'Hole open', sub: model.plugged ? 'the gap is sealed' : 'the gap joins the cabin' },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      outer?.dispose();
      middle?.dispose();
      outer = middle = null;
      if (dots) {
        dots.geometry.dispose();
        (dots.material as THREE.Material).dispose();
        dots = null;
      }
      dotMap?.dispose();
      dotMap = null;
      stage.removeFromParent();
      rig.setHighlight(false);
      rig.setStopper(1);
      rig.setWheel(0);
      rig.setNeedle(0);
    },
  };
}
