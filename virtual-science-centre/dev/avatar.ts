// Test page for the character: a line-up of looks in one animation state, for screenshots.
// ?pick=0,2,5 (only these from the set)  ?turn=degrees (each character about its own feet)  ?gap=metres  ?dist=metres
// ?set=mix|skin|hair|headwear|outfits|glasses|npc|one|bad  ?look=skin,hair,hairColour,headwear,glasses,outfit,top,bottom (with set=one)
// ?anim=idle|slow|walk|jog|run|jump|talk|wave  ?t=seconds  ?cam=front|side|back|quarter|face|high  ?q=low|medium|high
import * as THREE from 'three';
import { QUALITY, isQualityName } from '../src/core/quality';
import { createEngine } from '../src/core/renderer';
import { LOOK_OPTIONS, NPC_LOOKS, createAvatar } from '../src/player/avatar';
import { DEFAULT_LOOK, type Avatar, type AvatarState, type NpcLook } from '../src/player/avatarTypes';

const qs = new URLSearchParams(location.search);
const canvas = document.getElementById('view') as HTMLCanvasElement;
const engine = createEngine(canvas);
const qName = qs.get('q');
const quality = QUALITY[isQualityName(qName) ? qName : 'high'];

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa9c9e6);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb9b3a4, roughness: 0.95 }));
ground.receiveShadow = true;
scene.add(ground);
const sun = new THREE.DirectionalLight(0xfff1dc, 3.2);
sun.position.set(6, 9, 7);
sun.castShadow = quality.shadows;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun, new THREE.HemisphereLight(0xcfe3ff, 0x7c7462, 1.3));
scene.environment = engine.envFromScene(scene, new THREE.Vector3(0, 1.5, 0));

const L = (o: Partial<NpcLook>): NpcLook => ({ ...DEFAULT_LOOK, ...o });
const sets: Record<string, NpcLook[]> = {
  mix: [L({}), L({ skin: 0, hair: 2, hairColour: 4, outfit: 1, topColour: 3, bottomColour: 4 }), L({ skin: 4, hair: 4, outfit: 3, topColour: 5, bottomColour: 1 }), L({ skin: 3, hair: 0, headwear: 3, outfit: 0, topColour: 2, bottomColour: 3 }), L({ skin: 1, hair: 3, hairColour: 2, glasses: 1, outfit: 2, topColour: 6, bottomColour: 5 }), L({ skin: 2, headwear: 2, outfit: 4, topColour: 1, bottomColour: 0 }), L({ skin: 5, hair: 6, glasses: 2, outfit: 5, topColour: 4, bottomColour: 2 })],
  skin: LOOK_OPTIONS.skin.map((_, i) => L({ skin: i, hair: i % LOOK_OPTIONS.hair.length, topColour: i })),
  hair: LOOK_OPTIONS.hair.map((_, i) => L({ hair: i, hairColour: i % LOOK_OPTIONS.hairColour.length, skin: (i * 2) % 6, topColour: i })),
  headwear: [...LOOK_OPTIONS.headwear.map((_, i) => L({ headwear: i, hair: 3, skin: (i + 1) % 6, topColour: i + 1 })), L({ headwear: 1, hair: 4, skin: 4 }), L({ headwear: 4, hair: 5, skin: 0, hairColour: 3 }), L({ headwear: 1, hair: 2, skin: 1, hairColour: 4 })],
  outfits: LOOK_OPTIONS.outfit.map((_, i) => L({ outfit: i, topColour: i, bottomColour: i % 6, hair: (i + 1) % 8, skin: (i * 5 + 2) % 6 })),
  glasses: [L({ glasses: 1 }), L({ glasses: 2, skin: 4, hair: 0 }), L({ glasses: 1, headwear: 2, skin: 3 }), L({ glasses: 2, headwear: 1, skin: 0, hair: 2 })],
  npc: [NPC_LOOKS.guide, NPC_LOOKS.gardener, L({})],
  one: [L(Object.fromEntries((qs.get('look') ?? '').split(',').filter(Boolean).map((v, i) => [Object.keys(DEFAULT_LOOK)[i], Number(v)])))],
  bad: [L({ skin: 99, hair: -3, hairColour: 1.5, headwear: NaN, glasses: 7, outfit: 42, topColour: -1, bottomColour: 1e9 })],
};
const pick = (qs.get('pick') ?? '').split(',').filter(Boolean).map(Number);
const all = sets[qs.get('set') ?? 'mix'] ?? sets.mix;
const looks = pick.length ? pick.map((i) => all[i]).filter(Boolean) : all;
const gap = Number(qs.get('gap') ?? 0.8);
const avatars: Avatar[] = looks.map((look, i) => {
  const a = createAvatar(look);
  a.object.position.x = (i - (looks.length - 1) / 2) * gap;
  a.object.rotation.y = (Number(qs.get('turn') ?? 0) * Math.PI) / 180;
  scene.add(a.object);
  return a;
});

