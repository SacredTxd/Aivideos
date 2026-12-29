// The burger station: the student builds burgers until one tray is empty, names the limiting ingredient, and then gives a
// propane flame just as much oxygen as it needs.
import * as THREE from 'three';
import { type BurgerRig, RING, SHELF, SPATULA, TRAYS, TURN, view } from '../../../world/exhibits/fair/fair-burger';
import { fittedShot } from '../../arrows';
import { Carried, wheel } from '../../bench';
import { Hands } from '../../hands';
import type { SimContext, StationSim } from '../types';
import { AIR, BurgerModel, FUEL, type Item, ITEMS, STOCK } from './fair-burger.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as BurgerRig;
  const model = new BurgerModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.88);
  let running = false;
  let time = 0;
  let building = 1;
  let told = false;

  const spatula = new Carried(rig, hands, {
    grip: 'spatula',
    rest: [...SPATULA.rest],
    goal: [...SPATULA.goal],
    near: 0.2,
    enabled: () => model.canMake,
    done() {
      model.make();
      building = 0;
      spatula.stay(0.35);
      ctx.sound('pop');
    },
  });
  const pick = (item: Item): void => {
    if (!model.canPick) return;
    ctx.sound(model.pick(item) ? 'ping' : 'wrong');
  };
  for (const item of ITEMS) hands.add({ object: rig.grips[item], hint: true, enabled: () => model.canPick, onTap: () => pick(item) });
  // the whole scale is three quarters of a turn, so that the wheel shows by itself how far it is open
  wheel(rig, hands, { grip: 'wheel', enabled: () => model.grilling, turned: (by) => model.setOxygen(model.oxygen + (by / (Math.PI * 2)) * TURN) });

  const task = (): string => {
    if (model.solved) return `${FUEL.toFixed(2)} mol of propane needs exactly 2.50 mol of oxygen. The numbers in front of the formulas are a recipe in moles.`;
    if (model.canMake) return model.made ? 'Make burgers until you cannot make another one.' : 'Drag the spatula to the shelf to build a burger. How many can you make?';
    if (!model.grilling) return model.nudge || `Only ${model.made} burgers. Tap the tray that stopped you: the limiting ingredient.`;
    const a = model.after;
    return a.limit === 'oxygen' ? 'Now the grill. The yellow flame has too little oxygen, and propane escapes unburnt. Turn the blue wheel to let in more air.' : a.limit === 'propane' ? 'The propane is used up, and oxygen is left over. That is too much air. Turn the blue wheel back until nothing is left over.' : 'Nothing is left over on either side.';
  };
  const show = (): void => rig.pose(view(model, building, time), spatula.at);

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
      building = Math.min(1, building + dt / 0.9);
      model.update(dt);
      if (model.solved && !told) {
        told = true;
        ctx.sound('right');
      }
      spatula.update(dt);
      // the hand finds the spatula at its blade and its handle
      rig.grip('spatula', spatula.at.x + 0.08, spatula.at.y, spatula.at.z);
      show();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint: () => (model.canMake ? 'Drag the spatula up to the shelf.' : !model.grilling ? 'Tap the tray that is empty.' : model.after.limit === 'oxygen' ? 'Turn the blue wheel clockwise for more air.' : model.after.limit === 'propane' ? 'Turn the blue wheel back, anticlockwise, for less air.' : 'Just right. Hold it there for a moment.'),
    readout: () => [
      ...(model.grilling
        ? [
            { label: 'Propane', value: `${FUEL.toFixed(2)} mol, ${model.after.propane.toFixed(2)} left over` },
            { label: 'Oxygen', value: `${model.mol.toFixed(2)} mol, ${model.after.oxygen.toFixed(2)} left over` },
          ]
        : [
            { label: 'Burgers', value: `${model.made}` },
            { label: 'Left', value: `${model.left('buns')} of ${STOCK.buns} halves, ${model.left('patties')} of ${STOCK.patties} patties, ${model.left('cheese')} of ${STOCK.cheese} slices` },
          ]),
      { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
    ],
    controls: () =>
      model.grilling
        ? [
            { id: 'more', label: 'More air', icon: 'up' as const, disabled: model.oxygen >= AIR.most, run: () => model.turn(1) },
            { id: 'less', label: 'Less air', icon: 'down' as const, disabled: model.oxygen <= AIR.least, run: () => model.turn(-1) },
          ]
        : model.canMake
          ? [{ id: 'make', label: 'Make a burger', icon: 'none' as const, disabled: spatula.busy, run: () => spatula.send() }]
          : ITEMS.map((item) => ({ id: item, label: TRAYS[item].name, icon: 'none' as const, run: () => pick(item) })),
    labels: () =>
      running
        ? model.grilling
          ? [{ id: 'flame', position: rig.toWorld(new THREE.Vector3(RING.x, 1.33, RING.z)), text: `${model.mol.toFixed(2)} mol O₂`, sub: model.after.limit === 'oxygen' ? 'too little' : model.after.limit === 'propane' ? 'too much' : 'just right' }]
          : [{ id: 'made', position: rig.toWorld(new THREE.Vector3(SHELF.x, SHELF.y + 0.24, SHELF.z)), text: model.made === 1 ? '1 burger' : `${model.made} burgers` }]
        : [],
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      if (!model.solved) rig.pose(view(new BurgerModel(), 1, 0), new THREE.Vector3(...SPATULA.rest));
    },
  };
}
