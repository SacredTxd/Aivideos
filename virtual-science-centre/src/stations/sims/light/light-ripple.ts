// Ripple tank station: the student turns the crank by its yellow knob (a heavy wheel keeps the rhythm, to the nearest half
// hertz, after they let go), throws the strobe's lever, lays a glass plate in the tank by its yellow tab, drags the ruler over
// the still picture, and stands a bar in the water and turns it by the knob at its end. Everything is handled on
// the table, and the buttons do the same. The strobe shows one still picture for each dip of the paddle. The
// picture itself never flashes. The model (light-ripple.model.ts) has the waves.
import * as THREE from 'three';
import type { RippleRig, Thing } from '../../../world/exhibits/light/light-ripple';
import { fittedShot } from '../../arrows';
import { Hands, onPlane, Turner, type Handle } from '../../hands';
import { Strips } from '../../../world/exhibits/light/kit/strips';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { RAD, RippleModel, TANK, barNormal, overPlate, passes, plateNormal, reflected, refracted, type Plate, type V2 } from './light-ripple.model';

const IN = new THREE.Color(0xffb020);
const OUT = new THREE.Color(0xff5a36);
const NORMAL = new THREE.Color(0xf4f7fb);
const MOVE = 0.45;
const DEEP: V2 = { x: -31, y: -8 };
const OVER: V2 = { x: 12, y: -8 };
/** over the slanted plate: clear of the lines that show the directions */
const OVER_SLANTED: V2 = { x: 17, y: 7 };
const cm = (x: number): string => `${x.toFixed(1)} cm`;
const hz = (x: number): string => `${x.toFixed(1)} Hz`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as RippleRig;
  const model = new RippleModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.0);
  const inv = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  const plane = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const zero = new THREE.Vector3();
  const tags = Array.from({ length: 4 }, () => new THREE.Vector3());
  let rays: Strips | null = null;
  let wheel: Turner | null = null;
  let turning: Turner | null = null;
  let running = false;
  let crank = 0.8;
  let turnedNow = 0;
  let pace = 0;
  let said = '';
  let saidFor = 0;
  /** where each loose thing is now, and how it moves to where it belongs */
  const now: Record<Thing, { at: [number, number, number]; angle: number; from: [number, number, number]; turn: number; k: number }> = {
    straight: { at: [...rig.home.straight], angle: 0, from: [...rig.home.straight], turn: 0, k: 1 },
    slanted: { at: [...rig.home.slanted], angle: 0, from: [...rig.home.slanted], turn: 0, k: 1 },
    bar: { at: [...rig.home.bar], angle: 0, from: [...rig.home.bar], turn: 0, k: 1 },
    ruler: { at: [...rig.home.ruler], angle: 0, from: [...rig.home.ruler], turn: 0, k: 1 },
  };
  let carried: { thing: Thing; dx: number; dz: number; moved: boolean } | null = null;

  const say = (text: string): void => {
    said = text;
    saidFor = 9;
  };
  const used = (handle: Handle): void => {
    if (!handle.hint) return;
    hands.remove(handle);
    handle.hint = false;
    hands.add(handle);
  };
  const flat = (ray: THREE.Ray, y: number): THREE.Vector3 | null => {
    plane.set(0, y, 0).applyMatrix4(rig.root.matrixWorld);
    return onPlane(ray, plane, up, hit)?.applyMatrix4(inv) ?? null;
  };
  const world = (p: [number, number, number], out: THREE.Vector3): THREE.Vector3 => out.set(...p).applyMatrix4(rig.root.matrixWorld);

  /** where a thing belongs: in the tank or in its place on the table */
  const goal = (thing: Thing): { at: [number, number, number]; angle: number } => {
    const s = model.setup;
    if (thing === 'bar' && s.bar !== null) return { at: rig.at({ x: 0, y: 0 }, 0.004), angle: (90 - s.bar) * RAD };
    if (thing === 'ruler' && model.rulerIn) {
      const w = model.rulerWay;
      return { at: rig.at(model.ruler, 0.004), angle: Math.atan2(w.y, w.x) };
    }
    if (thing === s.plate) return { at: rig.at({ x: 0, y: 0 }, -0.012), angle: 0 };
    return { at: rig.home[thing], angle: 0 };
  };
  const settle = (thing: Thing): void => {
    const n = now[thing];
    n.from = [...n.at];
    n.turn = n.angle;
    n.k = 0;
  };
  const all = ['straight', 'slanted', 'bar', 'ruler'] as const;
  const change = (what: () => void): void => {
    const was = all.map((t) => goal(t));
    what();
    all.forEach((t, i) => {
      const g = goal(t);
      if (g.at.some((x, k) => Math.abs(x - was[i].at[k]) > 1e-6)) settle(t);
    });
  };
  const lay = (plate: Plate): void => {
    change(() => model.lay(plate));
    ctx.sound(plate === 'none' ? 'click' : 'splash');
  };
  const stand = (on: boolean): void => {
    change(() => model.stand(on));
    ctx.sound(on ? 'splash' : 'click');
  };
  const putRuler = (at: V2 | null): void => {
    change(() => {
      if (at && model.setup.bar !== null) model.stand(false);
      model.rulerIn = !!at;
      if (at) model.putRuler(at.x, at.y);
    });
    ctx.sound('click');
  };
  const flip = (): void => {
    model.strobe = !model.strobe;
    ctx.sound('click');
  };

  const crankHandle = hands.add({
    object: rig.grips.crank,
    hint: true,
    onGrab(ray) {
      wheel?.grab(ray);
      pace = 0;
    },
    onDrag(ray) {
      if (!wheel) return;
      const d = wheel.drag(ray);
      crank += d;
      turnedNow += Math.abs(d);
    },
    onRelease() {
      // a stopped hand stops the wheel. Otherwise it runs on at the rhythm it was given.
      model.crank(pace);
    },
  });
  hands.add({ object: rig.grips.strobe, onRelease: (meant) => meant && flip() });
  /** the things that are carried: a press takes hold, a release over the tank puts them in, anywhere else puts them back */
  const loose = (thing: Thing, drop: (over: boolean, x: number, z: number) => void, tap: () => void): Handle =>
    hands.add({
      object: rig.grips[thing],
      onGrab(ray) {
        const n = now[thing];
        const p = flat(ray, n.at[1] + 0.03);
        carried = p ? { thing, dx: n.at[0] - p.x, dz: n.at[2] - p.z, moved: false } : null;
      },
      onDrag(ray) {
        const n = now[thing];
        const p = flat(ray, rig.tank.y + 0.05);
        if (!carried || !p) return;
        carried.moved = true;
        n.k = 1;
        n.at = [Math.max(-1, Math.min(0.95, p.x + carried.dx)), rig.tank.y + (thing === 'ruler' ? 0.012 : 0.03), Math.max(-0.4, Math.min(0.42, p.z + carried.dz))];
      },
      onRelease() {
        const c = carried;
        carried = null;
        if (!c?.moved) return;
        const [x, , z] = now[thing].at;
        drop(Math.abs(z - rig.tank.z) < 0.24 && Math.abs(x - rig.tank.x) < (thing === 'ruler' ? 0.5 : 0.32), x, z);
        settle(thing);
      },
      onTap: tap,
    });
  const plateDrop = (plate: Plate) => (over: boolean) => {
    if (over !== (model.setup.plate === plate)) lay(over ? plate : 'none');
  };
  loose('straight', plateDrop('straight'), () => lay(model.setup.plate === 'straight' ? 'none' : 'straight'));
  loose('slanted', plateDrop('slanted'), () => lay(model.setup.plate === 'slanted' ? 'none' : 'slanted'));
  loose(
    'bar',
    (over) => {
      if (over !== (model.setup.bar !== null)) stand(over);
    },
    () => stand(model.setup.bar === null),
  );
  loose(
    'ruler',
    (over, x, z) => putRuler(over ? { x: (x - rig.tank.x) * 100, y: (rig.tank.z - z) * 100 } : null),
    () => putRuler(model.rulerIn ? null : DEEP),
  );
  hands.add({
    object: rig.grips.barEnd,
    enabled: () => model.setup.bar !== null,
    onGrab(ray) {
      turning?.grab(ray);
    },
    onDrag(ray) {
      if (turning) model.turnBar(model.barAngle - turning.drag(ray) / RAD);
    },
    onRelease() {
      // the knob clicks into whole degrees
      model.turnBar(Math.round(model.barAngle));
    },
  });

  /** a line on the water with a head at its far end */
  const arrow = (from: V2, to: V2, colour: THREE.Color): void => {
    if (!rays) return;
    const [x0, y, z0] = rig.at(from, 0.006);
    const [x1, , z1] = rig.at(to, 0.006);
    const l = Math.hypot(x1 - x0, z1 - z0);
    const ux = (x1 - x0) / l;
    const uz = (z1 - z0) / l;
    rays.level(x0, z0, x1 - ux * 0.03, z1 - uz * 0.03, y, 0.008, colour, 1, 1);
    const b: [number, number, number] = [x1 - ux * 0.036, y, z1 - uz * 0.036];
    rays.quad([b[0] - uz * 0.014, y, b[2] + ux * 0.014], [b[0] + uz * 0.014, y, b[2] - ux * 0.014], [x1, y, z1], [x1, y, z1], colour, colour, 1, 1);
  };
  const dashed = (from: V2, to: V2): void => {
    for (let k = 0; k < 7; k++) {
      const p = (q: number): V2 => ({ x: from.x + (to.x - from.x) * q, y: from.y + (to.y - from.y) * q });
      const [x0, y, z0] = rig.at(p(k / 7), 0.005);
      const [x1, , z1] = rig.at(p((k + 0.6) / 7), 0.005);
      rays?.level(x0, z0, x1, z1, y, 0.005, NORMAL, 1, 1);
    }
  };
  const scaled = (v: V2, k: number): V2 => ({ x: v.x * k, y: v.y * k });
  /** the directions are shown once the waves have got there */
  const showing = (): 'plate' | 'bar' | null => {
    const on = model.frequency > 0 && model.strength[Math.min(119, Math.round(passes({ x: 6, y: 0 }, { plate: 'none', bar: null }, 5)[0].after * 60))] > 0.9;
    return !on ? null : model.setup.plate === 'slanted' ? 'plate' : model.setup.bar !== null ? 'bar' : null;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.taken = true;
      rig.root.updateWorldMatrix(true, false);
      inv.copy(rig.root.matrixWorld).invert();
      zero.set(1, 0, 0).transformDirection(rig.root.matrixWorld);
      wheel = new Turner(new THREE.Vector3(rig.crank.x, rig.crank.y + 0.06, rig.crank.z).applyMatrix4(rig.root.matrixWorld), up, zero);
      turning = new Turner(world(rig.at({ x: 0, y: 0 }, 0.05), new THREE.Vector3()), up, zero);
      rays = new Strips(40, { at: [rig.tank.x, rig.tank.y, rig.tank.z], radius: 0.6 }, 5);
      rig.root.add(rays.mesh);
      hands.start();
    },
    update(dt) {
      saidFor = Math.max(0, saidFor - dt);
      const was = { slower: model.slower, turned: model.turned, thrown: model.thrown };
      if (hands.held === crankHandle) {
        const f = ((turnedNow / Math.max(dt, 1e-3)) * TANK.gear) / (2 * Math.PI);
        pace += (f - pace) * Math.min(1, dt * 4);
        model.crank(pace);
      } else crank -= (dt * 2 * Math.PI * model.frequency) / TANK.gear;
      turnedNow = 0;
      model.step(dt);

      if (model.rulerIn && carried?.thing !== 'ruler' && now.ruler.k >= 1 && model.reading) {
        model.snapRuler();
        if (model.note()) {
          const r = model.reading!;
          ctx.sound('ping');
          const row = model.read.get(Math.round(r.frequency * 2))!;
          if (row.deep !== undefined && row.shallow !== undefined) say(`At ${hz(r.frequency)} the waves are ${cm(row.deep)} long in deep water and ${cm(row.shallow)} over the plate. Same frequency, shorter wavelength, lower speed.`);
          else say(`${r.waves} waves in ${cm(r.distance)}, so one is ${cm(r.wavelength)} long. Speed = ${hz(r.frequency)} × ${cm(r.wavelength)} = ${(r.frequency * r.wavelength).toFixed(0)} cm/s. ${r.part === 'shallow' ? 'Now measure in the deep water, with the same rhythm.' : model.setup.plate === 'none' ? 'Now lay a glass plate in and measure over it.' : 'Now measure over the plate.'}`);
        }
      }
      if (model.turned && !was.turned) say('The waves turn at the edge of the plate. They come in at 40° to the normal and go on at 23°: towards the normal.');
      if (model.thrown && !was.thrown) say('The waves come in at 45° to the normal and leave at 45°, so they go straight to the back of the tank.');
      if (model.solved && !(was.slower && was.turned && was.thrown)) ctx.sound('right');
      else if ((model.turned && !was.turned) || (model.thrown && !was.thrown)) ctx.sound('ping');

      for (const t of all) {
        const n = now[t];
        if (!(carried?.thing === t && carried.moved)) {
          const g = goal(t);
          n.k = Math.min(1, n.k + dt / MOVE);
          const k = n.k * n.k * (3 - 2 * n.k);
          n.at = [n.from[0] + (g.at[0] - n.from[0]) * k, n.from[1] + (g.at[1] - n.from[1]) * k + Math.sin(Math.PI * k) * (n.k < 1 ? 0.06 : 0), n.from[2] + (g.at[2] - n.from[2]) * k];
          n.angle = n.turn + (g.angle - n.turn) * k;
        }
        rig.put(t, n.at, n.angle);
      }
      rig.set(model, crank);

      rays?.begin();
      const what = showing();
      if (what === 'plate') {
        const m = plateNormal('slanted');
        dashed(scaled(m, -15), scaled(m, 19));
        arrow({ x: -24, y: 0 }, { x: -0.5, y: 0 }, IN);
        arrow({ x: 0, y: 0 }, scaled(overPlate('slanted'), 24), OUT);
      } else if (what === 'bar') {
        dashed({ x: 0, y: 0 }, scaled(barNormal(model.barAngle), 17));
        arrow({ x: -24, y: 0 }, { x: -1.2, y: 0 }, IN);
        arrow(scaled(barNormal(model.barAngle), 1), scaled(reflected(model.barAngle), 19.5), OUT);
      }
      rays?.end();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (saidFor > 0 && said) return said;
      if (model.solved) return 'In shallow water waves are slower and closer together. Their frequency stays the same.';
      if (!model.wanted) return 'Take the yellow knob of the crank and turn it round and round. The heavy wheel keeps going when you let go.';
      if (!model.slower) {
        const row = model.read.get(Math.round(model.wanted * 2)) ?? {};
        if (!model.strobe) return 'The waves run too fast to measure. Throw the lever of the strobe: its flashes make them stand still.';
        if (row.deep === undefined) return model.rulerIn ? 'Drag the ruler until all of it lies in deep water.' : 'Drag the ruler into the tank, over the deep water on the left. Its zero goes to a bright band by itself.';
        if (model.setup.plate === 'none') return 'Lay a glass plate in the tank by its yellow tab. The water over it is shallow.';
        return 'Drag the ruler over the plate, and measure there with the same rhythm.';
      }
      if (!model.turned) return 'Now lay the slanted plate in. Watch which way the waves go once they are over it.';
      if (model.setup.bar === null) return 'Stand the bar in the water. It sends the waves back.';
      return `Turn the bar by the knob at its end until the reflected waves go straight to the back of the tank. Now they come in at ${model.barAngle.toFixed(0)}° to the normal.`;
    },
    readout(): SimReadout[] {
      const r = model.reading;
      const s = model.setup;
      const row = model.read.get(Math.round(model.wanted * 2));
      const known = row ? [row.deep !== undefined ? `deep ${cm(row.deep)}` : '', row.shallow !== undefined ? `shallow ${cm(row.shallow)}` : ''].filter(Boolean).join(', ') : '';
      const found = [model.slower ? 'Shallow water: slower' : '', model.turned ? 'Slanted edge: towards the normal' : '', model.thrown ? 'Bar: equal angles' : ''].filter(Boolean);
      return [
        { label: 'The paddle', value: model.wanted ? `${hz(model.wanted)}${known ? `. Wavelength: ${known}` : ''}` : 'Still' },
        r
          ? { label: `The ruler, ${r.part} water`, value: `${r.waves} waves in ${cm(r.distance)}: ${cm(r.wavelength)} each, so ${(r.frequency * r.wavelength).toFixed(0)} cm/s` }
          : s.plate === 'slanted'
            ? { label: 'Angles to the normal', value: `In at ${TANK.slant}°, on at ${refracted(TANK.slant).toFixed(0)}°` }
            : s.bar !== null
              ? { label: 'Angles to the normal', value: `Incidence ${s.bar.toFixed(0)}°, reflection ${s.bar.toFixed(0)}°` }
              : { label: 'The ruler', value: model.rulerIn ? (model.strobe ? 'Waves not steady here, or it lies across the edge' : 'Freeze the waves first') : 'On the table' },
        { label: `Found ${found.length} of 3`, value: found.length ? `${found.join('. ')}.` : 'Nothing yet', tone: model.solved ? ('ok' as const) : undefined },
      ];
    },
    controls(): SimControl[] {
      const s = model.setup;
      const speed = (by: number) => () => {
        used(crankHandle);
        const f = model.wanted ? model.wanted + by : 5;
        model.crank(f < TANK.slowest ? 0 : f);
      };
      return [
        { id: 'slower', label: 'Crank slower', disabled: !model.wanted, run: speed(-TANK.step) },
        { id: 'faster', label: 'Crank faster', disabled: model.wanted >= TANK.quickest, run: speed(TANK.step) },
        { id: 'strobe', label: model.strobe ? 'Strobe off' : 'Strobe on', run: flip },
        { id: 'straight', label: s.plate === 'straight' ? 'Plate out' : 'Straight plate', run: () => lay(s.plate === 'straight' ? 'none' : 'straight') },
        { id: 'slanted', label: s.plate === 'slanted' ? 'Plate out' : 'Slanted plate', run: () => lay(s.plate === 'slanted' ? 'none' : 'slanted') },
        { id: 'ruler-deep', label: 'Ruler in deep water', run: () => putRuler(DEEP) },
        { id: 'ruler-over', label: 'Ruler over plate', disabled: s.plate === 'none', run: () => putRuler(s.plate === 'slanted' ? OVER_SLANTED : OVER) },
        { id: 'bar', label: s.bar === null ? 'Stand the bar in' : 'Bar out', run: () => stand(s.bar === null) },
        { id: 'bar-turn', label: 'Turn the bar', disabled: s.bar === null, run: () => model.turnBar(model.barAngle >= TANK.barMost ? 0 : Math.round(model.barAngle / TANK.barStep) * TANK.barStep + TANK.barStep) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      const what = showing();
      if (what === 'plate') {
        const m = plateNormal('slanted');
        out.push({ id: 'in', position: world(rig.at({ x: -16, y: 3 }, 0.01), tags[0]), text: `${TANK.slant}°` });
        const w = overPlate('slanted');
        out.push({ id: 'out', position: world(rig.at({ x: (m.x + w.x) * 10, y: (m.y + w.y) * 10 }, 0.01), tags[1]), text: `${refracted(TANK.slant).toFixed(0)}°` });
      } else if (what === 'bar') {
        const n = barNormal(model.barAngle);
        const r = reflected(model.barAngle);
        const mid = (a: V2): [number, number, number] => {
          const l = Math.hypot(a.x + n.x, a.y + n.y) / 13;
          return rig.at({ x: (a.x + n.x) / l, y: (a.y + n.y) / l }, 0.01);
        };
        out.push({ id: 'in', position: world(mid({ x: -1, y: 0 }), tags[0]), text: `${model.barAngle.toFixed(0)}°` });
        if (model.barAngle > 8) out.push({ id: 'out', position: world(mid(r), tags[1]), text: `${model.barAngle.toFixed(0)}°` });
      }
      const r = model.reading;
      if (r && now.ruler.k >= 1) {
        const w = model.rulerWay;
        out.push({ id: 'ruler', position: world(rig.at({ x: model.ruler.x + (w.x * r.distance) / 2, y: model.ruler.y + (w.y * r.distance) / 2 }, 0.01), tags[2]), text: `${r.waves} waves in ${cm(r.distance)}` });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      rays?.mesh.removeFromParent();
      rays?.dispose();
      rays = null;
      for (const t of all) rig.put(t, rig.home[t], 0);
      rig.taken = false;
    },
  };
}
