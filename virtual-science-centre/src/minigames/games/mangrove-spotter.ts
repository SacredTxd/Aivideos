// Mangrove spotter: from the hide in the shelter, the student looks out over the mud bank through a camera. A card
// names an animal. The student finds it among the roots and photographs it: by tapping it, or by turning the camera
// until it is in the ring and pressing the shutter. The bank and its animals are the real ones (src/world/mangrove/
// life.ts), called to their places in front of the hide for as long as the game runs.
import * as THREE from 'three';
import { damp } from '../../core/math';
import { MINIGAMES } from '../../game/data';
import type { SimContext } from '../../stations/sims/types';
import { HIDE } from '../../world/mangrove/layout';
import type { Life } from '../../world/mangrove/life';
import type { MiniFactory, MiniHud } from '../types';
import { AIM, direction, hold, RULES, SpotterModel, type Caught, type Shot } from './mangrove-spotter.model';

const ID = 'mangrove-spotter';
/** half the width of the view, in degrees, is at least this on a narrow screen */
const HALF_WIDTH = 17;
const FOV = 38;
const ZOOM = 2.2;
/** the camera starts turned down to the middle of the bank, in degrees */
const START = -19;
/** the ring's radius, as a part of half the height of the view */
const RING = 0.3;
/** a finger's reach round a tap, as a part of the height of the view */
const FINGER = 0.05;
const rad = Math.PI / 180;

/** The ring in the middle of the picture, with a short mark on each side, always the same size on the screen. */
function buildRing(): { mesh: THREE.Mesh; colour(hex: number): void; dispose(): void } {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry): void => void parts.push(g.toNonIndexed());
  for (let i = 0; i < 4; i++) {
    add(new THREE.RingGeometry(0.965, 1, 18, 1, (i * Math.PI) / 2 + 0.2, Math.PI / 2 - 0.4));
    add(new THREE.PlaneGeometry(0.14, 0.03).translate(1.02, 0, 0).rotateZ((i * Math.PI) / 2));
  }
  add(new THREE.CircleGeometry(0.02, 10));
  const pos = parts.flatMap((g) => Array.from(g.attributes.position.array));
  parts.forEach((g) => g.dispose());
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'spotter-ring';
  mesh.renderOrder = 60;
  mesh.frustumCulled = false;
  return {
    mesh,
    colour: (hex) => m.color.setHex(hex),
    dispose() {
      mesh.removeFromParent();
      g.dispose();
      m.dispose();
    },
  };
}

const says = (s: Shot): NonNullable<MiniHud['flash']> => {
  const big = (t: string): string => t[0].toUpperCase() + t.slice(1);
  if (s.result === 'right') {
    const { centred, quick, total } = s.points;
    const extra = [centred ? `${centred} for the middle of the ring` : '', quick ? `${quick} for being quick` : ''].filter(Boolean).join(' and ');
    return { tone: 'right', text: `${big(s.card.name)}. +${total} points${extra ? `, with ${extra}` : ''}` };
  }
  if (s.result === 'wrong') return { tone: 'wrong', text: `That is ${/^[aeiou]/i.test(s.got.name) ? 'an' : 'a'} ${s.got.name}. Look for the ${s.card.name}.${s.lost ? ` −${s.lost} points` : ''}` };
  if (s.result === 'late') return { tone: 'wrong', text: `The ${s.card.name} got away. Here is another card.` };
  return { tone: 'wrong', text: `No animal in the picture. Look for the ${s.card.name}.` };
};

