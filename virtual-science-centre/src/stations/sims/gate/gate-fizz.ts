// The fizz station: the student opens a bottle of cola, drops a marble, ice and salt into fresh bottles and compares the
// curves, then warms the last one. What sets the pace and what decides how much gas can stay are told apart.
import * as THREE from 'three';
import { BOTTLE, CAP, DROPS, type Dropped, type FizzRig, SEALED } from '../../../world/exhibits/gate/gate-fizz';
import { fittedShot } from '../../arrows';
import { Carried, towards, wheel } from '../../bench';
import { Hands } from '../../hands';
import type { SimContext, StationSim } from '../types';
import { FizzModel, holds, TEMP } from './gate-fizz.model';

const NAMES: Record<Dropped, string> = { marble: 'the marble', ice: 'the ice', salt: 'the salt' };

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FizzRig;
  const model = new FizzModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.88);
  let running = false;
  let time = 0;
  let tip = 0;
  let told = 0;

  const cap = new Carried(rig, hands, {
    grip: 'cap',
    lift: 0.06,
    rest: [...CAP.rest],
    goal: [...CAP.goal],
    near: 0.2,
    enabled: () => !model.opened,
    done() {
      model.open();
      cap.stay(1e9);
      ctx.sound('hiss');
    },
  });
  const drops = Object.fromEntries(
    (Object.keys(DROPS) as Dropped[]).map((k) => {
      const c: Carried = new Carried(rig, hands, {
        grip: k,
        rest: [...DROPS[k].rest],
        goal: [...DROPS[k].goal],
        enabled: () => model.canDrop,
        done() {
          model.drop(k);
          c.stay(k === 'salt' ? 0.7 : 0.02);
          ctx.sound(k === 'marble' ? 'splash' : 'hiss');
        },
      });
      return [k, c];
    }),
  ) as Record<Dropped, Carried>;
  wheel(rig, hands, { grip: 'wheel', enabled: () => model.canWarm, turned: (by) => model.setT(model.t + (by / (Math.PI * 2)) * 30) });

  const left = (): Dropped[] => (Object.keys(DROPS) as Dropped[]).filter((k) => !model.tried(k));
  const task = (): string => {
    if (model.solved) return `Rough surfaces only set the pace. Pressure and temperature decide how much stays: ${holds(TEMP.room).toFixed(1)} g/L at 20 °C, ${holds(TEMP.asked).toFixed(1)} g/L at 35 °C.`;
    if (!model.opened) return 'The sealed bottle is in balance. Take off the cap.';
    if (model.watching) return model.thing === 'none' ? 'The gas over the cola hissed out. Now the cola holds far too much gas, and yet it stays almost calm.' : `Watch the curve of the bottle with ${NAMES[model.thing as Dropped]}.`;
    const l = left();
    if (l.length) return `Now drop in ${l.length > 1 ? `${l.slice(0, -1).map((k) => NAMES[k]).join(', ')} and ${NAMES[l[l.length - 1]]}, one after the other` : NAMES[l[0]]}. You get a fresh bottle each time.`;
    return 'All the curves fall towards the same green line. Turn the red wheel to 35 °C: what happens to the line?';
  };
  const show = (): void => rig.pose({ opened: model.opened, thing: model.thing, clock: model.clock, dissolved: model.dissolved, t: model.t, pressure: model.pressure, limit: model.limit, rate: model.rate, curves: model.curves, time }, cap.at, { marble: drops.marble.at, ice: drops.ice.at, salt: drops.salt.at }, tip);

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
      model.update(dt);
      const now = (model.allTried ? 1 : 0) + (model.solved ? 1 : 0);
      if (now > told) ctx.sound(model.solved ? 'right' : 'ping');
      told = now;
      cap.update(dt);
      for (const d of Object.values(drops)) d.update(dt);
      tip = towards(tip, drops.salt.busy && drops.salt.out > 0.97 ? -1.2 : 0, dt * 5);
      show();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint: () => (!model.opened ? 'Drag the red cap up to its hook.' : model.canWarm ? 'Turn the red wheel clockwise to warm the bottle.' : 'Drag the marble, the ice or the salt to the mouth of the bottle.'),
    readout: () => [
      { label: 'Over the cola', value: model.opened ? 'open to the air, about 1 bar' : `CO₂ at ${model.pressure.toFixed(1)} bar` },
      { label: 'Still dissolved', value: `${model.dissolved.toFixed(1)} g of CO₂ in each litre` },
      { label: 'Can stay', value: `${(model.limit * model.pressure).toFixed(1)} g in each litre at ${Math.round(model.t)} °C` },
      { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
    ],
    controls: () => [
      ...(model.opened ? [] : [{ id: 'open', label: 'Open the bottle', icon: 'none' as const, disabled: cap.busy, run: () => cap.send() }]),
      ...(Object.keys(DROPS) as Dropped[]).map((k) => ({ id: k, label: k === 'marble' ? 'Marble' : k === 'ice' ? 'Ice' : 'Salt', icon: 'none' as const, disabled: !model.canDrop || Object.values(drops).some((d) => d.busy), run: () => drops[k].send() })),
      { id: 'warmer', label: 'Warmer', icon: 'up' as const, disabled: !model.canWarm || model.t >= TEMP.hot, run: () => model.turn(1) },
      { id: 'cooler', label: 'Cooler', icon: 'down' as const, disabled: !model.canWarm || model.t <= TEMP.cold, run: () => model.turn(-1) },
    ],
    labels: () =>
      running
        ? [
            model.opened
              ? { id: 'bottle', position: rig.toWorld(new THREE.Vector3(BOTTLE.x + 0.23, 1.22, BOTTLE.z)), text: model.thing === 'none' ? 'Only opened' : `With ${NAMES[model.thing]}`, sub: `${Math.round(model.t)} °C` }
              : { id: 'gauge', position: rig.toWorld(new THREE.Vector3(CAP.rest[0] + 0.2, CAP.rest[1] + 0.12, CAP.rest[2])), text: `${model.pressure.toFixed(1)} bar` },
          ]
        : [],
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      if (!model.solved) rig.pose(SEALED, new THREE.Vector3(...CAP.rest), { marble: new THREE.Vector3(...DROPS.marble.rest), ice: new THREE.Vector3(...DROPS.ice.rest), salt: new THREE.Vector3(...DROPS.salt.rest) }, 0);
    },
  };
}
