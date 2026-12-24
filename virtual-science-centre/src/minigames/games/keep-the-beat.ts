// Keep the beat: the student squeezes the ventricles of the big heart by hand, with a tap on the heart itself, each
// time a mark on the pulse trace reaches the gold line. The pulse starts at rest, quickens for a sprint and slows
// again. The model (keep-the-beat.model.ts) holds the beats and the points; the heart is the one in the hall
// (HeartBeat in src/world/body/play.ts), which waits for the student while the game runs.
import * as THREE from 'three';
import { clamp, rng, smooth, TAU } from '../../core/math';
import type { CameraShot } from '../../core/types';
import { Hands } from '../../stations/hands';
import { BRIGHT, DARK, redCell } from '../../world/body/coaster/crowd';
import { HEART_RIG } from '../../world/body/index';
import { east, north } from '../../world/body/layout';
import { HEART_AT, RESTING, type HeartBeat } from '../../world/body/play';
import { h } from '../../ui/dom';
import type { MiniFactory, MiniHud } from '../types';
import { BeatGame, LONG, partAt, pulseShape, rateAt, type Call, type Part } from './keep-the-beat.model';
import './keep-the-beat.css';

/** seconds of the trace to the left and to the right of the gold line */
const PAST = 1.3;
const AHEAD = 2.9;
/** seconds for the last line to be read */
const END = 6.5;

const PARTS: Record<Part, string> = { rest: 'At rest', faster: 'Starting to sprint', sprint: 'Sprinting', slower: 'Slowing down' };
const TASKS: Record<Part, string> = {
  rest: 'Squeeze the heart each time a mark reaches the gold line.',
  faster: 'The sprint begins. The marks come closer together, so squeeze faster.',
  sprint: 'Full sprint. Keep up with the marks.',
  slower: 'The sprint is over. The heart slows down again.',
};
const CALLS: Record<Call, string> = { on: 'On the beat', early: 'Early', late: 'Late', missed: 'Missed', extra: 'Extra squeeze' };
export const WHY = 'In a sprint the muscles respire faster. They need more oxygen and glucose, and more carbon dioxide has to be taken away. So the heart beats faster.';

const INK = '#1c2230';
const GOLD = '#c98a00';
const OK = '#1c7c54';
const WARN = '#b3341f';

/** The strip with the pulse trace. The trace runs from right to left, and the gold line is now. */
class Trace {
  readonly el: HTMLElement;
  private readonly canvas = h('canvas', { attrs: { 'aria-hidden': 'true' } });
  private readonly g = this.canvas.getContext('2d')!;
  constructor() {
    this.el = h('figure', { class: 'kb-trace' }, this.canvas);
  }
  draw(game: BeatGame, running: boolean): void {
    const { canvas, g } = this;
    const [w, hi] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !hi) return;
    const px = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * px) || canvas.height !== Math.round(hi * px)) {
      canvas.width = Math.round(w * px);
      canvas.height = Math.round(hi * px);
    }
    g.setTransform(px, 0, 0, px, 0, 0);
    g.clearRect(0, 0, w, hi);
    const scale = w / (PAST + AHEAD);
    const x = (t: number): number => (t - game.t + PAST) * scale;
    const now = PAST * scale;
    const base = hi * 0.86;
    const top = hi * 0.42;
    const r = clamp(hi * 0.105, 7, 11);
    // the paper of a monitor
    g.strokeStyle = 'rgba(28,34,48,0.09)';
    g.lineWidth = 1;
    g.beginPath();
    for (let t = Math.ceil((game.t - PAST) * 5) / 5; t < game.t + AHEAD; t += 0.2) {
      g.moveTo(x(t), 0);
      g.lineTo(x(t), hi);
    }
    for (let y = base; y > 0; y -= hi / 6) {
      g.moveTo(0, y);
      g.lineTo(w, y);
    }
    g.stroke();
    // the pulse: dark where it has been, pale where it is still to come. A missed beat leaves no pulse
    const seen = game.marks.filter((m) => m.at > game.t - PAST - 1 && m.at < game.t + AHEAD + 0.5);
    const line = (from: number, to: number, height: (at: number) => number, colour: string, wide: number): void => {
      g.strokeStyle = colour;
      g.lineWidth = wide;
      g.lineJoin = 'round';
      g.beginPath();
      for (let p = from; p <= to; p += 2) {
        const y = base - (base - top) * height((p / scale) - PAST + game.t);
        if (p === from) g.moveTo(p, y);
        else g.lineTo(p, y);
      }
      g.stroke();
    };
    const pulse = (list: number[]) => (t: number) => list.reduce((n, at) => Math.max(n, pulseShape(t - at)), 0);
    line(now, w, pulse(seen.filter((m) => !m.call).map((m) => m.at)), 'rgba(179,52,31,0.32)', 2.5);
    line(0, now, pulse(game.squeezes.filter((s) => s.at > game.t - PAST - 1).map((s) => s.at)), WARN, 3);
    // the gold line
    g.fillStyle = 'rgba(255,196,40,0.28)';
    g.fillRect(now - 0.05 * scale, 0, 0.1 * scale, hi);
    g.fillStyle = GOLD;
    g.fillRect(now - 2, 0, 4, hi);
    // the marks, on a rail over the trace: a disc to come, a tick on the beat, a ring early or late, a cross when missed
    const rail = hi * 0.2;
    for (const m of seen) {
      const at = x(m.at);
      g.beginPath();
      g.arc(at, rail, r, 0, Math.PI * 2);
      g.lineWidth = 2.5;
      if (!m.call) {
        g.fillStyle = INK;
        g.fill();
      } else if (m.call === 'on') {
        g.fillStyle = OK;
        g.fill();
        g.strokeStyle = '#fff';
        g.beginPath();
        g.moveTo(at - r * 0.45, rail);
        g.lineTo(at - r * 0.1, rail + r * 0.38);
        g.lineTo(at + r * 0.5, rail - r * 0.4);
        g.stroke();
      } else if (m.call === 'missed') {
        g.strokeStyle = WARN;
        g.beginPath();
        for (const k of [-1, 1]) {
          g.moveTo(at - r * 0.6, rail - r * 0.6 * k);
          g.lineTo(at + r * 0.6, rail + r * 0.6 * k);
        }
        g.stroke();
      } else {
        g.fillStyle = '#fff';
        g.fill();
        g.strokeStyle = GOLD;
        g.stroke();
      }
    }
    const said = game.last;
    if (running && said && game.t - said.at < 0.7) {
      g.font = `800 ${Math.round(clamp(hi * 0.17, 13, 17))}px "Baloo 2", system-ui, sans-serif`;
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      const text = CALLS[said.call];
      const wide = g.measureText(text).width;
      g.fillStyle = 'rgba(255,255,255,0.92)';
      g.fillRect(now + 8, hi * 0.56 - 11, wide + 10, 22);
      g.fillStyle = said.call === 'on' ? OK : said.call === 'missed' || said.call === 'extra' ? WARN : '#7a5400';
      g.fillText(text, now + 13, hi * 0.57);
    }
  }
}

