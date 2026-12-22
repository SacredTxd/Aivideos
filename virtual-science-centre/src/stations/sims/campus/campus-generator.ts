// Hand generator station: the student turns the crank handle (drag it round with the mouse or a finger, or use
// the buttons) and the coil turns with it. The model (campus-generator.model.ts) holds the physics; this file
// reads the hand, moves the exhibit and reports the figures.
import * as THREE from 'three';
import type { GeneratorRig } from '../../../world/exhibits/campus/campus-generator';
import { fittedShot } from '../../arrows';
import { GENERATOR } from '../../data/campus/campus-generator';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { GeneratorModel, frequency } from './campus-generator.model';

/** e.m.f. that fills the meter and the screen, in volts: more than the fastest hand turn gives, so the wave is never cut off */
const FULL_SCALE = GENERATOR.fullScale;
/** seconds of trace on the screen, and how many points it has */
const TRACE_SECONDS = 4;
const TRACE_POINTS = 160;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as GeneratorRig;
  const model = new GeneratorModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.75);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.axis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  const trace = new Float32Array(TRACE_POINTS);
  const tagAt = { lamp: new THREE.Vector3(), coil: new THREE.Vector3(), meter: new THREE.Vector3() };
  let traceClock = 0;
  let needle = 0;
  let lamp = 0;
  let running = false;
  let mode: 'hand' | 'slow' | 'fast' = 'hand';

  hands.add({
    object: rig.handle,
    hint: true,
    onGrab(ray) {
      mode = 'hand';
      model.setAuto(null);
      turner.grab(ray);
    },
    onDrag(ray) {
      model.push(turner.drag(ray));
    },
  });

  const auto = (next: 'slow' | 'fast' | 'hand') => {
    mode = next;
    model.setAuto(next === 'hand' ? null : GENERATOR[next]);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') auto('slow');
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') auto('fast');
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') auto('hand');
    else return;
    e.preventDefault();
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      hands.start();
      addEventListener('keydown', onKey);
    },
    update(dt) {
      const held = hands.held !== null;
      model.step(dt, held);
      rig.setAngle(model.angle);
      const emf = model.emf;
      // the needle and the lamp filament cannot follow instantly; with reduced motion the lamp shows its steady average
      needle += (emf / FULL_SCALE - needle) * (1 - Math.exp(-dt * 18));
      lamp += ((ctx.reducedMotion ? model.steadyGlow * 0.55 : model.glow) - lamp) * (1 - Math.exp(-dt * 14));
      rig.setNeedle(needle);
      rig.setLamp(lamp);
      traceClock += dt;
      const every = TRACE_SECONDS / TRACE_POINTS;
      let moved = false;
      while (traceClock >= every) {
        traceClock -= every;
        trace.copyWithin(0, 1);
        trace[TRACE_POINTS - 1] = emf / FULL_SCALE;
        moved = true;
      }
      if (moved) rig.drawTrace(trace);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag the yellow handle round and round, or use the buttons. Faster turning makes a larger e.m.f.';
    },
    readout() {
      const rate = Math.abs(model.rate);
      return [
        { label: 'Turning', value: `${rate.toFixed(1)} turns each second` },
        { label: 'Frequency of the e.m.f.', value: `${frequency(model.rate).toFixed(1)} Hz` },
        { label: 'Peak e.m.f.', value: `${model.peak.toFixed(1)} V` },
        model.solved
          ? { label: 'Lamp', value: 'Fully bright for 3 seconds', tone: 'ok' as const }
          : { label: 'Lamp', value: model.lampFull ? `Fully bright: ${model.bright.toFixed(1)} s of ${GENERATOR.goalSeconds} s` : `Needs a peak of ${GENERATOR.lampVolts} V to shine fully` },
      ];
    },
    controls() {
      return [
        { id: 'slow', label: 'Turn slowly', disabled: mode === 'slow', run: () => auto('slow') },
        { id: 'fast', label: 'Turn quickly', disabled: mode === 'fast', run: () => auto('fast') },
        { id: 'stop', label: 'Let go', disabled: mode === 'hand' && model.rate === 0, run: () => auto('hand') },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const emf = model.emf;
      return [
        { id: 'lamp', position: rig.tags.lamp.getWorldPosition(tagAt.lamp), text: 'Lamp' },
        { id: 'coil', position: rig.tags.coil.getWorldPosition(tagAt.coil), text: 'Coil', sub: 'turns in the magnetic field' },
        { id: 'meter', position: rig.tags.meter.getWorldPosition(tagAt.meter), text: `${emf >= 0 ? '+' : '−'}${Math.abs(emf).toFixed(1)} V`, sub: 'e.m.f. now' },
      ];
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      rig.setHighlight(false);
      rig.setLamp(0);
      rig.setNeedle(0);
    },
  };
}
