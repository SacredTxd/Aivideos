// Butterfly pea station: the student picks flowers from the vine and drops them in the jug of hot water, pours
// the blue tea into four glasses, squeezes a lime over one and tips sodium carbonate solution into another.
// The tea's colour and the pH meter change together. The model (campus-butterfly-pea.model.ts) holds the
// chemistry; this file reads the hands, moves the things on the bench and reports the figures.
// Everything is handled directly, so there is no slider: tap or drag a flower, the jug, the lime, the bottle
// or a glass. Each action also has a button.
import * as THREE from 'three';
import { clamp, damp, lerp } from '../../../core/math';
import { BENCH, WATER, type TeaRig } from '../../../world/exhibits/campus/campus-butterfly-pea';
import { fittedShot } from '../../arrows';
import { TEA } from '../../data/campus/campus-butterfly-pea';
import { Hands, alongLine, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { BAND_COLOURS, BAND_NAMES, TeaModel, WANTED, colourOf, meterReading, type Band } from './campus-butterfly-pea.model';

type FlowerState = 'vine' | 'held' | 'fly' | 'back' | 'jug';
interface Flower {
  state: FlowerState;
  x: number;
  y: number;
  z: number;
  /** where a flight began, and how far along it is */
  from: THREE.Vector3;
  t: number;
  /** its place among the flowers floating in the jug */
  slot: number;
}

/** A lime or a bottle: something carried over a glass that adds a dose each time it is worked. */
interface Tool {
  held: boolean;
  /** where the hand wants it, while held */
  want: THREE.Vector3;
  at: THREE.Vector3;
  /** the glass it is over, or -1 */
  over: number;
  /** seconds until the next dose while it is held over a glass */
  wait: number;
  /** seconds left of the squeeze now showing */
  pulse: number;
  /** seconds it stays over the glass after a button press */
  stay: number;
}

const T = BENCH.top;
const RIM = T + BENCH.glassH + 0.008;
const SQUEEZE = 0.3;
const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);

