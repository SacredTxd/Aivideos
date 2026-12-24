// The heart station: the student presses the two rubber bulbs on the bench in the right ventricle of the walk-in heart
// (press one down with the mouse or a finger, or tap it). One bulb squeezes the two atria, the other the two
// ventricles. On the board the valves open and shut and the beads of blood move on through the chambers and
// round the two loops, turning red in the lungs and blue again in the body. The task is to take the marked
// red blood cell round one whole circuit and to count how many times it passes through the heart.
// The model (body-heart.model.ts) holds the steps; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { HOME, MARKED, NEST, ROUTE, type HeartRig } from '../../../world/exhibits/body/body-heart';
import { fittedShot } from '../../arrows';
import { HEARTPUMP } from '../../data/body/body-heart';
import { Hands, alongLine } from '../../hands';
import type { SimContext, StationSim } from '../types';
import { HeartModel, PLACE_NAMES, VESSEL_OUT, oxygenatedIn, type Pump } from './body-heart.model';

/** seconds a lot of blood takes to move from one place to the next */
const TRAVEL = 1.5;
const LOTS = 4;

/** A point part of the way (0 to 1) along a run of straight pieces. */
function along(pts: [number, number, number][], u: number, out: [number, number, number]): void {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let left = THREE.MathUtils.clamp(u, 0, 1) * total;
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (left <= len || i === pts.length - 1) {
      const k = len > 0 ? Math.min(1, left / len) : 0;
      out[0] = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k;
      out[1] = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k;
      out[2] = pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * k;
      return;
    }
    left -= len;
  }
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as HeartRig;
  const model = new HeartModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.8);
  const travel = ctx.reducedMotion ? 0.25 : TRAVEL;
  const per = HEARTPUMP.beads;
  /** each lot of blood: where it was, where it is, and how far along the way (1 = arrived) */
  const moves = model.lots.map((p) => ({ from: p, to: p, t: 1 }));
  const press: Record<Pump, { held: number; shown: number; pulse: number; armed: boolean; from: number }> = {
    atria: { held: 0, shown: 0, pulse: 0, armed: true, from: 0 },
    ventricles: { held: 0, shown: 0, pulse: 0, armed: true, from: 0 },
  };
  const line = { origin: new THREE.Vector3(), dir: new THREE.Vector3() };
  const spot: [number, number, number] = [0, 0, 0];
  let running = false;
  let valves = { av: 0, arterial: 0 };
  /** which valves the blood is passing through now, and for how much longer */
  let flow: { pump: Pump; left: number } | null = null;
  let said = '';
  let wasSolved = false;

  const squeeze = (pump: Pump) => {
    if (!running) return;
    // blood already on its way arrives before the next lot sets off
    for (const mv of moves) mv.t = 1;
    const result = model.squeeze(pump);
    if (!result.moved) {
      said = result.why ?? '';
      ctx.sound('tick');
      return;
    }
    said = '';
    ctx.sound('thud');
    model.lots.forEach((p, i) => {
      if (moves[i].to !== p) moves[i] = { from: moves[i].to, to: p, t: 0 };
    });
    flow = { pump, left: travel * 0.7 };
    if (model.solved && !wasSolved) {
      wasSolved = true;
      ctx.sound('right');
    }
  };
  /** A tap or a button: the bulb dips by itself. */
  const tap = (pump: Pump) => {
    press[pump].pulse = 0.28;
    squeeze(pump);
  };

  for (const pump of ['atria', 'ventricles'] as const) {
    const s = press[pump];
    hands.add({
      object: rig.bulbs[pump],
      hint: true,
      onGrab(ray) {
        rig.bulbLine(pump, line.origin, line.dir);
        s.from = alongLine(ray, line.origin, line.dir);
      },
      onDrag(ray) {
        rig.bulbLine(pump, line.origin, line.dir);
        s.held = THREE.MathUtils.clamp((alongLine(ray, line.origin, line.dir) - s.from) / rig.bulbTravel, 0, 1);
        // one squeeze for each press: let the bulb come up again before the next
        if (s.armed && s.held > 0.7) {
          s.armed = false;
          squeeze(pump);
        } else if (!s.armed && s.held < 0.3) s.armed = true;
      },
      onRelease() {
        s.held = 0;
        s.armed = true;
      },
      onTap() {
        tap(pump);
      },
    });
  }

  /** How far along its vessel bead k of a lot is, 0 to 1, at time t of the move: the beads set off one after another. */
  const progress = (t: number, k: number) => THREE.MathUtils.smootherstep(THREE.MathUtils.clamp(t * 1.24 - k * 0.08, 0, 1), 0, 1);
  /** The stretch of the way over which a bead changes colour: the last of it, inside the lungs or the body. */
  const CHANGE = [0.88, 0.99] as const;

  const place = () => {
    for (let lot = 0; lot < LOTS; lot++) {
      const mv = moves[lot];
      for (let k = 0; k < per; k++) {
        const nest = NEST[k % NEST.length];
        let x: number;
        let y: number;
        let lift = 0;
        let oxygen: number;
        if (mv.t >= 1 || mv.from === mv.to) {
          x = HOME[mv.to][0] + nest[0];
          y = HOME[mv.to][1] + nest[1];
          oxygen = oxygenatedIn(mv.to) ? 1 : 0;
        } else {
          // the beads set off one after another and run in a line along the vessel
          const u = progress(mv.t, k);
          along(ROUTE[mv.from], u, spot);
          const spread = Math.pow(Math.abs(1 - 2 * u), 3);
          x = spot[0] + nest[0] * spread;
          y = spot[1] + nest[1] * spread;
          lift = spot[2];
          // blood takes in oxygen in the lungs and gives it up in the body: the colour changes only once the bead
          // is inside the lungs or the body, never in the artery on the way there
          const a = oxygenatedIn(mv.from) ? 1 : 0;
          const b = oxygenatedIn(mv.to) ? 1 : 0;
          oxygen = a + (b - a) * THREE.MathUtils.smoothstep(u, CHANGE[0], CHANGE[1]);
        }
        const marked = lot === 0 && k === 0;
        rig.setBead(lot * per + k, x, y, lift + (marked ? 0.012 : 0), marked ? MARKED : 1, oxygen);
      }
    }
    rig.commit();
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      place();
    },
    update(dt) {
      for (const mv of moves) if (mv.t < 1) mv.t = Math.min(1, mv.t + dt / travel);
      if (flow) {
        flow.left -= dt;
        if (flow.left <= 0) flow = null;
      }
      // the valves open only while blood is pushed through them the right way; at all other times they are shut
      const ease = 1 - Math.exp(-14 * dt);
      valves = {
        av: valves.av + ((flow?.pump === 'atria' ? 1 : 0) - valves.av) * ease,
        arterial: valves.arterial + ((flow?.pump === 'ventricles' ? 1 : 0) - valves.arterial) * ease,
      };
      rig.setValves(valves.av, valves.arterial);
      for (const pump of ['atria', 'ventricles'] as const) {
        const s = press[pump];
        s.pulse = Math.max(0, s.pulse - dt);
        const want = Math.max(s.held, s.pulse > 0 ? 1 : 0);
        s.shown += (want - s.shown) * (1 - Math.exp(-18 * dt));
        rig.setBulb(pump, s.shown);
      }
      place();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (said) return said;
      return 'Press a bulb down, or tap it. Blood moves on only when the chambers that hold it are squeezed.';
    },
    readout() {
      const cell = model.cell;
      // the marked cell leads its lot; it has arrived when it is half-way through its change of colour, so that
      // the words "in the lungs, oxygenated" and the bead's colour change together
      const moving = moves[0].t < 1 && moves[0].from !== moves[0].to && progress(moves[0].t, 0) < (CHANGE[0] + CHANGE[1]) / 2;
      const from = moves[0].from;
      const through = VESSEL_OUT[from];
      const where = moving ? `passing through the ${through ?? 'valve'} to the ${PLACE_NAMES[cell]}` : `in the ${PLACE_NAMES[cell]}`;
      // the colour changes as the cell arrives in the lungs or in the body, not on the way there
      const oxygenated = moving ? oxygenatedIn(from) : model.oxygenated;
      // counted afresh in each circuit: once when the right ventricle has pumped it, twice when the left has too
      const times = model.passes === 0 ? 0 : ((model.passes - 1) % 2) + 1;
      const pumped = times === 0 ? 'not yet' : times === 1 ? 'once: to the lungs' : 'twice: to the lungs, then to the body';
      const task = model.solved
        ? 'Back in the right atrium: through the heart twice in one circuit. A double circulation.'
        : `Take the marked cell right round the circuit. Now squeeze the ${model.due}.`;
      // three tiles, so that the panel stays one row high and the board stays in view
      return [
        { label: 'Marked red blood cell', value: `${where}, ${oxygenated ? 'oxygenated' : 'deoxygenated'}` },
        { label: 'Pumped out of the heart in this circuit', value: pumped },
        { label: 'Your task', value: task, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        { id: 'atria', label: 'Squeeze the atria', run: () => tap('atria') },
        { id: 'ventricles', label: 'Squeeze the ventricles', run: () => tap('ventricles') },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      rig.setValves(0, 0);
      rig.setBulb('atria', 0);
      rig.setBulb('ventricles', 0);
      rig.rest();
    },
  };
}
