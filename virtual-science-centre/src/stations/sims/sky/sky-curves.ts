// The drone course as a station: the student moves the numbers of an equation and sees its graph move with them, then sends
// the drone along it through the rings. A quadratic first, then a sine curve, and an A-Level one to go on with.
import * as THREE from 'three';
import { h } from '../../../ui/dom';
import type { CurvesRig, RingState } from '../../../world/exhibits/sky/sky-curves';
import { fittedShot } from '../../arrows';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { clampTo, FAMILIES, Flight, LESSONS, num, passes, SIZE, valueAt } from './curves';
import './sky-curves.css';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as CurvesRig;
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 6.1);
  let lesson = 0;
  let p = [...LESSONS[0].from];
  let flight: Flight | null = null;
  let states: RingState[] = [];
  /** by lesson: every ring was passed in one flight */
  const done = LESSONS.map(() => false);
  let clock = 0;
  let drawn = '';
  let buzz: ReturnType<SimContext['voice']> | null = null;
  let landed = 0;

  const course = (): (typeof LESSONS)[number] => LESSONS[lesson];
  const family = () => FAMILIES[course().kind];

  /* ---- the sliders ---- */
  const eq = h('div', { class: 'scv-eq', attrs: { 'aria-live': 'polite', 'data-test': 'curve-equation' } });
  const rows = h('div', { class: 'scv' });
  const panel = h('div', {}, eq, rows);
  let sliders: { input: HTMLInputElement; name: HTMLElement }[] = [];
  const show = (): void => {
    eq.textContent = family().write(p);
    sliders.forEach((s, i) => {
      s.name.textContent = `${family().params[i].id} = ${num(p[i])}`;
      s.input.value = String(p[i]);
    });
  };
  const change = (i: number, v: number): void => {
    if (flight) return;
    const to = clampTo(family().params[i], v);
    if (to === p[i]) return;
    p[i] = to;
    states = [];
    ctx.sound('tick');
    show();
  };
  const begin = (n: number): void => {
    lesson = n;
    p = [...course().from];
    states = [];
    flight = null;
    rows.replaceChildren();
    sliders = family().params.map((q, i) => {
      const name = h('span', {});
      const input = h('input', { attrs: { type: 'range', min: String(q.min), max: String(q.max), step: String(q.step), 'aria-label': `The number ${q.id}`, 'data-test': `curve-${q.id}` } });
      input.addEventListener('input', () => {
        change(i, Number(input.value));
        input.value = String(p[i]);
      });
      rows.append(h('label', { class: 'scv-row' }, name, input));
      return { input, name };
    });
    show();
  };
  const fly = (): void => {
    if (flight) return;
    flight = new Flight(course(), [...p]);
    states = course().rings.map(() => 'wait');
    ctx.sound('whoosh');
    buzz ??= ctx.voice('sawtooth', 160);
  };

  /** where the graph turns: at (h, k) */
  const turning = (): { x: number; y: number; ix: number; iy: number } | null => {
    if (course().kind === 'quadratic') return { x: p[1], y: p[2], ix: 1, iy: 2 };
    return course().kind === 'bell' ? { x: p[2], y: p[0] + p[3], ix: 2, iy: 3 } : null;
  };
  // the yellow ball at the turning point can be dragged
  const hit = new THREE.Vector3();
  const plane = new THREE.Vector3();
  const facing = new THREE.Vector3();
  const off = { x: 0, y: 0 };
  const grid = (ray: THREE.Ray): { x: number; y: number } | null => {
    const o = rig.toWorld(0, 0);
    facing.set(0, 0, 1).transformDirection(rig.root.matrixWorld);
    if (!onPlane(ray, plane.copy(o), facing, hit)) return null;
    const l = rig.root.worldToLocal(hit.clone()).sub(rig.root.worldToLocal(o));
    return { x: l.x, y: l.y };
  };
  hands.add({
    object: rig.knob,
    hint: true,
    enabled: () => !flight && !!turning(),
    onGrab(ray) {
      const [g, t] = [grid(ray), turning()];
      if (g && t) Object.assign(off, { x: g.x - t.x, y: g.y - t.y });
    },
    onDrag(ray) {
      const [g, t] = [grid(ray), turning()];
      if (!g || !t) return;
      change(t.ix, g.x - off.x);
      change(t.iy, g.y - off.y - (course().kind === 'bell' ? p[0] : 0));
    },
  });

  const task = (): string => {
    if (flight) return 'Off it goes.';
    const all = states.length > 0 && states.every((s) => s === 'hit');
    if (all) return lesson === 0 ? 'Through every ring! a sets how steep it is and which way it opens, and the turning point is at (h, k).' : lesson === 1 ? 'Through every ring! It swings 3 up and 3 down from the line y = 5, once in every 2π.' : 'Through every ring! What stands outside f works on y, and what stands inside works on x.';
    if (states.some((s) => s !== 'wait') && states.length) return `${states.filter((s) => s === 'hit').length} of ${states.length} rings. Move the graph and fly again.`;
    if (lesson === 0) return 'Bend and move the graph until it goes through all three rings, then fly.';
    if (lesson === 1) return 'One ring is at the top of a wave and one at the bottom. Where is the middle, and how long is one wave?';
    return 'Here f(x) = e^(−x²), a bell with its top at 1. Stretch it and move it through the rings.';
  };

  return {
    get shot() {
      return fitted.get();
    },
    panel,
    start() {
      begin(0);
      hands.start();
    },
    update(dt) {
      clock += dt;
      landed = Math.max(0, landed - dt);
      const c = course();
      if (flight) {
        const f = flight;
        for (const r of f.step(dt)) ctx.sound(r === 'hit' ? 'ping' : 'thud');
        c.rings.forEach((r, i) => {
          if (r.x <= f.x + 1e-9) states[i] = f.hit[i] ? 'hit' : 'miss';
        });
        const slope = (valueAt(c.kind, f.p, f.x + 0.02) - f.y) / 0.02;
        buzz?.set(0.05, 150 + slope * 14);
        rig.drone({ x: f.x, y: f.y, slope }, clock);
        if (f.over) {
          if (f.all) {
            ctx.sound('right');
            done[lesson] = true;
          }
          flight = null;
          landed = 0.6;
          buzz?.set(0);
        }
      } else if (landed <= 0) rig.drone(null, clock);
      const key = `${lesson} ${p.join()} ${states.join()}`;
      if (key !== drawn) {
        drawn = key;
        rig.graph(c.kind, p, SIZE);
        rig.rings(c, states.length ? states : c.rings.map((r) => (passes(c, p, r) ? 'hit' : 'wait')));
        rig.showKnob(turning());
      }
      hands.update(dt);
    },
    get solved() {
      return done[0] && done[1];
    },
    hint: () => (course().kind === 'sine' ? 'Move the sliders. The blue line is the graph.' : 'Move the sliders, or drag the yellow ball.'),
    readout: () => [{ label: 'Your task', value: task(), tone: done[lesson] ? ('ok' as const) : ('plain' as const) }],
    controls(): SimControl[] {
      const list: SimControl[] = [{ id: 'fly', label: 'Fly', icon: 'none', main: !done[lesson], disabled: !!flight, run: fly }];
      if (done[lesson] || done[lesson + 1]) {
        const next = (lesson + 1) % LESSONS.length;
        list.push({ id: 'next', label: ['The parabola again', 'On to a sine curve', 'An A-Level curve'][next], icon: 'none', main: done[lesson], disabled: !!flight, run: () => begin(next) });
      }
      return list;
    },
    labels: (): SimLabel[] => course().rings.map((r, i) => ({ id: `r${i}`, position: rig.toWorld(r.x, r.y + 0.55), text: r.name })),
    stop() {
      hands.dispose();
      buzz?.stop();
      rig.hideGraph();
      rig.rings(null, []);
      rig.showKnob(null);
      rig.drone(null, 0);
    },
  };
}
