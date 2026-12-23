// Osmosis bench: the student lowers a potato strip into each of three beakers with the tongs, waits out the
// soak (40 minutes pass in 6 seconds, and the bench says so), lifts each strip onto the balance and the ruler,
// and turns the arrow above each beaker to show the net movement of water molecules. The screen then shows a
// model picture of the cells with that movement drawn in.
// The model (mangrove-roots.model.ts) holds the strips and the figures; this file reads the hands and moves
// the strips, the tongs and the arrows. Everything is handled directly, so there is no slider. The direction
// of water movement has nothing on the bench to take hold of, so it is given by turning an arrow on the board.
// Each hand action also has a button: a beaker's button does what a tap on its strip does.
import * as THREE from 'three';
import { damp, lerp, lerpAngle, smooth } from '../../../core/math';
import { BENCH, IDLE_VIEW, type RootsRig, type ScreenView } from '../../../world/exhibits/mangrove/mangrove-roots';
import { fittedShot } from '../../arrows';
import { OSMOSIS } from '../../data/mangrove/mangrove-roots';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { BEAKERS, FLOW_WORD, LIQUID, OsmosisModel, STRIP_WORD, cellsFor, flowIn, grams, mm, percent, percentChange, progress, type Beaker, type Flow } from './mangrove-roots.model';

