// Balance rush on the playground seesaw: the beam is held level on two stands while the player places their
// crate, then the stands drop and the beam shows whether the moments are equal. The model (balanceRushModel.ts)
// holds the rounds, the clock and the score; this file handles the pointer, the stands and what the beam does.
import * as THREE from 'three';
import { merge, place, tint } from '../core/geo';
import { clamp, smooth } from '../core/math';
import type { CameraShot, SeesawRig } from '../core/types';
import { MINIGAMES } from '../game/data';
import { fitShot } from '../stations/sims/seesaw';
import type { SimLabel } from '../stations/sims/types';
import { BalanceRushModel, RUSH, type Outcome, type Side } from './balanceRushModel';
import type { MiniFactory, MiniHud } from './types';

const ID = 'balance-rush';
const SIDES: Side[] = ['heavy', 'light'];
const fmt = (n: number) => n.toFixed(1);
/** the stands sit this far either side of the pivot, in metres */
const STAND_X = 1.15;
/** seconds for the stands to drop clear, and for an unbalanced beam to reach its pad after that */
const DROP = 0.12;
const FALL = 0.55;

/** Height of the beam's underside above the rig's base at a point along it, with the beam level. */
function undersideAt(rig: SeesawRig, x: number): number {
  const beam = rig.crates.heavy.parent;
  if (!beam) return rig.pivotHeight;
  rig.root.updateWorldMatrix(true, true);
  const from = rig.root.localToWorld(new THREE.Vector3(x, 0.01, 0));
  const up = new THREE.Vector3(0, 1, 0).transformDirection(rig.root.matrixWorld);
  const parts = beam.children.filter((c) => c !== rig.crates.heavy && c !== rig.crates.light);
  const hit = new THREE.Raycaster(from, up, 0, 3).intersectObjects(parts, true)[0];
  return hit ? hit.distance + 0.01 : rig.pivotHeight;
}