/** "Blue, purple and green": a list in words, with a capital only at the start. */
const list = (names: string[], capital = false): string => {
  const low = names.map((n) => n.toLowerCase());
  const text = low.length < 2 ? low.join('') : `${low.slice(0, -1).join(', ')} and ${low[low.length - 1]}`;
  return capital ? text.charAt(0).toUpperCase() + text.slice(1) : text;
};

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as TeaRig;
  const model = new TeaModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.7);
  let running = false;

  /* ---------- the pointer's ray in the bench's own space ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const toLocal = (ray: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };

  /* ---------- flowers ---------- */
  const flowers: Flower[] = BENCH.flowers.map(([x, y]) => ({ state: 'vine', x, y, z: BENCH.vineZ, from: new THREE.Vector3(), t: 0, slot: 0 }));
  const flowerPlane = new THREE.Vector3(0, 0, BENCH.vineZ + 0.14);
  const float = new THREE.Vector3();
  let jugLevel: number = BENCH.jugFull;
  const floatAt = (slot: number, out: THREE.Vector3): THREE.Vector3 => {
    const a = slot * 2.4;
    const r = slot === 0 ? 0 : 0.05;
    return rig.jugPoint(Math.cos(a) * r, 0.008 + (BENCH.jug.h - 0.03) * jugLevel + 0.004 + slot * 0.002, Math.sin(a) * r, out);
  };
  const pickFlower = (i: number): boolean => {
    const f = flowers[i];
    if ((f.state !== 'vine' && f.state !== 'held') || !model.pick()) return false;
    f.from.set(f.x, f.y, f.z);
    f.state = 'fly';
    f.t = 0;
    f.slot = model.picked - 1;
    ctx.sound('pop');
    return true;
  };
  const pickNext = () => {
    const i = flowers.findIndex((f) => f.state === 'vine');
    if (i >= 0) pickFlower(i);
  };
  flowers.forEach((f, i) =>
    hands.add({
      object: rig.flowers[i],
      hint: i === 3,
      enabled: () => f.state === 'vine' || f.state === 'held',
      onDrag(ray) {
        const p = onPlane(toLocal(ray), flowerPlane, Z, hit);
        if (!p) return;
        f.state = 'held';
        f.x = clamp(p.x, -1.5, 1.4);
        f.y = clamp(p.y, T + 0.06, 2.3);
        f.z = flowerPlane.z;
      },
      onRelease() {
        if (f.state !== 'held') return;
        // let go over the jug and it falls in; anywhere else it goes back to the vine
        if (Math.abs(f.x - BENCH.jug.x) < 0.3 && pickFlower(i)) return;
        f.from.set(f.x, f.y, f.z);
        f.state = 'back';
        f.t = 0;
      },
      onTap: () => void pickFlower(i),
    }),
  );

  /* ---------- the jug ---------- */
  const level = [0, 0, 0, 0];
  const shown = [7, 7, 7, 7];
  let jugX: number = BENCH.jug.x;
  let jugLift = 0;
  let jugTilt = 0;
  let jugHeld = false;
  let jugWant: number = BENCH.jug.x;
  let jugOver = -1;
  let jugDwell = 0;
  let jugDone = -1;
  /** the glass being poured into and the seconds of pouring left */
  let pouring = -1;
  let pourLeft = 0;
  const pourSpot = (i: number) => BENCH.glassX[i] - BENCH.pourOffset;
  const pourInto = (i: number): boolean => {
    if (!model.pour(i)) return false;
    level[i] = 0;
    shown[i] = 7;
    pouring = i;
    pourLeft = 0.9;
    jugLevel = Math.max(0.3, jugLevel - 0.13);
    ctx.sound('splash');
    return true;
  };
  const pourNext = () => {
    const empty = model.glasses.findIndex((g) => !g.poured);
    pourInto(empty >= 0 ? empty : model.probe);
  };
  const jugLine = new THREE.Vector3(0, T + 0.2, BENCH.jug.z);
  hands.add({
    object: rig.jug,
    hint: true,
    enabled: () => model.brewed,
    onGrab() {
      jugHeld = true;
      jugWant = jugX;
      jugDone = -1;
    },
    onDrag(ray) {
      jugWant = clamp(alongLine(toLocal(ray), jugLine, X), BENCH.jug.x - 0.25, pourSpot(TEA.glasses - 1) + 0.08);
    },
    onRelease() {
      jugHeld = false;
    },
    onTap: pourNext,
  });

  /* ---------- the lime and the bottle ---------- */
  const tool = (home: THREE.Vector3): Tool => ({ held: false, want: home.clone(), at: home.clone(), over: -1, wait: 0, pulse: 0, stay: 0 });
  const lime = tool(rig.home.lime);
  const bottle = tool(rig.home.bottle);
  const carry = new THREE.Vector3(0, 0, BENCH.glassZ);
  const anyTea = () => model.glasses.some((g) => g.poured);
  const glassUnder = (x: number): number => BENCH.glassX.findIndex((gx, i) => Math.abs(x - gx) < 0.13 && model.glasses[i].poured);
  /** a drop on its way down: from where, to which glass, and how far it has fallen */
  const drop = { on: false, x: 0, y: 0, t: 0, rgb: WATER as readonly [number, number, number] };
  let made = 0;
  const dose = (what: 'lime' | 'carbonate', i: number): boolean => {
    const ok = what === 'lime' ? model.addLime(i) : model.addCarbonate(i);
    if (!ok) return false;
    const t = what === 'lime' ? lime : bottle;
    t.over = i;
    t.pulse = SQUEEZE;
    if (!t.held) t.stay = 0.55;
    drop.on = true;
    drop.t = 0;
    drop.x = BENCH.glassX[i];
    drop.y = RIM + 0.1;
    drop.rgb = what === 'lime' ? [0.85, 0.9, 0.55] : [0.92, 0.96, 1];
    ctx.sound('tick');
    return true;
  };
  const addTool = (t: Tool, object: THREE.Object3D, what: 'lime' | 'carbonate') =>
    hands.add({
      object,
      hint: true,
      enabled: anyTea,
      onGrab() {
        t.held = true;
        t.want.copy(t.at);
        t.wait = 0.25;
        t.stay = 0;
      },
      onDrag(ray) {
        const p = onPlane(toLocal(ray), carry, Z, hit);
        if (p) t.want.set(clamp(p.x, -0.4, 1.48), clamp(p.y, RIM + 0.06, 1.9), BENCH.glassZ);
      },
      onRelease() {
        t.held = false;
      },
      onTap: () => void dose(what, model.probe),
    });
  addTool(lime, rig.lime, 'lime');
  addTool(bottle, rig.bottle, 'carbonate');
  /** where each tool is held to work it over a glass */
  const limeOver = (i: number, out: THREE.Vector3) => out.set(BENCH.glassX[i], RIM + 0.13, BENCH.glassZ);
  const bottleOver = (i: number, out: THREE.Vector3) => out.set(BENCH.glassX[i] - 0.2, RIM + 0.2, BENCH.glassZ);
  const goal = new THREE.Vector3();
  const stepTool = (t: Tool, home: THREE.Vector3, over: (i: number, out: THREE.Vector3) => THREE.Vector3, what: 'lime' | 'carbonate', dt: number) => {
    if (t.held) {
      const i = glassUnder(t.want.x);
      if (i !== t.over) {
        t.over = i;
        t.wait = 0.25;
      }
      if (i >= 0) {
        goal.copy(over(i, goal));
        t.wait -= dt;
        if (t.wait <= 0) {
          dose(what, i);
          t.wait = 0.5;
        }
      } else goal.copy(t.want);
    } else if (t.stay > 0 && t.over >= 0) {
      t.stay -= dt;
      over(t.over, goal);
    } else {
      t.over = -1;
      goal.copy(home);
    }
    t.at.lerp(goal, ctx.reducedMotion ? 1 : damp(14, dt));
    t.pulse = Math.max(0, t.pulse - dt);
  };

  /* ---------- the glasses and the probe ---------- */
  rig.glasses.forEach((object, i) =>
    hands.add({
      object,
      enabled: () => model.glasses[i].poured,
      onTap() {
        if (model.moveProbe(i)) ctx.sound('click');
      },
    }),
  );
  const probe = rig.home.probe.clone();
  let probeLean = 1.35;
  let meterKey = '';
  const colour: [number, number, number] = [0, 0, 0];
  const tagAt = BENCH.glassX.map(() => new THREE.Vector3());

  const draw = (dt: number) => {
    /* flowers */
    flowers.forEach((f, i) => {
      if (f.state === 'fly' || f.state === 'back') {
        f.t = Math.min(1, f.t + dt / (f.state === 'fly' ? 0.55 : 0.3));
        const to = f.state === 'fly' ? floatAt(f.slot, float) : float.set(BENCH.flowers[i][0], BENCH.flowers[i][1], BENCH.vineZ);
        const k = f.t * f.t * (3 - 2 * f.t);
        f.x = lerp(f.from.x, to.x, k);
        f.y = lerp(f.from.y, to.y, k) + (f.state === 'fly' ? Math.sin(Math.PI * f.t) * 0.22 : 0);
        f.z = lerp(f.from.z, to.z, k);
        if (f.t >= 1) {
          if (f.state === 'fly') ctx.sound('splash');
          f.state = f.state === 'fly' ? 'jug' : 'vine';
        }
        rig.setFlower(i, f.x, f.y, f.z, f.state === 'back' || f.state === 'vine' ? 0 : k);
      } else if (f.state === 'jug') {
        floatAt(f.slot, float);
        rig.setFlower(i, float.x, float.y, float.z, 1);
      } else rig.setFlower(i, f.x, f.y, f.z, 0);
    });

    /* the jug: carried by hand, or sent to a glass by the button, or back on its mat */
    const k = ctx.reducedMotion ? 1 : damp(12, dt);
    if (jugHeld) {
      const over = BENCH.glassX.findIndex((_, i) => Math.abs(jugWant - pourSpot(i)) < 0.1);
      if (over !== jugOver) {
        jugOver = over;
        jugDwell = 0;
        if (over < 0) jugDone = -1;
      }
      if (over >= 0 && over !== jugDone) {
        jugDwell += dt;
        if (jugDwell > 0.3 && pourInto(over)) jugDone = over;
      }
    }
    const target = pouring >= 0 ? pourSpot(pouring) : jugHeld ? jugWant : BENCH.jug.x;
    jugX += (target - jugX) * k;
    const away = jugHeld || pouring >= 0 || Math.abs(jugX - BENCH.jug.x) > 0.02;
    jugLift += ((away ? 0.11 : 0) - jugLift) * k;
    const tipping = pouring >= 0 && Math.abs(jugX - pourSpot(pouring)) < 0.04;
    if (tipping) {
      pourLeft -= dt;
      level[pouring] = Math.min(1, level[pouring] + dt / 0.8);
      if (pourLeft <= 0) pouring = -1;
    }
    jugTilt += ((tipping ? 0.62 : 0) - jugTilt) * k;
    rig.moveJug(jugX, jugLift, jugTilt);
    for (let i = 0; i < TEA.glasses; i++) if (model.glasses[i].poured && i !== pouring) level[i] = Math.min(1, level[i] + dt / 0.8);

    /* liquids */
    const s = model.strength;
    rig.setLiquid(0, jugLevel, [lerp(WATER[0], BAND_COLOURS.blue[0], s), lerp(WATER[1], BAND_COLOURS.blue[1], s), lerp(WATER[2], BAND_COLOURS.blue[2], s)]);
    for (let i = 0; i < TEA.glasses; i++) {
      const g = model.glasses[i];
      shown[i] += (model.pH(i) - shown[i]) * (ctx.reducedMotion ? 1 : damp(5, dt));
      rig.setLiquid(i + 1, g.poured ? level[i] * 0.86 : 0, colourOf(shown[i], colour));
    }

    /* tools */
    stepTool(lime, rig.home.lime, limeOver, 'lime', dt);
    stepTool(bottle, rig.home.bottle, bottleOver, 'carbonate', dt);
    const squash = Math.sin(Math.PI * (1 - lime.pulse / SQUEEZE));
    // the lime is held cut face down while it is carried
    rig.moveLime(lime.at.x, lime.at.y, lime.at.z, lime.pulse > 0 ? squash : 0);
    const tipped = bottle.over >= 0 && (bottle.held || bottle.stay > 0);
    const lean = tipped ? 2.0 + (bottle.pulse > 0 ? 0.12 * Math.sin(Math.PI * (1 - bottle.pulse / SQUEEZE)) : 0) : 0;
    bottleLean += (lean - bottleLean) * k;
    rig.moveBottle(bottle.at.x, bottle.at.y, bottle.at.z, bottleLean);

    /* the stream from the jug, or a drop from the lime or the bottle */
    if (tipping && jugTilt > 0.4) {
      const top = rig.jugPoint(BENCH.jug.r + 0.035, BENCH.jug.h - 0.03, 0, float);
      const surface = T + 0.014 + (BENCH.glassH - 0.02) * 0.86 * level[pouring];
      rig.drop({ x: top.x, y: top.y, z: BENCH.jug.z + 0.02, length: top.y - surface, width: 0.016, rgb: BAND_COLOURS.blue });
    } else if (drop.on) {
      drop.t += dt / 0.24;
      if (drop.t >= 1) drop.on = false;
      rig.drop(drop.on ? { x: drop.x, y: drop.y - (drop.y - RIM + 0.06) * drop.t * drop.t, z: BENCH.glassZ, length: 0.035, width: 0.02, rgb: drop.rgb } : null);
    } else rig.drop(null);

    /* the probe stands in the glass it was last moved to */
    const inGlass = model.glasses[model.probe].poured;
    if (inGlass) goal.set(BENCH.glassX[model.probe] + 0.012, T + 0.035, BENCH.glassZ - 0.025);
    else goal.copy(rig.home.probe);
    probe.lerp(goal, k);
    probeLean += ((inGlass ? 0.16 : 1.35) - probeLean) * k;
    rig.moveProbe(probe.x, probe.y, probe.z, probeLean);
    const reading = inGlass ? String(meterReading(model.pH(model.probe))) : '--';
    const band = inGlass ? model.band(model.probe) : null;
    const key = `${reading}${band}`;
    if (key !== meterKey) {
      meterKey = key;
      rig.drawMeter(reading, band ? BAND_NAMES[band] : 'No tea yet', band ? BAND_COLOURS[band] : null);
    }
  };
  let bottleLean = 0;

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyF') pickNext();
    else if (e.code === 'KeyP') pourNext();
    else if (e.code === 'KeyG' || e.code === 'ArrowRight') model.nextGlass();
    else if (e.code === 'KeyL') dose('lime', model.probe);
    else if (e.code === 'KeyC') dose('carbonate', model.probe);
    else return;
    e.preventDefault();
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      addEventListener('keydown', onKey);
      draw(0);
    },
    update(dt) {
      model.step(dt);
      draw(dt);
      const now = model.made().length;
      if (now > made) ctx.sound('ping');
      made = now;
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      // the interface shows this line once, so it covers the whole experiment
      return 'Tap or drag a flower to the jug. Carry the jug, the lime and the bottle to a glass, or tap them. Tap a glass to move the pH probe.';
    },
    readout() {
      const i = model.probe;
      const g = model.glasses[i];
      const poured = model.glasses.filter((x) => x.poured).length;
      const have = model.made();
      const missing = WANTED.filter((b: Band) => !have.includes(b));
      const tea = model.picked < TEA.flowersNeeded ? `${model.picked} of ${TEA.flowersNeeded} flowers in the jug` : !model.brewed ? 'Steeping' : poured === 0 ? 'Blue and ready to pour' : `${poured} of ${TEA.glasses} glasses poured`;
      return [
        g.poured ? { label: 'Glass with the pH probe', value: `Glass ${i + 1}: pH ${meterReading(model.pH(i))}, ${BAND_NAMES[model.band(i) as Band].toLowerCase()}` } : { label: 'Glass with the pH probe', value: `No tea yet. ${tea}` },
        { label: 'Added to this glass', value: g.poured ? `Lime juice: ${g.drops} ${g.drops === 1 ? 'squeeze' : 'squeezes'}. Sodium carbonate solution: ${g.squirts} ${g.squirts === 1 ? 'squirt' : 'squirts'}` : 'Nothing yet' },
        model.solved
          ? { label: 'Colours on the bench', value: 'Blue, purple, pink and green', tone: 'ok' as const }
          : { label: 'Colours on the bench', value: have.length ? `${list(have.map((b) => BAND_NAMES[b]), true)}. Still to make: ${list(missing.map((b) => BAND_NAMES[b]))}` : 'None yet. Make blue, purple, pink and green' },
      ];
    },
    controls() {
      const i = model.probe;
      return [
        { id: 'pick', label: 'Pick a flower', disabled: !flowers.some((f) => f.state === 'vine'), run: pickNext },
        { id: 'pour', label: 'Pour a glass', disabled: !model.brewed, run: pourNext },
        { id: 'glass', label: 'Probe to next glass', disabled: model.glasses.filter((g) => g.poured).length < 2, run: () => void model.nextGlass() },
        { id: 'lime', label: 'Squeeze lime', disabled: !model.canDose(i, 'lime'), run: () => void dose('lime', i) },
        { id: 'alkali', label: 'Add sodium carbonate', disabled: !model.canDose(i, 'carbonate'), run: () => void dose('carbonate', i) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      model.glasses.forEach((g, i) => {
        if (!g.poured) return;
        // the colour is what the eye sees; the pH is known only for the glass the probe stands in
        out.push({ id: `glass-${i}`, position: rig.tags[i].getWorldPosition(tagAt[i]), text: BAND_NAMES[model.band(i) as Band], sub: i === model.probe ? `pH ${meterReading(model.pH(i))}` : undefined });
      });
      return out;
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      rig.setLive(false);
    },
  };
}
