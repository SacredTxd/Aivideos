// Hold the depth, on the glass ballast tank of the dive platform: turn the red valve wheel to let water into the
// model's ballast tanks, push the blue pump handle down to blow it out, and keep the model between the green lines.
// The model of the forces and the points is hold-the-depth.model.ts; this file reads the hand and moves the tank.
import * as THREE from 'three';
import { ARROW, ForceArrow, fittedShot } from '../../stations/arrows';
import { Hands, Turner, alongLine } from '../../stations/hands';
import type { SimLabel } from '../../stations/sims/types';
import { localView } from '../../world/fair/views';
import { PUMP_TRAVEL, type TankRig } from '../../world/ocean/mini-sub';
import type { MiniFactory, MiniHud } from '../types';
import './hold-the-depth.css';
import { HOLD, HoldModel, newtons } from './hold-the-depth.model';

const ID = 'hold-the-depth';
/** the whole tank with the valve on its left and the pump on its right */
const view = (away: number, fov: number) => ({ position: [0, 1.6, away] as [number, number, number], target: [0, 1.42, -0.15] as [number, number, number], fov });
const WIDE = 5 / 4;
/** metres of arrow for each newton */
const SCALE = 0.0028;
const DOWN = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);

export const create: MiniFactory = (ctx, seed) => {
  const rig = ctx.world.rigs[ID] as TankRig;
  const wide = fittedShot(localView(rig.root, view(2.9, 40)), ctx.camera, 1.15);
  // a phone on its side: the task line hangs lower in the picture, so the top of the tank moves down out of its way
  const low = fittedShot(localView(rig.root, view(3.25, 40)), ctx.camera, 1.15);
  const tall = fittedShot(localView(rig.root, view(3.0, 48)), ctx.camera, 1.1);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  const top = new THREE.Vector3();
  const down = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const tag = { mine: new THREE.Vector3(), fixed: new THREE.Vector3() };
  let model: HoldModel | null = null;
  let hands: Hands | null = null;
  let arrows: { weight: ForceArrow; upthrust: ForceArrow } | null = null;
  let hiss: ReturnType<typeof ctx.voice> | null = null;
  let running = false;
  let used = { valve: false, pump: false };
  let wheel = 0;
  let wheelShown = 0;
  /** the pump's handle: how far down it is, whether a hand holds it, and where on it the hand took hold */
  let pushed = 0;
  let holding = false;
  let grip = 0;
  let dip = 0;
  let blowing = 0;
  let ended = false;
  let flash: MiniHud['flash'] = null;
  let flashLeft = 0;

  const letIn = (kg: number) => {
    used.valve = true;
    if (model?.letIn(kg)) ctx.sound('tick');
  };
  const blowOut = (kg: number) => {
    used.pump = true;
    if (model?.blowOut(kg)) blowing = 0.22;
  };
  const show = () => {
    const m = model;
    if (!m || !arrows) return;
    rig.setModel(m.drawn, m.fill);
    rig.setLines(m.middle, m.within);
    rig.modelAt(m.drawn, mid);
    mid.z += 0.12;
    arrows.weight.set(mid, DOWN, m.weight * SCALE);
    arrows.upthrust.set(mid, UP, m.upthrust * SCALE);
    // the tags stand beside the tips of their arrows
    rig.root.localToWorld(tag.fixed.set(mid.x - 0.3, mid.y + m.upthrust * SCALE - 0.12, mid.z));
    rig.root.localToWorld(tag.mine.set(mid.x + 0.3, mid.y - m.weight * SCALE - 0.02, mid.z));
  };

  return {
    get shot() {
      return (ctx.camera.aspect < WIDE ? tall : ctx.canvas.clientHeight < 480 ? low : wide).get();
    },
    start() {
      if (running) return;
      running = true;
      model = new HoldModel(seed);
      model.start();
      rig.setLive(true);
      arrows = { weight: new ForceArrow(ARROW.weight, 0.012), upthrust: new ForceArrow(ARROW.push, 0.012) };
      rig.root.add(arrows.weight.object, arrows.upthrust.object);
      hiss = ctx.voice('noise', 1900);
      rig.wheelAxis(centre, axis, zero);
      rig.pumpLine(top, down);
      const turner = new Turner(centre, axis, zero);
      // the glowing rings show what to take hold of until each has been used
      hands = new Hands({ ...ctx, done: () => used.valve && used.pump }, ctx.world.dynamic);
      hands.add({
        object: rig.wheel,
        hint: true,
        onGrab: (ray) => turner.grab(ray),
        onDrag(ray) {
          // turned either way the valve opens further, as on the station's trainer
          const d = turner.drag(ray);
          wheel += d;
          letIn((Math.abs(d) / (Math.PI * 2)) * HOLD.perTurn);
        },
      });
      hands.add({
        object: rig.pump,
        hint: true,
        onGrab(ray) {
          holding = true;
          grip = alongLine(ray, top, down) - pushed * PUMP_TRAVEL;
        },
        onDrag(ray) {
          const k = Math.min(1, Math.max(0, (alongLine(ray, top, down) - grip) / PUMP_TRAVEL));
          // only the push down blows water out; the way up fills the pump with air
          if (k > pushed) blowOut((k - pushed) * HOLD.perPush);
          pushed = k;
        },
        onRelease() {
          holding = false;
        },
      });
      hands.start();
      show();
    },
    update(dt) {
      const m = model;
      if (!running || !m) return;
      const before = m.round;
      m.step(dt);
      if (m.round !== before || (m.over && !ended)) {
        const got = m.stays[before - 1];
        flash = { tone: got >= HOLD.every / 3 ? 'right' : 'wrong', text: `Between the lines for ${got.toFixed(1)} s of ${HOLD.every} s.${m.over ? '' : ' The lines have moved.'}` };
        flashLeft = 2.6;
        ended = m.over;
      }
      flashLeft -= dt;
      const ease = (rate: number) => (ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * rate));
      wheelShown += (wheel - wheelShown) * ease(18);
      rig.setWheel(wheelShown);
      dip = Math.max(0, dip - dt * 3.5);
      if (!holding) pushed = Math.max(0, pushed - dt * 4);
      rig.setPump(Math.max(pushed, dip));
      blowing = Math.max(0, blowing - dt);
      hiss?.set(blowing > 0 ? 0.12 : 0);
      show();
      hands?.update(dt);
    },
    hud(): MiniHud {
      const m = model;
      if (!m) return { timeLeft: HOLD.seconds, score: 0, round: 1, task: '', readout: [], controls: [], labels: [], flash: null };
      const labels: SimLabel[] = running
        ? [
            { id: 'fixed', position: tag.fixed, text: newtons(m.upthrust), sub: 'upthrust' },
            { id: 'mine', position: tag.mine, text: newtons(m.weight), sub: 'weight' },
          ]
        : [];
      const moves = m.movesIn;
      return {
        timeLeft: m.timeLeft,
        score: m.score,
        round: m.round,
        task: 'Keep the submarine between the green lines. Let water in to sink, pump it out to rise.',
        readout: [
          { label: 'Your ballast', value: `${m.ballast.toFixed(2)} kg` },
          { label: 'Lines move in', value: moves === null ? 'no more' : `${Math.ceil(moves)} s` },
        ],
        controls: [
          {
            id: 'in',
            label: 'Water in',
            icon: 'down',
            repeat: true,
            keys: ['ArrowDown', 'KeyS', 'ArrowLeft', 'KeyA'],
            disabled: m.ballast >= HOLD.full,
            run() {
              wheel += (HOLD.click / HOLD.perTurn) * Math.PI * 2;
              letIn(HOLD.click);
            },
          },
          {
            id: 'out',
            label: 'Pump',
            icon: 'up',
            repeat: true,
            keys: ['ArrowUp', 'KeyW', 'ArrowRight', 'KeyD'],
            disabled: m.ballast <= 0,
            run() {
              dip = 1;
              blowOut(HOLD.click);
            },
          },
        ],
        labels,
        flash: flashLeft > 0 ? flash : null,
      };
    },
    get over() {
      return !!model?.over && flashLeft <= 0;
    },
    get score() {
      return model?.score ?? 0;
    },
    stop() {
      if (!running) return;
      running = false;
      hands?.dispose();
      hands = null;
      arrows?.weight.dispose();
      arrows?.upthrust.dispose();
      arrows = null;
      hiss?.stop();
      hiss = null;
      used = { valve: false, pump: false };
      rig.setWheel(0);
      rig.setPump(0);
      rig.setLive(false);
    },
  };
};