export const create: MiniFactory = (ctx: SimContext, seed) => {
  const life = ctx.world.rigs['mangrove-life'] as Life;
  const seconds = MINIGAMES.find((g) => g.id === ID)?.seconds ?? RULES.seconds;
  const eye = new THREE.Vector3(HIDE.x, HIDE.y, HIDE.z);
  const shot = { position: eye.clone(), target: new THREE.Vector3(), fov: FOV };
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  let model: SpotterModel | null = null;
  let ring: ReturnType<typeof buildRing> | null = null;
  let pan = 0;
  let tilt = START;
  let goPan = 0;
  let goTilt = START;
  let close = false;
  let lens = 1;
  let running = false;
  let flash: MiniHud['flash'] = null;
  let blink = 0;
  let press: { x: number; y: number; moved: number; at: number } | null = null;

  const wide = (): number => {
    const need = 2 * Math.atan(Math.tan(HALF_WIDTH * rad) / Math.max(0.2, ctx.camera.aspect));
    return Math.max(FOV * rad, Math.min(need, 74 * rad));
  };
  const aim = (): void => {
    shot.fov = (2 * Math.atan(Math.tan(wide() / 2) / lens)) / rad;
    const [x, y, z] = direction(pan, tilt);
    shot.target.set(eye.x + x * 6, eye.y + y * 6, eye.z + z * 6);
  };
  aim();
  const view = (): DOMRect => ctx.canvas.getBoundingClientRect();
  /** a point of the scene on the canvas, in pixels; null when it is behind the camera */
  const onScreen = (p: THREE.Vector3, box: DOMRect): { x: number; y: number } | null => {
    w.copy(p).applyMatrix4(ctx.camera.matrixWorldInverse);
    if (w.z > -0.1) return null;
    w.applyMatrix4(ctx.camera.projectionMatrix);
    return { x: (w.x * 0.5 + 0.5) * box.width, y: (0.5 - w.y * 0.5) * box.height };
  };
  const middle = (box: DOMRect): { x: number; y: number } => onScreen(v.copy(shot.target), box) ?? { x: box.width / 2, y: box.height / 2 };
  /** the animals near a point of the picture: a tap reaches as far as the animal goes, or a finger; the ring takes in all it holds */
  const near = (x: number, y: number, tap: boolean): Caught[] => {
    const box = view();
    ctx.camera.updateMatrixWorld();
    const perRadian = box.height / 2 / Math.tan((ctx.camera.fov * rad) / 2);
    const out: Caught[] = [];
    for (const t of life.targets) {
      if (!t.out) continue;
      const p = onScreen(t.at, box);
      if (!p) continue;
      const size = (t.size / t.at.distanceTo(ctx.camera.position)) * perRadian;
      const reach = tap ? Math.max(size, FINGER * box.height) : RING * (box.height / 2);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d <= reach) out.push({ kind: t.kind, off: d / reach });
    }
    return out;
  };
  const take = (caught: Caught[]): void => {
    const shotNow = model?.shoot(caught);
    if (!shotNow) return;
    ctx.sound('click');
    blink = 0.16;
    flash = says(shotNow);
  };
  const shutter = (): void => {
    const m = middle(view());
    take(near(m.x, m.y, false));
  };
  const turn = (dPan: number, dTilt: number): void => {
    [goPan, goTilt] = hold(goPan + dPan, goTilt + dTilt);
  };
  const grab = (type: 'down' | 'move' | 'up', x: number, y: number): boolean => {
    if (!running) return false;
    if (type === 'down') {
      press = { x, y, moved: 0, at: performance.now() };
      return true;
    }
    if (!press) return false;
    if (type === 'move') {
      // the scene follows the finger
      const per = shot.fov / view().height;
      const dx = x - press.x;
      const dy = y - press.y;
      press.moved += Math.hypot(dx, dy);
      press.x = x;
      press.y = y;
      if (press.moved > 7) {
        turn(-dx * per, dy * per);
        // no lag under the finger
        pan = goPan;
        tilt = goTilt;
      }
      return true;
    }
    const tapped = press.moved <= 7;
    press = null;
    if (tapped) {
      const box = view();
      take(near(x - box.left, y - box.top, true));
    }
    return true;
  };

  return {
    get shot() {
      return shot;
    },
    start() {
      if (running) return;
      running = true;
      life.stage(seed);
      model = new SpotterModel(seed, seconds);
      model.start();
      life.cue(model.card.kind);
      ring = buildRing();
      ctx.world.dynamic.add(ring.mesh);
      ctx.input.grab = grab;
    },
    update(dt) {
      if (!running || !model || !ring) return;
      if (model.step(dt)) life.cue(model.card.kind);
      else if (model.last?.result === 'late' && model.since === 0) flash = says(model.last);
      const k = ctx.reducedMotion ? 1 : damp(14, dt);
      pan += (goPan - pan) * k;
      tilt += (goTilt - tilt) * k;
      lens += ((close ? ZOOM : 1) - lens) * (ctx.reducedMotion ? 1 : damp(9, dt));
      aim();
      // the ring hangs a little in front of the camera
      const cam = ctx.camera;
      const at = 0.4;
      v.copy(shot.target).sub(shot.position).normalize();
      ring.mesh.position.copy(cam.position).addScaledVector(v, at);
      ring.mesh.quaternion.copy(cam.quaternion);
      ring.mesh.scale.setScalar(at * Math.tan((cam.fov * rad) / 2) * RING);
      blink = Math.max(0, blink - dt);
      const m = middle(view());
      const inRing = near(m.x, m.y, false).length > 0;
      ring.colour(blink > 0 ? 0xffd66b : inRing ? 0x7df0b0 : 0xffffff);
    },
    hud(): MiniHud {
      const m = model;
      if (!m || m.phase === 'idle') return { timeLeft: seconds, score: 0, round: 1, task: '', readout: [], controls: [], labels: [], flash: null };
      const { card } = m;
      if (m.since > 2.2) flash = null;
      const ready = m.phase === 'play';
      const s = AIM.step / (close ? ZOOM : 1);
      return {
        timeLeft: m.timeLeft,
        score: m.score,
        round: m.round,
        task: `Find the ${card.name}. ${card.hint}`,
        readout: [
          { label: 'This animal', value: `${card.points} points` },
          { label: 'Photographed', value: `${m.found}` },
        ],
        controls: [
          { id: 'left', label: 'Look left', icon: 'left', repeat: true, keys: ['ArrowLeft', 'KeyA'], disabled: !ready || goPan <= -AIM.pan, run: () => turn(-s, 0) },
          { id: 'shutter', label: 'Take the picture', main: true, atPress: true, disabled: !ready, run: shutter },
          { id: 'right', label: 'Look right', icon: 'right', repeat: true, keys: ['ArrowRight', 'KeyD'], disabled: !ready || goPan >= AIM.pan, run: () => turn(s, 0) },
          { id: 'up', label: 'Look up', icon: 'up', repeat: true, keys: ['ArrowUp', 'KeyW'], disabled: !ready || goTilt >= AIM.up, run: () => turn(0, s) },
          { id: 'zoom', label: 'Zoom', keys: ['KeyZ'], disabled: !ready, run: () => void (close = !close) },
          { id: 'down', label: 'Look down', icon: 'down', repeat: true, keys: ['ArrowDown', 'KeyS'], disabled: !ready || goTilt <= AIM.down, run: () => turn(0, -s) },
        ],
        labels: [],
        flash,
      };
    },
    get over() {
      return model?.phase === 'over';
    },
    get score() {
      return model?.score ?? 0;
    },
    stop() {
      if (!running) return;
      running = false;
      if (ctx.input.grab === grab) ctx.input.grab = null;
      press = null;
      ring?.dispose();
      ring = null;
      life.stage(null);
    },
  };
};
