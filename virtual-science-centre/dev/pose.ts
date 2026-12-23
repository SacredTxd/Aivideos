// Test page for the exercise class: a character doing the routine, and the pose tracker looking at the picture.
// ?t=seconds into the class  ?sheet=movement (eight moments of one movement side by side)  ?turn=degrees
import * as THREE from 'three';
import { QUALITY } from '../src/core/quality';
import { createEngine } from '../src/core/renderer';
import { createAvatar } from '../src/player/avatar';
import { DEFAULT_LOOK } from '../src/player/avatarTypes';
import { between, mirrored, pose as arms, type BodyPose } from '../src/pose/body';
import { Judge } from '../src/pose/judge';
import { measure, tiltOf } from '../src/pose/measure';
import { LENGTH, MOVEMENTS, poseIn, routineAt, STANDING } from '../src/pose/routine';

const qs = new URLSearchParams(location.search);
const canvas = document.getElementById('view') as HTMLCanvasElement;
const engine = createEngine(canvas);
const quality = QUALITY.medium;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc9d6df);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb9b3a4, roughness: 0.95 }));
ground.receiveShadow = true;
scene.add(ground);
const sun = new THREE.DirectionalLight(0xfff1dc, 3);
sun.position.set(3, 9, 7);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 1, far: 30 });
scene.add(sun, new THREE.HemisphereLight(0xcfe3ff, 0x7c7462, 1.5));

const sheet = qs.has('sheet') ? MOVEMENTS[Number(qs.get('sheet'))] : null;
const n = sheet ? 8 : 1;
const gap = 1.45;
const turn = (Number(qs.get('turn') ?? 0) * Math.PI) / 180;
const crowd = Array.from({ length: n }, (_, i) => {
  const a = createAvatar({ ...DEFAULT_LOOK, topColour: 3, adult: true });
  a.object.position.x = (i - (n - 1) / 2) * gap;
  a.object.rotation.y = turn;
  scene.add(a.object);
  return a;
});
const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 100);
const dist = n > 1 ? 13 : Number(qs.get('dist') ?? 4.6);
camera.position.set(0, 1.25, dist);
camera.lookAt(0, 0.95, 0);

let now = Number(qs.get('t') ?? 0);
function show(t: number): void {
  now = t;
  crowd.forEach((a, i) => {
    const pose = sheet ? poseIn(sheet, (i / (n - 1)) * (sheet.keys[sheet.keys.length - 1].t / (Number(qs.get('part') ?? 2)))) : mirrored(routineAt(t));
    for (let k = 0; k < 90; k++) a.update(1 / 30, { speed: 0, grounded: true, pose });
  });
  engine.resize(quality, camera);
  engine.render(scene, camera, null);
}
show(now);

/** One person in front of a camera, holding a pose: the picture a student's own camera would give. */
function stand(p: BodyPose): void {
  for (let k = 0; k < 40; k++) crowd[0].update(1 / 30, { speed: 0, grounded: true, pose: p });
  engine.resize(quality, camera);
  engine.render(scene, camera, null);
}
const HANDS_UP = arms({ upper: [0.8, -0.3, 0.1], fore: [0.15, 0.98, 0.1] });
/** what the made-up student does: follows well, does it half as far, stands still, does it the wrong way round, or does the movement three further on */
const WAYS: Record<string, (i: number, t: number) => BodyPose> = {
  good: (i, t) => poseIn(MOVEMENTS[i], t - 0.4),
  late: (i, t) => poseIn(MOVEMENTS[i], t - 1.1),
  half: (i, t) => between(STANDING, poseIn(MOVEMENTS[i], t - 0.4), 0.5),
  still: () => STANDING,
  mirror: (i, t) => mirrored(poseIn(MOVEMENTS[i], t - 0.4)),
  wrong: (i, t) => poseIn(MOVEMENTS[(i + 3) % MOVEMENTS.length], t),
};

/* the tracker, asked about whatever is on the canvas */
let worker: Worker | null = null;
const api = {
  show,
  now: () => now,
  async open(): Promise<string> {
    worker = new Worker(new URL('../pose/pose-worker.js', location.href));
    return new Promise((done) => {
      worker!.onmessage = (e) => done(JSON.stringify(e.data));
      worker!.onerror = (e) => done(`error ${e.message}`);
      worker!.postMessage({ type: 'open', base: new URL('../pose/', location.href).href });
    });
  },
  async look(at: number): Promise<{ took: number; joints: number[] | null }> {
    engine.render(scene, camera, null);
    const image = await createImageBitmap(canvas, { resizeWidth: 640, resizeHeight: 360 });
    return new Promise((done) => {
      worker!.onmessage = (e) => done({ took: e.data.took, joints: e.data.joints ? [...e.data.joints] : null });
      worker!.postMessage({ type: 'frame', image, at }, [image]);
    });
  },
  /** the picture of the student at a moment of a movement, or with both hands up, as a data URL */
  frame(way: string, i: number, t: number): string {
    stand(way === 'hands' ? HANDS_UP : WAYS[way](i, t));
    return canvas.toDataURL('image/jpeg', 0.85);
  },
  /** a whole movement in front of the real tracker: the points it earns */
  async mark(way: string, i: number, step = 0.15): Promise<{ points: number; seen: number; took: number; turns: string }> {
    const judge = new Judge();
    stand(HANDS_UP);
    const first = await api.look((clock += 200));
    const tilt = tiltOf(first.joints ? new Float32Array(first.joints) : null) ?? 0;
    judge.begin(i);
    let [n, seen, took] = [0, 0, 0];
    const turns: string[] = [];
    for (let t = step; t < LENGTH + 1.2; t += step) {
      stand(WAYS[way](i, t));
      const l = await api.look((clock += step * 1000));
      const m = measure(l.joints ? new Float32Array(l.joints) : null, canvas.width / canvas.height, tilt);
      judge.add(t, m);
      n++;
      took += l.took;
      if (m) seen++;
      turns.push(`${t.toFixed(1)}:${(m?.yaw ?? 9).toFixed(2)}/${WAYS[way](i, t).headYaw.toFixed(2)}/${judge.form.toFixed(2)}`);
    }
    judge.finish();
    return { points: judge.points[i], seen: seen / n, took: took / n, turns: turns.join(' ') };
  },
};
let clock = 1000;
Object.assign(window, { pose: api });
document.documentElement.dataset.ready = '1';
