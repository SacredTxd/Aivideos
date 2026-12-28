// The whitening station: the student makes a tooth yellow, with a cup of tea and with forty years, and then tries the
// three ways to a whiter one on it and on the porcelain crown beside it: polishing, bleaching and covering.
import * as THREE from 'three';
import { FRESH, TEETH, THINGS, type WhiteningRig } from '../../../world/exhibits/body/body-whitening';
import { fittedShot } from '../../arrows';
import { Carried, towards, wheel } from '../../bench';
import { Hands } from '../../hands';
import type { SimContext, SimControl, StationSim } from '../types';
import { NIGHTS, type Way, WhiteningModel, YEARS } from './body-whitening.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as WhiteningRig;
  const model = new WhiteningModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.88);
  let running = false;
  let t = 0;
  let tip = 0;
  /** the buttons turn the clock by themselves up to this year */
  let goal = 0;
  let stage: string = model.stage;

  const things = {} as Record<'tea' | Way, Carried>;
  things.tea = new Carried(rig, hands, {
    grip: 'tea', rest: [...THINGS.tea.rest], goal: [...THINGS.tea.goal], enabled: () => model.stage === 'tea',
    done() {
      model.tea();
      things.tea.stay(1.2);
      ctx.sound('splash');
    },
  });
  for (const way of ['polish', 'gel', 'cover'] as const)
    things[way] = new Carried(rig, hands, {
      grip: way, rest: [...THINGS[way].rest], goal: [...THINGS[way].goal], enabled: () => model.can(way),
      done() {
        model.use(way);
        things[way].stay(way === 'polish' ? 0.7 : way === 'gel' ? (model.gelOn ? NIGHTS / 5 : 0.5) : 0.1);
        ctx.sound(way === 'cover' ? 'click' : 'pop');
      },
    });
  wheel(rig, hands, {
    grip: 'clock',
    enabled: () => model.stage === 'age',
    turned(by) {
      goal = 0;
      if (by > 0) model.age((by / (Math.PI * 2)) * YEARS);
    },
    tap: () => (goal = Math.min(YEARS, model.years + 10)),
  });

  const pose = (): void => {
    rig.pose(
      { film: model.film, years: model.years, inside: model.inside, bleached: model.bleached, covered: model.covered, gelOn: model.gelOn, shade: model.shade, crown: model.crown, t },
      { tea: things.tea.at, polish: things.polish.at, gel: things.gel.at, cover: things.cover.at },
      { tip },
    );
  };
  const task = (): string => {
    if (model.gelOn) return `The gel works night after night: night ${Math.max(1, Math.ceil(model.nights))} of ${NIGHTS}. Watch the coloured molecules, and watch the crown.`;
    if (model.nudge) return model.nudge;
    switch (model.stage) {
      case 'tea':
        return 'Both teeth are clean. Pour the tea over them.';
      case 'age':
        return 'The tea leaves a brown film. Now let the years go by: turn the hand of the clock once round.';
      case 'done':
        return 'The paste took off the film, the peroxide bleached the inside, and the crown had to be covered.';
      default:
        if (model.film > 0) return model.tried.gel ? 'The inside is lighter, but the film of tea is still there. What takes it off?' : 'Now make both teeth light again. Which of the three ways takes off the brown film?';
        if (model.bleached < 0.95) return 'The film is gone and the tooth is still yellow. The colour is inside. What gets in there?';
        return 'The natural tooth is light. The crown has kept its colour, because peroxide does not change porcelain. What is left?';
    }
  };
  const step = (n: number): string => Math.round(n).toString();

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      pose();
    },
    update(dt) {
      t += dt;
      model.update(dt);
      if (goal > model.years) model.age(dt * 16);
      if (model.stage !== stage) {
        stage = model.stage;
        ctx.sound(model.solved ? 'right' : 'ping');
      }
      for (const thing of Object.values(things)) thing.update(dt);
      tip = towards(tip, things.tea.out > 0.98 ? 1.25 : 0, dt * 6);
      pose();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint: () => (model.stage === 'tea' ? 'Drag the cup over the teeth.' : model.stage === 'age' ? 'Drag the red hand of the clock round, clockwise.' : 'Drag the tube of paste, the tray of gel or the porcelain shell to the teeth.'),
    readout: () => [
      { label: 'Natural tooth', value: `shade ${step(model.shade)} of 16` },
      { label: 'Porcelain crown', value: `shade ${step(model.crown)} of 16` },
      { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
    ],
    controls(): SimControl[] {
      if (model.stage === 'tea') return [{ id: 'tea', label: 'Pour the tea', icon: 'none', disabled: things.tea.busy, run: () => things.tea.send() }];
      if (model.stage === 'age') return [{ id: 'years', label: '10 years on', icon: 'none', disabled: goal > model.years, run: () => (goal = Math.min(YEARS, Math.round(model.years / 10) * 10 + 10)) }];
      const way = (id: Way, label: string): SimControl => ({ id, label, icon: 'none', disabled: !model.can(id) || things[id].busy, run: () => things[id].send() });
      return [way('polish', 'Polish with paste'), way('gel', 'Peroxide gel'), way('cover', 'Porcelain shell')];
    },
    labels: () =>
      running
        ? [
            { id: 'natural', position: rig.toWorld(new THREE.Vector3(TEETH.x[0] - 0.05, TEETH.y - 0.13, TEETH.z + 0.08)), text: 'Natural tooth' },
            { id: 'crown', position: rig.toWorld(new THREE.Vector3(TEETH.x[1] + 0.07, TEETH.y - 0.13, TEETH.z + 0.08)), text: 'Crown' },
          ]
        : [],
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      if (!model.solved) rig.pose(FRESH, Object.fromEntries(Object.entries(THINGS).map(([k, v]) => [k, new THREE.Vector3(...v.rest)])) as Record<'tea' | Way, THREE.Vector3>, { tip: 0 });
    },
  };
}
