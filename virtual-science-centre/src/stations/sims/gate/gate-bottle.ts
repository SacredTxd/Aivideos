// The pressure station: the student presses the gas to half its volume, lets in twice as much CO₂ and warms it, and
// compares what each of the three does to the pressure.
import * as THREE from 'three';
import { type BottleRig, GAUGE, handleAt, TUBE } from '../../../world/exhibits/gate/gate-bottle';
import { fittedShot } from '../../arrows';
import { slider, wheel } from '../../bench';
import { Hands } from '../../hands';
import type { SimContext, StationSim } from '../types';
import { BottleModel, kelvin, TEMP, VOLUME } from './gate-bottle.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as BottleRig;
  const model = new BottleModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.88);
  let running = false;
  let press = 0;
  let told = 0;
  /** what the last thing did to the pressure */
  let said = '';
  let before = model.p;

  const push = (): void => {
    if (!model.pump()) return;
    press = 1;
    ctx.sound('hiss');
  };
  const travel = TUBE.long * (1 - VOLUME.least / VOLUME.full);
  slider(rig, hands, {
    grip: 'piston',
    along: 'x',
    length: travel,
    enabled: () => true,
    get: () => (model.v - VOLUME.least) / (VOLUME.full - VOLUME.least),
    set: (u) => model.setV(VOLUME.least + u * (VOLUME.full - VOLUME.least)),
  });
  wheel(rig, hands, { grip: 'wheel', enabled: () => true, turned: (by) => model.setT(model.t + (by / (Math.PI * 2)) * 60) });
  hands.add({ object: rig.grips.pump, hint: true, enabled: () => model.canPump, onTap: push });

  const task = (): string => {
    const s = model.seen;
    if (model.solved) return 'Half the volume and twice the gas each doubled the pressure. Warming from 20 to 50 °C added only a tenth, as 293 K became 323 K.';
    const next = !s.pressed ? 'Press the piston in until the gas has half its volume.' : !s.pumped ? 'Now let in CO₂ with the yellow button until there is twice as much.' : `Now warm the gas to ${TEMP.asked} °C, as in a car in the sun. Will the pressure double again?`;
    return said ? `${said} ${next}` : next;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      rig.pose(model, 0);
    },
    update(dt) {
      model.update(dt);
      press = Math.max(0, press - dt * 4);
      const s = model.seen;
      const now = (s.pressed ? 1 : 0) + (s.pumped ? 1 : 0) + (s.warmed ? 1 : 0);
      if (now > told) {
        said = `From ${Math.round(before)} to ${Math.round(model.p)} kPa.`;
        before = model.p;
        ctx.sound(model.solved ? 'right' : 'ping');
      }
      told = now;
      rig.pose(model, press);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint: () => (!model.seen.pressed ? 'Drag the green handle to the left.' : !model.seen.pumped ? 'Tap the yellow button on the CO₂ canister.' : 'Turn the red wheel clockwise.'),
    readout: () => [
      { label: 'Volume', value: `${Math.round(model.v)} cm³` },
      { label: 'CO₂', value: `${model.n.toFixed(1)} mmol` },
      { label: 'Temperature', value: `${Math.round(model.t)} °C = ${Math.round(kelvin(model.t))} K` },
      { label: 'Pressure', value: `${Math.round(model.p)} kPa` },
      { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
    ],
    controls: () => [
      { id: 'press', label: 'Press together', icon: 'left' as const, disabled: model.v <= VOLUME.least, run: () => model.setV(model.v - 10) },
      { id: 'release', label: 'Let out', icon: 'right' as const, disabled: model.v >= VOLUME.full, run: () => model.setV(model.v + 10) },
      { id: 'pump', label: 'More CO₂', icon: 'none' as const, disabled: !model.canPump, run: push },
      { id: 'warmer', label: 'Warmer', icon: 'up' as const, disabled: model.t >= TEMP.hot, run: () => model.setT(model.t + 10) },
      { id: 'cooler', label: 'Cooler', icon: 'down' as const, disabled: model.t <= TEMP.cold, run: () => model.setT(model.t - 10) },
    ],
    labels: () =>
      running
        ? [
            { id: 'gauge', position: rig.toWorld(new THREE.Vector3(GAUGE.x + 0.03, GAUGE.y + 0.12, GAUGE.z)), text: `${Math.round(model.p)} kPa` },
            { id: 'volume', position: rig.toWorld(new THREE.Vector3((TUBE.x + handleAt(model.v) - TUBE.rod) / 2, TUBE.y + 0.13, TUBE.z)), text: `${Math.round(model.v)} cm³` },
          ]
        : [],
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      if (!model.solved) rig.pose(new BottleModel(), 0);
    },
  };
}
