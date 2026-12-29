// Into space: the student presses the launch button, rides the rocket up, floats out of the capsule, lets go of a ball that
// stays beside them, and then moves away from the Earth to see how its gravitational field gets weaker. The model
// (rocket-gravity.model.ts) holds the numbers, world/rocket/space.ts the pictures.
import * as THREE from 'three';
import type { CameraShot } from '../../../core/types';
import { smooth } from '../../../core/math';
import { h } from '../../../ui/dom';
import type { GravityRig } from '../../../world/exhibits/rocket/rocket-gravity';
import { Launch, NORTH, SPACE_RIG, towards, type SpaceRig } from '../../../world/rocket/space';
import { ARROW, fittedShot, ForceArrow } from '../../arrows';
import { Hands } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { EARTH, FAR, FINDS, GravityModel, GROUND, MASS, NEAR, field, tellField, tellForce, tellKm } from './rocket-gravity.model';
import './rocket-gravity.css';

/** metres of arrow for the student's weight on the ground */
const ARROW_LONG = 1.75;
const HALF_WIDTH = 1.75;
const INK = '#14213a';

/** The graph of field strength against distance, with the places found so far and the student's own. */
function drawGraph(canvas: HTMLCanvasElement, m: GravityModel, shown: number): void {
  const w = canvas.clientWidth || 320;
  const hh = canvas.clientHeight || 120;
  const k = Math.min(2, globalThis.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(hh * k)) {
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(hh * k);
  }
  const c = canvas.getContext('2d')!;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.clearRect(0, 0, w, hh);
  const [left, right, top, bottom] = [30, w - 8, 16, hh - 26];
  const X = (x: number): number => left + (x / FAR) * (right - left);
  const Y = (g: number): number => bottom - (g / 10) * (bottom - top);
  c.font = '600 11px system-ui, sans-serif';
  c.fillStyle = INK;
  c.strokeStyle = 'rgba(20,33,58,0.14)';
  c.lineWidth = 1;
  c.textBaseline = 'middle';
  for (const g of [0, 5, 10]) {
    c.textAlign = 'right';
    c.fillText(String(g), left - 5, Y(g));
    c.beginPath();
    c.moveTo(left, Y(g));
    c.lineTo(right, Y(g));
    c.stroke();
  }
  c.textAlign = 'left';
  c.fillText('g / N kg⁻¹', left + 4, 7);
  c.textAlign = 'center';
  for (let x = 1; x < FAR; x++) c.fillText(String(x), X(x), bottom + 9);
  c.textAlign = 'right';
  c.fillText('distance from the centre / Earth radii', right, hh - 5);
  // the Earth itself, from the centre to the ground
  c.fillStyle = '#9cc7e8';
  c.fillRect(X(0), top, X(1) - X(0), bottom - top);
  c.fillStyle = INK;
  c.save();
  c.translate(X(0.5), (top + bottom) / 2);
  c.textAlign = 'center';
  if (X(1) - X(0) > 34) c.fillText('Earth', 0, 0);
  c.restore();
  c.strokeStyle = '#0b6f8c';
  c.lineWidth = 2.5;
  c.beginPath();
  for (let x = 1; x <= FAR + 1e-6; x += 0.05) {
    if (x > shown) break;
    if (x === 1) c.moveTo(X(x), Y(field(x)));
    else c.lineTo(X(x), Y(field(x)));
  }
  c.stroke();
  const dot = (x: number, colour: string, r: number): void => {
    c.fillStyle = colour;
    c.beginPath();
    c.arc(X(x), Y(field(x)), r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.5;
    c.stroke();
  };
  FINDS.forEach((f, i) => m.found[i] && dot(f.at, '#1d8a4f', 5));
  dot(m.at, '#b5451b', 6.5);
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as GravityRig;
  const space = ctx.world.rigs[SPACE_RIG] as SpaceRig;
  const model = new GravityModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const home = fittedShot(ctx.shot, ctx.camera, HALF_WIDTH);
  // one shot object for the whole trip: the camera keeps reading it
  const shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 50 };
  let launch: Launch | null = null;
  let away = false;
  let pressed = 0;
  /** where the picture is, on its way to where the model is */
  let at = NEAR;
  /** the furthest the student has been: the graph is drawn as far as that */
  let far = NEAR;
  let since = 0;
  let clock = 0;
  const dir = new THREE.Vector3();
  const from = new THREE.Vector3();
  const drop = new THREE.Vector3();
  const tags = { you: new THREE.Vector3(), ball: new THREE.Vector3() };
  const mine = new ForceArrow(ARROW.weight, 0.028);

  /* ---- the graph and its slider, in the panel ---- */
  const canvas = h('canvas', { class: 'rg-graph', attrs: { role: 'img', 'aria-label': 'Graph of gravitational field strength against distance from the centre of the Earth. It falls steeply at first, then more and more slowly.' } });
  const slider = h('input', { class: 'rg-slide', attrs: { type: 'range', min: String(NEAR), max: String(FAR), step: '0.01', 'aria-label': 'Distance from the centre of the Earth, in Earth radii', 'data-test': 'gravity-slider' } });
  slider.value = String(NEAR);
  const panel = h('div', { class: 'rg' }, canvas, slider);
  slider.addEventListener('input', () => go(Number(slider.value), false));

  const place = (): void => {
    const s = away && launch ? launch.shot : home.get();
    shot.position.copy(s.position);
    shot.target.copy(s.target);
    shot.fov = s.fov;
  };
  place();

  const found = (yes: boolean): void => {
    if (yes) ctx.sound(model.solved ? 'right' : 'ping');
  };
  function go(x: number, moveSlider = true): void {
    found(model.go(x));
    if (moveSlider) slider.value = String(model.at);
  }
  const step = (d: 1 | -1): void => {
    found(model.step(d));
    slider.value = String(model.at);
  };
  const fly = (): void => {
    if (launch) return;
    pressed = 1;
    ctx.sound('click');
    launch = new Launch(space, { sound: (n) => ctx.sound(n), reducedMotion: ctx.reducedMotion });
    away = true;
  };
  const release = (): void => {
    if (!launch?.done || model.ball) return;
    model.ball = true;
    since = 0;
    ctx.sound('pop');
  };

  hands.add({ object: rig.button, hint: true, enabled: () => !launch, onTap: fly, onGrab: () => (pressed = 1), onRelease: () => launch || (pressed = 0) });

  const onKey = (e: KeyboardEvent): void => {
    if (!launch?.done || !model.ball || e.metaKey || e.ctrlKey || e.altKey || e.target === slider) return;
    if (e.code === 'ArrowUp' || e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'KeyW') step(1);
    else if (e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyS') step(-1);
    else return;
    e.preventDefault();
  };

  /** the student at the middle of the picture, the ball, and what pulls on them */
  function drift(dt: number): void {
    const set = space.set!;
    clock += dt;
    at += (model.at - at) * (1 - Math.exp(-dt * 6));
    far = Math.max(far, at);
    set.earth(at, towards(at, dir), NORTH);
    set.lines(smooth(1.25, 1.9, at));
    set.off.set(0, 0, 0);
    set.tumble = 0;
    // the ball is held out, and stays where it is let go
    const out = model.ball ? 1 - smooth(0.1, 1.2, since) : 1;
    set.reach.right = 0;
    set.reach.left = out * 0.85;
    set.float(dt);
    set.craft.object.position.y = 2.9 + smooth(1.1, 2, at) * 3;
    if (model.ball) since += dt;
    const s = ctx.reducedMotion ? 0 : 1;
    const ease = smooth(0, 2.5, since);
    drop.set(0.62 + ease * 0.36 + Math.sin(clock * 0.6) * 0.02 * s, 1.22 + ease * 0.3 + Math.sin(clock * 0.8) * 0.03 * s, 0.5 - ease * 0.25);
    set.ball.visible = true;
    set.ball.position.copy(drop);
    set.ball.rotation.set(clock * 0.5 * s, clock * 0.3 * s, 0);
    /* the arrows: how strongly each is pulled, and which way */
    const long = (ARROW_LONG * field(at)) / GROUND;
    from.set(0.02, 1.02, 0.14);
    mine.set(from, set.down, long);
    set.object.localToWorld(tags.you.copy(from).addScaledVector(set.down, long * 0.75).add(drop.set(-0.42, 0.05, 0)));
    set.object.localToWorld(tags.ball.copy(set.ball.position).add(drop.set(0.1, 0.13, 0)));
  }

  return {
    get shot() {
      place();
      return shot;
    },
    start() {
      model.reset();
      at = far = NEAR;
      since = 0;
      pressed = 0;
      hands.start();
      addEventListener('keydown', onKey);
      // the Earth is painted while the student reads
      void space.prepare().then((set) => set.own.add(mine.object));
    },
    update(dt) {
      rig.press(pressed);
      hands.update(dt);
      if (!launch) return;
      const set = space.set;
      launch.update(dt, ctx.camera.aspect);
      if (launch.done && set) drift(dt);
      if (panel.isConnected) drawGraph(canvas, model, far + 0.05);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (!launch) return 'Press the red button on the console.';
      if (!launch.done) return launch.says;
      if (!model.ball) return 'You float beside the capsule. Let go of the ball. Will it fall away from you?';
      const next = model.next;
      if (next?.id === 'quarter') return since < 6 ? 'It stays beside you: you, the ball and the capsule all fall with the same acceleration.' : 'Now move away from the Earth. Where is its field a quarter as strong as on the ground?';
      if (next) return 'Twice as far from the centre, and a quarter as strong. Now find one ninth.';
      return 'Three times as far, one ninth as strong. The field gets weaker and weaker, but it never ends.';
    },
    readout() {
      if (!launch?.done) return [{ label: 'Field strength on the ground', value: tellField(GROUND) }, { label: 'Task', value: launch ? 'Hold on tight' : 'Press the launch button' }];
      const goal = model.next;
      return [
        { label: 'Distance from the centre', value: `${model.at.toFixed(2)} radii, ${tellKm(model.at * EARTH.radius)}` },
        { label: 'Field strength g', value: tellField(model.g), tone: model.solved ? 'ok' : 'plain' },
        { label: 'Task', value: !model.ball ? 'Let go of the ball' : goal ? `Find ${goal.text} of ${tellField(GROUND)}: ${tellField(GROUND / goal.share)}` : 'Both places found', tone: model.solved ? 'ok' : 'plain' },
      ];
    },
    controls() {
      if (!launch) return [{ id: 'launch', label: 'Launch', main: true, run: fly }];
      if (!launch.done) return [{ id: 'skip', label: 'Skip to space', icon: 'none', disabled: !space.set, run: () => launch?.skip() }];
      if (!model.ball) return [{ id: 'ball', label: 'Let go of the ball', main: true, run: release }];
      return [
        { id: 'nearer', label: 'Nearer', disabled: model.at <= NEAR, run: () => step(-1) },
        { id: 'further', label: 'Further', disabled: model.at >= FAR, run: () => step(1) },
      ];
    },
    labels(): SimLabel[] {
      if (!launch?.done || !space.set) return [];
      const out: SimLabel[] = [{ id: 'you', position: tags.you, text: tellForce(MASS.you * field(at)), sub: `force on you, ${MASS.you} kg` }];
      if (model.ball) out.push({ id: 'ball', position: tags.ball, text: tellForce(MASS.ball * field(at)), sub: `on the ball, ${MASS.ball.toFixed(1)} kg` });
      return out;
    },
    get panel() {
      return launch?.done && model.ball ? panel : null;
    },
    /** while they float, the student's character belongs to its place in space (see SpaceSet.body) */
    get seat() {
      return away && launch && space.set && space.host?.player.seat === space.set.body ? space.set.body : null;
    },
    stop() {
      removeEventListener('keydown', onKey);
      hands.dispose();
      launch?.stop();
      launch = null;
      away = false;
      mine.dispose();
      rig.press(0);
      place();
    },
  };
}
