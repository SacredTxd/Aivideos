// Lift-off station: the student pushes the thrust lever on the launch control head (drag its knob up the
// arc, or use the buttons or the arrow keys) and the hall's own rocket answers. Below its weight nothing
// moves; above it the rocket climbs, the head tilts to follow it, and the screen plots acceleration against
// time. The model (rocket-lift-off.model.ts) holds the physics; this file reads the hand, flies the rocket
// and draws the forces.
import * as THREE from 'three';
import type { CameraShot } from '../../../core/types';
import { HALF_WIDTH, HEAD_REACH, REST_PITCH, type LiftOffRig } from '../../../world/exhibits/rocket/rocket-lift-off';
import { ARROW, ForceArrow } from '../../arrows';
import { LIFT_OFF } from '../../data/rocket/rocket-lift-off';
import { angleAbout, Hands } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { LiftOffModel } from './rocket-lift-off.model';

/** metres of arrow for each newton */
const ARROW_SCALE = 0.8 / 1_000_000;
/** the arrows are drawn this many times the size of a bench-top arrow, to be seen across the pad */
const ARROW_SIZE = 11;
const MAX_PITCH = 1.42;

/** 5000000 -> "5 000 000", with spaces that do not break */
export const spaced = (n: number): string => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as LiftOffRig;
  const launcher = rig.launcher;
  const model = new LiftOffModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const layer = new THREE.Group();
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  const eye = rig.eye(new THREE.Vector3());
  const right = rig.right(new THREE.Vector3());
  const dir = new THREE.Vector3();
  const at = new THREE.Vector3();
  const mark = new THREE.Vector3();
  // how far away the rocket is while it stands on its table, and how upright it looks from here
  const restDistance = launcher.point(2, at).sub(new THREE.Vector3(0, launcher.height, 0)).distanceTo(eye);
  const UP = new THREE.Vector3(0, 1, 0);
  const sight = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const down = new THREE.Vector3(0, -1, 0);
  const tag = { thrust: new THREE.Vector3(), weight: new THREE.Vector3(), resultant: new THREE.Vector3(), support: new THREE.Vector3() };
  // one shot object, moved as the head tilts: the camera keeps reading it
  const shot: CameraShot = { position: eye.clone(), target: eye.clone().addScaledVector(rig.aim(REST_PITCH, dir), 10), fov: 60 };
  let arrows: { thrust: ForceArrow; weight: ForceArrow; resultant: ForceArrow; support: ForceArrow } | null = null;
  let running = false;
  /** true while the rocket is away or coming home and a new launch must wait */
  let waiting = false;
  let pitch = REST_PITCH;
  let drawn = -1;
  let graphClock = 0;
  let wasLifted = false;
  const points = new Float32Array(4000);

  const setThrust = (n: number) => {
    if (waiting) return;
    const before = model.thrust;
    model.setThrust(n);
    if (model.thrust !== before) ctx.sound('tick');
  };
  const recall = () => {
    if (waiting) return;
    launcher.release();
    waiting = true;
    model.thrust = 0;
    ctx.sound('click');
  };

  hands.add({
    object: rig.lever,
    hint: true,
    enabled: () => !waiting,
    onDrag(ray) {
      rig.leverFrame(centre, axis, zero);
      const a = angleAbout(ray, centre, axis, zero);
      if (a === null) return;
      const [from, to] = rig.leverRange;
      setThrust(((a - from) / (to - from)) * LIFT_OFF.fullThrust);
    },
  });

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowRight' || e.code === 'KeyD') setThrust(model.thrust + LIFT_OFF.thrustStep);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'ArrowLeft' || e.code === 'KeyA') setThrust(model.thrust - LIFT_OFF.thrustStep);
    else return;
    e.preventDefault();
  };

  const graph = (force = false) => {
    const n = Math.min(model.samples.length, points.length / 2);
    if (!force && n === drawn) return;
    drawn = n;
    for (let i = 0; i < n; i++) {
      points[i * 2] = model.samples[i].t;
      points[i * 2 + 1] = model.samples[i].a;
    }
    const note = waiting ? (launcher.home ? '' : 'Flying back to the pad') : model.spent ? 'Fuel used up' : model.lifted ? `${model.acceleration.toFixed(1)} m/s²` : '';
    rig.drawGraph(points, n, LIFT_OFF.goal, note);
  };

  const goalTile = () =>
    model.solved
      ? { label: 'Goal', value: `Reached ${LIFT_OFF.goal} m/s² in flight`, tone: 'ok' as const }
      : { label: 'Goal', value: `${LIFT_OFF.goal} m/s² in flight` };

  return {
    get shot() {
      // wide enough to keep the screen and the lever in view on a narrow window
      const fit = THREE.MathUtils.radToDeg(2 * Math.atan(HALF_WIDTH / (HEAD_REACH * ctx.camera.aspect)));
      shot.fov = Math.min(86, Math.max(60, fit));
      return shot;
    },
    start() {
      running = true;
      model.reset();
      waiting = !launcher.home;
      arrows = { thrust: new ForceArrow(ARROW.push), weight: new ForceArrow(ARROW.weight), resultant: new ForceArrow(ARROW.plain), support: new ForceArrow(ARROW.pressure) };
      for (const a of Object.values(arrows)) {
        a.object.scale.setScalar(ARROW_SIZE);
        // the arrows follow the rocket into the haze: they keep their colours there
        a.object.traverse((o) => {
          const material = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
          if (material) material.fog = false;
        });
        layer.add(a.object);
      }
      ctx.world.dynamic.add(layer);
      rig.setHighlight(true);
      hands.start();
      addEventListener('keydown', onKey);
      graph(true);
    },
    update(dt) {
      if (waiting) {
        // the rocket is flying itself home; a full one is ready the moment it is back on its table
        if (launcher.home) {
          waiting = false;
          model.reset();
          wasLifted = false;
          graph(true);
        }
      } else {
        model.step(dt);
        launcher.fly(model.height, model.push / LIFT_OFF.fullThrust);
        if (model.lifted && !wasLifted) ctx.sound('whoosh');
        wasLifted = model.lifted;
        if (model.spent) {
          // the fuel is used up: the flight is over and the rocket comes home
          launcher.release();
          waiting = true;
          graph(true);
        }
      }
      rig.setLever(model.thrust / LIFT_OFF.fullThrust);

      /* the head and the camera follow the rocket's engines */
      launcher.point(2, at);
      const flat = Math.hypot(at.x - eye.x, at.z - eye.z);
      const want = Math.min(MAX_PITCH, Math.max(0.05, Math.atan2(at.y - eye.y, flat)));
      pitch += (want - pitch) * (1 - Math.exp(-dt * (ctx.reducedMotion ? 30 : 3.2)));
      rig.setPitch(pitch);
      shot.target.copy(eye).addScaledVector(rig.aim(pitch, dir), 10);

      /*
       * Force arrows, drawn beside the rocket: thrust upwards from the engines' side, weight downwards, and
       * the resultant force. All three share one scale, so their lengths can be compared. As the rocket
       * climbs away the whole diagram is drawn larger, so that it looks the same size from the deck. It is
       * also kept facing the deck, as a flat diagram: its "upwards" is the upward direction as seen from
       * here, so the arrows still read up and down the picture when the rocket is almost overhead.
       */
      if (arrows) {
        const flying = !waiting;
        launcher.point(2, at);
        const away = at.distanceTo(eye);
        const k = Math.max(1, away / restDistance);
        sight.copy(at).sub(eye).divideScalar(away);
        up.copy(UP).addScaledVector(sight, -sight.y).normalize();
        down.copy(up).negate();
        const size = ARROW_SIZE * k;
        const t = flying ? model.push * ARROW_SCALE * k : 0;
        const w = flying ? model.weight * ARROW_SCALE * k : 0;
        const r = flying ? model.resultant * ARROW_SCALE * k : 0;
        for (const a of Object.values(arrows)) a.object.scale.setScalar(size);
        mark.copy(at).addScaledVector(right, 4.3 * k).addScaledVector(up, -2.5 * k);
        arrows.thrust.set(mark, up, t / size);
        tag.thrust.copy(mark).addScaledVector(up, t + 0.7 * k);
        mark.copy(at).addScaledVector(right, -4.3 * k).addScaledVector(up, 3.5 * k);
        arrows.weight.set(mark, down, w / size);
        tag.weight.copy(mark).addScaledVector(up, 1.1 * k);
        mark.copy(at).addScaledVector(right, 7.4 * k).addScaledVector(up, (r >= 0 ? -2.5 : 0.5) * k);
        arrows.resultant.set(mark, r >= 0 ? up : down, Math.abs(r) / size);
        // its tag hangs under the arrow's lower end, clear of the thrust arrow's tag at the top
        tag.resultant.copy(mark).addScaledVector(up, Math.min(0, r) - 2 * k);
        // while the rocket stands on its table, the table's upward support force takes the same place: it
        // makes up what the thrust lacks, which is why the resultant force is zero there
        const s = flying ? model.support * ARROW_SCALE * k : 0;
        mark.copy(at).addScaledVector(right, 7.4 * k).addScaledVector(up, -2.5 * k);
        arrows.support.set(mark, up, s / size);
        tag.support.copy(mark).addScaledVector(up, -2 * k);
      }

      graphClock += dt;
      if (graphClock > 0.2) {
        graphClock = 0;
        graph(model.lifted && !waiting);
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag the red knob up its arc, or use the buttons or the arrow keys. Watch the forces as the fuel burns.';
    },
    readout() {
      if (waiting && !launcher.home) {
        return [
          { label: 'Rocket', value: 'Flying back to its launch table' },
          goalTile(),
        ];
      }
      const r = model.resultant;
      return [
        { label: 'Thrust (upwards)', value: `${spaced(model.push)} N` },
        { label: 'Mass', value: `${spaced(model.mass)} kg` },
        { label: 'Weight (downwards)', value: `${spaced(model.weight)} N` },
        { label: 'Resultant force', value: Math.abs(r) < 0.5 ? '0 N' : `${spaced(Math.abs(r))} N ${r > 0 ? 'upwards' : 'downwards'}` },
        { label: 'Acceleration', value: `${model.acceleration.toFixed(1)} m/s²` },
        goalTile(),
      ];
    },
    controls() {
      return [
        { id: 'less', label: 'Less thrust', disabled: waiting || model.thrust <= 0, run: () => setThrust(model.thrust - LIFT_OFF.thrustStep) },
        { id: 'more', label: 'More thrust', disabled: waiting || model.thrust >= LIFT_OFF.fullThrust, run: () => setThrust(model.thrust + LIFT_OFF.thrustStep) },
        { id: 'recall', label: 'Bring the rocket back', disabled: waiting || (!model.lifted && model.thrust === 0 && model.mass === LIFT_OFF.mass), run: recall },
      ];
    },
    labels(): SimLabel[] {
      if (!running || waiting) return [];
      const out: SimLabel[] = [{ id: 'weight', position: tag.weight, text: 'Weight', sub: `${spaced(model.weight)} N` }];
      if (model.push > 0) out.push({ id: 'thrust', position: tag.thrust, text: 'Thrust', sub: `${spaced(model.push)} N` });
      if (Math.abs(model.resultant) > 0.5) out.push({ id: 'resultant', position: tag.resultant, text: 'Resultant force', sub: `${spaced(Math.abs(model.resultant))} N` });
      else if (model.support > 0.5) out.push({ id: 'support', position: tag.support, text: 'Support from the table', sub: `${spaced(model.support)} N` });
      return out;
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      if (arrows) for (const a of Object.values(arrows)) a.dispose();
      arrows = null;
      layer.removeFromParent();
      rig.setHighlight(false);
      rig.setLever(0);
      // the view comes back down to the pad, and the rocket flies itself back to its table while the
      // student reads on
      pitch = REST_PITCH;
      rig.setPitch(pitch);
      shot.target.copy(eye).addScaledVector(rig.aim(pitch, dir), 10);
      launcher.release();
    },
  };
}
