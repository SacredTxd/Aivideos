// Wave machine station: the student takes the handle at the end of the spring and shakes it at their own
// rhythm, across the table (a transverse wave) or along the spring (a longitudinal wave). The handle sits in
// a cross-shaped slot, so it moves one way at a time: the first movement after taking hold picks the way.
// The buttons shake the handle steadily for those who cannot drag. The model (light-waves.model.ts) holds
// the working; this file reads the hand, places the coils and marks the crests or compressions on the ruler.
//
// "Freeze the picture" is a panel control, not something to handle: nothing on the table can stop time, and
// a still picture is what lets the ruler be read.
import * as THREE from 'three';
import type { WavesRig } from '../../../world/exhibits/light/light-waves';
import { fittedShot } from '../../arrows';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { restOf, speedOf, WAVES, WaveModel, type Kind } from './light-waves.model';

/** the handle moves a third as far along the spring as the hand does, so that a small movement is easy to make */
const GAIN = 3;
const MARKS = 26;
const NAMES: Record<Kind, string> = { across: 'Transverse (side to side)', along: 'Longitudinal (to and fro)' };

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as WavesRig;
  const model = new WaveModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  // on a narrow screen the camera stays under the ceiling
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.6, 4.6);
  const across = new Float32Array(WAVES.coils);
  const along = new Float32Array(WAVES.coils);
  const inv = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const grabbed = new THREE.Vector3();
  const tags = { marked: new THREE.Vector3(), mark: new THREE.Vector3(), length: new THREE.Vector3() };
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  let holder: THREE.Group | null = null;
  let bars: THREE.InstancedMesh | null = null;
  let running = false;
  let frozen = false;
  let slot: Kind | null = null;
  let score = 0;
  /** the two marks nearest the hand that the wavelength is read between, in m from the hand's end */
  let span: [number, number] | null = null;

  /** where the pointer's ray meets the table top, in the exhibit's own space */
  const onTable = (ray: THREE.Ray): THREE.Vector3 | null => onPlane(ray, point, normal, hit)?.applyMatrix4(inv) ?? null;

  const dropHint = () => {
    if (!handle.hint) return;
    hands.remove(handle);
    handle.hint = false;
    hands.add(handle);
  };
  const handle = hands.add({
    object: rig.handle,
    hint: true,
    onGrab(ray) {
      const at = onTable(ray);
      if (at) grabbed.copy(at);
      slot = null;
      frozen = false;
      model.hand(null);
    },
    onDrag(ray) {
      const at = onTable(ray);
      if (!at) return;
      const far = -(at.z - grabbed.z);
      const on = at.x - grabbed.x;
      // the cross-shaped slot: the first clear movement picks the way the handle goes
      if (!slot && (Math.abs(far) > 0.025 || Math.abs(on) > 0.035)) slot = Math.abs(far) >= Math.abs(on) ? 'across' : 'along';
      if (slot) model.hand(slot, slot === 'across' ? far : on / GAIN);
    },
    onRelease() {
      slot = null;
      model.hand(null);
    },
  });

  const shake = (kind: Kind, frequency: 2 | 4) => {
    dropHint();
    frozen = false;
    model.shake(kind, frequency);
    ctx.sound('tick');
  };

  const bar = (i: number, x: number, z: number, w: number, d: number, colour: number): void => {
    q.identity();
    m.compose(p.set(rig.start + x, rig.top + 0.014, z), q, s.set(w, 0.008, d));
    bars!.setMatrixAt(i, m);
    bars!.setColorAt(i, c.setHex(colour));
  };

  /** Mark each crest or compression on the ruler, and the wavelength between the two nearest the hand. */
  const mark = (): void => {
    if (!bars) return;
    const marks = model.marks();
    const edge = rig.ruler.z - rig.ruler.depth / 2;
    let n = 0;
    for (const x of marks) if (n < MARKS - 1) bar(n++, x, edge + 0.03, 0.016, 0.12, 0xd9480f);
    // the wavelength: between the first two marks that are clear of the handle
    const first = marks.findIndex((x) => x >= 0.12);
    span = model.reading && first >= 0 && first + 1 < marks.length ? [marks[first], marks[first + 1]] : null;
    if (span) bar(n++, (span[0] + span[1]) / 2, edge - 0.03, span[1] - span[0], 0.018, 0x1f4fd6);
    bars.count = n;
    bars.instanceMatrix.needsUpdate = true;
    if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
  };

  const place = (): void => {
    for (let i = 0; i < WAVES.coils; i++) {
      across[i] = model.at(restOf(i), 'across');
      along[i] = model.at(restOf(i), 'along');
    }
    rig.setCoils(across, along);
    rig.setHandle(model.endAt.across, model.endAt.along);
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      inv.copy(rig.root.matrixWorld).invert();
      point.set(0, rig.top + 0.2, 0).applyMatrix4(rig.root.matrixWorld);
      normal.set(0, 1, 0).transformDirection(rig.root.matrixWorld);
      // the marks on the ruler: flat bars in the exhibit's own space, made here and freed in stop()
      holder = new THREE.Group();
      rig.root.getWorldPosition(holder.position);
      rig.root.getWorldQuaternion(holder.quaternion);
      bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), MARKS);
      bars.frustumCulled = false;
      bars.count = 0;
      holder.add(bars);
      ctx.world.dynamic.add(holder);
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      if (!frozen) model.step(dt);
      place();
      mark();
      const now = Number(model.made.across) + Number(model.made.along) + model.speeds.length;
      if (now > score) {
        score = now;
        ctx.sound('ping');
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Shaking faster made the waves shorter, not faster: speed = frequency × wavelength stayed at 1.0 m/s. The marked coil only vibrated about its place.';
      if (frozen) return 'The picture is frozen. Read the ruler: the wavelength is the distance from one mark to the next.';
      const kind = model.shaking;
      const steady = model.reading;
      if (kind && !steady) return 'Keep the rhythm steady: three equal shakes in a row are timed.';
      if (!model.made.across && !model.made.along) return 'Take the handle at the end of the spring and shake it with a steady rhythm: across the table, or along the spring. The buttons do the same.';
      if (!model.made.along) return 'A transverse wave: the coils vibrate at right angles to the direction in which the wave travels. Now move the handle to and fro, along the spring.';
      if (!model.made.across) return 'A longitudinal wave: the coils vibrate parallel to the direction in which the wave travels. Now shake the handle from side to side, across the table.';
      return 'Both kinds of wave made. Now shake at a different frequency, faster or slower, and find the speed again.';
    },
    readout(): SimReadout[] {
      const kind = model.shaking;
      const r = model.reading;
      const waves = Number(model.made.across) + Number(model.made.along);
      const found = model.speeds[model.speeds.length - 1];
      return [
        { label: 'Wave', value: kind ? NAMES[kind] : 'None: the handle is at rest' },
        { label: 'Frequency', value: r ? `${r.shakes} shakes in ${r.seconds.toFixed(2)} s = ${r.frequency.toFixed(1)} Hz` : kind ? 'Not steady yet' : 'No rhythm' },
        { label: 'Wavelength', value: r ? `${r.wavelength.toFixed(2)} m on the ruler` : 'No steady wave' },
        {
          label: 'Speed',
          value: r
            ? `${r.frequency.toFixed(1)} Hz × ${r.wavelength.toFixed(2)} m = ${speedOf(r.frequency, r.wavelength).toFixed(1)} m/s`
            : found
              ? `Last found: ${speedOf(found.frequency, found.wavelength).toFixed(1)} m/s at ${found.frequency.toFixed(1)} Hz`
              : 'frequency × wavelength',
        },
        model.solved
          ? { label: 'Found', value: 'Both waves, and the speed at two frequencies', tone: 'ok' as const }
          : { label: 'Found', value: `${waves} of 2 waves, speed at ${model.speeds.length} of 2 frequencies` },
      ];
    },
    controls(): SimControl[] {
      return [
        { id: 'side-2', label: 'Side to side, 2 Hz', run: () => shake('across', WAVES.slow) },
        { id: 'side-4', label: 'Side to side, 4 Hz', run: () => shake('across', WAVES.fast) },
        { id: 'fro-2', label: 'To and fro, 2 Hz', run: () => shake('along', WAVES.slow) },
        { id: 'fro-4', label: 'To and fro, 4 Hz', run: () => shake('along', WAVES.fast) },
        { id: 'stop', label: 'Let go', disabled: !model.shaking, run: () => (model.hand(null), ctx.sound('click')) },
        { id: 'freeze', label: frozen ? 'Carry on' : 'Freeze the picture', run: () => ((frozen = !frozen), ctx.sound('click')) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const world = rig.root.matrixWorld;
      const out: SimLabel[] = [
        { id: 'marked', position: tags.marked.set(rig.start + restOf(WAVES.marked), rig.top + 0.1, -0.42).applyMatrix4(world), text: 'Marked coil', sub: 'only vibrates about its place' },
      ];
      // a still picture can be labelled: a moving one would carry its labels along with it
      const kind = model.shaking;
      if (frozen && kind && span) {
        const crest = kind === 'across';
        out.push({
          id: 'mark',
          position: tags.mark.set(rig.start + span[0], rig.top + 0.1, crest ? -0.24 : -0.1).applyMatrix4(world),
          text: crest ? 'Crest' : 'Compression',
          sub: crest ? undefined : 'coils closest together',
        });
        out.push({
          id: 'length',
          position: tags.length.set(rig.start + (span[0] + span[1]) / 2, rig.top, rig.ruler.z + 0.5).applyMatrix4(world),
          text: `Wavelength ${(span[1] - span[0]).toFixed(2)} m`,
          sub: crest ? 'crest to crest' : 'compression to compression',
        });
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
      holder?.removeFromParent();
      holder = null;
      across.fill(0);
      along.fill(0);
      rig.setCoils(across, along);
      rig.setHandle(0, 0);
      rig.setHighlight(false);
    },
  };
}
