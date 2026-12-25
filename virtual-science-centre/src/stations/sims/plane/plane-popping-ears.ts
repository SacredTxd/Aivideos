// Popping ears station: the student pulls the pump handle up to thin the cabin air (the plane climbs) and
// pushes it down to let the air back (the plane descends), and presses the red button to swallow. Two arrows
// show the air pushing on the two faces of the eardrum, dots show the air's particles in the ear canal, the
// middle ear and the throat, and the eardrum bulges towards the lower pressure.
// The model (plane-popping-ears.model.ts) holds the physics; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { glowTex } from '../../../core/textures';
import type { Chamber, PoppingEarsRig } from '../../../world/exhibits/plane/plane-popping-ears';
import { ARROW, ForceArrow } from '../../arrows';
import { EARS as E } from '../../data/plane/plane-popping-ears';
import { alongLine, Hands } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { EarModel, forceShown } from './plane-popping-ears.model';
import { cabinShot } from './shot';

/** particles drawn in a space at ground pressure, for each cubic metre of the model */
const DOTS = 1500;
/** dots that run along the tube while it is open */
const FLOW = 12;
/** length of an arrow for each kilopascal, in metres */
const ARROW_SCALE = 0.0036;

interface Cloud {
  box: Chamber;
  from: number;
  count: number;
  shown: number;
}

