// Hydrothermal vent station: the student carries a dye crystal from the dish and lets go of it over the tank
// (drag it with the mouse or a finger), turns the heater dial by dragging it round, and watches the dye trace
// the convection current. An arrow appears on each side of the loop once the dye has shown the water moving
// there. The brief names a heat slider; the dial on the heater does that job, by hand. The model
// (ocean-vent.model.ts) holds the numbers; this file reads the hand, draws the dye and reports the figures.
import * as THREE from 'three';
import { glowTex } from '../../../core/textures';
import type { VentRig } from '../../../world/exhibits/ocean/ocean-vent';
import type { OceanCabinRig } from '../../../world/ocean/dive';
import { ARROW, ForceArrow, fittedShot } from '../../arrows';
import { VENT } from '../../data/ocean/ocean-vent';
import { Hands, Turner, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { VentModel, densityAt, strengthAt } from './ocean-vent.model';

const W = VENT.width;
const H = VENT.height;
const SETTINGS = (VENT.hottest - VENT.cold) / VENT.step;
/** the vent field's depth, in metres */
const FIELD = 2000;
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const BACK = new THREE.Vector3(-1, 0, 0);
const DOWN = new THREE.Vector3(0, -1, 0);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as VentRig & OceanCabinRig;
  const dive = rig.dive;
  const model = new VentModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.75);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.knobAxis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  const planeAt = new THREE.Vector3();
  const planeNormal = new THREE.Vector3();
  rig.carryPlane(planeAt, planeNormal);
  const held = new THREE.Vector3();
  const tagAt = { hot: new THREE.Vector3(), cold: new THREE.Vector3(), real: new THREE.Vector3() };
  const front = rig.tankDepth / 2 + 0.012;
  // where each arrow of the loop starts, which way it points and how long it is at full strength
  const LEGS: { from: THREE.Vector3; dir: THREE.Vector3; length: number; colour: number }[] = [
    { from: new THREE.Vector3(0.1, 0.13, front), dir: Y, length: 0.36, colour: ARROW.drag },
    { from: new THREE.Vector3(0.3, H - 0.07, front), dir: X, length: 0.6, colour: ARROW.drag },
    { from: new THREE.Vector3(W - 0.12, H - 0.13, front), dir: DOWN, length: 0.34, colour: ARROW.push },
    { from: new THREE.Vector3(W - 0.3, 0.07, front), dir: BACK, length: 0.6, colour: ARROW.push },
  ];
  let arrows: ForceArrow[] = [];
  let dye: THREE.Points | null = null;
  let dyeMap: THREE.Texture | null = null;
  let positions: THREE.BufferAttribute | null = null;
  // each speck keeps its own place across the tank, from back to front
  const across = new Float32Array(VENT.specks);
  for (let i = 0; i < across.length; i++) across[i] = (((i * 0.61803398875) % 1) - 0.5) * (rig.tankDepth - 0.05);
  let running = false;
  let carrying = false;
  let moved = false;
  let knobTurn = 0;
  let knobShown = 0;
  let glow = 0;
  let lastLegs = 0;
  let wasSolved = false;
  let clock = 0;
  let drawClock = 0;
  let droppedAt = -1;

  const settingIndex = () => (model.setting - VENT.cold) / VENT.step;
  const setHeat = (index: number) => {
    const before = model.setting;
    model.setHeat(VENT.cold + THREE.MathUtils.clamp(Math.round(index), 0, SETTINGS) * VENT.step);
    if (model.setting !== before) ctx.sound('tick');
  };
  const drop = (x: number) => {
    // a button that is held down repeats: one crystal at a time
    if (clock - droppedAt < 0.4) return;
    droppedAt = clock;
    model.drop(x);
    ctx.sound('splash');
  };

  hands.add({
    object: rig.knob,
    hint: true,
    onGrab(ray) {
      turner.grab(ray);
      knobTurn = settingIndex() * rig.knobStep;
    },
    onDrag(ray) {
      // clockwise, seen from the front, is hotter
      knobTurn = THREE.MathUtils.clamp(knobTurn - turner.drag(ray), 0, SETTINGS * rig.knobStep);
      setHeat(knobTurn / rig.knobStep);
    },
  });
  hands.add({
    object: rig.crystal,
    hint: true,
    onGrab() {
      carrying = true;
      moved = false;
    },
    onDrag(ray) {
      if (!onPlane(ray, planeAt, planeNormal, held)) return;
      moved = true;
      rig.carry(held);
    },
    onRelease() {
      const x = carrying && moved ? rig.overTank(held) : null;
      carrying = false;
      rig.carry(null);
      if (x !== null) drop(x);
    },
    // a tap alone drops one into the middle of the tank
    onTap() {
      drop(W / 2);
    },
  });

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      dyeMap = glowTex(64, [[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,0.75)'], [1, 'rgba(255,255,255,0)']]);
      const geometry = new THREE.BufferGeometry();
      positions = new THREE.BufferAttribute(new Float32Array(VENT.specks * 3), 3);
      positions.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('position', positions);
      geometry.setDrawRange(0, 0);
      dye = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0x9a35e8, map: dyeMap, size: 0.04, sizeAttenuation: true, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
      dye.frustumCulled = false;
      dye.renderOrder = 3;
      rig.water.add(dye);
      arrows = LEGS.map((leg) => {
        const a = new ForceArrow(leg.colour, 0.014);
        a.object.visible = false;
        rig.water.add(a.object);
        return a;
      });
      hands.start();
      rig.draw(model.hot, 0);
    },
    update(dt) {
      clock += dt;
      model.update(dt);
      if (model.legs !== lastLegs) {
        lastLegs = model.legs;
        if (!model.solved) ctx.sound('ping');
      }
      if (model.solved && !wasSolved) {
        wasSolved = true;
        ctx.sound('right');
      }
      // the dial follows the setting, whether the hand or a button changed it
      knobShown += (settingIndex() - knobShown) * (1 - Math.exp(-14 * dt));
      rig.setKnob(knobShown);
      glow += ((model.setting - VENT.cold) / (VENT.hottest - VENT.cold) - glow) * (1 - Math.exp(-3 * dt));
      rig.setGlow(glow);
      rig.setSunk(model.crystal);
      // the dye
      if (dye && positions) {
        const a = positions.array as Float32Array;
        for (let i = 0; i < model.count; i++) {
          a[i * 3] = model.x[i];
          a[i * 3 + 1] = model.y[i];
          a[i * 3 + 2] = across[i];
        }
        positions.needsUpdate = true;
        dye.geometry.setDrawRange(0, model.count);
      }
      // an arrow for each side of the loop the dye has shown, as long as the current runs: longer when it is stronger
      const run = model.strength / strengthAt(VENT.hottest);
      arrows.forEach((arrow, i) => {
        const leg = LEGS[i];
        arrow.set(leg.from, leg.dir, model.legs > i && run > 0.05 ? leg.length * (0.45 + 0.55 * run) : 0);
      });
      drawClock += dt;
      if (drawClock >= 0.08) {
        drawClock = 0;
        rig.draw(model.hot, clock);
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag a purple crystal from the dish and let go of it over the tank. Drag the orange heater dial round: clockwise is hotter. Or use the buttons.';
    },
    readout() {
      const heating = model.setting > VENT.cold;
      const task =
        model.step === 0
          ? 'Drop a dye crystal into the tank: drag one from the dish and let go over the water.'
          : model.step === 1
            ? model.still
              ? `Watch the dye in still water: ${Math.min(VENT.still, Math.floor(model.stillSeen))} s of ${VENT.still} s. Does it go anywhere?`
              : 'Turn the heater off and let the water settle: first watch the dye in still water.'
            : model.step === 3
              ? 'All the way round: up above the vent, along the top, down at the cold end and back along the bottom. A convection current.'
              : !heating
                ? model.legs === 0
                  ? 'In still water the dye stays by the crystal. Now turn the heater up and watch the dye.'
                  : 'With the heater off nothing drives the current. Turn the dial up again.'
                : model.legs === 0
                  ? 'The water above the vent is warming. Watch where the dye goes.'
                  : model.legs === 1
                    ? 'The dye rises above the vent: heated water expands, so it is less dense. Where next?'
                    : model.legs === 2
                      ? 'It spreads along the top, away from the vent. Keep watching the cold end.'
                      : 'It sinks at the cold end: the colder water is denser. Does it come back to the vent?';
      // three tiles, so that the panel stays one row high and the tank stays in view
      return [
        { label: 'Water above the vent', value: `${Math.round(model.hot)} °C, ${Math.round(densityAt(model.hot))} kg/m³ (heater ${heating ? `at ${model.setting} °C` : 'off'})` },
        { label: 'Water at the cold end', value: `${VENT.cold} °C, ${Math.round(densityAt(VENT.cold))} kg/m³` },
        { label: 'Your task', value: model.solved ? task : `Step ${Math.max(1, model.step + 1)} of 3. ${task}`, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        { id: 'drop', label: 'Drop a crystal', run: () => drop(W / 2) },
        { id: 'hotter', label: 'Heater hotter', disabled: model.setting >= VENT.hottest, run: () => setHeat(settingIndex() + 1) },
        { id: 'cooler', label: 'Heater cooler', disabled: model.setting <= VENT.cold, run: () => setHeat(settingIndex() - 1) },
        { id: 'dive', label: 'Dive to the vent field', disabled: dive.target >= FIELD, run: () => dive.goTo(FIELD) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const warm = !model.still;
      const out: SimLabel[] = [
        { id: 'hot', position: rig.tags.hot.getWorldPosition(tagAt.hot), text: model.legs >= 1 && warm ? 'Hot water rises' : 'Above the vent', sub: `${Math.round(model.hot)} °C, ${Math.round(densityAt(model.hot))} kg/m³` },
        { id: 'cold', position: rig.tags.cold.getWorldPosition(tagAt.cold), text: model.legs >= 3 && warm ? 'Colder water sinks' : 'Cold end', sub: `${VENT.cold} °C, ${Math.round(densityAt(VENT.cold))} kg/m³` },
      ];
      // at the vent field the real thing is in the window, above the tank
      if (dive.under && dive.holding && dive.depth > FIELD - 5) out.push({ id: 'real', position: rig.tags.real.getWorldPosition(tagAt.real), text: 'A real vent', sub: 'hot water rising from the seabed' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      for (const a of arrows) a.dispose();
      arrows = [];
      if (dye) {
        dye.removeFromParent();
        dye.geometry.dispose();
        (dye.material as THREE.Material).dispose();
      }
      dyeMap?.dispose();
      dye = null;
      dyeMap = null;
      positions = null;
      rig.carry(null);
      rig.setSunk(null);
      rig.setGlow(0);
      rig.setKnob(0);
      rig.setHighlight(false);
      rig.draw(VENT.cold, 0);
    },
  };
}
