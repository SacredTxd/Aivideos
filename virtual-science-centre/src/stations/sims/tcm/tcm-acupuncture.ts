// The acupuncture station. First an examination on the bronze figure: the student lays the brass strip on the
// limb, takes the long needle by its handle, drags its tip over the wax to the point, lets go, and presses the
// needle in. Water and a bell say it is right; a wrong needle dents the wax and the hint says which way to move.
// Then the fair test: they pull three levers, the beads fall into their trays, and they slide the two jaws of the
// brass bracket along its rail onto the two columns to compare. Buttons and keys do the same.
// The model (tcm-acupuncture.model.ts) holds the rules; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { glowTex } from '../../../core/textures';
import type { AcupunctureRig } from '../../../world/exhibits/tcm/tcm-acupuncture';
import { Views, localView } from '../../../world/fair/views';
import { EXAM, TRIAL, type PointId } from '../../data/tcm/tcm-acupuncture';
import { Hands, alongLine, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { ExamModel, MEANING, TrialModel, rate, type Pair } from './tcm-acupuncture.model';

const CUN = EXAM.cun;
/** how far the needle goes in, in metres */
const DEPTH = 0.011;
/** seconds the water runs before the next point is asked for */
const FLOW = 3.4;
const SHORT: Record<Pair, string> = {
  'none-sham': 'That is sham treatment on its own. Try another pair',
  'none-real': 'That is the whole package. Move one jaw to leave out attention and expecting',
  'sham-real': 'This is what real needles in the right places add',
};
const RESTS = 'The needle rests on the wax. Tap it to press it in, or drag it again.';
const percent = (n: number): string => `${Number(rate(n).toFixed(1))}%`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as AcupunctureRig;
  const exam = new ExamModel();
  const trial = new TrialModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const close = (id: PointId) => ({ shot: localView(rig.root, rig.points[id].view), halfWidth: 0.108 });
  const views = new Views<'all' | PointId | 'board'>(
    ctx.camera,
    { all: { shot: ctx.shot, halfWidth: 1.55 }, hegu: close('hegu'), neiguan: close('neiguan'), zusanli: close('zusanli'), board: { shot: localView(rig.root, rig.boardView), halfWidth: 0.88 } },
    'all',
  );
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const caster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const tmp = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const quick = ctx.reducedMotion;
  const water = ctx.voice('noise', 2600);
  const rattle = ctx.voice('noise', 4300);
  let running = false;
  let clock = 0;

  const toLocal = (ray: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };
  const toWorld = (p: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 => out.copy(p).applyMatrix4(rig.root.matrixWorld);

  /* ---------------------------------------------------------------- part A: the examination */
  /** the point on show: it follows the model once the water has run */
  let shown = 0;
  let moving = 1;
  const id = (): PointId => EXAM.points[shown].id;
  const spot = () => rig.points[id()];
  const wayOf = (k: PointId, out = new THREE.Vector3()): THREE.Vector3 => {
    const q = rig.points[k];
    return out.copy(q.right).multiplyScalar(0.62).addScaledVector(q.up, -0.5).addScaledVector(q.toEye, 0.62).normalize();
  };
  let state: 'stand' | 'held' | 'placed' | 'going-in' | 'in' = 'stand';
  const tip = spot().needleRest.clone();
  const tipGoal = tip.clone();
  const way = wayOf('hegu');
  const wayGoal = way.clone();
  let depth = 0;
  let onWax = false;
  /** where the tip was on the screen, measured from the finger, when the needle was taken up */
  const grabbed = new THREE.Vector2();
  let stripHeld = false;
  const stripAt = spot().stripRest.clone();
  const stripGoal = stripAt.clone();
  const stripGrab = new THREE.Vector3();
  let flowing: { id: PointId; t: number } | null = null;
  let swing = 0;
  /** what has just happened, in a sentence or two for the hint, and in a few words for the 'Next' tile */
  let said = '';
  let brief = '';
  const say = (long: string, short = long) => {
    said = long;
    brief = short;
  };

  const atExam = (): boolean => running && shown < EXAM.points.length && !flowing && views.view !== 'board';
  const canMove = (): boolean => atExam() && moving >= 1 && (state === 'stand' || state === 'placed');

  /** The place on the wax under a point of the screen, in the exhibit's own space, or null. */
  const waxAt = (x: number, y: number): THREE.Vector3 | null => {
    ctx.camera.updateMatrixWorld();
    caster.setFromCamera(ndc.set(x, y), ctx.camera);
    rig.skin.updateWorldMatrix(true, false);
    const h = caster.intersectObject(rig.skin, false)[0];
    return h ? rig.root.worldToLocal(h.point) : null;
  };
  const onScreen = (p: THREE.Vector3): THREE.Vector3 => {
    ctx.camera.updateMatrixWorld();
    return toWorld(p, tmp).project(ctx.camera);
  };
  /** where the pointer is on the screen (-1 to 1), from its ray */
  const pointer = (ray: THREE.Ray): THREE.Vector3 => hit.copy(ray.direction).add(ray.origin).project(ctx.camera);

  const putTip = (x: number, y: number) => {
    const wax = waxAt(x, y);
    onWax = wax !== null;
    if (wax) tipGoal.copy(wax);
    else {
      // off the limb: in the air, level with it
      const q = spot();
      const p = onPlane(toLocal(caster.ray), tmp.set(...q.view.target).addScaledVector(q.toEye, 0.03), q.toEye, hit);
      if (p) tipGoal.copy(p);
    }
    tip.copy(tipGoal);
  };
  hands.add({
    object: rig.grips.needle,
    enabled: canMove,
    onGrab(ray) {
      const p = pointer(ray);
      const [x, y] = [p.x, p.y];
      const t = onScreen(tip);
      grabbed.set(t.x - x, t.y - y);
    },
    onDrag(ray) {
      if (!canMove() && state !== 'held') return;
      state = 'held';
      const p = pointer(ray);
      putTip(p.x + grabbed.x, p.y + grabbed.y);
    },
    onRelease() {
      if (state !== 'held') return;
      if (onWax) {
        state = 'placed';
        say(RESTS, 'Tap the needle to press it in, or drag it again');
        ctx.sound('tick');
      } else {
        say('The needle was not on the wax. Drag it by its handle until its tip is on the place.', 'Drag the needle until its tip is on the wax');
        toStand();
      }
    },
    onTap() {
      if (state === 'placed') press();
      else say('Drag the needle by its handle: its tip slides over the wax.');
    },
  });
  const toStand = () => {
    state = 'stand';
    tipGoal.copy(spot().needleRest);
  };
  /** A step with a button or an arrow key, along the limb or across it. The first one takes the needle to the landmark. */
  const nudge = (right: number, up: number) => {
    if (!canMove()) return;
    const q = spot();
    if (state === 'stand') {
      const s = onScreen(q.from);
      putTip(s.x, s.y);
      if (shown === 0) say('The needle is on the bone itself. Move it to the thumb side.');
      else say(`The needle is level with ${id() === 'neiguan' ? 'the wrist crease' : 'the knee-eye'}. Each press moves it half a cun.`, `Each press moves the needle half a cun ${id() === 'neiguan' ? 'up the arm' : 'down the leg'} or across`);
    } else {
      const s = onScreen(new THREE.Vector3().copy(tipGoal).addScaledVector(q.across, right * Math.sign(q.across.dot(q.right)) * CUN * 0.5).addScaledVector(q.along, up * Math.sign(q.along.dot(q.up)) * CUN * 0.5));
      const before = tipGoal.clone();
      putTip(s.x, s.y);
      if (!onWax) {
        tipGoal.copy(before);
        tip.copy(before);
        onWax = true;
      }
      say(RESTS, 'Press it in, or move it again');
    }
    if (onWax) state = 'placed';
    ctx.sound('tick');
  };
  const press = () => {
    if (!atExam() || state !== 'placed') return;
    state = 'going-in';
    ctx.sound('click');
  };
  const pressed = () => {
    const point = exam.point;
    const v = exam.push(rig.measure(point.id, tipGoal));
    if (v?.right) {
      state = 'in';
      say(`Right: ${point.name}. Water runs out and the bell rings.`);
      flowing = { id: point.id, t: 0 };
      swing = 1;
      rig.setFound(shown, true);
      ctx.sound('bell');
      ctx.sound('splash');
      return;
    }
    state = 'placed';
    rig.dent(tipGoal);
    ctx.sound('thud');
    if (!v || v.right) return;
    const measure = exam.toMeasure ? ' The brass strip will help you to measure.' : '';
    if (v.far) say(`No water: that is another part of the body. Look ${point.where[0].toLowerCase()}${point.where.slice(1)}.`, 'No water: that is another part of the body');
    else say(`No water: the wax is only dented. Move ${v.advice}.${measure}`, `No water. Move ${v.advice}`);
  };

  /* ---- the strip ---- */
  const layStrip = () => {
    if (!atExam() || !exam.lay()) return;
    stripHeld = false;
    rig.layStrip(id());
    ctx.sound('click');
    if (id() === 'neiguan') say('The strip lies along the arm with its 0 on the wrist crease. Now drag the needle level with the 2, between the two tendons.', 'Drag the needle level with the 2, between the tendons');
    else say('The strip lies down the front edge of the shin bone with its 0 level with the knee-eye. Now drag the needle level with the 3, one finger-breadth outside the strip.', 'Drag the needle level with the 3, one finger-breadth outside the strip');
  };
  hands.add({
    object: rig.grips.strip,
    enabled: () => atExam() && moving >= 1 && exam.toMeasure && state !== 'held',
    onGrab(ray) {
      const q = spot();
      const p = onPlane(toLocal(ray), stripAt, q.toEye, hit);
      if (p) stripGrab.copy(stripAt).sub(p);
    },
    onDrag(ray) {
      const q = spot();
      const p = onPlane(toLocal(ray), stripAt, q.toEye, hit);
      if (!p || !exam.toMeasure) return;
      stripHeld = true;
      stripAt.copy(p).add(stripGrab);
      stripGoal.copy(stripAt);
    },
    onRelease() {
      if (!stripHeld) return;
      stripHeld = false;
      const q = spot();
      // near enough as seen by the visitor: how far its 0 is from the landmark in the plane of the picture
      tmp.copy(stripAt).sub(q.from);
      tmp.addScaledVector(q.toEye, -tmp.dot(q.toEye));
      if (Math.abs(tmp.dot(q.along)) < 1.3 * CUN && tmp.length() < 2.6 * CUN) return layStrip();
      say(`The 0 of the strip goes ${exam.point.zeroAt}. Drag it there and let go.`);
      stripGoal.copy(q.stripRest);
      ctx.sound('tick');
    },
    onTap() {
      say(`Drag the strip to the limb, with its 0 ${exam.point.zeroAt}.`);
    },
  });

  /** On to the next point, or to the board. */
  const next = () => {
    flowing = null;
    depth = 0;
    say('');
    shown++;
    if (shown >= EXAM.points.length) {
      views.look('board');
      state = 'stand';
      return;
    }
    moving = 0;
    rig.clearDents();
    const q = spot();
    views.look(id());
    state = 'stand';
    tipGoal.copy(q.needleRest);
    wayOf(id(), wayGoal);
    stripAt.copy(q.stripRest);
    stripGoal.copy(q.stripRest);
  };

  /* ---------------------------------------------------------------- part B: the fair test */
  const pulled = TRIAL.groups.map(() => 0);
  const pull = (k: number) => {
    if (!running || views.view !== 'board' || !trial.pull(k)) return;
    say('');
    ctx.sound('click');
  };
  TRIAL.groups.forEach((_, k) => {
    let from = 0;
    hands.add({
      object: rig.grips.levers[k],
      enabled: () => views.view === 'board' && trial.clock[k] === null,
      onGrab(ray) {
        from = alongLine(toLocal(ray), rig.leverTag(k, tmp).clone(), new THREE.Vector3(0, 1, 0));
      },
      onDrag(ray) {
        if (trial.clock[k] !== null) return;
        const y = alongLine(toLocal(ray), rig.leverTag(k, tmp).clone(), new THREE.Vector3(0, 1, 0));
        pulled[k] = THREE.MathUtils.clamp((from - y) / 0.1, 0, 1);
        if (pulled[k] > 0.75) pull(k);
      },
      onTap: () => pull(k),
    });
  });

  type Side = 'left' | 'right';
  const SIDES: Side[] = ['left', 'right'];
  const AXIS = new THREE.Vector3(1, 0, 0);
  const jawX = { left: rig.jawHome('left'), right: rig.jawHome('right') };
  const raised = rig.columnTop(TRIAL.patients * 0.7) + 0.012;
  const jawY = { left: raised, right: raised };
  let jawHeld: Side | null = null;
  let jawFrom = 0;
  let joined = 0;
  let settled = false;
  const jawAt = (s: Side): number | null => (s === 'left' ? trial.left : trial.right);
  const compared = () => {
    const pair = trial.pair;
    settled = false;
    ctx.sound('click');
    const d = trial.difference;
    TRIAL.groups.forEach((_, k) => rig.gild(k, trial.beads[k], pair && k === trial.right ? TRIAL.groups[trial.left!].halved : null));
    if (pair && d) say(`${pair === 'sham-real' ? `${d.beads} more patients in every 200` : `A difference of ${d.beads} in 200`}. ${MEANING[pair]}`, SHORT[pair]);
    else say('One jaw is on a column. Set the other jaw on the column to compare it with.', 'Now set the other jaw on a YES column');
  };
  const jawTo = (s: Side, group: number) => {
    if (!running || !trial.allDown) return;
    trial.setJaw(s, group);
    compared();
  };
  /** the button: the jaw goes to its next column */
  const stepJaw = (s: Side) => {
    const now = jawAt(s);
    if (s === 'left') jawTo(s, now === 0 ? 1 : 0);
    else jawTo(s, now === 2 ? 1 : 2);
  };
  for (const s of SIDES)
    hands.add({
      object: rig.grips.jaws[s],
      hint: true,
      enabled: () => views.view === 'board' && trial.allDown,
      onGrab(ray) {
        jawHeld = s;
        jawFrom = jawX[s] - (rig.grips.jaws[s].position.x + alongLine(toLocal(ray), rig.grips.jaws[s].position, AXIS));
      },
      onDrag(ray) {
        const at = rig.grips.jaws[s].position;
        const x = at.x + alongLine(toLocal(ray), at, AXIS) + jawFrom;
        const [a, b] = s === 'left' ? [0, 1] : [1, 2];
        jawX[s] = THREE.MathUtils.clamp(x, rig.columnX(a) - 0.06, rig.columnX(b) + 0.06);
        // the sliders share a rail: one pushes the other along
        const o: Side = s === 'left' ? 'right' : 'left';
        if (jawX.right - jawX.left < 0.17) jawX[o] = s === 'left' ? jawX.left + 0.17 : jawX.right - 0.17;
      },
      onRelease() {
        if (jawHeld !== s) return;
        jawHeld = null;
        const [a, b] = s === 'left' ? [0, 1] : [1, 2];
        const near = Math.abs(jawX[s] - rig.columnX(a)) < Math.abs(jawX[s] - rig.columnX(b)) ? a : b;
        if (Math.abs(jawX[s] - rig.columnX(near)) < 0.17) jawTo(s, near);
        else say('Let go of the jaw above a YES column: its pointer drops onto the beads.');
      },
      onTap: () => stepJaw(s),
    });

  /* ---- a small ring that shows what to take hold of, or where it goes ---- */
  const ringMap = glowTex(128, [[0, 'rgba(255,236,170,0)'], [0.6, 'rgba(255,236,170,0)'], [0.75, 'rgba(255,240,170,0.95)'], [0.88, 'rgba(255,226,120,0.3)'], [1, 'rgba(255,226,120,0)']]);
  const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringMap, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
  ring.renderOrder = 7;
  ring.visible = false;
  ctx.world.dynamic.add(ring);
  const showRing = () => {
    let at: THREE.Vector3 | null = null;
    let size = 0.034;
    if (atExam() && moving >= 1) {
      const q = spot();
      if (stripHeld) at = q.from;
      else if (exam.toMeasure && state === 'stand') {
        at = rig.grips.strip.position;
        size = 0.05;
      } else if (state === 'stand') at = rig.grips.needle.position;
      // after three wrong tries the place itself is shown
      else if (exam.misses >= 3 && (state === 'held' || state === 'placed')) at = q.spot;
      else if (state === 'placed') at = rig.grips.needle.position;
    }
    ring.visible = at !== null;
    if (!at) return;
    ctx.world.dynamic.worldToLocal(toWorld(at, ring.position));
    ring.scale.setScalar(size * (quick ? 1 : 1 + Math.sin(clock * 5) * 0.1));
  };

  /* ---------------------------------------------------------------- the words */
  const task = (): string => {
    if (shown < EXAM.points.length) {
      if (flowing) return 'Right! Water runs out and the bell rings';
      if (brief) return brief;
      if (exam.toMeasure) return `Drag the brass strip onto the limb, with its 0 ${exam.point.zeroAt}`;
      return 'Drag the needle to the place by its handle, let go, then tap it to press it in';
    }
    if (!trial.allDown) {
      const left = TRIAL.groups.filter((_, k) => trial.clock[k] === null).map((g) => g.board);
      if (left.length === 3) return 'Pull the three red levers: each bead is one patient';
      return left.length ? `Now pull the ${left.length > 1 ? 'levers' : 'lever'} under ${left.join(' and ')}` : 'Watch the beads fall into YES and NO';
    }
    if (brief) return brief;
    return 'Slide the bracket\'s two jaws onto the YES columns that show what real needles in the right places add';
  };
  const solved = (): boolean => trial.solved && settled;

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    const a = arrows[e.code];
    const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
    if (a && shown < EXAM.points.length) nudge(...a);
    else if (e.code === 'KeyN' && shown < EXAM.points.length) act();
    else if (digit >= 0) {
      const c = controls()[digit];
      if (c && !c.disabled) c.run();
    } else return;
    e.preventDefault();
  };
  const act = () => {
    if (state === 'placed') press();
    else if (exam.toMeasure) layStrip();
  };
  function controls(): SimControl[] {
    if (shown < EXAM.points.length) {
      const off = !canMove();
      const lay = exam.toMeasure && state !== 'placed';
      return [
        { id: 'one', label: 'Left', disabled: off, run: () => nudge(-1, 0) },
        { id: 'two', label: 'Right', disabled: off, run: () => nudge(1, 0) },
        { id: 'three', label: 'Up', disabled: off, run: () => nudge(0, 1) },
        { id: 'four', label: 'Down', disabled: off, run: () => nudge(0, -1) },
        { id: 'five', label: lay ? 'Lay the strip' : 'Press it in', disabled: off || (!lay && state !== 'placed'), run: act },
      ];
    }
    const lever = (k: number, i: string): SimControl => ({ id: i, label: `Pull: ${TRIAL.groups[k].short.toLowerCase()}`, disabled: trial.clock[k] !== null, run: () => pull(k) });
    return [
      lever(0, 'one'),
      lever(1, 'two'),
      lever(2, 'three'),
      { id: 'four', label: 'Move left jaw', disabled: !trial.allDown, run: () => stepJaw('left') },
      { id: 'five', label: 'Move right jaw', disabled: !trial.allDown, run: () => stepJaw('right') },
    ];
  }

  const drawn = TRIAL.groups.map(() => -1);
  const drawExam = (dt: number) => {
    const k = quick ? 1 : 1 - Math.exp(-dt * 7);
    if (state === 'going-in') {
      depth = Math.min(DEPTH, depth + dt * (quick ? 0.2 : 0.045));
      if (depth >= DEPTH) pressed();
    } else if (state === 'placed' && depth > 0) depth = Math.max(0, depth - dt * 0.06);
    if (state !== 'held') tip.lerp(tipGoal, k);
    way.lerp(wayGoal, k).normalize();
    rig.setNeedle(tmp.copy(tip).addScaledVector(way, -depth), way);
    if (!stripHeld) stripAt.lerp(stripGoal, k);
    if (!exam.measured && !flowing && shown < EXAM.points.length) rig.holdStrip(id(), stripAt);
    if (moving < 1) {
      moving = Math.min(1, moving + dt * (quick ? 20 : 1.1));
      rig.setStand(EXAM.points[Math.max(0, shown - 1)].id, id(), THREE.MathUtils.smootherstep(moving, 0, 1));
    }
    if (flowing) {
      flowing.t += dt;
      const fade = THREE.MathUtils.clamp((FLOW + 0.4 - flowing.t) / 0.8, 0, 1);
      rig.setWater(flowing.id, Math.min(1, flowing.t / 0.35), fade * (1 + 0.08 * Math.sin(flowing.t * 31)));
      water.set(0.05 * fade);
      if (flowing.t > FLOW) {
        rig.setWater(null, 0, 0);
        water.set(0);
        next();
      }
    }
    if (swing > 0) {
      swing = Math.max(0, swing - dt * 0.45);
      rig.setBell(quick ? 0 : Math.sin(clock * 17) * 0.6 * swing);
    }
  };
  const drawTrial = (dt: number) => {
    trial.step(quick ? dt * 5 : dt);
    let falling = 0;
    TRIAL.groups.forEach((_, k) => {
      const t = trial.clock[k];
      if (trial.falling(k)) falling++;
      pulled[k] += ((t !== null ? 1 : hands.held === null ? 0 : pulled[k]) - pulled[k]) * Math.min(1, dt * 12);
      rig.setLever(k, pulled[k]);
      if (t !== null && drawn[k] !== t) {
        const first = drawn[k] < 0;
        drawn[k] = t;
        rig.setBeads(k, trial.beads[k], t);
        if (!first && trial.finished(k)) ctx.sound('pop');
      }
    });
    rattle.set(falling ? 0.045 : 0);
    const k = quick ? 1 : 1 - Math.exp(-dt * 9);
    let far = 0;
    for (const s of SIDES) {
      const g = jawAt(s);
      const over = jawHeld === s ? [0, 1, 2].find((c) => Math.abs(jawX[s] - rig.columnX(c)) < 0.045) : g;
      if (jawHeld === null) {
        const x = g === null ? rig.jawHome(s) : rig.columnX(g);
        jawX[s] += (x - jawX[s]) * k;
        far += Math.abs(x - jawX[s]);
      }
      const y = over === null || over === undefined || !trial.allDown ? raised : rig.columnTop(TRIAL.groups[over].halved);
      jawY[s] += (y - jawY[s]) * k;
      far += Math.abs(y - jawY[s]);
    }
    const both = trial.pair !== null && jawHeld === null;
    joined += ((both ? 1 : 0) - joined) * (both ? k * 0.6 : 1);
    if (both && far < 0.004) settled = true;
    rig.setJaws(jawX.left, jawY.left, jawX.right, jawY.right, joined);
  };

  const tags = Array.from({ length: 4 }, () => new THREE.Vector3());

  return {
    get shot() {
      return views.shot;
    },
    start() {
      running = true;
      rig.busy = true;
      clock = 0;
      views.look('hegu');
      rig.setStand(null, 'hegu', 1);
      TRIAL.groups.forEach((_, k) => rig.setBeads(k, trial.beads[k], null));
      hands.start();
      addEventListener('keydown', onKey);
    },
    update(dt) {
      clock += dt;
      if (running) {
        drawExam(dt);
        drawTrial(dt);
        showRing();
      }
      views.update(dt, quick);
      hands.update(dt);
    },
    get solved() {
      return solved();
    },
    hint() {
      return said || `${task()}.`;
    },
    readout(): SimReadout[] {
      if (shown < EXAM.points.length) {
        const p = EXAM.points[shown];
        return [
          { label: `Point ${shown + 1} of 3`, value: `${p.name} ${p.zh}` },
          { label: 'Where it is', value: p.where },
          { label: 'Next', value: task(), tone: flowing ? 'ok' : 'plain' },
        ];
      }
      const cells = TRIAL.groups.map((g, k) => {
        const n = trial.count(k).helped;
        return `${g.short.toLowerCase()} ${trial.finished(k) ? `${n} (${percent(n)})` : n}`;
      });
      const d = trial.difference;
      const [low, high] = [trial.left, trial.right];
      return [
        { label: 'Pain at least halved, of 200', value: cells.join(' · ') },
        { label: 'Bracket', value: d && low !== null && high !== null ? `${TRIAL.groups[high].short} − ${TRIAL.groups[low].short.toLowerCase()}: ${TRIAL.groups[high].halved} − ${TRIAL.groups[low].halved} = ${d.beads} in 200, ${d.points} percentage points` : 'Not set yet', tone: solved() ? 'ok' : 'plain' },
        { label: solved() ? 'What it shows' : 'Next', value: task(), tone: solved() ? 'ok' : 'plain' },
      ];
    },
    controls,
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      // the landmark, until the needle or the strip is there
      if (atExam() && moving >= 1 && !stripHeld && (shown ? exam.toMeasure && state === 'stand' : state === 'stand')) out.push({ id: 'landmark', position: toWorld(spot().tag, tags[3]), text: EXAM.points[shown].landmark });
      if (views.view === 'board') {
        TRIAL.groups.forEach((_, k) => {
          if (trial.clock[k] === null) return;
          const n = trial.count(k).helped;
          // at the foot of its column, clear of the top and the bracket
          tmp.set(rig.columnX(k), rig.columnTop(6), -0.5);
          if (n) out.push({ id: `n${k}`, position: toWorld(tmp, tags[k]), text: String(n), sub: trial.finished(k) ? percent(n) : undefined });
        });
        const d = trial.difference;
        // beside the gold beads that make the difference
        if (d && settled) out.push({ id: 'gap', position: toWorld(tmp.set(jawX.right + 0.26, (jawY.left + jawY.right) / 2 - 0.06, -0.46), tags[3]), text: `${d.beads} in 200` });
      }
      return out;
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      water.stop();
      rattle.stop();
      ring.removeFromParent();
      ring.material.dispose();
      ringMap.dispose();
      TRIAL.groups.forEach((_, k) => {
        rig.gild(k, trial.beads[k], null);
        rig.setBeads(k, trial.beads[k], null);
      });
      rig.reset();
    },
  };
}
