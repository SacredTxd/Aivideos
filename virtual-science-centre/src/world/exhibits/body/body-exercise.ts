// The exercise machine beside the left arm of the giant: a hand-crank machine (an arm ergometer) on a bench. On the left stand
// a pulse light, which flashes once for every beat of the model pulse, a wrist sensor on its pad and a green
// counter key. On the right is the crank, turned by hand. The board behind is the machine's monitor, one painted
// picture: the pulse rate, the breathing rate, a gauge of lactic acid in the muscles, the pace of the crank and
// a chart of pulse rate against time. Everything that moves is one mesh.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { EXERCISE } from '../../../stations/data/body/body-exercise';
import type { Level } from '../../../stations/sims/body/body-exercise.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { Movers, grip, makeScreen } from './body-enzymes';

const TOP = 0.99;
const BOARD = { w: 2.96, h: 1.42, y: 1.72, z: -0.605 } as const;
const LAMP = { x: -1.22, y: TOP + 0.25, z: -0.42 } as const;
const KEY = { x: -0.8, y: TOP + 0.07, z: -0.36 } as const;
const CRANK = { x: 0.98, y: TOP + 0.27, z: -0.3, r: 0.16 } as const;
const INK = '#14213a';
/** samples of the pulse on the chart, and the minutes of the machine's clock it spans */
export const TRACE = { points: 141, minutes: 14 } as const;
/** the pace bar runs from 0 to this many turns per second */
const PACE_FULL = 2;

export interface MonitorView {
  /** the accepted count of the resting pulse, or null while it has yet to be measured */
  counted: number | null;
  counting: boolean;
  elapsed: number;
  taps: number;
  pulse: number;
  breathing: number;
  /** lactic acid, 0 to 1 */
  lactic: number;
  pace: number;
  level: Level;
  mode: 'ready' | 'exercising' | 'recovering';
  /** the pulse light is lit */
  beat: boolean;
  /** the pulse at even steps of the machine's clock, the newest last; and the clock's reading at the newest */
  trace: number[];
  minutes: number;
  gentleRecovery: number | null;
  sprintRecovery: number | null;
}

export interface ExerciseRig {
  root: THREE.Object3D;
  grips: { crank: THREE.Object3D; key: THREE.Object3D };
  /** the middle of the crank, its axis (towards the visitor) and the direction of angle zero, in world space */
  axis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** places in the exhibit's own space */
  crankAt(out: THREE.Vector3): THREE.Vector3;
  keyAt(out: THREE.Vector3): THREE.Vector3;
  lampAt(out: THREE.Vector3): THREE.Vector3;
  setCrank(angle: number): void;
  /** the counter key, pressed down by 0 to 1 */
  setKey(down: number): void;
  setLamp(on: boolean): void;
  draw(view: MonitorView): void;
  /** everything back as it stands before anyone touches it */
  reset(): void;
  toWorld(local: THREE.Vector3, out: THREE.Vector3): THREE.Vector3;
  setLive(on: boolean): void;
}

