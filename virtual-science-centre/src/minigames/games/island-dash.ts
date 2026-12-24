// Museum dash: a run round the campus through eighteen gates, against the clock. The student walks, runs and jumps
// as always, with the camera behind them (MiniGameSim.foot), so there is no dock and no button of the game's own.
// The model (island-dash.model.ts) holds the course, the clock and the score. This file puts up the gates and the
// hurdles while the game runs, lights the next one and points an arrow at it from the runner's feet.
import * as THREE from 'three';
import { merge, place, tint } from '../../core/geo';
import type { MiniFactory, MiniHud } from '../types';
import { DASH, DashModel, GATES, START } from './island-dash.model';

/** The names of the places on the way, so the line at the top says where to go. */
const WHERE = [
  'west along the promenade',
  'over the hurdle',
  'north, off the promenade',
  'back across the lawn to the pool',
  'over the square to the main path',
  'south, over the hurdle',
  'into the herb garden',
  'out of the garden on its south side',
  'left along the court\'s path',
  'over the hurdle to the main path',
  'the south walk, then east',
  'over the hurdle',
  'left on to the east lawn',
  'north, over the hurdle',
  'on to the promenade',
  'west, over the hurdle',
  'west along the promenade',
  'the finish, by the pool',
];
const NEXT = new THREE.Color(1.5, 1.02, 0.18);
const LATER = new THREE.Color(0.5, 0.62, 0.7);
const DONE = new THREE.Color(0.2, 0.62, 0.36);
const MISSED = new THREE.Color(0.85, 0.25, 0.18);

/** the finished run stays on show for a moment before the result card */
const SHOW = 2.2;

/** Parts drawn without the scene's light, so they show by day and after dark: a fixed light from the upper left is in the colours. */
const part = (g: THREE.BufferGeometry, tone = 0xffffff): THREE.BufferGeometry => {
  const flat = tint(g.index ? g.toNonIndexed() : g, tone);
  const n = flat.attributes.normal;
  const c = flat.attributes.color;
  for (let i = 0; i < n.count; i++) {
    const k = 0.72 + 0.28 * Math.max(-0.8, n.getY(i) * 0.7 + n.getX(i) * -0.4 + n.getZ(i) * 0.3);
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return flat;
};

function archShape(): THREE.BufferGeometry {
  const list = [part(place(new THREE.BoxGeometry(2, 0.34, 0.1), 0, 2.72, 0))];
  // a chevron on the beam's two faces, dark on the lit colour
  for (const s of [-1, 1]) for (const x of [-0.6, 0, 0.6]) for (const k of [-1, 1]) list.push(part(place(new THREE.BoxGeometry(0.17, 0.05, 0.02), x + k * 0.055, 2.72, s * 0.055, 0, 0, -k * 0.8), 0x202a34));
  for (const s of [-1, 1]) {
    list.push(part(place(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 10), s, 1.45, 0)));
    list.push(part(place(new THREE.CylinderGeometry(0.17, 0.2, 0.06, 14), s, 0.05, 0), 0x46525e));
  }
  return merge(list);
}
function hurdleShape(): THREE.BufferGeometry {
  const list = [part(place(new THREE.BoxGeometry(2, 0.08, 0.05), 0, DASH.bar - 0.04, 0))];
  for (const s of [-1, 1]) {
    list.push(part(place(new THREE.BoxGeometry(0.05, DASH.bar - 0.06, 0.05), s * 0.92, (DASH.bar - 0.06) / 2, 0), 0x46525e));
    list.push(part(place(new THREE.BoxGeometry(0.06, 0.03, 0.42), s * 0.92, 0.035, 0), 0x46525e));
    // a pole with a flag at each end, so the hurdle is seen from far off
    list.push(part(place(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 8), s, 0.95, 0), 0xdfe5ea));
    list.push(part(place(new THREE.BoxGeometry(0.34, 0.24, 0.015), s * 1.18, 1.74, 0)));
  }
  return merge(list);
}

