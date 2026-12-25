// The morning class on the court of the Chinese medicine hall: the eight movements of the Baduanjin (八段锦),
// followed from the leader on the stage. With a camera the student does the movements themselves, and their
// own character does what they do; the closer they follow, the more points. Without one they follow by hand,
// leading their character with the pointer or the arrow keys, for up to half the points.
import * as THREE from 'three';
import { fitShot } from '../stations/arrows';
import { Hands, onPlane } from '../stations/hands';
import type { SimContext } from '../stations/sims/types';
import { forget, remember } from '../core/comeBack';
import { sparePaintings } from '../core/painted';
import type { CameraShot } from '../core/types';
import type { BodyPose } from '../pose/body';
import { BodyCamera, type Trouble } from '../pose/camera';
import { BEHIND, BY_HAND, FULL, HandJudge, Judge, leadAt } from '../pose/judge';
import { follow, measure, poseFrom, tiltOf, type Shape } from '../pose/measure';
import { LENGTH, MOVEMENTS, PAUSE, placeIn, poseIn, routineAt, STANDING, TOTAL } from '../pose/routine';
import { CLASS_RIG, type ClassRig } from '../world/tcm/class';
import { CLASS, LEADER } from '../world/tcm/layout';
import { ClassMirror } from './classMirror';
import { ClassMusic } from './classMusic';
import type { MiniControl, MiniFactory, MiniHud, MiniMode } from './types';

/** seconds before the first movement is named */
const LEAD_IN = 1;
/** hands above the shoulders for this long begin the class */
const READY = 0.9;
/** how fast the arrow keys and buttons move the pointer, in metres a press */
const NUDGE = 0.1;

const SAYS: Record<Trouble, string> = {
  unavailable: 'The camera cannot be used here. You can still join by hand.',
  blocked: 'The camera was not allowed. If you have just been asked about it, allow it and join again. Inside an app this page may not be allowed to use the camera: open the page in your browser instead. Or join by hand.',
  none: 'No camera was found on this device. You can still join by hand.',
  busy: 'The camera is busy with another program. Close it and join again, or join by hand.',
  files: 'The part that watches your movements could not be loaded. You can still join by hand.',
};

const word = (form: number): string => (form >= 0.8 ? 'Excellent' : form >= 0.6 ? 'Good' : form >= 0.35 ? 'Getting there' : `Watch ${LEADER.name}`);

type Stage = 'waiting' | 'opening' | 'trouble' | 'place' | 'class' | 'over';