const Zn = new THREE.Vector3(0, 0, 1);
const DIAL_ANGLE: Record<Flow, number> = { in: Math.PI, none: Math.PI / 2, out: 0 };
const SHORT: Record<Beaker, string> = { water: 'distilled', equal: 'sugar', sea: 'seawater' };
const CELL_WORD = { turgid: 'Cells turgid', unchanged: 'Cells unchanged', plasmolysed: 'Cells plasmolysed' } as const;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as RootsRig;
  const model = new OsmosisModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.17);
  const B = BENCH;
  const T = B.top;
  let running = false;

  /* ---------- the pointer's ray in the exhibit's own space ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const plane = new THREE.Vector3(0, 0, B.carryZ);
  const onCarry = (ray: THREE.Ray): THREE.Vector3 | null => {
    rig.root.updateWorldMatrix(true, false);
    return onPlane(local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert()), plane, Zn, hit);
  };

  /* ---------- the three strips: each belongs to a beaker once it has been lowered into one ---------- */
  interface Strip {
    beaker: Beaker | null;
    at: THREE.Vector3;
    from: THREE.Vector3;
    to: THREE.Vector3;
    lean: number;
    /** 0 to 1 along the hop from one place to the next */
    t: number;
    held: boolean;
  }
  const tileAt = (i: number) => new THREE.Vector3(B.tile.x, T + 0.018, B.tile.z - 0.05 + i * 0.05);
  const strips: Strip[] = [0, 1, 2].map((i) => ({ beaker: null, at: tileAt(i), from: tileAt(i), to: tileAt(i), lean: 0, t: 1, held: false }));
  const stripOf = (b: Beaker): Strip | undefined => strips.find((s) => s.beaker === b);
  const ratio = (s: Strip): number => (s.beaker ? model.length(s.beaker) / OSMOSIS.length : 1);
  /** where a strip rests, from where the model says it is */
  const restAt = (s: Strip, i: number, out: THREE.Vector3): number => {
    const w = s.beaker ? model.where[s.beaker] : 'tile';
    if (!s.beaker || w === 'tile') out.copy(tileAt(i));
    else if (w === 'beaker') out.set(B.beakers[s.beaker], T + 0.058, B.beakerZ);
    else if (w === 'balance') out.set(B.balance.zero + (B.strip * ratio(s)) / 2, T + 0.071, B.balance.z - 0.02);
    else out.set(B.beakers[s.beaker], T + 0.02, B.dishZ);
    return w === 'beaker' ? 1.12 : 0;
  };
  const send = (s: Strip) => {
    s.from.copy(s.at);
    s.t = 0;
  };

  /* ---------- the steps ---------- */
  const lower = (s: Strip, b: Beaker): boolean => {
    if (s.beaker || stripOf(b) || !model.lower(b)) return false;
    s.beaker = b;
    send(s);
    ctx.sound('splash');
    return true;
  };
  const lift = (b: Beaker): boolean => {
    const before = model.onBalance;
    if (!model.lift(b)) return false;
    for (const s of strips) if (s.beaker === b || (before && s.beaker === before)) send(s);
    ctx.sound('ping');
    return true;
  };
  const rest = (b: Beaker): boolean => {
    if (!model.rest(b)) return false;
    send(stripOf(b)!);
    ctx.sound('click');
    return true;
  };
  /** what a tap on a beaker's strip, or the beaker's button, does */
  const next = (b: Beaker) => {
    const step = model.step(b);
    if (step === 'lower') {
      const s = strips.find((x) => !x.beaker);
      if (s) lower(s, b);
    } else if (step === 'lift') lift(b);
    else if (step === 'rest') rest(b);
  };
  const turn = (b: Beaker) => {
    const v = model.turn(b);
    if (v) ctx.sound(v.ok ? (model.solved ? 'bell' : 'right') : 'wrong');
  };

  /* ---------- the hands ---------- */
  const nearBeaker = (x: number): Beaker | null => BEAKERS.find((b) => Math.abs(x - B.beakers[b]) < 0.13) ?? null;
  strips.forEach((s, i) => {
    hands.add({
      object: rig.grips[i],
      hint: i === 0,
      enabled: () => !s.beaker || model.step(s.beaker) !== null,
      onDrag(ray) {
        const p = onCarry(ray);
        if (!p) return;
        s.held = true;
        s.at.set(p.x, Math.max(T + 0.05, p.y), B.carryZ);
      },
      onRelease() {
        if (!s.held) return;
        s.held = false;
        const b = nearBeaker(s.at.x);
        const overBalance = Math.abs(s.at.x - B.balance.x) < 0.2;
        if (!s.beaker) {
          if (!b || !lower(s, b)) send(s);
        } else if (overBalance && model.where[s.beaker] !== 'balance') {
          if (!lift(s.beaker)) send(s);
        } else if (!overBalance && model.where[s.beaker] === 'balance') rest(s.beaker);
        else send(s);
      },
      onTap() {
        if (s.beaker) next(s.beaker);
        else {
          const b = BEAKERS.find((x) => model.where[x] === 'tile');
          if (b) lower(s, b);
        }
      },
    });
  });
  for (const b of BEAKERS)
    hands.add({
      object: rig.dials[b],
      enabled: () => model.canAnswer(b),
      onDrag(ray) {
        const p = onCarry(ray);
        if (!p) return;
        // the arrow clicks to the nearest of its three marks
        const a = Math.atan2(p.y - B.dialY, p.x - B.beakers[b]);
        const f: Flow = a > Math.PI * 0.75 || a < -Math.PI * 0.75 ? 'in' : a > Math.PI * 0.25 ? 'none' : a > -Math.PI * 0.5 ? 'out' : 'in';
        if (f !== model.flow[b]) {
          const v = model.answer(b, f);
          if (v) ctx.sound(v.ok ? (model.solved ? 'bell' : 'right') : 'wrong');
        }
      },
      onTap: () => turn(b),
    });

  /* ---------- what is shown ---------- */
  const dialNow: Record<Beaker, number> = { water: -Math.PI / 2, equal: -Math.PI / 2, sea: -Math.PI / 2 };
  const target = new THREE.Vector3();
  let stamp = '';
  const view = (): ScreenView => {
    const on = model.onBalance;
    const out = { cells: {}, rows: {}, start: { length: mm(OSMOSIS.length), mass: grams(OSMOSIS.mass) }, pan: on ? `${mm(model.length(on))}   ${grams(model.mass(on))}` : '' } as ScreenView;
    for (const b of BEAKERS) {
      const present = model.where[b] !== 'tile';
      const kind = cellsFor(flowIn(b));
      const sign = kind === 'turgid' ? 1 : kind === 'plasmolysed' ? -1 : 0;
      out.cells[b] = {
        present,
        change: sign * progress(model.minutes[b]),
        flow: model.right(b) ? flowIn(b) : null,
        caption: model.soaked(b) ? CELL_WORD[kind] : `after ${Math.floor(model.minutes[b])} min`,
      };
      out.rows[b] = model.measured[b] ? { length: mm(model.length(b)), mass: grams(model.mass(b)), change: percent(percentChange(OSMOSIS.mass, model.mass(b))) } : null;
    }
    return out;
  };
  const draw = (dt: number) => {
    model.tick(dt);
    const k = ctx.reducedMotion ? 1 : damp(12, dt);
    let carried: Strip | null = null;
    strips.forEach((s, i) => {
      const lean = restAt(s, i, target);
      if (s.held) {
        s.lean = lerp(s.lean, 0, k);
        carried = s;
      } else {
        if (s.t < 1) {
          // a hop from one place to the next, in the tongs
          s.t = ctx.reducedMotion ? 1 : Math.min(1, s.t + dt / 0.7);
          const e = smooth(0, 1, s.t);
          s.at.lerpVectors(s.from, target, e);
          s.at.y += Math.sin(Math.PI * e) * 0.2;
          if (s.t < 1) carried = s;
        } else s.at.copy(target);
        s.lean = lerp(s.lean, s.t > 0.6 ? lean : 0, k);
      }
      // a strip that has lost water is limp: its ends droop when it is lifted by the middle
      const limp = s.beaker && flowIn(s.beaker) === 'out' ? progress(model.minutes[s.beaker]) : 0;
      const lifted = s.held || s.t < 1;
      rig.setStrip(i, s.at.x, s.at.y, s.at.z, s.lean, ratio(s), lifted ? 0.05 + limp * 0.5 : 0);
    });
    const c = carried as Strip | null;
    if (c) rig.setTongs(false, c.at.x, c.at.y, c.at.z);
    else rig.setTongs(true);
    for (const b of BEAKERS) {
      dialNow[b] = lerpAngle(dialNow[b], model.flow[b] ? DIAL_ANGLE[model.flow[b]] : -Math.PI / 2, k);
      rig.setDial(b, dialNow[b]);
    }
    const now = BEAKERS.map((b) => `${model.where[b]}${Math.round(progress(model.minutes[b]) * 24)}${Math.floor(model.minutes[b])}${model.measured[b]}${model.right(b)}`).join('|');
    if (now !== stamp) {
      stamp = now;
      rig.draw(view());
    }
  };

  const state = (b: Beaker): string => {
    if (model.where[b] === 'tile') return 'No strip yet';
    if (!model.soaked(b)) return `Soaking: ${Math.floor(model.minutes[b])} of ${OSMOSIS.soakMinutes} min`;
    if (!model.measured[b]) return 'Soaked: lift it onto the balance';
    const found = `${mm(model.length(b))}, ${grams(model.mass(b))}`;
    return model.right(b) ? `${found}. Water: ${FLOW_WORD[flowIn(b)]}` : `${found}: ${STRIP_WORD[cellsFor(flowIn(b))]}`;
  };
  const labelAt = BEAKERS.map(() => new THREE.Vector3());
  const panAt = new THREE.Vector3();

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      hands.start();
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
      if (model.last && !model.last.ok && !model.solved) return model.last.reason;
      if (BEAKERS.some((b) => model.where[b] === 'tile')) return 'Drag a potato strip from the tile into each beaker with the tongs, or pick a strip and it goes into the next beaker.';
      if (BEAKERS.some((b) => !model.soaked(b))) return `The strips soak for ${OSMOSIS.soakMinutes} minutes. Here that takes ${OSMOSIS.soakSeconds} seconds.`;
      if (BEAKERS.some((b) => !model.measured[b])) return 'Lift each strip out onto the balance. Read its length on the ruler and its mass, and compare them with 100 mm and 10.0 g.';
      if (!model.solved) return model.last?.ok ? model.last.reason : 'Turn the arrow above each beaker: which way did the water molecules move, overall?';
      return 'Where the water potentials differed, the net movement of water molecules was from the higher water potential to the lower. In seawater the cells lost water and were plasmolysed.';
    },
    readout() {
      return BEAKERS.map((b) => ({ label: LIQUID[b], value: state(b), tone: model.measured[b] && model.right(b) ? ('ok' as const) : ('plain' as const) }));
    },
    controls() {
      return [
        ...BEAKERS.map((b) => {
          const step = model.step(b);
          const label = `${step === 'lower' ? 'Lower a strip' : step === 'rest' ? 'To its dish' : 'Lift to balance'}: ${SHORT[b]}`;
          return { id: b, label, disabled: step === null, run: () => next(b) };
        }),
        ...BEAKERS.map((b) => ({ id: `${b}-flow`, label: `Turn arrow: ${SHORT[b]}`, disabled: !model.canAnswer(b), run: () => turn(b) })),
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      rig.root.updateWorldMatrix(true, false);
      const out: SimLabel[] = [];
      BEAKERS.forEach((b, i) => {
        if (model.where[b] !== 'beaker') return;
        out.push({
          id: `roots-${b}`,
          position: labelAt[i].set(B.beakers[b], T + 0.19, B.beakerZ).applyMatrix4(rig.root.matrixWorld),
          text: model.soaked(b) ? 'Soaked' : `${Math.floor(model.minutes[b])} min`,
          sub: model.soaked(b) ? 'lift it out' : `of ${OSMOSIS.soakMinutes}`,
        });
      });
      const on = model.onBalance;
      if (on) out.push({ id: 'roots-pan', position: panAt.set(B.balance.x, T + 0.14, B.balance.z).applyMatrix4(rig.root.matrixWorld), text: `${mm(model.length(on))} · ${grams(model.mass(on))}`, sub: `was ${mm(OSMOSIS.length)} · ${grams(OSMOSIS.mass)}` });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      strips.forEach((_, i) => {
        const p = tileAt(i);
        rig.setStrip(i, p.x, p.y, p.z, 0, 1, 0);
      });
      rig.setTongs(true);
      for (const b of BEAKERS) rig.setDial(b, -Math.PI / 2);
      rig.draw(IDLE_VIEW);
    },
  };
}
