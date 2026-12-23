// Moon landing: the player slides the thrust lever by hand and brings the model lander down in the Moon yard at
// the Launch pad, three times. The up and down buttons and arrow keys move the lever too. The model
// (moon-landing.model.ts) holds the motion and the score. This file moves the lander, draws the two forces on it
// (weight and thrust, to one scale) and shows how the speed changes.
import * as THREE from 'three';
import { ARROW, fittedShot, ForceArrow } from '../../stations/arrows';
import { alongLine, Hands } from '../../stations/hands';
import type { MoonRig } from '../../world/rocket/moon';
import type { MiniFactory, MiniHud } from '../types';
import { LANDER, LANDINGS, MoonLandingModel, WEIGHT, type Phase } from './moon-landing.model';
import './moon-landing.css';

/** metres of arrow for one newton */
const ARROW_SCALE = 0.55 / WEIGHT;
const WIDE = 5 / 4;
const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);

export const create: MiniFactory = (ctx) => {
  const rig = ctx.world.rigs['moon-landing'] as MoonRig;
  rig.root.updateWorldMatrix(true, false);
  const view = (x: number, camera: number, target: number, distance: number, fov: number) => ({
    position: rig.root.localToWorld(new THREE.Vector3(x, camera, distance)),
    target: rig.root.localToWorld(new THREE.Vector3(x, target, 0)),
    fov,
  });
  // on a wide window the dock stands at the left, on a tall one it lies along the bottom
  const wide = fittedShot(view(0, 2.4, 1.7, 7.4, 45), ctx.camera, 5.2);
  const tall = fittedShot(view(0, 3.1, 1.9, 13.5, 45), ctx.camera, 2.75);
  let model = new MoonLandingModel();
  let hands: Hands | null = null;
  let weight: ForceArrow | null = null;
  let push: ForceArrow | null = null;
  let roar: ReturnType<typeof ctx.voice> | null = null;
  let heard: Phase = 'ready';
  let used = false;
  let grab = 0;
  let shown = 0;
  let beep = 0;
  const origin = new THREE.Vector3();
  const at = new THREE.Vector3();
  const tags = { weight: new THREE.Vector3(), thrust: new THREE.Vector3() };

  const pose = (dt: number) => {
    rig.setHeight(model.height);
    rig.setPlume(model.thrust / LANDER.thrust);
    const goal = model.lever / LANDER.thrust;
    shown += (goal - shown) * (1 - Math.exp(-dt * 22));
    rig.setLever(shown);
    const y = rig.yOf(model.height) + rig.body;
    const flying = model.phase === 'ready' || model.phase === 'flying';
    weight?.set(at.set(0, y, 0.32), DOWN, flying ? WEIGHT * ARROW_SCALE : 0);
    push?.set(at.set(0, y, 0.32), UP, flying ? (model.phase === 'flying' ? model.thrust : model.lever) * ARROW_SCALE : 0);
  };

  return {
    get shot() {
      return (ctx.camera.aspect >= WIDE ? wide : tall).get();
    },
    start() {
      model = new MoonLandingModel();
      heard = 'ready';
      shown = 0;
      weight = new ForceArrow(ARROW.weight, 0.022);
      push = new ForceArrow(ARROW.push, 0.022);
      rig.root.add(weight.object, push.object);
      hands = new Hands({ ...ctx, done: () => used }, ctx.world.dynamic);
      hands.add({
        object: rig.knob,
        hint: true,
        enabled: () => model.phase === 'ready' || model.phase === 'flying',
        onGrab(ray) {
          used = true;
          rig.root.localToWorld(origin.copy(rig.knob.position));
          grab = alongLine(ray, origin, UP) - (model.lever / LANDER.thrust) * rig.travel;
        },
        onDrag(ray) {
          model.setLever(((alongLine(ray, origin, UP) - grab) / rig.travel) * LANDER.thrust);
        },
      });
      hands.start();
      roar = ctx.voice('noise', 420);
      pose(1);
    },
    update(dt) {
      model.step(dt);
      if (model.phase !== heard) {
        heard = model.phase;
        if (heard === 'landed') {
          ctx.sound('thud');
          ctx.sound('right');
        } else if (heard === 'crashed') {
          ctx.sound('thud');
          ctx.sound('wrong');
        } else if (heard === 'flying') ctx.sound('whoosh');
      }
      // a tick that quickens as the ground comes nearer
      if (model.phase === 'flying' && model.height < 15) {
        beep -= dt;
        if (beep <= 0) {
          beep = 0.12 + model.height * 0.05;
          ctx.sound('tick');
        }
      }
      roar?.set((model.thrust / LANDER.thrust) * 0.22, 260 + (model.thrust / LANDER.thrust) * 500);
      pose(dt);
      hands?.update(dt);
    },
    hud(): MiniHud {
      const m = model;
      const l = m.landing;
      const last = m.last;
      const ended = m.phase === 'landed' || m.phase === 'crashed';
      const speed = Math.abs(m.speed) < 0.05 ? 'at rest' : `${Math.abs(m.speed).toFixed(1)} m/s ${m.speed > 0 ? 'down' : 'up'}`;
      const task = m.over
        ? 'Three landings done.'
        : m.phase === 'ready'
          ? `From ${l.height} m, ${l.speed ? `already falling at ${l.speed} m/s` : 'starting at rest'}. Start the descent when you are ready.`
          : ended
            ? 'Touch-down.'
            : m.fuel <= 0
              ? 'The fuel has run out: only the weight acts now.'
              : Math.abs(m.resultant) < 1
                ? 'Thrust equals weight: the speed stays the same.'
                : m.resultant < 0
                  ? m.speed < -0.05
                    ? 'Thrust is less than the weight: the climb is slowing.'
                    : 'Thrust is less than the weight: the lander speeds up.'
                  : m.speed > 0.05
                    ? 'Thrust is greater than the weight: the lander slows down.'
                    : 'Thrust is greater than the weight: the lander climbs.';
      const labels = [];
      if (!ended && !m.over) {
        const y = rig.yOf(m.height) + rig.body;
        const force = m.phase === 'flying' ? m.thrust : m.lever;
        rig.root.localToWorld(tags.weight.set(1.05, y - 0.42, 0.32));
        rig.root.localToWorld(tags.thrust.set(1.05, y + 0.12, 0.32));
        labels.push({ id: 'weight', position: tags.weight, text: `${WEIGHT} N`, sub: 'weight' }, { id: 'thrust', position: tags.thrust, text: `${Math.round(force / 10) * 10} N`, sub: 'thrust' });
      }
      return {
        timeLeft: null,
        progress: Math.min(1, (m.round + (ended ? 1 : m.phase === 'flying' ? 1 - m.height / l.height : 0)) / LANDINGS.length),
        score: m.score,
        round: Math.min(m.round, LANDINGS.length - 1) + 1,
        task,
        readout: [
          { label: 'Height', value: `${m.height < 10 ? m.height.toFixed(1) : Math.round(m.height)} m` },
          { label: 'Speed', value: ended && last ? `${last.speed.toFixed(1)} m/s at touch-down` : speed, tone: m.phase === 'flying' && Math.abs(m.speed) <= LANDER.safe ? 'ok' : 'plain' },
          { label: 'Resultant force', value: m.phase !== 'flying' ? '0 N' : Math.abs(m.resultant) < 1 ? '0 N' : `${Math.round(Math.abs(m.resultant) / 10) * 10} N ${m.resultant > 0 ? 'up' : 'down'}` },
          { label: 'Fuel left', value: `${Math.round((m.fuel / l.fuel) * 100)} %` },
        ],
        controls: [
          { id: 'less', label: 'Less thrust', icon: 'down', repeat: true, keys: ['ArrowDown', 'KeyS'], disabled: ended || m.over || m.lever <= 0, run: () => m.nudge(-1) },
          { id: 'go', label: 'Start the descent', main: true, disabled: !m.canGo, run: () => void m.go() },
          { id: 'more', label: 'More thrust', icon: 'up', repeat: true, keys: ['ArrowUp', 'KeyW'], disabled: ended || m.over || m.lever >= LANDER.thrust, run: () => m.nudge(1) },
        ],
        labels,
        flash:
          ended && last
            ? last.safe
              ? { tone: 'right', text: `Down at ${last.speed.toFixed(1)} m/s with ${Math.round((last.fuel / l.fuel) * 100)} % of the fuel left. +${last.points} points` }
              : { tone: 'wrong', text: `Hit the ground at ${last.speed.toFixed(1)} m/s. The limit is ${LANDER.safe} m/s.` }
            : null,
      };
    },
    get over() {
      return model.over;
    },
    get score() {
      return model.score;
    },
    stop() {
      roar?.stop();
      roar = null;
      hands?.dispose();
      hands = null;
      weight?.dispose();
      push?.dispose();
      weight = push = null;
      rig.setHeight(0);
      rig.setPlume(0);
      rig.setLever(0);
    },
  };
};
