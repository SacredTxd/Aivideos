// Refraction station: the student swings the laser ray box round the protractor ring (drag it, or use the
// buttons), and the ray is followed into the semicircular block. The normal is drawn at the point where the
// ray strikes the flat face, with the angle of incidence and the angle of refraction, both measured from the
// normal, and the weak reflected ray. A brass key notes a reading when the ray box sits on a marked angle; the
// glass block is lifted off and a tank of an unknown liquid put on by taking hold of either; and the liquid
// is named by tapping its row of the table on the board. The model (light-refraction.model.ts) holds the working.
import * as THREE from 'three';
import type { RefractionRig } from '../../../world/exhibits/light/light-refraction';
import { fittedShot } from '../../arrows';
import { Hands, onPlane, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { BENCH, LIQUIDS, RAD, RefractionModel, indexShown, nameOf, rays, working, type Liquid, type Vec } from './light-refraction.model';

const UP = new THREE.Vector3(0, 1, 0);
export const RAY = 0xff2a1a;
export const INCIDENT = 0xffc21a;
export const REFRACTED = 0x35c8ec;
const SLICES = 10;

/**
 * Rays and angles drawn on a bench: thin glowing bars and flat sectors in the exhibit's own space, at the
 * height of the ray. Make one in start() and dispose of it in stop(). (The optical fibre station uses it too.)
 */
export class Beams {
  private holder = new THREE.Group();
  private bars: THREE.InstancedMesh;
  private fans: THREE.Mesh;
  private n = 0;
  private tris = 0;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private p = new THREE.Vector3();
  private s = new THREE.Vector3();
  private c = new THREE.Color();

  constructor(root: THREE.Object3D, layer: THREE.Object3D, private y: number, private maxBars: number, private maxFans: number) {
    root.updateWorldMatrix(true, false);
    root.getWorldPosition(this.holder.position);
    root.getWorldQuaternion(this.holder.quaternion);
    this.bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false }), maxBars);
    this.bars.frustumCulled = false;
    this.bars.renderOrder = 5;
    this.bars.count = 0;
    const geo = new THREE.BufferGeometry();
    const count = Math.max(1, maxFans) * SLICES * 3;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setDrawRange(0, 0);
    this.fans = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    this.fans.frustumCulled = false;
    this.fans.renderOrder = 4;
    this.holder.add(this.fans, this.bars);
    layer.add(this.holder);
  }

  /** Start a fresh picture. */
  begin(): void {
    this.n = 0;
    this.tris = 0;
  }

  /** A bar from one point of the bench to another. `level` dims it: 1 is the full brightness of the colour. */
  bar(x0: number, z0: number, x1: number, z1: number, thick: number, colour: number, level: number): void {
    if (this.n >= this.maxBars || level <= 0.004) return;
    const len = Math.hypot(x1 - x0, z1 - z0);
    this.q.setFromAxisAngle(UP, Math.atan2(-(z1 - z0), x1 - x0));
    this.m.compose(this.p.set((x0 + x1) / 2, this.y, (z0 + z1) / 2), this.q, this.s.set(Math.max(len, 1e-4), thick, thick));
    this.bars.setMatrixAt(this.n, this.m);
    this.bars.setColorAt(this.n, this.c.setHex(colour).multiplyScalar(level));
    this.n++;
  }

  /** A ray of the laser: a bright core inside a faint glow. */
  ray(x0: number, z0: number, x1: number, z1: number, level = 1, colour = RAY): void {
    this.bar(x0, z0, x1, z1, 0.012, colour, level);
    this.bar(x0, z0, x1, z1, 0.05, colour, level * 0.13);
  }

  /** The sector between two directions (unit vectors) at a point, swept the short way round, just under the rays. */
  fan(x: number, z: number, from: Vec, to: Vec, radius: number, colour: number): void {
    if (this.tris + SLICES > this.maxFans * SLICES) return;
    const pos = this.fans.geometry.attributes.position.array as Float32Array;
    const col = this.fans.geometry.attributes.color.array as Float32Array;
    const a0 = Math.atan2(-from.z, from.x);
    let turn = Math.atan2(-to.z, to.x) - a0;
    if (turn > Math.PI) turn -= Math.PI * 2;
    else if (turn < -Math.PI) turn += Math.PI * 2;
    this.c.setHex(colour);
    const y = this.y - 0.012;
    for (let i = 0; i < SLICES; i++) {
      const a = a0 + (turn * i) / SLICES;
      const e = a0 + (turn * (i + 1)) / SLICES;
      const v = [x, y, z, x + Math.cos(a) * radius, y, z - Math.sin(a) * radius, x + Math.cos(e) * radius, y, z - Math.sin(e) * radius];
      for (let k = 0; k < 9; k++) pos[this.tris * 9 + k] = v[k];
      for (let k = 0; k < 3; k++) col.set([this.c.r, this.c.g, this.c.b], this.tris * 9 + k * 3);
      this.tris++;
    }
  }

  /** Show what has been drawn since begin(). */
  end(): void {
    this.bars.count = this.n;
    this.bars.instanceMatrix.needsUpdate = true;
    if (this.bars.instanceColor) this.bars.instanceColor.needsUpdate = true;
    this.fans.geometry.setDrawRange(0, this.tris * 3);
    this.fans.geometry.attributes.position.needsUpdate = true;
    this.fans.geometry.attributes.color.needsUpdate = true;
  }

  dispose(): void {
    this.holder.removeFromParent();
    this.bars.geometry.dispose();
    (this.bars.material as THREE.Material).dispose();
    this.bars.dispose();
    this.fans.geometry.dispose();
    (this.fans.material as THREE.Material).dispose();
  }
}

