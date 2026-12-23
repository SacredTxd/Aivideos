// The acupuncture station. First an examination on the bronze figure: the student presses the part of the body on
// the figure, lays the brass strip on the limb, and presses the spot itself: the long needle goes there and in.
// Water and a bell say it is right. A wrong needle dents the wax, and an arrow and the hint say how far off it is
// and which way to go. Then the fair test: they pull three levers, the beads fall into their trays, and they slide
// the two jaws of the brass bracket along its rail onto the two columns to compare. For anyone who cannot point,
// buttons choose the part of the body and try three marked spots (A, B, C), and do the same as the hand elsewhere.
// The model (tcm-acupuncture.model.ts) holds the rules; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { glowTex } from '../../../core/textures';
import type { AcupunctureRig } from '../../../world/exhibits/tcm/tcm-acupuncture';
import { Views, localView } from '../../../world/fair/views';
import { EXAM, TRIAL, type PartId, type PointId } from '../../data/tcm/tcm-acupuncture';
import { ForceArrow } from '../../arrows';
import { Hands, alongLine, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { ExamModel, MEANING, TrialModel, inCun, judge, offBy, partAt, rate, wrongPart, type Look, type Pair } from './tcm-acupuncture.model';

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
const percent = (n: number): string => `${Number(rate(n).toFixed(1))}%`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as AcupunctureRig;
  const exam = new ExamModel();
  const trial = new TrialModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const close = (id: PointId) => ({ shot: localView(rig.root, rig.points[id].view), halfWidth: 0.108 });
  // on a phone held sideways only a low strip is left above the panel: the figure is shown smaller there, down to its shins
  const low = () => localView(rig.root, { ...rig.figureView, target: [rig.figureView.target[0], 1.25, rig.figureView.target[2]], fov: 62 });
  const figure = (): 'figure' | 'figureLow' => (window.innerHeight < 480 ? 'figureLow' : 'figure');
  const views = new Views<'all' | 'figure' | 'figureLow' | PointId | 'board'>(
    ctx.camera,
    { all: { shot: ctx.shot, halfWidth: 1.55 }, figure: { shot: localView(rig.root, rig.figureView), halfWidth: 0.6 }, figureLow: { shot: low(), halfWidth: 0.6 }, hegu: close('hegu'), neiguan: close('neiguan'), zusanli: close('zusanli'), board: { shot: localView(rig.root, rig.boardView), halfWidth: 0.88 } },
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
  let state: 'stand' | 'held' | 'flying' | 'going-in' | 'in' = 'stand';
  const tip = spot().needleRest.clone();
  const tipGoal = tip.clone();
  const way = wayOf('hegu');
  const wayGoal = way.clone();
  let depth = 0;
  /** where the pointer is on the screen (-1 to 1) while it presses on the limb */
  const aim = new THREE.Vector2();
  /** the last wrong needle: where it dented the wax, and how far that is from the point */
  let wrong: { at: THREE.Vector3; cun: number } | null = null;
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
  /** looking at the whole figure, to find the part of the body */
  const atFigure = (): boolean => atExam() && !exam.chosen;
  const atLimb = (): boolean => atExam() && exam.chosen && moving >= 1;
  const ready = (): boolean => atLimb() && state === 'stand';

  /** The place on the wax under a point of the screen, in the exhibit's own space, or null. */
  const waxAt = (x: number, y: number): THREE.Vector3 | null => {
    ctx.camera.updateMatrixWorld();
    caster.setFromCamera(ndc.set(x, y), ctx.camera);
    rig.skin.updateWorldMatrix(true, false);
    const h = caster.intersectObject(rig.skin, false)[0];
    return h ? rig.root.worldToLocal(h.point) : null;
  };
  /** where the pointer is on the screen (-1 to 1), from its ray */
  const pointer = (ray: THREE.Ray): THREE.Vector3 => hit.copy(ray.direction).add(ray.origin).project(ctx.camera);

  /* ---- the part of the body: press it on the figure ---- */
  const choose = (look: Look) => {
    if (!atFigure()) return;
    const point = exam.point;
    if (!exam.choose(look)) {
      const words = wrongPart(point, look);
      say(words, words.slice(0, words.indexOf('.')));
      ctx.sound('tick');
      return;
    }
    say('');
    ctx.sound('click');
    rig.clearDents();
    rig.setLimb(id());
    views.look(id());
    if (!shown) return;
    // the stand comes along with the needle and the strip
    moving = 0;
    const q = spot();
    tipGoal.copy(q.needleRest);
    wayOf(id(), wayGoal);
    stripAt.copy(q.stripRest);
    stripGoal.copy(q.stripRest);
  };
  hands.add({
    object: rig.grips.figure,
    enabled: atFigure,
    onGrab(ray) {
      const p = onPlane(toLocal(ray), rig.grips.figure.position, new THREE.Vector3(0, 0, 1), hit);
      if (!p) return;
      const at = rig.onFigure(p);
      choose(partAt(at.x, at.y));
    },
  });

  /* ---- the spot: press it on the limb, and the needle goes there and in ---- */
  const aimAt = (p: THREE.Vector3): void => {
    if (!ready()) return;
    const point = exam.point;
    const v = judge(point, rig.measure(point.id, p));
    if (!v.right && v.far) {
      say(`That is another part of the body. Look ${point.where[0].toLowerCase()}${point.where.slice(1)}.`, 'That is another part of the body');
      ctx.sound('tick');
      return;
    }
    say('');
    wrong = null;
    tipGoal.copy(p);
    state = 'flying';
    ctx.sound('tick');
  };
  hands.add({
    object: rig.grips.limb,
    enabled: () => atLimb() && (state === 'stand' || state === 'held'),
    onGrab(ray) {
      const p = pointer(ray);
      aim.set(p.x, p.y);
    },
    onDrag(ray) {
      if (state !== 'stand' && state !== 'held') return;
      const p = pointer(ray);
      aim.set(p.x, p.y);
      // the needle comes along over the wax, so that the place can be put right before letting go
      state = 'held';
      const wax = waxAt(aim.x, aim.y);
      if (wax) tipGoal.copy(wax);
    },
    onRelease() {
      if (state !== 'stand' && state !== 'held') return;
      state = 'stand';
      const wax = atLimb() ? waxAt(aim.x, aim.y) : null;
      if (wax) return aimAt(wax);
      tipGoal.copy(spot().needleRest);
      say('Press on the figure itself. The needle goes in at the place you press.', 'Press on the figure itself');
    },
  });
  const pressed = () => {
    const point = exam.point;
    const at = rig.measure(point.id, tipGoal);
    const v = exam.push(at);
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
    wrong = { at: tipGoal.clone(), cun: offBy(point, at) };
    rig.dent(tipGoal);
    state = 'stand';
    tipGoal.copy(spot().needleRest);
    ctx.sound('thud');
    if (!v || v.right) return;
    const measure = exam.toMeasure ? ' The brass strip will help you to measure.' : '';
    say(`No water: the wax is only dented. The point is ${v.advice}.${measure}`, `No water. Try ${v.advice}`);
  };
  /** the places of the three marked spots on the skin, for anyone who cannot point */
  const marks = Object.fromEntries(
    EXAM.points.map((p) => [p.id, p.spots.map((s) => rig.placeAt(p.id, s))]),
  ) as Record<PointId, THREE.Vector3[]>;
  const mark = () => {
    if (!ready()) return;
    exam.marked = true;
    say(`One of the three spots is ${exam.point.name}. ${exam.toMeasure ? 'Lay the strip, then try the spot you think is right.' : 'Try the one you think is right.'}`, 'Try the spot you think is right: A, B or C');
    ctx.sound('click');
  };

  /* ---- the strip ---- */
  const layStrip = () => {
    if (!ready() || !exam.lay()) return;
    stripHeld = false;
    rig.layStrip(id());
    ctx.sound('click');
    if (id() === 'neiguan') say('The strip lies along the arm with its 0 on the wrist crease. Now press the spot level with the 2, between the two tendons.', 'Press the spot level with the 2, between the two tendons');
    else say('The strip lies down the front edge of the shin bone with its 0 level with the knee-eye. Now press the spot level with the 3, one finger-breadth outside the shin\'s edge.', 'Press the spot level with the 3, one finger-breadth outside the shin\'s edge');
  };
  hands.add({
    object: rig.grips.strip,
    enabled: () => ready() && exam.toMeasure,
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
    wrong = null;
    say('');
    shown++;
    state = 'stand';
    if (shown >= EXAM.points.length) {
      views.look('board');
      return;
    }
    // the needle goes back to its stand while the whole figure is looked at
    tipGoal.copy(rig.points[EXAM.points[shown - 1].id].needleRest);
    rig.clearDents();
    views.look(figure());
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
  /** the three marked spots, and the arrow from a wrong needle towards the point */
  const dots = [0, 1, 2].map(() => {
    const d = new THREE.Sprite(ring.material);
    d.renderOrder = 7;
    d.visible = false;
    ctx.world.dynamic.add(d);
    return d;
  });
  const arrow = new ForceArrow(0x0b5f78, 0.0013);
  ctx.world.dynamic.add(arrow.object);
  const toDynamic = (p: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 => ctx.world.dynamic.worldToLocal(toWorld(p, out));
  const showRing = () => {
    let at: THREE.Vector3 | null = null;
    let size = 0.034;
    if (atLimb()) {
      const q = spot();
      if (stripHeld) at = q.from;
      else if (state === 'held') at = tip;
      else if (state === 'stand' && exam.toMeasure && !exam.misses && !exam.marked) {
        at = rig.grips.strip.position;
        size = 0.05;
      }
      // after three wrong tries the place itself is shown
      else if (exam.misses >= 3 && state === 'stand') at = q.spot;
    }
    ring.visible = at !== null;
    if (at) {
      toDynamic(at, ring.position);
      ring.scale.setScalar(size * (quick ? 1 : 1 + Math.sin(clock * 5) * 0.1));
    }
    const spots = atLimb() && exam.marked;
    dots.forEach((d, i) => {
      d.visible = spots;
      if (!spots) return;
      toDynamic(marks[id()][i], d.position);
      d.scale.setScalar(0.016);
    });
    if (wrong && atLimb() && state === 'stand') {
      const q = spot();
      const to = tmp.copy(q.spot).sub(wrong.at);
      to.addScaledVector(q.toEye, -to.dot(q.toEye));
      const d = to.clone();
      const len = THREE.MathUtils.clamp(d.length() * 0.6, 0.012, 0.05);
      d.normalize();
      // the arrow is in the exhibit's space: turn it with the exhibit
      const from = toDynamic(new THREE.Vector3().copy(wrong.at).addScaledVector(q.toEye, 0.004).addScaledVector(d, 0.004), new THREE.Vector3());
      const end = toDynamic(new THREE.Vector3().copy(wrong.at).addScaledVector(q.toEye, 0.004).addScaledVector(d, 0.004 + len), new THREE.Vector3());
      arrow.set(from, end.sub(from), len);
    } else arrow.object.visible = false;
  };

  /* ---------------------------------------------------------------- the words */
  const task = (): string => {
    if (shown < EXAM.points.length) {
      if (flowing) return 'Right! Water runs out and the bell rings';
      if (brief) return brief;
      if (!exam.chosen) return `Press the part of the figure where ${exam.point.name} is`;
      if (exam.toMeasure) return `Drag the brass strip onto the limb, with its 0 ${exam.point.zeroAt}`;
      return 'Press the spot: the needle goes in where you press';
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
    const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
    const c = digit < 0 ? undefined : controls()[digit];
    if (!c) return;
    if (!c.disabled) c.run();
    e.preventDefault();
  };
  function controls(): SimControl[] {
    if (shown < EXAM.points.length) {
      // the first three choose the part of the body on the whole figure, and then one of the marked spots on it
      const parts: [string, PartId][] = [['Hand', 'hand'], ['Forearm', 'forearm'], ['Lower leg', 'leg']];
      const ids = ['one', 'two', 'three'];
      const near = exam.chosen || flowing !== null;
      return [
        ...ids.map((k, i): SimControl => near
          ? { id: k, label: `Try ${'ABC'[i]}`, disabled: !ready() || !exam.marked, run: () => aimAt(marks[id()][i]) }
          : { id: k, label: parts[i][0], disabled: !atFigure(), run: () => choose(parts[i][1]) }),
        { id: 'four', label: 'Lay the strip', disabled: !ready() || !exam.toMeasure, run: layStrip },
        { id: 'five', label: 'Mark three spots', disabled: !ready() || exam.marked, run: mark },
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
    tip.lerp(tipGoal, state === 'held' ? Math.min(1, k * 3) : k);
    if (state === 'flying' && tip.distanceTo(tipGoal) < 0.0012) {
      tip.copy(tipGoal);
      state = 'going-in';
      ctx.sound('click');
    }
    if (state === 'going-in') {
      depth = Math.min(DEPTH, depth + dt * (quick ? 0.2 : 0.045));
      if (depth >= DEPTH) pressed();
    } else if (state === 'stand' && depth > 0) depth = Math.max(0, depth - dt * 0.06);
    way.lerp(wayGoal, k).normalize();
    rig.setNeedle(tmp.copy(tip).addScaledVector(way, -depth), way);
    if (!stripHeld) stripAt.lerp(stripGoal, k);
    if (exam.chosen && !exam.measured && !flowing && shown < EXAM.points.length) rig.holdStrip(id(), stripAt);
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

  const tags = Array.from({ length: 8 }, () => new THREE.Vector3());

  return {
    get shot() {
      return views.shot;
    },
    start() {
      running = true;
      rig.busy = true;
      clock = 0;
      views.look(figure());
      rig.setStand(null, 'hegu', 1);
      rig.holdStrip('hegu', stripAt);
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
      if (views.view === 'figure' || views.view === 'figureLow') views.look(figure());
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
          { label: `Point ${shown + 1} of 3`, value: `${p.name} ${p.zh} (${p.code})` },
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
      if (ready() && !stripHeld && !wrong && !exam.marked && (exam.toMeasure || !shown)) out.push({ id: 'landmark', position: toWorld(spot().tag, tags[3]), text: EXAM.points[shown].landmark });
      if (atLimb() && exam.marked) marks[id()].forEach((m, i) => out.push({ id: `spot${i}`, position: toWorld(tmp.copy(m).addScaledVector(spot().up, -0.024), tags[4 + i]), text: 'ABC'[i] }));
      // how far off the last needle was, on the side away from the point
      if (wrong && ready()) {
        const q = spot();
        const d = tags[3].copy(q.spot).sub(wrong.at).normalize();
        out.push({ id: 'off', position: toWorld(tmp.copy(wrong.at).addScaledVector(d, -0.022), tags[3]), text: `${inCun(wrong.cun)} this way` });
      }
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
      dots.forEach((d) => d.removeFromParent());
      arrow.dispose();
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
