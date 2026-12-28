// The fluoride station: the student brushes one of two teeth with fluoride toothpaste, then turns the acid wheel and
// reads off at which pH each of them begins to dissolve. With the acid washed away again the minerals come back.
import * as THREE from 'three';
import { BEAKER, BRUSH, type FluorideRig } from '../../../world/exhibits/body/body-fluoride';
import { fittedShot } from '../../arrows';
import { Carried, wheel } from '../../bench';
import { Hands } from '../../hands';
import type { SimContext, StationSim } from '../types';
import { CRITICAL, FluorideModel, PH } from './body-fluoride.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FluorideRig;
  const model = new FluorideModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.88);
  const top = new THREE.Vector3();
  let running = false;
  let t = 0;
  let told = 0;

  const brush = new Carried(rig, hands, {
    grip: 'brush',
    rest: [...BRUSH.rest],
    goal: [...BRUSH.goal],
    enabled: () => model.canBrush,
    done() {
      model.brush();
      brush.stay(1.1);
      ctx.sound('hiss');
    },
  });
  // once round is the whole scale, from pH 7 to pH 4
  wheel(rig, hands, { grip: 'wheel', enabled: () => true, turned: (by) => model.setPh(model.ph - (by / (Math.PI * 2)) * (PH.neutral - PH.lowest)) });

  const task = (): string => {
    if (model.solved) return `Without fluoride the enamel began to dissolve below pH ${CRITICAL.plain}, with fluoride only below pH ${CRITICAL.fluoride}.`;
    if (!model.fluoride) return model.found[0] === null ? 'Brush the right-hand tooth with fluoride toothpaste.' : 'Both teeth dissolve alike. Wash the acid away, then brush the right-hand tooth with fluoride toothpaste.';
    if (model.found[0] === null) return 'Turn the red wheel to let in acid, a little at a time. Which tooth begins to dissolve first?';
    if (model.found[1] === null) return 'The tooth without fluoride is dissolving. Turn further: when does the other one begin?';
    return 'Now both are losing minerals. Turn the wheel back and see what comes back.';
  };
  const show = (): void => rig.pose({ ph: model.ph, fluoride: model.fluoride, mineral: model.mineral, dissolving: [model.dissolving(0), model.dissolving(1)], t }, brush.at);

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
      t += dt;
      model.update(dt);
      const now = (model.found[0] ? 1 : 0) + (model.found[1] ? 1 : 0) + (model.solved ? 1 : 0);
      if (now > told) ctx.sound(model.solved ? 'right' : 'ping');
      told = now;
      brush.update(dt);
      show();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint: () => (model.fluoride ? 'Turn the red wheel clockwise for more acid, and back again for less.' : 'Drag the toothbrush to the right-hand tooth.'),
    readout: () => [
      { label: 'The liquid', value: `pH ${model.ph.toFixed(1)}` },
      { label: 'Without fluoride', value: model.found[0] === null ? 'no loss seen yet' : `dissolves below pH ${model.found[0]}` },
      { label: 'With fluoride', value: !model.fluoride ? 'not brushed yet' : model.found[1] === null ? 'no loss seen yet' : `dissolves below pH ${model.found[1]}` },
      { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
    ],
    controls: () => [
      { id: 'brush', label: 'Brush with fluoride', icon: 'none' as const, disabled: !model.canBrush || brush.busy, run: () => brush.send() },
      { id: 'more', label: 'More acid', icon: 'down' as const, disabled: model.ph <= PH.lowest, run: () => model.turn(-1) },
      { id: 'less', label: 'Less acid', icon: 'up' as const, disabled: model.ph >= PH.neutral, run: () => model.turn(1) },
    ],
    labels: () =>
      running
        ? ([0, 1] as const).map((i) => ({
            id: `tooth-${i}`,
            position: rig.toWorld(top.set(BEAKER.x[i], BEAKER.y + BEAKER.high + 0.02, BEAKER.z).clone()),
            text: i === 0 ? 'No fluoride' : model.fluoride ? 'Fluoride' : 'Brush this one',
            ...(model.dissolving(i) ? { sub: 'losing minerals' } : {}),
          }))
        : [],
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      if (!model.solved) rig.pose({ ph: PH.neutral, fluoride: false, mineral: [100, 100], dissolving: [false, false], t: 0 }, new THREE.Vector3(...BRUSH.rest));
    },
  };
}
