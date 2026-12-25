// The skydive: up in the mini helicopter, out of its door at 1500 m, terminal velocity, the parachute and the landing on
// the rings. The numbers come from skydive.model.ts. This file moves the helicopter, the diver and the parachute by
// them, draws the velocity and the forces while they change, and at the end lets the student look back at the whole dive.
//
// The student does everything by hand: the lever beside the door, the door itself, the red handle on the chest strap and
// the two steering handles. Each has a button and a key that do the same.
import * as THREE from 'three';
import { clamp, damp, lerp, lerpAngle, rng, smooth, TAU } from '../../core/math';
import { alongLine, Hands } from '../../stations/hands';
import { ARROW, ForceArrow } from '../../stations/arrows';
import type { SkyRig } from '../../world/sky';
import { buildDiverKit, spreadOf } from '../../world/sky/diver';
import { AREA, JUMP, TARGET } from '../../world/sky/layout';
import { h } from '../../ui/dom';
import { Chart, timeEnd } from '../flight/chart';
import { gameOver, Gauge, INK, Keys, lookBack, metres, newtons, paperArrow, READING, roomBeside, speed, type Key } from '../flight/deck';
import { FETCHED, floorBelow, placeOf, wallAhead, type Place } from '../flight/ground';
import type { MiniFactory, MiniHud } from '../types';
import {
  callPoints, CLIMB, climbHeight, climbTime, DIVE, DiveModel, GLIDE, landPoints, openPoints, phases, SOFT, terminal, WEIGHT, type Moment,
} from './skydive.model';
import { accelerationText, backText, captionText, crashText, resultantText } from './skydive.text';

type Stage = 'board' | 'climb' | 'ready' | 'fall' | 'down' | 'back' | 'crash';

/** metres of arrow for each newton */
const SCALE = 0.0021;
/** the arrows are seen from several metres away: their heads and shafts are drawn this many times larger */
const THICK = 2.4;
/** the diver's middle above the soles of the feet, and the shoulders, where the parachute holds them */
const MIDDLE = 0.95;
const SHOULDER = 1.28;
/** seconds from the door until the diver lies flat on the air */
const TUMBLE = 1.3;
const DOWN = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);

