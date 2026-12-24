// The hot air balloon flight: the student stands in the basket and pulls. The lever overhead lights the burner, the red
// rope opens the vent at the top, and the wind does the rest: it blows another way at each height, so choosing a height is
// the only way to steer. It begins on a rope, which can be unhooked on the ground. The numbers come from balloon.model.ts.
import * as THREE from 'three';
import { clamp, damp, lerp, lerpAngle, TAU } from '../../core/math';
import { alongLine, Hands } from '../../stations/hands';
import { ARROW, ForceArrow } from '../../stations/arrows';
import type { SkyRig } from '../../world/sky';
import { BASKET } from '../../world/sky/balloon';
import { AREA, BALLOON } from '../../world/sky/layout';
import { h } from '../../ui/dom';
import { Chart, timeEnd } from '../flight/chart';
import { gameOver, Gauge, INK, Keys, lookBack, metres, paperArrow, READING, roomBeside, velocity, type Key } from '../flight/deck';
import { FETCHED, floorBelow, placeOf, wallAhead, type Place } from '../flight/ground';
import { buildKites, buildSpill } from '../flight/kites';
import type { MiniFactory, MiniHud } from '../types';
import {
  AIR, BalloonModel, CATCH, caught, floatsAt, HOVER, KITES, landingPoints, LAYERS, LOAD_WEIGHT, POINTS, stateOf, windAt, type Flight, type State,
} from './balloon.model';
import { BACK, CAPTION, crashText, dragText, NOTE, resultantText, SAY, tens } from './balloon.text';
import { momentAt } from './skydive.model';

type Stage = 'flight' | 'down' | 'back' | 'crash';

/** metres of arrow for each newton: 30 000 N of upthrust is 2.4 m */
const SCALE = 0.00008;
const THICK = 2.2;
const HURRY = 3;
const COLOUR = { red: 0xe0402f, yellow: 0xf2b21b, blue: 0x2b7be0 } as const;
const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);