type Spot = [b: number, y: number, v: number];
/** each side of the heart: a room that fills, the valve, the ventricle, and the way out of it */
const SIDES: { colour: THREE.Color; atrium: Spot; wide: number; valve: Spot; ventricle: Spot; room: number; out: Spot }[] = [
  { colour: DARK, atrium: [3.1, 0.95, 72.4], wide: 0.9, valve: [3.1, 1.0, 75.1], ventricle: [3.1, 0.95, 77.8], room: 0.85, out: [4.7, 1.1, 76.6] },
  { colour: BRIGHT, atrium: [8.3, 0.95, 72.5], wide: 0.9, valve: [7.7, 1.0, 75.1], ventricle: [8.6, 0.95, 77.7], room: 1.1, out: [10.2, 1.2, 80.9] },
];
const EACH = 26;

/**
 * Red blood cells in the open heart. With every squeeze those in the ventricles are pushed out through the arteries, and
 * then those in the atria come through the valves and fill the ventricles again. Half of them leave with one beat and
 * the other half with the next.
 */
class Flow {
  readonly mesh: THREE.InstancedMesh;
  private readonly cells: { side: (typeof SIDES)[number]; set: number; a: THREE.Vector3; b: THREE.Vector3; valve: THREE.Vector3; out: THREE.Vector3; late: number; spin: THREE.Euler; turn: number }[] = [];
  private readonly dummy = new THREE.Object3D();

  constructor(calm: boolean) {
    const r = rng(7);
    const near = (p: Spot, wide: number): THREE.Vector3 => {
      const [a, d] = [r() * TAU, Math.sqrt(r()) * wide];
      return new THREE.Vector3(east(p[0] + Math.cos(a) * d), p[1] + (r() - 0.5) * 0.9, north(p[2] + Math.sin(a) * d));
    };
    for (const side of SIDES)
      for (let i = 0; i < EACH; i++)
        this.cells.push({ side, set: i % 2, a: near(side.atrium, side.wide), b: near(side.ventricle, side.room), valve: near(side.valve, 0.45), out: near(side.out, 0.2), late: r() * 0.08, spin: new THREE.Euler(r() * TAU, r() * TAU, r() * TAU), turn: calm ? 0 : 0.5 + r() });
    this.mesh = new THREE.InstancedMesh(redCell(14), new THREE.MeshStandardMaterial({ roughness: 0.38 }), this.cells.length);
    this.mesh.name = 'keep-the-beat-blood';
    this.mesh.frustumCulled = false;
    this.cells.forEach((c, i) => this.mesh.setColorAt(i, c.side.colour));
  }

