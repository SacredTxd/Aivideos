// The crude oil station: the student turns the fuel valve wheel on the furnace (drag it round), rides up the
// column (touch a tap higher up or lower down), pulls each tap's lever to fill its sample flask, then at the
// sample bench carries each flask onto its use on the board, and last picks the level where one more fraction
// comes off. The model (chem-fractions.model.ts) holds the rules; this file reads the hands, moves the exhibit
// and the camera, and reports. Every hand action has a button.
//
// The camera moves: it looks at the furnace, rides to any of the seven draw-off levels, and goes to the bench.
import * as THREE from 'three';
import type { CameraShot } from '../../../core/types';
import type { ColumnRig } from '../../../world/exhibits/chem/chem-fractions';
import { fitShot } from '../../arrows';
import { COLUMN_RUN, FRACTIONS, NEED, USE_ORDER, boils } from '../../data/chem/chem-fractions';
import { Hands, Turner, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { ColumnModel, fractionAt, levelOf, trayTemp } from './chem-fractions.model';

const N = FRACTIONS.length;
const cap = (word: string): string => word[0].toUpperCase() + word.slice(1);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as ColumnRig;
  const model = new ColumnModel();
  const hands = new Hands(ctx, ctx.world.dynamic);

  /* the one shot the camera follows, eased towards the view wanted */
  const live: CameraShot = { position: ctx.shot.position.clone(), target: ctx.shot.target.clone(), fov: ctx.shot.fov ?? 60 };
  const raw: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 60 };
  let goal: CameraShot = live;
  let goalKey = '';
  /** 'tower' looks at the column from where the student has ridden to; 'bench' looks at the flasks and the board */
  let view: 'tower' | 'bench' = 'tower';
  const aim = (snap: boolean, dt: number) => {
    const key = `${view}|${model.at}|${ctx.camera.aspect}`;
    if (key !== goalKey) {
      goalKey = key;
      raw.fov = view === 'bench' ? rig.benchShot(raw.position, raw.target) : rig.towerShot(model.at, raw.position, raw.target);
      const fitted = fitShot(raw, ctx.camera.aspect, view === 'bench' ? 2 : 4.6);
      goal = { position: fitted.position.clone(), target: fitted.target.clone(), fov: fitted.fov };
    }
    const k = snap || ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 3.2);
    live.position.lerp(goal.position, k);
    live.target.lerp(goal.target, k);
    live.fov = (live.fov ?? 60) + ((goal.fov ?? 60) - (live.fov ?? 60)) * k;
  };

  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const held = new THREE.Vector3();
  const tagAt = FRACTIONS.map(() => new THREE.Vector3());
  const wheelTag = new THREE.Vector3();
  let running = false;
  let time = 0;
  let turner: Turner | null = null;
  let valveAtGrab = 0;
  /** which way the wheel was turned to open the valve: +1 anticlockwise, -1 clockwise */
  let way = 1;
  /** how far each lever has swung, 0 shut to 1 open */
  const lever = FRACTIONS.map(() => 0);
  let pulled = false;
  /** at the bench: the flask picked up, the tile pointed at, and the flask being carried by hand */
  let flask = -1;
  let tile = 0;
  let carried = -1;
  let moved = false;
  let shown = '';
  let refused = 0;
  let wasRunning = false;
  let count = 0;
  let wasSolved = false;

  const redraw = () => {
    const key = `${model.fill.map((v) => v >= 1)}|${model.matched}|${flask}|${view === 'bench' ? tile : -1}`;
    if (key === shown) return;
    shown = key;
    rig.draw({ collected: model.fill.map((v) => v >= 1), matched: model.matched, flask, tile: view === 'bench' && flask >= 0 ? tile : -1 });
  };
  /** the tap of fraction `f`: open or shut it, or, for the last question, choose its level */
  const act = (f: number) => {
    if (model.stage === 'ask') {
      if (model.answer(f)) ctx.sound('right');
      return;
    }
    if (model.stage !== 'collect') return;
    if (model.tap === f) model.closeTap();
    else if (model.openTap(f)) ctx.sound('open');
  };
  const tryMatch = (f: number, t: number) => {
    if (!model.match(f, t)) return;
    ctx.sound('right');
    flask = model.waiting[0] ?? -1;
    // once every flask is on its use, back to the column for the last question
    if (model.stage === 'ask') view = 'tower';
  };
  const pickNext = () => {
    const list = model.waiting;
    if (!list.length) return;
    flask = list[(list.indexOf(flask) + 1) % list.length];
  };
  /** point at the next use on the board that has no flask yet */
  const nextTile = (from: number) => {
    let t = from;
    for (let i = 0; i < N; i++) {
      t = (t + 1) % N;
      if (!model.matched[USE_ORDER[t]]) break;
    }
    return t;
  };
  const toBench = () => {
    view = 'bench';
    model.message = '';
    if (flask < 0 || !model.waiting.includes(flask)) flask = model.waiting[0] ?? -1;
    if (model.matched[USE_ORDER[tile]]) tile = nextTile(tile);
  };

  hands.add({
    object: rig.wheel,
    hint: true,
    enabled: () => view === 'tower' && model.stage === 'collect',
    onGrab(ray) {
      rig.wheelAxis(centre, axis, zero);
      turner = new Turner(centre, axis, zero);
      turner.grab(ray);
      valveAtGrab = model.valve;
    },
    onDrag(ray) {
      if (!turner) return;
      turner.drag(ray);
      // one whole turn either way takes the valve from shut to fully open; turning back shuts it
      if (valveAtGrab === 0 && model.valve === 0 && Math.abs(turner.total) > 0.05) way = Math.sign(turner.total);
      model.setValve(valveAtGrab + (way * turner.total) / (Math.PI * 2));
    },
    onTap() {
      model.setValve(model.valve + 0.25);
      ctx.sound('click');
    },
  });
  rig.taps.forEach((object, f) =>
    hands.add({
      object,
      hint: true,
      enabled: () => view === 'tower' && model.stage !== 'done',
      onGrab(ray) {
        rig.tapAxis(f, centre, axis, zero);
        turner = new Turner(centre, axis, zero);
        turner.grab(ray);
        pulled = false;
      },
      onDrag(ray) {
        // pulling the lever a good way round works the tap, once for each pull
        if (!turner || pulled || model.at !== levelOf(f)) return;
        turner.drag(ray);
        if (Math.abs(turner.total) > 0.5) {
          pulled = true;
          act(f);
        }
      },
      onTap() {
        // a touch on a tap at another level rides there; at this level it works the tap
        if (model.at !== levelOf(f)) {
          model.go(levelOf(f));
          model.message = '';
        } else act(f);
      },
    }),
  );
  rig.flasks.forEach((object, f) =>
    hands.add({
      object,
      hint: true,
      enabled: () => view === 'bench' && model.stage === 'collect' && model.collected(f) && !model.matched[f],
      onGrab() {
        flask = f;
        carried = f;
        moved = false;
        rig.boardPlane(point, normal);
        rig.spot(f, held);
      },
      onDrag(ray) {
        if (carried !== f || !onPlane(ray, point, normal, hit)) return;
        moved = true;
        held.copy(hit);
      },
      onRelease() {
        if (carried !== f) return;
        carried = -1;
        if (!moved) return;
        const t = rig.tileUnder(held);
        if (t >= 0) tryMatch(f, t);
      },
    }),
  );
  let touched = -1;
  hands.add({
    object: rig.board,
    enabled: () => view === 'bench' && model.stage === 'collect',
    onGrab(ray) {
      rig.boardPlane(point, normal);
      touched = onPlane(ray, point, normal, hit) ? rig.tileUnder(hit) : -1;
    },
    onTap() {
      if (touched < 0) return;
      tile = touched;
      if (flask >= 0) tryMatch(flask, tile);
    },
  });

  // The panel keeps the buttons it is given at the start, so there are always five: what they do follows the view.
  const controls = (): SimControl[] => {
    const bench = view === 'bench';
    const here = model.at > 0 ? fractionAt(model.at) : -1;
    const done = model.stage === 'done';
    return [
      { id: 'valve', label: model.valve >= 1 ? 'Fuel valve: fully open' : 'Open the fuel valve more', disabled: done || model.valve >= 1, run: () => model.setValve(model.valve + 0.25) },
      bench
        ? { id: 'up', label: 'Pick up the next flask', disabled: model.waiting.length === 0, run: pickNext }
        : {
            id: 'up',
            label: 'Ride up a level',
            disabled: done || model.at >= N,
            run: () => {
              model.go(model.at + 1);
              model.message = '';
            },
          },
      bench
        ? { id: 'down', label: 'Point at the next use', disabled: model.waiting.length === 0, run: () => (tile = nextTile(tile)) }
        : {
            id: 'down',
            label: 'Ride down a level',
            disabled: done || model.at <= 0,
            run: () => {
              model.go(model.at - 1);
              model.message = '';
            },
          },
      bench
        ? { id: 'act', label: 'Put the flask on this use', disabled: flask < 0, run: () => flask >= 0 && tryMatch(flask, tile) }
        : {
            id: 'act',
            label: model.stage === 'ask' ? 'It comes off at this level' : here >= 0 && model.tap === here ? 'Shut this tap' : 'Open this tap',
            disabled: done || here < 0,
            run: () => here >= 0 && act(here),
          },
      bench
        ? { id: 'view', label: 'Back to the column', disabled: false, run: () => (view = 'tower') }
        : { id: 'view', label: 'Go to the sample bench', disabled: model.stage !== 'collect' || model.count === 0, run: toBench },
    ];
  };

  const standing = (): string => {
    if (model.stage === 'done') return `Done: ${model.count} fractions collected and matched to their uses, and one more placed on the column.`;
    if (model.stage === 'ask') return 'Ride to the level where it comes off the column, and choose it there.';
    if (view === 'bench') return model.waiting.length ? 'Carry each flask onto its use on the board.' : `Go back to the column and fill more flasks: ${model.count} of at least ${NEED} so far.`;
    if (!model.running) return `Turn the fuel valve wheel on the furnace to heat the crude oil to about ${COLUMN_RUN.furnace} °C.`;
    if (model.count < NEED) return `Ride up the column and open the taps: ${model.count} of at least ${NEED} flasks filled.`;
    return 'Carry your flasks to the sample bench and match each to its use, or fill more first.';
  };

  /** the last question, about a fraction the student did not collect */
  const question = (): string => {
    const x = FRACTIONS[model.asked];
    return `${cap(x.name)} boils ${x.low !== null && x.high !== null ? 'at ' : ''}${boils(x)}. At which level does it come off the column?`;
  };

  return {
    get shot() {
      return live;
    },
    start() {
      running = true;
      rig.effects(true);
      aim(true, 0);
      hands.start();
      redraw();
    },
    update(dt) {
      time += dt;
      model.update(dt);
      if (model.running && !wasRunning) ctx.sound('whoosh');
      wasRunning = model.running;
      if (model.count !== count) {
        count = model.count;
        ctx.sound('ping');
      }
      if (model.refused !== refused) {
        refused = model.refused;
        ctx.sound('wrong');
      }
      if (model.solved && !wasSolved) {
        wasSolved = true;
        ctx.sound('bell');
      }

      rig.setValve(model.valve, way);
      rig.setFlame(model.heat, time);
      rig.setTemps(FRACTIONS.map((_, f) => trayTemp(f, model.heat)));
      FRACTIONS.forEach((_, f) => {
        lever[f] += ((model.tap === f ? 1 : 0) - lever[f]) * Math.min(1, dt * 10);
        rig.setTap(f, lever[f]);
        rig.setFill(f, model.fill[f], model.tap === f && model.running);
        const state = model.matched[f] ? 'gone' : model.collected(f) ? 'full' : 'empty';
        rig.setFlask(f, state, carried === f && moved ? held : null, view === 'bench' && flask === f && carried !== f);
      });
      aim(false, dt);
      redraw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.stage === 'done') return 'Lower boiling points, smaller molecules, higher up the column.';
      if (view === 'bench') return 'Drag a flask up onto the use you think is right, or touch a flask and then a use.';
      if (model.stage === 'ask') return 'Touch a tap higher up or lower down to ride there. At the level you choose, touch its tap again.';
      if (model.valve < 1) return 'Drag the red wheel round to open the fuel valve (one whole turn), or touch it. Watch the thermometer strip on the column.';
      if (!model.running) return 'The furnace is heating the crude oil. Watch the strip: the column is hottest at the bottom and coolest at the top.';
      return 'Touch a tap higher up or lower down to ride there. Pull the lever of the tap at your level round, or touch it, to fill its flask.';
    },
    readout() {
      if (view === 'bench')
        return [
          {
            label: 'Flasks filled',
            value:
              FRACTIONS.filter((_, f) => model.collected(f))
                .map((x) => x.name)
                .join(', ') || 'none yet',
          },
          { label: 'In your hand', value: flask >= 0 ? `${cap(FRACTIONS[flask].name)}: ${FRACTIONS[flask].look}` : 'Nothing: pick up a flask' },
          { label: 'Your task', value: model.message || standing() },
        ];
      const here = model.at > 0 ? fractionAt(model.at) : -1;
      const temp = here >= 0 ? Math.round(trayTemp(here, model.heat) / 5) * 5 : 0;
      return [
        model.asked >= 0
          ? { label: 'One more fraction', value: question() }
          : { label: 'Crude oil from the furnace', value: `${model.crude} °C${model.running ? ': boiling, the column is running' : model.valve > 0 ? ': heating up' : ': cold'}` },
        {
          label: 'Where you are',
          value: here < 0 ? 'On the ground, by the furnace' : `Level ${model.at} of ${N}, at about ${temp} °C${model.collected(here) ? `: ${FRACTIONS[here].name}` : ''}`,
        },
        { label: 'Your task', value: model.message || standing(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls,
    labels(): SimLabel[] {
      if (!running || view === 'bench') return [];
      const list: SimLabel[] = [];
      FRACTIONS.forEach((x, f) => {
        // only the levels near the camera: a label that is off the picture would be pushed back onto its edge
        if (model.at === 0 ? levelOf(f) !== 1 : Math.abs(levelOf(f) - model.at) > 1) return;
        const temp = Math.round(trayTemp(f, model.heat) / 5) * 5;
        list.push({
          id: `level-${f}`,
          position: rig.labelAt(f, tagAt[f]),
          text: `Level ${levelOf(f)}: ${temp} °C`,
          sub: model.collected(f) ? `${x.name}${x.also ? ` (${x.also})` : ''}, boils ${x.low !== null && x.high !== null ? 'at ' : ''}${boils(x)}` : model.running ? 'tap not opened yet' : model.valve > 0 ? 'warming up' : 'cold',
        });
      });
      if (model.at === 0) list.push({ id: 'wheel', position: rig.wheelLabel(wheelTag), text: 'Fuel valve', sub: `${Math.round(model.valve * 100)}% open` });
      return list;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.effects(false);
      // set the column back for the next visitor
      rig.setValve(0, 1);
      rig.setTemps(FRACTIONS.map(() => COLUMN_RUN.room));
      FRACTIONS.forEach((_, f) => {
        rig.setTap(f, 0);
        rig.setFill(f, 0, false);
        rig.setFlask(f, 'empty', null, false);
      });
      rig.draw({ collected: FRACTIONS.map(() => false), matched: FRACTIONS.map(() => false), flask: -1, tile: -1 });
    },
  };
}