export const createMorningClass: MiniFactory = (ctx: SimContext, seed: number) => {
  const rig = ctx.world.rigs[CLASS_RIG] as ClassRig;
  const wide: CameraShot = { position: new THREE.Vector3(...CLASS.shot.position), target: new THREE.Vector3(...CLASS.shot.target), fov: CLASS.shot.fov };
  // on a tall screen the student and the leader fill the width, and the others stand outside the picture
  const tall: CameraShot = { ...wide, target: new THREE.Vector3(CLASS.shot.target[0], CLASS.shot.target[1], (LEADER.z + CLASS.you.z) / 2) };
  const place = new THREE.Vector3(CLASS.you.x, 0, CLASS.you.z);
  const overHead = place.clone().setY(1.78);
  /** everyone faces the leader, to the west */
  const facing = -Math.PI / 2;

  let stage: Stage = 'waiting';
  let mode: MiniMode = 'hand';
  let trouble: Trouble | null = null;
  let clock = -LEAD_IN;
  let seconds = 0;
  let judge: Judge | HandJudge = new HandJudge();
  let music: ClassMusic | null = null;
  let flash: MiniHud['flash'] = null;
  let flashFor = 0;

  /* ---- by camera ---- */
  let camera: BodyCamera | null = null;
  let mirror: ClassMirror | null = null;
  let tilt = 0;
  let joints: Float32Array | null = null;
  let seen: Shape | null = null;
  let unseen = 0;
  let ready = 0;
  let lastLook = 0;
  /** the student's own character */
  let mine: BodyPose = STANDING;
  let wanted: BodyPose = STANDING;

  /* ---- by hand ---- */
  const at: [number, number] = [...leadAt(MOVEMENTS[0], 0)];
  let hands: Hands | null = null;
  const props = new THREE.Group();
  props.name = 'class-lead';
  let ring: THREE.Mesh | null = null;
  let dot: THREE.Mesh | null = null;
  const hit = new THREE.Vector3();
  /** the sheet the pointer moves over: upright, through the student's character, facing the camera */
  const sheetAt = place.clone().setY(1.1);
  const sheetFaces = new THREE.Vector3(1, 0, 0);
  /** from the person's own space (left, up) to the world: facing west, left is south */
  const put = (o: THREE.Object3D, p: readonly [number, number]): void => void o.position.set(place.x + 0.35, p[1], place.z + p[0]);

  function byHand(): void {
    mode = 'hand';
    judge = new HandJudge();
    const gold = new THREE.MeshBasicMaterial({ color: 0xffcf4a, transparent: true, opacity: 0.95, depthTest: false, toneMapped: false });
    const cyan = new THREE.MeshBasicMaterial({ color: 0x5fd3ee, transparent: true, opacity: 0.95, depthTest: false, toneMapped: false });
    ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 32).rotateY(Math.PI / 2), gold);
    dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), cyan);
    ring.renderOrder = dot.renderOrder = 8;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    sheet.position.copy(sheetAt);
    props.add(ring, dot, sheet);
    ctx.world.dynamic.add(props);
    hands = new Hands({ ...ctx, done: () => false }, ctx.world.dynamic);
    const move = (ray: THREE.Ray): void => {
      if (!onPlane(ray, sheetAt, sheetFaces, hit)) return;
      at[0] = THREE.MathUtils.clamp(hit.z - place.z, -1, 1);
      at[1] = THREE.MathUtils.clamp(hit.y, 0.1, 2.1);
    };
    hands.add({ object: sheet, onGrab: move, onDrag: move });
    hands.start();
    begin();
  }

  function begin(): void {
    stage = 'class';
    clock = -LEAD_IN;
    flash = null;
    ctx.sound('bell');
  }

  async function byCamera(): Promise<void> {
    mode = 'camera';
    judge = new Judge();
    stage = 'opening';
    camera = new BodyCamera();
    mirror = new ClassMirror(camera.video);
    remember('class');
    sparePaintings(true);
    const mineNow = camera;
    const wrong = await mineNow.open();
    if (camera !== mineNow || stage !== 'opening') return;
    if (wrong) {
      trouble = wrong;
      stage = 'trouble';
      if (wrong !== 'blocked') forget();
      shutCamera();
      return;
    }
    // a phone short of memory may load the page again while the camera is on: from here on too the student comes back to the class
    remember('class');
    stage = 'place';
    seconds = 0;
  }

  function shutCamera(): void {
    sparePaintings(false);
    camera?.close();
    camera = null;
    mirror = null;
    joints = null;
    seen = null;
  }

  /** What the tracker has found since the last frame. */
  function look(dt: number): void {
    if (!camera) return;
    camera.watch(clock);
    const l = camera.take();
    lastLook += dt;
    if (l) {
      lastLook = 0;
      joints = l.joints;
      seen = measure(joints, camera.aspect, tilt);
      if (seen) unseen = 0;
      if (stage === 'class' && judge instanceof Judge && judge.running >= 0) judge.add(l.tag - judge.running * (PAUSE + LENGTH) - PAUSE, seen);
      if (seen) {
        const { index } = placeIn(clock);
        // the heels are too low to be seen, so the character goes up on its toes when the student's head and shoulders rise
        const beat = !!MOVEMENTS[index].counts.heels && stage === 'class';
        if (seen.height !== null) floor = beat ? Math.min(floor + 0.0015, seen.height) : seen.height;
        wanted = poseFrom(seen, beat && seen.height !== null ? (seen.height - floor) / 0.05 : 0);
      }
    }
    if (!seen || lastLook > 1.5) unseen += dt;
    if (unseen > 1) wanted = STANDING;
    mine = follow(mine, wanted, 1 - Math.exp(-dt * 14));
  }
  let floor = 0;

  /** Both hands up beside the head: the student is in the picture and wants to start. */
  function waitForHands(dt: number): void {
    const up = !!seen && [0, 1].every((s) => !!seen!.fore[s as 0 | 1] && seen!.fore[s as 0 | 1]![1] > 0.45);
    ready = up ? ready + dt : Math.max(0, ready - dt * 2);
    if (ready < READY) return;
    tilt = tiltOf(joints) ?? 0;
    begin();
  }

  function pointer(dt: number): void {
    if (!ring || !dot) return;
    const { index, into } = placeIn(clock);
    const m = MOVEMENTS[index];
    const t = Math.max(0, Math.min(LENGTH, into));
    const lead = leadAt(m, t);
    // in the pause the ring glides to where the next movement starts, and the student's dot can go with it
    put(ring, lead);
    put(dot, at);
    if (judge instanceof HandJudge && into > 0) judge.add(into, at);
    // the character does whatever part of the movement the student's hand has led it to
    let [bestT, gap] = [t, Infinity];
    for (let k = Math.max(0, t - 1.6); k <= Math.min(LENGTH, t + 0.2); k += 0.1) {
      const [x, y] = leadAt(m, k);
      const g = Math.hypot((m.lead === 'hands' ? Math.abs(at[0]) : at[0]) - x, at[1] - y) + Math.abs(k - t) * 0.04;
      if (g < gap) [bestT, gap] = [k, g];
    }
    mine = follow(mine, into < 0 ? routineAt(clock) : gap < 0.6 ? poseIn(m, bestT) : STANDING, 1 - Math.exp(-dt * 8));
  }

  /** The class goes on: which movement is being judged, and when it is marked. */
  function teach(dt: number): void {
    const before = placeIn(clock);
    clock += dt;
    const { index, into } = placeIn(clock);
    if (into >= 0 && into < LENGTH && judge.running !== index && judge.points[index] === undefined) judge.begin(index);
    if (into >= -PAUSE && (index !== before.index || clock - dt < 0) && clock >= 0) ctx.sound('ping');
    // people follow a little behind, so a movement is marked a moment after the leader has finished it
    const j = judge.running;
    const late = mode === 'camera' ? BEHIND + 0.15 : 0.1;
    if (j >= 0 && clock > (j + 1) * (PAUSE + LENGTH) + late) {
      judge.finish();
      const p = judge.points[j];
      const of = mode === 'camera' ? FULL : BY_HAND;
      flash = { tone: p >= of * 0.35 ? 'right' : 'wrong', text: p >= of * 0.35 ? `${MOVEMENTS[j].name}: ${p} points` : `${MOVEMENTS[j].name}: ${p} points. Watch ${LEADER.name} and follow along.` };
      flashFor = 2.2;
      if (j === MOVEMENTS.length - 1) {
        stage = 'over';
        ctx.sound('bell');
      }
    }
  }

  /** Through the class and the few seconds after it, while the last mark is shown and the music fades. */
  function keepTime(dt: number): void {
    if (stage === 'over') clock += dt;
    flashFor -= dt;
    if (flashFor <= 0) flash = null;
    music?.update(Math.max(0, clock), Math.max(0, Math.min(1, (clock + LEAD_IN) / 2, (TOTAL + 1.5 - clock) / 2)));
    rig.lead(Math.max(0, clock));
  }

  /** What the line under the mirror says. */
  function mirrorSays(): string {
    if (stage === 'opening') return 'Getting ready';
    if (unseen > 0.8) return 'I cannot see you';
    if (stage === 'place') return ready > 0 ? 'Hold it there' : 'Raise both hands';
    if (seen && seen.fore.some((f) => !f) && seen.below > 0.45) return 'Keep both arms in the picture';
    return word(judge.form);
  }

  const button = (id: string, label: string, extra: Partial<MiniControl>, run: () => void): MiniControl => ({ id, label, ...extra, run });
  const steer: MiniControl[] = [
    button('left', 'Left', { icon: 'left', repeat: true, keys: ['ArrowLeft'] }, () => (at[0] = Math.min(1, at[0] + NUDGE))),
    button('up', 'Up', { icon: 'up', repeat: true, keys: ['ArrowUp'] }, () => (at[1] = Math.min(2.1, at[1] + NUDGE))),
    button('down', 'Down', { icon: 'down', repeat: true, keys: ['ArrowDown'] }, () => (at[1] = Math.max(0.1, at[1] - NUDGE))),
    button('right', 'Right', { icon: 'right', repeat: true, keys: ['ArrowRight'] }, () => (at[0] = Math.max(-1, at[0] - NUDGE))),
  ];
  const giveUp: MiniControl[] = [button('by-hand', 'Join by hand', { main: true }, () => (shutCamera(), (trouble = null), byHand()))];

  return {
    get shot() {
      const a = ctx.camera.aspect;
      if (a >= 1.25) return wide;
      const d = tall.position.distanceTo(tall.target);
      const fov = THREE.MathUtils.radToDeg(Math.atan(1.55 / (d * a))) * 2;
      return a > 0.4 ? { ...tall, fov: Math.max(CLASS.shot.fov, fov) } : fitShot(tall, a, 1.55);
    },
    start(how: MiniMode = 'hand') {
      if (stage !== 'waiting') return;
      music = new ClassMusic(ctx.voice, seed);
      if (how === 'camera') void byCamera();
      else byHand();
    },
    update(dt) {
      seconds += dt;
      look(dt);
      if (stage === 'place') waitForHands(dt);
      else if (stage === 'class') teach(dt);
      if (stage === 'class' || stage === 'over') keepTime(dt);
      if (mode === 'hand' && stage === 'class') {
        pointer(dt);
        hands?.update(dt);
      }
      mirror?.draw(joints, camera?.aspect ?? 4 / 3, stage === 'class' ? judge.form : ready / READY, mirrorSays());
    },
    hud(): MiniHud {
      const { index, into } = placeIn(clock);
      const m = MOVEMENTS[index];
      const task =
        stage === 'opening'
          ? 'Getting the camera ready. The first time takes a moment.'
          : stage === 'trouble'
            ? SAYS[trouble ?? 'unavailable']
            : stage === 'place'
              ? seconds > 14 && !seen
                ? 'I cannot see you yet. Face the camera, with light on you and nobody else in the picture.'
                : 'Stand back until your head and arms fit in the mirror. Then raise both hands to begin.'
              : into < 0
                ? `Next: ${m.name}. ${m.cue}`
                : m.cue;
      return {
        timeLeft: null,
        progress: stage === 'class' ? Math.max(0, Math.min(1, into / LENGTH)) : stage === 'place' ? Math.min(1, ready / READY) : 0,
        score: judge.total,
        round: index + 1,
        task,
        readout: [
          { label: `Movement ${index + 1} · ${m.zh}`, value: m.name },
          { label: 'Your form', value: stage !== 'class' && stage !== 'over' ? 'Not started yet' : mode === 'camera' && unseen > 0.8 ? 'I cannot see you' : word(judge.form) },
        ],
        controls: stage === 'trouble' ? giveUp : mode === 'hand' ? steer : [],
        // in the pause before a movement, which of the class is the student's own character
        labels: into < 0 || stage !== 'class' ? [{ id: 'you', text: 'You', position: overHead }] : [],
        flash,
      };
    },
    me: () => ({ position: place, facing, pose: stage === 'waiting' ? routineAt(0) : mine }),
    get panel() {
      return mirror?.element ?? null;
    },
    get over() {
      return stage === 'over' && flashFor < 0.8;
    },
    get score() {
      return judge.total;
    },
    stop() {
      stage = 'over';
      forget();
      shutCamera();
      music?.stop();
      music = null;
      hands?.dispose();
      hands = null;
      props.removeFromParent();
      props.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
      });
      props.clear();
      ring = dot = null;
      rig.lead(null);
    },
  };
};