/** Two telescopic stands: a base and sleeve that stay put, and a post with a rubber head that drops into the sleeve. */
function buildStands(underside: number, drop: number): { fixed: THREE.Mesh; moving: THREE.Mesh } {
  const fixed: THREE.BufferGeometry[] = [];
  const moving: THREE.BufferGeometry[] = [];
  const head = 0.05;
  const collarTop = underside - drop - head;
  for (const sx of [-1, 1]) {
    const x = sx * STAND_X;
    fixed.push(tint(place(new THREE.BoxGeometry(0.34, 0.03, 0.34), x, 0.035, 0), 0x262b31));
    fixed.push(tint(place(new THREE.BoxGeometry(0.11, collarTop - 0.085, 0.11), x, (collarTop - 0.035 + 0.05) / 2, 0), 0x47515c));
    fixed.push(tint(place(new THREE.BoxGeometry(0.15, 0.035, 0.15), x, collarTop - 0.0175, 0), 0x262b31));
    const post = drop + 0.08;
    moving.push(tint(place(new THREE.BoxGeometry(0.07, post, 0.07), x, underside - head - post / 2, 0), 0xf2b61f));
    moving.push(tint(place(new THREE.BoxGeometry(0.26, head, 0.3), x, underside - head / 2 - 0.004, 0), 0x1d2024));
  }
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.1 });
  const mesh = (list: THREE.BufferGeometry[], name: string) => {
    const g = merge(list);
    list.forEach((p) => p.dispose());
    const m = new THREE.Mesh(g, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  return { fixed: mesh(fixed, 'stands'), moving: mesh(moving, 'stand-posts') };
}

export const createBalanceRush: MiniFactory = (ctx, seed) => {
  const rig = ctx.rig as SeesawRig;
  const game = MINIGAMES.find((g) => g.id === ID)!;
  const seconds = game.seconds ?? 90;
  const still = ctx.reducedMotion;
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();
  const origin = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const box = new THREE.Box3();
  const corner = new THREE.Vector3();
  const top = { heavy: new THREE.Vector3(), light: new THREE.Vector3() };
  const shown = { heavy: 2, light: 2 };
  /** the rig as it was before the game, to put back afterwards */
  let before: { heavy: number; light: number; tilt: number } | null = null;
  let model: BalanceRushModel | null = null;
  let stands: ReturnType<typeof buildStands> | null = null;
  let drop = 0.3;
  let running = false;
  let round = 0;
  let dragging = false;
  let grabOffset = 0;
  /** where the player's crate is drawn while it is held: it follows the pointer and settles on a mark when let go */
  let held = 0;
  let shotFor = 0;
  let shot: CameraShot = ctx.shot;
  let flashFor: Outcome | null = null;
  let flash: MiniHud['flash'] = null;

  /** the big crate is on the west side of the pivot (negative x), the small one on the east */
  const sign = (side: Side) => (side === 'heavy' ? -1 : 1);
  const setRay = (x: number, y: number) => {
    const r = ctx.canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, ctx.camera);
  };
  /** distance from the pivot under the pointer, measured along the beam on one crate's side */
  const distanceAt = (side: Side, x: number, y: number): number | null => {
    setRay(x, y);
    rig.root.getWorldPosition(origin);
    plane.setFromNormalAndCoplanarPoint(corner.set(0, 0, 1).applyQuaternion(rig.root.getWorldQuaternion(quat)), origin);
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return sign(side) * rig.root.worldToLocal(hit).x;
  };
  /** true if the pointer is on a crate as drawn on screen, with a margin for fingers */
  const overCrate = (side: Side, x: number, y: number): boolean => {
    const r = ctx.canvas.getBoundingClientRect();
    rig.crates[side].updateWorldMatrix(true, true);
    box.setFromObject(rig.crates[side]);
    if (box.isEmpty()) return false;
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(ctx.camera);
      const sx = r.left + (corner.x * 0.5 + 0.5) * r.width;
      const sy = r.top + (-corner.y * 0.5 + 0.5) * r.height;
      x0 = Math.min(x0, sx);
      x1 = Math.max(x1, sx);
      y0 = Math.min(y0, sy);
      y1 = Math.max(y1, sy);
    }
    const m = coarse ? 30 : 8;
    return x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m;
  };
  /** the far top edge of each crate, where its tag hangs */
  const measure = () => {
    for (const k of SIDES) {
      rig.crates[k].updateWorldMatrix(true, true);
      box.setFromObject(rig.crates[k]);
      top[k].set((box.min.x + box.max.x) / 2, box.max.y, box.min.z);
    }
  };
  const unhold = () => {
    dragging = false;
    ctx.canvas.style.cursor = '';
  };
  const onHover = (e: PointerEvent) => {
    if (!dragging && model) ctx.canvas.style.cursor = model.canMove && overCrate(model.mine, e.clientX, e.clientY) ? 'grab' : '';
  };
  /** A new round: the crates take the round's weights and the player's crate is lit. */
  const dress = () => {
    if (!model) return;
    round = model.roundNumber;
    unhold();
    for (const k of SIDES) rig.setLabel?.(k, `${model.round.weights[k]} N`);
    rig.setHighlight(model.mine);
  };
  /** Draw the beam, the stands and the crates as the model has them. */
  const pose = (dt: number) => {
    if (!model) return;
    const follow = still ? 1 : 1 - Math.exp(-dt * 14);
    for (const k of SIDES) {
      const mine = dragging && k === model.mine;
      const goal = mine ? held : model.distance(k);
      shown[k] += (goal - shown[k]) * (mine && !still ? 1 - Math.exp(-dt * 30) : follow);
      rig.setCrate(k, shown[k]);
    }
    const t = model.phaseTime;
    const dir = model.last?.turns === 'clockwise' ? 1 : -1;
    let tilt = 0;
    let lift = 1;
    if (model.phase === 'balanced') {
      lift = 1 - clamp(t / DROP, 0, 1);
      // a balanced beam settles with the smallest of wobbles
      if (!still && t > DROP) tilt = 0.012 * Math.sin((t - DROP) * 10) * Math.exp(-(t - DROP) * 4.5);
    } else if (model.phase === 'tipping') {
      lift = 1 - clamp(t / DROP, 0, 1);
      const u = clamp((t - DROP) / FALL, 0, 1);
      tilt = dir * rig.maxTilt * (still ? 1 : u * u);
      const landed = t - DROP - FALL;
      if (!still && landed > 0) tilt -= dir * 0.02 * Math.abs(Math.sin(landed * 14)) * Math.exp(-landed * 9);
    } else if (model.phase === 'resetting') {
      // the stands rise and lift the low end back to level
      lift = still ? 1 : smooth(0, RUSH.reset * 0.85, t);
      tilt = dir * rig.maxTilt * (1 - lift);
    } else if (model.phase === 'over' && model.last && !model.last.balanced && model.tries > 0 && !model.moved) {
      // the clock ran out on a beam that had just tipped: it stays down
      tilt = dir * rig.maxTilt;
      lift = 0;
    }
    rig.setTilt(tilt);
    if (stands) stands.moving.position.y = -(1 - lift) * drop;
    measure();
  };

  return {
    get shot() {
      if (shotFor !== ctx.camera.aspect) {
        shotFor = ctx.camera.aspect;
        shot = fitShot(ctx.shot, shotFor);
      }
      return shot;
    },
    start() {
      if (running) return;
      running = true;
      const beam = rig.crates.heavy.parent;
      before = { heavy: -rig.crates.heavy.position.x, light: rig.crates.light.position.x, tilt: beam ? -beam.rotation.z : 0 };
      shown.heavy = before.heavy;
      shown.light = before.light;
      model = new BalanceRushModel(seed, seconds, before);
      // hold the beam level on the stands
      rig.setTilt(0);
      drop = STAND_X * Math.sin(rig.maxTilt) + 0.06;
      stands = buildStands(undersideAt(rig, STAND_X), drop);
      rig.root.add(stands.fixed, stands.moving);
      model.start();
      dress();
      pose(0);
      ctx.input.grab = (type, x, y) => {
        if (!model) return false;
        const side = model.mine;
        if (type === 'down') {
          if (!model.canMove || !overCrate(side, x, y)) return false;
          const d = distanceAt(side, x, y);
          if (d === null) return false;
          dragging = true;
          grabOffset = model.distance(side) - d;
          held = model.distance(side);
          ctx.canvas.style.cursor = 'grabbing';
          return true;
        }
        if (!dragging) return false;
        if (type === 'move' && model.canMove) {
          const d = distanceAt(side, x, y);
          if (d !== null) {
            held = clamp(d + grabOffset, RUSH.min, RUSH.max[side]);
            model.setMine(held);
          }
        } else if (type !== 'move') unhold();
        return true;
      };
      ctx.canvas.addEventListener('pointermove', onHover);
    },
    update(dt) {
      if (!running || !model) return;
      model.step(dt);
      if (model.roundNumber !== round) dress();
      // a crate cannot be held while the beam is moving
      if (dragging && !model.canMove) unhold();
      pose(dt);
    },
    hud(): MiniHud {
      const m = model;
      if (!m || m.phase === 'idle') return { timeLeft: seconds, score: 0, round: 1, task: '', readout: [], controls: [], labels: [], flash: null };
      const mine = m.mine;
      const w = m.round.weights;
      const o = m.last;
      const showing = !!o && (m.phase === 'balanced' || m.phase === 'tipping' || m.phase === 'resetting' || (!o.balanced && m.phase === 'placing' && m.tries > 0 && !m.moved));
      if (!showing) flashFor = null;
      else if (o && flashFor !== o) {
        flashFor = o;
        flash = o.balanced
          ? { tone: 'right', text: `Balanced: the clockwise moment equals the anticlockwise moment. +${o.points} points` }
          : { tone: 'wrong', text: `The ${o.turns} moment is larger, so the beam turns ${o.turns}.` };
      }
      const labels: SimLabel[] = running ? SIDES.map((k) => ({ id: k === mine ? 'mine' : 'fixed', position: top[k], text: `${w[k]} N`, sub: `${fmt(m.distance(k))} m from the pivot` })) : [];
      // on screen the big crate is on the left: a step left takes it away from the pivot, and brings the small crate towards it
      const step = (screen: number) => screen * sign(mine);
      return {
        timeLeft: m.timeLeft,
        score: m.score,
        round: m.roundNumber,
        task: `Place the ${w[mine]} N crate so that the beam will balance, then let go.`,
        // in the order they stand on screen: the big crate on the left, the small one on the right
        readout: SIDES.map((k) => ({ label: k === mine ? 'Your crate' : 'Fixed crate', value: `${w[k]} N, ${fmt(m.distance(k))} m from the pivot` })),
        controls: [
          // the let-go button sits between the two step buttons
          { id: 'left', label: 'Left', icon: 'left', repeat: true, keys: ['ArrowLeft', 'KeyA'], disabled: !m.canNudge(step(-1)), run: () => m.nudge(step(-1)) },
          { id: 'release', label: 'Let go', main: true, disabled: !m.canRelease, run: () => void m.release() },
          { id: 'right', label: 'Right', icon: 'right', repeat: true, keys: ['ArrowRight', 'KeyD'], disabled: !m.canNudge(step(1)), run: () => m.nudge(step(1)) },
        ],
        labels,
        flash: showing ? flash : null,
      };
    },
    get over() {
      return !!model?.over;
    },
    get score() {
      return model?.score ?? 0;
    },
    stop() {
      if (!running) return;
      running = false;
      ctx.input.grab = null;
      ctx.canvas.removeEventListener('pointermove', onHover);
      unhold();
      rig.setHighlight(null);
      for (const k of SIDES) rig.setLabel?.(k, null);
      if (stands) {
        stands.fixed.removeFromParent();
        stands.moving.removeFromParent();
        stands.fixed.geometry.dispose();
        stands.moving.geometry.dispose();
        (stands.fixed.material as THREE.Material).dispose();
        stands = null;
      }
      // the seesaw goes back to how the station left it
      if (before) {
        rig.setCrate('heavy', before.heavy);
        rig.setCrate('light', before.light);
        rig.setTilt(before.tilt);
      }
    },
  };
};
