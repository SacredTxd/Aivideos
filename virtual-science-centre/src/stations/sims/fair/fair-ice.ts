// The floating ice station: the student cools a flask of water, watches its thread fall and turn round at 4 °C, freezes
// it, and drops an ice cube into a glass of cola.
import * as THREE from 'three';
import { CUBE, FLASK, GLASS, type IceRig } from '../../../world/exhibits/fair/fair-ice';
import { fittedShot } from '../../arrows';
import { Carried, towards, wheel } from '../../bench';
import { Hands } from '../../hands';
import type { SimContext, StationSim } from '../types';
import { DENSEST, DENSITY, IceModel, isIce, TEMP, under } from './fair-ice.model';

const degrees = (t: number): string => `${(Math.round(t * 10) / 10).toFixed(1)} °C`.replace('-', '−');

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as IceRig;
  const model = new IceModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.88);
  let running = false;
  let time = 0;
  let solid = 0;
  let told = 0;

  // a whole turn is 12 degrees; clockwise is colder
  wheel(rig, hands, { grip: 'wheel', enabled: () => true, turned: (by) => model.setT(model.t - (by / (Math.PI * 2)) * 12) });
  const cube = new Carried(rig, hands, {
    grip: 'cube',
    rest: [...CUBE.rest],
    goal: [...CUBE.goal],
    enabled: () => model.canDrop,
    done() {
      model.drop();
      cube.stay(1e9);
      ctx.sound('splash');
    },
  });

  const task = (): string => {
    if (model.solved) return `Water takes the least room at ${DENSEST} °C. Ice takes 9% more, so it floats with ${Math.round(under(DENSITY.ice, DENSITY.cola) * 100)}% of it under the cola.`;
    if (!model.turned) return 'Cool the flask slowly. The thread in the thin tube falls. At which temperature is it lowest?';
    if (!model.froze) return `It was lowest at ${DENSEST} °C, and now the water swells again. Cool it below 0 °C.`;
    return 'The water froze and took 9% more room. Now put the ice cube into the cola.';
  };
  const show = (): void => rig.pose({ t: model.t, solid, dropped: model.dropped, time }, cube.at);

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      show();
    },
    update(dt) {
      time += dt;
      solid = towards(solid, isIce(model.t) ? 1 : 0, dt / 0.7);
      const now = (model.turned ? 1 : 0) + (model.froze ? 1 : 0) + (model.dropped ? 1 : 0);
      if (now > told) ctx.sound(model.solved ? 'right' : 'ping');
      told = now;
      cube.update(dt);
      show();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint: () => (model.canDrop ? 'Drag the ice cube into the glass.' : 'Turn the blue wheel clockwise to cool the flask, and back to warm it.'),
    readout: () => [
      { label: 'The flask', value: `${degrees(model.t)}, ${isIce(model.t) ? 'ice' : 'liquid'}` },
      { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
    ],
    controls: () => [
      { id: 'colder', label: 'Colder', icon: 'down' as const, disabled: model.t <= TEMP.cold, run: () => model.turn(-1) },
      { id: 'warmer', label: 'Warmer', icon: 'up' as const, disabled: model.t >= TEMP.warm, run: () => model.turn(1) },
      { id: 'cube', label: 'Drop the ice cube', icon: 'none' as const, disabled: !model.canDrop || cube.busy, run: () => cube.send() },
    ],
    labels: () =>
      running
        ? [
            { id: 'flask', position: rig.toWorld(new THREE.Vector3(FLASK.x - 0.17, FLASK.tube + 0.1, FLASK.z)), text: degrees(model.t) },
            ...(model.dropped ? [{ id: 'cube', position: rig.toWorld(new THREE.Vector3(GLASS.x, GLASS.high + 1.0, GLASS.z)), text: 'It floats', sub: `${Math.round(under(DENSITY.ice, DENSITY.cola) * 100)}% under the surface` }] : []),
          ]
        : [],
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      if (!model.solved) rig.pose({ t: TEMP.warm, solid: 0, dropped: false, time: 0 }, new THREE.Vector3(...CUBE.rest));
    },
  };
}