export const create: MiniFactory = (ctx) => {
  const rig = ctx.world.rigs.sky as SkyRig;
  const host = rig.host!;
  const { player } = host;
  const { balloon, stage: air } = rig;
  rig.ready = true;

  const model = new BalloonModel(AIR.rope);
  let stage: Stage = 'flight';
  let clock = 0;
  let since = 0;
  let paused = false;
  let started = false;
  let begun = false;
  let over = false;
  let flash: MiniHud['flash'] = null;
  let flashFor = 0;
  const hold = { burn: false, vent: false, hurry: false, lever: false, cord: false };
  const reached = new Set<string>();
  /** on the rope: seconds spent between the two marks without a break, and whether that has been long enough */
  let hover = 0;
  let hovered = false;
  let landing: { speed: number; points: number; place: Place } | null = null;

  /* ---- in the air ---- */
  const seat = new THREE.Object3D();
  seat.position.set(0, BASKET.floor, -0.12);
  const kites = buildKites(KITES.map((k) => ({ id: k.id, x: BALLOON.x + k.x, y: k.h, z: BALLOON.z + k.z, colour: COLOUR[k.id] })), CATCH.height);
  const spill = buildSpill();
  const lift = new ForceArrow(ARROW.lift, 0.026);
  const hot = new ForceArrow(ARROW.weight, 0.026);
  const own = new ForceArrow(0xe08a1a, 0.026);
  const arrows = [lift, hot, own];
  for (const a of arrows) a.object.scale.setScalar(THICK);
  const hands = new Hands({ ...ctx, done: undefined }, air);
  const v = new THREE.Vector3();
  const hook = buildHook();

  /* ---- on the screen ---- */
  const net = h('b', { class: 'vsc-num' });
  const other = h('b', { class: 'vsc-num' });
  const otherName = h('dt', { text: 'Air resistance' });
  const total = (m: Flight): number => m.air + LOAD_WEIGHT;
  const panes = (share: number, label: string): ConstructorParameters<typeof Chart<Flight>>[0] => [
    { label, least: [-3, 3], share, tell: velocity, lines: [{ name: '', colour: INK.velocity, value: (m) => m.v }] },
    {
      label: 'force / N', least: [29000, 31000], share: 1 - share, tell: tens, widest: '30\u00a0000\u00a0N',
      lines: [
        { name: 'upthrust', colour: INK.lift, value: (m) => m.up },
        { name: 'total weight', colour: INK.weight, dash: [6, 4], value: total },
      ],
    },
  ];
  const chart = new Chart<Flight>(panes(0.56, 'velocity / m/s (up is positive)'));
  const heat = new Gauge(130, [], 10, { title: 'Air inside', low: 60, tell: (c) => `${Math.round(c)}\u00a0°C`, class: 'is-heat', test: 'fly-heat' });
  let gauge = ropeGauge();
  const caption = h('p', { class: 'fl-caption', attrs: { 'data-test': 'fly-caption', 'aria-live': 'polite' } });
  const card = h('div', { class: 'fl-card vsc-card', attrs: { 'data-test': 'fly-graph' } }, chart.el, h('dl', { class: 'fl-net' }, h('div', {}, h('dt', { text: 'Resultant force' }), h('dd', {}, net)), h('div', {}, otherName, h('dd', {}, other))));
  const keys = new Keys(() => paused);
  const needle = h('i', { attrs: { 'aria-hidden': 'true' } });
  const aimName = h('span');
  const aimAt = h('b', { class: 'vsc-num' });
  const where = h('div', { class: 'fl-where vsc-glass', attrs: { 'data-test': 'fly-where' } }, needle, aimName, aimAt);
  const foot = h('div', { class: 'fl-foot' }, caption, keys.el);
  const panel = h('div', { class: 'fl is-balloon', attrs: { 'data-stage': stage } }, gauge.el, heat.el, card, where, foot);
  const arrowsOnScale: { el: HTMLElement; x: number; z: number }[] = [];
  let back: ReturnType<typeof lookBack<Flight>> | null = null;

  function ropeGauge(): Gauge {
    return new Gauge(40, [{ at: HOVER.low, label: `${HOVER.low}\u00a0m` }, { at: HOVER.high, label: `${HOVER.high}\u00a0m` }], 10);
  }
  /** The scale of a free flight: the wind of each layer as an arrow, turned as it looks from the camera, and the kites at their heights. */
  function freeGauge(): Gauge {
    const g = new Gauge(350, [], 50);
    LAYERS.forEach((l, i) => {
      const el = h('span', { class: 'fl-wind', attrs: { title: `wind to the ${l.to}` } }, h('i'));
      const to = LAYERS[i + 1]?.from ?? 330;
      g.pin(el, (l.from + to) / 2);
      if (l.from) g.pin(h('span', { class: 'fl-layer' }), l.from);
      arrowsOnScale.push({ el: el.firstElementChild as HTMLElement, x: l.x, z: l.z });
    });
    g.pin(h('span', { class: 'fl-wind-title', text: 'wind' }), 340);
    for (const k of KITES) g.pin(h('span', { class: `fl-kite is-${k.id}`, attrs: { title: k.name, 'data-kite': k.id } }), k.h);
    return g;
  }

  let roar: ReturnType<typeof ctx.voice> | null = null;
  let low: ReturnType<typeof ctx.voice> | null = null;
  let hiss: ReturnType<typeof ctx.voice> | null = null;
  let breeze: ReturnType<typeof ctx.voice> | null = null;

  const say = (tone: 'right' | 'wrong', text: string, seconds = 3): void => {
    flash = { tone, text };
    flashFor = seconds;
  };

  /* ------------------------------------------------------------------ what the student does */

  const burn = (on: boolean): void => {
    if (on && !hold.burn && stage === 'flight') ctx.sound('whoosh');
    hold.burn = on;
  };
  const vent = (on: boolean): void => void (hold.vent = on);
  const mayUnhook = (): boolean => stage === 'flight' && model.rope !== null && model.onGround && !model.flown;
  function unhook(): void {
    if (!mayUnhook()) return;
    model.rope = null;
    balloon.rope = null;
    ctx.sound('click');
    say('right', 'The rope is off. The arrows on the height scale show the wind.');
    const next = freeGauge();
    gauge.el.replaceWith(next.el);
    gauge = next;
    kites.object.visible = true;
    panel.classList.add('is-free');
    lookAhead();
    showKeys();
  }

  hands.add({
    object: balloon.lever,
    hint: true,
    enabled: () => stage === 'flight',
    onGrab: () => {
      hold.lever = true;
      burn(true);
    },
    onRelease: () => {
      hold.lever = false;
      burn(false);
    },
    onDrag: (ray) => pullBy(ray, 'lever'),
  });
  hands.add({
    object: balloon.cord,
    enabled: () => stage === 'flight',
    onGrab: () => {
      hold.cord = true;
      vent(true);
    },
    onRelease: () => {
      hold.cord = false;
      vent(false);
    },
    onDrag: (ray) => pullBy(ray, 'cord'),
  });
  hands.add({ object: hook.object, hint: true, enabled: mayUnhook, onTap: unhook, onRelease: unhook });
  /** Pushed back up, the lever or the rope lets go even while the hand is still on it. */
  function pullBy(ray: THREE.Ray, which: 'lever' | 'cord'): void {
    balloon[which].getWorldPosition(v);
    const up = alongLine(ray, v, UP) > (which === 'lever' ? 0.1 : 0.3);
    if (which === 'lever') burn(!up);
    else vent(!up);
  }

  function showKeys(): void {
    const list: Key[] = [
      { id: 'burn', label: 'Burner', keys: ['Space', 'ArrowUp', 'KeyW'], cap: 'Space', icon: 'up', main: true, hold: burn },
      { id: 'vent', label: 'Vent', keys: ['ArrowDown', 'KeyS'], cap: '↓', icon: 'down', hold: vent },
    ];
    if (mayUnhook()) list.push({ id: 'unhook', label: 'Unhook the rope', keys: ['KeyR'], cap: 'R', press: unhook });
    if (model.flown) list.push({ id: 'faster', label: 'Faster', keys: ['KeyF', 'ShiftLeft'], cap: 'F', hold: (on) => (hold.hurry = on) });
    const ids = list.map((k) => k.id).join();
    if (ids === shown) return;
    shown = ids;
    keys.show(stage === 'flight' ? list : []);
  }
  let shown = '';

  /* ------------------------------------------------------------------ frame by frame */

  const start0 = { x: BALLOON.x, z: BALLOON.z };
  function fly(dt: number): void {
    const step = dt * (hold.hurry && model.flown ? HURRY : 1);
    model.burning = hold.burn;
    model.venting = hold.vent;
    const near = Math.hypot(model.x, model.z) < 4;
    model.floor = !near && model.h < 70 ? floorBelow(ctx.world, start0.x + model.x, start0.z + model.z, model.h) : 0;
    const wind = windAt(model.h);
    const w = Math.hypot(wind.x, wind.z);
    const blocked = !near && model.rope === null && model.h < 60 && w > 0.05 && wallAhead(ctx.world, start0.x + model.x, model.h + 0.7, start0.z + model.z, wind.x / w, wind.z / w, 1.3 + w * step);
    const was = model.flown;
    const landed = model.step(step, blocked ? { x: 0, z: 0 } : wind);
    if (was !== model.flown) showKeys();
    if (mayUnhook() !== hook.object.visible) showKeys();

    const [x, z] = [start0.x + model.x, start0.z + model.z];
    balloon.object.position.set(x, model.h, z);
    // it leans a little into a change of wind, and swings slowly
    const calm = ctx.reducedMotion ? 0 : 1;
    balloon.object.rotation.set(Math.sin(clock * 0.6) * 0.012 * calm * (model.onGround ? 0 : 1), 0, Math.sin(clock * 0.47) * 0.012 * calm * (model.onGround ? 0 : 1));
    balloon.object.updateMatrixWorld();
    rig.height = model.h;
    // near the parked balloon and the ground its own basket would push the camera in; over the museum the roofs count
    player.freeCamera = near && model.h < 12;
    balloon.flame = model.burning && !model.cut;
    balloon.pull = { lever: hold.burn ? 1 : 0, cord: hold.vent ? 1 : 0 };
    player.flight = { pose: 'stand', left: hold.burn ? 1 : 0, right: hold.vent ? 1 : 0 };
    player.position.set(x, model.h + BASKET.floor + 0.35, z);

    if (model.rope !== null && !hovered) {
      const inside = model.h >= HOVER.low && model.h <= HOVER.high && !model.onGround;
      hover = inside ? hover + step : 0;
      if (hover >= HOVER.seconds) {
        hovered = true;
        ctx.sound('right');
        say('right', `${HOVER.seconds} s between the marks. Now land gently.`, 3.5);
      }
    }
    if (model.rope === null)
      for (const k of KITES) {
        if (reached.has(k.id) || !caught(k.x - model.x, k.z - model.z, k.h - (model.h + 1))) continue;
        reached.add(k.id);
        kites.ring(k.id);
        ctx.sound('bell');
        say('right', `You reached the ${k.name}. ${POINTS.kite} points!`);
        gauge.el.querySelector(`[data-kite="${k.id}"]`)?.classList.add('is-rung');
        lookAhead();
      }
    if (landed !== null && (model.flown || landed > AIR.safe)) touchDown(landed);
  }

  function touchDown(fast: number): void {
    ctx.sound('thud');
    burn(false);
    vent(false);
    balloon.flame = false;
    if (fast > AIR.safe) {
      stage = 'crash';
      keys.stop();
      hands.stop();
      quiet();
      panel.replaceChildren(gameOver(crashText(fast), () => host.respawn()));
      panel.dataset.stage = 'crash';
      return;
    }
    const place = placeOf(start0.x + model.x, start0.z + model.z);
    if (place === 'sea') ctx.sound('splash');
    landing = { speed: fast, points: landingPoints(fast), place };
    say('right', fast <= AIR.soft ? `A soft landing at ${fast.toFixed(1)}\u00a0m/s!` : `Down at ${fast.toFixed(1)}\u00a0m/s. Under ${AIR.soft}\u00a0m/s is softer.`, 3);
    stage = 'down';
    since = 0;
    panel.dataset.stage = stage;
    shown = '';
    keys.show([]);
  }

  const seen = { x: 0, y: 0 };
  let idle = 0;
  /** where the camera stands; in free flight it turns to look past the basket at the next kite */
  let face = 0.95;
  function lookAhead(): void {
    const goal = target();
    if (!goal) return;
    face = Math.atan2(model.x - goal.x, model.z - goal.z) + 0.16;
    idle = 0;
  }
  function aim(dt: number): void {
    if (Math.abs(player.camYaw - seen.x) > 0.02 || Math.abs(player.camPitch - seen.y) > 0.02) idle = 9;
    idle += dt;
    if (idle < 2) {
      const k = damp(clock < 0.2 ? 60 : 2, dt);
      player.camYaw = lerpAngle(player.camYaw, face, k);
      player.camPitch += (0.1 - player.camPitch) * k;
      player.camDist += (8 - player.camDist) * k;
    }
    seen.x = player.camYaw;
    seen.y = player.camPitch;
  }

  /* ---- the arrows stand beside the basket, on the side away from the graph ---- */
  const at = new THREE.Vector3();
  function forces(): void {
    const on = stage === 'flight';
    for (const a of arrows) a.object.visible = on;
    if (!on) return;
    const m = model.now;
    const [c, s] = [Math.cos(player.camYaw), Math.sin(player.camYaw)];
    const aside = innerWidth < 600 ? 1.45 : 1.9;
    at.set(start0.x + model.x - c * aside, model.h + 1.95, start0.z + model.z + s * aside);
    lift.set(at, UP, (m.up * SCALE) / THICK);
    // the two weights one under the other: together they are the total weight
    hot.set(at, DOWN, (m.air * SCALE) / THICK);
    v.copy(at).y -= m.air * SCALE;
    own.set(v, DOWN, (LOAD_WEIGHT * SCALE) / THICK);
  }

  let words = '';
  let wordsFor = 0;
  let state: State = 'ground';
  const told = { burn: 0, vent: 0 };
  function tell(dt: number): void {
    const m = model.now;
    if (stage === 'flight') {
      let next: string;
      let warn = false;
      const clear = m.h - model.floor;
      if (model.cut) [next, warn] = [SAY.cut, true];
      else if (m.temp >= AIR.warn && hold.burn) [next, warn] = [SAY.hot, true];
      else if (m.v < -3.2 && clear < 75 && clear > 1) [next, warn] = [SAY.fast, true];
      else if (hold.burn && (told.burn += dt) < 5) next = SAY.burning;
      else if (hold.vent && (told.vent += dt) < 4) next = SAY.venting;
      else if (Math.hypot(model.x, model.z) > 700) next = SAY.far;
      else {
        state = stateOf(m);
        next = CAPTION[state];
      }
      wordsFor += dt;
      // a caption stays long enough to be read, unless there is danger
      if (next !== words && (warn || wordsFor > 1.4 || !words)) {
        caption.textContent = words = next;
        caption.classList.toggle('is-warn', warn);
        wordsFor = 0;
      }
      net.textContent = resultantText(m);
      const name = m.hold > 0 ? 'Push of the ground' : m.hold < 0 ? 'Pull of the rope' : 'Air resistance';
      if (otherName.textContent !== name) otherName.textContent = name;
      other.textContent = m.hold ? `${tens(m.hold)} ${m.hold > 0 ? 'up' : 'down'}` : dragText(m);
      const end = timeEnd(model.t, 40);
      chart.draw(model.samples, { from: Math.max(0, end - 180), to: end });
      gauge.set(m.h);
      heat.set(m.temp, m.temp >= AIR.warn);
      heat.setMarks([{ at: Math.round(floatsAt(m.h)), label: 'Floats' }, { at: AIR.limit, label: 'Too hot', warn: true }]);
      const goal = target();
      where.hidden = !goal;
      if (goal) {
        const d = Math.hypot(goal.x - model.x, goal.z - model.z);
        aimName.textContent = goal.name;
        const dh = goal.h === null ? null : Math.round(goal.h - (model.h + 1));
        aimAt.textContent = `${metres(d)}${dh === null || Math.abs(dh) <= CATCH.height ? '' : `, ${Math.abs(dh)}\u00a0m ${dh > 0 ? 'higher' : 'lower'}`}`;
        needle.style.transform = `rotate(${(player.camYaw + Math.PI - Math.atan2(goal.x - model.x, goal.z - model.z)).toFixed(3)}rad)`;
      }
      for (const a of arrowsOnScale) a.el.style.transform = `rotate(${(player.camYaw + Math.PI - Math.atan2(a.x, a.z)).toFixed(3)}rad)`;
    } else if (stage === 'down') {
      caption.classList.remove('is-warn');
      caption.textContent = 'You are down.';
      gauge.set(m.h);
    }
  }
  /** what the chip points at: the nearest kite that has not been reached, and then the field */
  function target(): { name: string; x: number; z: number; h: number | null } | null {
    if (model.rope !== null) return null;
    const next = KITES.filter((k) => !reached.has(k.id));
    if (next.length) {
      const k = next.reduce((a, b) => (a.h <= b.h ? a : b));
      return { name: k.name.replace(/^./, (c) => c.toUpperCase()), x: k.x, z: k.z, h: k.h };
    }
    return { name: 'Field', x: (AREA.minX + AREA.maxX) / 2 - start0.x, z: (AREA.minZ + AREA.maxZ) / 2 - start0.z, h: null };
  }

  function noise(): void {
    const f = balloon.flame ? 1 : 0;
    roar?.set(f * (0.42 + 0.08 * Math.sin(clock * 23)), 700 + 120 * Math.sin(clock * 17));
    low?.set(f * 0.3, 170);
    hiss?.set(hold.vent && stage === 'flight' ? 0.12 : 0, 2600);
    breeze?.set(stage === 'flight' ? Math.min(0.08, 0.02 + Math.abs(model.v) * 0.014) : 0, 380 + Math.abs(model.v) * 60);
  }
  function quiet(): void {
    for (const s of [roar, low, hiss, breeze]) s?.set(0);
  }

  function score(): number {
    if (!landing) return reached.size * POINTS.kite + (hovered ? POINTS.hover : 0);
    if (model.rope !== null) return (hovered ? POINTS.hover : 0) + POINTS.roped;
    return reached.size * POINTS.kite + landing.points + (landing.place === 'field' ? POINTS.field : 0);
  }
  function showBack(): void {
    const samples = model.samples;
    back = lookBack<Flight>({
      title: 'Your flight',
      chart: new Chart<Flight>(panes(0.56, 'velocity / m/s (up is positive)'), READING),
      samples,
      bands: [],
      at: samples.reduce((a, b) => (b.v > a.v ? b : a)).t,
      whole: 'Whole flight',
      moment: (t) => momentAt(samples, t),
      figure: drawBalloon,
      rows: (m) => [
        { label: 'Time', value: `${m.t.toFixed(1)}\u00a0s` },
        { label: 'Height', value: metres(m.h) },
        { label: 'Velocity', value: Math.abs(m.v) < 0.05 ? '0.0\u00a0m/s' : `${Math.abs(m.v).toFixed(1)}\u00a0m/s ${m.v > 0 ? 'up' : 'down'}` },
        { label: 'Air inside', value: `${Math.round(m.temp)}\u00a0°C` },
        { label: 'Upthrust', value: tens(m.up), colour: INK.lift },
        { label: 'Weight of hot air', value: tens(m.air), colour: INK.weight },
        { label: 'Weight of balloon', value: tens(LOAD_WEIGHT), colour: '#e08a1a' },
        m.hold ? { label: m.hold > 0 ? 'Push of the ground' : 'Pull of the rope', value: `${tens(m.hold)} ${m.hold > 0 ? 'up' : 'down'}` } : { label: 'Air resistance', value: dragText(m), colour: INK.drag },
        { label: 'Resultant force', value: resultantText(m) },
      ],
      words: (m) => BACK[stateOf(m)],
      note: NOTE,
      done: () => (over = true),
    });
    panel.append(back.el);
    stage = 'back';
    panel.dataset.stage = stage;
  }

  /** The balloon at a moment of the flight, from the side, with the forces to scale. */
  function drawBalloon(c: CanvasRenderingContext2D, w: number, hh: number, m: Flight): void {
    const g = c.createLinearGradient(0, 0, 0, hh);
    g.addColorStop(0, '#bfe0f2');
    g.addColorStop(1, '#e9f5f7');
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(0, 0, w, hh, 10);
    c.fill();
    const s = hh / 200;
    const small = w < 240;
    const cx = w * (small ? 0.36 : 0.42);
    const cy = hh * 0.44;
    // the envelope, redder inside the hotter it is
    const r = 46 * s;
    const shape = new Path2D();
    shape.moveTo(cx - r * 0.24, cy + r * 1.28);
    shape.bezierCurveTo(cx - r * 0.5, cy + r * 0.8, cx - r, cy + r * 0.55, cx - r, cy);
    shape.arc(cx, cy, r, Math.PI, 0);
    shape.bezierCurveTo(cx + r, cy + r * 0.55, cx + r * 0.5, cy + r * 0.8, cx + r * 0.24, cy + r * 1.28);
    shape.closePath();
    const warm = clamp((m.temp - 70) / 50, 0, 1);
    c.fillStyle = `rgb(${Math.round(lerp(250, 240, warm))}, ${Math.round(lerp(214, 120, warm))}, ${Math.round(lerp(140, 80, warm))})`;
    c.fill(shape);
    c.save();
    c.clip(shape);
    c.strokeStyle = 'rgba(20,33,58,0.28)';
    c.lineWidth = 1.2;
    for (const k of [0.35, 0.72]) {
      c.beginPath();
      c.ellipse(cx, cy + r * 0.1, r * k, r * 1.35, 0, 0, TAU);
      c.stroke();
    }
    c.restore();
    c.strokeStyle = '#14213a';
    c.lineWidth = 1.6;
    c.stroke(shape);
    c.lineWidth = 1;
    for (const x of [-1, 1]) {
      c.beginPath();
      c.moveTo(cx + x * r * 0.22, cy + r * 1.28);
      c.lineTo(cx + x * 7 * s, cy + r * 1.62);
      c.stroke();
    }
    c.fillStyle = '#9a6a3a';
    c.fillRect(cx - 7 * s, cy + r * 1.62, 14 * s, 10 * s);
    c.strokeRect(cx - 7 * s, cy + r * 1.62, 14 * s, 10 * s);
    const per = (hh * 0.4) / 31000;
    paperArrow(c, cx, cy, -m.up * per, INK.lift, 8);
    paperArrow(c, cx, cy, m.air * per, INK.weight, 8);
    paperArrow(c, cx, cy + m.air * per, LOAD_WEIGHT * per, '#e08a1a', 8);
    const name = (text: string, right: number, y: number): void => {
      // never over the edge of the picture
      const x = Math.min(right, w - c.measureText(text).width - 5);
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.lineWidth = 3.5;
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(240, 249, 252, 0.95)';
      c.strokeText(text, x, y);
      c.fillStyle = INK.plain;
      c.fillText(text, x, y);
    };
    const tx = cx + r + 8 * s;
    name('upthrust', cx + 14, Math.max(10, cy - m.up * per + 8));
    if (!small) name('weight of', tx, cy + m.air * per * 0.45);
    name(small ? 'hot air' : 'the hot air', tx, cy + m.air * per * 0.45 + 15);
    name(small ? 'balloon' : 'weight of the balloon', cx + 14, cy + (m.air + LOAD_WEIGHT) * per);
  }

  /** The basket hangs in the middle of what is free: between the two scales on an upright phone, else between them and the graph. */
  function middle(): ReturnType<typeof roomBeside> {
    if (stage !== 'flight') return null;
    const upright = innerWidth <= 820 && innerHeight > 480;
    const m = roomBeside(card, upright ? [] : [gauge.el, heat.el], foot, 0.54, 0.66);
    // a little to the right and down: the arrows with their names stand on the left, the chip for the kites above
    return m && { ...m, x: m.x + (upright ? 24 : 0), y: m.y + (upright ? 16 : innerHeight > 480 ? 0 : 12) };
  }

  const beside = { x: BALLOON.x - 3.4, z: BALLOON.z + 5.2 };
  return {
    shot: { position: new THREE.Vector3(BALLOON.x - 6, 2.4, BALLOON.z + 17), target: new THREE.Vector3(BALLOON.x + 7, 6.2, BALLOON.z), fov: 50 },
    foot: { from: { x: BALLOON.x, z: BALLOON.z, yaw: 0 }, at: () => {}, carried: true, middle },
    start() {
      started = true;
    },
    pause(on) {
      paused = on;
      if (on) quiet();
    },
    update(dt) {
      if (!started || paused || over) return;
      clock += dt;
      since += dt;
      if (!begun) {
        begun = true;
        roar = ctx.voice('noise', 700);
        low = ctx.voice('sawtooth', 58);
        hiss = ctx.voice('noise', 2600);
        breeze = ctx.voice('noise', 380);
        balloon.object.add(seat, spill.object, hook.object);
        air.add(kites.object);
        kites.object.visible = false;
        for (const a of arrows) ctx.world.dynamic.add(a.object);
        balloon.flying = true;
        balloon.rope = AIR.rope;
        player.kinematic = true;
        player.seat = seat;
        player.freeCamera = true;
        hands.start();
        keys.start();
        player.camYaw = 0.95;
        player.camPitch = 0.1;
        player.camDist = 8;
        seen.x = player.camYaw;
        seen.y = player.camPitch;
        showKeys();
      }
      if (stage === 'crash') return;
      if (flash && (flashFor -= dt) <= 0) flash = null;
      if (stage === 'flight') fly(dt);
      if ((stage as Stage) === 'crash') return;
      if (stage === 'down' && since > 2.6) showBack();
      hook.object.visible = mayUnhook();
      aim(dt);
      forces();
      kites.update(dt, clock, windAt, ctx.reducedMotion);
      spill.update(dt, balloon.flame);
      hands.update(dt);
      tell(dt);
      noise();
      back?.draw();
    },
    hud: (): MiniHud => {
      const m = model.now;
      const show = stage === 'flight' && !paused && begun;
      const small = innerWidth < 600 || innerHeight < 480;
      const tag = (id: string, y: number, text: string, sub: string) => ({ id, position: at.clone().setY(y), text, sub });
      return {
        timeLeft: null,
        score: score(),
        round: 1,
        task: task(),
        readout: [],
        controls: [],
        labels: !show ? [] : [
          tag('fl-lift', at.y + m.up * SCALE + 0.12, 'Upthrust', tens(m.up)),
          tag('fl-hot', at.y - m.air * SCALE * 0.55, small ? 'Hot air' : 'Weight of hot air', tens(m.air)),
          tag('fl-own', at.y - (m.air + LOAD_WEIGHT) * SCALE - 0.62, small ? 'Balloon' : 'Weight of balloon', tens(LOAD_WEIGHT)),
          ...(model.rope === null ? KITES.filter((k) => !reached.has(k.id)).map((k) => ({ id: `kite-${k.id}`, position: new THREE.Vector3(start0.x + k.x, k.h + 12, start0.z + k.z), text: k.name.replace(/^./, (c) => c.toUpperCase()), sub: metres(k.h) })) : []),
        ],
        flash,
      };
    },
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
    breakdown() {
      if (!landing) return [];
      const down = { label: `Landed at ${landing.speed.toFixed(1)}\u00a0m/s`, points: model.rope !== null ? POINTS.roped : landing.points };
      if (model.rope !== null) return [{ label: `${HOVER.seconds} s between ${HOVER.low} m and ${HOVER.high} m`, points: hovered ? POINTS.hover : 0 }, down];
      const field = landing.place === 'field';
      return [{ label: `${reached.size} of ${KITES.length} kites`, points: reached.size * POINTS.kite }, down, { label: field ? 'On the field' : 'Not on the field', points: field ? POINTS.field : 0 }];
    },
    stop() {
      rig.ready = false;
      hands.dispose();
      keys.stop();
      for (const s of [roar, low, hiss, breeze]) s?.stop();
      roar = low = hiss = breeze = null;
      back?.dispose();
      panel.remove();
      for (const a of arrows) a.dispose();
      kites.dispose();
      spill.dispose();
      hook.dispose();
      seat.removeFromParent();
      balloon.home();
      rig.height = null;
      if (!begun) return;
      player.seat = null;
      player.flight = null;
      player.kinematic = false;
      player.freeCamera = false;
      player.camDist = 5.4;
      player.teleport(beside.x, beside.z, Math.PI);
      if (landing && landing.place !== 'field') host.note('Back on the field', FETCHED[landing.place]);
    },
  };

  function task(): string {
    if (stage === 'down') return 'Well landed!';
    if (stage !== 'flight') return 'Look back at your flight.';
    if (model.rope !== null) {
      if (!model.flown) return 'Hold the yellow lever to heat the air. Or unhook the rope for a free flight.';
      if (hovered) return `Land at ${AIR.safe} m/s or slower. ${AIR.soft} m/s is soft.`;
      return hover > 0.5 ? `Stay between the marks: ${Math.floor(hover)} s of ${HOVER.seconds} s.` : `Stay between ${HOVER.low} m and ${HOVER.high} m for ${HOVER.seconds} s.`;
    }
    if (!model.flown) return 'Hold the yellow lever to heat the air.';
    if (reached.size < KITES.length) return 'Choose a height with the wind you want. Fly to the kites.';
    return 'All the bells have rung. Land on the field.';
  }

  /** the big snap hook on the basket's rim that holds the rope */
  function buildHook(): { object: THREE.Group; dispose(): void } {
    const object = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x35c8ec, roughness: 0.4, metalness: 0.3, emissive: 0x06303c, emissiveIntensity: 0.6 });
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 24).scale(0.75, 1.25, 1), metal);
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.12, 4, 10), metal);
    bar.position.set(0.07, 0.01, 0);
    object.add(loop, bar);
    object.position.set(BASKET.half + 0.07, BASKET.rim - 0.22, BASKET.half * 0.55);
    object.rotation.y = Math.PI / 2;
    return {
      object,
      dispose() {
        object.removeFromParent();
        loop.geometry.dispose();
        bar.geometry.dispose();
        metal.dispose();
      },
    };
  }
};