  /** `beat`: how many squeezes there have been; `s`: seconds since the last, stretched so that a beat takes 0.8 */
  update(beat: number, s: number, t: number): void {
    const d = this.dummy;
    this.cells.forEach((c, i) => {
      let size = 1;
      if ((beat + c.set) % 2) {
        // out through the artery, and after that a new one waits in the atrium
        const k = smooth(0.02 + c.late, 0.2 + c.late, s);
        if (s < 0.36) {
          d.position.lerpVectors(c.b, c.out, k);
          size = 1 - smooth(0.8, 1, k);
        } else {
          d.position.copy(c.a);
          size = smooth(0.4 + c.late, 0.66 + c.late, s);
        }
      } else {
        const k = smooth(0.3 + c.late, 0.68 + c.late, s);
        const [p, q] = [1 - k, k];
        d.position.set(0, 0, 0).addScaledVector(c.a, p * p).addScaledVector(c.valve, 2 * p * q).addScaledVector(c.b, q * q);
      }
      d.position.y += 0.04 * Math.sin(t * 1.6 * Math.min(1, c.turn * 2) + i);
      d.rotation.set(c.spin.x + t * c.turn * 0.5, c.spin.y, c.spin.z + t * c.turn * 0.3);
      d.scale.setScalar(Math.max(0.001, 0.2 * size));
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}

export const create: MiniFactory = (ctx) => {
  const heart = ctx.world.rigs[HEART_RIG] as HeartBeat;
  const game = new BeatGame();
  const trace = new Trace();
  const at = (b: number, y: number, v: number): THREE.Vector3 => new THREE.Vector3(east(b), y, north(v));
  const view = (): CameraShot => {
    const a = ctx.camera.aspect;
    // from above and in front, so that both ventricles are seen; from further away on an upright phone
    if (a < 0.9) return { position: at(6.5, 15, 65.5), target: at(6.5, 0.8, 76.6), fov: 56 };
    return { position: at(6.5, 10, 69), target: at(6.5, 1, 78.2), fov: 52 };
  };
  const shot = view();
  let running = false;
  let stopped = false;
  /** seconds since the last beat, for the line that is read at the end; −1 before */
  let ending = -1;
  /** seconds since the student's last squeeze */
  let since = 9;
  let hands: Hands | null = null;
  const flow = new Flow(ctx.reducedMotion);
  let beats = 0;
  let clock = 0;

  // the whole heart is pressed, through anything that stands in it: nothing of this ball is drawn
  const skin = new THREE.MeshBasicMaterial({ visible: false });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(4.4, 12, 8), skin);
  ball.position.copy(at(HEART_AT.b, 1, HEART_AT.v));

  const squeeze = (): void => {
    if (!running || game.done) return;
    game.squeeze();
    since = 0;
    beats++;
    heart.beat();
  };

  return {
    shot,
    start() {
      running = true;
      heart.hold = true;
      since = 9;
      ctx.world.dynamic.add(ball, flow.mesh);
      flow.update(beats, 9, 0);
      hands = new Hands({ ...ctx, done: () => false }, ctx.world.dynamic);
      hands.add({ object: ball, enabled: () => running && !game.done, onGrab: squeeze });
      hands.start();
    },
    update(dt) {
      Object.assign(shot, view());
      if (!running || stopped) return;
      clock += dt;
      if (!game.done) game.tick(dt);
      else if (ending < 0) {
        // the heart goes on by itself, at the rate the game ended with
        ending = 0;
        heart.perMinute = rateAt(LONG);
        heart.hold = false;
        heart.beat();
        since = 0;
        beats++;
      } else {
        ending += dt;
        since += dt;
        if (since >= 60 / heart.perMinute) {
          since -= 60 / heart.perMinute;
          beats++;
        }
      }
      if (ending < 0) {
        // when the beats come fast each squeeze is over sooner, so that the ventricles can fill again in between
        since += dt;
        heart.since = since * Math.max(1, (0.52 * rateAt(game.t)) / 60) - dt;
      }
      flow.update(beats, since * Math.max(1, (0.8 * rateAt(game.t)) / 60), clock);
      trace.draw(game, ending < 0);
      hands?.update(dt);
    },
    hud(): MiniHud {
      const t = Math.min(game.t, LONG);
      const end = ending >= 0;
      return {
        timeLeft: Math.max(0, LONG - t),
        score: game.score,
        round: 1,
        task: end ? WHY : TASKS[partAt(t)],
        readout: [
          { label: 'Pulse rate', value: `${Math.round(rateAt(t))} beats per minute` },
          { label: 'The body is', value: end ? 'Slowing down' : PARTS[partAt(t)] },
          { label: 'Squeezes on the beat', value: String(game.onBeat) },
        ],
        controls: end ? [] : [{ id: 'squeeze', label: 'Squeeze', main: true, atPress: true, run: squeeze }],
        labels: [],
        flash: null,
      };
    },
    get over() {
      return ending >= END;
    },
    get score() {
      return game.score;
    },
    get panel() {
      return trace.el;
    },
    stop() {
      if (stopped) return;
      stopped = true;
      running = false;
      heart.hold = false;
      heart.perMinute = RESTING;
      hands?.dispose();
      hands = null;
      flow.dispose();
      ball.removeFromParent();
      ball.geometry.dispose();
      skin.dispose();
    },
  };
};
