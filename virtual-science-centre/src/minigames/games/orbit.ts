// Put it in orbit: the student rides the rocket up, floats out of the capsule with a satellite, and brings it to its place
// above Singapore in three rounds: the speed of a circle, the climb to the high orbit by two burns, and the right moment to
// leave. The model (orbit.model.ts) holds the motion and the score, world/rocket/space.ts the launch and the Earth.
import * as THREE from 'three';
import { lerp, smooth, TAU } from '../../core/math';
import type { CameraShot } from '../../core/types';
import { ARROW, ForceArrow } from '../../stations/arrows';
import { alongLine, Hands } from '../../stations/hands';
import type { SimLabel } from '../../stations/sims/types';
import { fieldAt, tellField, tellKm } from '../../stations/sims/rocket/rocket-gravity.model';
import { Launch, NORTH, SINGAPORE, SPACE_RIG, towards, turnTo, type SpaceRig } from '../../world/rocket/space';
import { ROCKET } from '../../world/rocket/layout';
import type { MiniControl, MiniFactory, MiniHud, Points } from '../types';
import { BURN_1, BURN_2, circular, CLIMB, GEO, LEAD, LOW, OrbitModel, pathOf, R, TRIES, type Path } from './orbit.model';
import './orbit.css';

type Stage = 'launch' | 'hand' | 'map' | 'home';

/** the two maps: metres of the set for one km, and how much of it must be in the picture on each side of the Earth's centre */
const MAPS = { low: { scale: 10 / R, half: 16.5 }, high: { scale: 4 / R, half: 29.5 } } as const;
/** the middle of the set, where the Earth's centre lies on the map */
const MIDDLE = new THREE.Vector3(ROCKET.x, 3000, ROCKET.z);
/** metres of arrow for the greatest setting of the lever */
const ARROW_MOST = 12.5;
/** seconds that the student pushes the satellite off, and that the look at the end takes */
const HAND = 3.2;
const HOME = 6;
const RAD = Math.PI / 180;

/** A line with a width, in the plane of the map. A line of the graphics card is one pixel wide, which a phone hardly shows. */
class Ribbon {
  readonly object: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly at: Float32Array;

  constructor(colour: number, private readonly most: number, order: number, opacity = 1) {
    this.at = new Float32Array(most * 12);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.at, 3));
    const index: number[] = [];
    for (let i = 0; i < most; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    g.setIndex(index);
    this.object = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthTest: false, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }));
    this.object.renderOrder = order;
    this.object.frustumCulled = false;
    this.object.visible = false;
  }

  /** n points, x and y in turn, in km. dash: every second stretch of this many pieces is left out. */
  set(points: ArrayLike<number>, scale: number, width: number, dash = 0): void {
    const n = Math.min(points.length / 2 - 1, this.most);
    let k = 0;
    for (let i = 0; i < n; i++) {
      if (dash && Math.floor(i / dash) % 2) continue;
      const [ax, ay, bx, by] = [points[i * 2] * scale, points[i * 2 + 1] * scale, points[i * 2 + 2] * scale, points[i * 2 + 3] * scale];
      const l = Math.hypot(bx - ax, by - ay) || 1;
      const [nx, ny] = [(-(by - ay) / l) * (width / 2), ((bx - ax) / l) * (width / 2)];
      this.at.set([ax + nx, ay + ny, 0, ax - nx, ay - ny, 0, bx + nx, by + ny, 0, bx - nx, by - ny, 0], k * 12);
      k++;
    }
    this.object.geometry.setDrawRange(0, k * 6);
    this.object.geometry.attributes.position.needsUpdate = true;
    this.object.visible = k > 0;
  }

  hide(): void {
    this.object.visible = false;
  }

  dispose(): void {
    this.object.removeFromParent();
    this.object.geometry.dispose();
    this.object.material.dispose();
  }
}

const PIECES = 160;
/** a path round the Earth as points: from the angle where it begins (which is its nearest or its furthest point), once round */
function around(p: Path, from: number, startsNear: boolean, out: number[]): number[] {
  out.length = 0;
  // r = l / (1 + e cos θ), with θ counted from the nearest point
  const l = p.near * (1 + p.e);
  for (let i = 0; i <= PIECES; i++) {
    const t = (i / PIECES) * TAU;
    const th = startsNear ? t : t + Math.PI;
    const r = Math.min(9e4, l / Math.max(0.02, 1 + p.e * Math.cos(th)));
    out.push(r * Math.cos(from + t), r * Math.sin(from + t));
  }
  return out;
}

