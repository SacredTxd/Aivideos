// The reflex station. Part one, the ruler drop: the student taps the release clip to set it, the clip lets the
// ruler go after a wait that is different every time, and the student catches the ruler by tapping the model
// hand (the catch is taken on the press, not the release, so that no time is lost). The line on the fingers
// reads the distance fallen, and the card turns it into a time. Three catches, and the board takes the mean.
// Part two, the reflex arc: the student drags each of the three model neurones from the tray to its place
// (or taps it to try it in the first empty place), then drags the hot object to the fingertip (or taps it).
// The impulse is shown as a light, slowed down so that it can be followed; no time is given for the reflex.
// Nothing here is a slider: everything is taken hold of. Each hand action also has a button, and the panel
// keeps the buttons it is given at the start and only changes what they say.
// The model (body-reflex.model.ts) holds the rules and the numbers; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import type { ReflexRig, ReflexView } from '../../../world/exhibits/body/body-reflex';
import { fittedShot } from '../../arrows';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, StationSim } from '../types';
import { AUTO_CATCH, CATCHES, FALL_TIME, NEURONES, ReflexModel, fallCm, gapReason, refusal, type Neurone } from './body-reflex.model';

/** how fast a piece closes on the place it is going to */
const EASE = 14;
/** the wait before the clip lets go when the button catches for the student, s (the student's own wait is 1 to 3 s, at random) */
const AUTO_WAIT = 1;
/**
 * The light of the impulse, slowed down so that it can be followed: seconds along the sensory neurone, the
 * relay neurone and the motor neurone, and for the slower light up the spinal cord to the brain. These are
 * not the times of a real reflex.
 */
const SHOW = { sensory: 1.3, relay: 0.4, motor: 1.1, brain: 2.7 } as const;

