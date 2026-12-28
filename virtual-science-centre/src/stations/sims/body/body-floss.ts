// The flossing station: the student brushes three teeth and finds pink plaque left between them, sees what a week does to
// the gum there, then takes the floss through both gaps and gives the gum a week to recover.
import * as THREE from 'three';
import { CALENDAR, FRESH, GAPS, ROW, TOOLS, type FlossRig, type FlossView } from '../../../world/exhibits/body/body-floss';
import { fittedShot } from '../../arrows';
import { Carried } from '../../bench';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, StationSim } from '../types';
import { type Face, FACES, FlossModel, type Gap } from './body-floss.model';

/** seconds for one surface with the brush, and for the floss in one gap: in, round one tooth, round the other, out */
const STROKE = 1.1;
const FLOSSING = 3.4;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FlossRig;
  const model = new FlossModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.88);
  const view: FlossView = FRESH();
  let running = false;
  let t = 0;
  let scrub: { face: Face; t: number } | null = null;
  let floss: { gap: Gap; t: number } | null = null;
  let held = false;
  let told = '';
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();

  const brush = new Carried(rig, hands, {
    grip: 'brush',
    lift: 0,
    rest: [...TOOLS.brush.rest],
    goal: [...TOOLS.brush.goal],
    near: 0.2,
    enabled: () => model.canBrush && !scrub,
    done() {
      const face = model.brush();
      if (!face) return;
      scrub = { face, t: 0 };
      brush.stay(STROKE);
      ctx.sound('hiss');
    },
  });
  const begin = (gap: Gap): void => {
    if (floss || !model.canFloss(gap)) return;
    held = false;
    floss = { gap, t: 0 };
    ctx.sound('click');
  };
  hands.add({
    object: rig.grips.floss,
    hint: true,
    enabled: () => !floss && (model.canFloss(0) || model.canFloss(1)),
    onGrab: () => (held = true),
    onDrag(ray) {
      if (!held) return;
      const hit = onPlane(ray, rig.toWorld(p.set(0, 1, 0.1)), rig.front, q);
      if (!hit) return;
      const at = rig.toLocal(hit);
      view.floss.set(at.x, Math.max(TOOLS.floss.rest[1], at.y), ROW.z);
      if (view.floss.y < ROW.neck + ROW.h * 0.3) return;
      for (const gap of [0, 1] as const) if (Math.abs(at.x - GAPS[gap]) < 0.07) begin(gap);
    },
    onRelease: () => (held = false),
    onTap: () => begin(model.canFloss(0) ? 0 : 1),
  });
  const wait = (): void => {
    if (!model.wait()) return;
    ctx.sound('click');
  };
  hands.add({ object: rig.grips.calendar, hint: true, enabled: () => model.canWait && !floss && !scrub, onTap: wait, onGrab: wait });

  const task = (): string => {
    if (scrub) return `The brush cleans the ${scrub.face === 'top' ? 'tops' : `${scrub.face} sides`} of the teeth.`;
    if (floss) return 'Down gently, round one tooth, up and down, then round the other one.';
    if (model.solved) return 'Brush and floss together cleaned all five surfaces, and the gum has recovered.';
    if (model.settling) return model.suffered ? 'The plaque is gone and the gum recovers.' : 'Watch the gum between the teeth.';
    if (model.canBrush) return model.brushed === 0 ? 'The pink colour shows plaque. Brush the teeth: outside, on top and inside.' : 'Go on brushing until nothing more comes off.';
    if (!model.suffered) return 'The brush can do no more. Look into the gaps. Now tap the calendar: what happens there in a week?';
    if (!model.flossed[0] || !model.flossed[1]) return model.bled ? 'An inflamed gum bleeds a little at first. That is a reason to go on. Now the other gap.' : 'The gum is red and swollen where plaque was left. Take the floss through both gaps.';
    return 'All five surfaces are clean. Tap the calendar and see what the gum does.';
  };

  const show = (): void => {
    for (const f of FACES) view.clean[f] = model.clean(f);
    // a surface becomes clean while the tool is on it, not before
    if (scrub && scrub.t < STROKE * 0.6) view.clean[scrub.face] = false;
    view.percent = (FACES.filter((f) => view.clean[f]).length / FACES.length) * 100;
    view.week = model.week;
    view.gum = model.gum;
    rig.pose(view);
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      show();
    },
    update(dt) {
      t += dt;
      model.update(dt);
      brush.update(dt);
      view.brush.copy(brush.at);
      view.brushTurn = 0;
      if (scrub) {
        scrub.t += dt;
        const u = Math.sin(t * 13) * 0.05;
        const sweep = -0.32 + (0.64 * scrub.t) / STROKE;
        const y = ROW.neck + ROW.h * 0.45;
        // the bristles look along -z: outside as they are, on top turned down, inside turned round
        if (scrub.face === 'outer') view.brush.set(sweep + u, y, ROW.d + 0.09);
        else if (scrub.face === 'top') view.brush.set(sweep + u, ROW.neck + ROW.h + 0.08, 0);
        else view.brush.set(sweep + u, y + 0.1, -ROW.d - 0.09);
        view.brushTurn = scrub.face === 'outer' ? 0 : scrub.face === 'top' ? -Math.PI / 2 : Math.PI;
        if (scrub.t >= STROKE) scrub = null;
      }
      const rest = TOOLS.floss.rest;
      if (floss) {
        floss.t += dt;
        const k = floss.t / FLOSSING;
        const x = GAPS[floss.gap];
        const over = ROW.neck + ROW.h + 0.1;
        const deep = ROW.neck + 0.05;
        const smooth = THREE.MathUtils.smoothstep;
        // over the gap, down, along one tooth, along the other, up and out
        const down = smooth(k, 0.12, 0.28) - smooth(k, 0.86, 0.96);
        const rub = k > 0.3 && k < 0.84 ? 0.07 * (0.5 - 0.5 * Math.cos(((k - 0.3) / 0.135) * Math.PI)) : 0;
        view.floss.set(x, over + (deep - over) * down + rub, ROW.z);
        view.bend = (smooth(k, 0.28, 0.34) - smooth(k, 0.55, 0.62)) * -1 + (smooth(k, 0.55, 0.62) - smooth(k, 0.82, 0.86));
        if (k > 0.6 && model.canFloss(floss.gap)) {
          const blood: [number, number] = [...view.blood];
          model.floss(floss.gap);
          if (model.bled) blood[floss.gap] = 1;
          view.blood = blood;
          ctx.sound('pop');
        }
        if (k >= 1) floss = null;
      } else {
        view.bend = 0;
        if (!held) view.floss.lerp(p.set(...rest), 1 - Math.exp(-7 * dt));
      }
      view.blood = view.blood.map((b) => Math.max(0, b - dt * 0.28)) as [number, number];
      rig.grip('floss', view.floss.x, view.floss.y + 0.05, view.floss.z + 0.1);
      const now = `${model.suffered} ${model.solved}`;
      if (told && now !== told) ctx.sound(model.solved ? 'right' : 'ping');
      told = now;
      show();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint: () => (model.canBrush ? 'Drag the toothbrush to the teeth. It cleans one side each time.' : model.canWait ? 'Tap the calendar.' : 'Drag the floss over a gap between two teeth.'),
    readout: () => [
      { label: 'Middle tooth', value: `${view.clean.outer || view.clean.left ? FACES.filter((f) => view.clean[f]).length : 0} of 5 surfaces clean` },
      { label: 'Gum between the teeth', value: Math.max(...model.gum) > 0.5 ? 'red and swollen' : Math.max(...model.gum) > 0.05 ? 'changing' : 'healthy' },
      { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
    ],
    controls(): SimControl[] {
      const busy = !!floss || !!scrub || brush.busy;
      return [
        { id: 'brush', label: 'Brush one side', icon: 'none', disabled: busy || !model.canBrush, run: () => brush.send() },
        { id: 'gap-1', label: 'Floss the left gap', icon: 'none', disabled: busy || !model.canFloss(0), run: () => begin(0) },
        { id: 'gap-2', label: 'Floss the right gap', icon: 'none', disabled: busy || !model.canFloss(1), run: () => begin(1) },
        { id: 'week', label: 'One week later', icon: 'none', disabled: busy || !model.canWait, run: wait },
      ];
    },
    labels: () => (running && model.canWait && !floss && !scrub ? [{ id: 'calendar', position: rig.toWorld(new THREE.Vector3(CALENDAR.x, CALENDAR.y + 0.16, CALENDAR.z)), text: 'Tap' }] : []),
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      if (!model.solved) rig.pose(FRESH());
    },
  };
}
