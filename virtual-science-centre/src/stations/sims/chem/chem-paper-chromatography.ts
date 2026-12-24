// Paper chromatography bench: the student draws the start line with the pencil, touches each fine tube to its mark,
// carries the paper to the beaker and lowers it until its edge is in the solvent, takes it out, marks the solvent
// front, lays the ruler on the start line and slides the red line to the front and to each spot. The model
// (chem-paper-chromatography.model.ts) holds the rules and the numbers; this file reads the hands and moves the
// exhibit. Every hand action has a button that does the same, and nothing needs a slider.
import * as THREE from 'three';
import { clamp, damp } from '../../../core/math';
import { BOTTLE } from '../../../world/chem/chroma';
import { K, LANE_X, SET as S, type PaperRig, type PaperSet, type PaperView } from '../../../world/exhibits/chem/chem-paper-chromatography';
import { PAPER as P } from '../../data/chem/chem-paper-chromatography';
import type { SimContext, SimLabel, StationSim } from '../types';
import { Bench, benchShot, Mover, type Spot } from './bench';
import { LANES, NAMES, PaperModel, type Lane, type Target, type Tool } from './chem-paper-chromatography.model';

const HOME = S.paper.home;
const laneAt = (l: Lane): THREE.Vector3 => new THREE.Vector3(HOME.x + LANE_X[l] * K, S.line, HOME.z + 0.012);
const tubeHome = (l: Lane): THREE.Vector3 => S.bottles[l].clone().add(new THREE.Vector3(-0.012, BOTTLE.well, 0));
const WORDS: Record<Target, string> = { front: 'the solvent front', blue: 'the blue spot', yellow: 'the yellow spot' };

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as PaperRig;
  const model = new PaperModel();
  const bench = new Bench(ctx, rig.root);
  const fitted = benchShot(ctx, 1.12);
  let set: PaperSet | null = null;

  const at = {
    paper: new Mover(HOME, 0.02),
    pencil: new Mover(S.pencil.home, 0.12),
    pen: new Mover(S.pen.home, 0.12),
    ruler: new Mover(S.ruler.home, 0.06),
    tubes: Object.fromEntries(LANES.map((l) => [l, new Mover(tubeHome(l), 0.05)])) as Record<Lane, Mover>,
  };
  /** places a mover still has to go to, one after the other */
  const way = new Map<Mover, { to: THREE.Vector3; time: number; then?: () => void }[]>();
  const send = (m: Mover, ...legs: { to: THREE.Vector3; time: number; then?: () => void }[]): void => {
    way.set(m, legs);
  };
  let stroke: PaperView['stroke'] = null;
  let blotted = false;
  let shownDip: number = P.hung;
  /** where the red line is, in cm on the ruler, and where a button has sent it */
  let red = 5;
  let goal: number | null = null;
  let wasFull = false;
  let wasSolved = false;
  let wasWashed = false;
  let wasClimbing = false;
  let wasStep = model.step;
  let lastNote = '';

  const inBeaker = (dip: number, out: THREE.Vector3): THREE.Vector3 => out.set(S.paper.x, S.paper.surface - dip * K, S.paper.z);

  /* ---------- the steps, by hand or by button ---------- */
  const finishLine = (tool: Tool, y: number): boolean => {
    const why = model.line === null ? model.drawLine(tool, y) : model.markFront(tool, y);
    if (why) return bench.refuse(why);
    ctx.sound('tick');
    return true;
  };
  /** the pencil draws the line by itself */
  const draw = (tool: Tool): void => {
    const m = at[tool];
    const y = model.line === null ? P.line : model.wet;
    const left = new THREE.Vector3(HOME.x - 3.8 * K, HOME.y + y * K, HOME.z + 0.004);
    const right = left.clone().setX(HOME.x + 3.8 * K);
    const home = S[tool].home;
    if (tool === 'pen') {
      finishLine('pen', y);
      return;
    }
    if (way.get(m)?.length || !m.still) return;
    send(m, { to: left, time: 0.35, then: () => (stroke = { y, from: -3.8, to: -3.8 }) }, {
      to: right,
      time: 0.7,
      then: () => {
        stroke = null;
        finishLine('pencil', y);
      },
    }, { to: home, time: 0.45 });
  };
  const dab = (l: Lane): boolean => {
    const why = model.spot(l, l);
    if (why) return bench.refuse(why);
    model.spots[l] = false;
    send(at.tubes[l], {
      to: laneAt(l),
      time: 0.3,
      then: () => {
        model.spots[l] = true;
        ctx.sound('tick');
      },
    }, { to: laneAt(l), time: 0.3 }, { to: tubeHome(l), time: 0.4 });
    return true;
  };
  const busyTube = (l: Lane): boolean => !!way.get(at.tubes[l])?.length || !at.tubes[l].still;
  const hang = (): boolean => {
    const why = model.hang();
    if (why) return bench.refuse(why);
    shownDip = model.dip;
    send(at.paper, { to: S.paper.over, time: 0.55 }, { to: inBeaker(model.dip, new THREE.Vector3()), time: 0.6 });
    ctx.sound('click');
    return true;
  };
  const takeOut = (): boolean => {
    const why = model.takeOut();
    if (why) return bench.refuse(why);
    send(at.paper, { to: S.paper.over, time: 0.45 }, { to: HOME, time: 0.55 });
    ctx.sound('splash');
    bench.say('The paper is drying. Draw along its wet edge with the pencil, now.', 7);
    return true;
  };
  const lay = (zero: number): boolean => {
    const why = model.layRuler(zero);
    if (!model.marked) return bench.refuse(why ?? '');
    at.ruler.send(S.ruler.at.clone().setY(S.ruler.at.y + (model.ruler ?? 0) * K), zero === 0 ? 0.6 : 0.15);
    if (why) return bench.refuse(why);
    ctx.sound('click');
    return true;
  };
  const read = (value: number): boolean => {
    const t = model.at(value);
    const why = model.read(value);
    if (why || !t) return bench.refuse(why ?? '');
    red = model.distance(t);
    ctx.sound('ping');
    bench.say(`${WORDS[t][0].toUpperCase()}${WORDS[t].slice(1)} is ${red.toFixed(1)} cm above the start line.`, 5);
    return true;
  };
  const again = (): void => {
    if (!model.again()) return;
    shownDip = P.hung;
    send(at.paper, { to: S.paper.over, time: 0.4 }, { to: HOME, time: 0.5 });
    ctx.sound('click');
    bench.say('A fresh paper, with its start line and its four spots.', 6);
  };
  const next = (): void => {
    switch (model.step) {
      case 'line':
      case 'mark':
        return draw('pencil');
      case 'spots': {
        const l = LANES.find((x) => !model.spots[x] && !busyTube(x));
        if (l) dab(l);
        return;
      }
      case 'hang':
        return void hang();
      case 'out':
        return void takeOut();
      case 'ruler':
        return void lay(0);
      case 'measure': {
        const t = model.toMeasure;
        if (t && goal === null) goal = model.distance(t);
        return;
      }
      case 'washed':
      case 'faded':
        return again();
      default:
    }
  };
  const nextLabel = (): string => {
    switch (model.step) {
      case 'line':
        return 'Draw it in pencil';
      case 'spots': {
        const l = LANES.find((x) => !model.spots[x] && !busyTube(x)) ?? model.next;
        return l ? `Spot the ${NAMES[l]}` : 'Spot the samples';
      }
      case 'hang':
        return 'Hang the paper in the beaker';
      case 'dip':
      case 'run':
      case 'out':
        return 'Take the paper out';
      case 'mark':
        return 'Mark the solvent front';
      case 'ruler':
        return 'Lay the ruler on the start line';
      case 'measure':
        return `Measure ${WORDS[model.toMeasure ?? 'front']}`;
      case 'done':
        return 'All done';
      default:
        return 'Start with a fresh paper';
    }
  };

  /* ---------- what the hands can take hold of ---------- */
  const register = (o: PaperSet): void => {
    const writing = (): boolean => (model.step === 'line' || model.step === 'mark') && !way.get(at.pencil)?.length;
    for (const tool of ['pencil', 'pen'] as const) {
      let reach = 0;
      bench.part<never>({
        object: o[tool],
        mover: at[tool],
        hint: tool === 'pencil' ? writing : false,
        enabled: writing,
        spots: () => [],
        // the point draws where it touches the paper: once a line has begun, the hand slides along a straight edge
        carry(p) {
          const x = (p.x - HOME.x) / K;
          const y = (p.y - HOME.y) / K;
          const aim = model.line === null ? P.line : model.wet;
          reach = y;
          const over = Math.abs(x) < P.w / 2 + 0.2 && y > 0 && y < P.h;
          if (!over && !stroke) return;
          p.z = HOME.z + 0.004;
          if (tool === 'pen') {
            if (Math.abs(y - aim) < 0.7 && !blotted) {
              blotted = true;
              finishLine('pen', aim);
            }
            p.z = HOME.z + 0.04;
            return;
          }
          if (!stroke && Math.abs(y - aim) < 0.75) stroke = { y: aim, from: clamp(x, -3.8, 3.8), to: clamp(x, -3.8, 3.8) };
          if (!stroke) return;
          stroke.from = Math.min(stroke.from, clamp(x, -3.8, 3.8));
          stroke.to = Math.max(stroke.to, clamp(x, -3.8, 3.8));
          p.y = HOME.y + stroke.y * K;
          p.x = HOME.x + clamp(x, -4, 4) * K;
        },
        drop() {
          const s = stroke;
          stroke = null;
          const wasPen = blotted;
          blotted = false;
          at[tool].send(S[tool].home, 0.45);
          if (tool === 'pen') {
            if (!wasPen) finishLine('pen', P.line);
          } else if (s) {
            if (s.to - s.from < 5) bench.refuse('Draw the line right across the paper, past all four marks.');
            else finishLine('pencil', s.y);
          } else if (reach > 0 && reach < P.h && Math.abs(at.pencil.at.x - HOME.x) < 0.25) finishLine('pencil', reach);
        },
        tap: () => draw(tool),
      });
    }

    for (const l of LANES)
      bench.part<Lane>({
        object: o.tubes[l],
        mover: at.tubes[l],
        hint: () => model.step === 'spots' && LANES.find((x) => !model.spots[x] && !busyTube(x)) === l,
        enabled: () => (model.step === 'spots' || model.step === 'line') && !model.spots[l] && !way.get(at.tubes[l])?.length,
        spots: () => LANES.map((x): Spot<Lane> => ({ id: x, at: laneAt(x), r: 0.075 })),
        drop(lane) {
          if (lane === l && dab(l)) return;
          if (lane) bench.refuse(model.spot(l, lane) ?? '');
          at.tubes[l].send(tubeHome(l), 0.4);
        },
        tap: () => void dab(l),
      });

    // the paper: carried to the beaker and back, and in the beaker lowered and raised
    const middle = new THREE.Vector3(0, 0.3, 0);
    bench.part<'beaker' | 'board'>({
      object: o.paper,
      mover: at.paper,
      hint: () => model.step === 'hang' || model.step === 'out',
      enabled: () => !way.get(at.paper)?.length && ((model.place === 'board' && model.step === 'hang') || model.step === 'out'),
      tip: middle,
      spots: () => [
        { id: 'beaker', at: new THREE.Vector3(S.jar.at.x, BENCH_MID, 0), r: 0.36 },
        { id: 'board', at: HOME.clone().add(middle), r: 0.45 },
      ],
      drop(spot) {
        if (model.step === 'hang') {
          if (!(spot === 'beaker' && hang())) at.paper.send(HOME);
        } else if (!(spot === 'board' && takeOut())) at.paper.send(inBeaker(model.dip, new THREE.Vector3()));
      },
      tap: () => void (model.step === 'hang' ? hang() : takeOut()),
    });
    let from = 0;
    let start = 0;
    bench.handle(
      {
        object: o.paper,
        enabled: () => (model.step === 'dip' || model.step === 'run') && !way.get(at.paper)?.length && at.paper.still,
        onGrab(ray) {
          from = bench.at(ray, S.paper.z)?.y ?? 0;
          start = model.dip;
        },
        onDrag(ray) {
          const p = bench.at(ray, S.paper.z);
          if (p) model.setDip(start - (p.y - from) / K);
        },
        onTap: () => void (model.step === 'dip' ? bench.say('Pull the paper down slowly, until its edge touches the solvent.') : takeOut()),
      },
      () => model.step === 'dip',
    );

    bench.part<'lane'>({
      object: o.ruler,
      mover: at.ruler,
      hint: () => model.step === 'ruler' && model.ruler === null,
      enabled: () => model.step === 'ruler' || (!model.marked && model.step !== 'washed' && model.step !== 'faded'),
      spots: () => [{ id: 'lane', at: S.ruler.at, r: 0.17 }],
      drop(spot) {
        if (spot && lay((at.ruler.at.y - S.ruler.at.y) / K)) return;
        if (!spot || model.ruler === null) {
          model.ruler = null;
          at.ruler.send(S.ruler.home, 0.5);
        }
      },
      tap: () => void lay(0),
    });
    let grip = 0;
    // held by its round end, or anywhere along the line
    for (const object of [o.knob, o.cursor])
      bench.handle({
        object,
        enabled: () => model.step === 'measure' && at.ruler.still && goal === null,
        onGrab(ray) {
          grip = red - ((bench.at(ray, S.ruler.at.z)?.y ?? 0) - S.ruler.at.y) / K;
        },
        onDrag(ray) {
          const p = bench.at(ray, S.ruler.at.z);
          if (p) red = clamp((p.y - S.ruler.at.y) / K + grip, 0, 11);
        },
        onRelease: () => void read(red),
      }, object === o.knob);
  };

  /* ---------- moving the exhibit ---------- */
  const _a = new THREE.Vector3();
  const pose = (o: PaperSet, dt: number): void => {
    for (const [m, legs] of way) {
      if (!legs.length || !m.still) continue;
      const leg = legs[0] as { to: THREE.Vector3; time: number; then?: () => void; gone?: boolean };
      if (leg.gone) {
        legs.shift();
        leg.then?.();
        if (!legs.length) continue;
      }
      const go = legs[0] as typeof leg;
      go.gone = true;
      m.send(go.to, go.time);
    }
    // the line grows behind the point of the pencil
    if (stroke && !at.pencil.held && way.get(at.pencil)?.length) stroke.to = clamp((at.pencil.at.x - HOME.x) / K, stroke.from, 3.8);
    for (const tool of ['pencil', 'pen'] as const) {
      const m = at[tool];
      const away = m.at.distanceTo(S[tool].home) > 0.06;
      o[tool].rotation.z += ((away ? S[tool].write : S[tool].lean) - o[tool].rotation.z) * damp(12, dt);
    }
    for (const l of LANES) {
      const m = at.tubes[l];
      o.tubes[l].rotation.z = -S.tubeLean - 0.35 * clamp(m.at.distanceTo(tubeHome(l)) / 0.2, 0, 1);
    }
    /* the paper in the beaker follows the hand, and hangs by two wires from the rod */
    const wet = model.place === 'beaker' && !way.get(at.paper)?.length;
    if (wet && at.paper.still) {
      shownDip += (model.dip - shownDip) * damp(bench.hands.held ? 30 : 8, dt);
      at.paper.put(inBeaker(shownDip, _a));
    }
    o.paper.position.copy(at.paper.at);
    o.wires.visible = wet;
    if (wet) {
      const top = at.paper.at.y + P.h * K - 0.006;
      o.wires.position.set(S.paper.x, top, S.paper.z);
      o.wires.scale.y = Math.max(0.001, S.jar.at.y + S.jar.h + 0.009 - top);
    }
    if (goal !== null) {
      red += clamp(goal - red, -14 * dt, 14 * dt);
      if (Math.abs(red - goal) < 0.01) {
        red = goal;
        goal = null;
        read(red);
      }
    }
    o.cursor.visible = model.ruler === 0 && at.ruler.still && model.step !== 'done';
    o.cursor.position.set(S.ruler.at.x, S.ruler.at.y + red * K, S.ruler.at.z + 0.006);
    if (model.washed) o.liquid.mesh.material.color.lerp(MURKY, damp(1.5, dt));

    o.paint({ line: model.line, stroke, spots: model.spots, wet: model.wet, front: model.front, dry: model.place === 'beaker' ? 0 : model.dry, marked: model.marked, washed: model.washed });
    const s = model.step;
    o.draw({
      phase: s === 'line' || s === 'spots' || s === 'hang' || s === 'faded' ? 'lanes' : s === 'dip' || s === 'washed' || (s === 'run' && model.front <= 0) ? 'dip' : s === 'run' || s === 'out' || s === 'mark' ? 'run' : 'table',
      dip: shownDip,
      front: model.front,
      washed: model.washed,
      say: model.place === 'board' ? 'above the start line. Mark it in pencil.' : model.full ? 'above the start line. Take the paper out.' : 'above the start line. Watch the green spot.',
      measured: model.measured,
    });
  };

  const task = (): string => {
    switch (model.step) {
      case 'line':
        return 'Draw the start line, 2 cm from the bottom edge. Pencil or pen?';
      case 'spots':
        return `Touch the ${NAMES[model.next ?? 'G']} to its mark on the line.`;
      case 'hang':
        return 'Hang the paper in the beaker of solvent.';
      case 'dip':
        return model.line !== null && model.dip >= model.line - 0.05 ? 'The start line is under the surface. Raise the paper.' : 'The edge is above the solvent. Lower the paper until it just dips in.';
      case 'run':
        return model.front <= 0 ? 'The solvent is climbing. Is the start line still above it?' : 'The green spot is coming apart. What does it leave behind?';
      case 'out':
        return 'The solvent has climbed far enough. Take the paper out.';
      case 'mark':
        return 'Mark the solvent front before the paper dries.';
      case 'faded':
        return 'The paper has dried and nobody can see where the solvent stopped. No front, no Rf value.';
      case 'washed':
        return 'The start line was under the surface, so the spots dissolved into the beaker.';
      case 'ruler':
        return 'Lay the ruler beside the green ink, with its zero on the start line.';
      case 'measure':
        return `Move the red line to ${WORDS[model.toMeasure ?? 'front']}.`;
      default:
        return 'Blue dye, Rf 0.75, and yellow dye, Rf 0.40. There is no red dye in the green ink.';
    }
  };
  const tags = new Map<string, THREE.Vector3>();
  const tag = (id: string, x: number, y: number, z: number, text: string, sub?: string): SimLabel => {
    let v = tags.get(id);
    if (!v) tags.set(id, (v = new THREE.Vector3()));
    return { id, position: bench.world(x, y, z, v), text, ...(sub ? { sub } : {}) };
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      set = rig.begin();
      register(set);
      bench.hands.start();
      pose(set, 0.001);
    },
    update(dt) {
      if (!set) return;
      // nothing climbs and nothing dries while the paper is on its way
      if (!way.get(at.paper)?.length) model.update(dt);
      set.screen.rise(dt);
      if (model.climbing && !wasClimbing) ctx.sound('splash');
      wasClimbing = model.climbing;
      if (model.full && !wasFull) ctx.sound('bell');
      wasFull = model.full;
      if (model.washed && !wasWashed) ctx.sound('wrong');
      wasWashed = model.washed;
      if (model.step === 'faded' && wasStep !== 'faded') ctx.sound('wrong');
      // a line said about the last step goes when the next one begins
      if (model.step !== wasStep && bench.note === lastNote) bench.say('', 0);
      lastNote = bench.note;
      wasStep = model.step;
      if (model.solved && !wasSolved) {
        ctx.sound('bell');
        bench.say('', 0);
      }
      wasSolved = model.solved;
      bench.step(dt);
      pose(set, dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      switch (model.step) {
        case 'line':
          return 'Drag the pencil across the paper, level with the marks at its edges.';
        case 'spots':
          return 'Drag each fine glass tube from its bottle to the mark with the same letter.';
        case 'hang':
          return 'Drag the paper to the tall beaker.';
        case 'dip':
        case 'run':
          return model.front > 2 ? 'Each dye goes its own share of the way.' : 'Drag the paper down or up. The solvent has to touch the edge and stay below the start line.';
        case 'out':
          return 'Drag the paper out of the beaker and back to the board.';
        case 'mark':
          return 'Drag the pencil along the edge of the wet part.';
        case 'ruler':
          return 'Drag the ruler from the right to the left side of the paper.';
        case 'measure':
          return 'Drag the red line by its round end and let go where you want to read the ruler.';
        case 'done':
          return 'Each spot of the ink is level with one of the reference dyes.';
        default:
          return 'Press the button to start with a fresh paper.';
      }
    },
    readout() {
      const f = model.front;
      const r = model.rfOf('blue');
      const y = model.rfOf('yellow');
      const measuring = model.step === 'measure' || model.solved;
      return [
        measuring ? { label: 'Red line on the ruler', value: `${red.toFixed(1)} cm` } : { label: 'Solvent front', value: model.washed ? 'none, the start line is under the surface' : model.line === null || f <= 0 ? 'below the start line' : `${f.toFixed(1)} cm above the start line` },
        measuring
          ? { label: 'Rf values', value: r === null ? 'measure the front and the spots' : y === null ? `blue ${r.toFixed(2)}` : `blue ${r.toFixed(2)}, yellow ${y.toFixed(2)}`, tone: model.solved ? ('ok' as const) : ('plain' as const) }
          : { label: 'Edge of the paper', value: model.place === 'board' ? 'out of the solvent' : Math.abs(model.dip) < 0.05 ? 'just at the surface' : `${Math.abs(model.dip).toFixed(1)} cm ${model.dip < 0 ? 'above' : 'below'} the surface` },
        { label: 'Your task', value: bench.note || task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      const s = model.step;
      const dipping = s === 'dip' || s === 'run';
      // the panel makes its buttons once, so the same three are there at every step and only their words change
      return [
        { id: 'next', label: nextLabel(), disabled: s === 'dip' || s === 'run' || s === 'done' || goal !== null, run: next },
        s === 'line'
          ? { id: 'lower', label: 'Draw it in ink', run: () => draw('pen') }
          : { id: 'lower', label: 'Lower paper', disabled: !dipping || model.dip >= P.deep, run: () => model.setDip(model.dip + 0.5) },
        { id: 'raise', label: 'Raise paper', disabled: !dipping || model.dip <= P.hung, run: () => model.setDip(model.dip - 0.5) },
      ];
    },
    labels(): SimLabel[] {
      if (!set) return [];
      const list: SimLabel[] = [];
      if (model.step === 'line') {
        list.push(tag('pencil', S.pencil.home.x - 0.03, S.pencil.home.y + 0.36, 0.06, 'Pencil or pen?'));
      }
      if (model.step === 'spots') {
        const l = LANES.find((x) => !model.spots[x] && !busyTube(x));
        if (l) list.push(tag('sample', S.bottles[l].x, S.bottles[l].y + 0.25, S.bottles[l].z, NAMES[l][0].toUpperCase() + NAMES[l].slice(1)));
      }
      if (model.step === 'hang') list.push(tag('beaker', S.jar.at.x, S.jar.at.y + 0.2, S.jar.at.z + 0.2, 'Solvent'));
      if (model.solved) {
        const x = HOME.x + 0.46;
        list.push(tag('blue', x, S.line + model.distance('blue') * K - 0.02, HOME.z, 'Blue dye', 'Rf 0.75'));
        list.push(tag('yellow', x, S.line + model.distance('yellow') * K - 0.02, HOME.z, 'Yellow dye', 'Rf 0.40'));
      }
      return list;
    },
    stop() {
      bench.dispose();
      set = null;
      rig.end();
    },
  };
}

const BENCH_MID = S.jar.at.y + 0.5;
const MURKY = new THREE.Color(0x7aa58c);
