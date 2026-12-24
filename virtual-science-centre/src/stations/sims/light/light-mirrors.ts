// Mirrors and a laser station: the student turns each mirror on its turntable (drag it round with the mouse
// or a finger, or use the buttons) and the laser beam is followed from mirror to mirror. At every mirror the
// normal is drawn and the angle of incidence and the angle of reflection are shown, both measured from the
// normal. The model (light-mirrors.model.ts) holds the working; this file reads the hand and draws the beam.
import * as THREE from 'three';
import type { MirrorsRig } from '../../../world/exhibits/light/light-mirrors';
import { fittedShot } from '../../arrows';
import { Hands, Turner, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { BENCH, MirrorsModel, angleOf, type Bounce } from './light-mirrors.model';

const RAD = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
/** the most bars the beam, its glow and the normals can need */
const BARS = 24;
/** how many triangles draw each angle's sector, and the sector's radius in metres */
const SLICES = 10;
const SECTOR = 0.17;
const INCIDENT = 0xffc21a;
const REFLECTED = 0x35c8ec;

const degrees = (v: number): string => `${Math.round(v)}°`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as MirrorsRig;
  const model = new MirrorsModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  // on a narrow screen the camera stays under the laser room's own beams overhead
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.8, 3.6);
  const turners = BENCH.mirrors.map(() => new Turner(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()));
  /** each mirror's angle as the hand has turned it, before it settles on a whole degree */
  const raw = model.angles.slice();
  const tagAt = BENCH.mirrors.map(() => new THREE.Vector3());
  const laserAt = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  let holder: THREE.Group | null = null;
  let bars: THREE.InstancedMesh | null = null;
  let sectors: THREE.Mesh | null = null;
  let running = false;
  let drawn = '';

  const handles: Handle[] = BENCH.mirrors.map((_, i) =>
    hands.add({
      object: rig.turntables[i],
      hint: true,
      onGrab(ray) {
        raw[i] = model.angles[i];
        turners[i].grab(ray);
      },
      onDrag(ray) {
        raw[i] += turners[i].drag(ray) / RAD;
        model.set(i, raw[i]);
      },
    }),
  );

  /** one bar from a point of the bench to another, at the beam's height */
  const bar = (n: number, x0: number, z0: number, x1: number, z1: number, thick: number, colour: number, level: number): void => {
    if (!bars) return;
    const len = Math.hypot(x1 - x0, z1 - z0);
    q.setFromAxisAngle(UP, Math.atan2(-(z1 - z0), x1 - x0));
    m.compose(p.set((x0 + x1) / 2, rig.beamY, (z0 + z1) / 2), q, s.set(Math.max(len, 1e-4), thick, thick));
    bars.setMatrixAt(n, m);
    bars.setColorAt(n, c.setHex(colour).multiplyScalar(level));
  };

  /** the sector between the normal and a ray, as a fan of triangles just under the beam */
  const fan = (pos: Float32Array, col: Float32Array, at: number, b: Bounce, ray: { x: number; z: number }, colour: number): number => {
    const a0 = angleOf(b.normal) * RAD;
    let turn = angleOf(ray) * RAD - a0;
    if (turn > Math.PI) turn -= Math.PI * 2;
    else if (turn < -Math.PI) turn += Math.PI * 2;
    c.setHex(colour);
    const y = rig.beamY - 0.012;
    for (let i = 0; i < SLICES; i++) {
      const a = a0 + (turn * i) / SLICES;
      const e = a0 + (turn * (i + 1)) / SLICES;
      const v = [b.at.x, y, b.at.z, b.at.x + Math.cos(a) * SECTOR, y, b.at.z - Math.sin(a) * SECTOR, b.at.x + Math.cos(e) * SECTOR, y, b.at.z - Math.sin(e) * SECTOR];
      for (let k = 0; k < 9; k++) pos[at * 9 + k] = v[k];
      for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], at * 9 + k * 3);
      at++;
    }
    return at;
  };

  /** Draw the beam, the normal at each mirror and the two angles there. */
  const draw = (): void => {
    if (!bars || !sectors) return;
    const path = model.path;
    let n = 0;
    for (let i = 0; i + 1 < path.points.length; i++) {
      const a = path.points[i];
      const b = path.points[i + 1];
      bar(n++, a.x, a.z, b.x, b.z, 0.012, 0xff2a1a, 1);
      bar(n++, a.x, a.z, b.x, b.z, 0.05, 0xff2a1a, 0.13);
    }
    const pos = sectors.geometry.attributes.position.array as Float32Array;
    const col = sectors.geometry.attributes.color.array as Float32Array;
    let tris = 0;
    for (const b of path.bounces) {
      // the normal: a white line from the mirror, at right angles to it
      bar(n++, b.at.x, b.at.z, b.at.x + b.normal.x * 0.36, b.at.z + b.normal.z * 0.36, 0.006, 0xffffff, 0.75);
      tris = fan(pos, col, tris, b, { x: -b.arrive.x, z: -b.arrive.z }, INCIDENT);
      tris = fan(pos, col, tris, b, b.leave, REFLECTED);
    }
    bars.count = n;
    bars.instanceMatrix.needsUpdate = true;
    if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
    sectors.geometry.setDrawRange(0, tris * 3);
    sectors.geometry.attributes.position.needsUpdate = true;
    sectors.geometry.attributes.color.needsUpdate = true;
    BENCH.targets.forEach((_, i) => rig.setTarget(i, i < model.done || (path.end === 'target' && path.target === i) ? 'lit' : i === model.done ? 'wanted' : 'off'));
    BENCH.mirrors.forEach((_, i) => rig.setAngle(i, model.angles[i]));
  };

  const bounceAt = (mirror: number): Bounce | undefined => model.path.bounces.find((b) => b.mirror === mirror);
  const mirrorText = (mirror: number): string => {
    const b = bounceAt(mirror);
    if (b) return `Angle of incidence ${degrees(b.incidence)}, angle of reflection ${degrees(b.reflection)}`;
    return model.path.back === mirror ? 'The beam meets its black back' : 'The beam does not reach it';
  };
  const nudge = (mirror: number, way: 1 | -1) => {
    // a button has done the turntable's job: its glowing ring is no longer needed
    const handle = handles[mirror];
    if (handle.hint) {
      hands.remove(handle);
      handle.hint = false;
      hands.add(handle);
    }
    model.nudge(mirror, way);
    raw[mirror] = model.angles[mirror];
    ctx.sound('tick');
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      BENCH.mirrors.forEach((_, i) => {
        rig.turntables[i].getWorldPosition(turners[i].centre);
        turners[i].axis.set(0, 1, 0).transformDirection(rig.root.matrixWorld);
        turners[i].zero.set(1, 0, 0).transformDirection(rig.root.matrixWorld);
      });
      laserAt.set(BENCH.laser.x, rig.beamY + 0.12, BENCH.laser.z + 0.2).applyMatrix4(rig.root.matrixWorld);
      // the beam, its glow and the normals: thin bars in the exhibit's own space, made here and freed in stop()
      holder = new THREE.Group();
      rig.root.getWorldPosition(holder.position);
      rig.root.getWorldQuaternion(holder.quaternion);
      bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false }), BARS);
      bars.frustumCulled = false;
      bars.renderOrder = 5;
      const geo = new THREE.BufferGeometry();
      const count = BENCH.mirrors.length * 2 * SLICES * 3;
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      sectors = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
      sectors.frustumCulled = false;
      sectors.renderOrder = 4;
      holder.add(sectors, bars);
      ctx.world.dynamic.add(holder);
      drawn = '';
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      if (model.step(dt)) {
        ctx.sound('ping');
        drawn = '';
      }
      const now = `${model.angles.join(',')},${model.done}`;
      if (now !== drawn) {
        drawn = now;
        draw();
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'At every mirror the angle of reflection equals the angle of incidence, both measured from the normal.';
      if (model.done === 0) return 'Drag each turntable round, or use the buttons. Send the beam off mirror A, then off mirror B, onto target 1. Watch the two angles at each mirror.';
      return 'Target 1 is lit. Now turn a mirror to move the beam onto target 2, and watch the two angles change together.';
    },
    readout(): SimReadout[] {
      return [
        ...BENCH.mirrors.map((mirror, i) => ({ label: `Mirror ${mirror.name}`, value: mirrorText(i) })),
        model.solved
          ? { label: 'Targets', value: 'Both lit', tone: 'ok' as const }
          : { label: 'Targets', value: model.done === 0 ? 'Light target 1 first' : 'Target 1 lit. Now light target 2' },
      ];
    },
    controls(): SimControl[] {
      return BENCH.mirrors.flatMap((mirror, i) => [
        { id: `${mirror.name.toLowerCase()}-anti`, label: `Mirror ${mirror.name} anticlockwise`, run: () => nudge(i, 1) },
        { id: `${mirror.name.toLowerCase()}-clock`, label: `Mirror ${mirror.name} clockwise`, run: () => nudge(i, -1) },
      ]);
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [{ id: 'laser', position: laserAt, text: 'Laser' }];
      for (const b of model.path.bounces) {
        tagAt[b.mirror].set(b.at.x + b.normal.x * 0.12, rig.beamY + 0.5, b.at.z + b.normal.z * 0.12).applyMatrix4(rig.root.matrixWorld);
        out.push({ id: `mirror-${b.mirror}`, position: tagAt[b.mirror], text: `i = ${degrees(b.incidence)}, r = ${degrees(b.reflection)}`, sub: 'both from the normal' });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      if (bars) {
        bars.geometry.dispose();
        (bars.material as THREE.Material).dispose();
        bars.dispose();
        bars = null;
      }
      if (sectors) {
        sectors.geometry.dispose();
        (sectors.material as THREE.Material).dispose();
        sectors = null;
      }
      holder?.removeFromParent();
      holder = null;
      BENCH.mirrors.forEach((mirror, i) => rig.setAngle(i, mirror.start));
      BENCH.targets.forEach((_, i) => rig.setTarget(i, 'off'));
      rig.setHighlight(false);
    },
  };
}