export const create: MiniFactory = (ctx) => {
  const rig = ctx.world.rigs.sky as SkyRig;
  const host = rig.host!;
  const { player } = host;
  const { heli, stage: air } = rig;
  // the view from the air is made ready while the start card is read
  rig.ready = true;

  const model = new DiveModel();
  let stage: Stage = 'board';
  let clock = 0;
  /** seconds on the screen since this stage began */
  let since = 0;
  let paused = false;
  let started = false;
  let called: { v: number; t: number; points: number } | null = null;
  let landing: { points: number; metres: number; place: Place } | null = null;
  let over = false;
  let flash: MiniHud['flash'] = null;
  let flashFor = 0;

  /* ---- where the diver is, over the ground ---- */
  const at = { x: JUMP.x + 0.36, z: JUMP.z + 0.6, heading: 0, bank: 0, pitch: 0 };
  /** the soles of the diver's feet, with the tilt of the whole body: the character sits on this (see Host.player.flight) */
  const body = new THREE.Object3D();
  body.rotation.order = 'YXZ';
  const pull = { left: 0, right: 0, wantLeft: 0, wantRight: 0, hurry: false };
  const chest = new THREE.Vector3();
  const look = { yaw: 0, held: 0, low: false };

  /* ---- things in the air ---- */
  const kit = buildDiverKit();
  const group = new THREE.Group();
  group.name = 'skydive';
  group.add(body);
  const weight = new ForceArrow(ARROW.weight, 0.026);
  const drag = new ForceArrow(ARROW.drag, 0.026);
  for (const a of [weight, drag]) a.object.scale.setScalar(THICK);
  const beacon = buildBeacon();
  const streaks = buildStreaks();
  // the hint rings: the character only follows the diver after the update, so their layer is moved on by the same step
  const rings = new THREE.Group();
  rings.name = 'skydive-grips';
  const came = new THREE.Vector3();
  const hands = new Hands({ ...ctx, done: undefined }, rings);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 0.5), new THREE.MeshBasicMaterial({ visible: false }));

  /* ---- on the screen ---- */
  const chart = new Chart<Moment>([
    { label: 'velocity / m/s', least: [0, 60], share: 0.6, tell: speed, lines: [{ name: '', colour: INK.velocity, value: (m) => m.v }] },
    {
      label: 'force / N', least: [0, 1000], share: 0.4, tell: newtons,
      lines: [
        { name: 'weight', colour: INK.weight, dash: [6, 4], value: () => WEIGHT },
        { name: 'air resistance', colour: INK.drag, value: (m) => m.r },
      ],
    },
  ]);
  const gauge = new Gauge(1600, [], 200);
  const caption = h('p', { class: 'fl-caption', attrs: { 'data-test': 'fly-caption', 'aria-live': 'polite' } });
  const net = h('b', { class: 'vsc-num' });
  const acc = h('b', { class: 'vsc-num' });
  const card = h('div', { class: 'fl-card vsc-card', attrs: { 'data-test': 'fly-graph' } }, chart.el, h('dl', { class: 'fl-net' }, h('div', {}, h('dt', { text: 'Resultant force' }), h('dd', {}, net)), h('div', {}, h('dt', { text: 'Acceleration' }), h('dd', {}, acc))));
  const keys = new Keys(() => paused);
  const where = h('div', { class: 'fl-where vsc-glass', attrs: { 'data-test': 'fly-where' } });
  const needle = h('i', { attrs: { 'aria-hidden': 'true' } });
  const away = h('b', { class: 'vsc-num' });
  where.append(needle, h('span', { text: 'Rings' }), away);
  const foot = h('div', { class: 'fl-foot' }, caption, keys.el);
  const panel = h('div', { class: 'fl', attrs: { 'data-stage': stage } }, gauge.el, card, where, foot);
  let back: ReturnType<typeof lookBack<Moment>> | null = null;

  /* ---- sounds ---- */
  let rotor: ReturnType<typeof ctx.voice> | null = null;
  let hum: ReturnType<typeof ctx.voice> | null = null;
  let wind: ReturnType<typeof ctx.voice> | null = null;

  const say = (tone: 'right' | 'wrong', text: string, seconds = 3): void => {
    flash = { tone, text };
    flashFor = seconds;
  };

  /* ------------------------------------------------------------------ what the student does */

  let lever = 0;
  function pullLever(): void {
    if (stage !== 'board' || lever >= 1) return;
    lever = 1;
    ctx.sound('click');
    enter('climb');
  }
  function jump(): void {
    if (stage !== 'ready') return;
    ctx.sound('whoosh');
    heli.seat.updateWorldMatrix(true, false);
    body.position.setFromMatrixPosition(heli.seat.matrixWorld);
    at.x = body.position.x;
    at.z = body.position.z;
    player.freeCamera = false;
    enter('fall');
  }
  const mayOpen = (): boolean => stage === 'fall' && !model.openedAt && model.t > 2.5;
  function open(): void {
    if (!mayOpen()) return;
    model.open();
    ctx.sound('whoosh');
    setTimeout(() => ctx.sound('thud'), 500);
    const height = model.openedAt!.h;
    say(height >= 400 ? 'right' : 'wrong', `Handle pulled at ${metres(height)}`);
    look.held = 0;
    showKeys();
  }
  const mayCall = (): boolean => stage === 'fall' && !called && !model.openedAt && model.t > 1;
  function call(): void {
    if (!mayCall()) return;
    const late = model.topAt === null ? 0 : model.t - model.topAt;
    called = { v: model.v, t: model.t, points: callPoints(model.v, late) };
    const share = Math.round((model.v / terminal(DIVE.bFlat)) * 100);
    const text = `${speed(model.v)} is ${share}% of 50\u00a0m/s.`;
    say(share >= 95 ? 'right' : 'wrong', share >= 99 ? `Well called! ${text}` : share >= 95 ? `Close! ${text}` : `Too early. ${text}`, 3.6);
    showKeys();
  }

  hands.add({
    object: heli.grip,
    hint: true,
    enabled: () => stage === 'board',
    onDrag(ray) {
      heli.lever.getWorldPosition(chest);
      lever = clamp((alongLine(ray, chest, UP) - 0.06) / 0.42, 0, 0.98);
      if (lever >= 0.9) pullLever();
    },
    onRelease: () => stage === 'board' && (lever = 0),
    onTap: pullLever,
  });
  hands.add({ object: door, enabled: () => stage === 'ready', onTap: jump, onDrag: () => {} });
  const outward = new THREE.Vector3();
  let handleOut = 0;
  hands.add({
    object: kit.handle,
    hint: true,
    enabled: mayOpen,
    onDrag(ray) {
      // the handle comes off the strap: ahead of the chest and to the diver's right
      kit.pack.getWorldPosition(chest);
      outward.set(-0.5, 0.05, 0.86).transformDirection(kit.pack.matrixWorld);
      handleOut = clamp((alongLine(ray, chest, outward) - 0.12) / 0.34, 0, 1);
      if (handleOut >= 0.92) open();
    },
    onRelease: () => (handleOut = 0),
    onTap: open,
  });
  for (const side of [0, 1] as const)
    hands.add({
      object: kit.toggles[side],
      hint: true,
      enabled: () => stage === 'fall' && !!model.openedAt && model.t - model.openedAt.t > 2.5,
      onDrag(ray) {
        chest.copy(body.position).addScaledVector(UP, 1.95);
        const k = clamp((alongLine(ray, chest, DOWN) - 0.02) / 0.62, 0, 1);
        if (side) pull.wantRight = k;
        else pull.wantLeft = k;
      },
      onRelease: () => (side ? (pull.wantRight = 0) : (pull.wantLeft = 0)),
    });

  function showKeys(): void {
    const list: Key[] = [];
    if (stage === 'board') list.push({ id: 'lever', label: 'Pull the lever up', keys: ['Space', 'Enter', 'KeyE'], cap: 'Space', icon: 'up', main: true, press: pullLever });
    if (stage === 'climb' || stage === 'ready') list.push({ id: 'station', label: 'Drag station', keys: ['KeyF'], cap: 'F', icon: 'station', press: () => host.aside('sky-drag') });
    if (stage === 'climb' || stage === 'ready') list.push({ id: 'jump', label: 'Jump', keys: ['Space', 'Enter', 'KeyE'], cap: 'Space', main: true, press: jump });
    if (stage === 'fall' && !model.openedAt) {
      if (!called) list.push({ id: 'call', label: 'Terminal velocity!', keys: ['KeyT'], cap: 'T', icon: 'star', press: call });
      list.push({ id: 'open', label: 'Pull the red handle', keys: ['Space', 'Enter', 'KeyE'], cap: 'Space', main: true, press: open });
    }
    if (stage === 'fall' && model.openedAt) {
      list.push({ id: 'left', label: 'Left', keys: ['ArrowLeft', 'KeyA'], cap: '←', icon: 'left', hold: (on) => (pull.wantLeft = on ? 1 : 0) });
      list.push({ id: 'faster', label: 'Faster', keys: ['KeyF', 'ShiftLeft'], cap: 'F', hold: (on) => (pull.hurry = on) });
      list.push({ id: 'right', label: 'Right', keys: ['ArrowRight', 'KeyD'], cap: '→', icon: 'right', hold: (on) => (pull.wantRight = on ? 1 : 0) });
    }
    keys.show(list);
    keys.el.dataset.count = String(list.length);
  }

  function enter(next: Stage): void {
    stage = next;
    since = 0;
    panel.dataset.stage = next;
    showKeys();
    if (next === 'climb') {
      heli.flying = true;
      heli.spin = 1;
      heli.setLever(1);
      look.held = 0;
    }
    if (next === 'ready') {
      heli.setGreen(true);
      ctx.sound('bell');
      ctx.sound('ping');
    }
    if (next === 'fall') {
      player.seat = body;
      player.flight = { pose: 'fall', left: 0, right: 0 };
      gauge.setMarks([{ at: DIVE.openAt, label: 'Open here' }, { at: DIVE.tooLow, label: 'Too low', warn: true }]);
      // from the front and a little above: the face, the handle on the chest, the arrows, and the ground far below
      look.yaw = 0.5;
      look.held = 0;
    }
  }

  /* ------------------------------------------------------------------ frame by frame */

  function flyUp(dt: number): void {
    if (stage === 'board') {
      heli.setLever(lever);
      heli.spin = 0.12 + lever * 0.6;
      rig.height = 0;
      if (since > 0.4) keys.allow('lever', true);
    }
    if (stage === 'climb') {
      const height = climbHeight(since);
      const k = smooth(0, climbTime(), since);
      const sway = ctx.reducedMotion ? 0 : 1;
      heli.object.position.set(lerp(heliHome.x, JUMP.x, k), height, lerp(heliHome.z, JUMP.z, k));
      heli.object.rotation.set(Math.sin(clock * 0.7) * 0.02 * sway, Math.sin(since * 0.12) * 0.25 * sway, Math.sin(clock * 0.9) * 0.018 * sway);
      rig.height = height;
      keys.allow('jump', false);
      if (since >= climbTime()) enter('ready');
    }
    if (stage === 'ready') {
      const sway = ctx.reducedMotion ? 0 : 1;
      heli.object.position.set(JUMP.x, DIVE.height + Math.sin(clock * 1.1) * 0.12 * sway, JUMP.z);
      heli.object.rotation.set(Math.sin(clock * 0.7) * 0.02 * sway, heli.object.rotation.y * (1 - damp(1, dt)), Math.sin(clock * 0.9) * 0.018 * sway);
      rig.height = DIVE.height;
      door.position.copy(heli.object.position).add(chest.set(0.2, 1.1, 1.3));
      door.updateMatrixWorld();
    }
    heli.seat.updateWorldMatrix(true, false);
    player.position.setFromMatrixPosition(heli.seat.matrixWorld).y += 0.05;
  }

  function fall(dt: number): void {
    const opened = model.openedAt;
    const hurry = opened && pull.hurry && model.t - opened.t > DIVE.fill ? (model.h > GLIDE.high.from ? GLIDE.high.hurry : GLIDE.hurry) : 1;
    const step = dt * hurry;
    const under = opened ? model.t - opened.t : 0;

    /* ---- over the ground ---- */
    pull.left += (Math.max(pull.wantLeft, 0) - pull.left) * damp(7, dt);
    pull.right += (Math.max(pull.wantRight, 0) - pull.right) * damp(7, dt);
    if (!opened) {
      // out of the door with a push, then straight down
      at.z += 3.4 * Math.exp(-model.t / 1.0) * dt;
    } else {
      const flies = smooth(0.8, DIVE.fill, under);
      const turn = (pull.left - pull.right) * GLIDE.turn * (Math.PI / 180) * flies;
      at.heading += turn * step;
      const slow = Math.min(pull.left, pull.right);
      const ahead = lerp(GLIDE.speed, GLIDE.slow, slow) * flies;
      const calm = smooth(0, 14, model.h);
      const vx = Math.sin(at.heading) * ahead + GLIDE.wind.x * calm * flies;
      const vz = Math.cos(at.heading) * ahead + GLIDE.wind.z * calm * flies;
      const v = Math.hypot(vx, vz);
      const blocked = model.h < 60 && v > 0.05 && wallAhead(ctx.world, at.x, model.h + 0.9, at.z, vx / v, vz / v, 0.7 + v * step);
      if (!blocked) {
        at.x += vx * step;
        at.z += vz * step;
      }
      at.bank += ((pull.left - pull.right) * -0.32 * flies - at.bank) * damp(2.4, step);
    }
    const floor = model.h < 70 ? floorBelow(ctx.world, at.x, at.z, model.h) : 0;
    model.step(step, floor);

    /* ---- the body: from the door on to its front, and upright again under the parachute ---- */
    const flat = opened ? 1 - smooth(0.25, 1.7, under) : smooth(0.05, TUMBLE, model.t);
    at.pitch = flat * (Math.PI / 2 - 0.1);
    const wobble = ctx.reducedMotion ? 0 : flat * smooth(10, 50, model.v) * 0.035;
    body.rotation.set(at.pitch + Math.sin(clock * 2.3) * wobble, at.heading, at.bank + Math.sin(clock * 1.7) * wobble);
    // the feet are where the model's height is once the diver is upright; lying flat, the middle of the body stays there
    const mid = MIDDLE * flat;
    body.position.set(at.x, model.h, at.z).addScaledVector(UP, mid);
    chest.set(0, -mid, 0).applyQuaternion(body.quaternion);
    body.position.add(chest);
    body.updateMatrixWorld();

    player.flight = { pose: opened && under > 0.3 ? 'hang' : 'fall', left: pull.left, right: pull.right };
    // the camera looks at the middle of the diver, and a little above it once there is a parachute to see
    const lift = opened ? smooth(0.5, 3, under) : 0;
    player.position.set(at.x, model.h + lerp(-0.5, 0.9 * smooth(0, 25, model.h), lift), at.z);
    rig.height = model.h;
    if (model.h < 1100 && heli.flying) {
      // it has gone home; nobody sees it land
      heli.home();
    }

    /* ---- the parachute ---- */
    if (opened) {
      kit.fill(Math.max(0.1, spreadOf(model.b, DIVE.bOpen)), pull.left, pull.right);
      chest.set(0, SHOULDER, 0).applyMatrix4(body.matrixWorld);
      kit.canopy.position.copy(chest);
      kit.canopy.rotation.set(0, at.heading, at.bank, 'YXZ');
      kit.pulled(1);
    } else kit.pulled(handleOut);

    if (model.down) touchDown();
  }

  function touchDown(): void {
    const speedDown = model.v;
    ctx.sound('thud');
    if (speedDown > DIVE.safe) {
      stage = 'crash';
      keys.stop();
      hands.stop();
      panel.replaceChildren(gameOver(crashText(model), () => host.respawn()));
      panel.dataset.stage = 'crash';
      quiet();
      return;
    }
    const d = Math.hypot(at.x - TARGET.x, at.z - TARGET.z);
    const place = placeOf(at.x, at.z);
    landing = { points: landPoints(d, place === 'field'), metres: d, place };
    ctx.sound(place === 'sea' ? 'splash' : 'pop');
    say('right', landing.points > 60 ? `${speed(speedDown)}, ${metres(d)} from the middle. In the rings!` : `Down at ${speed(speedDown)}, ${metres(d)} from the middle.`, 3);
    player.seat = null;
    player.flight = null;
    player.facing = at.heading;
    player.position.set(at.x, model.h, at.z);
    kit.canopy.rotation.set(0, at.heading, 0);
    kit.canopy.position.set(at.x, model.h + 0.72, at.z);
    kit.lay();
    enter('down');
  }

  const lost = { x: 0, y: 0 };
  function aim(dt: number): void {
    // the camera swings to a good place once, and leaves the rest to the student: a look round stops it
    if (Math.abs(player.camYaw - lost.x) > 0.02 || Math.abs(player.camPitch - lost.y) > 0.02) look.held = 9;
    look.held += dt;
    const opened = !!model.openedAt;
    // near the ground it looks further down, to where the feet will come down
    if (opened && !look.low && model.h < 150) {
      look.low = true;
      look.held = 0;
    }
    if (look.held < 2.6) {
      const yaw = stage === 'board' ? -0.55 : stage !== 'fall' ? -0.12 : opened ? at.heading + Math.PI + 0.25 : look.yaw;
      const pitch = stage !== 'fall' ? 0.3 : look.low ? 0.66 : 0.42;
      const dist = stage !== 'fall' ? 7 : opened ? 11.5 : 6.4;
      const k = damp(stage === 'board' ? 20 : opened ? 3.4 : 2.2, dt);
      player.camYaw = lerpAngle(player.camYaw, yaw, k);
      player.camPitch += (pitch - player.camPitch) * k;
      player.camDist += (dist - player.camDist) * k;
    }
    lost.x = player.camYaw;
    lost.y = player.camPitch;
  }

  let beside = 0;
  const forceAt = new THREE.Vector3();
  function forces(): void {
    const on = stage === 'fall';
    weight.object.visible = drag.object.visible = on;
    if (!on) return;
    // under the parachute the arrows stand beside the diver, who would be hidden behind them
    beside += ((model.openedAt ? 0.8 : 0) - beside) * damp(3, 1 / 60);
    chest.set(at.x + Math.cos(player.camYaw) * beside, model.h + MIDDLE, at.z - Math.sin(player.camYaw) * beside);
    forceAt.copy(chest);
    weight.set(chest, DOWN, (WEIGHT * SCALE) / THICK);
    drag.set(chest, UP, (model.resistance * SCALE) / THICK);
  }

  let text = '';
  function tell(): void {
    let next = '';
    let warn = false;
    if (stage === 'board') next = 'You sit at the open door. The red lever is beside you.';
    if (stage === 'climb') next = `The climb is shown ${CLIMB.clock} times faster than it is.`;
    if (stage === 'ready') next = 'The light by the door is green.';
    if (stage === 'fall') {
      const low = !model.openedAt && model.h < DIVE.openAt;
      warn = low;
      next = low ? (model.h < DIVE.tooLow ? 'Too low!' : 'Open the parachute now!') : captionText(model.phase, model.now);
      net.textContent = resultantText(model.resistance);
      acc.textContent = accelerationText(model.resistance);
      const end = timeEnd(model.t);
      chart.draw(model.samples, { from: 0, to: end });
    }
    if (stage === 'down') next = 'You are down.';
    if (next !== text) caption.textContent = text = next;
    caption.classList.toggle('is-warn', warn);
    gauge.set(rig.height ?? 0, warn);
    keys.allow('open', mayOpen());
    keys.allow('call', mayCall());
    panel.classList.toggle('is-open', !!model.openedAt);
    if (stage === 'fall' && model.openedAt) {
      const d = Math.hypot(at.x - TARGET.x, at.z - TARGET.z);
      away.textContent = metres(d);
      // the needle turns with the camera, so it points where the rings are on the screen
      const to = Math.atan2(TARGET.x - at.x, TARGET.z - at.z);
      needle.style.transform = `rotate(${(player.camYaw + Math.PI - to).toFixed(3)}rad)`;
    }
  }

  function noise(): void {
    if (paused) return quiet();
    const near = stage === 'board' || stage === 'climb' || stage === 'ready' ? 1 : stage === 'fall' && !model.openedAt ? Math.exp(-model.t / 1.6) : 0;
    rotor?.set(near * heli.spin * (0.2 + 0.09 * Math.sin(clock * 31)), 240 + 60 * Math.sin(clock * 31));
    hum?.set(near * heli.spin * 0.05, 54 + heli.spin * 22);
    const v = stage === 'fall' ? model.v : stage === 'climb' || stage === 'ready' ? 7 : 0;
    wind?.set(Math.min(0.5, 0.012 * v), 260 + v * 34);
  }
  function quiet(): void {
    rotor?.set(0);
    hum?.set(0);
    wind?.set(0);
  }

  function showBack(): void {
    const marks = phases(model);
    const opened = model.openedAt!.t;
    const last = model.samples[model.samples.length - 1].t;
    back = lookBack<Moment>({
      title: 'Your dive',
      chart: new Chart<Moment>([
        { label: 'velocity / m/s (down is positive)', least: [0, 60], share: 0.58, tell: speed, lines: [{ name: '', colour: INK.velocity, value: (m) => m.v }] },
        {
          label: 'force / N', least: [0, 1000], share: 0.42, tell: newtons,
          lines: [
            { name: 'weight', colour: INK.weight, dash: [6, 4], value: () => WEIGHT },
            { name: 'air resistance', colour: INK.drag, value: (m) => m.r },
          ],
        },
      ], READING),
      samples: model.samples,
      bands: marks.map((p) => ({ label: p.phase, from: p.from, to: p.to })),
      at: marks[0].to / 2,
      close: last > opened + 24 ? { from: 0, to: Math.ceil((opened + 12) / 5) * 5, label: 'Look closer' } : undefined,
      whole: 'Whole dive',
      moment: (t) => model.at(t),
      figure: drawDiver,
      rows: (m) => [
          { label: 'Time', value: `${m.t.toFixed(1)}\u00a0s` },
          { label: 'Height', value: metres(m.h) },
          { label: 'Velocity', value: `${speed(m.v)} down` },
          { label: 'Weight', value: newtons(WEIGHT), colour: INK.weight },
          { label: 'Air resistance', value: newtons(m.r), colour: INK.drag },
          { label: 'Resultant force', value: resultantText(m.r) },
          { label: 'Acceleration', value: accelerationText(m.r) },
      ],
      words: (m) => backText([...marks].reverse().find((p) => m.t >= p.from - 1e-6)?.phase ?? 'A', m),
      note: 'Model: the air is equally dense at every height. Mass with kit: 80 kg.',
      done: () => (over = true),
    });
    panel.append(back.el);
    enter('back');
  }

  /** The diver at a moment of the dive, from the side, with the two forces to scale. */
  function drawDiver(c: CanvasRenderingContext2D, w: number, hh: number, m: Moment): void {
    const opened = model.openedAt && m.t > model.openedAt.t;
    const k = opened ? spreadOf(m.b, DIVE.bOpen) : 0;
    const per = (hh * 0.42) / 2350;
    const small = w < 230;
    const cx = w * (small ? 0.4 : 0.5);
    const cy = hh * 0.54;
    const s = hh / 190;
    const g = c.createLinearGradient(0, 0, 0, hh);
    g.addColorStop(0, '#bfe0f2');
    g.addColorStop(1, '#e9f5f7');
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(0, 0, w, hh, 10);
    c.fill();
    if (opened) {
      const r = lerp(8, 62, k) * s;
      const y = cy - lerp(26, 66, k) * s;
      c.strokeStyle = 'rgba(20,33,58,0.45)';
      c.lineWidth = 1;
      c.beginPath();
      for (const x of [-1, -0.5, 0, 0.5, 1]) {
        c.moveTo(cx + x * r, y);
        c.lineTo(cx, cy - 12 * s);
      }
      c.stroke();
      const cells = 5;
      for (let i = 0; i < cells; i++) {
        c.fillStyle = ['#2b6fd1', '#f2b21b', '#d8392b', '#f2b21b', '#2b6fd1'][i];
        const [a, b] = [Math.PI + (i / cells) * Math.PI, Math.PI + ((i + 1) / cells) * Math.PI];
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * r, y);
        c.ellipse(cx, y, r, r * 0.42, 0, a, b);
        c.lineTo(cx + Math.cos(b) * r, y);
        c.closePath();
        c.fill();
      }
    }
    c.save();
    c.translate(cx, cy);
    c.scale(s, s);
    c.strokeStyle = '#17305e';
    c.lineCap = c.lineJoin = 'round';
    const limb = (width: number, colour: string, ...p: [number, number][]): void => {
      c.lineWidth = width;
      c.strokeStyle = colour;
      c.beginPath();
      p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    };
    const suit = '#d8392b';
    const legs = '#17305e';
    if (!opened) {
      limb(6, legs, [-10, 0], [-22, -1], [-29, -9]);
      limb(5, suit, [9, -1], [15, -9], [23, -11]);
      limb(11, suit, [-9, 0], [9, 0]);
      limb(9, '#2b6fd1', [-5, -6], [6, -6]);
      c.fillStyle = '#c98f63';
      c.beginPath();
      c.arc(19, -3, 6, 0, TAU);
      c.fill();
      c.fillStyle = '#f4f4f0';
      c.beginPath();
      c.arc(20, -4, 6.6, -2.6, 0.7);
      c.fill();
    } else {
      limb(6, legs, [-2, 10], [-2.5, 24], [-3, 36]);
      limb(6, legs, [2.5, 10], [3.5, 24], [4, 36]);
      limb(5, suit, [-6, -6], [-11, -14], [-9, -24]);
      limb(5, suit, [6, -6], [11, -14], [9, -24]);
      limb(12, suit, [0, -4], [0, 8]);
      c.fillStyle = '#f4f4f0';
      c.beginPath();
      c.arc(0, -17, 7, 0, TAU);
      c.fill();
    }
    c.restore();
    paperArrow(c, cx - 5, cy, WEIGHT * per, INK.weight, 7);
    paperArrow(c, cx + 5, cy, -m.r * per, INK.drag, 7);
    const name = (text: string, x: number, y: number, align: CanvasTextAlign): void => {
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.lineWidth = 3.5;
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(240, 249, 252, 0.95)';
      c.strokeText(text, x, y);
      c.fillStyle = INK.plain;
      c.fillText(text, x, y);
    };
    // (the values stand in the list beside it)
    name('weight', Math.max(cx - 14, c.measureText('weight').width + 6), cy + WEIGHT * per + (small ? 8 : -2), 'right');
    if (m.r <= 12) return;
    const line = parseFloat(/([\d.]+)px/.exec(c.font)?.[1] ?? '12') * 1.15;
    const whole = cx + 14 + c.measureText('air resistance').width < w - 5;
    const y = Math.max(line * 0.8, Math.min(cy - 30 * s, cy - m.r * per + 6));
    if (whole) return name('air resistance', cx + 14, y, 'left');
    // on two lines, and never over the edge of the picture
    const x = Math.min(cx + 14, w - c.measureText('resistance').width - 5);
    name('air', x, y, 'left');
    name('resistance', x, y + line, 'left');
  }

  /** The diver stands in the middle of what the graph and the gauge leave free: with an open parachute lower down, and smaller. */
  function middle(): ReturnType<typeof roomBeside> {
    if (stage !== 'fall') return null;
    const upright = model.openedAt ? 0.48 : 0.6;
    const m = roomBeside(card, [gauge.el], foot, upright);
    return m && m.zoom === upright ? { ...m, y: m.y + (model.openedAt ? 62 : 14) } : m;
  }

  const heliHome = heli.object.position.clone();
  // the helicopter stands left of the card with the rules
  const target = new THREE.Vector3(139.6, 2.1, -49.6);

  return {
    shot: { position: new THREE.Vector3(138.4, 3.3, -36.6), target, fov: 44 },
    foot: { from: { x: 133.36, z: -48.2, yaw: 0 }, at: () => {}, carried: true, middle },
    start() {
      started = true;
    },
    pause(on) {
      paused = on;
      panel.classList.toggle('is-paused', on);
      if (on) {
        hands.stop();
        keys.stop();
        quiet();
      } else {
        hands.start();
        keys.start();
        player.kinematic = true;
        player.seat = heli.seat;
        look.held = 0;
      }
    },
    update(dt) {
      if (!started || paused || over) return;
      clock += dt;
      since += dt;
      if (!rotor) {
        // the first frame: into the helicopter
        rotor = ctx.voice('noise', 260);
        hum = ctx.voice('triangle', 60);
        wind = ctx.voice('noise', 300);
        host.wear('head', kit.helmet);
        host.wear('chest', kit.pack);
        ctx.world.dynamic.add(weight.object, drag.object);
        air.add(group, rings, kit.canopy, beacon.object, streaks.object, door);
        player.kinematic = true;
        player.seat = heli.seat;
        hands.start();
        keys.start();
        player.camYaw = -0.55;
        player.camPitch = 0.3;
        player.camDist = 7;
        player.freeCamera = true;
        lost.x = player.camYaw;
        lost.y = player.camPitch;
        enter('board');
      }
      if (stage === 'crash') return;
      if (flash && (flashFor -= dt) <= 0) flash = null;
      if (stage === 'board' || stage === 'climb' || stage === 'ready') flyUp(dt);
      else if (stage === 'fall') fall(dt);
      if ((stage as Stage) === 'crash') return;
      if (stage === 'down') {
        player.position.set(at.x, model.h, at.z);
        rig.height = model.h;
        if (since > 2.8) showBack();
      }
      if (stage === 'fall' && model.openedAt && model.t - model.openedAt.t > 0.4) {
        if (kit.toggles[0].parent === null) for (const side of [0, 1] as const) host.wear(side ? 'handR' : 'handL', kit.toggles[side]);
        kit.steer();
      }
      if (stage === 'down' && kit.toggles[0].parent) for (const t of kit.toggles) t.removeFromParent();
      aim(dt);
      forces();
      beacon.update(clock, stage === 'fall' || stage === 'ready' || stage === 'climb', rig.height ?? 0, Math.hypot(player.position.x - TARGET.x, player.position.z - TARGET.z));
      streaks.update(dt, player.position, stage === 'fall' && !ctx.reducedMotion ? model.v : 0);
      rings.position.set(0, 0, 0);
      rings.updateMatrixWorld();
      hands.update(dt);
      if (stage === 'fall' && since > 0.1) rings.position.subVectors(body.position, came);
      came.copy(body.position);
      tell();
      noise();
      back?.draw();
    },
    hud: (): MiniHud => ({
      timeLeft: null,
      score: score(),
      round: 1,
      task: task(),
      readout: [],
      controls: [],
      labels: stage !== 'fall' || paused ? [] : [
        { id: 'fl-weight', position: forceAt.clone().setY(forceAt.y - WEIGHT * SCALE - 0.42), text: 'Weight', sub: newtons(WEIGHT) },
        ...(model.resistance > 15 ? [{ id: 'fl-drag', position: forceAt.clone().setY(forceAt.y + model.resistance * SCALE + 0.06), text: 'Air resistance', sub: newtons(model.resistance) }] : []),
      ],
      flash,
    }),
    get over() {
      return over;
    },
    get landed() {
      return landing !== null;
    },
    get panel() {
      return started && !paused ? panel : null;
    },
    get score() {
      return score();
    },
    breakdown: () =>
      landing && model.openedAt
        ? [
            { label: called ? `Terminal velocity called at ${speed(called.v)}` : 'Terminal velocity not called', points: called?.points ?? 0 },
            { label: `Opened at ${metres(model.openedAt.h)}`, points: openPoints(model.openedAt.h) },
            { label: `Landed at ${speed(model.v)}`, points: SOFT },
            { label: `${metres(landing.metres)} from the middle of the rings`, points: landing.points },
          ]
        : [],
    stop() {
      rig.ready = false;
      hands.dispose();
      keys.stop();
      for (const v of [rotor, hum, wind]) v?.stop();
      rotor = hum = wind = null;
      back?.dispose();
      panel.remove();
      weight.dispose();
      drag.dispose();
      beacon.dispose();
      streaks.dispose();
      kit.dispose();
      door.removeFromParent();
      door.geometry.dispose();
      group.removeFromParent();
      rings.removeFromParent();
      heli.home();
      rig.height = null;
      if (!started) return;
      player.seat = null;
      player.flight = null;
      player.kinematic = false;
      player.freeCamera = false;
      player.camDist = 5.4;
      // they stand where they came down, if that is on the field; from anywhere else they are brought back
      if (landing?.place === 'field' && model.h < 0.4) player.teleport(clamp(at.x, AREA.minX + 1.5, AREA.maxX - 1.5), clamp(at.z, AREA.minZ + 1.5, AREA.maxZ - 1.5), at.heading);
      else {
        player.teleport(landing ? 141 : 133.4, landing ? -29 : -45.4, 0);
        if (landing && landing.place !== 'field') host.note('Back on the field', FETCHED[landing.place]);
      }
    },
  };

  function score(): number {
    return (called?.points ?? 0) + (landing ? openPoints(model.openedAt!.h) + SOFT + landing.points : model.openedAt ? openPoints(model.openedAt.h) : 0);
  }
  function task(): string {
    if (stage === 'board') return 'Pull up the red lever to take off.';
    if (stage === 'climb') return 'Look round while you climb to 1500 m.';
    if (stage === 'ready') return '1500 m. Jump when you are ready.';
    if (stage === 'fall') {
      if (model.openedAt) return model.lowAt === null ? 'The parachute is filling. Watch the forces.' : 'Steer to the rings. Hold Faster to save time.';
      if (model.h < DIVE.openAt + 120) return 'Pull the red handle on your chest!';
      return called ? 'Pull the red handle at 500 m.' : 'Call out when the velocity stops rising.';
    }
    if (stage === 'down') return 'Well landed!';
    return 'Look back at your dive.';
  }
};

