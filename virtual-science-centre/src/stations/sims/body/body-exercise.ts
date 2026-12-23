// The exercise station. The student first measures the resting pulse by tapping the green counter key once
// for every flash of the pulse light, for 15 s. Then they turn the crank by hand: gently for a while, then
// as fast as they can until the muscles are fatigued and the crank goes stiff. After each bout the machine
// times how long the pulse takes to come back to resting. Each hand action has a button that does the same:
// one counts the beats, one turns the crank gently, one sprints.
// The model (body-exercise.model.ts) holds the rules; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { TRACE, type ExerciseRig, type MonitorView } from '../../../world/exhibits/body/body-exercise';
import { EXERCISE } from '../../data/body/body-exercise';
import { fittedShot } from '../../arrows';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { ExerciseModel, PulseCount, RESTING_COUNT, beatsPerMinute } from './body-exercise.model';

/** turns per second of the crank when a button turns it */
const AUTO = { gentle: 0.6, sprint: 1.6 } as const;
const TURN = Math.PI * 2;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as ExerciseRig;
  const model = new ExerciseModel();
  const count = new PulseCount();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.6);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.axis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  const tmp = new THREE.Vector3();
  const tags = [new THREE.Vector3(), new THREE.Vector3()];

  let angle = 0;
  /** radians the hand has turned the crank since the last frame, and the smoothed pace in turns per second */
  let turned = 0;
  let pace = 0;
  let auto: 'gentle' | 'sprint' | null = null;
  /** the button is counting the beats */
  let autoCount = false;
  let holding = false;
  let warned = false;
  /** the pulse light: where the model heart is in its beat (0 to 1), and seconds the light stays lit */
  let phase = 0;
  let lit = 0;
  let keyDown = 0;
  const trace: number[] = [];
  let traced = 0;
  let nudge = '';
  let saidEnough = false;
  let lastMode = model.mode;
  let drawnAt = -1;
  let drawnLit = false;
  let clock = 0;
  let dirty = true;
  let running = false;
  let wasSolved = false;

  const view = (): MonitorView => ({
    counted: model.counted,
    counting: count.running,
    elapsed: count.elapsed,
    taps: count.taps,
    pulse: model.pulse,
    breathing: model.breathing,
    lactic: model.lactic,
    pace,
    level: model.level,
    mode: model.mode,
    beat: lit > 0,
    trace,
    minutes: model.minutes,
    gentleRecovery: model.gentleRecovery,
    sprintRecovery: model.sprintRecovery,
  });

  /* ---- the count of the resting pulse ---- */
  const tapKey = () => {
    if (!running) return;
    keyDown = 1;
    if (model.counted !== null) {
      nudge = 'The resting pulse is measured. Turn the crank now.';
      return;
    }
    autoCount = false;
    count.tap();
    ctx.sound('click');
    dirty = true;
  };
  const countForMe = () => {
    if (!running || model.counted !== null || count.running) return;
    // the button taps the key on every flash, starting with the next one
    autoCount = true;
    nudge = `Counting every flash of the pulse light for ${EXERCISE.countSeconds} s…`;
  };
  const endCount = () => {
    const beats = count.result ?? 0;
    autoCount = false;
    if (count.accepted) {
      model.setCount(beats);
      trace.length = 0;
      trace.push(model.pulse);
      const sensor = beats === RESTING_COUNT ? '' : ` The sensor counted ${RESTING_COUNT}, which is ${beatsPerMinute(RESTING_COUNT, EXERCISE.countSeconds)}.`;
      nudge = `${beats} beats in ${EXERCISE.countSeconds} s. ${beats} × 4 = ${beatsPerMinute(beats, EXERCISE.countSeconds)} beats per minute at rest.${sensor} Now turn the crank gently.`;
      ctx.sound('ping');
    } else {
      nudge = `You counted ${beats} beats, but the sensor counted ${RESTING_COUNT} in the same ${EXERCISE.countSeconds} s. Count again: tap once for every flash.`;
      ctx.sound('wrong');
    }
    dirty = true;
  };
  hands.add({ object: rig.grips.key, hint: true, enabled: () => model.counted === null, onTap: tapKey, onGrab: () => (holding = false) });

  /* ---- the crank ---- */
  const LOCKED = {
    count: 'Measure the resting pulse first: tap the green key once for every flash of the pulse light.',
    recovering: 'Rest now. The machine is timing how long the pulse takes to come back to resting.',
  } as const;
  hands.add({
    object: rig.grips.crank,
    hint: true,
    onGrab(ray) {
      holding = true;
      warned = false;
      auto = null;
      turner.grab(ray);
    },
    onDrag(ray) {
      if (!holding) return;
      const d = turner.drag(ray);
      const why = model.locked;
      if (why) {
        // before the count the crank is not switched on; when the muscles are fatigued it is stiff
        if (!warned) {
          nudge = model.fatigued && why === 'recovering' ? 'The muscles are fatigued: the crank has gone stiff. You must stop and rest.' : LOCKED[why];
          ctx.sound('wrong');
        }
        warned = true;
        return;
      }
      angle += d;
      turned += Math.abs(d);
    },
    onRelease() {
      holding = false;
    },
  });
  const crankForMe = (kind: 'gentle' | 'sprint') => {
    if (!running || model.locked) return;
    auto = kind;
    nudge = kind === 'gentle' ? 'Turning the crank gently. Watch the pulse and the breathing rate rise, and the lactic acid gauge.' : 'A sprint: the crank is turning as fast as it can. Watch the lactic acid gauge.';
  };

  const task = (): string => {
    switch (model.stage) {
      case 0:
        return count.running ? 'Keep counting: one tap for every flash of the pulse light.' : `Measure the resting pulse: tap the green key once for every flash, for ${EXERCISE.countSeconds} s.`;
      case 1:
        if (model.mode !== 'exercising') return 'Turn the crank by hand, gently and steadily, and watch the pulse.';
        if (model.level === 'sprint') return 'That is a sprint. Slow down: keep the pointer in the green, gentle, part of the bar.';
        return model.gentleEnough ? 'That is enough gentle exercise. Stop turning, and watch how long the pulse takes to recover.' : `Keep turning gently for ${EXERCISE.gentleMinutes} minutes of the machine's clock.`;
      case 2:
        return 'Rest. How long do the pulse and the breathing take to come back to resting? Is there any lactic acid?';
      case 3:
        if (model.mode === 'exercising' && model.level !== 'sprint') return 'Faster! Push the pointer into the red, sprint, part of the bar and keep it there.';
        return model.mode === 'exercising' ? 'Keep sprinting until the muscles are fatigued. Watch the lactic acid.' : 'Now a sprint: turn the crank as fast as you can until the muscles are fatigued.';
      case 4:
        return 'Rest. The pulse and the breathing stay high while extra oxygen removes the lactic acid: the oxygen debt.';
      default:
        return `Recovery took ${EXERCISE.gentleRecovery} min after gentle exercise and ${EXERCISE.sprintRecovery} min after the sprint: the pulse had further to fall, and there was lactic acid to remove.`;
    }
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      dirty = true;
    },
    update(dt) {
      clock += dt;
      /* the pulse light keeps real time, at the model pulse rate */
      lit = Math.max(0, lit - dt);
      keyDown = Math.max(0, keyDown - dt * 6);
      const ended = count.step(dt);
      phase += (dt * model.pulse) / 60;
      if (phase >= 1) {
        phase -= 1;
        lit = 0.14;
        if (model.counted === null) ctx.sound('tick');
        if (autoCount && !ended && model.counted === null && (!count.running || count.elapsed < EXERCISE.countSeconds - 0.2)) {
          keyDown = 1;
          count.tap();
          dirty = true;
        }
      }
      if (ended) endCount();

      /* the crank */
      if (auto) {
        if (model.locked || (auto === 'gentle' && model.gentleEnough && model.mode === 'exercising')) auto = null;
        else {
          angle -= AUTO[auto] * TURN * dt;
          turned += AUTO[auto] * TURN * dt;
        }
      }
      const raw = dt > 0 ? turned / TURN / dt : 0;
      turned = 0;
      pace += (raw - pace) * Math.min(1, dt / 0.3);
      if (pace < 0.01) pace = 0;
      model.step(dt, pace);

      /* what the machine says as things change */
      if (model.mode === 'exercising' && model.gentleEnough && model.lactic === 0 && !saidEnough) {
        saidEnough = true;
        nudge = `${EXERCISE.gentleMinutes} minutes of gentle exercise: pulse ${Math.round(model.pulse)}, breathing ${Math.round(model.breathing)}, no lactic acid. Respiration is aerobic. Stop turning now and watch the recovery.`;
        ctx.sound('ping');
      }
      if (model.mode !== lastMode) {
        if (model.mode === 'recovering') {
          pace = 0;
          auto = null;
          if (model.fatigued) {
            nudge = 'Fatigue! Lactic acid has built up in the muscles, and the crank has gone stiff. Rest, and watch the pulse, the breathing and the lactic acid.';
            ctx.sound('thud');
          } else nudge = 'Resting. The machine is timing how long the pulse takes to come back to resting.';
        } else if (model.mode === 'ready') {
          const took = Math.round(model.recoveryNeeded * 10) / 10;
          if (model.fatigued) nudge = `Back to the resting pulse after ${took} min. The pulse and the breathing stayed high while extra oxygen removed the lactic acid.`;
          else if (model.gentleRecovery !== null && saidEnough) nudge = `Back to the resting pulse after ${took} min, with no lactic acid to remove. Now try a sprint.`;
          else if (model.gentleRecovery === null) nudge = `Back to the resting pulse after ${took} min. That bout was too short or too fast to be the gentle test: turn gently for ${EXERCISE.gentleMinutes} minutes.`;
          else nudge = `Back to the resting pulse after ${took} min. For the sprint test, keep sprinting until the muscles are fatigued.`;
          ctx.sound('bell');
        } else saidEnough = false;
        lastMode = model.mode;
        dirty = true;
      }

      /* the chart: a point for every tenth of a minute of the machine's clock */
      if (model.counted !== null) {
        const due = Math.floor(model.minutes / (TRACE.minutes / (TRACE.points - 1)));
        while (traced < due) {
          traced += 1;
          trace.push(model.pulse);
          if (trace.length > TRACE.points) trace.shift();
        }
      }

      rig.setCrank(angle);
      rig.setKey(keyDown);
      rig.setLamp(lit > 0);
      // the monitor: when something changes, at each flash, and ten times a second while things move
      const busy = count.running || model.mode !== 'ready' || pace > 0;
      const frame = busy ? Math.floor(clock * 10) : -1;
      if (dirty || frame !== drawnAt || lit > 0 !== drawnLit) {
        drawnAt = frame;
        drawnLit = lit > 0;
        dirty = false;
        rig.draw(view());
      }
      if (model.solved && !wasSolved) {
        wasSolved = true;
        ctx.sound('right');
      }
      hands.update(dt);
    },
    get solved() {
      return wasSolved;
    },
    hint() {
      return nudge || 'The pulse light flashes once for every beat. Tap the green key for each flash; later, drag the crank round and round by its handle.';
    },
    readout(): SimReadout[] {
      const pulse = model.counted === null ? 'Not measured yet' : `${Math.round(model.pulse)} beats per minute · breathing ${Math.round(model.breathing)} breaths per minute`;
      const lactic = model.lactic <= 0 ? 'None: respiration is aerobic' : `${Math.round(model.lactic * 100)} % of the level that causes fatigue`;
      return [
        { label: 'Pulse and breathing (model)', value: pulse },
        { label: 'Lactic acid in the muscles', value: lactic },
        { label: 'Your task', value: task(), tone: wasSolved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls(): SimControl[] {
      const locked = model.locked !== null;
      return [
        { id: 'count', label: model.counted === null ? `Count the beats for me (${EXERCISE.countSeconds} s)` : 'Resting pulse measured', disabled: model.counted !== null || count.running || autoCount, run: countForMe },
        { id: 'gentle', label: 'Turn the crank gently', disabled: locked || auto !== null, run: () => crankForMe('gentle') },
        { id: 'sprint', label: 'Sprint: turn it as fast as it goes', disabled: locked || auto !== null, run: () => crankForMe('sprint') },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      if (model.counted === null && !count.running && !autoCount) {
        rig.keyAt(tmp);
        tmp.y += 0.2;
        out.push({ id: 'key', position: rig.toWorld(tmp, tags[0]), text: 'Tap me for every flash' });
      } else if (model.counted !== null && model.mode === 'ready' && !holding && !auto) {
        rig.crankAt(tmp);
        tmp.y += 0.3;
        out.push({ id: 'crank', position: rig.toWorld(tmp, tags[1]), text: 'Turn me', sub: model.gentleRecovery === null ? 'gently' : model.sprintRecovery === null ? 'as fast as you can' : undefined });
      } else if (model.mode === 'recovering' && model.fatigued) {
        rig.crankAt(tmp);
        tmp.y += 0.3;
        out.push({ id: 'crank', position: rig.toWorld(tmp, tags[1]), text: 'Stiff: muscles fatigued' });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      auto = null;
      autoCount = false;
      holding = false;
      rig.setLive(false);
      rig.reset();
    },
  };
}