type Drop = 'rest' | 'armed' | 'falling' | 'held' | 'missed';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as ReflexRig;
  const model = new ReflexModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.6);
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const toLocal = (ray: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };
  // The station's own clock: the time the world has run for, plus the little that has passed since the last
  // frame, so that a catch is timed to the press and not to the frame it lands in.
  let clock = 0;
  let lastFrame = performance.now();
  const now = (): number => clock + Math.min(0.05, Math.max(0, (performance.now() - lastFrame) / 1000));

  let running = false;
  let nudge = '';
  let note = '';
  let dirty = true;
  let wasSolved = false;
  let sinceDraw = 0;

  /* the ruler drop */
  let drop: Drop = 'rest';
  let auto = false;
  let dueAt = 0;
  let releasedAt = 0;
  let fallen = 0;
  let closed = 0;
  let shut = 0;

  /* the reflex arc: pieces 0 to 2 are the neurones, 3 is the hot object */
  const pieces = [0, 1, 2, 3].map((k) => {
    const [x, y] = rig.home(k);
    return { x, y, tx: x, ty: y };
  });
  let held: { k: number; x: number; y: number; moved: boolean } | null = null;
  /** the hot object is at the fingertip, or on its way there */
  let hotAt = false;
  let arriving = false;
  let fire: { t: number; missing: Neurone | null; pulled: boolean } | null = null;
  let impulse = -1;
  let toBrain = -1;
  let pain = false;
  let flex = 0;
  let flexTo = 0;

  const live = (): boolean => drop === 'armed' || drop === 'falling';

  /** Set the clip: it lets the ruler go after a wait. */
  const hang = (forMe: boolean) => {
    if (!running || live()) return;
    auto = forMe;
    drop = 'armed';
    fallen = 0;
    closed = 0;
    dueAt = now() + (forMe ? AUTO_WAIT : 1 + Math.random() * 2);
    note = 'Watch the ruler…';
    nudge = '';
    ctx.sound('click');
    dirty = true;
  };
  /** The hand closed t seconds after the ruler was let go. */
  const settle = (t: number) => {
    const result = model.record(t);
    drop = 'held';
    closed = 1;
    if (result === 'caught') {
      const c = model.catches[model.catches.length - 1];
      fallen = c.cm;
      note = `Caught at ${c.cm} cm`;
      nudge = '';
      ctx.sound(model.mean !== null ? 'ping' : 'thud');
    } else {
      fallen = Math.max(0, Math.round(fallCm(t)));
      note = 'Under 5 cm: not counted';
      nudge = 'The hand closed less than 0.10 s after the ruler was let go (under 5 cm). That is too quick to be a reaction to seeing it move: it was a guess, so it does not count. Set the clip again.';
      ctx.sound('wrong');
    }
    dirty = true;
  };
  /** Close the hand. */
  const grab = () => {
    if (!running) return;
    if (drop === 'armed') {
      drop = 'rest';
      model.tooSoon();
      closed = 0;
      note = 'Too soon: not counted';
      nudge = 'Too soon: the clip had not let the ruler go. A catch before the ruler falls does not count. Set the clip again and wait until you see the ruler move.';
      ctx.sound('wrong');
    } else if (drop === 'falling') settle(now() - releasedAt);
    else nudge = 'Set the clip first: tap the red clip at the top of the ruler. Then watch the ruler, and tap the hand the moment it falls.';
    dirty = true;
  };

  /** Lift a neurone into a place of the arc. */
  const put = (n: Neurone, at: Neurone) => {
    const k = NEURONES.indexOf(n);
    const result = model.place(n, at);
    if (result === 'ok') {
      nudge = '';
      ctx.sound(model.arcComplete ? 'ping' : 'pop');
    } else {
      [pieces[k].tx, pieces[k].ty] = rig.home(k);
      if (result === 'wrong') {
        nudge = refusal(n, at);
        ctx.sound('wrong');
      } else if (result === 'taken') nudge = `That place already has its neurone. The ${n} neurone goes in one of the places still drawn with a dashed line.`;
    }
    dirty = true;
  };
  const tryNext = (n: Neurone) => {
    if (!running || fire) return;
    const at = model.nextPlace;
    if (at && !model.placed[n]) put(n, at);
  };
  /** Bring the hot object to the fingertip, or take it away again. */
  const touch = () => {
    if (!running || fire || arriving) return;
    if (hotAt) {
      hotAt = false;
      [pieces[3].tx, pieces[3].ty] = rig.home(3);
      flexTo = 0;
      pain = false;
      nudge = '';
    } else {
      hotAt = true;
      arriving = true;
      [pieces[3].tx, pieces[3].ty] = rig.fingertip;
    }
    dirty = true;
  };

  hands.add({ object: rig.clip, hint: true, enabled: () => !live(), onTap: () => hang(false) });
  hands.add({ object: rig.hand, enabled: () => true, onGrab: grab });
  NEURONES.forEach((n, k) => {
    hands.add({
      object: rig.pieces[k],
      hint: true,
      enabled: () => !model.placed[n] && !fire,
      onGrab() {
        held = { k, x: pieces[k].x, y: pieces[k].y, moved: false };
      },
      onDrag(ray) {
        if (!held) return;
        const p = onPlane(toLocal(ray), rig.carry.point, rig.carry.normal, hit);
        if (!p) return;
        held.moved = true;
        held.x = THREE.MathUtils.clamp(p.x, rig.carry.minX, rig.carry.maxX);
        held.y = THREE.MathUtils.clamp(p.y, rig.carry.minY, rig.carry.maxY);
      },
      onRelease() {
        const h = held;
        held = null;
        if (!h || !h.moved) return;
        pieces[k].x = h.x;
        pieces[k].y = h.y;
        const at = rig.slotAt(h.x, h.y);
        if (at) put(n, at);
        else [pieces[k].tx, pieces[k].ty] = rig.home(k);
      },
      onTap: () => tryNext(n),
    });
  });
  hands.add({
    object: rig.hot,
    hint: true,
    enabled: () => !fire && !arriving,
    onGrab() {
      held = { k: 3, x: pieces[3].x, y: pieces[3].y, moved: false };
    },
    onDrag(ray) {
      if (!held) return;
      const p = onPlane(toLocal(ray), rig.carry.point, rig.carry.normal, hit);
      if (!p) return;
      held.moved = true;
      held.x = THREE.MathUtils.clamp(p.x, rig.carry.minX, rig.carry.maxX);
      held.y = THREE.MathUtils.clamp(p.y, rig.carry.minY, rig.carry.maxY);
    },
    onRelease() {
      const h = held;
      held = null;
      if (!h || !h.moved) return;
      pieces[3].x = h.x;
      pieces[3].y = h.y;
      const near = Math.hypot(h.x - rig.fingertip[0], h.y - rig.fingertip[1]) < 0.22;
      // let go at the fingertip it touches; let go anywhere else it goes back to the tray
      if (near !== hotAt) touch();
      else [pieces[3].tx, pieces[3].ty] = hotAt ? rig.fingertip : rig.home(3);
    },
    onTap: touch,
  });

  const view = (): ReflexView => ({ catches: model.catches, mean: model.mean, note, placed: model.placed, flex, impulse, toBrain, pain, hot: hotAt && !arriving });

  const task = (): string => {
    if (model.catches.length < CATCHES) return `Catch the ruler ${CATCHES} times: ${model.catches.length} so far.`;
    if (!model.arcComplete) return `Mean ${model.mean?.toFixed(2)} s. Now lift the 3 neurones into their places.`;
    if (!wasSolved) return 'The arc is complete. Bring the hot object to the fingertip.';
    return `Reflex beats your ${model.mean?.toFixed(2)} s catch: shorter pathway, and no decision by the brain.`;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      hands.start();
      dirty = true;
    },
    update(dt) {
      /* the ruler */
      clock += dt;
      lastFrame = performance.now();
      const t = clock;
      if (drop === 'armed' && t >= dueAt) {
        drop = 'falling';
        releasedAt = t;
      }
      if (drop === 'falling') {
        const since = t - releasedAt;
        if (auto && since >= AUTO_CATCH) settle(AUTO_CATCH);
        else if (since > FALL_TIME) {
          drop = 'missed';
          model.miss();
          note = 'Missed: not counted';
          nudge = `Missed: the whole ruler fell past the fingers in ${FALL_TIME.toFixed(2)} s. Set the clip and try again.`;
          ctx.sound('thud');
          dirty = true;
        } else fallen = fallCm(since);
      }
      if (drop === 'missed') fallen = Math.min(118, fallCm(t - releasedAt));
      rig.setRuler(fallen);
      shut += (closed - shut) * (ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 40));
      rig.setFingers(shut);

      /* the loose pieces */
      const ease = ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * EASE);
      for (const p of pieces) {
        p.x += (p.tx - p.x) * ease;
        p.y += (p.ty - p.y) * ease;
      }
      for (let k = 0; k < 4; k++) {
        const carried = held?.k === k && held.moved;
        const shown = k === 3 || !model.placed[NEURONES[k]];
        rig.setPiece(k, carried && held ? held.x : pieces[k].x, carried && held ? held.y : pieces[k].y, shown);
      }
      if (arriving && Math.hypot(pieces[3].tx - pieces[3].x, pieces[3].ty - pieces[3].y) < 0.01) {
        arriving = false;
        fire = { t: 0, missing: model.fire(), pulled: false };
        ctx.sound('hiss');
        nudge = '';
      }

      /* the impulse: a light along the neurones, as far as there are neurones to carry it */
      let moving = Math.abs(flexTo - flex) > 0.002;
      if (fire) {
        moving = true;
        fire.t += dt;
        const reach = fire.missing === 'sensory' ? 0 : fire.missing === 'relay' ? 1 : fire.missing === 'motor' ? 2 : 3;
        const s = fire.t;
        const along = s < SHOW.sensory ? s / SHOW.sensory : s < SHOW.sensory + SHOW.relay ? 1 + (s - SHOW.sensory) / SHOW.relay : 2 + (s - SHOW.sensory - SHOW.relay) / SHOW.motor;
        impulse = Math.min(reach, along);
        // once the impulse is in the spinal cord, a second light sets off for the brain
        toBrain = reach >= 1 && s >= SHOW.sensory ? Math.min(1, (s - SHOW.sensory) / SHOW.brain) : -1;
        if (reach === 3 && along >= 3 && !fire.pulled) {
          fire.pulled = true;
          flexTo = 1;
          ctx.sound('whoosh');
        }
        if (toBrain >= 1 && !pain) {
          pain = true;
          ctx.sound('bell');
        }
        const over = reach === 0 ? s > 0.9 : pain && (reach < 3 || flex > 0.98);
        if (over) {
          if (fire.missing) nudge = `${gapReason(fire.missing)} Take the hot object away, put the neurone in, and try again.`;
          fire = null;
          impulse = -1;
          toBrain = -1;
          dirty = true;
        }
      }
      flex += (flexTo - flex) * (ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 12));

      if (model.solved && !fire && pain && !wasSolved) {
        wasSolved = true;
        ctx.sound('right');
        dirty = true;
      }
      sinceDraw += dt;
      if (dirty || (moving && sinceDraw > 0.04)) {
        dirty = false;
        sinceDraw = 0;
        rig.draw(view());
      }
      hands.update(dt);
    },
    get solved() {
      return wasSolved;
    },
    hint() {
      if (nudge) return nudge;
      if (model.catches.length < CATCHES)
        return 'Tap the red clip to set it. It lets the ruler go after a wait that is different every time: watch the ruler, and tap the hand the moment it falls. The line on the fingers reads the distance fallen.';
      if (!model.arcComplete) return 'Drag each neurone from the tray to its place in the reflex arc, or tap it to try it in the first empty place. A neurone in the wrong place is turned away.';
      if (!wasSolved) return 'Drag the hot object to the fingertip, or tap it. On this board the impulse is slowed down so that you can follow it.';
      return 'Catching the ruler went by way of the brain, which had to decide. The reflex went through the spinal cord only: the brain was told afterwards.';
    },
    readout() {
      const last = model.catches[model.catches.length - 1];
      const n = model.catches.length;
      const ruler = drop === 'armed' ? 'Wait for it…' : model.mean !== null ? `Mean of ${CATCHES} catches: ${model.mean.toFixed(2)} s` : last ? `Catch ${n} of ${CATCHES}: ${last.cm} cm, ${last.s.toFixed(2)} s` : 'No catch yet';
      const arc = wasSolved ? 'Hand moved first, pain felt after' : model.arcComplete ? 'Complete: receptor to effector' : `${model.inPlace} of 3 neurones in place`;
      return [
        { label: 'Ruler drop', value: ruler },
        { label: 'Reflex arc', value: arc },
        { label: 'Your task', value: task(), tone: wasSolved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls(): SimControl[] {
      return [
        { id: 'ruler', label: live() ? 'Catch!' : 'Set clip', run: () => (live() ? grab() : hang(false)) },
        { id: 'auto', label: 'Auto catch', disabled: live(), run: () => hang(true) },
        ...NEURONES.map((n) => ({ id: n, label: n[0].toUpperCase() + n.slice(1), disabled: model.placed[n] || !!fire, run: () => tryNext(n) })),
        { id: 'touch', label: hotAt ? 'Take away' : 'Hot object', disabled: !!fire || arriving, run: touch },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      held = null;
      // the bay goes back to how it stands when nobody is using it
      rig.setRuler(0);
      rig.setFingers(0);
      for (let k = 0; k < 4; k++) rig.setPiece(k, rig.home(k)[0], rig.home(k)[1], true);
      rig.draw({ catches: [], mean: null, note: '', placed: { sensory: false, relay: false, motor: false }, flex: 0, impulse: -1, toBrain: -1, pain: false, hot: false });
    },
  };
}