const speed = (v: number): string => `${v.toFixed(2)}\u00a0km/s`;
const deg = (a: number): string => `${Math.round(a)}°`;

export const create: MiniFactory = (ctx) => {
  const rig = ctx.world.rigs[SPACE_RIG] as SpaceRig;
  void rig.prepare();
  let model = new OrbitModel();
  let stage: Stage = 'launch';
  let since = 0;
  let clock = 0;
  let launch: Launch | null = null;
  let hands: Hands | null = null;
  let used = false;
  let over = false;
  /** 0 is the map near the Earth, 1 the one that takes in the high orbit */
  let zoom = 0;
  let told = '';
  let flash: MiniHud['flash'] = null;
  const shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 50 };

  /* ---- what the map is drawn with ---- */
  const map = new THREE.Group();
  map.name = 'orbit-map';
  const ring = new Ribbon(0x5fd3ee, PIECES, 3, 0.8);
  const plan = new Ribbon(0xffc21a, PIECES, 4);
  const trail = new Ribbon(0xffffff, 3000, 5, 0.9);
  const push = new ForceArrow(ARROW.push, 0.032);
  const pull = new ForceArrow(ARROW.weight, 0.032);
  const grip = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
  const pin = new THREE.Group();
  const red = new THREE.MeshBasicMaterial({ color: 0xff5a45, fog: false, toneMapped: false, depthTest: false, transparent: true });
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), red);
  const stem = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), red);
  head.renderOrder = stem.renderOrder = 6;
  pin.add(head, stem);
  map.add(ring.object, plan.object, trail.object, push.object, pull.object, grip, pin);
  map.visible = false;
  const points: number[] = [];
  const tags = { sat: new THREE.Vector3(), pull: new THREE.Vector3(), sing: new THREE.Vector3(), ring: new THREE.Vector3() };
  const at = new THREE.Vector3();
  const way = new THREE.Vector3();
  const low = new THREE.Vector3();
  const OUT = new THREE.Vector3(0, 0, 1);

  const scaleNow = (): number => Math.exp(lerp(Math.log(MAPS.low.scale), Math.log(MAPS.high.scale), zoom));
  const halfNow = (): number => lerp(MAPS.low.half, MAPS.high.half, zoom);

  const aim = (): void => {
    if (stage === 'launch' && launch) {
      Object.assign(shot, { fov: launch.shot.fov });
      shot.position.copy(launch.shot.position);
      shot.target.copy(launch.shot.target);
    } else if (stage === 'map') {
      const { aspect } = ctx.camera;
      const half = halfNow();
      shot.fov = 40;
      const t = Math.tan((shot.fov / 2) * RAD);
      const wide = aspect >= 1.25;
      // on a wide window the dock stands at the left, on a tall one it lies along the bottom
      const far = wide ? half / t : half / (t * aspect);
      const [halfW, halfH] = [far * t * aspect, far * t];
      const x = wide ? -Math.min(halfW - half, halfW * 0.2) : 0;
      const y = wide ? 0 : -Math.min(halfH - half, halfH * 0.09);
      shot.position.set(MIDDLE.x + x, MIDDLE.y + y, MIDDLE.z + far);
      shot.target.set(MIDDLE.x + x, MIDDLE.y + y, MIDDLE.z);
    } else Launch.view(ctx.camera.aspect, shot);
  };

  const enter = (s: Stage): void => {
    stage = s;
    since = 0;
    const set = rig.set!;
    if (s === 'hand') ctx.sound('whoosh');
    if (s === 'map') {
      set.take(null);
      set.hideAll();
      set.satellite.visible = true;
      set.own.add(map);
      map.visible = true;
    }
    if (s === 'home') {
      map.visible = false;
      set.take(rig.host);
      ctx.sound('right');
    }
  };

  /** the student with the satellite: pushing it off at the start, and beside it above Singapore at the end */
  function withStudent(dt: number): void {
    const set = rig.set!;
    const x = stage === 'home' ? GEO / R : 1 + (LOW - R) / R;
    set.globe.sun.set(0.55, 0.65, 0.6).normalize();
    set.sky(0);
    set.earth(x, towards(x, at), NORTH);
    set.off.set(stage === 'home' ? -0.35 : 0, 0, 0);
    set.tumble = 0;
    const go = stage === 'hand' ? smooth(0.7, HAND, since) : 0;
    set.reach.left = stage === 'hand' ? 1 - 0.6 * smooth(1.2, 2.4, since) : 0.7;
    set.reach.right = stage === 'hand' ? 0.7 * (1 - smooth(1.2, 2.4, since)) : 0;
    set.float(dt);
    const s = ctx.reducedMotion ? 0 : 1;
    set.satellite.visible = true;
    set.satellite.scale.setScalar(0.62);
    set.satellite.position.set(0.72 + go * 3.4, 1.18 + go * 1.1 + Math.sin(clock * 0.7) * 0.03 * s, 0.35 - go * 5);
    set.satellite.rotation.set(0.3, 0.5 + clock * 0.12 * s, 0.25);
    if (stage === 'hand') {
      set.park();
      if (since >= HAND) enter('map');
    } else if (since >= HOME) over = true;
  }

  /** the arrow's length for a setting of the lever, in metres of the set */
  const longOf = (dv: number): number => (model.dials ? (dv / model.dials.most) * ARROW_MOST * (zoom > 0.5 ? 1.25 : 1) : 0);

  function drawMap(dt: number): void {
    const set = rig.set!;
    const goal = model.round === 0 ? 0 : 1;
    zoom = ctx.reducedMotion ? goal : zoom + (goal - zoom) * (1 - Math.exp(-dt * 2.6));
    if (Math.abs(goal - zoom) < 0.002) zoom = goal;
    const u = scaleNow();
    const half = halfNow();
    const w = half * 0.012;
    // the Earth from above the North Pole
    const s = model.singapore * RAD;
    const g = set.globe;
    g.sun.set(0.45, 0.25, 0.85).normalize();
    g.object.position.set(0, 0, 0);
    g.object.scale.setScalar(R * u);
    turnTo(g.object, way.set(Math.cos(s), Math.sin(s), 0), OUT, 0, SINGAPORE.lon);
    set.sky(0);
    ring.set(around({ a: 1, e: 0, near: model.round === 0 ? LOW : GEO, far: 1 }, 0, true, points), u, w * 0.75, 2);
    const p = model.plan;
    if (p) around(p, Math.atan2(model.y, model.x), model.leaves >= circular(model.r), points);
    if (p && Number.isFinite(p.far)) plan.set(points, u, w, 3);
    else plan.hide();
    if (model.trail.length > 4) trail.set([...model.trail, model.x, model.y], u, w);
    else trail.hide();
    /* the satellite, the pull of the Earth on it, and the arrow the student drags */
    at.set(model.x * u, model.y * u, 0);
    set.satellite.visible = true;
    set.satellite.scale.setScalar(half * 0.14);
    set.satellite.position.copy(at);
    set.satellite.rotation.set(0.5, 0.35, model.angle * RAD);
    const size = half * 0.4;
    for (const a of [push, pull]) a.object.scale.setScalar(size);
    low.copy(at).negate().normalize();
    pull.set(at, low, (fieldAt(model.r) / fieldAt(LOW)) * half * 0.2 / size);
    if (model.v > 0) way.set(model.vx, model.vy, 0).normalize();
    else way.set(-Math.sin(model.angle * RAD), Math.cos(model.angle * RAD), 0);
    const long = longOf(model.dial);
    push.set(at, way, model.dials ? Math.max(long, 0.02) / size : 0);
    grip.position.copy(at).addScaledVector(way, long);
    grip.scale.setScalar(half * 0.075);
    /* Singapore */
    pin.rotation.z = s;
    const out = R * u;
    head.scale.setScalar(half * 0.018);
    head.position.set(out, 0, 0);
    stem.position.set(out, 0, 0);
    stem.scale.set(model.round === 2 ? (GEO - R) * u : half * 0.09, w * 0.8, 1);
    pin.visible = model.round > 0;
    /* the tags */
    set.object.localToWorld(tags.sat.copy(at).add(low.set(0, half * 0.1, 0)));
    set.object.localToWorld(tags.pull.copy(at).multiplyScalar(1 - (half * 0.2) / at.length()).add(low.set(0, -half * 0.12, 0)));
    set.object.localToWorld(tags.sing.set(Math.cos(s), Math.sin(s), 0).multiplyScalar(out + half * 0.09));
    set.object.localToWorld(tags.ring.set(0, (model.round === 0 ? LOW : GEO) * u + half * 0.01, 0));
  }

  /** what a round came to, said once */
  function tell(): void {
    const key = model.phase === 'shown' ? `${model.round}-${model.tries}` : '';
    if (key === told) return;
    told = key;
    if (!key) {
      flash = null;
      return;
    }
    const m = model;
    const got = m.points[m.round];
    if (m.round === 0) {
      const p = pathOf(LOW, m.dial);
      const last = m.tries >= TRIES.length;
      const right = `The speed of a circle is ${speed(circular(LOW))}.`;
      const texts = {
        circle: `A circle at ${speed(m.dial)}! +${got} points`,
        slow: `Too slow: an oval that comes down to ${tellKm(p.near - R)} above the ground.`,
        fast: `Too fast: an oval that goes up to ${tellKm(p.far - R)} above the ground.`,
        fell: `Too slow: it falls back ${p.near < R ? 'to the ground' : 'into the air and burns up'}.`,
        gone: 'Much too fast: it leaves the Earth and never comes back.',
      };
      flash = { tone: m.fate === 'circle' ? 'right' : 'wrong', text: `${texts[m.fate!]}${last && m.fate !== 'circle' ? ` ${right}` : ''}` };
    } else if (m.round === 1) flash = { tone: got >= 150 ? 'right' : 'wrong', text: `${speed(m.used)} of burns. The cheapest way to the ring takes ${speed(BURN_1 + BURN_2)}. +${got} points` };
    else flash = { tone: got >= 200 ? 'right' : 'wrong', text: Math.abs(m.off) < 3 ? `Right above Singapore! It will stay there. +${got} points` : `${deg(Math.abs(m.off))} ${m.off > 0 ? 'east' : 'west'} of Singapore. +${got} points` };
    ctx.sound(flash.tone);
  }

  const go = (): void => {
    if (stage === 'map' && model.go()) {
      used = true;
      ctx.sound('whoosh');
    }
  };

  return {
    get shot() {
      aim();
      return shot;
    },
    start() {
      model = new OrbitModel();
      over = false;
      zoom = 0;
      launch = new Launch(rig, { sound: (n) => ctx.sound(n), reducedMotion: ctx.reducedMotion });
      stage = 'launch';
      hands = new Hands({ ...ctx, done: () => used && model.round > 1 }, map);
      const from = new THREE.Vector3();
      let grab = 0;
      const line = (): void => {
        rig.set!.object.localToWorld(from.copy(at));
      };
      hands.add({
        object: grip,
        hint: true,
        enabled: () => stage === 'map' && !!model.dials,
        onGrab(ray) {
          line();
          grab = alongLine(ray, from, way) - longOf(model.dial);
        },
        onDrag(ray) {
          line();
          const d = model.dials;
          const before = model.dial;
          if (d) model.set(((alongLine(ray, from, way) - grab) / longOf(d.most)) * d.most);
          if (model.dial !== before) ctx.sound('tick');
        },
      });
      hands.start();
    },
    update(dt) {
      clock += dt;
      since += dt;
      if (stage === 'launch') {
        launch!.update(dt, ctx.camera.aspect);
        if (launch!.done) enter('hand');
        return;
      }
      if (stage === 'hand' || stage === 'home') return withStudent(dt);
      const phase = model.phase;
      model.step(dt);
      if (phase !== 'burn2' && model.phase === 'burn2') ctx.sound('ping');
      drawMap(dt);
      tell();
      hands?.update(dt);
      if (model.over) {
        if (model.points[2] > 0) enter('home');
        else over = true;
      }
    },
    hud(): MiniHud {
      const m = model;
      const p = m.plan;
      const controls: MiniControl[] = [];
      const labels: SimLabel[] = [];
      let task = '';
      let readout: MiniHud['readout'] = [];
      if (stage === 'launch') {
        task = launch?.says ?? '';
        controls.push({ id: 'skip', label: 'Skip the launch', main: true, disabled: !rig.set, run: () => launch?.skip() });
      } else if (stage === 'hand') task = 'Off you go, satellite. The capsule has carried you both to 1000 km.';
      else if (stage === 'home') task = 'From the ground in Singapore the satellite now stands still in the sky, day and night.';
      else {
        const dial = m.dials;
        if (m.phase === 'throw') task = m.tries ? `Try ${m.tries + 1} of ${TRIES.length}. Change the speed and let go again.` : 'Drag the blue arrow to set the speed, then let go. Which speed gives a circle?';
        if (m.phase === 'flight') task = 'Only gravity acts. It bends the path all the way round.';
        if (m.phase === 'burn1') task = 'First burn: make the yellow path just touch the high ring.';
        if (m.phase === 'rise') task = 'The engine is off. The satellite climbs and gets slower, as a ball thrown upwards does.';
        if (m.phase === 'burn2') task = 'It is at the far point and too slow to stay. Second burn: turn the yellow path into a circle on the ring.';
        if (m.phase === 'wait') task = 'How far ahead must Singapore be when you burn, so that you meet at the end of the climb?';
        if (m.phase === 'chase') task = `You left with Singapore ${deg(m.left)} ahead. Will they meet?`;
        if (m.phase === 'shown') task = m.round === 0 ? 'v = √(GM/r), the same as v = √(g × r). The mass of the satellite does not matter.' : m.round === 1 ? 'High up the pull is weaker, so a slower speed makes the circle: 3.07 km/s.' : `The Earth turns ${deg(180 - LEAD)} during the climb, so Singapore must be 180° − ${deg(180 - LEAD)} = ${deg(LEAD)} ahead.`;
        if (m.round === 0)
          readout = [
            { label: m.phase === 'throw' ? 'Speed to let go with' : 'Speed', value: speed(m.phase === 'throw' ? m.dial : m.v), tone: m.fate === 'circle' ? 'ok' : 'plain' },
            { label: 'Distance r from the centre', value: tellKm(m.r) },
            { label: 'Field strength g there', value: tellField(fieldAt(m.r)) },
          ];
        else if (m.round === 1)
          readout = [
            { label: dial ? 'Burn' : 'Speed', value: dial ? `+${speed(m.dial)}` : speed(m.v) },
            { label: 'Ring', value: tellKm(GEO) },
            { label: m.phase === 'burn2' ? 'Near and far point' : 'Far point', value: p ? (Number.isFinite(p.far) ? (m.phase === 'burn2' ? `${tellKm(p.near)}, ${tellKm(p.far)}` : tellKm(p.far)) : 'none') : tellKm(m.r) },
          ];
        else
          readout = [
            { label: 'Singapore is ahead by', value: deg(m.phase === 'wait' ? m.ahead : m.left) },
            { label: 'The climb', value: `${(CLIMB / 3600).toFixed(1)}\u00a0h, 180°` },
            { label: 'The Earth turns', value: '15° each hour' },
          ];
        const main = m.phase === 'throw' ? 'Let go' : m.phase === 'wait' ? 'Burn now' : 'Burn';
        if (dial) controls.push({ id: 'less', label: 'Slower', icon: 'left', repeat: true, keys: ['ArrowLeft', 'ArrowDown', 'KeyA', 'KeyS'], disabled: m.dial <= 0, run: () => m.nudge(-1) });
        if (dial || m.phase === 'wait') controls.push({ id: 'go', label: main, main: true, atPress: m.phase === 'wait', disabled: !m.canGo, run: go });
        if (dial) controls.push({ id: 'more', label: 'Faster', icon: 'right', repeat: true, keys: ['ArrowRight', 'ArrowUp', 'KeyD', 'KeyW'], disabled: m.dial >= dial.most, run: () => m.nudge(1) });
        labels.push({ id: 'sat', position: tags.sat, text: dial ? (m.phase === 'throw' ? speed(m.dial) : `+${speed(m.dial)}`) : speed(m.v), sub: 'satellite' });
        if (m.round > 0) labels.push({ id: 'sing', position: tags.sing, text: 'Singapore' });
        if (m.phase === 'throw' || m.phase === 'burn1') labels.push({ id: 'ring', position: tags.ring, text: m.round === 0 ? 'Aim: this circle' : 'High ring: one round in one day' });
      }
      const inRound = m.phase === 'shown' ? 1 : m.phase === 'throw' || m.phase === 'burn1' || m.phase === 'wait' ? 0 : 0.5;
      return { timeLeft: null, progress: stage === 'launch' || stage === 'hand' ? 0 : stage === 'home' ? 1 : (Math.min(m.round, 2) + inRound) / 3, score: m.score, round: Math.min(m.round, 2) + 1, task, readout, controls, labels, flash: stage === 'map' ? flash : null };
    },
    get over() {
      return over;
    },
    get score() {
      return model.score;
    },
    breakdown(): Points[] {
      return [
        { label: model.points[0] ? `A circle at try ${model.tries}` : 'No circle in four tries', points: model.points[0] },
        { label: `Up to the high ring with ${speed(model.used)}`, points: model.points[1] },
        { label: Math.abs(model.off) < 3 ? 'Right above Singapore' : `${deg(Math.abs(model.off))} beside Singapore`, points: model.points[2] },
      ];
    },
    stop() {
      hands?.dispose();
      hands = null;
      launch?.stop();
      launch = null;
      for (const r of [ring, plan, trail]) r.dispose();
      push.dispose();
      pull.dispose();
      for (const o of [grip, head, stem]) o.geometry.dispose();
      red.dispose();
      grip.material.dispose();
      map.removeFromParent();
      const set = rig.set;
      if (set) {
        set.satellite.scale.setScalar(1);
        set.globe.sun.set(0.55, 0.65, 0.6).normalize();
      }
    },
  };
};
