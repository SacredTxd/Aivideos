// The washing machine of the laundry: one load of hotel towels, in two steps. The student tilts the bottle to pour
// detergent into the cup and drags the cup to the drawer, and the round window shows what the detergent does on the
// towel. When the dose is right the towels are clean, and the student turns the wheel to spin the water out of them.
// Buttons and keys do the same. All figures come from hotel-washing-machine.model.ts.
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth } from '../../../core/math';
import { BOTTLE, CUP_AT, DRAWER, DRUM, VIEWS, WHEEL, wheelAngle, type WasherRig } from '../../../world/exhibits/hotel/hotel-washing-machine';
import { Frames } from '../../../world/exhibits/hotel/kit/frames';
import { Hands, Turner, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { CREASES, FASTEST, GOAL, SLOWER, SOAKED, SPEEDS, WasherModel, acceleration, removed, timesG, verdict, type Speed } from './hotel-washing-machine.model';

/** the bottle pours from this lean on, in radians, and at most so many millilitres a second */
const POURS = 1.35;
const FLOW = 26;
/** the way of the cup to the drawer and back: seconds at the end of each step */
const TIP = { there: 0.5, tipped: 1.0, done: 1.25, home: 1.8 };

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as WasherRig;
  const model = new WasherModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const viewNow = (): keyof typeof VIEWS => (model.phase !== 'spin' ? 'dose' : ctx.camera.aspect < 1 ? 'drum' : 'spin');
  const frames = new Frames<keyof typeof VIEWS>(ctx.camera, rig.root, VIEWS, viewNow());
  let running = false;
  let lean = 0;
  let tilting = false;
  /** millilitres that a button has asked for and that are still to be poured */
  let owed = 0;
  /** the cup in the hand, or null; and the seconds since it was let go at the drawer, or -1 */
  let cup: { x: number; y: number } | null = null;
  const grab = { x: 0, y: 0 };
  let tip = -1;
  const letGo = { x: CUP_AT.x, y: CUP_AT.y };
  let poured = 0;
  /** the wheel as it is drawn, in revolutions a minute */
  let dial = 0;
  let turning = false;
  let drum = 0;
  let clock = 0;
  let foam = 0;
  let click = 0;

  const inverse = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const local = (world: THREE.Ray) => ray.copy(world).applyMatrix4(inverse);
  const facing = new THREE.Vector3(0, 0, 1);
  const up = new THREE.Vector3(0, 1, 0);

  /* ---- the bottle ---- */
  let turner: Turner | null = null;
  hands.add({
    object: rig.grips.bottle,
    hint: true,
    enabled: () => model.phase === 'pour' && tip < 0 && !cup,
    onGrab(world) {
      tilting = true;
      owed = 0;
      turner = new Turner(new THREE.Vector3(BOTTLE.x, BOTTLE.y, BOTTLE.z + 0.045), facing, up);
      turner.grab(local(world));
    },
    onDrag(world) {
      lean = clamp(lean - turner!.drag(local(world)), 0, BOTTLE.most);
    },
    onRelease() {
      tilting = false;
    },
  });

  /* ---- the cup ---- */
  const onCup = (world: THREE.Ray) => onPlane(local(world), new THREE.Vector3(CUP_AT.x, CUP_AT.y, CUP_AT.z + 0.1), facing, new THREE.Vector3());
  const tipIn = () => {
    if (model.phase !== 'pour' || model.dose < 1 || tip >= 0) return;
    [letGo.x, letGo.y] = [cup?.x ?? CUP_AT.x, cup?.y ?? CUP_AT.y];
    cup = null;
    tip = 0;
    poured = model.dose;
  };
  hands.add({
    object: rig.grips.cup,
    hint: true,
    enabled: () => model.phase === 'pour' && tip < 0 && model.dose >= 1 && !tilting && owed <= 0,
    onGrab(world) {
      const p = onCup(world);
      cup = { x: CUP_AT.x, y: CUP_AT.y };
      [grab.x, grab.y] = p ? [CUP_AT.x - p.x, CUP_AT.y - p.y] : [0, 0];
    },
    onDrag(world) {
      const p = onCup(world);
      if (p) cup = { x: clamp(p.x + grab.x, -0.9, 0.3), y: clamp(p.y + grab.y, CUP_AT.y, 1.3) };
    },
    onRelease() {
      if (cup && Math.hypot(cup.x - DRAWER.x, cup.y - DRAWER.y) < 0.24) tipIn();
      else cup = null;
    },
  });

  /* ---- the wheel ---- */
  let raw = 0;
  hands.add({
    object: rig.grips.wheel,
    hint: true,
    enabled: () => model.phase === 'spin',
    onGrab(world) {
      turning = true;
      raw = wheelAngle(dial);
      turner = new Turner(new THREE.Vector3(WHEEL.x, WHEEL.y, WHEEL.z + 0.06), facing, up);
      turner.grab(local(world));
    },
    onDrag(world) {
      raw = clamp(raw - turner!.drag(local(world)), -WHEEL.sweep, WHEEL.sweep);
      dial = ((raw / WHEEL.sweep + 1) / 2) * FASTEST;
      model.ask(dial);
      const c = Math.round(dial / 100);
      if (c !== click) ctx.sound('tick');
      click = c;
    },
    onRelease() {
      turning = false;
      // it comes to rest at the nearest mark
      const marks = [0, ...SPEEDS];
      const to = marks.reduce((a, b) => (Math.abs(b - dial) < Math.abs(a - dial) ? b : a));
      if (to === 0) model.load();
      else model.ask(to);
    },
  });
  const spin = (s: Speed) => {
    model.ask(s);
    ctx.sound('tick');
  };

  // always the same five buttons (the page makes them once), whose words change with the work
  const controls = (): SimControl[] => {
    if (model.phase !== 'spin') {
      const busy = model.phase === 'wash' || tip >= 0;
      return [
        { id: 'one', label: 'Pour 10 ml', disabled: busy || owed > 25 || model.dose + owed > 95, run: () => void (owed += 10) },
        { id: 'two', label: 'Empty cup', disabled: busy || owed > 0 || model.dose < 1, run: () => model.empty() },
        { id: 'three', label: 'Wash', disabled: busy || owed > 0 || model.dose < 1, run: tipIn },
        { id: 'four', label: 'Spin 1200', disabled: true, run: () => {} },
        { id: 'five', label: 'Spin 1400', disabled: true, run: () => {} },
      ];
    }
    return [
      { id: 'one', label: 'New load', disabled: model.water === SOAKED, run: () => model.load() },
      ...SPEEDS.map((s, i) => ({ id: ['two', 'three', 'four', 'five'][i], label: `Spin ${s}`, disabled: model.asked === s, run: () => spin(s) })),
    ];
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const c = controls()[['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code)];
    if (!c) return;
    if (!c.disabled) c.run();
    e.preventDefault();
  };
  const spots = [new THREE.Vector3(), new THREE.Vector3()];
  const tag = (i: number, x: number, y: number, z: number) => rig.root.localToWorld(spots[i].set(x, y, z));

  function moveCup(dt: number): void {
    if (tip < 0) {
      rig.setCup(cup, 0, model.dose);
      return;
    }
    const before = tip;
    tip += dt;
    const over = { x: DRAWER.x - 0.1, y: DRAWER.y + 0.05 };
    const there = smooth(0, TIP.there, tip) * (1 - smooth(TIP.done, TIP.home, tip));
    const [x0, y0] = tip < TIP.done ? [letGo.x, letGo.y] : [CUP_AT.x, CUP_AT.y];
    const turned = smooth(TIP.there, TIP.tipped, tip) * (1 - smooth(TIP.done, TIP.home, tip));
    const left = poured * (1 - smooth(TIP.there + 0.2, TIP.done, tip));
    rig.setCup({ x: lerp(x0, over.x, there), y: lerp(y0, over.y, there) }, turned * 1.8, left);
    if (before < TIP.done && tip >= TIP.done && model.start()) ctx.sound('close');
    if (tip >= TIP.home) tip = -1;
  }

  return {
    get shot() {
      return frames.shot;
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      inverse.copy(rig.root.matrixWorld).invert();
      rig.begin();
      hands.start();
      addEventListener('keydown', onKey);
    },
    update(dt) {
      const slow = ctx.reducedMotion;
      /* the bottle */
      if (!tilting) lean += ((owed > 0 ? BOTTLE.most : 0) - lean) * (1 - Math.exp(-dt * 7));
      const runs = model.phase === 'pour' && tip < 0 && !cup && lean > POURS && model.dose < 100;
      if (runs) {
        const most = FLOW * clamp((lean - POURS) / 0.45, 0.1, 1) * dt;
        const ml = tilting ? most : Math.min(most, owed);
        model.pour(ml);
        if (!tilting) owed -= ml;
      }
      rig.setBottle(lean);
      moveCup(dt);
      rig.setStream(runs && (tilting || owed > 0));

      const was = model.water;
      const done = model.tick(dt);
      if (done === 'washed') ctx.sound(verdict(model.used) === 'right' ? 'right' : 'wrong');
      if (done === 'measured') ctx.sound('ping');

      /* the wash */
      if (model.phase === 'wash') {
        clock += dt * (slow ? 0.12 : 0.45);
        drum += dt * (slow ? 0.6 : 2.4);
        rig.tumble(clock);
        rig.setWindow(model.used, model.wash);
      } else if (model.phase === 'pour') {
        rig.heap();
        // the last towel until a new dose is poured: then the next load, with all its grease
        if (model.last !== null && model.dose < 1) rig.setWindow(model.last, 1);
        else rig.setWindow(0, 0);
      }
      const suds = model.phase === 'wash' ? Math.min(1, model.used / 90) * smooth(0, 0.3, model.wash) : model.phase === 'pour' && model.last !== null && verdict(model.last) === 'too much' && model.dose < 1 ? 0.5 : 0;
      foam += (suds - foam) * (1 - Math.exp(-dt * 4));
      rig.setFoam(foam);

      /* the spin */
      if (model.phase === 'spin') {
        rig.setWindow(model.last ?? 0, 1);
        const seen = (TAU * model.rpm) / 60 / SLOWER / (slow ? 4 : 1);
        drum += seen * dt;
        if (model.rpm > 40) rig.pressed(drum);
        else rig.heap();
        const loss = Math.max(0, was - model.water) / Math.max(dt, 1e-3);
        rig.spray(dt, drum, seen, model.rpm > 40 ? Math.min(46, loss * 26) : 0);
        rig.setPush(drum, model.rpm > 40 ? (0.2 * acceleration(model.rpm)) / acceleration(FASTEST) : 0);
        rig.setJar(SOAKED - model.water);
        rig.setBoard(model.measured);
        if (!turning) dial += (model.asked - dial) * (slow ? 1 : 1 - Math.exp(-dt * 9));
        rig.setWheel(dial);
      }
      rig.setDrum(drum);
      frames.view = viewNow();
      frames.update(dt, slow);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return `1200 leaves less than ${GOAL} kg with fewer creases than 1400. Going faster hardly dries the towels any more.`;
      if (model.phase === 'wash') return 'Watch the round window. The tails go into the grease and the heads stay in the water.';
      if (model.phase === 'pour') {
        if (tip >= 0) return 'In it goes.';
        if (model.dose >= 1) return 'Drag the cup up to the drawer of the machine, or pour in more.';
        if (model.last === null) return 'Tilt the bottle to pour detergent into the giant cup. How much is enough?';
        return verdict(model.last) === 'too little' ? 'Some of the grease was not surrounded, so it stayed. Pour more for the next load.' : 'Clean, but suds are left in the towels. The extra detergent was wasted. Pour less.';
      }
      if (!model.asked && !model.measured.size) return 'The towels are clean but dripping wet. Turn the wheel to 400 and watch the water.';
      if (!model.asked) return `Turn the wheel to a speed. The goal is less than ${GOAL} kg of water with as few creases as possible.`;
      if (model.top !== model.asked && model.top < model.asked) return 'The wall of the drum pushes the towels inwards. The water goes straight on through the holes.';
      if (model.asked < model.top) return 'That water is already out. Take a new wet load to compare.';
      if (model.measured.size < 3) return `Water left: ${model.water} kg. Creases: ${CREASES[model.top as Speed].text}. Now try another speed.`;
      if (model.top === FASTEST) return 'Under the goal, but with many creases. Take a new wet load and stop at a lower speed.';
      return `Still more than ${GOAL} kg of water. Go faster.`;
    },
    readout(): SimReadout[] {
      if (model.phase !== 'spin') {
        const over = model.phase === 'pour' && model.last !== null && model.dose < 1 && tip < 0;
        const share = model.phase === 'wash' ? removed(model.used) * smooth(0.3, 1, model.wash) : over ? removed(model.last!) : 0;
        const how = over ? verdict(model.last!) : null;
        return [
          { label: over || model.phase === 'wash' ? 'Detergent used' : 'Detergent in the cup', value: `${Math.round(over ? model.last! : model.phase === 'wash' ? model.used : model.dose)} ml` },
          { label: 'Grease removed', value: `${Math.round(share)} %` },
          { label: 'Left in the towels', value: how === 'too little' ? 'Grease' : how === 'too much' ? 'Suds' : model.phase === 'wash' ? 'Washing' : '–' },
        ];
      }
      const rpm = Math.round(model.rpm);
      return [
        { label: 'Speed of the drum', value: `${rpm} rev/min` },
        { label: 'Acceleration of the towels', value: rpm ? `${Math.round(acceleration(rpm))} m/s², ${Math.round(timesG(rpm))} × g` : 'None' },
        { label: 'Water left', value: `${model.water.toFixed(2)} kg`, tone: model.solved ? 'ok' : undefined },
      ];
    },
    controls,
    labels(): SimLabel[] {
      if (!running) return [];
      if (model.phase === 'pour') return tip < 0 && !cup && (model.dose >= 1 || owed > 0) ? [{ id: 'cup', position: tag(0, CUP_AT.x + 0.1, CUP_AT.y + 0.22, CUP_AT.z), text: `${Math.round(model.dose)} ml` }] : [];
      if (model.phase === 'spin' && model.rpm > 40) return [{ id: 'push', position: tag(1, DRUM.x, DRUM.y + 0.335, DRUM.z), text: 'Wall pushes inwards', sub: 'water goes straight on' }];
      return [];
    },
    stop() {
      if (running) removeEventListener('keydown', onKey);
      running = false;
      hands.dispose();
      rig.end();
    },
  };
}