/** A tall soft beam over the rings, so that they can be found from high up, and their colours on the ground far below. */
function buildBeacon(): { object: THREE.Group; update(t: number, on: boolean, height: number, away: number): void; dispose(): void } {
  const object = new THREE.Group();
  const g = new THREE.CylinderGeometry(3, 3, 170, 24, 1, true).translate(0, 85, 0);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { k: { value: 0 } },
    vertexShader: 'varying float y; varying vec3 n, e; void main(){ y = uv.y; n = normalMatrix * normal; e = (modelViewMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // brightest in the middle and gone at its sides, so that it reads as light and not as a sheet
    fragmentShader: 'uniform float k; varying float y; varying vec3 n, e; void main(){ float a = abs(dot(normalize(n), normalize(e))); gl_FragColor = vec4(vec3(1.0, 0.78, 0.2) * k * a * a * pow(abs(1.0 - y), 1.6), 1.0); }',
  });
  const beam = new THREE.Mesh(g, m);
  beam.renderOrder = 5;
  object.add(beam);
  object.position.set(TARGET.x, 0.6, TARGET.z);
  // the rings themselves are part of the field, which is not drawn from high up: these stand in for them
  const flat = new THREE.Group();
  const made: { dispose(): void }[] = [g, m];
  [[0, 3, 0xf5c12e], [3, 6, 0xd8392b], [6, 9, 0xf7f4ea], [9, 12, 0x2b6fd1]].forEach(([a, b, c]) => {
    const ring = new THREE.RingGeometry(a, b, 40).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    made.push(ring, mat);
    flat.add(new THREE.Mesh(ring, mat));
  });
  object.add(flat);
  object.visible = false;
  return {
    object,
    update(t, on, height, away) {
      object.visible = on && height > 6;
      flat.visible = height > 33;
      m.uniforms.k.value = (0.34 + 0.06 * Math.sin(t * 2.2)) * (0.12 + 0.88 * smooth(40, 220, height)) * smooth(5, 25, height) * Math.max(smooth(6, 30, away), 0.6 * smooth(120, 400, height));
    },
    dispose() {
      object.removeFromParent();
      for (const x of made) x.dispose();
    },
  };
}

