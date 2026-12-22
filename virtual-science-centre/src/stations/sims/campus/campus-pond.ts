// Pond station: the student sets four picture tiles out in the order of the food chain, scoops the tadpoles
// out of the pond with the net, turns an arrow under each of the other tiles to predict what will happen,
// then cranks the season wheel to let the weeks pass and watches the pond.
// The model (campus-pond.model.ts) holds the food chain and the changes; this file reads the hands, moves
// the tiles, the net, the arrows and the wheel, and keeps the pond's animals swimming.
// Everything is handled directly, so there is no slider. A prediction has nothing in the pond to take hold
// of, so it is made by turning an arrow on the board. Each hand action also has a button.
import * as THREE from 'three';
import { clamp, damp, lerpAngle } from '../../../core/math';
import { BOARD, type PondRig } from '../../../world/exhibits/campus/campus-pond';
import { fittedShot } from '../../arrows';
import { PONDLIFE } from '../../data/campus/campus-pond';
import { Hands, Turner, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { CHAIN, NAMES, PondModel, WATCHED, type Organism, type Trend, type Watched } from './campus-pond.model';

const Yn = new THREE.Vector3(0, 1, 0);
const Zn = new THREE.Vector3(0, 0, 1);
const TREND_WORD: Record<Trend, string> = { more: 'more', fewer: 'fewer', same: 'no change' };
/** the populations in the pond, as they are named in a sentence */
const MANY: Record<Watched, string> = { algae: 'algae', fish: 'small fish', kingfisher: 'kingfishers' };
const DIAL_ANGLE: Record<Trend, number> = { more: Math.PI / 2, same: 0, fewer: -Math.PI / 2 };
/** weeks that pass each second when the button turns the wheel */
const AUTO_WEEKS = 2;

interface Swimmer {
  /** where it lives in the pond, as a fraction of the pond's half-widths */
  hx: number;
  hz: number;
  phase: number;
  speed: number;
  x: number;
  z: number;
  heading: number;
  size: number;
  /** pushed aside by the net */
  fx: number;
  fz: number;
  caught: boolean;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as PondRig;
  const model = new PondModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 3.3);
  const P = rig.pond;
  const N_TAD = rig.counts.tadpoles;
  const N_FISH = rig.counts.fish;
  let running = false;
  let clock = 0;

  /* ---------- the pointer's ray in the exhibit's own space ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const toLocal = (ray: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };

  /* ---------- the tiles ---------- */
  const tileAt = {} as Record<Organism, THREE.Vector3>;
  const held = {} as Record<Organism, boolean>;
  for (const o of CHAIN) {
    tileAt[o] = rig.tray[o].clone();
    held[o] = false;
  }
  const facePlane = new THREE.Vector3(0, 0, BOARD.z + 0.1);
  /** seconds until a full board is checked, or -1 */
  let checkIn = -1;
  const afterPlacing = () => {
    ctx.sound('thud');
    if (model.full) checkIn = 0.7;
  };
  const toggleTile = (o: Organism) => {
    if (model.chainRight) return;
    if (model.slotOf(o) >= 0) {
      model.takeBack(o);
      checkIn = -1;
      ctx.sound('click');
    } else if (model.place(o) >= 0) afterPlacing();
  };
  for (const o of CHAIN) {
    hands.add({
      object: rig.tiles[o],
      hint: o === 'algae',
      enabled: () => !model.chainRight,
      onDrag(ray) {
        const p = onPlane(toLocal(ray), facePlane, Zn, hit);
        if (!p) return;
        held[o] = true;
        tileAt[o].set(clamp(p.x, 0.6, 2.9), clamp(p.y, 0.5, 1.8), facePlane.z);
      },
      onRelease() {
        if (!held[o]) return;
        held[o] = false;
        // let go over a space and it goes in; anywhere else it goes back to the ledge
        let best = -1;
        let near = 0.34;
        rig.slots.forEach((s, i) => {
          const d = Math.hypot(tileAt[o].x - s.x, tileAt[o].y - s.y);
          if (d < near && (model.order[i] === null || model.order[i] === o)) {
            near = d;
            best = i;
          }
        });
        model.takeBack(o);
        checkIn = -1;
        if (best >= 0 && model.place(o, best) >= 0) afterPlacing();
      },
      onTap: () => toggleTile(o),
    });
  }

  /* ---------- the pond's swimmers ---------- */
  let seed = 77;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const swimmers: Swimmer[] = Array.from({ length: N_TAD + N_FISH }, (_, i) => {
    const a = rnd() * Math.PI * 2;
    const k = 0.2 + Math.sqrt(rnd()) * 0.55;
    return { hx: Math.cos(a) * k, hz: Math.sin(a) * k, phase: rnd() * 6.3, speed: (i < N_TAD ? 0.55 : 0.4) * (0.7 + rnd() * 0.6), x: 0, z: 0, heading: 0, size: 1, fx: 0, fz: 0, caught: false };
  });

  /* ---------- the net ---------- */
  const netAt = rig.netHome.clone();
  const netWant = rig.netHome.clone();
  let netHeld = false;
  /** 0 to 1 while the button's sweep runs, else -1 */
  let sweep = -1;
  let splashIn = 0;
  const canScoop = () => model.chainRight && !model.scooped && model.week === 0;
  const waterPlane = new THREE.Vector3(0, P.water, 0);
  const intoPond = (v: THREE.Vector3) => {
    const dx = (v.x - P.x) / (P.rx * 0.95);
    const dz = (v.z - P.z) / (P.rz * 0.95);
    const d = Math.hypot(dx, dz);
    if (d > 1) v.set(P.x + (dx / d) * P.rx * 0.95, v.y, P.z + (dz / d) * P.rz * 0.95);
    return v;
  };
  hands.add({
    object: rig.net,
    hint: true,
    enabled: () => canScoop() && sweep < 0,
    onGrab() {
      netHeld = true;
      netWant.copy(netAt);
    },
    onDrag(ray) {
      const p = onPlane(toLocal(ray), waterPlane, Yn, hit);
      if (p) intoPond(netWant.set(p.x, P.water + 0.03, p.z));
    },
    onRelease() {
      netHeld = false;
    },
    onTap() {
      if (canScoop()) sweep = 0;
    },
  });
  const useNet = () => {
    if (canScoop()) sweep = 0;
    else if (model.finished) {
      // put the tadpoles back for another go
      model.restore();
      for (const s of swimmers) s.caught = false;
      wheelAuto = false;
      ctx.sound('splash');
    }
  };

  /* ---------- the prediction arrows ---------- */
  const dialNow: Record<Watched, number> = { algae: Math.PI, fish: Math.PI, kingfisher: Math.PI };
  for (const w of WATCHED) {
    hands.add({
      object: rig.dials[w],
      hint: w === 'algae',
      enabled: () => model.canPredict(),
      onDrag(ray) {
        const p = onPlane(toLocal(ray), facePlane, Zn, hit);
        if (!p) return;
        const a = Math.atan2(p.y - rig.dialAt[w].y, p.x - rig.dialAt[w].x);
        // the arrow clicks to up, across or down
        const t: Trend = a > Math.PI / 4 && a < (Math.PI * 3) / 4 + 0.6 ? 'more' : a < -Math.PI / 4 && a > (-Math.PI * 3) / 4 - 0.6 ? 'fewer' : Math.abs(a) <= Math.PI / 4 ? 'same' : (model.prediction[w] ?? 'same');
        if (t !== model.prediction[w] && model.predict(w, t)) ctx.sound('tick');
      },
      onTap() {
        if (model.cyclePrediction(w)) ctx.sound('tick');
      },
    });
  }

  /* ---------- the season wheel ---------- */
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.wheelAxis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  let wheel = 0;
  let wheelAuto = false;
  let lastWeek = 0;
  const pass = (weeks: number) => {
    if (!model.run(weeks)) return;
    if (Math.floor(model.week) > lastWeek) ctx.sound('tick');
    lastWeek = Math.floor(model.week);
    if (model.finished) {
      wheelAuto = false;
      ctx.sound('bell');
    }
  };
  hands.add({
    object: rig.knob,
    hint: true,
    enabled: () => model.canRun(),
    onGrab(ray) {
      wheelAuto = false;
      turner.grab(ray);
    },
    onDrag(ray) {
      const d = turner.drag(ray);
      if (!model.canRun()) return;
      wheel += d;
      // turning either way lets time pass: a full turn is three weeks
      pass((Math.abs(d) / (Math.PI * 2)) * PONDLIFE.weeksPerTurn);
    },
    onTap() {
      if (model.canRun()) wheelAuto = true;
    },
  });

  /* ---------- what is shown ---------- */
  const shown = { algae: PONDLIFE.start.algae as number, bird: [0, 0] };
  const draw = (dt: number) => {
    const k = ctx.reducedMotion ? 1 : damp(13, dt);
    clock += dt;

    /* the board checks a full set of tiles after a moment */
    if (checkIn >= 0) {
      checkIn -= dt;
      if (checkIn < 0) {
        const result = model.check();
        if (result) ctx.sound(result.right ? 'bell' : 'wrong');
      }
    }
    for (const o of CHAIN) {
      if (!held[o]) {
        const at = model.slotOf(o);
        tileAt[o].lerp(at >= 0 ? rig.slots[at] : rig.tray[o], k);
      }
      rig.moveTile(o, tileAt[o].x, tileAt[o].y, tileAt[o].z);
    }

    /* the net: in the hand, sweeping for the button, or resting on the bucket */
    if (sweep >= 0) {
      sweep += dt / 2.4;
      const a = sweep * Math.PI * 4;
      netWant.set(P.x + Math.cos(a) * P.rx * 0.62 * (1 - sweep * 0.5), P.water + 0.03, P.z + Math.sin(a) * P.rz * 0.62 * (1 - sweep * 0.5));
      if (sweep >= 1) {
        sweep = -1;
        // whatever the sweep missed comes out with the last pass
        for (let i = 0; i < N_TAD; i++) swimmers[i].caught = true;
        model.scoop(model.tadpoles);
      }
    }
    const working = netHeld || sweep >= 0;
    if (!working || !canScoop()) {
      if (!netHeld && sweep < 0) netWant.copy(rig.netHome);
    }
    netAt.lerp(netWant, ctx.reducedMotion ? 1 : damp(working ? 16 : 7, dt));
    rig.moveNet(netAt.x, netAt.y, netAt.z);
    const netIn = working && Math.abs(netAt.y - (P.water + 0.03)) < 0.08;
    splashIn -= dt;

    /* tadpoles and fish */
    const fishShown = Math.round(PONDLIFE.start.fish * model.levels.fish);
    swimmers.forEach((s, i) => {
      const isFish = i >= N_TAD;
      const a = clock * s.speed + s.phase;
      const still = ctx.reducedMotion ? s.phase : a;
      let x = P.x + (s.hx + Math.cos(still) * 0.16) * P.rx;
      let z = P.z + (s.hz + Math.sin(still * 1.31) * 0.14) * P.rz;
      // small fish dart away from the net; its mesh is for tadpoles
      if (isFish && netIn) {
        const dx = x - netAt.x;
        const dz = z - netAt.z;
        const d = Math.hypot(dx, dz) || 1;
        const push = Math.max(0, 0.6 - d) * 0.9;
        s.fx += ((dx / d) * push - s.fx) * k;
        s.fz += ((dz / d) * push - s.fz) * k;
      } else {
        s.fx += -s.fx * damp(3, dt);
        s.fz += -s.fz * damp(3, dt);
      }
      x += s.fx;
      z += s.fz;
      if (dt > 0 && (Math.abs(x - s.x) > 1e-5 || Math.abs(z - s.z) > 1e-5)) s.heading = lerpAngle(s.heading, Math.atan2(z - s.z, x - s.x), damp(10, dt));
      s.x = x;
      s.z = z;
      if (!isFish && netIn && !s.caught && canScoop() && Math.hypot(x - netAt.x, z - netAt.z) < 0.27) {
        s.caught = true;
        model.scoop(1);
        if (splashIn <= 0) {
          ctx.sound('splash');
          splashIn = 0.18;
        }
      }
      const want = isFish ? (i - N_TAD < fishShown ? 1 : 0) : s.caught ? 0 : 1;
      s.size += (want - s.size) * (ctx.reducedMotion ? 1 : damp(6, dt));
      rig.swimmer(i, s.x, s.z, s.heading, s.size < 0.02 ? 0 : s.size);
    });

    /* algae and kingfishers follow their levels */
    shown.algae += (PONDLIFE.start.algae * model.levels.algae - shown.algae) * (ctx.reducedMotion ? 1 : damp(5, dt));
    rig.setAlgae(shown.algae);
    const birds = Math.round(PONDLIFE.start.kingfisher * model.levels.kingfisher);
    for (let i = 0; i < PONDLIFE.start.kingfisher; i++) {
      // the bird nearer the trunk is the one that leaves
      const want = i < birds ? 0 : 1;
      shown.bird[i] = ctx.reducedMotion ? want : clamp(shown.bird[i] + Math.sign(want - shown.bird[i]) * dt * 0.8, 0, 1);
      rig.kingfisher(i, shown.bird[i]);
    }

    /* arrows and wheel */
    for (const w of WATCHED) {
      const p = model.prediction[w];
      dialNow[w] = lerpAngle(dialNow[w], p ? DIAL_ANGLE[p] : Math.PI, k);
      rig.setDial(w, dialNow[w]);
    }
    if (wheelAuto && model.canRun()) {
      const weeks = AUTO_WEEKS * dt;
      wheel -= (weeks / PONDLIFE.weeksPerTurn) * Math.PI * 2;
      pass(weeks);
    }
    rig.setWheel(wheel);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (n >= 0) organismButton(CHAIN[n]);
    else if (e.code === 'KeyN') useNet();
    else if (e.code === 'KeyW') {
      if (model.canRun()) wheelAuto = true;
    } else return;
    e.preventDefault();
  };
  /** A button for each organism: it moves the tile while the chain is being built, and turns the arrow after. */
  function organismButton(o: Organism): void {
    if (!model.chainRight) toggleTile(o);
    else if (o !== 'tadpoles' && model.cyclePrediction(o)) ctx.sound('tick');
  }
  const organismOff = (o: Organism): boolean => (model.chainRight ? o === 'tadpoles' || !model.canPredict() : checkIn >= 0);

  const pondTag = { algae: new THREE.Vector3(), fish: new THREE.Vector3(), kingfisher: new THREE.Vector3(), wheel: new THREE.Vector3() };
  const world = (v: THREE.Vector3, x: number, y: number, z: number) => v.set(x, y, z).applyMatrix4(rig.root.matrixWorld);
  const happened = (w: Watched): string => {
    const t = model.trend(w);
    if (model.week === 0) return 'as at the start';
    if (!model.finished) return t === 'same' ? 'no change yet' : TREND_WORD[t];
    return `${TREND_WORD[t]}: ${model.prediction[w] === t ? 'as you predicted' : `you predicted ${TREND_WORD[model.prediction[w] as Trend]}`}`;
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
      draw(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      // the interface shows this line once, so it covers the whole experiment
      return 'Drag each tile to a space on the board. Then sweep the net through the pond, turn the three arrows to predict, and crank the season wheel.';
    },
    readout() {
      const placed = model.order.filter((o) => o !== null).length;
      const chain = model.chainRight
        ? 'Algae → tadpoles → small fish → kingfisher'
        : model.lastCheck && !model.lastCheck.right && placed < CHAIN.length
          ? model.lastCheck.reason
          : `${placed} of 4 tiles on the board`;
      const tadpoles = !model.chainRight ? `${model.tadpoles} in the pond` : model.scooped ? 'All scooped out' : model.tadpoles === PONDLIFE.start.tadpoles ? `${model.tadpoles} in the pond. Scoop them out with the net` : `${model.tadpoles} left in the pond`;
      const weeks = `Week ${Math.floor(model.week)} of ${PONDLIFE.weeks}`;
      const changes = WATCHED.map((w) => `${MANY[w]} ${model.trend(w) === 'same' ? 'no change yet' : TREND_WORD[model.trend(w)]}`).join(', ');
      const pond = !model.scooped
        ? 'As at the start'
        : !model.predicted
          ? `Turn the arrows to predict: ${WATCHED.filter((w) => model.prediction[w] === null).map((w) => MANY[w]).join(', ')}`
          : model.week === 0
            ? `${weeks}. Turn the season wheel`
            : model.finished
              ? `${weeks}: ${changes.replace(/ yet/g, '')}. You predicted ${model.score()} of 3`
              : `${weeks}: ${changes}`;
      return [
        { label: 'Food chain', value: chain, tone: 'plain' as const },
        { label: 'Tadpoles', value: tadpoles, tone: 'plain' as const },
        { label: 'The pond', value: pond, tone: model.finished ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        ...CHAIN.map((o) => ({ id: o, label: NAMES[o], disabled: organismOff(o), run: () => organismButton(o) })),
        { id: 'net', label: 'Use the net', disabled: !(canScoop() && sweep < 0) && !model.finished, run: useNet },
        { id: 'wheel', label: 'Turn the wheel', disabled: !model.canRun() || wheelAuto, run: () => void (wheelAuto = model.canRun()) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      rig.root.updateWorldMatrix(true, false);
      // the tiles carry their own names and the arrows point at printed words, so only the pond needs tags
      const out: SimLabel[] = [];
      if (model.scooped) {
        out.push({ id: 'pond-algae', position: world(pondTag.algae, P.x - P.rx * 0.45, P.water + 0.25, P.z + 0.1), text: 'Algae', sub: happened('algae') });
        out.push({ id: 'pond-fish', position: world(pondTag.fish, P.x + P.rx * 0.5, P.water + 0.25, P.z + 0.25), text: 'Small fish', sub: happened('fish') });
        out.push({ id: 'pond-kingfisher', position: world(pondTag.kingfisher, rig.perch.x, rig.perch.y, rig.perch.z), text: 'Kingfishers', sub: happened('kingfisher') });
        // the week shows on the empty ledge beside the wheel
        out.push({ id: 'wheel', position: world(pondTag.wheel, BOARD.wheel.x - 0.56, BOARD.wheel.y - 0.1, BOARD.z + 0.1), text: `Week ${Math.floor(model.week)}`, sub: `of ${PONDLIFE.weeks}` });
      }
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