export function build(kit: ExhibitKit): Exhibit<ExerciseRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.0, 0.95, 0.62, 0, 0.475, -0.54, 0x4a5a3c);
  kit.steel.box(3.06, 0.04, 0.68, 0, 0.97, -0.54, 0x2a2f38);
  kit.paint.box(3.0, 1.46, 0.06, 0, BOARD.y, -0.64, 0x1b2433);
  kit.colliders.push(boxCollider(0, 1.25, -0.54, 3.06, 2.5, 0.7));
  // the pulse light's post, the wrist sensor on its pad with its lead, and the counter key's base
  kit.steel.cyl(0.022, 0.03, 0.2, LAMP.x, TOP + 0.1, LAMP.z, 0x59626e, 8);
  kit.paint.box(0.26, 0.03, 0.16, -1.0, TOP + 0.015, -0.36, 0x2f7f86);
  kit.paint.box(0.13, 0.05, 0.1, -1.0, TOP + 0.055, -0.36, 0x2a2f38);
  kit.steel.beam([-1.06, TOP + 0.06, -0.38], [LAMP.x, TOP + 0.04, LAMP.z], 0.014, 0x2a2f38);
  kit.steel.cyl(0.09, 0.1, 0.05, KEY.x, TOP + 0.025, KEY.z, 0x59626e, 14);
  // the body of the crank machine
  kit.paint.box(0.42, 0.46, 0.26, CRANK.x, TOP + 0.23, -0.47, 0x2f3f55);
  kit.steel.box(0.5, 0.03, 0.34, CRANK.x, TOP + 0.015, -0.46, 0x59626e);

  /* ---- the monitor: one picture ---- */
  const screen = makeScreen(BOARD.w, BOARD.h, 1024);
  screen.mesh.position.set(0, BOARD.y, BOARD.z);
  object.add(screen.mesh);
  const g = screen.g;
  const W = screen.w;
  const H = screen.h;
  const px = (x: number): number => ((x + BOARD.w / 2) / BOARD.w) * W;
  const py = (y: number): number => ((BOARD.y + BOARD.h / 2 - y) / BOARD.h) * H;
  const PLOT = { x0: 400, x1: 1000, y0: 38, y1: 212, low: 60, high: 180 } as const;
  const plotY = (pulse: number): number => PLOT.y1 - ((pulse - PLOT.low) / (PLOT.high - PLOT.low)) * (PLOT.y1 - PLOT.y0);
  const draw = (v: MonitorView) => {
    g.fillStyle = '#f4efe6';
    g.fillRect(0, 0, W, H);
    g.textBaseline = 'middle';
    /* left: the readings */
    g.textAlign = 'left';
    g.fillStyle = INK;
    g.font = `800 17px ${FONT}`;
    g.fillText('PULSE', 20, 20);
    g.beginPath();
    g.arc(300, 62, 24, 0, Math.PI * 2);
    g.fillStyle = v.beat ? '#e8392f' : '#6d2a2a';
    g.fill();
    g.fillStyle = INK;
    g.font = `800 58px ${FONT}`;
    g.fillText(v.counted === null ? '?' : `${Math.round(v.pulse)}`, 20, 66);
    g.font = `700 15px ${BODY}`;
    g.fillText(v.counted === null ? 'beats per minute: count it' : 'beats per minute', 20, 104);
    g.font = `800 17px ${FONT}`;
    g.fillText('BREATHING', 20, 136);
    g.font = `800 34px ${FONT}`;
    g.fillText(`${Math.round(v.breathing)}`, 20, 166);
    g.font = `700 15px ${BODY}`;
    g.fillText('breaths per minute', 76, 170);
    // lactic acid in the muscles
    g.font = `800 15px ${FONT}`;
    g.fillText('LACTIC ACID IN THE MUSCLES', 20, 204, 300);
    g.fillStyle = '#e2ddd2';
    g.fillRect(20, 216, 300, 22);
    g.fillStyle = '#b5382d';
    g.fillRect(20, 216, 300 * Math.min(1, v.lactic), 22);
    g.fillStyle = INK;
    g.font = `700 13.5px ${BODY}`;
    g.fillText('none', 20, 250);
    g.textAlign = 'right';
    g.fillText('fatigue', 320, 250);
    // the pace of the crank
    g.textAlign = 'left';
    g.font = `800 15px ${FONT}`;
    g.fillText('CRANK', 20, 276);
    const zone = (from: number, to: number, colour: string, name: string) => {
      const x0 = 20 + (from / PACE_FULL) * 300;
      const x1 = 20 + (to / PACE_FULL) * 300;
      g.fillStyle = colour;
      g.fillRect(x0, 288, x1 - x0, 18);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.font = `800 13px ${FONT}`;
      if (name) g.fillText(name, (x0 + x1) / 2, 298);
    };
    zone(0, EXERCISE.gentlePace, '#9aa0aa', '');
    zone(EXERCISE.gentlePace, EXERCISE.sprintPace, '#2f7d4f', 'gentle');
    zone(EXERCISE.sprintPace, PACE_FULL, '#b5382d', 'sprint');
    const at = 20 + (Math.min(v.pace, PACE_FULL) / PACE_FULL) * 300;
    g.fillStyle = INK;
    g.beginPath();
    g.moveTo(at, 290);
    g.lineTo(at - 8, 276);
    g.lineTo(at + 8, 276);
    g.closePath();
    g.fill();

    /* right: the count of the resting pulse, then the chart of pulse rate against time */
    g.textAlign = 'left';
    g.fillStyle = INK;
    g.font = `800 17px ${FONT}`;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.roundRect(356, 32, 652, 204, 10);
    g.fill();
    g.fillStyle = INK;
    if (v.counted === null) {
      g.fillText(`RESTING PULSE: COUNT THE FLASHES FOR ${EXERCISE.countSeconds} s`, 356, 20, 640);
      g.textAlign = 'center';
      g.font = `800 21px ${FONT}`;
      g.fillText('Tap the green key once for every flash', 682, 66, 620);
      g.fillStyle = '#e2ddd2';
      g.fillRect(420, 92, 524, 18);
      g.fillStyle = '#0b6f8c';
      g.fillRect(420, 92, 524 * Math.min(1, v.elapsed / EXERCISE.countSeconds), 18);
      g.fillStyle = INK;
      g.font = `700 15px ${BODY}`;
      g.fillText(v.counting ? `${Math.max(0, Math.ceil(EXERCISE.countSeconds - v.elapsed))} s left` : 'The time starts with your first tap', 682, 128);
      g.font = `800 54px ${FONT}`;
      g.fillText(`${v.taps}`, 682, 178);
      g.font = `700 15px ${BODY}`;
      g.fillText('beats counted', 682, 216);
    } else {
      g.fillText('PULSE RATE AGAINST TIME', 356, 20);
      g.textAlign = 'right';
      g.font = `700 14px ${BODY}`;
      g.fillText(`the clock runs fast: 1 min every ${EXERCISE.secondsPerMinute} s`, 1006, 21);
      // the three levels
      g.font = `700 13px ${BODY}`;
      g.lineWidth = 1;
      for (const [pulse, name] of [[EXERCISE.rest, 'resting'], [EXERCISE.gentle, 'gentle'], [EXERCISE.sprint, 'sprint']] as const) {
        const y = plotY(pulse);
        g.strokeStyle = '#b9b2a4';
        g.setLineDash([5, 4]);
        g.beginPath();
        g.moveTo(PLOT.x0, y);
        g.lineTo(PLOT.x1, y);
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = INK;
        g.textAlign = 'right';
        g.fillText(`${pulse}`, PLOT.x0 - 6, y);
        g.textAlign = 'left';
        g.fillStyle = '#7a6a58';
        g.fillText(name, PLOT.x0 + 4, y - 9);
      }
      // minutes along the bottom: the chart's right edge is now
      const perMinute = (PLOT.x1 - PLOT.x0) / TRACE.minutes;
      const first = Math.max(0, v.minutes - TRACE.minutes);
      g.fillStyle = INK;
      g.textAlign = 'center';
      for (let m = Math.ceil(first / 2) * 2; m <= first + TRACE.minutes; m += 2) {
        const x = PLOT.x0 + (m - first) * perMinute;
        g.fillRect(x - 0.5, PLOT.y1, 1, 5);
        g.fillText(`${m}`, x, PLOT.y1 + 14);
      }
      g.textAlign = 'right';
      g.fillText('min', PLOT.x0 - 6, PLOT.y1 + 14);
      g.fillRect(PLOT.x0, PLOT.y1, PLOT.x1 - PLOT.x0, 1.5);
      // the trace
      const n = v.trace.length;
      if (n > 1) {
        const step = (PLOT.x1 - PLOT.x0) / (TRACE.points - 1);
        const start = v.minutes < TRACE.minutes ? PLOT.x0 : PLOT.x1 - (n - 1) * step;
        g.strokeStyle = '#b5382d';
        g.lineWidth = 3;
        g.lineJoin = 'round';
        g.beginPath();
        for (let i = 0; i < n; i++) {
          const x = start + i * step;
          if (i === 0) g.moveTo(x, plotY(v.trace[i]));
          else g.lineTo(x, plotY(v.trace[i]));
        }
        g.stroke();
      }
      g.textAlign = 'right';
      g.fillStyle = '#5b6474';
      g.fillText(`resting pulse: ${v.counted} beats in ${EXERCISE.countSeconds} s × 4 = ${v.counted * 4} per minute`, PLOT.x1, PLOT.y0 + 6);
    }
    // what was measured, and the two kinds of respiration
    const mins = (m: number | null): string => (m === null ? '–' : `${Math.round(m * 10) / 10} min`);
    g.textAlign = 'left';
    g.fillStyle = INK;
    g.font = `800 15.5px ${FONT}`;
    g.fillText(`BACK TO THE RESTING PULSE:  after gentle exercise ${mins(v.gentleRecovery)}  ·  after a sprint ${mins(v.sprintRecovery)}`, 356, 254, 652);
    const working = v.mode === 'exercising';
    g.font = `${working ? 800 : 600} 14.5px ${BODY}`;
    g.fillStyle = working ? '#2f7d4f' : INK;
    g.fillText('Aerobic respiration: glucose + oxygen → carbon dioxide + water (large amount of energy)', 356, 278, 652);
    const anaerobic = working && v.level === 'sprint';
    g.font = `${anaerobic ? 800 : 600} 14.5px ${BODY}`;
    g.fillStyle = anaerobic ? '#b5382d' : v.lactic > 0 ? INK : '#7a8290';
    g.fillText('Anaerobic respiration in muscles: glucose → lactic acid (small amount of energy)', 356, 300, 652);
    g.font = `600 13.5px ${BODY}`;
    g.fillStyle = '#5b6474';
    g.fillText('A model: its pulse rates, breathing rates and times are model values. The pulse light keeps real time.', 356, 322, 652);
    // names for the two things on the bench
    g.textAlign = 'center';
    g.font = `700 14px ${BODY}`;
    g.fillStyle = INK;
    g.fillText('pulse light', Math.max(px(LAMP.x * 1.06), 44), py(1.43));
    g.fillText('counter key', px(KEY.x * 1.06), py(1.34));
    screen.refresh();
  };

  /* ---- everything that moves: one mesh ---- */
  const movers = new Movers();
  const crankPart = movers.add([
    [new THREE.CylinderGeometry(CRANK.r, CRANK.r, 0.03, 24).rotateX(Math.PI / 2), 0x3f4854],
    [new THREE.BoxGeometry(CRANK.r * 1.9, 0.045, 0.02).translate(0, 0, 0.025), 0xe9edf0],
    [new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12).rotateX(Math.PI / 2).translate(0, 0, 0.04), 0x2a2f38],
    [new THREE.CylinderGeometry(0.025, 0.025, 0.13, 12).rotateX(Math.PI / 2).translate(CRANK.r * 0.84, 0, 0.095), 0xe08a1e],
    [new THREE.CylinderGeometry(0.025, 0.025, 0.13, 12).rotateX(Math.PI / 2).translate(-CRANK.r * 0.84, 0, 0.095), 0xe08a1e],
  ]);
  const keyPart = movers.add([[new THREE.CylinderGeometry(0.07, 0.07, 0.05, 16), 0x2f9e62]]);
  const lampOff = movers.add([[new THREE.SphereGeometry(0.055, 12, 8), 0x6d2a2a]]);
  const lampOn = movers.add([[new THREE.SphereGeometry(0.066, 12, 8), 0xff5a4a]]);
  const moving = movers.build();
  object.add(moving);

  /* ---- grips: unseen boxes for the hand to find ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grips = { crank: grip(unseen, 0.42, 0.42, 0.2), key: grip(unseen, 0.22, 0.16, 0.22) };
  grips.crank.position.set(CRANK.x, CRANK.y, CRANK.z + 0.06);
  grips.key.position.set(KEY.x, KEY.y, KEY.z);
  object.add(grips.crank, grips.key);
  // an unseen marker on the crank's axle: its own z is the axis and its x is angle zero
  const axle = new THREE.Object3D();
  axle.position.set(CRANK.x, CRANK.y, CRANK.z);
  object.add(axle);

  const rig: ExerciseRig = {
    root: object,
    grips,
    axis(centre, axis, zero) {
      axle.updateWorldMatrix(true, false);
      centre.setFromMatrixPosition(axle.matrixWorld);
      axis.setFromMatrixColumn(axle.matrixWorld, 2).normalize();
      zero.setFromMatrixColumn(axle.matrixWorld, 0).normalize();
    },
    crankAt: (out) => out.set(CRANK.x, CRANK.y, CRANK.z),
    keyAt: (out) => out.set(KEY.x, KEY.y, KEY.z),
    lampAt: (out) => out.set(LAMP.x, LAMP.y, LAMP.z),
    setCrank: (angle) => movers.place(crankPart, CRANK.x, CRANK.y, CRANK.z, angle),
    setKey: (down) => movers.place(keyPart, KEY.x, KEY.y - down * 0.022, KEY.z),
    setLamp(on) {
      movers.place(lampOn, LAMP.x, LAMP.y, LAMP.z, 0, on ? 1 : 0);
      movers.place(lampOff, LAMP.x, LAMP.y, LAMP.z, 0, on ? 0 : 1);
    },
    draw,
    reset: () => rest(),
    toWorld(local, out) {
      object.updateWorldMatrix(true, false);
      return out.copy(local).applyMatrix4(object.matrixWorld);
    },
    setLive: (on) => movers.setGlow(on),
  };

  function rest(): void {
    rig.setCrank(0);
    rig.setKey(0);
    rig.setLamp(false);
    draw({ counted: null, counting: false, elapsed: 0, taps: 0, pulse: EXERCISE.rest, breathing: EXERCISE.breathing.rest, lactic: 0, pace: 0, level: 'rest', mode: 'ready', beat: false, trace: [], minutes: 0, gentleRecovery: null, sprintRecovery: null });
  }
  rest();

  return {
    object,
    rig,
    // the game slides the picture up so that the target sits in the middle of the space above the panel
    shot: { position: [0, 1.6, 3.0], target: [0, 1.6, -0.5], fov: 58 },
    dispose() {
      movers.dispose();
      screen.dispose();
      unseen.dispose();
      grips.crank.geometry.dispose();
      grips.key.geometry.dispose();
    },
  };
}