const anim = qs.get('anim') ?? 'idle';
const state: AvatarState = {
  speed: { idle: 0, slow: 1.4, walk: 3.2, jog: 3.2, run: 5.6, jump: 2, talk: 0, wave: 0 }[anim] ?? Number(qs.get('speed') ?? 0),
  grounded: anim !== 'jump',
  talking: anim === 'talk',
  waving: anim === 'wave',
};
function step(seconds: number, dt = 1 / 60): void {
  for (let t = 0; t < seconds - 1e-9; t += dt) for (const a of avatars) a.update(dt, state);
}
if (anim === 'jump') for (const a of avatars) a.object.position.y = 0.55;
step(Number(qs.get('t') ?? 2));
// ?stagger=seconds: each character is that much further on than the one before, to see a whole cycle at once
const stagger = Number(qs.get('stagger') ?? 0);
if (stagger) avatars.forEach((a, i) => { for (let t = 0; t < i * stagger - 1e-9; t += 1 / 120) a.update(1 / 120, state); });

const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 100);
const width = Math.max(1.2, looks.length * gap);
const cam = qs.get('cam') ?? 'front';
const dist = Number(qs.get('dist') ?? 0) || (cam === 'face' ? 1.25 : Math.max(4.2, width * 1.25));
const look = new THREE.Vector3(0, cam === 'face' ? avatars[0].height - 0.14 : 0.86, 0);
const dir = { front: [0, 0.12, 1], side: [1, 0.1, 0.02], back: [0, 0.12, -1], quarter: [0.62, 0.16, 0.78], rear: [-0.6, 0.16, -0.8], face: [0.25, 0.02, 1], high: [0.3, 0.9, 1] }[cam] ?? [0, 0.12, 1];
camera.position.copy(look).add(new THREE.Vector3(...dir).normalize().multiplyScalar(dist));
camera.lookAt(look);

function frame(): void {
  requestAnimationFrame(frame);
  engine.resize(quality, camera);
  engine.render(scene, camera, quality.bloom ? { strength: 0.3, threshold: 1.15 } : null);
}
requestAnimationFrame(frame);

/** How far the planted part of each foot slides along the ground at a given speed, over a few seconds. */
function slide(speed: number): { speed: number; maxSlide: number; meanSlide: number; steps: number; lowest: number; highest: number } {
  const a = createAvatar(L({}));
  scene.add(a.object);
  a.object.position.set(0, 0, 30);
  const mesh = a.object.getObjectByName('avatar-body') as THREE.SkinnedMesh;
  const feet = ['footL', 'footR'].map((n) => mesh.skeleton.getBoneByName(n)!);
  const toes = ['toeL', 'toeR'].map((n) => mesh.skeleton.getBoneByName(n)!);
  const s: AvatarState = { speed, grounded: true };
  const dt = 1 / 240;
  for (let t = 0; t < 2; t += dt) a.update(dt, s);
  const heel = new THREE.Vector3();
  const ball = new THREE.Vector3();
  const prev = feet.map(() => ({ part: '', z: 0 }));
  const run = feet.map(() => 0);
  const done: number[] = [];
  let lowest = Infinity;
  let highest = -Infinity;
  for (let t = 0, travelled = 0; t < 6; t += dt) {
    a.update(dt, s);
    travelled += speed * dt;
    a.object.updateMatrixWorld(true);
    feet.forEach((f, i) => {
      f.localToWorld(heel.set(0, -0.085, -0.05));
      toes[i].localToWorld(ball.set(0, -0.014, 0));
      const low = heel.y < ball.y ? heel : ball;
      const part = low === heel ? 'heel' : 'ball';
      lowest = Math.min(lowest, low.y);
      const down = low.y < 0.004;
      const z = low.z + travelled;
      if (down && prev[i].part === part) run[i] += Math.abs(z - prev[i].z);
      if (!down && prev[i].part) {
        done.push(run[i]);
        run[i] = 0;
      }
      prev[i] = { part: down ? part : '', z };
      if (!down) highest = Math.max(highest, low.y);
    });
  }
  a.object.removeFromParent();
  a.dispose();
  return { speed, maxSlide: +Math.max(0, ...done).toFixed(4), meanSlide: +(done.reduce((x, y) => x + y, 0) / Math.max(1, done.length)).toFixed(4), steps: done.length, lowest: +lowest.toFixed(4), highest: +highest.toFixed(3) };
}

Object.assign(window, {
  __step: step,
  __slide: slide,
  __info: () => {
    const meshes = avatars.map((a) => a.object.getObjectByName('avatar-body') as THREE.SkinnedMesh);
    return { frame: engine.info(), characters: meshes.map((m, i) => ({ triangles: (m.geometry.index?.count ?? 0) / 3, vertices: m.geometry.getAttribute('position').count, height: +avatars[i].height.toFixed(3) })) };
  },
  __avatars: avatars,
});
document.documentElement.dataset.ready = '1';
