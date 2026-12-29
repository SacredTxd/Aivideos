// The bomb calorimeter: pellet in, oxygen in, bomb into the water, spark. The student reads the rise in temperature,
// then weighs a whole burger, and the sum gives its energy.
import * as THREE from 'three';
import { BOMB, type BombRig, BUCKET, DISH, FRESH, SCALE, WHOLE } from '../../../world/exhibits/fair/fair-bomb';
import { fittedShot } from '../../arrows';
import { Carried, towards } from '../../bench';
import { Hands } from '../../hands';
import type { SimContext, StationSim } from '../types';
import { BombModel, BURGER, PER_GRAM, RISE, wholeKcal } from './fair-bomb.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as BombRig;
  const model = new BombModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.88);
  const press = { fill: 0, spark: 0 };
  let running = false;
  let time = 0;
  let down = 0;
  let told = 0;

  const pellet = new Carried(rig, hands, {
    grip: 'pellet',
    rest: [...DISH.rest],
    goal: [...DISH.goal],
    enabled: () => model.canLoad,
    done() {
      model.load();
      ctx.sound('tick');
    },
  });
  const bomb = new Carried(rig, hands, {
    grip: 'bomb',
    lift: 0.11,
    rest: [...BOMB.rest],
    goal: [...BOMB.goal],
    near: 0.2,
    enabled: () => model.canLower,
    done() {
      model.lower();
      down = 0;
      ctx.sound('splash');
    },
  });
  const whole = new Carried(rig, hands, {
    grip: 'whole',
    lift: 0.05,
    rest: [...WHOLE.rest],
    goal: [...WHOLE.goal],
    near: 0.09,
    enabled: () => model.canWeigh,
    done() {
      model.weigh();
      whole.stay(1e9);
      ctx.sound('thud');
    },
  });
  const fill = (): void => {
    if (!model.fill()) return;
    press.fill = 1;
    ctx.sound('hiss');
  };
  const fire = (): void => {
    if (!model.canFire || down < 1) return;
    model.fire();
    press.spark = 1;
    ctx.sound('thud');
  };
  hands.add({ object: rig.grips.fill, hint: true, enabled: () => model.canFill, onTap: fill });
  hands.add({ object: rig.grips.spark, hint: true, enabled: () => model.canFire && down >= 1, onTap: fire });

  const task = (): string => {
    if (model.solved) return `The whole burger gives ${Math.round(wholeKcal)} kcal when it is burnt. The body gets less, about ${BURGER.label} kcal, because it does not burn everything.`;
    if (model.measured) return `The temperature rose by ${RISE.toFixed(2)} °C, so one gram gave ${PER_GRAM} kJ. Now put the whole burger on the balance.`;
    if (model.fired) return 'The heat goes into the water. Wait until the thermometer comes to rest.';
    if (model.lowered) return 'Light the pellet with the red button.';
    if (model.pellet) return model.oxygen ? 'Lift the closed bomb into the water.' : 'Let in oxygen with the yellow button, so that everything can burn.';
    return `${model.nudge ? `${model.nudge} ` : ''}Put the pellet into the steel bomb.`;
  };
  const show = (): void => rig.pose({ pellet: model.pellet, oxygen: model.oxygen, lowered: model.lowered, down, fired: model.fired, clock: model.clock, t: model.t, measured: model.measured, weighed: model.weighed, time }, { pellet: pellet.at, bomb: bomb.at, whole: whole.at }, press);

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
      // the bomb stays over the bucket, or in it, until the run is over
      if (model.lowered) {
        bomb.stay(0.05);
        down = towards(down, 1, dt / 0.8);
      }
      press.fill = Math.max(0, press.fill - dt * 3);
      press.spark = Math.max(0, press.spark - dt * 3);
      const now = (model.measured ? 1 : 0) + (model.solved ? 1 : 0);
      if (now > told) ctx.sound(model.solved ? 'right' : 'ping');
      told = now;
      for (const x of [pellet, bomb, whole]) x.update(dt);
      show();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint: () => (model.canLoad ? 'Drag the brown pellet to the steel bomb.' : model.canFill ? 'Tap the yellow button on the oxygen cylinder.' : model.canLower ? 'Drag the bomb over the bucket.' : model.canFire ? 'Tap the red button.' : 'Drag the burger onto the balance.'),
    readout: () => [
      { label: 'The bomb', value: !model.pellet ? 'empty' : model.oxygen ? 'pellet and oxygen at 30 bar' : 'pellet, no oxygen added' },
      { label: 'The water', value: `${model.t.toFixed(2)} °C` },
      ...(model.measured ? [{ label: 'One gram gave', value: `${PER_GRAM} kJ` }] : []),
      { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
    ],
    controls: () => [
      { id: 'pellet', label: 'Pellet in', icon: 'none' as const, disabled: !model.canLoad || pellet.busy, run: () => pellet.send() },
      { id: 'oxygen', label: 'Oxygen in', icon: 'none' as const, disabled: !model.canFill, run: fill },
      { id: 'lower', label: 'Into the water', icon: 'none' as const, disabled: !model.canLower || bomb.busy, run: () => bomb.send() },
      { id: 'fire', label: 'Spark', icon: 'none' as const, disabled: !model.canFire || down < 1, run: fire },
      { id: 'weigh', label: 'Weigh the burger', icon: 'none' as const, disabled: !model.canWeigh || whole.busy, run: () => whole.send() },
    ],
    labels: () =>
      running
        ? [
            { id: 'water', position: rig.toWorld(new THREE.Vector3(BUCKET.x + 0.06, 1.44, BUCKET.z)), text: `${model.t.toFixed(2)} °C` },
            ...(model.weighed ? [{ id: 'mass', position: rig.toWorld(new THREE.Vector3(SCALE.x, SCALE.y + 0.16, SCALE.z)), text: `${BURGER.mass} g` }] : []),
          ]
        : [],
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      if (!model.solved) rig.pose(FRESH, { pellet: new THREE.Vector3(...DISH.rest), bomb: new THREE.Vector3(...BOMB.rest), whole: new THREE.Vector3(...WHOLE.rest) }, { fill: 0, spark: 0 });
    },
  };
}
