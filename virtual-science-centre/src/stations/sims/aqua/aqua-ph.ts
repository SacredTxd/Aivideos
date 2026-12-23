// The pH bench: the student dips a test tube into the small reef tank, squeezes drops of indicator into it, holds the
// tube against the colour chart to read the pH, turns the hand of a 24-hour clock through the night, and opens the air
// wheel or pulls the cord of the night lamp to keep the pH steady. The chemistry is in the model (aqua-ph.model.ts);
// this file reads the hands and moves the exhibit. Everything is handled directly, so there is no slider. Each hand
// action also has a button.
import * as THREE from 'three';
import { clamp, damp, lerp, rng, smooth } from '../../../core/math';
import { AIR, CO2_DOTS, FISH, IDLE_SCREEN, RIG, chartX, type AquaPhRig } from '../../../world/exhibits/aqua/aqua-ph';
import { AQUA_PH } from '../../data/aqua/aqua-ph';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { AquaPhModel, DROPS, TUBES, clockWords, hourOf, indicator, isDay, timesH } from './aqua-ph.model';
import { LocalRay, benchShot, hop, mover, send, small } from './carry';

const CLEAR = new THREE.Color(0xcfe8ef);
/** the clock runs at most this many hours in a second */
const SPEED = 6;
/** one full turn opens the air valve */
const TURN = Math.PI * 2;
/** grams in a mole of carbon dioxide */
const CO2_MOLAR = 44;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as AquaPhRig;
  const model = new AquaPhModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = benchShot(ctx, 2.3);
  const R = RIG;
  const T = R.top;
  const K = R.tank;
  const ray3 = new LocalRay(rig.root);
  const still = ctx.reducedMotion;
  let running = false;
  let clock = 0;

  const tubes = R.rack.map((x) => mover(x, T + 0.02, R.rackZ));
  const restY = T + R.bottle.h - 0.115;
  const dropper = mover(R.bottle.x, restY, R.bottle.z);
  /** the tube on its way into the tank and back */
  let dipping: { i: number; t: number; x: number } | null = null;
  let dropping: { t: number } | null = null;
  /** the tube stands in front of this colour of the chart */
  let atChart: number | null = null;
  /** how long it stays there once the colours match */
  let showing = 0;
  /** the clock is running to this time */
  let want = model.t;
  let airTo: number | null = null;
  let light = 1;
  let pull = 0;
  let pulling = false;
  let pulled = false;
  let message = '';
  let toldSolved = false;

  /* ---------- the steps ---------- */
  const busy = (): boolean => !!dipping || !!dropping || showing > 0;
  const dip = (x = K.x + 0.05): boolean => {
    if (model.open || busy()) return false;
    const i = model.tube;
    model.tubes[i] = null;
    dipping = { i, t: 0, x: clamp(x, K.x - K.w / 2 + 0.1, K.x + K.w / 2 - 0.16) };
    send(tubes[i]);
    message = '';
    atChart = null;
    return true;
  };
  const drops = (): boolean => {
    const s = model.open;
    if (!s || s.drops >= DROPS || busy()) return false;
    dropping = { t: 0 };
    send(dropper);
    message = '';
    return true;
  };
  const match = (i: number): void => {
    const s = model.open;
    if (!s || busy()) return;
    if (s.drops < DROPS) {
      message = 'The sample has no colour yet. Add drops of indicator first.';
      return;
    }
    atChart = i;
    const side = model.match(i);
    send(tubes[model.tubes.indexOf(s)]);
    const chart = AQUA_PH.chart[i].toFixed(1);
    if (side === 0) {
      showing = 1.1;
      message = '';
      ctx.sound('right');
    } else {
      message = `The sample is more ${side === 1 ? 'purple' : 'yellow'} than the colour for pH ${chart}. Try another one.`;
      ctx.sound('click');
    }
  };
  const run = (): void => {
    want = Math.max(want, model.t) + (want > model.t + 0.01 ? 0 : model.toChange);
    ctx.sound('tick');
  };
  const setLamp = (on: boolean): void => {
    if (!model.meter) return;
    model.nightLamp = on;
    ctx.sound('click');
  };

  /* ---------- the hands ---------- */
  let turner: Turner | null = null;
  let from = 0;
  const makeTurner = (x: number, y: number, z: number, ray: THREE.Ray): Turner => {
    const centre = ray3.world(new THREE.Vector3(), x, y, z);
    const t = new Turner(centre, ray3.world(new THREE.Vector3(), x, y, z + 1).sub(centre), ray3.world(new THREE.Vector3(), x + 1, y, z).sub(centre));
    t.grab(ray);
    return t;
  };
  hands.add({
    object: rig.grips.clock,
    onGrab(ray) {
      turner = makeTurner(R.clock.x, R.clock.y, R.clock.z, ray);
      from = model.t;
      want = model.t;
    },
    onDrag(ray) {
      if (!turner) return;
      turner.drag(ray);
      // clockwise is forward, a full turn is 24 hours; the clock does not go back
      const to = from - (turner.total / (Math.PI * 2)) * 24;
      if (to < want) turner.total = (-(want - from) * Math.PI * 2) / 24;
      else want = Math.min(to, model.t + 12);
    },
    onRelease() {
      // the hand clicks on to the next quarter of an hour, or to the change of the lamps when that is near
      want = model.toChange < 0.35 && want > model.t - 0.01 && want < model.t + 0.5 ? model.t + model.toChange : Math.ceil(want * 4 - 1e-6) / 4;
    },
    onTap: run,
  });
  hands.add({
    object: rig.grips.valve,
    enabled: () => model.meter,
    onGrab(ray) {
      turner = makeTurner(R.valve.x, R.valve.y, R.valve.z, ray);
      from = model.air;
      airTo = null;
    },
    onDrag(ray) {
      if (!turner) return;
      turner.drag(ray);
      const to = from + turner.total / TURN;
      model.air = clamp(to, 0, 1);
      from += model.air - to;
    },
    onTap() {
      airTo = model.air > 0.5 ? 0 : 1;
    },
  });
  const cordFrom = new THREE.Vector3();
  hands.add({
    object: rig.grips.cord,
    enabled: () => model.meter,
    onGrab(ray) {
      const p = ray3.at(ray, R.lamp.cordZ);
      if (p) cordFrom.copy(p);
      pulling = true;
      pulled = false;
    },
    onDrag(ray) {
      const p = ray3.at(ray, R.lamp.cordZ);
      if (!p) return;
      pull = clamp(cordFrom.y - p.y, 0, 0.09);
      if (pull > 0.05 && !pulled) {
        pulled = true;
        setLamp(!model.nightLamp);
      }
    },
    onRelease() {
      pulling = false;
    },
    onTap() {
      pulling = false;
      setLamp(!model.nightLamp);
    },
  });
  const half = R.chart.step / 2;
  R.rack.forEach((_, i) =>
    hands.add({
      object: rig.grips.tubes[i],
      hint: i === 0,
      enabled: () => i === model.tube && !busy(),
      onDrag(ray) {
        const m = tubes[i];
        // in front of the chart the tube slides along it, everywhere else it is carried nearer to the visitor
        const c = ray3.at(ray, R.chart.z + 0.07);
        const near = !!c && c.x > chartX(0) - half && c.x < chartX(6) + half && c.y > 1.17 && c.y < 1.56;
        const p = near ? c : ray3.at(ray, R.carryZ);
        if (!p) return;
        m.held = true;
        atChart = null;
        m.at.set(p.x, Math.max(T + 0.02, p.y - 0.12), near ? R.chart.z + 0.07 : R.carryZ);
      },
      onRelease() {
        const m = tubes[i];
        if (!m.held) return;
        m.held = false;
        send(m);
        if (m.at.z < R.carryZ - 0.1) match(clamp(Math.round((m.at.x - chartX(0)) / R.chart.step), 0, AQUA_PH.chart.length - 1));
        else if (Math.abs(m.at.x - K.x * 0.9) < K.w / 2 + 0.05 && m.at.y > T + 0.03) dip(m.at.x);
      },
      onTap() {
        if (!model.open) dip();
      },
    }),
  );
  hands.add({
    object: rig.grips.dropper,
    enabled: () => !!model.open && model.open.drops < DROPS && !busy(),
    onDrag(ray) {
      const p = ray3.at(ray, R.carryZ);
      if (!p) return;
      dropper.held = true;
      dropper.at.set(p.x, Math.max(restY, p.y - 0.1), R.carryZ);
    },
    onRelease() {
      if (!dropper.held) return;
      dropper.held = false;
      send(dropper);
      if (Math.abs(dropper.at.x - tubes[model.tube].at.x) < 0.11 && dropper.at.y > T + 0.1) drops();
    },
    onTap: () => void drops(),
  });

  /* ---------- what is shown ---------- */
  const seeds = Array.from({ length: CO2_DOTS }, ((r) => () => [r(), r(), r(), r()])(rng(23)));
  const to = new THREE.Vector3();
  const tint = new THREE.Color();
  const own = new THREE.Color();
  let sinceScreen = 1;
  let stamp = '';
  const screen = (): void => {
    const on = model.meter;
    const key = `${model.t.toFixed(2)}|${on}|${model.lit}|${model.samples.map((s) => s.read).join()}|${model.trace.length}`;
    if (key === stamp) return;
    stamp = key;
    rig.draw({
      trace: on ? [...model.trace, { t: model.t, pH: model.pH }] : [],
      points: model.samples.filter((s) => s.read !== null).map((s) => ({ t: s.t, pH: s.read! })),
      t: model.t,
      now: model.pH.toFixed(2),
      gas: `${(model.co2 * CO2_MOLAR * 1000).toFixed(2)} mg/dm³`,
      ions: `× ${timesH(model.pH, AQUA_PH.start).toFixed(1)}`,
      lit: model.lit,
    });
  };

  const draw = (dt: number): void => {
    clock += dt;
    // the clock, and with it the tank
    if (want > model.t + 1e-6) model.run(Math.min(want - model.t, dt * SPEED));
    rig.setClock(hourOf(model.t));
    if (airTo !== null) {
      model.air = lerp(model.air, airTo, still ? 1 : damp(5, dt));
      if (Math.abs(model.air - airTo) < 0.01) {
        model.air = airTo;
        airTo = null;
      }
    }
    rig.setValve(model.air * TURN);
    if (!pulling) pull = lerp(pull, 0, still ? 1 : damp(10, dt));
    rig.setCord(pull);
    light = lerp(light, isDay(hourOf(model.t)) ? 1 : model.nightLamp ? 0.6 : 0, still ? 1 : damp(5, dt));
    rig.setLight(light);
    if ((sinceScreen += dt) > 0.09) {
      sinceScreen = 0;
      screen();
    }

    // tubes: in the rack, in the tank or in front of the chart
    if (dipping) {
      const was = dipping.t;
      dipping.t += dt / 1.5;
      if (was < 0.5 && dipping.t >= 0.5) {
        model.dip();
        send(tubes[dipping.i]);
        ctx.sound('splash');
      }
      if (dipping.t >= 1) dipping = null;
    }
    if (showing > 0 && (showing -= dt) <= 0) {
      showing = 0;
      atChart = null;
      for (const m of tubes) if (m.at.z < R.rackZ - 0.1) send(m);
      if (model.meter) ctx.sound('ping');
    }
    const active = model.open ? model.tube : -1;
    R.rack.forEach((x, i) => {
      const m = tubes[i];
      const inTank = dipping?.i === i && dipping.t < 0.5;
      const compare = atChart !== null && (i === active || (showing > 0 && m.at.z < R.rackZ - 0.1));
      if (inTank) to.set(dipping!.x, K.y + 0.36, K.z + 0.08);
      else if (compare) to.set(chartX(atChart!), R.chart.y - 0.145, R.chart.z + 0.07);
      else to.set(x, T + 0.02, R.rackZ);
      hop(m, to, dt, still, inTank || (dipping?.i === i) ? 0.36 : 0.04, inTank ? 0.6 : 0.5);
      rig.setTube(i, m.at.x, m.at.y, m.at.z);
      const s = model.tubes[i];
      if (!s) return rig.water.hide(i);
      tint.copy(CLEAR).lerp(own.setRGB(...indicator(s.pH)), smooth(0, 1, s.drops / DROPS));
      rig.water.set(i, m.at.x, m.at.y + 0.014, m.at.z, R.tube.r - 0.005, 0.175, tint);
    });

    // the dropper: three drops, one after the other
    let fall = -1;
    if (dropping) {
      const was = dropping.t;
      dropping.t += dt / 1.9;
      for (const mark of [0.42, 0.57, 0.72]) {
        if (was < mark && dropping.t >= mark) {
          model.drop();
          ctx.sound('pop');
        }
        if (dropping.t > mark - 0.1 && dropping.t < mark) fall = (dropping.t - mark + 0.1) / 0.1;
      }
      if (was < 0.8 && dropping.t >= 0.8) send(dropper);
      if (dropping.t >= 1) dropping = null;
    }
    const over = tubes[model.tube].at;
    if (dropping && dropping.t < 0.8) to.set(over.x, T + 0.31, R.rackZ);
    else to.set(R.bottle.x, restY, R.bottle.z);
    hop(dropper, to, dt, still, 0.16, 0.45);
    rig.setDropper(dropper.at.x, dropper.at.y, dropper.at.z);
    if (fall >= 0 && !still) rig.water.set(TUBES, over.x, lerp(T + 0.3, T + 0.2, fall), R.rackZ, 0.007, 0.014, tint.setRGB(0.5, 0.05, 0.08));
    else rig.water.hide(TUBES);

    // fish, dots of carbon dioxide and bubbles
    const go = still ? 0 : clock;
    for (let i = 0; i < FISH; i++) {
      const a = go * (0.32 + 0.07 * i) + i * 2.1;
      const x = Math.cos(a) * (0.46 - 0.07 * i);
      rig.setFish(i, K.x + x, K.y + 0.42 + 0.05 * Math.sin(a * 1.7 + i) - 0.07 * i, K.z + 0.12 * Math.sin(a), Math.sin(a) > 0 ? Math.PI : 0);
    }
    const many = model.co2 * 1e6 * 2;
    const [w2, d2] = [K.w / 2 - 0.05, K.d / 2 - 0.05];
    seeds.forEach(([a, b, c, d], i) => {
      const size = clamp(many - i, 0, 1) * 0.011;
      rig.co2.set(i, K.x + (a * 2 - 1) * w2 + 0.03 * Math.sin(go * 0.7 + i), K.y + 0.1 + b * (K.water - 0.14) + 0.02 * Math.sin(go * 0.9 + d * 9), K.z + (c * 2 - 1) * d2, size);
      if (i >= AIR) return;
      if (i >= model.air * AIR) return rig.air.set(i, 0, 0, 0, 0);
      const h = (d + go * (0.4 + 0.3 * a)) % 1;
      rig.air.set(i, K.x + 0.34 + (b - 0.5) * 0.56 + 0.012 * Math.sin(go * 3 + i), K.y + 0.09 + h * (K.water - 0.09), -0.8 + (c - 0.5) * 0.08, 0.006 + 0.007 * c);
    });
    if (model.solved && !toldSolved) {
      toldSolved = true;
      ctx.sound('bell');
    }
  };

  /** the next colour to try with the button: from the middle of the chart towards the right one */
  const nextColour = (): number => {
    const s = model.open;
    if (atChart === null || !s) return 3;
    return clamp(atChart + (s.pH > AQUA_PH.chart[atChart] ? 1 : -1), 0, AQUA_PH.chart.length - 1);
  };
  const controls = (): SimControl[] => {
    const s = model.open;
    const running = want > model.t + 1e-6;
    return [
      { id: 'dip', label: 'Take a sample', disabled: !!s || busy(), run: () => void dip() },
      { id: 'drops', label: 'Add 3 drops', disabled: !s || s.drops >= DROPS || busy(), run: () => void drops() },
      { id: 'match', label: s && s.drops >= DROPS ? `Compare with pH ${AQUA_PH.chart[nextColour()].toFixed(1)}` : 'Compare', disabled: !s || s.drops < DROPS || busy(), run: () => match(nextColour()) },
      { id: 'clock', label: isDay(hourOf(model.t + 1e-6)) ? 'Clock to 7 pm' : 'Clock to 7 am', disabled: running, run },
      { id: 'air', label: model.air > 0.5 ? 'Shut the air' : 'Open the air', disabled: !model.meter, run: () => (airTo = model.air > 0.5 ? 0 : 1) },
      { id: 'lamp', label: model.nightLamp ? 'Night lamp off' : 'Night lamp on', disabled: !model.meter, run: () => setLamp(!model.nightLamp) },
    ];
  };
  const tag = { clock: new THREE.Vector3(), tank: new THREE.Vector3(), cord: new THREE.Vector3(), valve: new THREE.Vector3(), bottle: new THREE.Vector3() };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.live(true);
      hands.start();
      draw(0);
      screen();
    },
    update(dt) {
      draw(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      const s = model.open;
      if (message) return message;
      if (dipping) return 'The tube fills with tank water.';
      if (s && s.drops < DROPS) return 'Squeeze three drops of indicator into the sample.';
      if (s) return 'Hold the tube against the chart. Which colour is the same?';
      if (!model.evening) return hourOf(model.t) >= 17 && hourOf(model.t) < 19.6 ? 'It is evening. Dip a test tube into the tank to find the pH now.' : 'You still need a sample from the evening. Turn the clock to 7 pm, then dip a tube into the tank.';
      if (!model.morning) return hourOf(model.t) > 5.9 && hourOf(model.t) < 7.6 ? 'It is early morning, and it has been dark for 12 hours. Test the water again.' : 'Turn the hand of the clock through the night to 7 am, then test the water again. Watch the orange dots: they stand for dissolved carbon dioxide.';
      if (model.solved) {
        const why = model.air > 0.5 && model.nightLamp ? 'Bubbles carry the extra carbon dioxide out, and the algae take some in.' : model.air > 0.5 ? 'The extra carbon dioxide went out into the bubbles.' : 'The algae went on taking in carbon dioxide under the lamp.';
        return `At 7 am the pH was ${model.night!.morning.toFixed(2)}. ${why}${model.pH > AQUA_PH.high ? ' Now the pH is above 8.4: the tank has too little carbon dioxide.' : ''}`;
      }
      if (model.night && model.night.max > AQUA_PH.high + 0.005) return `Last night the pH went up to ${model.night.max.toFixed(2)}, which is too high. Is there too much light for the algae?`;
      if (model.air < 0.05 && !model.nightLamp) return `The pH fell from ${model.evening.read!.toFixed(1)} to ${model.morning.read!.toFixed(1)}. Keep it above 8.0 through the next night. How can the extra carbon dioxide be taken out of the water? Try the yellow air wheel or the cord of the night lamp.`;
      if (model.night && model.night.morning < AQUA_PH.low && model.night.morning > 7.85 && model.air > 0) return `At 7 am the pH was ${model.night.morning.toFixed(2)}. That is better, but still below 8.0. Open the air further.`;
      return isDay(hourOf(model.t)) ? 'Turn the clock to the evening and on through the night, and watch the graph.' : 'Turn the clock on to 7 am and watch the graph.';
    },
    readout() {
      const [e, m] = [model.evening, model.morning];
      const steady = model.pH >= AQUA_PH.low - 0.005 && model.pH <= AQUA_PH.high + 0.005;
      return [
        { label: 'Time', value: clockWords(model.t) },
        { label: 'Read from the chart', value: e || m ? `${e ? `${clockWords(e.t)}: pH ${e.read!.toFixed(1)}` : ''}${e && m ? ', ' : ''}${m ? `${clockWords(m.t)}: pH ${m.read!.toFixed(1)}` : ''}` : 'nothing yet' },
        { label: 'pH meter (keep 8.0 to 8.4)', value: model.meter ? model.pH.toFixed(2) : 'switched on later', tone: model.meter && steady ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls,
    labels(): SimLabel[] {
      if (!running) return [];
      const f = T + 0.005;
      const out: SimLabel[] = [
        { id: 'aqp-clock', position: ray3.world(tag.clock, R.clock.x, f, -0.36), text: 'Clock', sub: clockWords(model.t) },
        { id: 'aqp-bottle', position: ray3.world(tag.bottle, R.bottle.x, f, -0.36), text: 'Indicator' },
      ];
      if (!small(ctx)) out.push({ id: 'aqp-tank', position: ray3.world(tag.tank, K.x, f, -0.36), text: 'Tank', sub: 'orange dots: dissolved CO₂' });
      if (model.meter) {
        out.push({ id: 'aqp-valve', position: ray3.world(tag.valve, R.valve.x, R.valve.y - 0.21, R.valve.z), text: 'Air' });
        out.push({ id: 'aqp-cord', position: ray3.world(tag.cord, R.lamp.cord, R.lamp.cordY - 0.2, R.lamp.cordZ), text: 'Night lamp' });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.live(false);
      rig.setClock(AQUA_PH.off);
      rig.setValve(0);
      rig.setCord(0);
      R.rack.forEach((x, i) => rig.setTube(i, x, T + 0.02, R.rackZ));
      rig.setDropper(R.bottle.x, restY, R.bottle.z);
      rig.draw(IDLE_SCREEN);
    },
  };
}
