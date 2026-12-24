// Thin-layer chromatography bench: the student touches each fine tube to its mark on the plate, lifts the lid off
// the jar, stands the plate in it and puts the lid back, takes the plate out and marks the solvent front, clips the
// UV lamp over the plate and slides it until the spots show, circles them in pencil and carries name cards to the two
// spots of the tablet. The model (chem-tlc.model.ts) holds the rules and the numbers; this file reads the hands and
// moves the exhibit. Every hand action has a button that does the same, and nothing needs a slider.
import * as THREE from 'three';
import { clamp, damp } from '../../../core/math';
import { BOTTLE } from '../../../world/chem/chroma';
import { K, SET as S, type PlateView, type TlcRig, type TlcSet } from '../../../world/exhibits/chem/chem-tlc';
import { TLC as F } from '../../data/chem/chem-tlc';
import type { SimContext, SimLabel, StationSim } from '../types';
import { Bench, benchShot, Mover, type Spot } from './bench';
import { LANES, MEDICINES, NAMES, TlcModel, type Lane, type Medicine, type PlateSpot, type Which } from './chem-tlc.model';

const HOME = S.plate.home;
const onPlate = (x: number, y: number, z = 0.012): THREE.Vector3 => new THREE.Vector3(HOME.x + x * K, HOME.y + y * K, HOME.z + z);
const laneAt = (l: Lane): THREE.Vector3 => onPlate(F.lanes[l], F.line);
const tubeHome = (l: Lane): THREE.Vector3 => S.bottles[l].clone().add(new THREE.Vector3(-0.012, BOTTLE.well, 0));
/** the lamp hangs this high when its light falls on all the spots */
const LAMP_Y = 2.7;
const lampAt = (y: number): THREE.Vector3 => new THREE.Vector3(HOME.x, HOME.y + y * K + S.lamp.fall, S.lamp.z);
const cap = (s: string): string => s[0].toUpperCase() + s.slice(1);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as TlcRig;
  const model = new TlcModel();
  const bench = new Bench(ctx, rig.root);
  const fitted = benchShot(ctx, 1.14);
  let set: TlcSet | null = null;

  const at = {
    plate: new Mover(HOME, 0.02),
    pencil: new Mover(S.pencil.home, 0.12),
    lid: new Mover(S.lid.on, 0.06),
    lamp: new Mover(S.lamp.home, 0.1),
    tubes: Object.fromEntries(LANES.map((l) => [l, new Mover(tubeHome(l), 0.05)])) as Record<Lane, Mover>,
    cards: Object.fromEntries(MEDICINES.map((m) => [m, new Mover(S.cards[m], 0.04)])) as Record<Medicine, Mover>,
  };
  type Leg = { to: THREE.Vector3; time: number; then?: () => void; gone?: boolean };
  /** places a mover still has to go to, one after the other */
  const way = new Map<Mover, Leg[]>();
  const send = (m: Mover, ...legs: Leg[]): void => {
    way.set(m, legs);
  };
  const busy = (m: Mover): boolean => !!way.get(m)?.length || !m.still;
  const wetDrop: Record<Lane, number> = { T: 0, P: 0, A: 0, C: 0 };
  let stroke: PlateView['stroke'] = null;
  let wasFull = false;
  let wasSolved = false;
  let wasStep = model.step;
  let lastNote = '';

  /* ---------- the steps, by hand or by button ---------- */
  const dab = (l: Lane): boolean => {
    const why = model.spot(l, l);
    if (why) return bench.refuse(why);
    model.spots[l] = false;
    send(at.tubes[l], {
      to: laneAt(l),
      time: 0.3,
      then: () => {
        model.spots[l] = true;
        wetDrop[l] = 1;
        ctx.sound('tick');
      },
    }, { to: laneAt(l), time: 0.3 }, { to: tubeHome(l), time: 0.4 });
    return true;
  };
  const toSpot = (): Lane | null => LANES.find((l) => !model.spots[l] && !busy(at.tubes[l])) ?? null;
  const openLid = (): boolean => {
    const why = model.openLid();
    if (why) return bench.refuse(why);
    send(at.lid, { to: S.lid.off, time: 0.6 });
    ctx.sound('click');
    return true;
  };
  const closeLid = (): boolean => {
    const why = model.closeLid();
    if (why) return bench.refuse(why);
    send(at.lid, { to: S.lid.on, time: 0.5 });
    ctx.sound('click');
    return true;
  };
  const lower = (): boolean => {
    const why = model.lower();
    if (why) return bench.refuse(why);
    send(at.plate, { to: S.plate.over, time: 0.55 }, { to: S.plate.jar, time: 0.6, then: () => ctx.sound('splash') });
    return true;
  };
  const takeOut = (): boolean => {
    if (model.lid) return bench.refuse('Lift the lid off first.');
    const why = model.takeOut();
    if (why) return bench.refuse(why);
    send(at.plate, { to: S.plate.over, time: 0.45 }, { to: HOME, time: 0.55 });
    bench.say('The plate is drying. Draw along its wet edge with the pencil, now.', 7);
    return true;
  };
  const finishFront = (height: number): boolean => {
    const why = model.markFront(height);
    if (why) return bench.refuse(why);
    ctx.sound('tick');
    return true;
  };
  const markByButton = (): void => {
    if (busy(at.pencil)) return;
    send(at.pencil, { to: onPlate(-2.75, F.line + F.stop, 0.004), time: 0.35, then: () => (stroke = { from: -2.75, to: -2.75 }) }, {
      to: onPlate(2.75, F.line + F.stop, 0.004),
      time: 0.7,
      then: () => {
        stroke = null;
        finishFront(F.stop);
      },
    }, { to: S.pencil.home, time: 0.45 });
  };
  const shine = (y: number): boolean => {
    const why = model.shine({ x: 0, y });
    if (why) return bench.refuse(why);
    return true;
  };
  const lampOn = (): void => {
    if (busy(at.lamp)) return;
    if (!model.marked) {
      bench.refuse(model.shine({ x: 0, y: LAMP_Y }) ?? '');
      return;
    }
    send(at.lamp, {
      to: lampAt(LAMP_Y),
      time: 0.6,
      then: () => {
        shine(LAMP_Y);
        ctx.sound('click');
      },
    });
  };
  const circle = (s: PlateSpot): void => {
    if (model.circle(s)) ctx.sound('tick');
  };
  const circleAll = (): void => {
    if (busy(at.pencil)) return;
    const left = model.plate.filter((s) => !model.isCircled(s) && model.lit(F.lanes[s.lane], F.line + s.d));
    if (!left.length) {
      bench.refuse('No dark spot shows here. Slide the lamp until its light falls on the spots.');
      return;
    }
    send(at.pencil, ...left.map((s): Leg => ({ to: onPlate(F.lanes[s.lane] + 0.2, F.line + s.d, 0.004), time: 0.32, then: () => circle(s) })), { to: S.pencil.home, time: 0.45 });
  };
  const cardPlace = (which: Which): THREE.Vector3 => new THREE.Vector3(S.pinned.x, HOME.y + (F.line + model.spotOf(which).d) * K, S.pinned.z);
  const name = (what: Medicine, which: Which): boolean => {
    const why = model.name(what, which);
    if (why) return bench.refuse(why);
    at.cards[what].send(cardPlace(which), 0.45);
    ctx.sound('ping');
    return true;
  };
  const again = (): void => {
    if (!model.again()) return;
    send(at.plate, { to: S.plate.over, time: 0.4 }, { to: HOME, time: 0.5 });
    send(at.lid, { to: S.lid.on, time: 0.8 });
    ctx.sound('click');
    bench.say('A fresh plate, with its four spots.', 6);
  };
  const next = (): void => {
    switch (model.step) {
      case 'spots': {
        const l = toSpot();
        if (l) dab(l);
        return;
      }
      case 'open':
        return void openLid();
      case 'plate':
        return void lower();
      case 'close':
        return void closeLid();
      case 'out':
        return void (model.lid ? openLid() : takeOut());
      case 'mark':
        return markByButton();
      case 'lamp':
        return lampOn();
      case 'circle':
        return circleAll();
      case 'uneven':
      case 'dried':
        return again();
      default:
    }
  };
  const nextLabel = (): string => {
    switch (model.step) {
      case 'spots': {
        const l = toSpot() ?? model.next;
        return l ? `Spot the ${NAMES[l]}` : 'Spot the samples';
      }
      case 'open':
        return 'Take the lid off the jar';
      case 'plate':
        return 'Stand the plate in the jar';
      case 'close':
        return 'Put the lid back on';
      case 'run':
        return 'Take the plate out';
      case 'out':
        return model.lid ? 'Take the lid off the jar' : 'Take the plate out';
      case 'mark':
        return 'Mark the solvent front';
      case 'lamp':
        return 'Hold the UV lamp over the plate';
      case 'circle':
        return 'Circle the dark spots';
      case 'uneven':
      case 'dried':
        return 'Start with a fresh plate';
      case 'name':
        return 'Name the spots of the tablet';
      default:
        return 'All done';
    }
  };

  /* ---------- what the hands can take hold of ---------- */
  const register = (o: TlcSet): void => {
    for (const l of LANES)
      bench.part<Lane>({
        object: o.tubes[l],
        mover: at.tubes[l],
        hint: () => model.step === 'spots' && toSpot() === l,
        enabled: () => model.step === 'spots' && !model.spots[l] && !way.get(at.tubes[l])?.length,
        spots: () => LANES.map((x): Spot<Lane> => ({ id: x, at: laneAt(x), r: 0.075 })),
        drop(lane) {
          if (lane === l && dab(l)) return;
          if (lane) bench.refuse(model.spot(l, lane) ?? '');
          at.tubes[l].send(tubeHome(l), 0.4);
        },
        tap: () => void dab(l),
      });

    bench.part<'on'>({
      object: o.lid,
      mover: at.lid,
      hint: () => model.step === 'open' || model.step === 'close' || (model.step === 'out' && model.lid),
      enabled: () => !way.get(at.lid)?.length && ['spots', 'open', 'plate', 'close', 'run', 'out'].includes(model.step),
      spots: () => [{ id: 'on', at: S.lid.on, r: 0.2 }],
      drop(spot) {
        if (spot === null && model.lid && !openLid()) at.lid.send(S.lid.on, 0.4);
        else if (spot === 'on' && !model.lid) {
          if (!closeLid()) at.lid.send(S.lid.off, 0.4);
        } else at.lid.send(model.lid ? S.lid.on : S.lid.off, 0.4);
      },
      tap: () => void (model.lid ? openLid() : closeLid()),
    });

    const middle = new THREE.Vector3(0, 0.28, 0);
    bench.part<'jar' | 'board'>({
      object: o.plate,
      mover: at.plate,
      hint: () => model.step === 'plate' || (model.step === 'out' && !model.lid),
      enabled: () => !way.get(at.plate)?.length && (model.step === 'open' || model.step === 'plate' || model.step === 'out' || model.step === 'run'),
      tip: middle,
      spots: () => [
        { id: 'jar', at: S.jar.at.clone().setY(S.jar.at.y + 0.5), r: 0.4 },
        { id: 'board', at: HOME.clone().add(middle), r: 0.4 },
      ],
      drop(spot) {
        if (model.place === 'rest') {
          if (!(spot === 'jar' && lower())) at.plate.send(HOME);
        } else if (!(spot !== 'jar' && takeOut())) at.plate.send(S.plate.jar);
      },
      tap: () => void (model.place === 'rest' ? lower() : takeOut()),
    });

    // the pencil marks the front along a straight line, and circles whatever dark spot its point comes to
    let reach = 0;
    bench.part<never>({
      object: o.pencil,
      mover: at.pencil,
      hint: () => model.step === 'mark' || model.step === 'circle',
      enabled: () => (model.step === 'mark' || model.step === 'circle') && !way.get(at.pencil)?.length,
      spots: () => [],
      carry(p) {
        const x = (p.x - HOME.x) / K;
        const y = (p.y - HOME.y) / K;
        reach = Math.abs(x) < F.w / 2 + 0.2 && y > 0 && y < F.h ? y : 0;
        if (!reach && !stroke) return;
        p.z = HOME.z + 0.004;
        if (model.step === 'mark') {
          if (!stroke && Math.abs(y - F.line - model.front) < F.near) stroke = { from: clamp(x, -2.75, 2.75), to: clamp(x, -2.75, 2.75) };
          if (!stroke) return;
          stroke.from = Math.min(stroke.from, clamp(x, -2.75, 2.75));
          stroke.to = Math.max(stroke.to, clamp(x, -2.75, 2.75));
          p.y = HOME.y + (F.line + model.front) * K;
          p.x = HOME.x + clamp(x, -2.9, 2.9) * K;
          return;
        }
        for (const s of model.plate) if (Math.hypot(x - F.lanes[s.lane], y - F.line - s.d) < 0.42) circle(s);
      },
      drop() {
        const s = stroke;
        stroke = null;
        at.pencil.send(S.pencil.home, 0.45);
        if (model.step !== 'mark') return;
        if (s && s.to - s.from >= 3.6) finishFront(model.front);
        else if (s) bench.refuse('Draw the line right across the plate.');
        else if (reach) finishFront(reach - F.line);
      },
      tap: () => (model.step === 'mark' ? markByButton() : circleAll()),
    });

    // the lamp clips on the two rails, and slides up and down them
    bench.part<'rails'>({
      object: o.lamp,
      mover: at.lamp,
      hint: () => model.step === 'lamp' && !model.lamp,
      enabled: () => !way.get(at.lamp)?.length && model.step !== 'name' && model.step !== 'done',
      spots: () => [{ id: 'rails', at: lampAt(3), r: 0.45 }],
      carry(p) {
        const near = Math.abs(p.x - HOME.x) < 0.24;
        if (!near || !model.marked) {
          if (model.lamp) model.shine(null);
          return;
        }
        const y = clamp((p.y - S.lamp.fall - HOME.y) / K, 0.8, 5.6);
        p.copy(lampAt(y));
        model.shine({ x: 0, y });
      },
      drop(spot) {
        if (model.lamp) {
          ctx.sound('click');
          return;
        }
        if (spot) bench.refuse(model.shine({ x: 0, y: LAMP_Y }) ?? '');
        model.shine(null);
        at.lamp.send(S.lamp.home, 0.5);
      },
      tap: lampOn,
    });

    for (const m of MEDICINES)
      bench.part<Which>({
        object: o.cards[m].mesh,
        mover: at.cards[m],
        // all three are ringed, or none: a ring on one card would give an answer away
        hint: () => model.step === 'name' && !Object.values(model.named).length,
        enabled: () => model.step === 'name' && !Object.values(model.named).includes(m),
        spots: () => (['upper', 'lower'] as const).map((w) => ({ id: w, at: onPlate(F.lanes.T, F.line + model.spotOf(w).d), r: 0.16 })),
        drop(which) {
          if (!(which && name(m, which))) at.cards[m].send(S.cards[m], 0.45);
        },
        tap: () => bench.say('Carry the card to a spot of the tablet, in the lane marked T.'),
      });
  };

  /* ---------- moving the exhibit ---------- */
  const pose = (o: TlcSet, dt: number): void => {
    for (const [m, legs] of way) {
      if (!legs.length || !m.still) continue;
      if (legs[0].gone) {
        const done = legs.shift();
        done?.then?.();
        if (!legs.length) continue;
      }
      legs[0].gone = true;
      m.send(legs[0].to, legs[0].time);
    }
    if (stroke && !at.pencil.held && way.get(at.pencil)?.length) stroke.to = clamp((at.pencil.at.x - HOME.x) / K, stroke.from, 2.75);
    const away = at.pencil.at.distanceTo(S.pencil.home) > 0.06;
    o.pencil.rotation.z += ((away ? S.pencil.write : S.pencil.lean) - o.pencil.rotation.z) * damp(12, dt);
    for (const l of LANES) {
      o.tubes[l].rotation.z = -S.tubeLean - 0.35 * clamp(at.tubes[l].at.distanceTo(tubeHome(l)) / 0.2, 0, 1);
      if (!at.tubes[l].still && wetDrop[l] >= 1) continue;
      wetDrop[l] = Math.max(0, wetDrop[l] - dt / 3);
    }
    // the lid turns on its edge as it is put down beside the jar, and the lamp lies flat as it leaves its block
    const off = clamp((S.lid.on.y - at.lid.at.y) / (S.lid.on.y - S.lid.off.y), 0, 1);
    o.lid.rotation.z = S.lid.lean * off;
    const out = clamp((S.lamp.home.x - at.lamp.at.x) / 0.16, 0, 1);
    o.lamp.rotation.z = (1 - out) * (Math.PI / 2);
    // when every spot has its circle, the lamp goes back to its block
    if (!model.lamp && model.step === 'name' && at.lamp.still && at.lamp.at.distanceTo(S.lamp.home) > 0.05) at.lamp.send(S.lamp.home, 0.6);
    for (const m of MEDICINES) o.cards[m].mesh.visible = model.step === 'name' || (model.solved && Object.values(model.named).includes(m));

    const s = model.step;
    const wet = model.front > -F.line;
    o.paint({
      damp: wetDrop,
      front: model.front,
      wet: wet && (model.place === 'jar' ? !way.get(at.plate)?.length : model.full),
      dry: model.dry,
      uneven: model.uneven,
      stroke,
      marked: model.marked,
      lamp: model.lamp,
      spots: model.marked ? model.plate.map((p) => ({ x: F.lanes[p.lane], d: p.d, circled: model.isCircled(p) })) : [],
    });
    const jar = s === 'open' || s === 'plate' || s === 'close' || s === 'run' || s === 'uneven' || s === 'out' || s === 'mark' || s === 'dried';
    o.draw({
      phase: s === 'spots' ? 'lanes' : jar ? 'jar' : s === 'lamp' || s === 'circle' ? 'lamp' : 'table',
      title: s === 'spots' ? 'Four samples' : s === 'open' || s === 'plate' ? 'The closed jar' : jar ? 'Solvent front' : s === 'lamp' || s === 'circle' ? 'UV lamp' : 'From the start line',
      big: s === 'uneven' ? 'uneven' : s === 'dried' ? 'lost' : s === 'open' || s === 'plate' ? '' : jar ? (model.front > 0 ? `${model.front.toFixed(1)} cm` : 'rising') : s === 'circle' ? `${model.circled.size} of ${model.plate.length}` : '',
      say:
        s === 'open' || s === 'plate'
          ? 'The lid keeps the air inside full of solvent vapour. Take it off only to put the plate in.'
          : s === 'close'
            ? 'The lid is off. Solvent evaporates from the plate, and the front climbs slowly.'
            : s === 'uneven'
              ? 'The lid was off, so the front is not level.'
              : s === 'dried'
                ? 'The plate dried before the front was marked.'
                : s === 'mark'
                  ? 'Mark it in pencil before it dries.'
                  : s === 'lamp'
                    ? 'The medicines are colourless. The silica gel glows green in UV light, but not under a spot. Never look into the lamp.'
                    : s === 'circle'
                      ? 'spots circled. Never look into the lamp.'
                      : 'above the start line.',
      warn: s === 'close' || s === 'uneven' || s === 'dried',
      named: model.named,
    });
  };

  const task = (): string => {
    switch (model.step) {
      case 'spots':
        return `Touch the ${NAMES[model.next ?? 'T']} to its mark on the start line.`;
      case 'open':
        return 'Take the lid off the jar.';
      case 'plate':
        return 'Stand the plate in the jar. The solvent has to stay below the start line.';
      case 'close':
        return 'Put the lid back on, or the solvent evaporates from the plate.';
      case 'run':
        return 'The solvent climbs through the silica gel. Can you see any spots?';
      case 'uneven':
        return 'The front is uneven, so the distances cannot be compared. Run a fresh plate with the lid on.';
      case 'out':
        return model.lid ? 'The solvent has climbed far enough. Take the lid off.' : 'Take the plate out.';
      case 'mark':
        return 'Mark the solvent front before the plate dries.';
      case 'dried':
        return 'The plate has dried and nobody can see where the solvent stopped.';
      case 'lamp':
        return 'Where did the medicines go? Hold the UV lamp over the plate.';
      case 'circle':
        return 'Circle every dark spot in pencil. They vanish when the lamp goes.';
      case 'name':
        return `Which reference moved as far as the ${model.toName ?? 'upper'} spot of the tablet?`;
      default:
        return 'The tablet holds paracetamol and caffeine. There is no spot of aspirin.';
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
      // nothing climbs and nothing dries while the plate is on its way
      if (!way.get(at.plate)?.length) model.update(dt);
      set.screen.rise(dt);
      if (model.full && !wasFull) ctx.sound(model.uneven ? 'wrong' : 'bell');
      wasFull = model.full;
      const step = model.step;
      if (step === 'dried' && wasStep !== 'dried') ctx.sound('wrong');
      // a line said about the last step goes when the next one begins
      if (step !== wasStep && bench.note === lastNote) bench.say('', 0);
      lastNote = bench.note;
      wasStep = step;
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
        case 'spots':
          return 'Drag each fine glass tube from its bottle to the mark with the same letter.';
        case 'open':
          return 'Drag the lid up and away to the right.';
        case 'plate':
          return 'Drag the plate over the jar and let go.';
        case 'close':
          return 'Drag the lid back on top of the jar.';
        case 'run':
          return 'The spots are colourless. Wait for the front to reach the top.';
        case 'out':
          return model.lid ? 'Drag the lid away first.' : 'Drag the plate back to the board.';
        case 'mark':
          return 'Drag the pencil along the edge of the wet part.';
        case 'lamp':
          return 'Drag the lamp to the board. It clips on the two rails.';
        case 'circle':
          return 'Drag the pencil over each dark spot. Slide the lamp if a spot stays hidden.';
        case 'name':
          return 'Drag a card to a spot in the lane marked T. Look for a reference at the same height.';
        case 'done':
          return 'Each spot of the tablet is level with one of the references.';
        default:
          return 'Press the button to start with a fresh plate.';
      }
    },
    readout() {
      const s = model.step;
      const lit = s === 'lamp' || s === 'circle' || s === 'name' || s === 'done';
      return [
        { label: 'Solvent front', value: model.front <= 0 ? 'below the start line' : `${model.front.toFixed(1)} cm above the start line` },
        lit
          ? { label: 'Spots', value: s === 'lamp' ? 'cannot be seen without the lamp' : s === 'circle' ? `${model.circled.size} of ${model.plate.length} circled` : model.solved ? 'paracetamol Rf 0.25, caffeine Rf 0.10' : 'the tablet has two', tone: model.solved ? ('ok' as const) : ('plain' as const) }
          : { label: 'Lid', value: model.lid ? 'on, the air inside is full of vapour' : 'off' },
        { label: 'Your task', value: bench.note || task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      const s = model.step;
      // the panel makes its buttons once, so the same three are there at every step: at the end they are the three cards
      if (s === 'name') {
        const which = model.toName ?? 'upper';
        const card = (id: string, m: Medicine) => ({ id, label: cap(m), disabled: Object.values(model.named).includes(m), run: () => void name(m, which) });
        return [card('next', 'aspirin'), card('up', 'caffeine'), card('down', 'paracetamol')];
      }
      const lamp = s === 'circle' ? model.lamp : null;
      return [
        { id: 'next', label: nextLabel(), disabled: s === 'run' || s === 'done' || (s === 'circle' && busy(at.pencil)), run: next },
        { id: 'up', label: 'Lamp up', disabled: !lamp || lamp.y >= 5.5, run: () => slide(1) },
        { id: 'down', label: 'Lamp down', disabled: !lamp || lamp.y <= 0.9, run: () => slide(-1) },
      ];
    },
    labels(): SimLabel[] {
      if (!set) return [];
      const list: SimLabel[] = [];
      const s = model.step;
      if (s === 'spots') {
        const l = toSpot();
        if (l) list.push(tag('sample', S.bottles[l].x + (l === 'T' ? 0.05 : 0), S.bottles[l].y + 0.27, S.bottles[l].z, cap(NAMES[l])));
      }
      if (s === 'lamp') list.push(tag('lamp', S.lamp.home.x, S.lamp.home.y + 0.36, 0, 'UV lamp'));
      if (s === 'open' || s === 'plate') list.push(tag('solvent', S.jar.at.x, S.jar.at.y + 0.14, 0.2, 'Solvent'));
      return list;
    },
    stop() {
      bench.dispose();
      set = null;
      rig.end();
    },
  };

  function slide(by: number): void {
    if (!model.lamp || busy(at.lamp)) return;
    const y = clamp(model.lamp.y + by, 0.8, 5.6);
    shine(y);
    at.lamp.send(lampAt(y), 0.25);
  }
}
