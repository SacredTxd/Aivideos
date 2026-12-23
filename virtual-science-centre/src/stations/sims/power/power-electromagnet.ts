// Electromagnet crane station. Everything is handled on the exhibit: the student drags a core from its stand
// into the coil (dropping the other one there swaps them; pulling the core down and out leaves none), turns the
// winder's handle to put more wire on, pushes the knife switch over, drags cells into the battery holder and
// turns the holder round by its yellow knob, and pulls the magnet itself down to the clips and lifts it. There is
// no slider. The buttons do the same as the hands for anyone who cannot drag.
// The model (power-electromagnet.model.ts) holds every figure.
import * as THREE from 'three';
import type { CraneRig } from '../../../world/exhibits/power/power-electromagnet';
import { ARROW, fittedShot, ForceArrow } from '../../arrows';
import { Hands, onPlane, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { MAGNET, MagnetModel, clipsFor, currentOf, needleAngle, type Core, type Lift } from './power-electromagnet.model';

type XYZ = [number, number, number];

const TAU = Math.PI * 2;
const approach = (from: number, to: number, step: number): number => (Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step);
const Zn = new THREE.Vector3(0, 0, 1);
/** how fast a core or a cell is carried, in metres a second */
const SPEED = 2.6;
/** seconds the magnet takes to go down or up */
const TRAVEL = 0.7;
/** metres of sideways drag that turn the battery holder half way round */
const HALF_TURN = 0.45;
/** seconds a clip takes to fall about half a metre: t = √(2h ÷ g), with g = 10 N/kg */
const FALL = Math.sqrt((2 * 0.5) / 10);
const CORE_NAME: Record<Core, string> = { none: 'no core', iron: 'soft-iron core', steel: 'steel core' };
const clipWord = (n: number): string => (n === 0 ? 'no clips' : n === 1 ? '1 clip' : `${n} clips`);
const amp = (cells: number): string => `${currentOf(cells).toFixed(1)} A`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as CraneRig;
  const model = new MagnetModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.0);
  const S = rig.spots;
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.axis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);

  let running = false;
  /** the magnet: 0 down at the tray, 1 up */
  const lift = { h: 1, to: 1, held: false, from: 0, grabY: 0 };
  const makeCore = (kind: 'iron' | 'steel') => ({ kind, at: [...S.rack[kind]] as XYZ, way: [] as XYZ[], goal: 'rack' as 'rack' | 'coil', held: false, seated: false, hand: [0, 0] as [number, number], off: [0, 0] as [number, number] });
  const cores = { iron: makeCore('iron'), steel: makeCore('steel') };
  type CoreState = (typeof cores)['iron'];
  /** turns on the coil as the winder moves, and where the button is taking it */
  let turns: number = MAGNET.minTurns;
  let turnsTo: number = MAGNET.minTurns;
  let cranking = false;
  let crank = 0;
  const cells = S.shelf.map((home) => ({ home, at: [...home] as XYZ, turn: 0, inHolder: false, held: false, seated: false, hand: [0, 0] as [number, number], off: [0, 0] as [number, number] }));
  type CellState = (typeof cells)[number];
  const battery = { a: 0, to: 0, held: false, from: 0, grabX: 0 };
  const blade = { p: 0, to: 0, held: false };
  let needleA = 0;
  /** which way round the battery was when the switch was last closed */
  let wasReversed = false;
  let compass = Math.PI;
  const clips = Array.from({ length: MAGNET.clips }, () => ({ t: 0, fall: 0 }));
  let arrow: ForceArrow | null = null;
  const tagAt = Array.from({ length: 4 }, () => new THREE.Vector3());
  const tail = new THREE.Vector3();
  const along = new THREE.Vector3();

  /* ---------- the pointer on an upright plane that faces the visitor, in the exhibit's own x and y ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const plane = new THREE.Vector3();
  const at = (ray: THREE.Ray, z: number): THREE.Vector3 | null => {
    rig.root.updateWorldMatrix(true, false);
    return onPlane(local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert()), plane.set(0, 0, z), Zn, hit);
  };

  /* ---------- cores ---------- */
  const inCoil = (): CoreState | null => Object.values(cores).find((c) => c.seated) ?? null;
  const coreMoving = () => Object.values(cores).some((c) => c.held || c.way.length > 0);
  /** Send a core to the coil or back to its stand, by way of the space under the coil. */
  const send = (c: CoreState, goal: 'rack' | 'coil') => {
    const rack = S.rack[c.kind];
    const over: XYZ = [rack[0], rack[1] + 0.22, rack[2] + 0.1];
    if (goal === 'coil') {
      if (c.seated) return;
      for (const o of Object.values(cores)) if (o !== c && o.goal === 'coil') send(o, 'rack');
      lift.to = 1;
      const near = Math.abs(c.at[0]) < 0.3 && c.at[1] < S.under[1] + 0.02;
      const start: XYZ[] = c.at[0] === rack[0] && c.at[1] === rack[1] ? [over] : [];
      c.way = [...start, ...(near ? [] : [S.front]), S.under, S.seat(1)];
    } else {
      const inside = Math.abs(c.at[0]) < 1e-3 && Math.abs(c.at[2]) < 1e-3;
      c.way = [...(inside ? [S.under, S.front] : []), over, rack];
    }
    c.goal = goal;
    c.seated = false;
  };
  const nextCore = (): Core => (cores.iron.goal === 'coil' ? 'steel' : cores.steel.goal === 'coil' ? 'none' : 'iron');
  const fitCore = (k: Core) => {
    if (k === 'none') {
      for (const c of Object.values(cores)) if (c.goal === 'coil') send(c, 'rack');
      lift.to = 1;
    } else send(cores[k], 'coil');
  };
  const canChangeCore = () => lift.h === 1 && lift.to === 1 && !lift.held;

  for (const c of Object.values(cores))
    hands.add({
      object: rig[c.kind],
      hint: c.kind === 'iron',
      enabled: () => c.way.length === 0 && (c.goal === 'rack' || (canChangeCore() && (model.hanging === 0 || !model.closed))),
      onGrab(ray) {
        const p = at(ray, S.front[2]);
        c.off = p ? [c.at[0] - p.x, c.at[1] - p.y] : [0, 0];
        c.hand = [c.at[0], c.at[1]];
      },
      onDrag(ray) {
        const p = at(ray, S.front[2]);
        if (!p) return;
        c.held = true;
        c.seated = false;
        c.hand = [Math.max(-1.75, Math.min(1.75, p.x + c.off[0])), Math.max(S.front[1] - 0.02, Math.min(1.9, p.y + c.off[1]))];
      },
      onRelease() {
        if (!c.held) return;
        c.held = false;
        const inside = Math.abs(c.at[0]) < 1e-3 && Math.abs(c.at[2]) < 1e-3;
        // still partly in the coil: it goes back up unless it has been pulled well down
        if (inside) send(c, c.at[1] > (S.under[1] + S.seat(1)[1]) / 2 ? 'coil' : 'rack');
        else send(c, Math.abs(c.hand[0]) < 0.42 ? 'coil' : 'rack');
      },
      onTap() {
        send(c, c.goal === 'coil' ? 'rack' : 'coil');
      },
    });

  /* ---------- the winder, the magnet, the switch, the cells and the battery holder ---------- */
  const setTurns = (to: number) => {
    turns = Math.max(MAGNET.minTurns, Math.min(MAGNET.maxTurns, to));
  };
  hands.add({
    object: rig.crank,
    hint: true,
    onGrab(ray) {
      cranking = true;
      turner.grab(ray);
    },
    onDrag(ray) {
      // clockwise winds wire on
      const d = -turner.drag(ray);
      const before = turns;
      setTurns(turns + (d / TAU) * MAGNET.turnStep);
      crank += ((turns - before) / MAGNET.turnStep) * TAU;
    },
    onRelease() {
      cranking = false;
      turnsTo = Math.round(turns / MAGNET.turnStep) * MAGNET.turnStep;
    },
    onTap() {
      wind();
    },
  });
  const wind = () => {
    turnsTo = turnsTo >= MAGNET.maxTurns ? MAGNET.minTurns : turnsTo + MAGNET.turnStep;
  };
  hands.add({
    object: rig.magnet,
    hint: true,
    enabled: () => !coreMoving(),
    onGrab(ray) {
      const p = at(ray, 0);
      lift.grabY = p ? p.y : 0;
      lift.from = lift.h;
    },
    onDrag(ray) {
      const p = at(ray, 0);
      if (!p) return;
      lift.held = true;
      lift.to = Math.max(0, Math.min(1, lift.from + (p.y - lift.grabY) / S.travel));
    },
    onRelease() {
      if (!lift.held) return;
      lift.held = false;
      // let go half way, it goes on the way it was being moved
      lift.to = lift.from > 0.5 ? (lift.to < 0.7 ? 0 : 1) : lift.to > 0.3 ? 1 : 0;
    },
    onTap() {
      lift.to = lift.to > 0.5 ? 0 : 1;
    },
  });
  const flip = () => {
    blade.to = blade.to ? 0 : 1;
  };
  hands.add({
    object: rig.blade,
    hint: true,
    onDrag(ray) {
      const p = at(ray, S.hinge[2]);
      if (!p) return;
      blade.held = true;
      const a = Math.atan2(p.y - S.hinge[1], Math.max(0.02, p.x - S.hinge[0]));
      blade.to = 1 - Math.max(0, Math.min(1, a / S.bladeOpen));
    },
    onRelease() {
      if (!blade.held) return;
      blade.held = false;
      blade.to = blade.to > 0.5 ? 1 : 0;
    },
    onTap: flip,
  });
  cells.forEach((c, i) =>
    hands.add({
      object: rig.cells[i],
      hint: i === 0,
      enabled: () => battery.a === battery.to,
      onGrab(ray) {
        const p = at(ray, S.holder[2]);
        c.off = p ? [c.at[0] - p.x, c.at[1] - p.y] : [0, 0];
        c.hand = [c.at[0], c.at[1]];
      },
      onDrag(ray) {
        const p = at(ray, S.holder[2]);
        if (!p) return;
        c.held = true;
        c.hand = [Math.max(0.7, Math.min(1.85, p.x + c.off[0])), Math.max(S.holder[1], Math.min(1.9, p.y + c.off[1]))];
      },
      onRelease() {
        if (!c.held) return;
        c.held = false;
        c.inHolder = Math.hypot(c.hand[0] - S.holder[0], (c.hand[1] - S.holder[1]) * 1.6) < 0.42;
      },
      onTap() {
        c.inHolder = !c.inHolder;
      },
    }),
  );
  const cellsIn = () => 1 + cells.filter((c) => c.inHolder).length;
  const nextCells = () => (cellsIn() >= MAGNET.maxCells ? MAGNET.minCells : cellsIn() + 1);
  const setCells = (n: number) => {
    if (n < cellsIn()) for (const c of cells) c.inHolder = false;
    else cells.find((c) => !c.inHolder)!.inHolder = true;
  };
  const turnBattery = () => {
    battery.to = Math.round(battery.to / Math.PI) * Math.PI + Math.PI;
  };
  hands.add({
    object: rig.battery,
    enabled: () => cells.every((c) => !c.held),
    onGrab(ray) {
      const p = at(ray, S.holder[2] + 0.2);
      battery.grabX = p ? p.x : 0;
      battery.from = battery.a;
    },
    onDrag(ray) {
      const p = at(ray, S.holder[2] + 0.2);
      if (!p) return;
      battery.held = true;
      battery.to = battery.from + Math.max(-1, Math.min(1, (p.x - battery.grabX) / HALF_TURN)) * Math.PI;
    },
    onRelease() {
      if (!battery.held) return;
      battery.held = false;
      battery.to = Math.round(battery.to / Math.PI) * Math.PI;
    },
    onTap: turnBattery,
  });

  /** Move a point towards a target; true once it is there. */
  const glide = (p: XYZ, to: XYZ, step: number): boolean => {
    const d = Math.hypot(to[0] - p[0], to[1] - p[1], to[2] - p[2]);
    if (d <= step) {
      p[0] = to[0];
      p[1] = to[1];
      p[2] = to[2];
      return true;
    }
    for (let k = 0; k < 3; k++) p[k] += ((to[k] - p[k]) / d) * step;
    return false;
  };

  const moveCore = (c: CoreState, dt: number) => {
    const step = SPEED * dt;
    if (c.held) {
      // a core in the coil comes out downwards before it can go anywhere else
      const inside = Math.abs(c.at[0]) < 1e-3 && Math.abs(c.at[2]) < 1e-3;
      if (inside && c.at[1] > S.under[1] + 1e-3) glide(c.at, [0, Math.max(S.under[1], Math.min(S.seat(1)[1], c.hand[1])), 0], step * 3);
      else glide(c.at, [c.hand[0], c.hand[1], S.front[2]], step * 3);
      return;
    }
    if (c.seated) {
      const s = S.seat(lift.h);
      c.at[1] = s[1];
      return;
    }
    if (!c.way.length) return;
    // wait in front until the coil is up and the other core is out of the way
    const other = c.kind === 'iron' ? cores.steel : cores.iron;
    const last = c.way.length <= 2 && c.goal === 'coil';
    if (last && (lift.h < 1 || (Math.abs(other.at[0]) < 0.3 && (other.held || other.way.length > 0)))) return;
    if (glide(c.at, c.way[0], step)) c.way.shift();
    if (!c.way.length) {
      c.seated = c.goal === 'coil';
      ctx.sound('click');
    }
  };

  const moveCell = (c: CellState, i: number, dt: number) => {
    const to: XYZ = c.held ? [c.hand[0], c.hand[1], S.holder[2] + 0.02] : c.inHolder ? S.slot(i, battery.a) : c.home;
    if (c.seated && c.inHolder && !c.held) {
      // carried round by the holder
      c.at[0] = to[0];
      c.at[1] = to[1];
      c.at[2] = to[2];
      c.turn = battery.a;
      return;
    }
    const there = glide(c.at, to, SPEED * dt * (c.held ? 3 : 0.7));
    c.turn = approach(c.turn, c.inHolder || c.held ? battery.a : 0, 9 * dt);
    const was = c.seated;
    c.seated = !c.held && there && c.inHolder && c.turn === battery.a;
    if (c.seated && !was) ctx.sound('click');
  };

  const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
  const things = (l: Lift, by: 'turns' | 'cells' | 'core'): string => (by === 'turns' ? `${l.turns} turns` : by === 'cells' ? amp(l.cells) : CORE_NAME[l.core]);
  const compare = ([a, b]: [Lift, Lift], by: 'turns' | 'cells' | 'core', so: string): string => `${cap(things(a, by))}: ${clipWord(a.n)}. ${cap(things(b, by))}: ${clipWord(b.n)}. ${so}`;

  /** what to do next to make a counted lift with the settings as they are */
  const liftNow = (): string => {
    if (lift.to < 0.5 && lift.h < 0.5) return model.closed ? 'Now lift the magnet.' : 'Close the switch, then lift the magnet.';
    if (!model.closed) return 'Close the knife switch, pull the magnet down to the clips and lift it.';
    return 'Pull the magnet down to the clips, then lift it.';
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      arrow = new ForceArrow(ARROW.weight, 0.016);
      ctx.world.dynamic.add(arrow.object);
      hands.start();
    },
    update(dt) {
      /* the magnet */
      if (!coreMoving() || lift.to === 1) lift.h = approach(lift.h, lift.to, (dt / TRAVEL) * (lift.held ? 3 : 1));
      /* the cores */
      moveCore(cores.iron, dt);
      moveCore(cores.steel, dt);
      model.core = inCoil()?.kind ?? 'none';
      /* the winder: 10 turns a turn of the handle */
      if (!cranking && turns !== turnsTo) {
        const before = turns;
        turns = approach(turns, turnsTo, 16 * dt * (turnsTo < turns ? 2.5 : 1));
        crank += ((turns - before) / MAGNET.turnStep) * TAU;
        if (turns === turnsTo) ctx.sound('tick');
      }
      model.turns = Math.round(turns);
      /* the battery holder and the cells */
      if (battery.a !== battery.to) {
        battery.a = approach(battery.a, battery.to, (battery.held ? 14 : 5) * dt);
        if (battery.a === battery.to && !battery.held) ctx.sound('click');
      }
      cells.forEach((c, i) => moveCell(c, i, dt));
      model.cells = 1 + cells.filter((c) => c.seated).length;
      const inPlace = !battery.held && Math.abs(battery.a / Math.PI - Math.round(battery.a / Math.PI)) < 1e-6;
      if (inPlace) model.reversed = Math.abs(Math.round(battery.a / Math.PI)) % 2 === 1;
      /* the switch: turning the battery breaks the circuit at the holder's ends */
      const shut = blade.p;
      blade.p = approach(blade.p, blade.to, (blade.held ? 14 : 6) * dt);
      if (shut !== blade.p && (blade.p === 1 || (blade.p === 0 && shut > 0))) ctx.sound('click');
      model.closed = blade.p > 0.97 && inPlace;
      if (model.closed) wasReversed = model.reversed;

      model.spot = lift.h <= 0.03 ? 'tray' : lift.h >= 0.97 ? 'top' : 'air';
      const had = model.hanging;
      for (const e of model.step()) if (e !== 'lift') ctx.sound('ping');
      if (model.hanging > had) ctx.sound('tick');
      else if (model.hanging < had) ctx.sound('thud');

      /* the clips jump on to the magnet and fall back into the tray */
      clips.forEach((c, i) => {
        if (i < model.hanging) {
          c.fall = 0;
          c.t = approach(c.t, 1, dt / 0.16);
        } else if (c.t > 0) {
          c.fall += dt / FALL;
          c.t = Math.max(0, 1 - c.fall * c.fall);
        } else c.fall = 0;
      });

      /* the needles */
      const flow = model.amps * model.sense;
      needleA += (flow - needleA) * (1 - Math.exp(-dt * 9));
      const C = S.compass(lift.h);
      const want = needleAngle(model.strength, C.dx, C.fromTop, C.fromBottom);
      let d = (want - compass) % TAU;
      if (d > Math.PI) d -= TAU;
      else if (d < -Math.PI) d += TAU;
      compass += d * (1 - Math.exp(-dt * 6));

      rig.pose({
        height: lift.h,
        iron: cores.iron.at,
        steel: cores.steel.at,
        turns,
        winding: cranking || turns !== turnsTo,
        crank,
        battery: battery.a,
        cells: cells.map((c) => ({ at: c.at, turn: c.turn, home: c.seated })),
        blade: blade.p,
        amps: needleA,
        compass,
        clips: clips.map((c) => c.t),
      });

      /* conventional current across the front of the coil */
      if (arrow) {
        along.setFromMatrixColumn(rig.root.matrixWorld, 0).normalize().multiplyScalar(model.sense);
        rig.tags.coil.getWorldPosition(tail).addScaledVector(along, -0.17);
        arrow.set(tail, along, model.closed ? 0.36 : 0);
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      const f = model.found;
      const here = model.lifted;
      if (!model.lifts.length) {
        if (coreMoving()) return 'The core goes up into the coil from below.';
        if (model.core === 'none') return 'Drag the soft-iron core from its stand into the coil.';
        return liftNow();
      }
      if (!f.turns) {
        if (model.comparable('turns') && !here) return liftNow();
        const said = here ? `That lifted ${clipWord(here.n)}. ` : '';
        if (here?.core === 'none') return `${said}Without a core the field is too weak. Drag the soft-iron core into the coil.`;
        const way = model.turns < MAGNET.maxTurns ? 'to put more turns on the coil' : 'back to take turns off the coil';
        return `${said}Now change one thing only: turn the winder’s handle ${way}, then lift again.`;
      }
      const more = compare(f.turns, 'turns', 'More turns, stronger. ');
      if (!f.current) {
        if (model.comparable('cells') && !here) return more + liftNow();
        if (model.core === 'none') return `${more}Now put the soft-iron core back in the coil.`;
        return `${more}Now keep the turns the same and ${model.cells < MAGNET.maxCells ? 'drag a cell into the holder for a larger current' : 'take a cell out for a smaller current'}.`;
      }
      const amps = compare(f.current, 'cells', 'Larger current, stronger. ');
      if (model.released === null) {
        if (model.core === 'iron' && model.hanging >= MAGNET.target && lift.to === 1) return `${here ? amps : ''}${clipWord(model.hanging)} up: that is the load. Now open the switch and let it go.`;
        if (model.core !== 'iron') return `${amps}Put the soft-iron core in the coil and lift ${MAGNET.target} clips.`;
        if (!here || model.hanging < here.n) {
          const could = clipsFor(MAGNET.clipsPerAmpTurn * currentOf(model.cells) * model.turns);
          if (could >= MAGNET.target) return amps + liftNow();
        }
        return `${amps}The load is ${MAGNET.target} clips. Use more turns or another cell.`;
      }
      if (!model.kept) {
        const gone = `Current off: all ${model.released} clips fell. `;
        if (cores.steel.goal !== 'coil') return `${gone}Now drag the steel core to the coil and lift with the same turns and current.`;
        if (coreMoving()) return 'The two cores change places.';
        if (here && here.n < 2) return 'Too few clips to tell. Use more turns or another cell.';
        if (model.closed && model.hanging > 0 && lift.to === 1) return `${f.core ? compare(f.core, 'core', '') : `The steel core lifted ${clipWord(model.hanging)}. `}Now open the switch and watch the clips.`;
        return liftNow();
      }
      const stuck = `Current off: ${clipWord(model.kept.before)} became ${model.kept.after}. Steel keeps some of its magnetism. `;
      if (!f.core) {
        if (model.comparable('core') && !here) return `Compare the cores with the same turns and current. ${liftNow()}`;
        return `${stuck}Now lift once with each core, using the same turns and the same current.`;
      }
      if (!model.bothPoles) {
        if (model.reversed !== wasReversed) return 'Now close the switch and watch the compass needle.';
        return `${stuck}Last: turn the battery round by its yellow knob, close the switch and watch the compass.`;
      }
      return `The needle swung round: the poles changed ends. Soft iron let its whole load go and steel kept some, so a lifting magnet has a soft-iron core.`;
    },
    readout() {
      const f = model.found;
      const known = [f.turns && 'turns', f.current && 'current', f.core && 'core', model.released !== null && 'iron lets go', model.kept && 'steel holds on', model.bothPoles && 'poles'].filter((t): t is string => !!t);
      const flow = model.closed ? `${currentOf(model.cells).toFixed(1)} A` : `switch open (${amp(model.cells)} when closed)`;
      return [
        { label: 'The electromagnet', value: `${cap(CORE_NAME[model.core])}, ${model.turns} turns, ${flow}` },
        { label: `Clips held (the load is ${MAGNET.target})`, value: `${model.hanging}${model.spot === 'tray' && model.hanging > 0 ? ', ready to lift' : ''}`, tone: model.hanging >= MAGNET.target ? ('ok' as const) : undefined },
        {
          label: 'Found out',
          value: known.length ? `${known.length} of 6: ${known.join(', ')}` : '0 of 6 so far',
          tone: model.solved ? ('ok' as const) : undefined,
        },
      ];
    },
    controls() {
      const busy = coreMoving();
      const k = nextCore();
      const more = nextCells();
      return [
        { id: 'core', label: k === 'none' ? 'Take the core out' : k === 'iron' ? 'Put in the iron core' : 'Put in the steel core', disabled: busy || lift.held, run: () => fitCore(k) },
        { id: 'wind', label: turnsTo >= MAGNET.maxTurns ? `Unwind to ${MAGNET.minTurns} turns` : `Wind on ${MAGNET.turnStep} turns`, disabled: cranking || turns !== turnsTo, run: wind },
        { id: 'cell', label: more === MAGNET.minCells ? 'Back to 1 cell' : `Use ${more} cells`, disabled: battery.a !== battery.to, run: () => setCells(more) },
        { id: 'switch', label: blade.to ? 'Open the switch' : 'Close the switch', disabled: blade.p !== blade.to, run: flip },
        { id: 'magnet', label: lift.to > 0.5 ? 'Lower the magnet' : 'Lift the magnet', disabled: busy || lift.h !== lift.to, run: () => (lift.to = lift.to > 0.5 ? 0 : 1) },
        { id: 'battery', label: 'Turn the battery', disabled: battery.a !== battery.to, run: turnBattery },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [{ id: 'ammeter', position: rig.tags.ammeter.getWorldPosition(tagAt[0]), text: `${model.amps.toFixed(1)} A`, sub: model.closed ? 'yellow arrow: current' : undefined }];
      if (model.hanging > 0) out.push({ id: 'load', position: rig.tags.load.getWorldPosition(tagAt[1]), text: clipWord(model.hanging) });
      // name the poles once the magnet can lift something
      if (clipsFor(model.strength) > 0) {
        const up = model.strength > 0;
        out.push({ id: 'top', position: rig.tags.top.getWorldPosition(tagAt[2]), text: up ? 'N pole' : 'S pole' });
        out.push({ id: 'bottom', position: rig.tags.bottom.getWorldPosition(tagAt[3]), text: up ? 'S pole' : 'N pole' });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      arrow?.dispose();
      arrow = null;
      rig.setHighlight(false);
      rig.reset();
    },
  };
}
