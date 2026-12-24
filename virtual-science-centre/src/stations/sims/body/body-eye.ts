// The eye station: the student focuses a giant eye by hand. Two red knobs squeeze the ring of ciliary muscle, which
// slackens the suspensory ligaments and lets the lens bulge. First the tree far away has to be sharp, then a book that the student
// slides up close. In the second part a lamp is turned up and down with a dial, and the iris answers.
// The model (body-eye.model.ts) holds the working; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { KNOB, type EyeRig } from '../../../world/exhibits/body/body-eye';
import { fittedShot } from '../../arrows';
import { alongLine, Hands, Turner } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { EyeModel, NEAR, ray, widest } from './body-eye.model';

/** a button moves the muscles by one dioptre, the book all the way, and the lamp all the way */
const STEP = 0.2;
const TOP_RAY = 0xe07a00;
const BOTTOM_RAY = 0x1f5fd0;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as EyeRig;
  const model = new EyeModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.62);
  const origin = new THREE.Vector3();
  let running = false;
  let last = model.task;
  /** where the buttons send the muscles, the book and the lamp; null while the hand has them */
  const goal: { squeeze: number | null; book: number | null; light: number | null } = { squeeze: null, book: null, light: null };
  let stands = 0;
  let shown = '';

  /** the first part: the second is about the iris alone, and the eye stays focused on the book */
  const focusing = (): boolean => model.finished < 3;

  /* ---- the knobs of the ciliary muscle: the top one is pushed down, the bottom one up ---- */
  let from = 0;
  for (const [side, object] of [[1, rig.grips.top], [-1, rig.grips.bottom]] as const)
    hands.add({
      object,
      hint: true,
      enabled: focusing,
      onGrab(hit) {
        goal.squeeze = null;
        object.getWorldPosition(origin);
        from = alongLine(hit, origin, rig.up) * side + model.squeeze * KNOB.travel;
      },
      onDrag(hit) {
        model.squeeze = THREE.MathUtils.clamp((from - alongLine(hit, origin, rig.up) * side) / KNOB.travel, 0, 1);
      },
    });

  /* ---- the book on its rail ---- */
  const canSlide = (): boolean => model.finished >= 1 && focusing();
  let held = 0;
  hands.add({
    object: rig.grips.book,
    hint: true,
    enabled: canSlide,
    onGrab(hit) {
      goal.book = null;
      rig.toWorld(origin.set(0, rig.grips.book.position.y, rig.grips.book.position.z));
      held = alongLine(hit, origin, rig.right) - rig.railX(model.book);
    },
    onDrag(hit) {
      const d = rig.railAt(alongLine(hit, origin, rig.right) - held);
      // it clicks in at both ends of the rail
      model.book = d > NEAR - 0.15 ? NEAR : d < 0.15 ? 0 : d;
    },
  });

  /* ---- the dial of the lamp: clockwise is brighter ---- */
  const canLight = (): boolean => model.finished >= 3 && !model.solved;
  let turner: Turner | null = null;
  hands.add({
    object: rig.grips.dial,
    hint: true,
    enabled: canLight,
    onGrab(hit) {
      goal.light = null;
      const [c, a, z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      rig.dialAxis(c, a, z);
      turner = new Turner(c, a, z);
      turner.grab(hit);
    },
    onDrag(hit) {
      if (turner) model.light = THREE.MathUtils.clamp(model.light - turner.drag(hit) / rig.sweep, 0, 1);
    },
    onRelease: () => (turner = null),
  });

  const towards = (now: number, to: number, by: number): number => now + THREE.MathUtils.clamp(to - now, -by, by);

  const show = (): void => {
    const what = model.looksAt;
    const d = model.object;
    const key = [model.squeeze, model.book, model.pupil, model.light, stands].map((x) => x.toFixed(3)).join(' ');
    if (key === shown) return;
    shown = key;
    rig.setSqueeze(model.squeeze);
    rig.setBook(model.book, stands);
    rig.setPupil(model.pupil);
    rig.setLamp(model.light);
    const [x, y] = rig.object(what, model.book);
    const list = [];
    for (const [end, colour] of [[y, TOP_RAY], [-y, BOTTOM_RAY]] as const) {
      const wide = widest([x, y], model.pupil);
      for (const k of [-1, 0, 1]) list.push({ points: ray([x, end], k * wide, d, model.setFor), colour });
    }
    rig.setRays(list);
    rig.setView(what, rig.viewSize(what, model.book), model.blur * 3.2, model.brightness);
  };

  const task = (): string => {
    switch (model.task) {
      case 'far':
        return 'Look at the tree far away. Its image is blurred. Move the red knobs until it is sharp.';
      case 'near':
        return 'The tree is sharp. The lens is thin now. Slide the book up close, to 25 cm.';
      case 'squeeze':
        if (model.book < NEAR - 0.05) return 'Bring the book back to 25 cm.';
        return 'The book is blurred. Squeeze the ciliary muscles with the red knobs until it is sharp.';
      case 'bright':
        return 'The book is sharp. The lens is thick now. Next, turn the lamp up and watch the iris.';
      case 'dim':
        return 'The circular muscles contracted and the pupil became smaller. Now turn the lamp right down.';
      default:
        return 'Contracted ciliary muscles focus the eye on something near. The iris controls how much light enters.';
    }
  };
  const muscles = (): string => (model.squeeze < 0.1 ? 'relaxed, ligaments taut, lens thin' : model.squeeze < 0.7 ? 'partly contracted' : 'contracted, ligaments slack, lens thick');
  const iris = (): string => (model.light > 0.7 ? 'circular muscles contracted, radial muscles relaxed' : model.light < 0.3 ? 'radial muscles contracted, circular muscles relaxed' : 'both partly contracted');
  const press = (id: keyof typeof goal, to: number): void => {
    goal[id] = THREE.MathUtils.clamp(to, 0, id === 'book' ? NEAR : 1);
    ctx.sound('click');
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      rig.effects(true);
      hands.start();
      shown = '';
      show();
    },
    update(dt) {
      if (goal.squeeze !== null) model.squeeze = towards(model.squeeze, goal.squeeze, dt * 0.6);
      if (goal.book !== null) model.book = towards(model.book, goal.book, dt * 4);
      if (goal.light !== null) model.light = towards(model.light, goal.light, dt * 1.2);
      // a button's way is not judged before it is over: the eye passes through sharp on the way
      if (goal.squeeze === null || Math.abs(goal.squeeze - model.squeeze) < 1e-6) model.update(dt);
      stands = towards(stands, model.book > 0.05 ? 1 : 0, dt * 4);
      if (model.task !== last) {
        ctx.sound(model.solved ? 'right' : 'ping');
        last = model.task;
      }
      show();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.task === 'near') return 'Drag the book along the rail.';
      if (!focusing()) return 'Turn the red dial: clockwise for more light.';
      return 'Red knobs in: the ciliary muscles contract. Out: they relax.';
    },
    readout() {
      const second = model.finished >= 3;
      return [
        second ? { label: 'Pupil', value: `${model.pupil.toFixed(1)} mm across` } : { label: 'Ciliary muscles', value: muscles() },
        second ? { label: 'Muscles of the iris', value: iris() } : { label: model.looksAt === 'tree' ? 'Image of the tree far away' : `Image of the book ${Math.round(100 / model.book)} cm away`, value: model.sharp ? 'sharp, upside down' : 'blurred, upside down' },
        { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls(): SimControl[] {
      const s = goal.squeeze ?? model.squeeze;
      // from wherever the hand left it, a button goes to the next whole step
      const near = (goal.book ?? model.book) > NEAR / 2;
      const up = model.task === 'dim' || (goal.light ?? model.light) > 0.9;
      return [
        { id: 'squeeze', label: 'Contract', disabled: !focusing() || s > 0.99, run: () => press('squeeze', (Math.floor(s / STEP + 0.05) + 1) * STEP) },
        { id: 'relax', label: 'Relax', disabled: !focusing() || s < 0.01, run: () => press('squeeze', (Math.ceil(s / STEP - 0.05) - 1) * STEP) },
        { id: 'book', label: near ? 'Book far away' : 'Book to 25 cm', disabled: !canSlide(), run: () => press('book', near ? 0 : NEAR) },
        { id: 'lamp', label: up ? 'Lamp down' : 'Lamp up', disabled: !canLight(), run: () => press('light', up ? 0 : 1) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      if (focusing()) return [];
      const state = (part: number): string => (part > 0.7 ? 'contracted' : part < 0.3 ? 'relaxed' : 'partly contracted');
      return [
        { id: 'radial', position: rig.tag('radial', new THREE.Vector3()), text: 'Radial muscles', sub: `pale spokes, ${state(1 - model.light)}` },
        { id: 'circular', position: rig.tag('circular', new THREE.Vector3()), text: 'Circular muscles', sub: `red rings, ${state(model.light)}` },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      rig.effects(false);
      rig.setLive(false);
    },
  };
}