export const create: MiniFactory = (ctx) => {
  const model = new DashModel();
  const here = new THREE.Vector3(START.x, 0, START.z);
  const group = new THREE.Group();
  group.name = 'museum-dash';
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffc22e, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const made: { dispose(): void }[] = [mat, arrowMat];
  let arches: THREE.InstancedMesh | null = null;
  let hurdles: THREE.InstancedMesh | null = null;
  let arrow: THREE.Mesh | null = null;
  /** for each gate: the mesh it is part of and its place in it */
  const slot: { mesh: THREE.InstancedMesh; i: number }[] = [];
  const label = new THREE.Vector3();
  let flash: MiniHud['flash'] = null;
  let flashFor = 0;
  let rest = 0;
  let clock = 0;
  let turn = 0;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const size = new THREE.Vector3();

  const stand = (i: number, fallen = false) => {
    const g = GATES[i];
    const s = slot[i];
    e.set(0, g.yaw, 0);
    // a hurdle that was touched lies on the ground, tipped forward
    if (fallen) e.set(Math.PI / 2 - 0.08, g.yaw, 0, 'YXZ');
    s.mesh.setMatrixAt(s.i, m4.compose(p.set(g.x, fallen ? 0.04 : 0, g.z), q.setFromEuler(e), size.set(g.half, 1, fallen ? 0.3 : 1)));
    e.order = 'XYZ';
    s.mesh.instanceMatrix.needsUpdate = true;
  };
  const colour = (i: number, c: THREE.Color) => {
    const s = slot[i];
    s.mesh.setColorAt(s.i, c);
    if (s.mesh.instanceColor) s.mesh.instanceColor.needsUpdate = true;
  };
  const say = (tone: 'right' | 'wrong', text: string) => {
    flash = { tone, text };
    flashFor = 1.6;
  };

  return {
    // never used: on foot the camera stays behind the student
    shot: { position: new THREE.Vector3(START.x + 3, 2.4, START.z - 4), target: new THREE.Vector3(GATES[0].x, 1, GATES[0].z), fov: 55 },
    foot: {
      from: { ...START },
      at(position) {
        here.copy(position);
      },
    },
    start() {
      const ag = archShape();
      const hg = hurdleShape();
      const n = GATES.filter((g) => g.kind === 'arch').length;
      arches = new THREE.InstancedMesh(ag, mat, n);
      hurdles = new THREE.InstancedMesh(hg, mat, GATES.length - n);
      made.push(ag, hg, arches, hurdles);
      let a = 0;
      let h = 0;
      for (const g of GATES) slot.push(g.kind === 'arch' ? { mesh: arches, i: a++ } : { mesh: hurdles, i: h++ });
      GATES.forEach((_, i) => {
        stand(i);
        colour(i, i ? LATER : NEXT);
      });
      arches.frustumCulled = hurdles.frustumCulled = false;
      const shape = new THREE.Shape();
      shape.moveTo(0, 0.52);
      shape.lineTo(0.34, -0.02);
      shape.lineTo(0.13, -0.02);
      shape.lineTo(0.13, -0.4);
      shape.lineTo(-0.13, -0.4);
      shape.lineTo(-0.13, -0.02);
      shape.lineTo(-0.34, -0.02);
      const flat = new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2);
      made.push(flat);
      arrow = new THREE.Mesh(flat, arrowMat);
      arrow.renderOrder = 4;
      turn = START.yaw;
      group.add(arches, hurdles, arrow);
      ctx.world.dynamic.add(group);
      ctx.sound('whoosh');
    },
    update(dt) {
      clock += dt;
      flashFor -= dt;
      if (flashFor <= 0) flash = null;
      const was = model.next;
      model.step(dt, here.x, here.y, here.z);
      if (model.event === 'gate') ctx.sound('tick');
      else if (model.event === 'clear') {
        ctx.sound('right');
        say('right', 'Hurdle cleared');
      } else if (model.event === 'touch') {
        ctx.sound('thud');
        say('wrong', `Hurdle touched: ${DASH.penalty} seconds lost`);
      } else if (model.event === 'finish') {
        ctx.sound('right');
        rest = SHOW;
      } else if (model.event === 'late') {
        ctx.sound('wrong');
        rest = SHOW;
      }
      if (model.next !== was) {
        const touched = model.touched.includes(was);
        if (touched) stand(was, true);
        colour(was, touched ? MISSED : DONE);
      }
      if (model.over) {
        rest -= dt;
        if (arrow) arrow.visible = false;
        return;
      }
      const g = GATES[model.next];
      // the next gate glows, and beats slowly
      const beat = ctx.reducedMotion ? 1 : 0.86 + 0.14 * Math.sin(clock * 5);
      tone.copy(NEXT).multiplyScalar(beat);
      colour(model.next, tone);
      // the arrow lies on the ground ahead of the runner and points at the gate
      if (arrow) {
        const to = Math.atan2(g.x - here.x, g.z - here.z);
        let d = to - turn;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        turn += d * (ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 12));
        arrow.position.set(here.x + Math.sin(turn) * 1.25, 0.09, here.z + Math.cos(turn) * 1.25);
        arrow.rotation.y = turn;
      }
    },
    hud(): MiniHud {
      const g = GATES[Math.min(model.next, GATES.length - 1)];
      const far = Math.hypot(g.x - here.x, g.z - here.z);
      const last = model.next >= GATES.length - 1;
      return {
        timeLeft: model.timeLeft,
        score: model.score,
        round: Math.min(model.next + 1, GATES.length),
        task: model.finished
          ? `Average speed = distance ÷ time = ${Math.round(model.run)} m ÷ ${model.taken.toFixed(1)} s = ${(model.run / model.taken).toFixed(1)} m/s`
          : model.over
            ? 'Time is up.'
            : `Next: ${WHERE[model.next]}.`,
        readout: [],
        controls: [],
        labels: model.over ? [] : [{ id: 'gate', position: label.set(g.x, g.kind === 'arch' ? 3.35 : 2.4, g.z), text: last ? 'Finish' : g.kind === 'arch' ? `Gate ${model.next + 1}` : `Gate ${model.next + 1}: jump`, sub: `${Math.round(far)} m` }],
        flash: model.finished ? { tone: 'right', text: `Finished in ${model.time.toFixed(1)} s${model.touched.length ? ', penalties included' : ''}. ${model.score} points` } : flash,
      };
    },
    get over() {
      return model.over && rest <= 0;
    },
    get score() {
      return model.score;
    },
    stop() {
      group.removeFromParent();
      for (const x of made) x.dispose();
      made.length = 0;
      slot.length = 0;
      arches = hurdles = arrow = null;
    },
  };
};
const tone = new THREE.Color();
