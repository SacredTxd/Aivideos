// Lamp striker on the high striker: a lamp lights beside the rail, the player raises the head of the mallet by
// hand to the height that will just send the puck there, and lets it fall. The model (lampStrikerModel.ts)
// holds the rounds, the clock and the score; this file reads the hand and moves the exhibit. It adds, for as
// long as the game runs, a scale beside the mallet, a collar that shows how heavy the head is, and the lamp.
import * as THREE from 'three';
import { merge, place, tint } from '../core/geo';
import { MINIGAMES } from '../game/data';
import { fittedShot } from '../stations/arrows';
import { STRIKER } from '../stations/data/fair/fair-high-striker';
import { Hands, onPlane } from '../stations/hands';
import type { SimLabel } from '../stations/sims/types';
import { BODY } from '../world/campus/base/signs';
import { PIVOT, RAIL_X, RAIL_Z, REST, type StrikerRig } from '../world/exhibits/fair/fair-high-striker';
import { localView } from '../world/fair/views';
import { LAMP, LampStrikerModel, joules, type Outcome } from './lampStrikerModel';
import type { MiniFactory, MiniHud } from './types';

const ID = 'lamp-striker';
const kg = (m: number) => `${Number.isInteger(m) && m >= 5 ? m : m.toFixed(1)} kg`;
const lampAt = (h: number) => `${h.toFixed(1)} m`;
const high = (h: number) => `${Number.isInteger(Math.round(h * 100) / 10) ? h.toFixed(1) : h.toFixed(2)} m`;
/** the whole tower with the mallet beside it: both are watched at once. On a wide window the panel stands at the side and the tower has the full height */
const view = (fov: number) => ({ position: [0.9, 3.0, 10.2] as [number, number, number], target: [0.9, 2.9, 0] as [number, number, number], fov });
const WIDE = 5 / 4;
const FACING = new THREE.Vector3(0, 0, 1);
/** the scale beside the mallet: its middle, its width, and how far it goes, in metres above the pad */
const SCALE = { x: 0.76, z: 0.02, w: 0.26, from: -0.06, to: 0.96 };
const AMBER = 0xffb21f;
const GREEN = 0x35d07f;
const INK = '#14213a';

/** What the game adds to the exhibit. */
function buildExtras(rig: StrikerRig) {
  const scaleCanvas = document.createElement('canvas');
  const px = 330;
  scaleCanvas.width = Math.round(SCALE.w * px);
  scaleCanvas.height = Math.round((SCALE.to - SCALE.from) * px);
  const c = scaleCanvas.getContext('2d')!;
  const y = (metres: number) => scaleCanvas.height - ((metres - SCALE.from) / (SCALE.to - SCALE.from)) * scaleCanvas.height;
  c.fillStyle = '#f4f1e8';
  c.fillRect(0, 0, scaleCanvas.width, scaleCanvas.height);
  c.textBaseline = 'middle';
  for (let i = 0; i <= Math.round(LAMP.max / LAMP.step); i++) {
    const metres = i * LAMP.step;
    const tenth = i % 2 === 0;
    c.strokeStyle = INK;
    c.lineWidth = tenth ? 3 : 1.5;
    c.beginPath();
    c.moveTo(scaleCanvas.width, y(metres));
    c.lineTo(scaleCanvas.width * (tenth ? 0.7 : 0.82), y(metres));
    c.stroke();
    if (i % 4 === 0) {
      c.fillStyle = INK;
      c.font = `800 ${scaleCanvas.width * 0.3}px ${BODY}`;
      c.fillText(metres.toFixed(1), scaleCanvas.width * 0.08, y(metres));
    }
  }
  const map = new THREE.CanvasTexture(scaleCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(SCALE.w, SCALE.to - SCALE.from), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }));
  plate.position.set(SCALE.x, PIVOT.y + (SCALE.from + SCALE.to) / 2, SCALE.z);

  // a back to the scale, the bracket of the lamp, and a pointer that runs from the scale to the head
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 });
  const solid = (list: [THREE.BufferGeometry, number][]) => {
    const parts = list.map(([g, colour]) => tint(g, colour));
    const mesh = new THREE.Mesh(merge(parts), paint);
    parts.forEach((p) => p.dispose());
    mesh.castShadow = true;
    return mesh;
  };
  const back = solid([[place(new THREE.BoxGeometry(SCALE.w + 0.05, PIVOT.y + SCALE.to + 0.03 - 0.5, 0.03), SCALE.x, (PIVOT.y + SCALE.to + 0.03 + 0.5) / 2, SCALE.z - 0.02), 0x26303b]]);
  const pointer = solid([[new THREE.BoxGeometry(1, 0.018, 0.018).translate(0.5, 0, 0), 0xd9412f]]);
  pointer.castShadow = false;

  // the lamp: a bulb on a bracket to the right of the rail, and a bright line across the rail at its height
  const lamp = new THREE.Group();
  const glow = new THREE.MeshStandardMaterial({ color: 0x3a2a08, emissive: AMBER, emissiveIntensity: 1.6, roughness: 0.4 });
  const shapes = [new THREE.SphereGeometry(0.11, 18, 12).translate(0.3, 0, 0), new THREE.BoxGeometry(0.74, 0.026, 0.02).translate(-0.3, 0, -0.045)];
  const bulb = new THREE.Mesh(merge(shapes), glow);
  shapes.forEach((g) => g.dispose());
  const bracket = solid([[new THREE.BoxGeometry(0.2, 0.05, 0.05).translate(0.12, 0, -0.06), 0x2c3035]]);
  bracket.castShadow = false;
  lamp.add(bulb, bracket);
  lamp.position.set(RAIL_X, REST, RAIL_Z);

  // the collar round the head: the heavier the head, the bigger (it has the volume of the extra mass)
  const collar = solid([[new THREE.BoxGeometry(1, 1, 1), 0x8c2a98], [place(new THREE.BoxGeometry(1.02, 0.16, 1.02), 0, 0, 0), 0xf2b824]]);
  rig.grips.mallet.parent!.add(collar);
  rig.root.add(plate, back, pointer, lamp);

  return {
    setHead(mass: number) {
      const k = Math.cbrt(mass / STRIKER.head);
      collar.visible = mass > STRIKER.head;
      collar.scale.set(0.24 * k, 0.3 * k, 0.24 * k);
      // its foot stays level with the foot of the head
      collar.position.set(-STRIKER.handle, 0.15 * k - 0.15, 0);
    },
    setPointer(angle: number) {
      const from = SCALE.x + SCALE.w / 2;
      const headX = PIVOT.x - STRIKER.handle * Math.cos(angle);
      pointer.position.set(from, PIVOT.y + STRIKER.handle * Math.sin(angle), SCALE.z);
      pointer.scale.x = Math.max(0.02, headX - from);
    },
    setLamp(height: number, lit: boolean) {
      lamp.position.y = REST + height;
      glow.emissive.setHex(lit ? GREEN : AMBER);
      glow.emissiveIntensity = lit ? 2.6 : 1.6;
    },
    dispose() {
      for (const o of [plate, back, pointer, lamp, collar]) o.removeFromParent();
      for (const o of [plate, back, pointer, bulb, bracket, collar]) o.geometry.dispose();
      map.dispose();
      (plate.material as THREE.Material).dispose();
      paint.dispose();
      glow.dispose();
    },
  };
}