/** Fine streaks in the air round the diver, which race upwards the faster the fall is: they are what makes 50 m/s look like 50 m/s. */
function buildStreaks(): { object: THREE.LineSegments; update(dt: number, at: THREE.Vector3, v: number): void; dispose(): void } {
  const R = rng(12);
  const n = 90;
  const seeds = Array.from({ length: n }, () => ({ a: R() * TAU, r: 3 + Math.pow(R(), 0.7) * 15, y: R() }));
  const p = new Float32Array(n * 6);
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const object = new THREE.LineSegments(g, m);
  object.frustumCulled = false;
  let y = 0;
  return {
    object,
    update(dt, at, v) {
      object.visible = v > 6;
      if (!object.visible) return;
      y += v * dt * 0.55;
      m.opacity = 0.34 * smooth(6, 45, v);
      seeds.forEach((s, i) => {
        const up = (((s.y * 30 + y) % 30) + 30) % 30;
        const [x, z] = [at.x + Math.cos(s.a) * s.r, at.z + Math.sin(s.a) * s.r];
        const yy = at.y + up - 14;
        p.set([x, yy, z, x, yy + v * 0.022, z], i * 6);
      });
      g.attributes.position.needsUpdate = true;
    },
    dispose() {
      object.removeFromParent();
      g.dispose();
      m.dispose();
    },
  };
}