const NORMAL_NEAR: Vec = { x: 0, z: 1 };
const NORMAL_FAR: Vec = { x: 0, z: -1 };

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as RefractionRig;
  const model = new RefractionModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.75);
  const C = rig.centre;
  const inv = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const tags = { i: new THREE.Vector3(), r: new THREE.Vector3(), out: new THREE.Vector3() };
  let beams: Beams | null = null;
  let running = false;
  let drawn = '';
  /** a line that answers the last thing the student did, and how long it stays */
  let said = '';
  let saidFor = 0;
  let swapped = false;

  const say = (text: string): void => {
    said = text;
    saidFor = 7;
  };
  /** a button has done a handle's job: its glowing ring is no longer needed */
  const used = (handle: Handle): void => {
    if (!handle.hint) return;
    hands.remove(handle);
    handle.hint = false;
    hands.add(handle);
  };

  const swing = (to: number): void => {
    const before = model.angle;
    model.set(to);
    if (model.angle !== before && model.onMark) ctx.sound('tick');
  };
  const note = (): void => {
    const got = model.note();
    if (got === 'moving') return;
    ctx.sound(got === 'off-mark' || got === 'again' ? 'click' : 'ping');
    if (got === 'off-mark') say('Swing the ray box onto the 30°, 45° or 60° mark first, then press the key.');
    else if (got === 'again') say('That reading is already on the board. Move the ray box to another mark.');
    else if (got === 'glass') say(`Noted on the board: ${working(model.glass.find((g) => g.i === model.i)!)}.`);
    else say(`Noted on the board: ${working(model.liquid!)}. Find that value in the table.`);
  };
  const swap = (): void => {
    if (!model.swap()) return;
    ctx.sound('whoosh');
    said = '';
  };
  const name = (id: Liquid): void => {
    const got = model.name(id);
    if (got === 'early') {
      ctx.sound('click');
      say('Put the tank of liquid on the turntable and note a reading first.');
    } else if (got === 'right') {
      ctx.sound('right');
      said = '';
    } else {
      ctx.sound('wrong');
      say(`${nameOf(id)} has a different refractive index. Yours came to ${indexShown(model.liquid!.i, model.liquid!.r).toFixed(2)}: look at the table again.`);
    }
  };

  /** how far round from the normal the pointer is, in degrees, the normal pointing at the visitor */
  const pointerAngle = (ray: THREE.Ray): number | null => {
    const at = onPlane(ray, point, normal, hit)?.applyMatrix4(inv);
    return at ? Math.atan2(at.x - C.x, at.z - C.z) / RAD : null;
  };
  /** the ray box keeps the place under the hand that it was taken hold of by */
  let lead = 0;
  const armHandle = hands.add({
    object: rig.arm,
    hint: true,
    onGrab(ray) {
      lead = (pointerAngle(ray) ?? model.angle) - model.angle;
    },
    onDrag(ray) {
      const a = pointerAngle(ray);
      if (a !== null) swing(a - lead);
    },
  });
  const keyHandle = hands.add({ object: rig.key, hint: true, onTap: note });
  const blockHandles = (['glass', 'liquid'] as const).map((b) =>
    hands.add({
      object: rig.blocks[b],
      hint: b === 'liquid',
      enabled: () => model.moving === 0 && (model.glassDone || model.block === 'liquid'),
      onGrab() {
        swapped = false;
      },
      // lifting either one swaps them: the one on the ring comes off and the other goes on
      onDrag() {
        if (!swapped) swap();
        swapped = true;
      },
      onTap: swap,
    }),
  );
  let row: Liquid | null = null;
  const tableHandle = hands.add({
    object: rig.table,
    hint: true,
    enabled: () => model.liquid !== null && model.named === null,
    onGrab(ray) {
      row = rig.rowAt(ray);
    },
    onTap() {
      if (row) name(row);
    },
  });

  const draw = (): void => {
    if (!beams) return;
    beams.begin();
    const sx = C.x + Math.sin(model.angle * RAD) * BENCH.source;
    const sz = C.z + Math.cos(model.angle * RAD) * BENCH.source;
    // the normal: a white line at right angles to the flat face, through the point where the ray strikes it
    beams.bar(C.x, C.z - 0.42, C.x, C.z + 0.42, 0.006, 0xffffff, 0.7);
    if (model.moving > 0) {
      // nothing on the ring: the ray goes straight across
      beams.ray(sx, sz, C.x - (sx - C.x), C.z - (sz - C.z));
    } else {
      const R = rays(model.angle, 1, model.index);
      beams.ray(sx, sz, C.x, C.z);
      const pass = 1 - R.reflectedShare;
      if (R.refracted) beams.ray(C.x, C.z, C.x + R.refracted.x * BENCH.ring, C.z + R.refracted.z * BENCH.ring, pass);
      // the weak reflected ray: a small share of the light, drawn a little brighter than life so it can be seen
      beams.bar(C.x, C.z, C.x + R.reflected.x * 0.4, C.z + R.reflected.z * 0.4, 0.008, RAY, 0.16 + 0.84 * R.reflectedShare);
      if (model.angle !== 0) {
        beams.fan(C.x, C.z, NORMAL_NEAR, { x: -R.incident.x, z: -R.incident.z }, 0.2, INCIDENT);
        if (R.refracted) beams.fan(C.x, C.z, NORMAL_FAR, R.refracted, 0.2, REFRACTED);
      }
    }
    beams.end();
    rig.setAngle(model.angle);
  };

  const index = (x: { i: number; r: number }): string => indexShown(x.i, x.r).toFixed(2);
  const found = (): string => {
    const glass = model.glass.length ? `Glass ${model.glass.map((g) => `${index(g)} at ${g.i}°`).join(', ')}` : 'Glass: no reading yet';
    const liquid = model.liquid ? `Liquid ${index(model.liquid)} at ${model.liquid.i}°${model.named ? `: ${nameOf(model.named).toLowerCase()}` : ''}` : model.glassDone ? 'Liquid: no reading yet' : '';
    return liquid ? `${glass}. ${liquid}` : glass;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      inv.copy(rig.root.matrixWorld).invert();
      point.set(0, rig.beamY, 0).applyMatrix4(rig.root.matrixWorld);
      normal.set(0, 1, 0).transformDirection(rig.root.matrixWorld);
      beams = new Beams(rig.root, ctx.world.dynamic, rig.beamY, 12, 2);
      drawn = '';
      rig.setHighlight(true);
      rig.setBlocks(model.block, 1);
      rig.draw(model);
      hands.start();
    },
    update(dt) {
      const was = model.moving;
      model.step(dt);
      if (was > 0) {
        rig.setBlocks(model.block, 1 - model.moving / BENCH.swap);
        if (model.moving === 0) ctx.sound('thud');
      }
      saidFor = Math.max(0, saidFor - dt);
      const now = `${model.angle},${model.block},${model.moving > 0},${model.glass.length},${model.liquid?.i ?? ''},${model.named ?? ''}`;
      if (now !== drawn) {
        drawn = now;
        draw();
        rig.draw(model);
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Light slows down as it enters glass or water and bends towards the normal. sin i ÷ sin r is the same at every angle: it is the refractive index.';
      if (saidFor > 0 && said) return said;
      if (!model.glassDone) {
        if (model.glass.length === 0) return 'Drag the ray box round the ring, or use the buttons. Set it on the 30°, 45° or 60° mark and press the brass key to note the reading. Watch which way the ray bends.';
        return `${model.glass.length} of 3 readings on glass. The ray leaves the curved face without bending: it travels along a radius, so it meets that face along the normal.`;
      }
      if (model.block === 'glass') return 'sin i ÷ sin r came to 1.50 at every angle: that is the refractive index of the glass. Now lift the glass block off and put the tank of liquid on.';
      if (!model.liquid) return 'The tank holds an unknown liquid. Set the ray box on a mark and note a reading.';
      return 'Compare sin i ÷ sin r for the liquid with the table of refractive indices on the board, then tap the row of the liquid it must be.';
    },
    readout(): SimReadout[] {
      const moving = model.moving > 0;
      const what = model.block === 'glass' ? 'Glass block' : 'Unknown liquid';
      return [
        { label: 'Angles, from the normal', value: moving ? `Nothing on the ring: the ray goes straight across` : `${what}: angle of incidence ${model.i}°, angle of refraction ${model.r.toFixed(1)}°` },
        { label: 'sin i ÷ sin r', value: found() },
        model.solved
          ? { label: 'Found', value: 'The refractive index of glass, and the liquid named', tone: 'ok' as const }
          : { label: 'Found', value: `${model.glass.length} of 3 readings on glass, liquid ${model.named ? 'named' : model.liquid ? 'measured, not named' : 'not measured'}` },
      ];
    },
    controls(): SimControl[] {
      return [
        { id: 'left', label: 'Ray box left 5°', run: () => (used(armHandle), swing(Math.round(model.angle / BENCH.step) * BENCH.step - BENCH.step)) },
        { id: 'right', label: 'Ray box right 5°', run: () => (used(armHandle), swing(Math.round(model.angle / BENCH.step) * BENCH.step + BENCH.step)) },
        { id: 'note', label: 'Note the reading', disabled: model.moving > 0, run: () => (used(keyHandle), note()) },
        { id: 'swap', label: model.block === 'glass' ? 'Put the liquid on' : 'Put the glass on', disabled: model.moving > 0, run: () => (blockHandles.forEach(used), swap()) },
        ...LIQUIDS.map((id) => ({ id, label: `It is ${nameOf(id).toLowerCase()}`, disabled: !model.liquid || model.named !== null, run: () => (used(tableHandle), name(id)) })),
      ];
    },
    labels(): SimLabel[] {
      if (!running || model.moving > 0) return [];
      const world = rig.root.matrixWorld;
      const a = model.angle * RAD;
      const R = rays(model.angle, 1, model.index);
      const out: SimLabel[] = [{ id: 'i', position: tags.i.set(C.x + Math.sin(a) * 0.3, rig.beamY + 0.1, C.z + Math.cos(a) * 0.3 + 0.06).applyMatrix4(world), text: `i = ${model.i}°`, sub: 'angle of incidence' }];
      if (R.refracted) {
        out.push({ id: 'r', position: tags.r.set(C.x + R.refracted.x * 0.3 + 0.16, rig.beamY + 0.1, C.z + R.refracted.z * 0.3).applyMatrix4(world), text: `r = ${model.r.toFixed(1)}°`, sub: 'angle of refraction' });
        if (model.angle !== 0) out.push({ id: 'out', position: tags.out.set(C.x + R.refracted.x * 0.62 - 0.1, rig.beamY + 0.1, C.z + R.refracted.z * 0.62).applyMatrix4(world), text: 'No bending here', sub: 'it leaves along the normal' });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      beams?.dispose();
      beams = null;
      rig.setAngle(BENCH.start);
      rig.setBlocks('glass', 1);
      rig.draw({ glass: [], liquid: null, named: null });
      rig.setHighlight(false);
    },
  };
}