const kPa = (p: number) => `${Math.round(p)} kPa`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as PoppingEarsRig;
  const model = new EarModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = cabinShot(ctx.shot, ctx.camera, 1.95);
  const lineAt = new THREE.Vector3();
  const lineDir = new THREE.Vector3();
  let grabAt = 0;
  let climbAtGrab = 0;
  let pressed = 0;
  let running = false;
  const tagAt = { canal: new THREE.Vector3(), middle: new THREE.Vector3(), tube: new THREE.Vector3(), drum: new THREE.Vector3() };

  // everything made for the experiment lives in a stage that sits exactly where the exhibit does
  const stage = new THREE.Group();
  let fromCabin: ForceArrow | null = null;
  let fromEar: ForceArrow | null = null;
  let dots: THREE.Points | null = null;
  let dotMap: THREE.Texture | null = null;
  let velocity = new Float32Array(0);
  let flowFrom = 0;
  let flowAt = 0;
  const clouds: Record<'canal' | 'middle' | 'throat', Cloud> = {
    canal: { box: rig.chambers.canal, from: 0, count: 0, shown: 0 },
    middle: { box: rig.chambers.middle, from: 0, count: 0, shown: 0 },
    throat: { box: rig.chambers.throat, from: 0, count: 0, shown: 0 },
  };
  const NAMES = ['canal', 'middle', 'throat'] as const;
  const inwards = new THREE.Vector3(1, 0, 0); // towards the middle ear
  const outwards = new THREE.Vector3(-1, 0, 0); // towards the ear canal
  const tail = new THREE.Vector3();

  const swallow = () => {
    const d = model.swallow();
    pressed = 1;
    ctx.sound(Math.abs(d) >= 2 ? 'pop' : 'click');
  };

  hands.add({
    object: rig.plunger,
    hint: true,
    onGrab(ray) {
      rig.plungerLine(lineAt, lineDir);
      grabAt = alongLine(ray, lineAt, lineDir);
      climbAtGrab = model.climb;
    },
    onDrag(ray) {
      const want = climbAtGrab + (alongLine(ray, lineAt, lineDir) - grabAt) / rig.plungerTravel;
      model.move(want - model.climb);
    },
  });
  hands.add({
    object: rig.swallow,
    hint: true,
    onRelease: (meant) => meant && swallow(),
  });

  const makeDots = () => {
    let total = 0;
    for (const n of NAMES) {
      const b = clouds[n].box;
      clouds[n].from = total;
      clouds[n].count = Math.max(8, Math.round((b[1] - b[0]) * (b[3] - b[2]) * (b[5] - b[4]) * DOTS));
      clouds[n].shown = 0;
      total += clouds[n].count;
    }
    flowFrom = total;
    total += FLOW;
    const pos = new Float32Array(total * 3);
    const col = new Float32Array(total * 3);
    velocity = new Float32Array(total * 3);
    const c = new THREE.Color();
    for (const n of NAMES) {
      const { box: b, from, count } = clouds[n];
      // cabin air is orange and shut-in air is purple, as at the window station
      c.set(n === 'middle' ? 0x7a4fd0 : 0xd0661f);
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
    c.set(0x2f7fd0);
    for (let i = flowFrom; i < total; i++) {
      pos[i * 3 + 1] = -50;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    dotMap = glowTex(32, [
      [0, 'rgba(255,255,255,1)'],
      [0.6, 'rgba(255,255,255,1)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    dots = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.036, map: dotMap, vertexColors: true, transparent: true, alphaTest: 0.3, depthWrite: false, sizeAttenuation: true, toneMapped: false }));
    dots.frustumCulled = false;
    stage.add(dots);
  };

  /** Show as many dots in a space as its pressure asks for, and move them: gas particles in constant random motion. */
  const moveDots = (dt: number) => {
    if (!dots) return;
    const pos = dots.geometry.attributes.position as THREE.BufferAttribute;
    const p = pos.array as Float32Array;
    const want = { canal: model.cabin, middle: model.middle, throat: model.cabin };
    const speed = ctx.reducedMotion ? 0.1 : 0.45;
    for (const n of NAMES) {
      const cl = clouds[n];
      const b = cl.box;
      const show = Math.min(cl.count, Math.round((cl.count * want[n]) / E.ground));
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
    // air through the open tube: from the higher pressure to the lower
    const flow = model.flow;
    flowAt = (flowAt + dt * 1.8) % 1;
    for (let j = 0; j < FLOW; j++) {
      const i = flowFrom + j;
      if (!flow) {
        p[i * 3 + 1] = -50;
        continue;
      }
      let u = (flowAt + j / FLOW) % 1;
      if (flow < 0) u = 1 - u;
      p[i * 3] = rig.tube.ear.x + (rig.tube.throat.x - rig.tube.ear.x) * u;
      p[i * 3 + 1] = rig.tube.ear.y + (rig.tube.throat.y - rig.tube.ear.y) * u + ((j % 3) - 1) * 0.008;
      p[i * 3 + 2] = rig.tube.ear.z;
    }
    pos.needsUpdate = true;
  };

  const eardrum = (): string => {
    // worked from the two pressures as they are shown, so the three figures on screen always agree
    const shown = Math.round(model.middle) - Math.round(model.cabin);
    const whole = Math.abs(shown);
    if (whole === 0) return 'Flat: no pressure difference';
    return `Pushed ${shown > 0 ? 'outwards' : 'inwards'}: ${whole} kPa difference, ${forceShown(shown).toFixed(2)} N`;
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
      fromCabin = new ForceArrow(ARROW.pressure, 0.02);
      fromEar = new ForceArrow(ARROW.pressure, 0.02);
      stage.add(fromCabin.object, fromEar.object);
      makeDots();
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      const was = model.moving;
      model.step(dt);
      if (was && !model.moving) ctx.sound('thud');
      pressed = Math.max(0, pressed - dt * 3);
      rig.setPlunger(model.climb);
      rig.setSwallow(pressed);
      rig.setBulge(model.bulge);
      rig.setNeedle((model.cabin - 70) / 35);
      // each arrow ends on the face of the eardrum it pushes on; the longer one wins
      const face = rig.drum.x - model.bulge * rig.drumReach;
      const a = model.cabin * ARROW_SCALE;
      const b = model.middle * ARROW_SCALE;
      fromCabin?.set(tail.set(face - 0.02 - a, rig.drum.y, rig.drum.z), inwards, a);
      fromEar?.set(tail.set(face + 0.02 + b, rig.drum.y, rig.drum.z), outwards, b);
      moveDots(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Both pops found. Each time, air moved through the tube until the pressures on the two faces of the eardrum were equal.';
      if (model.tubeOpen) return 'The tube is open: air moves from the higher pressure to the lower pressure.';
      if (model.stretched) return `The eardrum is pushed ${model.difference > 0 ? 'outwards' : 'inwards'}. Press the red button to swallow and open the tube.`;
      if (!model.poppedOnClimb) return 'Drag the yellow pump handle up to climb to cruising height, and watch which way the eardrum is pushed. Then press the red button to swallow.';
      return 'Now push the yellow handle down to bring the plane in to land. Which way is the eardrum pushed this time? Swallow again.';
    },
    readout() {
      const where = model.climb <= 0 ? ' on the ground' : model.climb >= 1 ? ' at cruising height' : model.moving > 0 ? ', climbing' : model.moving < 0 ? ', descending' : '';
      return [
        { label: 'Cabin air', value: `${kPa(model.cabin)}${where}` },
        { label: 'Air in the middle ear', value: `${kPa(model.middle)}${model.tubeOpen ? ', tube open' : ', shut in'}` },
        { label: 'Eardrum', value: eardrum(), tone: model.solved ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      return [
        { id: 'climb', label: 'Climb', disabled: model.climb >= 1 || model.moving > 0, run: () => model.setAuto(1) },
        { id: 'descend', label: 'Descend', disabled: model.climb <= 0 || model.moving < 0, run: () => model.setAuto(-1) },
        { id: 'swallow', label: 'Swallow', run: swallow },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const flow = model.flow;
      const list: SimLabel[] = [
        { id: 'canal', position: rig.tags.canal.getWorldPosition(tagAt.canal), text: kPa(model.cabin), sub: 'cabin air' },
        { id: 'middle', position: rig.tags.middle.getWorldPosition(tagAt.middle), text: kPa(model.middle), sub: 'middle ear' },
        {
          id: 'tube',
          position: rig.tags.tube.getWorldPosition(tagAt.tube),
          text: model.tubeOpen ? 'Tube open' : 'Tube closed',
          sub: flow > 0 ? 'air leaves the middle ear' : flow < 0 ? 'air enters the middle ear' : model.tubeOpen ? 'pressures equal' : 'the air is shut in',
        },
      ];
      if (Math.round(Math.abs(model.difference)) > 0) list.push({ id: 'drum', position: rig.tags.drum.getWorldPosition(tagAt.drum), text: model.difference > 0 ? 'Pushed outwards' : 'Pushed inwards', sub: 'towards the lower pressure' });
      return list;
    },
    stop() {
      running = false;
      hands.dispose();
      fromCabin?.dispose();
      fromEar?.dispose();
      fromCabin = fromEar = null;
      if (dots) {
        dots.geometry.dispose();
        (dots.material as THREE.Material).dispose();
        dots = null;
      }
      dotMap?.dispose();
      dotMap = null;
      stage.removeFromParent();
      rig.setHighlight(false);
      rig.setPlunger(0);
      rig.setSwallow(0);
      rig.setBulge(0);
      rig.setNeedle((E.ground - 70) / 35);
    },
  };
}
