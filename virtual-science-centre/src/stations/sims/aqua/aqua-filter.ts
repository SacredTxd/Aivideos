// The filters of the reef tank: the student tips buckets of gravel, sand and carbon into a clear column, turns the
// valve wheel, holds test tubes under the three sample taps, lifts a basket of plastic wheels into the living filter
// and swings the lever of its air line. The first wash and the bacteria are in the model (aqua-filter.model.ts); this
// file reads the hands and moves the exhibit. Everything is handled directly, so there is no slider. Each hand action
// also has a button.
import * as THREE from 'three';
import { clamp, damp, lerp, rng, smooth } from '../../../core/math';
import { BUBBLES, GRAPH, IDLE_SCREEN, RIG, WATER, type AquaFilterRig } from '../../../world/exhibits/aqua/aqua-filter';
import { AQUA_FILTER } from '../../data/aqua/aqua-filter';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { AquaFilterModel, MEDIA, MEDIUM_NAME, TAPS, isClean, isSafe, lookWords, mg, reading, type Look, type Medium, type Tap } from './aqua-filter.model';
import { LocalRay, benchShot, hop, mover, send, small, type Mover } from './carry';

const CLOUDY = new THREE.Color(0x6f6420);
const HAZY = new THREE.Color(0x9d9550);
const YELLOW = new THREE.Color(0xeccb4e);
const PURE = new THREE.Color(0xd3eef8);
const colourOf = (l: Look): THREE.Color => (l.bits === 'cloudy' ? CLOUDY : l.bits === 'a little cloudy' ? HAZY : l.yellow ? YELLOW : PURE);
/** a turn and a half of the wheel opens the valve */
const TURNS = Math.PI * 3;
/** how large the grains are, as the board on the stand says */
const GRAINS: Record<Medium, string> = { gravel: '2 to 20 mm', sand: '0.5 mm', carbon: '1 mm' };
/** seconds of the living filter's time between two points of the graph */
const GRAPH_STEP = 0.16;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as AquaFilterRig;
  const model = new AquaFilterModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = benchShot(ctx, 2.35);
  const R = RIG;
  const T = R.top;
  const C = R.column;
  const W = R.tower;
  const ray3 = new LocalRay(rig.root);
  const still = ctx.reducedMotion;
  let running = false;
  let clock = 0;

  const buckets = Object.fromEntries(MEDIA.map((m) => [m, mover(R.buckets[m], T, R.bucketZ)])) as unknown as Record<Medium, Mover>;
  const tubes = TAPS.map((t) => mover(R.rack[t], T + 0.02, R.rackZ));
  /** which tube stands in which tap's place, and what is in each */
  const tubeOf: Record<Tap, number> = { tank: 0, filter: 1, living: 2 };
  const basket = mover(...R.basket.wait);
  /** the tube being filled: at the tap for a moment, then back to the rack */
  let filling: { tap: Tap; t: number } | null = null;
  /** the valve goes to this opening when its button is pressed; null while it is turned by hand */
  let valveTo: number | null = null;
  let airShown = 0;
  let turner: Turner | null = null;
  let valveAt = 0;
  let message = '';

  /* ---------- the steps ---------- */
  const pour = (m: Medium): boolean => {
    if (!model.pour(m)) return false;
    send(buckets[m]);
    message = '';
    ctx.sound('whoosh');
    return true;
  };
  const valve = (open: boolean): void => {
    valveTo = open ? 1 : 0;
    ctx.sound('click');
  };
  const sample = (tap: Tap): boolean => {
    if (filling || !model.canSample(tap)) {
      if (!filling) message = 'No water comes out of this tap yet. Open the valve and wait until the water has run through.';
      return false;
    }
    filling = { tap, t: 0 };
    send(tubes[tubeOf[tap]]);
    message = '';
    ctx.sound('splash');
    return true;
  };
  const putBasket = (on: boolean): void => {
    model.setBasket(on);
    send(basket);
    ctx.sound(on ? 'splash' : 'thud');
  };
  const setAir = (on: boolean): void => {
    if (model.air === on) return;
    model.air = on;
    ctx.sound(on ? 'hiss' : 'click');
  };

  /* ---------- the hands ---------- */
  const carry = (m: Mover, low: number) => (ray: THREE.Ray): void => {
    const p = ray3.at(ray, R.carryZ);
    if (!p) return;
    m.held = true;
    m.at.set(p.x, Math.max(T + 0.02, p.y - low), R.carryZ);
  };
  for (const m of MEDIA)
    hands.add({
      object: rig.grips.buckets[m],
      hint: m === 'gravel',
      enabled: () => model.canPour(m),
      onDrag: carry(buckets[m], 0.2),
      onRelease() {
        const b = buckets[m];
        if (!b.held) return;
        b.held = false;
        if (Math.abs(b.at.x - C.x) < 0.42 && b.at.y > 1.3 && pour(m)) return;
        send(b);
      },
      onTap: () => void pour(m),
    });
  hands.add({
    object: rig.grips.valve,
    enabled: () => !model.pouring,
    onGrab(ray) {
      const centre = ray3.world(new THREE.Vector3(), R.valve.x, R.valve.y, R.valve.z);
      const axis = ray3.world(new THREE.Vector3(), R.valve.x, R.valve.y, R.valve.z + 1).sub(centre);
      const zero = ray3.world(new THREE.Vector3(), R.valve.x + 1, R.valve.y, R.valve.z).sub(centre);
      turner = new Turner(centre, axis, zero);
      turner.grab(ray);
      valveAt = model.valve;
    },
    onDrag(ray) {
      if (!turner) return;
      valveTo = null;
      turner.drag(ray);
      // a valve opens anticlockwise
      model.setValve(valveAt + turner.total / TURNS);
      // stop the count at the ends, so that turning back takes hold at once
      const over = valveAt + turner.total / TURNS - model.valve;
      if (over) valveAt -= over;
    },
    onTap: () => valve(!model.open),
  });
  TAPS.forEach((_, i) =>
    hands.add({
      object: rig.grips.tubes[i],
      enabled: () => !filling,
      onDrag: carry(tubes[i], 0.12),
      onRelease() {
        const m = tubes[i];
        if (!m.held) return;
        m.held = false;
        const tap = TAPS.find((t) => Math.abs(m.at.x - R.taps[t]) < 0.16 && m.at.y > T + 0.05);
        const mine = TAPS.find((t) => tubeOf[t] === i)!;
        if (tap && model.canSample(tap)) {
          // the tube goes back to the place of the tap it was held under
          tubeOf[mine] = tubeOf[tap];
          tubeOf[tap] = i;
          if (tubeOf[mine] !== i) send(tubes[tubeOf[mine]]);
        }
        if (!(tap && sample(tap))) send(m);
      },
      onTap: () => void sample(TAPS.find((t) => tubeOf[t] === i)!),
    }),
  );
  hands.add({
    object: rig.grips.basket,
    onDrag: carry(basket, 0.27),
    onRelease() {
      if (!basket.held) return;
      basket.held = false;
      const over = Math.abs(basket.at.x - W.x) < 0.4;
      if (over !== model.basket) putBasket(over);
      else send(basket);
    },
    onTap: () => putBasket(!model.basket),
  });
  let airTurner: Turner | null = null;
  hands.add({
    object: rig.grips.air,
    onGrab(ray) {
      const centre = ray3.world(new THREE.Vector3(), R.air.x, R.air.y, R.air.z);
      airTurner = new Turner(centre, ray3.world(new THREE.Vector3(), R.air.x, R.air.y, R.air.z + 1).sub(centre), ray3.world(new THREE.Vector3(), R.air.x + 1, R.air.y, R.air.z).sub(centre));
      airTurner.grab(ray);
    },
    onDrag(ray) {
      if (!airTurner) return;
      airTurner.drag(ray);
      if (!model.air && airTurner.total < -0.5) setAir(true);
      else if (model.air && airTurner.total > 0.5) setAir(false);
      else return;
      airTurner.total = 0;
    },
    onTap: () => setAir(!model.air),
  });

  /* ---------- what is shown ---------- */
  const lines: { ammonia: number[]; nitrite: number[]; nitrate: number[] } = { ammonia: [], nitrite: [], nitrate: [] };
  let sinceGraph = 0;
  let stamp = '';
  const screen = (): void => {
    const now = { ammonia: reading(model.n, 'ammonia'), nitrite: reading(model.n, 'nitrite'), nitrate: reading(model.n, 'nitrate') };
    const note = model.working ? (isSafe(model.n) ? 'All turned into nitrate' : 'Bacteria at work') : !model.through ? 'No water yet' : !model.basket ? 'No bacteria yet' : 'No air: no work';
    const key = `${lines.ammonia.length}|${lines.nitrite.at(-1)?.toFixed(3)}|${Object.values(now).join()}|${note}`;
    if (key === stamp) return;
    stamp = key;
    rig.draw({ lines, now, note });
  };
  const seeds = Array.from({ length: BUBBLES }, ((r) => () => [r(), r(), r(), r()])(rng(5)));
  const to = new THREE.Vector3();
  const lifted = new THREE.Color();
  /** water in the place `i`: see-through if it is clear, not if it is cloudy */
  const fill = (i: number, l: Look, x: number, y: number, z: number, r: number, h: number): void => {
    const see = l.bits === 'clear';
    (see ? rig.clear : rig.cloudy).set(i, x, y, z, r, h, colourOf(l));
    (see ? rig.cloudy : rig.clear).hide(i);
  };
  const empty = (i: number): void => {
    rig.clear.hide(i);
    rig.cloudy.hide(i);
  };
  const RAW: Look = { bits: 'cloudy', yellow: true };

  const draw = (dt: number): void => {
    clock += dt;
    // the wheel
    if (valveTo !== null) {
      model.setValve(model.valve + clamp(valveTo - model.valve, -dt * 1.4, dt * 1.4));
      if (Math.abs(model.valve - valveTo) < 1e-6) valveTo = null;
    }
    rig.setValve(model.valve * TURNS);
    airShown = lerp(airShown, model.air ? 1 : 0, still ? 1 : damp(9, dt));
    rig.setAir(airShown);

    // the buckets: over the rim, tipped, and back
    const p = model.pouring;
    for (const m of MEDIA) {
      const b = buckets[m];
      const now = p?.medium === m && p.t < 0.999;
      if (now) to.set(C.x + 0.27, C.rim + 0.1, -0.68);
      else to.set(R.buckets[m], T, R.bucketZ);
      if (!now && !b.held && b.t >= 1 && b.at.distanceTo(to) > 0.01) send(b);
      hop(b, to, dt, still, 0.12, 0.45);
      const tip = now && !b.held ? smooth(0.3, 0.62, p!.t) * 2 : 0;
      rig.setBucket(m, b.at.x, b.at.y, b.at.z, tip, now ? 1 - smooth(0.45, 1, p!.t) : model.has(m) ? 0 : 1);
    }

    // the layers: washed upwards first, when the wrong ones are carried off and sand and carbon find their places
    const wash = model.phase === 'wash' ? clamp(model.since / AQUA_FILTER.washSeconds, 0, 1) : 0;
    const kept = model.washed?.kept ?? model.stack;
    let base = 0;
    for (const m of MEDIA) if (!model.has(m)) rig.setLayer(m, 0, 0);
    for (const m of model.stack) {
      const own = R.layer[m];
      let amount = p?.medium === m ? smooth(0.5, 1, p.t) : 1;
      let y = base;
      if (model.phase === 'wash') {
        const gone = !kept.includes(m);
        let settled = 0;
        for (const k of kept) {
          if (k === m) break;
          settled += R.layer[k];
        }
        // up with the water, then down again
        const lift = m === 'gravel' ? 0 : Math.sin(Math.PI * smooth(0.05, 0.9, wash)) * (m === 'carbon' ? 0.17 : 0.09);
        y = lerp(base, gone ? 0 : settled, smooth(0.45, 0.85, wash)) + (still ? 0 : lift);
        amount = gone ? 1 - smooth(0.15, 0.7, wash) : 1;
      }
      rig.setLayer(m, y, amount);
      base += own;
    }

    // the water in the column: it rises from below in the wash and stands over the layers afterwards
    const X = C.r - 0.007;
    const topOf = base;
    const deep = C.rim - C.plate - 0.06;
    if (model.phase === 'wash') {
      const h = smooth(0, 0.3, wash) * deep;
      rig.cloudy.set(WATER.column, C.x, C.plate, R.z, X, h, lifted.copy(CLOUDY).lerp(HAZY, 0.4));
      rig.clear.hide(WATER.column);
    } else if (model.phase === 'run') {
      const h = deep - topOf;
      if (model.stack.length) fill(WATER.column, RAW, C.x, C.plate + topOf, R.z, X, h);
      else fill(WATER.column, RAW, C.x, C.plate, R.z, X, deep);
    } else empty(WATER.column);
    const flows = model.phase === 'run';
    if (flows) fill(WATER.stream, RAW, C.x, C.plate + topOf, R.z, 0.024, C.rim + 0.05 - C.plate - topOf);
    else empty(WATER.stream);

    // the living filter fills once water has come through, and stays full
    const up = model.phase === 'run' ? clamp((model.since - AQUA_FILTER.runSeconds * 0.45) / (AQUA_FILTER.runSeconds * 0.55), 0, 1) : model.samples.filter ? 1 : 0;
    if (up > 0) fill(WATER.tower, model.look, W.x, W.floor, R.z, W.r - 0.007, up * (W.water - W.floor));
    else empty(WATER.tower);

    // the basket
    if (model.basket) to.set(W.x, R.basket.in, R.z);
    else to.set(...R.basket.wait);
    hop(basket, to, dt, still, 0.75, 0.9);
    rig.setBasket(basket.at.x, basket.at.y, basket.at.z);

    // bubbles rise from the foot of the living filter while its air is on
    const airy = airShown > 0.5 && up > 0.5;
    seeds.forEach(([a, b, c, d], i) => {
      if (!airy) return rig.bubbles.set(i, 0, 0, 0, 0);
      const h = ((still ? d : d + clock * (0.35 + 0.3 * c)) % 1) * (W.water - W.floor);
      const r = Math.sqrt(b) * (W.r - 0.03);
      const w = a * 6.283 + Math.sin(clock * 2 + i) * 0.12;
      rig.bubbles.set(i, W.x + Math.cos(w) * r, W.floor + h, R.z + Math.sin(w) * r, 0.007 + 0.007 * c);
    });

    // the tubes: to a tap and back
    if (filling) {
      filling.t += dt / 1.5;
      if (filling.t >= 0.75 && filling.t - dt / 1.5 < 0.75) {
        model.sample(filling.tap);
        send(tubes[tubeOf[filling.tap]]);
        ctx.sound(model.solved ? 'bell' : 'ping');
      }
      if (filling.t >= 1) filling = null;
    }
    TAPS.forEach((tap) => {
      const i = tubeOf[tap];
      const m = tubes[i];
      const under = filling?.tap === tap && filling.t < 0.75;
      if (under) to.set(R.taps[tap], R.spout.y - R.tube.h - 0.02, R.spout.z);
      else to.set(R.rack[tap], T + 0.02, R.rackZ);
      hop(m, to, dt, still, 0.1, under ? 0.35 : 0.45);
      rig.setTube(i, m.at.x, m.at.y, m.at.z);
      const s = model.samples[tap];
      const now: Look | null = under ? (tap === 'tank' ? RAW : model.look) : (s?.look ?? null);
      const level = under ? smooth(0.3, 0.72, filling!.t) : 1;
      if (now && level > 0.01) fill(WATER.tube[tap], now, m.at.x, m.at.y + 0.012, m.at.z, R.tube.r - 0.005, level * 0.2);
      else empty(WATER.tube[tap]);
    });
    if (filling && filling.t > 0.25 && filling.t < 0.72) fill(WATER.spout, filling.tap === 'tank' ? RAW : model.look, R.taps[filling.tap], R.spout.y - R.tube.h, R.spout.z, 0.006, R.tube.h);
    else empty(WATER.spout);

    // the graph starts when the water reaches the living filter
    if (model.through) {
      sinceGraph += dt;
      if (sinceGraph >= GRAPH_STEP && !(isSafe(model.n) && lines.ammonia.length >= GRAPH.points)) {
        sinceGraph = 0;
        for (const k of ['ammonia', 'nitrite', 'nitrate'] as const) {
          lines[k].push(mg(model.n, k));
          if (lines[k].length > GRAPH.points) lines[k].shift();
        }
      }
    }
    screen();
  };

  const step = (dt: number): void => {
    const e = model.update(dt);
    if (e.washed) {
      const w = model.washed!;
      if (w.lost.length) {
        const names = w.lost.map((m) => MEDIUM_NAME[m].toLowerCase()).join(' and ');
        message = `${names[0].toUpperCase()}${names.slice(1)} washed away: the grains went through the holes in the plate. Shut the valve, put gravel in first and pack again.`;
        ctx.sound('wrong');
      } else if (w.turned) message = 'The first wash lifted the grains. The denser sand sank below the less dense carbon.';
    }
    if (e.through) ctx.sound('splash');
  };

  const tapWords: Record<Tap, string> = { tank: 'Sample the tank', filter: 'Sample after the filter', living: 'Sample the living filter' };
  const controls = (): SimControl[] => {
    const next = model.nextTap;
    return [
      ...MEDIA.map((m) => ({ id: m, label: MEDIUM_NAME[m], disabled: !model.canPour(m), run: () => void pour(m) })),
      { id: 'valve', label: model.open ? 'Shut the valve' : 'Open the valve', disabled: !!model.pouring || model.phase === 'wash', run: () => valve(!model.open) },
      { id: 'sample', label: next ? tapWords[next] : 'Take a sample', disabled: !next || !!filling, run: () => void (next && sample(next)) },
      { id: 'basket', label: model.basket ? 'Basket out' : 'Basket in', run: () => putBasket(!model.basket) },
      { id: 'air', label: model.air ? 'Shut the air' : 'Open the air', run: () => setAir(!model.air) },
    ];
  };
  const tag = { column: new THREE.Vector3(), tower: new THREE.Vector3(), basket: new THREE.Vector3(), gravel: new THREE.Vector3(), sand: new THREE.Vector3(), carbon: new THREE.Vector3() };
  const dissolved = (tap: Tap): string => {
    const s = model.samples[tap];
    if (!s) return 'no sample yet';
    const all = `ammonia ${reading(s.n, 'ammonia')}`;
    return tap === 'living' ? `${all}, nitrite ${reading(s.n, 'nitrite')}, nitrate ${reading(s.n, 'nitrate')}` : `${lookWords(s.look)}, ${all}`;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.live(true);
      hands.start();
      draw(0);
    },
    update(dt) {
      step(dt);
      draw(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      const s = model.samples;
      if (model.solved) return 'The sand took out the bits, the carbon took out the colour, and the bacteria turned the ammonia into nitrate.';
      if (message) return message;
      if (model.phase === 'wash') return 'A new filter is washed first: water flows upwards, the grains lift and settle again.';
      if (!model.stack.length) return 'Lift a bucket by its handle and tip it into the column. The holes in the plate are 3 mm wide. Which grains can lie on it?';
      if (!s.tank) return 'Hold a test tube under the first tap to see what the water of the tank is like.';
      if (model.phase === 'none' && (!s.filter || !isClean(s.filter.look))) return `Pack all three layers, then turn the red wheel to open the valve.${s.filter ? ` The last sample was ${lookWords(s.filter.look)}.` : ''}`;
      if (!model.through) return 'The water runs down through the layers and on to the living filter.';
      if (!s.filter || lookWords(s.filter.look) !== lookWords(model.look)) return 'Hold a tube under the tap after the filter. What has the filter taken out, and what has it not?';
      if (!isClean(model.look)) return `The water is ${lookWords(model.look)}. ${model.has('sand') ? 'Which layer takes out dissolved colour?' : 'Which layer catches the smallest bits?'} Shut the valve and add it.`;
      if (!model.basket && !model.air) return 'The water is clear, but the ammonia is still there: it is dissolved. The wheels in the basket carry living bacteria. Lift the basket into the living filter.';
      if (!model.basket) return 'Air alone changes nothing. The bacteria live on the wheels in the basket: lift it into the living filter.';
      if (!model.air) return 'The bacteria are in the water, but the ammonia is not falling. What else do living things need? Swing the yellow lever.';
      if (!isSafe(model.n)) return 'Watch the graph: ammonia falls, nitrite rises and falls again, nitrate rises.';
      return 'Take a sample of the living filter now.';
    },
    readout() {
      const s = model.samples;
      return [
        { label: 'Tank water (mg/dm³)', value: dissolved('tank') },
        { label: 'After the filter (mg/dm³)', value: dissolved('filter'), tone: s.filter && isClean(s.filter.look) ? ('ok' as const) : ('plain' as const) },
        { label: 'After the living filter (mg/dm³)', value: dissolved('living'), tone: s.living && isSafe(s.living.n) ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls,
    labels(): SimLabel[] {
      if (!running) return [];
      const front = T + 0.005;
      const out: SimLabel[] = [
        { id: 'aqf-column', position: ray3.world(tag.column, C.x, front, -0.36), text: 'Filter column' },
        { id: 'aqf-tower', position: ray3.world(tag.tower, W.x, front, -0.36), text: 'Living filter' },
      ];
      if (!model.basket && !basket.held) out.push({ id: 'aqf-basket', position: ray3.world(tag.basket, R.basket.wait[0] - 0.02, front, -0.36), text: 'Bacteria on wheels' });
      if (!small(ctx)) for (const m of MEDIA) if (!model.has(m) && !buckets[m].held) out.push({ id: `aqf-${m}`, position: ray3.world(tag[m], R.buckets[m], front, -0.36), text: MEDIUM_NAME[m], sub: GRAINS[m] });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.live(false);
      for (const m of MEDIA) {
        rig.setBucket(m, R.buckets[m], T, R.bucketZ, 0, 1);
        rig.setLayer(m, 0, 0);
      }
      TAPS.forEach((t, i) => rig.setTube(i, R.rack[t], T + 0.02, R.rackZ));
      rig.setValve(0);
      rig.setAir(0);
      rig.setBasket(...R.basket.wait);
      rig.draw(IDLE_SCREEN);
    },
  };
}
