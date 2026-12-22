// Filter column: the student lowers layers of gravel, coarse sand and fine sand into a clear column by their
// handles, pours a jug of muddy water in and reads the clearness meter on the filtrate; squeezes chlorine in
// with the dropper and sees the test plate clear; then pours salty water through and dips the salt probe in
// the filtrate.
// The model (mangrove-filter.model.ts) holds the layers and the figures; this file reads the hands and moves
// the layers, the jugs, the dropper, the probe and the water. Everything is handled directly, so there is no
// slider. Each hand action also has a button that does what a tap on the thing does.
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../../../core/math';
import { RIG, WATER, type FilterRig, type MeterView } from '../../../world/exhibits/mangrove/mangrove-filter';
import { fittedShot } from '../../arrows';
import { FILTER } from '../../data/mangrove/mangrove-filter';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { FilterModel, LAYERS, LAYER_NAME, WATER_NAME, clearWord, isClear, whyCloudy, whyLost, type Layer, type Water } from './mangrove-filter.model';

const Zn = new THREE.Vector3(0, 0, 1);
const MUD = new THREE.Color(0x7a5a36);
const CLEAR = new THREE.Color(0xcfe9f4);
const WATERS: Water[] = ['muddy', 'salty'];

/** something that is carried from place to place: where it is, and the hop it is on */
interface Mover {
  at: THREE.Vector3;
  from: THREE.Vector3;
  t: number;
  held: boolean;
}
const mover = (x: number, y: number, z: number): Mover => ({ at: new THREE.Vector3(x, y, z), from: new THREE.Vector3(x, y, z), t: 1, held: false });

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FilterRig;
  const model = new FilterModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.5);
  const R = RIG;
  const T = R.top;
  const C = R.column;
  let running = false;

  /* ---------- the pointer's ray in the exhibit's own space ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const plane = new THREE.Vector3(0, 0, R.carryZ);
  const onCarry = (ray: THREE.Ray): THREE.Vector3 | null => {
    rig.root.updateWorldMatrix(true, false);
    return onPlane(local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert()), plane, Zn, hit);
  };

  const layers: Record<Layer, Mover> = { gravel: mover(R.tubs.gravel, T + 0.012, R.z), coarse: mover(R.tubs.coarse, T + 0.012, R.z), fine: mover(R.tubs.fine, T + 0.012, R.z) };
  const jugs: Record<Water, Mover> = { muddy: mover(R.jugs.muddy, T, R.z), salty: mover(R.jugs.salty, T, R.z) };
  const dropper = mover(R.dropper, T + 0.1, R.z);
  const probe = mover(R.probe + 0.035, T + 0.07, R.z + 0.02);
  const send = (m: Mover) => {
    m.from.copy(m.at);
    m.t = 0;
  };
  /** seconds since the dropper was squeezed, or -1 */
  let squeezed = -1;

  /* ---------- the steps ---------- */
  const layerStep = (l: Layer): boolean => {
    const step = model.step(l);
    if (!(step === 'lower' ? model.lower(l) : step === 'lift' ? model.lift(l) : false)) return false;
    send(layers[l]);
    ctx.sound(step === 'lower' ? 'thud' : 'click');
    return true;
  };
  const pour = (w: Water): boolean => {
    if (!model.pour(w)) return false;
    send(jugs[w]);
    if (model.probed === null) send(probe);
    ctx.sound('splash');
    return true;
  };
  const chlorinate = (): boolean => {
    if (!model.chlorinate()) return false;
    send(dropper);
    squeezed = 0;
    ctx.sound('pop');
    return true;
  };
  const dip = (): boolean => {
    if (!model.probe()) return false;
    send(probe);
    ctx.sound('ping');
    return true;
  };

  /* ---------- the hands ---------- */
  const overColumn = (m: Mover): boolean => Math.abs(m.at.x - C.x) < 0.3;
  const carry = (m: Mover) => (ray: THREE.Ray) => {
    const p = onCarry(ray);
    if (!p) return;
    m.held = true;
    m.at.set(p.x, Math.max(T + 0.02, p.y), R.carryZ);
  };
  for (const l of LAYERS)
    hands.add({
      object: rig.grips.layers[l],
      hint: l === 'gravel',
      enabled: () => model.step(l) !== null,
      onDrag: carry(layers[l]),
      onRelease() {
        const m = layers[l];
        if (!m.held) return;
        m.held = false;
        // let go over the column and it goes in; let go anywhere else and it goes back to its tub
        if (overColumn(m) !== model.has(l)) layerStep(l);
        else send(m);
      },
      onTap: () => void layerStep(l),
    });
  for (const w of WATERS)
    hands.add({
      object: rig.grips.jugs[w],
      enabled: () => !model.pouring,
      onDrag: carry(jugs[w]),
      onRelease() {
        const m = jugs[w];
        if (!m.held) return;
        m.held = false;
        if (!(overColumn(m) && pour(w))) send(m);
      },
      onTap: () => void pour(w),
    });
  hands.add({
    object: rig.grips.dropper,
    enabled: () => model.canChlorinate(),
    onDrag: carry(dropper),
    onRelease() {
      if (!dropper.held) return;
      dropper.held = false;
      if (!(overColumn(dropper) && chlorinate())) send(dropper);
    },
    onTap: () => void chlorinate(),
  });
  hands.add({
    object: rig.grips.probe,
    enabled: () => model.canProbe(),
    onDrag: carry(probe),
    onRelease() {
      if (!probe.held) return;
      probe.held = false;
      if (!(overColumn(probe) && dip())) send(probe);
    },
    onTap: () => void dip(),
  });

  /* ---------- what is shown ---------- */
  const to = new THREE.Vector3();
  /** move something along its hop to `to`; returns how far along it is */
  const hop = (m: Mover, dt: number, height = 0.22): number => {
    if (m.held) return 0;
    if (m.t < 1) {
      m.t = ctx.reducedMotion ? 1 : Math.min(1, m.t + dt / 0.6);
      const e = smooth(0, 1, m.t);
      m.at.lerpVectors(m.from, to, e);
      m.at.y += Math.sin(Math.PI * e) * height;
    } else m.at.copy(to);
    return m.t;
  };
  const tint = new THREE.Color();
  const waterColour = (clearness: number): THREE.Color => tint.copy(MUD).lerp(CLEAR, clamp(clearness / 100, 0, 1) ** 1.5);
  let stamp = '';
  const meters = (): MeterView => {
    const f = model.filtrate;
    return {
      clearness: f ? f.clearness : null,
      word: f ? clearWord(f.clearness) : '',
      plate: !f || f.water !== 'muddy' ? 'none' : f.microbes ? 'present' : 'gone',
      salt: model.probed === null ? null : String(model.probed),
    };
  };
  const draw = (dt: number) => {
    const ended = model.run(dt);
    if (ended) ctx.sound(model.solved ? 'bell' : model.filtrate && isClear(model.filtrate.clearness) ? 'right' : 'tick');
    const p = model.pouring;
    // how far the layers that are washing away have gone
    const wash = p ? smooth(0.12, 0.55, p.t) : 1;

    for (const l of LAYERS) {
      const m = layers[l];
      let size = 1;
      const lostNow = p?.lost.some((x) => x.layer === l);
      if (lostNow && p) {
        // still in the column, shrinking as it washes through the gaps beneath it
        const i = p.before.indexOf(l);
        to.set(C.x, C.grid + i * C.layer * (1 - wash), C.z);
        size = 1 - wash;
        m.t = 1;
      } else if (model.has(l)) {
        const now = model.stack.indexOf(l);
        const was = p ? p.before.indexOf(l) : now;
        to.set(C.x, C.grid + lerp(was, now, wash) * C.layer, C.z);
      } else to.set(R.tubs[l], T + 0.012, R.z);
      // a layer goes in and comes out over the rim of the column
      hop(m, dt, 0.75);
      rig.setLayer(l, m.at.x, m.at.y, m.at.z, m.held ? 1 : size);
    }

    for (const w of WATERS) {
      const m = jugs[w];
      const tipping = p?.water === w && p.t < 0.34;
      if (tipping) to.set(C.x + 0.2, C.rim + 0.1, C.z);
      else to.set(R.jugs[w], T, R.z);
      if (!tipping && m.t >= 1 && m.at.distanceTo(to) > 0.01) send(m);
      const t = hop(m, dt, tipping ? 0.1 : 0.2);
      rig.setJug(w, m.at.x, m.at.y, m.at.z, tipping && !m.held ? smooth(0.5, 1, t) * 1.25 : 0);
    }

    // the dropper goes to the beaker, squeezes and comes back; the probe stays in the filtrate while its reading stands
    if (squeezed >= 0) squeezed += dt;
    const dropping = squeezed >= 0 && squeezed < 1.5;
    if (dropping) to.set(C.x + 0.1, T + R.beaker.h + 0.03, C.z + 0.1);
    else to.set(R.dropper, T + 0.1, R.z);
    if (!dropping && squeezed >= 1.5) {
      squeezed = -1;
      send(dropper);
    }
    hop(dropper, dt);
    rig.setDropper(dropper.at.x, dropper.at.y, dropper.at.z, dropping && !dropper.held ? 0.5 : 0);
    if (model.probed !== null) to.set(C.x - 0.08, T + 0.09, C.z + 0.08);
    else to.set(R.probe + 0.035, T + 0.07, R.z + 0.02);
    hop(probe, dt);
    rig.setProbe(probe.at.x, probe.at.y, probe.at.z, model.probed !== null && !probe.held ? -0.35 : 0);

    // the water
    const f = model.filtrate;
    const top = C.grid + model.stack.length * C.layer;
    if (p) {
      const inCol = waterColour(p.water === 'muddy' ? FILTER.clearness.muddy : FILTER.saltyClearness);
      const head = smooth(0, 0.3, p.t) * (1 - smooth(0.3, 0.96, p.t));
      rig.setWater(WATER.column, true, C.x, top, C.z, C.r - 0.006, head * (C.rim - top - 0.04), inCol);
      rig.setWater(WATER.pour, p.t > 0.08 && p.t < 0.34, C.x + 0.09, top, C.z, 0.012, C.rim + 0.26 - top, inCol);
      const out = waterColour(p.water === 'muddy' ? (p.kept.length ? FILTER.clearness[p.kept.includes('fine') ? 'fine' : p.kept.includes('coarse') ? 'coarse' : 'gravel'] : FILTER.clearness.muddy) : FILTER.saltyClearness);
      const through = smooth(0.2, 1, p.t);
      rig.setWater(WATER.drip, p.t > 0.2 && p.t < 0.97, C.x, T + 0.01, C.z, 0.008, C.grid - 0.13 - T, out);
      rig.setWater(WATER.filtrate, true, C.x, T + 0.006, C.z, R.beaker.r - 0.006, through * R.beaker.fill, out);
    } else {
      rig.setWater(WATER.column, false);
      rig.setWater(WATER.pour, false);
      rig.setWater(WATER.drip, false);
      if (f) rig.setWater(WATER.filtrate, true, C.x, T + 0.006, C.z, R.beaker.r - 0.006, R.beaker.fill, waterColour(f.clearness));
      else rig.setWater(WATER.filtrate, false);
    }
    // the residue: mud lying on the top layer
    rig.setWater(WATER.residue, model.residue || !!(p && p.water === 'muddy' && p.kept.length && p.t > 0.4), C.x, top, C.z, C.r - 0.014, 0.012, 0x4a3520);
    rig.setWater(WATER.drop, dropping && squeezed > 0.6 && squeezed < 1.2, C.x + 0.05, T + R.beaker.fill + (1.2 - squeezed) * 0.12, C.z + 0.05, 0.007, 0.016, 0xe8e36a);

    const now = `${f ? `${f.water}${f.clearness}${f.microbes}` : ''}|${model.probed}`;
    if (now !== stamp) {
      stamp = now;
      rig.draw(meters());
    }
  };

  const stackWords = (): string => (model.stack.length ? `${model.stack.map((l) => LAYER_NAME[l].toLowerCase()).join(', then ')} (bottom first)` : 'empty');
  const at = { column: new THREE.Vector3(), beaker: new THREE.Vector3(), residue: new THREE.Vector3() };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      draw(0);
    },
    update(dt) {
      draw(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      const f = model.filtrate;
      if (model.pouring) return model.pouring.lost.length ? whyLost(model.pouring.lost[0]) : 'The water runs down through the layers. What passes through is the filtrate.';
      if (!f) return 'Lower the layers into the column by their handles, then pour in the muddy water. Which order holds every layer in place?';
      if (f.water === 'muddy' && !isClear(f.clearness)) return `${model.lost.length ? `${whyLost(model.lost[0])} ` : ''}${whyCloudy(f.through)} Change the layers and pour again.`;
      if (f.water === 'muddy' && f.microbes) return 'The filtrate is clear, but the test plate shows microorganisms: clear water is not yet safe to drink. Add chlorine with the dropper.';
      if (!model.clearDone || !model.safeDone) return 'Pour the muddy water through all three layers, then add chlorine to the clear filtrate.';
      if (f.water !== 'salty') return 'The chlorine has killed the microorganisms. Now pour the salty water through the same filter.';
      if (model.probed === null) return 'The filtrate looks clear. Dip the salt probe in it: has the filter taken the salt out?';
      if (!model.saltDone) return 'Put all three layers in, in the order that holds them, and pour the salty water through again.';
      return `The filtrate holds ${FILTER.salt} g/dm³ of dissolved salt, the same as the jug: filtration does not remove dissolved substances.`;
    },
    readout() {
      const f = model.filtrate;
      const safe = !f || f.water !== 'muddy' ? (model.safeDone ? 'Made safe with chlorine' : 'Not tested yet') : f.microbes ? 'Microorganisms present: not safe yet' : 'Chlorine has killed the microorganisms';
      return [
        { label: 'Filter', value: stackWords(), tone: 'plain' as const },
        { label: 'Filtrate', value: model.pouring ? 'Running through…' : f ? `${WATER_NAME[f.water]}: ${f.clearness}% clearness, ${clearWord(f.clearness)}` : 'Nothing in the beaker', tone: f && isClear(f.clearness) ? ('ok' as const) : ('plain' as const) },
        { label: 'Safe to drink?', value: safe, tone: model.safeDone ? ('ok' as const) : ('plain' as const) },
        { label: 'Dissolved salt', value: model.probed === null ? 'Probe not dipped' : `${model.probed} g/dm³ in the filtrate`, tone: model.saltDone ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        ...LAYERS.map((l) => ({ id: l, label: `${model.has(l) ? 'Lift out' : 'Lower in'} the ${LAYER_NAME[l].toLowerCase()}`, disabled: model.step(l) === null, run: () => void layerStep(l) })),
        ...WATERS.map((w) => ({ id: w, label: `Pour in the ${WATER_NAME[w].toLowerCase()}`, disabled: !!model.pouring, run: () => void pour(w) })),
        { id: 'chlorine', label: 'Add chlorine with the dropper', disabled: !model.canChlorinate(), run: () => void chlorinate() },
        { id: 'probe', label: 'Dip the salt probe', disabled: !model.canProbe(), run: () => void dip() },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      rig.root.updateWorldMatrix(true, false);
      const out: SimLabel[] = [];
      const f = model.filtrate;
      if (f) out.push({ id: 'filter-filtrate', position: at.beaker.set(C.x + 0.24, T + 0.14, C.z).applyMatrix4(rig.root.matrixWorld), text: 'Filtrate', sub: `${clearWord(f.clearness)}${f.salt ? ', salty' : ''}` });
      if (model.residue) out.push({ id: 'filter-residue', position: at.residue.set(C.x + 0.26, C.grid + model.stack.length * C.layer + 0.03, C.z).applyMatrix4(rig.root.matrixWorld), text: 'Residue', sub: 'mud trapped in the filter' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      for (const l of LAYERS) rig.setLayer(l, R.tubs[l], T + 0.012, R.z);
      for (const w of WATERS) rig.setJug(w, R.jugs[w], T, R.z);
      rig.setDropper(R.dropper, T + 0.1, R.z);
      rig.setProbe(R.probe + 0.035, T + 0.07, R.z + 0.02);
      rig.draw({ clearness: null, word: '', plate: 'none', salt: null });
    },
  };
}
