// The dark matter station. The student slides the speed probe along the arm and finds the same speed from the middle
// to the rim, sees that the matter in sight cannot hold the outer stars, and hangs dark weights round the galaxy
// until the disc keeps its stars. The buttons do the same. The model (camp-dark-matter.model.ts) works the speeds.
import * as THREE from 'three';
import { glowTex } from '../../../core/textures';
import { nearest } from '../../../world/camp/parts';
import { figures, halo } from '../../../world/camp/glow';
import type { DarkMatterRig } from '../../../world/exhibits/camp/camp-dark-matter';
import { fittedShot } from '../../arrows';
import { alongLine, Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { GalaxyModel, MARKS, MEASURED, NEEDED, orbit, reach, RIM, WEIGHTS } from './camp-dark-matter.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as DarkMatterRig;
  const model = new GalaxyModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.42);
  rig.root.updateWorldMatrix(true, false);
  const inverse = rig.root.matrixWorld.clone().invert();
  const toWorld = (v: THREE.Vector3): THREE.Vector3 => v.clone().applyMatrix4(rig.root.matrixWorld);
  const facing = new THREE.Vector3(0, 0, 1).transformDirection(rig.root.matrixWorld);

  let running = false;
  let auto: number | null = null;
  /** seconds since all four speeds were measured */
  let since = 0;
  let drawn = '';
  const weights = Array.from({ length: WEIGHTS }, (_, i) => ({ at: rig.shelf(i), held: false }));
  let glow: THREE.Sprite | null = null;
  let map: THREE.Texture | null = null;

  /** the model with the mass that is there takes over from the measured galaxy a moment after the last measurement */
  const weighing = () => model.step !== 'measure' && since > 3;

  const slide = (r: number) => {
    if (model.slide(r)) ctx.sound(model.step === 'measure' ? 'ping' : 'find');
  };
  const hang = (i: number, on: boolean) => {
    if (model.hang(i, on)) ctx.sound(on ? 'thud' : 'pop');
  };

  /* ---- the hands ---- */
  const start = toWorld(rig.along(0));
  const way = toWorld(rig.along(RIM)).sub(start);
  const long = way.length();
  way.normalize();
  let off = 0;
  const at = (ray: THREE.Ray): number => (alongLine(ray, start, way) / long) * RIM;
  hands.add({
    object: rig.grips.probe,
    hint: true,
    enabled: () => auto === null && model.step === 'measure',
    onGrab: (ray) => (off = at(ray) - model.probe),
    onDrag: (ray) => slide(at(ray) - off),
  });
  const hit = new THREE.Vector3();
  const inPlane = (ray: THREE.Ray, p: THREE.Vector3): THREE.Vector3 | null => onPlane(ray, toWorld(p), facing, hit)?.applyMatrix4(inverse) ?? null;
  let taken = 0;
  const shift = new THREE.Vector3();
  for (let i = 0; i < WEIGHTS; i++)
    hands.add({
      object: rig.grips.weights[i],
      hint: i === WEIGHTS - 1,
      enabled: () => weighing() && model.step === 'hold',
      onGrab(ray) {
        taken = nearest(ray, rig.grips.weights.map((o, k) => [k, o] as const)) ?? i;
        const w = weights[taken];
        w.held = true;
        const p = inPlane(ray, w.at);
        if (p) shift.copy(w.at).sub(p);
      },
      onDrag(ray) {
        const w = weights[taken];
        const p = inPlane(ray, w.at);
        if (p) w.at.copy(p.add(shift));
      },
      onRelease() {
        const w = weights[taken];
        w.held = false;
        // round the galaxy it hangs in the halo, anywhere else it goes back to the shelf
        hang(taken, Math.hypot(w.at.x - rig.hub.x, (w.at.y - rig.hub.y) * 1.2) < 0.86);
      },
    });

  const ly = (r: number): string => `${figures(Math.round(r) * 1000)} light years`;
  const kms = (v: number): string => `${Math.round(v)} km/s`;

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      map = glowTex(128, [[0, 'rgba(140,110,255,0.7)'], [0.5, 'rgba(110,80,230,0.3)'], [1, 'rgba(90,60,200,0)']]);
      glow = halo(0xffffff, map);
      glow.position.copy(rig.hub);
      glow.visible = false;
      rig.root.add(glow);
      hands.start();
    },
    update(dt) {
      if (auto !== null) {
        const next = MARKS.find((m) => m > model.probe + 0.01 && !model.measured.has(m)) ?? RIM;
        slide(Math.min(next, model.probe + dt * 34));
        if (model.probe >= next - 1e-6) auto = null;
      }
      if (model.step !== 'measure') since += dt;
      if (weighing() && model.tick(dt)) ctx.sound('right');
      const on = weighing();
      rig.turn(dt, on ? model.steady : null, (r) => reach(r, model.dark));
      rig.setProbe(model.probe);
      weights.forEach((w, i) => {
        if (!w.held) w.at.lerp(model.added.has(i) ? rig.halo(i) : rig.shelf(i), 1 - Math.exp(-dt * 8));
        rig.setWeight(i, w.at);
      });
      const curve = on ? model.dark : null;
      const now = `${model.measured.size} ${curve}`;
      if (now !== drawn) {
        drawn = now;
        rig.draw(model.measured, curve);
      }
      if (glow) {
        glow.visible = model.dark > 0;
        glow.scale.setScalar(2.1);
        glow.material.opacity = 0.09 * model.dark;
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.step === 'measure') return model.measured.size ? 'Slide on towards the rim. Do the stars get slower farther out, as planets do round the Sun?' : 'Take the red handle and slide the ring along the arm. It measures how fast the stars go round.';
      if (!weighing()) return `${MEASURED} km/s everywhere. That is a surprise: the outer stars ought to be slower.`;
      if (model.solved) return 'Five times as much dark matter as visible matter holds the whole galaxy together. Nobody has seen it. We know it by its gravity.';
      const n = model.dark;
      if (n === 0) return 'Now only the matter we can see pulls on the stars. It cannot hold the fast ones far out, and they fly off. Hang dark weights round the galaxy.';
      if (n < 3) return 'Still not enough: the outermost stars are lost. Add more.';
      if (n < NEEDED) return 'Now nothing flies off, but the stars swing far out and the galaxy does not keep its shape. Add more.';
      if (n > NEEDED) return 'Too much: the stars are pulled inwards. Take a weight off again.';
      return 'Watch the rim. Does the galaxy keep its shape?';
    },
    readout() {
      if (model.step === 'measure') {
        const near = model.probe >= 9;
        return [
          { label: 'Distance from the middle', value: ly(model.probe) },
          { label: 'Measured speed', value: near ? kms(MEASURED) : 'Slide on' },
          { label: 'Measured so far', value: `${model.measured.size} of ${MARKS.length} places` },
        ];
      }
      const v = orbit(RIM, model.dark);
      return [
        { label: 'Measured at the rim', value: kms(MEASURED) },
        { label: 'What the mass there can hold', value: kms(v), tone: model.dark === NEEDED ? ('ok' as const) : undefined },
        { label: 'Dark matter', value: model.dark ? `${model.dark} × the visible matter` : 'None', tone: model.solved ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      const busy = auto !== null || hands.held !== null;
      const hold = weighing() && model.step === 'hold';
      const free = weights.findIndex((_, i) => !model.added.has(i));
      const last = Math.max(-1, ...model.added);
      return [
        { id: 'one', label: 'Slide the ring outwards', disabled: busy || model.step !== 'measure', run: () => (auto = 1) },
        { id: 'two', label: 'Add a dark weight', disabled: busy || !hold || free < 0, run: () => hang(free, true) },
        { id: 'three', label: 'Take one weight away', disabled: busy || !hold || last < 0, run: () => hang(last, false) },
      ];
    },
    labels(): SimLabel[] {
      if (!running || model.step !== 'measure' || model.probe < 9) return [];
      return [{ id: 'speed', position: toWorld(rig.along(model.probe).add(new THREE.Vector3(0, 0.22, 0))), text: kms(MEASURED) }];
    },
    stop() {
      running = false;
      hands.dispose();
      glow?.removeFromParent();
      glow?.material.dispose();
      map?.dispose();
      glow = map = null;
      rig.setProbe(6);
      weights.forEach((_, i) => rig.setWeight(i, rig.shelf(i)));
      rig.draw(new Set(), null);
      rig.turn(0, null, () => 1);
    },
  };
}
