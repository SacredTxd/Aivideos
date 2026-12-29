// "Drone rings": the player reads the places of the rings, sets the numbers of an equation and lets the drone fly along its
// graph. The graph shows only when it is flown. The model (drone-rings.model.ts) holds the courses and the points, the frame
// and the drone stand on the flying field (world/exhibits/sky/sky-curves.ts).
import * as THREE from 'three';
import type { CameraShot } from '../../core/types';
import type { SimContext, SimLabel } from '../../stations/sims/types';
import { num, ROUNDS, SIZE, valueAt } from '../../stations/sims/sky/curves';
import { BASE, type CurvesRig, type RingState } from '../../world/exhibits/sky/sky-curves';
import type { MiniControl, MiniFactory, MiniHud, Points } from '../types';
import { RingsModel } from './drone-rings.model';
import './drone-rings.css';

const RAD = Math.PI / 180;
export const create: MiniFactory = (ctx) => {
  const rig = ctx.world.rigs['sky-curves'] as CurvesRig;
  let model = new RingsModel();
  let states: RingState[] = [];
  let clock = 0;
  let drawn = '';
  let flash: MiniHud['flash'] = null;
  let buzz: ReturnType<SimContext['voice']> | null = null;
  const shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 45 };

  const aim = (): void => {
    const { aspect } = ctx.camera;
    const wide = aspect >= 1.25;
    shot.fov = wide ? 40 : 52;
    const t = Math.tan((shot.fov / 2) * RAD);
    const half = 6.15;
    // the whole frame, 12.5 m wide and 12 m high; the dock is at the left of a wide window and at the foot of a tall one
    const far = Math.max(half / (t * aspect), 6.7 / t);
    const x = wide ? -Math.max(0, far * t * aspect - half - 0.3) : 0;
    const y = BASE + SIZE / 2 - (wide ? 0 : far * t * 0.1);
    rig.root.updateWorldMatrix(true, false);
    rig.root.localToWorld(shot.position.set(x, y + 0.3, far));
    rig.root.localToWorld(shot.target.set(x, y, 0));
  };
  const draw = (): void => {
    const m = model;
    const c = m.course;
    const f = m.flight;
    const showing = f && m.phase !== 'set';
    if (showing) rig.graph(c.kind, f.p, m.phase === 'fly' ? f.x : SIZE);
    else rig.hideGraph();
    const key = `${m.round} ${m.phase} ${m.flown.length} ${states.join()}`;
    if (key === drawn) return;
    drawn = key;
    rig.rings(c, states);
    const old = (m.phase === 'shown' ? m.flown.slice(0, -1) : m.flown).map((p) => ({ kind: c.kind, p }));
    // if no flight was right, the end shows one that is
    rig.old(m.phase === 'shown' && f && !f.all ? [{ kind: c.kind, p: c.answer, colour: 0x1fae5b }, ...old].slice(0, 4) : old.reverse());
  };
  const fly = (): void => {
    if (!model.fly()) return;
    flash = null;
    states = model.course.rings.map(() => 'wait');
    ctx.sound('whoosh');
    buzz ??= ctx.voice('sawtooth', 160);
  };
  return {
    get shot() {
      aim();
      return shot;
    },
    start() {
      model = new RingsModel();
      states = [];
      flash = null;
      drawn = '';
      rig.showKnob(null);
    },
    update(dt) {
      clock += dt;
      const m = model;
      if (m.phase === 'fly' && m.flight) {
        const f = m.flight;
        for (const r of m.step(dt)) ctx.sound(r === 'hit' ? 'ping' : 'thud');
        m.course.rings.forEach((r, i) => {
          if (r.x <= f.x + 1e-9) states[i] = f.hit[i] ? 'hit' : 'miss';
        });
        const slope = (valueAt(m.course.kind, f.p, f.x + 0.02) - f.y) / 0.02;
        buzz?.set(0.05, 150 + Math.max(-12, Math.min(12, slope)) * 12);
        rig.drone({ x: f.x, y: f.y, slope }, clock);
        if (f.over) {
          buzz?.set(0);
          const got = m.points[m.round];
          if (f.all) flash = { tone: 'right', text: `Through every ring! +${got} points` };
          else if (m.left <= 0) flash = { tone: 'wrong', text: `No flights left. The green line is ${m.family.write(m.course.answer)}. +${got} points` };
          else flash = { tone: 'wrong', text: `${f.through} of ${f.hit.length} rings. The grey line is where it flew.` };
          ctx.sound(f.all ? 'right' : 'wrong');
        }
      } else rig.drone(null, clock);
      if (!m.over) draw();
    },
    hud(): MiniHud {
      const m = model;
      const controls: MiniControl[] = [];
      const { params, form } = m.family;
      let task: string;
      if (m.phase === 'shown') {
        task = m.round === ROUNDS.length - 1 ? 'That was the last course.' : 'On to the next course.';
        controls.push({ id: 'next', label: m.round === ROUNDS.length - 1 ? 'Finish' : 'Next course', main: true, run: () => {
          m.next();
          flash = null;
          states = [];
          drawn = '';
        } });
      } else {
        const set = m.phase === 'set';
        const can = m.canFly;
        task = !set ? 'There it goes.' : can === 'same' && m.flown.length ? 'Change a number, then fly again.' : can === 'outside' ? 'This graph lies outside the frame.' : `${form}. ${m.course.kind === 'bell' ? 'f(x) = e^(−x²) has its top, 1, at x = 0, and falls to 0.37 at x = ±1.' : 'Find the numbers from the rings.'}`;
        params.forEach((q, i) => controls.push({ id: `n${i}`, label: `${q.id} = ${num(m.p[i])}`, on: m.chosen === i, keys: [`Digit${i + 1}`], disabled: !set, run: () => m.choose(i) }));
        const step = (d: -1 | 1) => (): void => {
          if (!m.canTurn(d)) return;
          m.turn(d);
          ctx.sound('tick');
        };
        const { id } = params[m.chosen];
        controls.push({ id: 'less', label: `Less ${id}`, icon: 'left', repeat: true, keys: ['ArrowLeft', 'ArrowDown'], disabled: !m.canTurn(-1), run: step(-1) });
        controls.push({ id: 'fly', label: 'Fly', main: true, disabled: can !== 'yes', run: fly });
        controls.push({ id: 'more', label: `More ${id}`, icon: 'right', repeat: true, keys: ['ArrowRight', 'ArrowUp'], disabled: !m.canTurn(1), run: step(1) });
      }
      const labels: SimLabel[] = m.over ? [] : m.course.rings.map((r, i) => ({ id: `r${i}`, position: rig.toWorld(r.x, r.y + 0.6), text: r.name }));
      return {
        timeLeft: null,
        progress: m.over ? 1 : (m.round + (m.phase === 'shown' ? 1 : m.flown.length / 5)) / ROUNDS.length,
        score: m.score,
        round: Math.min(m.round, ROUNDS.length - 1) + 1,
        task,
        readout: [
          { label: 'Equation', value: m.family.write(m.p) },
          { label: 'Flights left', value: String(m.left) },
        ],
        controls,
        labels,
        flash,
      };
    },
    get over() {
      return model.over;
    },
    get score() {
      return model.score;
    },
    breakdown: (): Points[] => ROUNDS.map((c, i) => ({ label: `Course ${i + 1}: ${['a parabola', 'a parabola that opens down', 'a sine curve', 'a sine curve upside down', 'an A-Level curve'][i]}`, points: model.points[i] })),
    stop() {
      buzz?.stop();
      buzz = null;
      rig.hideGraph();
      rig.old([]);
      rig.rings(null, []);
      rig.drone(null, 0);
    },
  };
};
