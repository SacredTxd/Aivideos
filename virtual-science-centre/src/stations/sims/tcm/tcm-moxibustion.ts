// The moxa bench. Every step of making a stick is done by hand: leaves are carried to the mortar, the pestle is lifted
// and pushed down, the sieve is shaken from side to side, the floss is spread by rubbing, the paper is rolled up, the
// brush glues the edge, and the stick is held in the flame. Then the lit stick is moved up and down its rail over a
// patch that measures the temperature of the model skin, and a sheet of foil is slid in between. Taps, buttons and
// keys do the same. The model (tcm-moxibustion.model.ts) holds the numbers; this file reads the hand and moves the bench.
import * as THREE from 'three';
import { clamp, lerp } from '../../../core/math';
import { HANG, SPOT, type MoxaRig } from '../../../world/exhibits/tcm/tcm-moxibustion';
import { Views, localView } from '../../../world/fair/views';
import { MOXA } from '../../data/tcm/tcm-moxibustion';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { MoxaModel, feeling, shown, skinAt, type Stage } from './tcm-moxibustion.model';

const UP = new THREE.Vector3(0, 1, 0);
const FACING = new THREE.Vector3(0, 0, 1);
/** what is in the mortar or the sieve after each round: green leaf, then paler and yellower as the dust goes */
const COLOURS = [0x77854f, 0x9ea676, 0xd0c890, 0xf2dc9a].map((c) => new THREE.Color(c));
const PATCH = { cool: new THREE.Color(0x5f8fb8), warm: new THREE.Color(0x47a868), hot: new THREE.Color(0xd4452f) };
/** how far the sieve travels for one shake, and how far the pestle has to come up for the next stroke */
const SHAKE = 0.045;
const LIFTED = 0.13;
/** the finished roll, 1.5 cm across */
const R = 0.75 * 0.016;
const WIDE = SPOT.wide;
const FAR_EDGE = SPOT.paper.z - SPOT.long;

