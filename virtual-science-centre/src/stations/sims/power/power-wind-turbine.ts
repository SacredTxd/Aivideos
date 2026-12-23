// Wind turbine station: the student walks the head round into the wind by the end of its tail pole, turns the
// yellow hand wheel to set the angle of the blades, and carries sets of two, three and six blades from the rack to the hub. All of that is
// handled in the yard, and the buttons do the same. Only the wind itself cannot be handled: it changes by itself between two
// speeds, as wind does, and one button is there for those who do not want to wait for it.
// The model (power-wind-turbine.model.ts) has the power in the wind and what each rotor catches.
import * as THREE from 'three';
import type { TurbineRig } from '../../../world/exhibits/power/power-wind-turbine';
import { Strips } from '../../../world/exhibits/light/kit/strips';
import { fittedShot } from '../../arrows';
import { Hands, onPlane, Turner, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { COUNTS, RAD, ROTORS, TURBINE, TurbineModel, windBehind, type Count } from './power-wind-turbine.model';

const STREAKS = 46;
/** how far before and behind the turbine the streaks of wind are drawn, in m */
const FROM = -7;
const TO = 6.5;
const AIR = new THREE.Color(0xeaf6ff);
const words: Record<Count, string> = { 2: 'two', 3: 'three', 6: 'six' };
const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const watts = (p: number): string => `${Math.round(p)} W`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as TurbineRig;
  const model = new TurbineModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 4.6);
  const inv = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  const facing = new THREE.Vector3();
  const plane = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const tags = Array.from({ length: 6 }, () => new THREE.Vector3());
  /** a streak: where it is along the wind, across it and how high */
  const streaks = Array.from({ length: STREAKS }, (_, i) => ({ s: FROM + ((TO - FROM) * ((i * 0.618) % 1)), across: (((i * 0.7548) % 1) - 0.5) * 9, y: 0.7 + ((i * 0.5698) % 1) * 4.9 }));
  let air: Strips | null = null;
  let pole: Turner | null = null;
  let wheel: Turner | null = null;
  let wind: ReturnType<SimContext['voice']> | null = null;
  let running = false;
  let settling = false;
  let grab: { x: number; y: number } | null = null;
  let said = '';
  let saidFor = 0;

  const say = (text: string): void => {
    said = text;
    saidFor = 10;
  };
  const used = (handle: Handle): void => {
    if (!handle.hint) return;
    hands.remove(handle);
    handle.hint = false;
    hands.add(handle);
  };
  const world = (x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 => out.set(x, y, z).applyMatrix4(rig.root.matrixWorld);
  /** the pointer on an upright plane that faces the visitor, in the exhibit's own space */
  const onUpright = (ray: THREE.Ray, z: number): THREE.Vector3 | null => {
    world(0, 1, z, plane);
    return onPlane(ray, plane, facing, hit)?.applyMatrix4(inv) ?? null;
  };
  const fit = (count: Count): void => {
    if (count === model.count) return;
    model.fit(count);
    ctx.sound('thud');
  };

  const poleHandle = hands.add({
    object: rig.grips.pole,
    hint: true,
    onGrab(ray) {
      pole?.grab(ray);
      settling = false;
    },
    onDrag(ray) {
      if (pole) model.turnHead(model.head + pole.drag(ray) / RAD);
    },
    onRelease() {
      // let go of close to the wind's line, the pole behind the tower is blown the last few degrees into it
      settling = Math.abs(model.head) <= TURBINE.facing;
    },
  });
  const wheelHandle = hands.add({
    object: rig.grips.wheel,
    hint: true,
    onGrab(ray) {
      wheel?.grab(ray);
    },
    onDrag(ray) {
      // clockwise opens the blades: one turn is 30°
      if (wheel) model.turnBlades(model.blades - (wheel.drag(ray) / (2 * Math.PI)) * 30);
    },
  });
  for (const n of COUNTS)
    hands.add({
      object: rig.grips.sets[n],
      enabled: () => model.count !== n,
      onGrab(ray) {
        const p = onUpright(ray, 0.9);
        grab = p ? { x: p.x, y: p.y } : null;
      },
      onDrag(ray) {
        const p = onUpright(ray, 0.9);
        if (grab && p) rig.carried = { count: n, by: [p.x - grab.x, Math.max(-0.4, p.y - grab.y), 0.4] };
      },
      onRelease() {
        const by = rig.carried?.by;
        rig.carried = null;
        if (!by || !grab) return;
        // let go of near the head, or anywhere on the way up to it: on they go
        if (Math.abs(grab.x + by[0]) < 1.9 && grab.y + by[1] > 1.6) fit(n);
      },
      onTap: () => fit(n),
    });

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.taken = true;
      rig.root.updateWorldMatrix(true, false);
      inv.copy(rig.root.matrixWorld).invert();
      facing.set(0, 0, 1).transformDirection(rig.root.matrixWorld);
      pole = new Turner(world(0, rig.grips.pole.position.y, 0, new THREE.Vector3()), up, facing.clone());
      wheel = new Turner(world(...rig.wheel, new THREE.Vector3()), facing.clone(), up);
      air = new Strips(STREAKS, { at: [0, 3, 0], radius: 9 }, 6);
      rig.root.add(air.mesh);
      rig.set(model, 0);
      wind = ctx.voice('noise', 420);
      hands.start();
    },
    update(dt) {
      saidFor = Math.max(0, saidFor - dt);
      const was = model.solved;
      if (settling) {
        model.turnHead(Math.sign(model.head) * Math.max(0, Math.abs(model.head) - 6 * dt));
        settling = model.head !== 0;
      }
      const what = model.step(dt);
      if (what === 'faced') say('The head faces the wind. Now the circle of the blades is square to it, and all the air in that circle comes to the blades.');
      else if (what === 'tried') {
        const share = Math.round(model.share * 100);
        say(`${upper(words[model.count])} blades at their best: they catch ${share} % of the power in the wind, ${watts(model.caught)} of ${watts(model.inWind)}.`);
      }
      if (model.bothWinds && model.tried.size === 3 && !was) {
        const p = [...model.power.values()].find((x) => x.light !== undefined && x.strong !== undefined)!;
        say(`The same turbine catches ${watts(p.light!)} at 4.0 m/s and ${watts(p.strong!)} at 8.0 m/s. Twice the wind speed gives eight times the power.`);
      }
      if (what) ctx.sound(model.solved ? 'right' : 'ping');
      wind?.set(0.05 + 0.13 * (model.wind / TURBINE.strong) ** 2, 260 + 45 * model.wind);
      rig.set(model, ctx.reducedMotion ? dt * 0.25 : dt);

      // streaks of wind: as fast as the air, and slower behind the blades, which have taken some of its energy
      if (air) {
        const sin = Math.sin(rig.wind * RAD);
        const cos = Math.cos(rig.wind * RAD);
        const slow = windBehind(model.share);
        air.begin();
        for (const p of streaks) {
          const behind = p.s > 0 && Math.hypot(p.across, p.y - rig.hub.y) < TURBINE.radius;
          const v = model.wind * (behind ? slow : 1) * (ctx.reducedMotion ? 0.3 : 1);
          p.s += v * dt;
          if (p.s > TO) p.s = FROM + ((p.s - TO) % 1);
          const l = 0.1 * v;
          const at = (s: number): [number, number] => [sin * s + cos * p.across, cos * s - sin * p.across];
          const [x0, z0] = at(p.s - l);
          const [x1, z1] = at(p.s);
          const level = 0.5 * Math.min(1, (p.s - FROM) / 1.5, (TO - p.s) / 1.5);
          if (level > 0) air.quad([x0, p.y - 0.011, z0], [x0, p.y + 0.011, z0], [x1, p.y + 0.011, z1], [x1, p.y - 0.011, z1], AIR, AIR, 0, 0, level, level);
        }
        air.end();
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (saidFor > 0 && said) return said;
      if (model.solved) return 'No turbine can catch more than 59 % of the power in the wind, and the power depends most of all on the wind speed.';
      if (Math.abs(model.head) > TURBINE.facing) return 'The wind sock shows the way the wind blows. Drag the end of the tail pole until it points the same way as the sock.';
      const best = model.share / ROTORS[model.count].best;
      if (!model.tried.has(model.count)) {
        if (best >= TURBINE.good) return 'Good. Let the blades get up to speed and the wind settle, and read the power.';
        return 'Turn the yellow hand wheel to change the angle of the blades. Find the angle that catches the most power. Fewer blades need a smaller angle.';
      }
      const next = COUNTS.find((n) => !model.tried.has(n));
      if (next) return `Now carry the set of ${words[next]} blades from the rack to the hub, and find the best angle for it.`;
      return `Keep this turbine at its best and read its power in the other wind. Wait for the wind to change, or press the button.`;
    },
    readout(): SimReadout[] {
      const share = model.inWind > 0 ? Math.round(model.share * 100) : 0;
      const tried = COUNTS.filter((n) => model.tried.has(n)).map((n) => `${n} blades ${Math.round(model.tried.get(n)! * 100)} %`);
      return [
        { label: `Wind ${model.wind.toFixed(1)} m/s`, value: `${watts(model.inWind)} passes through the circle of the blades` },
        { label: `Caught by ${words[model.count]} blades at ${model.blades.toFixed(1)}°`, value: `${watts(model.caught)}, which is ${share} % (the limit is 59 %)` },
        {
          label: 'Found',
          value: `${model.faced ? 'Faces the wind' : 'Not facing the wind yet'}. Best: ${tried.length ? tried.join(', ') : 'none yet'}. ${model.bothWinds ? 'Both winds read.' : 'Not read in both winds yet.'}`,
          tone: model.solved ? ('ok' as const) : undefined,
        },
      ];
    },
    controls(): SimControl[] {
      const head = (by: number) => () => {
        used(poleHandle);
        settling = false;
        model.turnHead(model.head + by);
      };
      const blades = (by: number) => () => (used(wheelHandle), model.turnBlades(Math.round((model.blades + by) / TURBINE.bladeStep) * TURBINE.bladeStep));
      return [
        { id: 'head-left', label: 'Pole to the left', disabled: model.head <= TURBINE.headFrom, run: head(-TURBINE.headStep) },
        { id: 'head-right', label: 'Pole to the right', disabled: model.head >= TURBINE.headTo, run: head(TURBINE.headStep) },
        { id: 'angle-less', label: 'Blade angle smaller', disabled: model.blades <= 0, run: blades(-TURBINE.bladeStep) },
        { id: 'angle-more', label: 'Blade angle larger', disabled: model.blades >= TURBINE.steepest, run: blades(TURBINE.bladeStep) },
        ...COUNTS.map((n) => ({ id: `fit-${n}`, label: `Fit ${words[n]} blades`, disabled: model.count === n, run: () => fit(n) })),
        { id: 'wind', label: 'Wait for the wind to change', disabled: !model.steady, run: () => model.changeWind() },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      for (const [i, n] of COUNTS.entries()) if (model.count !== n && rig.carried?.count !== n) out.push({ id: `set-${n}`, position: world(rig.grips.sets[n].position.x, 2.86, rig.grips.sets[n].position.z - 0.15, tags[i]), text: `${n} blades` });
      out.push({ id: 'angle', position: world(rig.wheel[0] + 0.75, rig.wheel[1] - 0.08, rig.wheel[2], tags[3]), text: `${model.blades.toFixed(1)}°` });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      wind?.stop();
      wind = null;
      air?.mesh.removeFromParent();
      air?.dispose();
      air = null;
      rig.carried = null;
      rig.taken = false;
    },
  };
}