export const createLampStriker: MiniFactory = (ctx, seed) => {
  const rig = ctx.rig as StrikerRig;
  const game = MINIGAMES.find((g) => g.id === ID)!;
  const seconds = game.seconds ?? 90;
  const wide = fittedShot(localView(rig.root, view(42)), ctx.camera, 2.5);
  const tall = fittedShot(localView(rig.root, view(50)), ctx.camera, 2.5);
  const toLocal = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const tagAt = { head: new THREE.Vector3(), lamp: new THREE.Vector3() };
  let model: LampStrikerModel | null = null;
  let hands: Hands | null = null;
  let extras: ReturnType<typeof buildExtras> | null = null;
  let running = false;
  let round = 0;
  let heard: LampStrikerModel['phase'] = 'idle';
  /** the mallet as drawn: it follows the hand while it is held, and settles on a mark when let go */
  let shown = 0;
  let holding = false;
  let held = 0;
  let grabOffset = 0;
  let flashFor: Outcome | null = null;
  let flash: MiniHud['flash'] = null;

  /** the pointer's angle about the mallet's pivot, measured like the mallet's own */
  const pointerAngle = (world: THREE.Ray): number | null => {
    rig.root.updateWorldMatrix(true, false);
    ray.copy(world).applyMatrix4(toLocal.copy(rig.root.matrixWorld).invert());
    const p = onPlane(ray, rig.pivot, FACING, hit);
    return p ? Math.atan2(p.y - rig.pivot.y, rig.pivot.x - p.x) : null;
  };
  const top = Math.asin(LAMP.max / STRIKER.handle);
  const bottom = Math.asin(LAMP.min / STRIKER.handle);

  /** A new round: the head, the puck and the lamp of the round. */
  const dress = () => {
    if (!model || !extras) return;
    round = model.roundNumber;
    extras.setHead(model.round.head);
    rig.setMarks(null, null);
  };
  const pose = (dt: number) => {
    const m = model;
    if (!m || !extras) return;
    if (holding && !m.canMove) holding = false;
    const goal = holding ? held : m.angle;
    // a falling mallet is drawn exactly where it is; one being moved eases on to its mark
    const free = m.phase === 'falling' || m.phase === 'rising' || m.phase === 'lit' || m.phase === 'missed';
    shown = free || ctx.reducedMotion ? goal : shown + (goal - shown) * (1 - Math.exp(-dt * (holding ? 30 : 16)));
    rig.setMallet(shown);
    extras.setPointer(shown);
    rig.setPuck(STRIKER.pucks.indexOf(m.round.puck as 1), m.y);
    const after = m.last && (m.phase === 'lit' || m.phase === 'missed' || m.phase === 'resetting' || (m.phase === 'placing' && m.tries > 0));
    rig.setMarks(after && !m.last!.lit ? m.last!.height : null, null);
    extras.setLamp(m.round.lamp, m.phase === 'lit');
  };

  return {
    get shot() {
      return (ctx.camera.aspect >= WIDE ? wide : tall).get();
    },
    start() {
      if (running) return;
      running = true;
      rig.busy = true;
      rig.setCard(null);
      extras = buildExtras(rig);
      model = new LampStrikerModel(seed, seconds);
      model.start();
      shown = model.angle;
      dress();
      // the glowing ring shows what to take hold of until the mallet has been let fall once
      hands = new Hands({ ...ctx, done: () => !!model && (model.tries > 0 || model.roundNumber > 1) }, ctx.world.dynamic);
      hands.add({
        object: rig.grips.mallet,
        hint: true,
        enabled: () => !!model?.canMove,
        onGrab(world) {
          if (!model) return;
          const a = pointerAngle(world);
          held = shown;
          grabOffset = a === null ? 0 : shown - a;
          holding = true;
        },
        onDrag(world) {
          const a = pointerAngle(world);
          if (a === null || !model || !holding) return;
          held = Math.min(top, Math.max(bottom, a + grabOffset));
          model.raiseTo(STRIKER.handle * Math.sin(held));
        },
        onRelease() {
          holding = false;
        },
      });
      hands.start();
      pose(0);
    },
    update(dt) {
      if (!running || !model) return;
      model.step(dt);
      if (model.roundNumber !== round) dress();
      if (model.phase !== heard) {
        heard = model.phase;
        if (heard === 'rising') ctx.sound('thud');
        else if (heard === 'missed' && model.last?.rang) ctx.sound('bell');
      }
      pose(dt);
      hands?.update(dt);
    },
    hud(): MiniHud {
      const m = model;
      if (!m || m.phase === 'idle') return { timeLeft: seconds, score: 0, round: 1, task: '', readout: [], controls: [], labels: [], flash: null };
      const { head, puck, lamp } = m.round;
      const o = m.last;
      const showing = !!o && (m.phase === 'lit' || m.phase === 'missed' || m.phase === 'resetting' || (!o.lit && m.phase === 'placing' && m.tries > 0 && !m.moved));
      if (!showing) flashFor = null;
      else if (o && flashFor !== o) {
        flashFor = o;
        const low = o.free < lamp;
        flash = o.lit
          ? { tone: 'right', text: `${kg(head)} × 10 N/kg × ${m.raised.toFixed(2)} m = ${joules(o.energy)}, just enough for the lamp. +${o.points} points` }
          : { tone: 'wrong', text: o.rang && o.free > STRIKER.bell + 1e-9 ? `${joules(o.energy)} is enough to lift the ${kg(puck)} puck ${high(o.free)}, so it hit the bell. It needs less energy.` : `${joules(o.energy)} lifted the ${kg(puck)} puck ${high(o.height)}. It needs ${low ? 'more' : 'less'} energy.` };
      }
      const labels: SimLabel[] = [];
      if (running) {
        const at = rig.root;
        labels.push(
          // the head's tag on the right of it, clear of the scale; the lamp's on the left of the tower
          { id: 'mine', position: at.localToWorld(tagAt.head.set(PIVOT.x - STRIKER.handle * Math.cos(shown) + 0.75, PIVOT.y + STRIKER.handle * Math.sin(shown) + 0.2, PIVOT.z)), text: `${kg(head)} head`, sub: `${m.raised.toFixed(2)} m above the pad` },
          { id: 'fixed', position: at.localToWorld(tagAt.lamp.set(RAIL_X - 1.15, REST + lamp - 0.12, RAIL_Z)), text: lampAt(lamp), sub: 'lamp' },
        );
      }
      return {
        timeLeft: m.timeLeft,
        score: m.score,
        round: m.roundNumber,
        task: `Raise the ${kg(head)} head so that the ${kg(puck)} puck just reaches the lamp at ${lampAt(lamp)}, then let it fall.`,
        readout: [
          { label: 'Your mallet', value: `${kg(head)} head, raised ${m.raised.toFixed(2)} m` },
          { label: 'Puck', value: `${kg(puck)}, lamp at ${lampAt(lamp)}` },
        ],
        controls: [
          { id: 'down', label: 'Lower', icon: 'down', repeat: true, keys: ['ArrowDown', 'KeyS', 'ArrowLeft'], disabled: !m.canNudge(-1), run: () => m.nudge(-1) },
          { id: 'release', label: 'Let go', main: true, disabled: !m.canRelease, run: () => void m.release() },
          { id: 'up', label: 'Raise', icon: 'up', repeat: true, keys: ['ArrowUp', 'KeyW', 'ArrowRight'], disabled: !m.canNudge(1), run: () => m.nudge(1) },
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
      hands?.dispose();
      hands = null;
      extras?.dispose();
      extras = null;
      // the exhibit goes back to how the station leaves it
      rig.setMallet(0);
      rig.setPuck(STRIKER.pucks.indexOf(STRIKER.standard), 0);
      rig.setMarks(null, null);
      rig.setCard(null);
      rig.busy = false;
    },
  };
};