/** something done by itself after a tap or a button */
type Auto = 'leaves' | 'stroke' | 'shake' | 'carry' | 'spread' | 'roll' | 'glue' | 'light';
const LASTS: Record<Auto, number> = { leaves: 0.7, stroke: 0.42, shake: 0.4, carry: 0.8, spread: 0.7, roll: 1.4, glue: 1.2, light: 1.9 };
const FOR: Partial<Record<Stage, Auto>> = { leaves: 'leaves', pound: 'stroke', sieve: 'shake', carry: 'carry', spread: 'spread', roll: 'roll', glue: 'glue', light: 'light' };

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as MoxaRig;
  const model = new MoxaModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const quick = ctx.reducedMotion;
  const see = (k: keyof MoxaRig['views'], halfWidth: number) => ({ shot: localView(rig.root, rig.views[k]), halfWidth });
  const views = new Views<keyof MoxaRig['views'] | 'all'>(ctx.camera, { all: { shot: ctx.shot, halfWidth: 1.2 }, pound: see('pound', 0.74), paper: see('paper', 0.4), light: see('light', 0.46), heat: see('heat', 0.56) }, 'all');

  const inverse = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const v = new THREE.Vector3();
  const e = new THREE.Euler();
  const colour = new THREE.Color();

  /** the bundle, the pestle, the sieve, the floss, the brush, the stick and the foil: where each one is, and where it is heading */
  const bundle = { at: SPOT.basket.clone(), held: false };
  let pestle: number = SPOT.pestle.down;
  let lifted = false;
  const sieve = { x: 0, from: 0, way: 0, held: false };
  const floss = { at: new THREE.Vector3(), held: false };
  const brush = { at: SPOT.brush.clone(), held: false, done: 0 };
  const stick = { at: new THREE.Vector3(), upright: 0, held: false, glow: 0 };
  const foil = { at: SPOT.foil.clone(), held: false, grip: null as number | null };
  let flight: { t: number; from: THREE.Vector3; to: THREE.Vector3; size: number; then: () => void } | null = null;
  let auto: { kind: Auto; t: number; from: number } | null = null;
  let dry = 0;
  let spin = 0;
  let clock = 0;
  let said = '';
  let saidFor = 0;
  let running = false;
  let drawIn = 0;
  let touched = false;
  let wasHot = false;
  let hiss: ReturnType<SimContext['voice']> | null = null;
  let rub = 0;
  /** how far up the paper the hand has pulled the roll, which follows it: a tight roll takes a moment */
  let pulled = 0;

  const local = (world: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return ray.copy(world).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };
  const say = (text: string, seconds = 6) => {
    said = text;
    saidFor = seconds;
  };
  const busy = (): boolean => !!flight || !!auto;
  const M = SPOT.mortar;
  const inMortar = new THREE.Vector3(M.x, M.y + 0.075, M.z);
  const onSieve = new THREE.Vector3(SPOT.sieve.x, SPOT.sieve.y - 0.006, SPOT.sieve.z);
  const onPaper = new THREE.Vector3(SPOT.paper.x, SPOT.paper.y + 0.03, SPOT.paper.z - SPOT.long / 2);
  /** how big the lump looks: the floss is much fluffier than the leaf, so it shrinks less than its mass does */
  const bulk = (round: number): number => (MOXA.left[round] / MOXA.leaves) ** 0.26;
  const fly = (from: THREE.Vector3, to: THREE.Vector3, size: number, then: () => void) => {
    flight = { t: 0, from: from.clone(), to: to.clone(), size, then };
  };

  /* ---------------- making the stick ---------------- */
  const addLeaves = () => {
    if (model.stage !== 'leaves') return;
    model.addLeaves();
    bundle.held = false;
    ctx.sound('pop');
    saidFor = 0;
  };
  const stroke = () => {
    if (model.stage !== 'pound') return;
    ctx.sound('thud');
    saidFor = 0;
    if (model.stroke()) fly(inMortar, onSieve, bulk(model.round), () => {});
  };
  const shake = () => {
    if (model.stage !== 'sieve' || flight) return;
    ctx.sound('whoosh');
    rig.dust(16);
    saidFor = 0;
    if (!model.shake()) return;
    ctx.sound('ping');
    if ((model.stage as Stage) === 'pound') {
      say(model.round === 1 ? 'The green dust has fallen through. What stays behind is paler. Pound it again.' : 'Paler and softer again. One more round of pounding and sieving.', 7);
      fly(onSieve, inMortar, bulk(model.round), () => {});
    } else {
      floss.at.copy(onSieve);
      say(`Only soft hairs are left: ${model.mass} g of moxa floss from ${MOXA.leaves} g of leaves. Carry it to the paper.`, 9);
    }
  };
  const toPaper = () => {
    if (model.stage !== 'carry') return;
    floss.held = false;
    model.toPaper();
    ctx.sound('pop');
    saidFor = 0;
  };
  const spreadBy = (part: number) => {
    if (model.stage !== 'spread') return;
    const was = Math.floor(model.spread * 5);
    model.spreadBy(part);
    if (Math.floor(model.spread * 5) !== was) ctx.sound('tick');
    saidFor = 0;
  };
  const rollTo = (part: number) => {
    if (model.stage !== 'roll') return;
    const was = Math.floor(model.rolled * 8);
    model.rollTo(part);
    if (Math.floor(model.rolled * 8) !== was) ctx.sound('tick');
    if (model.rolled >= 1) ctx.sound('pop');
    saidFor = 0;
  };
  const glueBy = (part: number) => {
    if (model.stage !== 'glue') return;
    brush.done = Math.min(1, brush.done + part);
    if (brush.done < 1) return;
    model.glue();
    ctx.sound('find');
    dry = 2.2;
    brush.held = false;
    say('The glue dries here in two seconds. A real stick is left to dry first. Then hold one end in the flame.', 7);
    stick.at.set(SPOT.paper.x - WIDE / 2, SPOT.paper.y + R, FAR_EDGE);
  };
  const alight = () => {
    if (model.stage !== 'light') return;
    model.light();
    ctx.sound('hiss');
    stick.held = false;
    touched = false;
    say('The end glows without a flame. This is smouldering. Lower the stick towards the skin, and wait for the patch to settle.', 8);
  };
  const begin = (kind: Auto | undefined) => {
    if (!kind || busy() || dry > 0) return;
    auto = { kind, t: 0, from: kind === 'spread' ? model.spread : kind === 'roll' ? model.rolled : 0 };
    saidFor = 0;
  };

  hands.add({
    object: rig.grips.leaves,
    hint: true,
    enabled: () => model.stage === 'leaves' && !auto,
    onGrab: () => {
      bundle.held = true;
    },
    onDrag(world) {
      const p = onPlane(local(world), v.copy(M), FACING, hit);
      if (p) bundle.at.set(clamp(p.x, -1.2, -0.3), clamp(p.y, SPOT.top + 0.1, SPOT.top + 0.42), M.z);
    },
    onRelease() {
      bundle.held = false;
      if (Math.abs(bundle.at.x - M.x) < 0.14) addLeaves();
      else say('Drop the leaves into the stone mortar.');
    },
    onTap: () => begin('leaves'),
  });
  hands.add({
    object: rig.grips.pestle,
    hint: true,
    enabled: () => model.stage === 'pound' && !busy(),
    onDrag(world) {
      if (model.stage !== 'pound' || flight) return;
      const p = onPlane(local(world), v.copy(M), FACING, hit);
      if (!p) return;
      pestle = clamp(p.y - M.y - 0.17, SPOT.pestle.down, SPOT.pestle.up);
      if (pestle > LIFTED) lifted = true;
      else if (lifted && pestle < SPOT.pestle.down + 0.015) {
        lifted = false;
        stroke();
      }
    },
    onRelease() {
      if (lifted) say('Lift the pestle, then push it all the way down on the leaves.');
      lifted = false;
    },
    onTap: () => begin('stroke'),
  });
  hands.add({
    object: rig.grips.sieve,
    hint: true,
    enabled: () => model.stage === 'sieve' && !busy(),
    onGrab(world) {
      const p = onPlane(local(world), v.copy(SPOT.sieve), UP, hit);
      sieve.held = true;
      sieve.from = p ? p.x : SPOT.sieve.x;
      sieve.way = 0;
      rub = 0;
    },
    onDrag(world) {
      if (model.stage !== 'sieve') return;
      const p = onPlane(local(world), v.copy(SPOT.sieve), UP, hit);
      if (!p) return;
      const x = clamp(p.x - sieve.from, -0.075, 0.075);
      const moved = x - rub;
      // one shake is a move to one side; the next has to go the other way
      if (Math.abs(moved) >= SHAKE && Math.sign(moved) !== sieve.way) {
        sieve.way = Math.sign(moved);
        rub = x;
        shake();
      } else if (Math.sign(moved) === sieve.way) rub = sieve.way > 0 ? Math.max(rub, x) : Math.min(rub, x);
      sieve.x = x;
    },
    onRelease: () => {
      sieve.held = false;
    },
    onTap: () => begin('shake'),
  });
  hands.add({
    object: rig.grips.floss,
    hint: true,
    enabled: () => model.stage === 'carry' && !busy(),
    onGrab: () => {
      floss.held = true;
    },
    onDrag(world) {
      const p = onPlane(local(world), v.set(0, SPOT.top + 0.16, 0), UP, hit);
      if (p) floss.at.set(clamp(p.x, -0.6, 0.5), SPOT.top + 0.16, clamp(p.z, -0.62, -0.06));
    },
    onRelease() {
      floss.held = false;
      if (Math.abs(floss.at.x - SPOT.paper.x) < WIDE / 2 + 0.03) toPaper();
      else say('Put the floss down on the sheet of paper.');
    },
    onTap: () => begin('carry'),
  });
  const last = new THREE.Vector3();
  hands.add({
    object: rig.grips.layer,
    hint: true,
    enabled: () => model.stage === 'spread' && !busy(),
    onGrab(world) {
      const p = onPlane(local(world), v.copy(SPOT.paper), UP, hit);
      if (p) last.copy(p);
    },
    onDrag(world) {
      const p = onPlane(local(world), v.copy(SPOT.paper), UP, hit);
      if (!p) return;
      // spread by rubbing: about a metre of movement over the paper
      if (Math.abs(p.x - SPOT.paper.x) < WIDE / 2 + 0.04) spreadBy(Math.min(0.08, Math.hypot(p.x - last.x, p.z - last.z)) / 1.1);
      last.copy(p);
    },
    onTap: () => begin('spread'),
  });
  hands.add({
    object: rig.grips.edge,
    hint: true,
    enabled: () => model.stage === 'roll' && !busy(),
    onDrag(world) {
      const p = onPlane(local(world), v.copy(SPOT.paper), UP, hit);
      if (p) pulled = Math.max(pulled, (SPOT.paper.z - p.z) / SPOT.long + 0.04);
    },
    onTap: () => begin('roll'),
  });
  hands.add({
    object: rig.grips.brush,
    hint: true,
    enabled: () => model.stage === 'glue' && !busy(),
    onGrab(world) {
      brush.held = true;
      const p = onPlane(local(world), v.copy(SPOT.paper), UP, hit);
      if (p) last.copy(p);
    },
    onDrag(world) {
      if (model.stage !== 'glue') return;
      const p = onPlane(local(world), v.set(0, SPOT.paper.y + 2 * R, 0), UP, hit);
      if (!p) return;
      const near = Math.abs(p.z - FAR_EDGE) < 0.09 && Math.abs(p.x - SPOT.paper.x) < WIDE / 2 + 0.02;
      // close to the roll the brush settles on its edge, and is drawn along it
      brush.at.set(clamp(p.x, -0.2, 0.6), SPOT.paper.y + 2 * R + (near ? 0.012 : 0.05), near ? FAR_EDGE + R * 0.6 : clamp(p.z, -0.66, -0.05));
      if (near) glueBy(Math.min(0.08, Math.abs(p.x - last.x)) / (WIDE * 0.8));
      last.copy(p);
    },
    onRelease: () => {
      brush.held = false;
    },
    onTap: () => begin('glue'),
  });
  hands.add({
    object: rig.grips.stick,
    hint: true,
    enabled: () => model.stage === 'light' && !busy() && dry <= 0,
    onGrab: () => {
      stick.held = true;
    },
    onDrag(world) {
      if (model.stage !== 'light') return;
      const p = onPlane(local(world), v.copy(SPOT.lamp), FACING, hit);
      if (p) stick.at.set(clamp(p.x, -0.2, 0.9), clamp(p.y - WIDE * 0.55, SPOT.top + 0.12, SPOT.top + 0.4), SPOT.lamp.z);
    },
    onRelease() {
      if (stick.held && model.stage === 'light') say('Hold the lower end in the flame until it glows.');
      stick.held = false;
    },
    onTap: () => begin('light'),
  });

  /* ---------------- holding it over the skin ---------------- */
  const heating = (): boolean => model.stage === 'heat' || model.stage === 'done';
  const hold = (distance: number) => {
    const was = model.distance;
    model.hold(distance);
    if (model.distance === was) return;
    touched = true;
    ctx.sound('tick');
    if (!wasHot) saidFor = 0;
  };
  let hang = 0;
  hands.add({
    object: rig.grips.stick,
    hint: true,
    enabled: () => heating(),
    onGrab(world) {
      const p = onPlane(local(world), v.copy(SPOT.skin), FACING, hit);
      hang = p ? rig.tipAt(model.distance, v).y - p.y : 0;
    },
    onDrag(world) {
      const p = onPlane(local(world), v.copy(SPOT.skin), FACING, hit);
      if (p) hold(rig.distanceAt(p.y + hang));
    },
    onTap: () => hold(model.distance - 1),
  });
  const slide = (on: boolean) => {
    if (model.foil === on) return;
    model.slideFoil(on);
    if (model.foil === on) ctx.sound(on ? 'whoosh' : 'click');
    saidFor = 0;
  };
  hands.add({
    object: rig.grips.foil,
    hint: true,
    enabled: () => model.stage === 'foil' || model.stage === 'done',
    onGrab: () => {
      foil.held = true;
      foil.grip = null;
    },
    onDrag(world) {
      const p = onPlane(local(world), v.set(0, SPOT.skin.y + 0.03, 0), UP, hit);
      if (!p) return;
      // it hangs from the finger by the point where it was taken; it is lifted to the skin's height, so its depth is the finger's
      foil.grip ??= (model.foil ? SPOT.skin.x : foil.at.x) - p.x;
      const [x, z] = [p.x + foil.grip, p.z];
      slide(Math.abs(x - SPOT.skin.x) < (model.foil ? 0.1 : 0.06) && Math.abs(z - SPOT.skin.z) < 0.14);
      if (!model.foil) foil.at.set(clamp(x, 0.4, 1.0), SPOT.skin.y + 0.03, clamp(z, -0.45, -0.05));
    },
    onRelease: () => {
      foil.held = false;
    },
    onTap: () => slide(!model.foil),
  });

  /** the button that does the next thing */
  const main = () => {
    if (model.stage === 'foil' || model.stage === 'done') slide(!model.foil);
    else begin(FOR[model.stage]);
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.code === 'KeyF') {
      if (!ev.repeat) main();
    } else if (ev.code === 'ArrowDown') hold(model.distance - 1);
    else if (ev.code === 'ArrowUp') hold(model.distance + 1);
    else return;
    ev.preventDefault();
  };

  /* ---------------- each frame ---------------- */
  const runAuto = (dt: number) => {
    if (!auto) return;
    const was = auto.t;
    auto.t = Math.min(1, auto.t + dt / (LASTS[auto.kind] * (quick ? 0.4 : 1)));
    const t = auto.t;
    const pass = (at: number): boolean => was < at && t >= at;
    switch (auto.kind) {
      case 'leaves':
        bundle.at.lerpVectors(SPOT.basket, M, t).setY(SPOT.top + 0.1 + Math.sin(Math.PI * t) * 0.2);
        if (t === 1) addLeaves();
        break;
      case 'stroke':
        pestle = lerp(SPOT.pestle.down, SPOT.pestle.up, t < 0.6 ? Math.sin((t / 0.6) * Math.PI * 0.5) : 1 - ((t - 0.6) / 0.4) ** 2);
        if (t === 1) stroke();
        break;
      case 'shake':
        sieve.x = Math.sin(t * Math.PI * 2) * 0.05;
        if (pass(0.3)) shake();
        break;
      case 'carry':
        floss.at.lerpVectors(onSieve, onPaper, t);
        floss.at.y += Math.sin(Math.PI * t) * 0.14;
        if (t === 1) toPaper();
        break;
      case 'spread':
        spreadBy(((t - was) * 1) / 2);
        break;
      case 'roll':
        rollTo(auto.from + (1.001 - auto.from) * t);
        break;
      case 'glue': {
        const near = clamp(t / 0.3, 0, 1);
        const run = clamp((t - 0.3) / 0.6, 0, 1);
        v.set(SPOT.paper.x + WIDE * (0.45 - 0.9 * run), SPOT.paper.y + 2 * R + 0.012, FAR_EDGE + R * 0.6);
        brush.at.lerpVectors(SPOT.brush, v, near);
        brush.at.y += Math.sin(Math.PI * near) * 0.05;
        brush.held = t < 1;
        if (t > 0.3) glueBy((t - was) / 0.58);
        break;
      }
      case 'light':
        v.set(SPOT.paper.x - WIDE / 2, SPOT.paper.y + R, FAR_EDGE);
        stick.held = true;
        stick.at.lerpVectors(v, SPOT.flame, clamp(t / 0.35, 0, 1));
        stick.at.y += Math.sin(Math.PI * clamp(t / 0.35, 0, 1)) * 0.1;
        break;
    }
    if (auto && (auto.t >= 1 || (auto.kind === 'light' && model.stage !== 'light'))) auto = null;
  };

  const place = (dt: number) => {
    const k = quick ? 1 : 1 - Math.exp(-dt * 12);
    const s = model.stage;
    // the leaves, and what becomes of them
    if (s === 'leaves' && (bundle.held || auto?.kind === 'leaves')) rig.put('bundle', bundle.at);
    else if (s === 'pound' && model.round === 0 && model.strokes === 0) rig.put('bundle', v.set(M.x, M.y + 0.07, M.z), e.set(0.3, 1, 0));
    else rig.put('bundle', null);
    const size = bulk(model.round);
    const pounded = s === 'pound' && !flight && (model.round > 0 || model.strokes > 0);
    colour.copy(COLOURS[model.round]);
    if (pounded) rig.put('heap', v.set(M.x, M.y + 0.066, M.z), undefined, [0.155 * size, 0.07 * size * (1 - model.strokes * 0.08), 0.155 * size]);
    else rig.put('heap', null);
    if (s === 'sieve' && !flight) {
      // paler with each shake, as the dust drops out
      const done = model.shakes / MOXA.shakes;
      colour.lerp(COLOURS[model.round + 1], done);
      rig.put('sifted', v.set(onSieve.x + sieve.x, onSieve.y, onSieve.z), undefined, [0.19 * size, 0.055 * size, 0.18 * size]);
    } else rig.put('sifted', null);
    for (const w of ['heap', 'sifted', 'floss'] as const) rig.colour(w, colour);
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / (quick ? 0.2 : 0.55));
      v.lerpVectors(flight.from, flight.to, flight.t);
      v.y += Math.sin(Math.PI * flight.t) * 0.16;
      rig.put('floss', v, e.set(flight.t * 2, 0, 0), [0.15 * flight.size, 0.09 * flight.size, 0.14 * flight.size]);
      if (flight.t >= 1) flight = null;
    } else if (s === 'carry') {
      if (!floss.held && !auto) floss.at.lerp(onSieve, k);
      rig.put('floss', floss.at, undefined, [0.14, 0.075, 0.13]);
    } else if (s === 'spread' && model.spread < 0.02) rig.put('floss', onPaper, undefined, [0.14, 0.07, 0.13]);
    else rig.put('floss', null);

    // the tools
    const pounding = s === 'pound' && !flight;
    if (pounding) {
      if (!lifted && auto?.kind !== 'stroke' && !hands.held) pestle += (SPOT.pestle.down + 0.02 - pestle) * k;
      rig.put('pestle', v.set(M.x, M.y + pestle, M.z));
    } else rig.put('pestle', v.set(M.x + 0.02, M.y + 0.05, M.z), e.set(0, 0, -0.32));
    if (!sieve.held && auto?.kind !== 'shake') sieve.x += (0 - sieve.x) * k;
    rig.put('sieve', v.set(SPOT.sieve.x + sieve.x, SPOT.sieve.y, SPOT.sieve.z));
    if (!brush.held) brush.at.lerp(SPOT.brush, k);
    rig.put('brush', brush.at, brush.held ? e.set(0.5, 0, 0.2) : e.set(0, 0.4, Math.PI / 2 - 0.12));

    // the paper and what lies on it
    const early = s === 'leaves' || s === 'pound' || s === 'sieve' || s === 'carry';
    const flat = early || s === 'spread' || s === 'roll';
    const left = SPOT.long * (1 - model.rolled);
    rig.put('sheet', flat && left > 0.002 ? v.set(SPOT.paper.x, SPOT.paper.y + 0.004, FAR_EDGE) : null, undefined, [1, 1, Math.max(left, 0.002)]);
    if (flat && !early && model.spread > 0.02) {
      const grown = 0.35 + 0.65 * model.spread;
      // it starts in the middle and is spread until a margin is left at the far edge, for the glue
      const long = (SPOT.long - 0.05) * grown;
      const start = FAR_EDGE + 0.04 + (SPOT.long - 0.05 - long) / 2;
      const seen = Math.min(long, FAR_EDGE + left - start);
      rig.colour('layer', COLOURS[3]);
      rig.put('layer', seen > 0.01 ? v.set(SPOT.paper.x, SPOT.paper.y + 0.006, start) : null, undefined, [WIDE * 0.92 * grown, 0.05 - 0.032 * model.spread, Math.max(seen, 0.01)]);
    } else rig.put('layer', null);
    if (s === 'roll' || s === 'glue') {
      const fat = 0.35 + 0.65 * Math.sqrt(model.rolled);
      spin = (-(SPOT.long * model.rolled) / R) * 0.6;
      rig.put('roll', v.set(SPOT.paper.x, SPOT.paper.y + 0.005 + R * fat, FAR_EDGE + left), e.set(spin, 0, 0), [1, fat, fat]);
    } else rig.put('roll', null);

    // the stick: lying on the board, in the hand, or in the clamp on its rail
    const tip = model.lit ? rig.tipAt(model.distance, v.set(0, 0, 0)) : null;
    if (tip) {
      stick.at.lerp(tip, quick ? 1 : 1 - Math.exp(-dt * (touched ? 14 : 4)));
      stick.upright += (1 - stick.upright) * k;
    } else if (s === 'light') {
      if (!stick.held) stick.at.lerp(v.set(SPOT.paper.x - WIDE / 2, SPOT.paper.y + R, FAR_EDGE), k);
      stick.upright += ((stick.held ? 1 : 0) - stick.upright) * k;
      const burning = stick.held && stick.at.distanceTo(SPOT.flame) < 0.045;
      stick.glow = clamp(stick.glow + (burning ? dt * 1.1 : -dt * 0.4), 0, 1);
      if (stick.glow >= 1) alight();
    }
    if (tip || s === 'light') rig.put('stick', stick.at, e.set(0, 0, -(1 - stick.upright) * Math.PI * 0.5));
    else rig.put('stick', null);
    const clampAt = rig.tipAt(MOXA.start, v).y;
    rig.put('clamp', v.set(SPOT.skin.x, (model.lit ? stick.at.y : clampAt) + HANG, -0.52));

    // the foil
    if (model.foil) v.set(SPOT.skin.x, SPOT.skin.y + 0.02, SPOT.skin.z);
    else v.copy(SPOT.foil);
    if (!foil.held || model.foil) foil.at.lerp(v, k);
    rig.put('foil', foil.at);
    const f = feeling(model.temperature);
    rig.colour('patch', PATCH[f]);

    const glow = model.lit ? 0.86 + 0.14 * Math.sin(clock * 3.1) * Math.sin(clock * 1.7) : stick.glow;
    rig.setEmber(glow, stick.at);
    rig.setFlame(s === 'light' || s === 'glue' ? 1 + 0.08 * Math.sin(clock * 17) + 0.05 * Math.sin(clock * 29) : 0);
    // away from the picture when it is the flame's turn, so that the streaks are only seen from the glowing tip
    rig.air(dt, model.lit ? 1 : stick.glow * 0.6, model.lit && !quick ? 1 : 0, stick.at, model.foil ? foil.at.y : null);
  };

  const step = (dt: number) => {
    clock += dt;
    dry = Math.max(0, dry - dt);
    runAuto(dt);
    if (pulled > model.rolled) rollTo(Math.min(pulled, model.rolled + dt * 2.2));
    place(dt);
    const was = model.stage;
    const reading = model.step(dt);
    if (reading) {
      ctx.sound('ping');
      say(tell(reading.distance, reading.temperature), 8);
    }
    if (was === 'heat' && model.stage === 'foil') {
      ctx.sound('find');
      say(`Settled at ${shown(skinAt(model.distance)).toFixed(1)} °C with the tip ${model.distance} cm away: warm, and not yet harmful. Now slide the foil in under the tip.`, 9);
    } else if (was === 'foil' && model.stage === 'done') {
      ctx.sound('right');
      saidFor = 0;
    }
    // one plain warning each time the skin becomes too hot
    const hot = model.lit && feeling(model.temperature) === 'hot';
    if (hot && !wasHot) {
      ctx.sound('wrong');
      say('Too hot. Above about 44 °C skin is slowly harmed, and faster the hotter it is. Move the tip away.', 6);
    }
    wasHot = hot;
    hiss?.set(model.lit ? 0.012 : 0, 5200);

    const s = model.stage;
    const want = s === 'leaves' || s === 'pound' || s === 'sieve' || s === 'carry' ? 'pound' : s === 'spread' || s === 'roll' || s === 'glue' ? 'paper' : s === 'light' ? 'light' : 'heat';
    if (views.view !== want) views.look(want);
    views.update(dt, quick);
    drawIn -= dt;
    if (drawIn <= 0) {
      drawIn = 1 / 12;
      paint();
    }
  };
  const tell = (d: number, t: number): string => {
    const f = feeling(t);
    const more = MOXA.readings - model.readings.length;
    const next = more > 0 ? ` Take ${more} more ${more === 1 ? 'reading' : 'readings'}, at least ${MOXA.apart} cm apart.` : model.warmed ? '' : ' Now find the distance that keeps the skin in the green band.';
    return `${d} cm: ${t.toFixed(1)} °C, ${f === 'cool' ? 'hardly warm' : f === 'warm' ? 'warm' : 'too hot'}.${next}`;
  };
  const paint = () =>
    rig.draw({ mode: model.lit ? 'heat' : 'make', mass: model.mass, grade: model.grade, round: model.round, temperature: model.temperature, distance: model.distance, readings: model.readings, foil: model.foil });

  /* ---------------- what the panel says ---------------- */
  const HINTS: Record<Stage, string> = {
    leaves: 'Drag a handful of dried mugwort leaves from the basket into the stone mortar.',
    pound: 'Lift the pestle and push it down on the leaves, three times. The green parts break into dust.',
    sieve: 'Shake the sieve from side to side. What falls through, and what stays?',
    carry: 'Carry the floss from the sieve to the sheet of mulberry paper.',
    spread: 'Rub over the floss to spread it into an even layer.',
    roll: 'Take the near edge of the paper and roll it up tightly, away from you.',
    glue: 'Draw the brush along the last edge of the paper to glue it down.',
    light: 'Take the stick and hold its lower end in the flame until it glows.',
    heat: '',
    foil: 'Slide the shiny foil in between the tip and the skin. What happens to the temperature?',
    done: 'The foil reflected the infrared radiation, and the skin cooled at once. So most of the energy had come as radiation.',
  };
  const MAIN: Record<Stage, string> = {
    leaves: 'Put leaves in the mortar',
    pound: 'Pound once',
    sieve: 'Shake the sieve once',
    carry: 'Carry the floss to the paper',
    spread: 'Spread the floss',
    roll: 'Roll the paper up',
    glue: 'Glue the edge',
    light: 'Light the stick',
    heat: 'Slide the foil in',
    foil: 'Slide the foil in',
    done: 'Slide the foil in',
  };

  return {
    get shot() {
      return views.shot;
    },
    start() {
      running = true;
      rig.setLive(true);
      hiss = ctx.voice('noise', 5200);
      hands.start();
      views.look('pound');
      addEventListener('keydown', onKey);
      place(1 / 60);
      paint();
    },
    update(dt) {
      saidFor = Math.max(0, saidFor - dt);
      step(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (saidFor > 0) return said;
      if (model.stage !== 'heat') return model.stage === 'done' && !model.foil ? 'Without the foil the skin warms again. Try other distances too.' : HINTS[model.stage];
      const n = model.readings.length;
      if (n === 0) return 'Drag the stick down towards the skin, stop, and wait until the patch settles.';
      if (n < MOXA.readings) return `${n} of ${MOXA.readings} readings taken. Move at least ${MOXA.apart} cm and wait again.`;
      return feeling(model.temperature) === 'hot' ? 'Too hot for skin. Move the tip away until the patch turns green.' : 'Find the distance where the patch settles in the green band, 40 to 44 °C.';
    },
    readout(): SimReadout[] {
      if (model.lit) {
        const f = feeling(model.temperature);
        return [
          { label: 'Tip to skin', value: `${model.distance} cm` },
          { label: 'Skin', value: `${model.temperature.toFixed(1)} °C, ${f === 'hot' ? 'too hot' : f}`, tone: f === 'warm' ? 'ok' : 'plain' },
          { label: 'Readings', value: `${model.readings.length} of ${Math.max(MOXA.readings, model.readings.length)}`, ...(model.readings.length >= MOXA.readings ? { tone: 'ok' as const } : {}) },
        ];
      }
      const made = model.round === MOXA.left.length - 1;
      return [
        { label: 'Left in the sieve', value: `${model.mass} g of ${MOXA.leaves} g` },
        { label: 'Leaf to floss', value: model.round ? `${MOXA.leaves} ÷ ${model.mass} = ${model.grade}, so ${model.grade}:1` : 'Not sieved yet', ...(made ? { tone: 'ok' as const } : {}) },
        { label: 'Rounds done', value: `${model.round} of ${MOXA.left.length - 1}` },
      ];
    },
    controls(): SimControl[] {
      const s = model.stage;
      const canMove = heating();
      return [
        { id: 'main', label: model.foil ? 'Take the foil out' : MAIN[s], disabled: s === 'heat' || busy() || dry > 0, run: main },
        { id: 'closer', label: '1 cm closer', disabled: !canMove || model.distance <= MOXA.near, run: () => hold(model.distance - 1) },
        { id: 'farther', label: '1 cm farther', disabled: !canMove || model.distance >= MOXA.far, run: () => hold(model.distance + 1) },
      ];
    },
    labels(): SimLabel[] {
      if (!running || flight) return [];
      const at = (x: number, y: number, z: number): THREE.Vector3 => rig.root.localToWorld(new THREE.Vector3(x, y, z));
      const over = (o: THREE.Object3D, up: number, aside = 0): THREE.Vector3 => at(o.position.x + aside, o.position.y + up, o.position.z);
      switch (model.stage) {
        case 'leaves':
          return bundle.held ? [{ id: 'mortar', position: at(M.x, M.y + 0.4, M.z), text: 'Mortar', sub: 'drop them in' }] : [{ id: 'leaves', position: over(rig.grips.leaves, 0.2), text: 'Mugwort leaves', sub: 'drag to the mortar' }];
        case 'pound':
          return [{ id: 'pestle', position: at(M.x, M.y - 0.02, M.z + 0.17), text: `Pound ${model.strokes + 1} of ${MOXA.strokes}`, sub: 'lift, then push down' }];
        case 'sieve':
          return [{ id: 'sieve', position: over(rig.grips.sieve, 0.14), text: `Shake ${model.shakes + 1} of ${MOXA.shakes}`, sub: 'side to side' }];
        case 'carry':
          return [{ id: 'floss', position: over(rig.grips.floss, 0.13), text: 'Moxa floss', sub: floss.held ? 'drop it on the paper' : 'drag to the paper' }];
        case 'spread':
          return [{ id: 'layer', position: at(SPOT.paper.x, SPOT.paper.y + 0.03, FAR_EDGE - 0.05), text: `Spread ${Math.round(model.spread * 100)}%`, sub: 'rub over the paper' }];
        case 'roll':
          return [{ id: 'roll', position: at(SPOT.paper.x + WIDE * 0.5 + 0.08, SPOT.paper.y + 0.05, FAR_EDGE + SPOT.long * (1 - model.rolled)), text: 'Roll up', sub: 'drag away from you' }];
        case 'glue':
          return [{ id: 'brush', position: brush.held ? at(SPOT.paper.x, SPOT.paper.y, FAR_EDGE + 0.13) : over(rig.grips.brush, 0.08, 0.04), text: 'Brush', sub: brush.held ? 'along the edge' : 'drag to the roll' }];
        case 'light':
          return dry > 0 ? [{ id: 'dry', position: at(SPOT.paper.x, SPOT.paper.y + 0.1, FAR_EDGE), text: 'Drying', sub: 'speeded up' }] : stick.held ? [{ id: 'flame', position: at(SPOT.lamp.x + 0.13, SPOT.flame.y - 0.03, SPOT.lamp.z), text: 'Flame', sub: 'hold the end in it' }] : [{ id: 'stick', position: at(SPOT.paper.x, SPOT.paper.y + 0.1, FAR_EDGE), text: 'Moxa stick', sub: 'drag to the flame' }];
        case 'heat':
        case 'foil':
        case 'done': {
          const out: SimLabel[] = [];
          if (!touched && model.stage === 'heat') out.push({ id: 'stick', position: over(rig.grips.stick, 0.1, 0.11), text: 'Moxa stick', sub: 'drag down' });
          if (model.stage === 'foil' && !model.foil) out.push({ id: 'foil', position: at(SPOT.foil.x - 0.02, SPOT.foil.y + 0.07, SPOT.foil.z), text: 'Foil', sub: 'drag under the tip' });
          out.push({ id: 'skin', position: rig.tags.skin.getWorldPosition(new THREE.Vector3()), text: `${model.temperature.toFixed(1)} °C`, sub: 'skin' });
          return out;
        }
      }
    },
    stop() {
      running = false;
      hiss?.stop();
      hiss = null;
      hands.dispose();
      removeEventListener('keydown', onKey);
      rig.setLive(false);
    },
  };
}
