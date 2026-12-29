// The prize wheel station: the student spins the wheel by hand or many times at once, and watches the share of wins settle.
// Then they play rounds of ten spins and compare how many wins those gave with the binomial distribution.
import * as THREE from 'three';
import { DISC, paintWheel, type WheelRig } from '../../../world/exhibits/fair/fair-wheel';
import { spinning, winners } from '../../../world/fair/prizewheel';
import { TAU } from '../../../core/math';
import { fittedShot } from '../../arrows';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimControl, StationSim } from '../types';
import { NEED, ROUND, WHEEL, WheelModel } from './fair-wheel.model';

const WIN = winners(WHEEL.sectors, WHEEL.wins);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as WheelRig;
  const model = new WheelModel(Math.floor(Math.random() * 1e9));
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.9);
  let running = false;
  let angle = 0.2;
  let spin: { from: number; to: number; t: number; seconds: number; done(): void } | null = null;
  let shown = -1;
  let told = false;
  let result: 'win' | 'loss' | null = null;

  /** Turn the wheel until this place on it (0 to 1 clockwise from its first edge) is under the pointer. */
  const send = (at: number, way: number, seconds: number, done: () => void): void => {
    const goal = at * TAU;
    let to = angle + (((goal - angle) % TAU) + TAU) % TAU;
    if (way < 0) to -= TAU;
    spin = { from: angle, to: to + way * TAU * (seconds > 1.5 ? 4 : 2), t: 0, seconds, done };
    ctx.sound('whoosh');
  };
  const once = (way = 1): void => {
    if (spin || !model.canSpin || model.mode !== 'spins') return;
    const r = model.land(WIN);
    result = null;
    send(r.at, way, ctx.reducedMotion ? 0.4 : 2.2, () => {
      model.count(r.win);
      result = r.win ? 'win' : 'loss';
      ctx.sound(r.win ? 'ping' : 'thud');
    });
  };
  const many = (go: () => void): void => {
    if (spin) return;
    result = null;
    send(Math.random(), 1, ctx.reducedMotion ? 0.3 : 0.9, () => {
      go();
      ctx.sound('tick');
    });
  };

  // the wheel itself: turn it and let go, or tap it
  const turner = new Turner(new THREE.Vector3(), rig.front, rig.up);
  hands.add({
    object: rig.grips.wheel,
    hint: true,
    enabled: () => !spin && model.mode === 'spins' && model.canSpin,
    onGrab(ray) {
      rig.toWorld(turner.centre.set(DISC.x, DISC.y, DISC.z + 0.05));
      turner.total = 0;
      turner.grab(ray);
    },
    onDrag(ray) {
      angle += turner.drag(ray);
    },
    onRelease(meant) {
      if (meant && Math.abs(turner.total) > 0.12) once(Math.sign(turner.total));
    },
    onTap: () => once(),
  });

  const task = (): string => {
    if (model.solved) return `Most rounds gave 2 or 3 wins, but not all of them. The blue bars come close to the red dots of the binomial distribution.`;
    if (model.mode === 'rounds') return `Can you win 5 times in ten spins? Play ${NEED.rounds} rounds and compare the blue bars with the red dots.`;
    if (!model.spins) return 'Spin the wheel. Will it win?';
    if (!model.open) return `Go on to ${NEED.spins} spins. Where does the green line settle?`;
    return 'The green line settles near ¼. Now play rounds of ten spins.';
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      rig.pose(angle);
      shown = -1;
    },
    update(dt) {
      if (spin) {
        spin.t += dt;
        const k = spin.t / spin.seconds;
        const before = Math.floor((angle / TAU) * WHEEL.sectors);
        angle = spinning(spin.from, spin.to, k);
        if (k > 0.35 && Math.floor((angle / TAU) * WHEEL.sectors) !== before) ctx.sound('tick');
        if (k >= 1) {
          const { done } = spin;
          angle = ((spin.to % TAU) + TAU) % TAU;
          spin = null;
          done();
        }
      }
      rig.pose(angle);
      const now = model.spins * 2 + model.rounds * 5000 + (model.mode === 'rounds' ? 1 : 0);
      if (now !== shown) {
        shown = now;
        rig.draw(paintWheel(model));
      }
      if (model.solved && !told) {
        told = true;
        ctx.sound('right');
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint: () => (model.mode === 'spins' ? 'Turn the wheel and let go, or press Spin.' : 'Press 25 rounds a few times.'),
    readout: () => [
      model.mode === 'spins'
        ? { label: 'Wins', value: model.spins ? `${model.wins} of ${model.spins}, a share of ${model.share!.toFixed(3)}` : 'no spins yet' }
        : { label: 'Last round', value: model.last === null ? 'none yet' : `${model.last} win${model.last === 1 ? '' : 's'} in ${ROUND} spins` },
      { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
    ],
    controls(): SimControl[] {
      const busy = !!spin;
      if (model.mode === 'rounds')
        return [
          { id: 'round', label: 'One round', icon: 'none', disabled: busy || !model.canRound, run: () => many(() => model.play(1, WIN)) },
          { id: 'rounds', label: '25 rounds', icon: 'none', main: !model.solved, disabled: busy || !model.canRound, run: () => many(() => model.play(25, WIN)) },
          { id: 'back', label: 'Single spins', icon: 'none', disabled: busy, run: () => (model.mode = 'spins') },
        ];
      return [
        { id: 'spin', label: 'Spin', icon: 'none', disabled: busy || !model.canSpin, run: () => once() },
        { id: 'many', label: 'Spin 50 times', icon: 'none', main: model.spins > 0 && !model.open, disabled: busy || !model.canSpin, run: () => many(() => model.spin(50, WIN)) },
        { id: 'tens', label: 'Rounds of ten', icon: 'none', main: model.open, disabled: busy || !model.open, run: () => (model.mode = 'rounds') },
      ];
    },
    labels: () => (running && result && model.mode === 'spins' ? [{ id: 'result', position: rig.toWorld(new THREE.Vector3(DISC.x, DISC.y + DISC.r + 0.12, DISC.z + 0.1)), text: result === 'win' ? 'It wins' : 'No prize' }] : []),
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      rig.pose(0.2);
    },
  };
}
