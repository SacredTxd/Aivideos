// The wave machine: a long spring lying on a table, with a handle at its near end in a cross-shaped slot, a
// foam block at the far end that takes the wave in, one coil painted red, and a ruler along the front of the
// table. Built around its own origin: the visitor stands on the +z side and the spring runs from the handle
// on the left (-x) to the foam block on the right.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { restOf, WAVES } from '../../../stations/sims/light/light-waves.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface WavesRig {
  /** the exhibit's own space */
  root: THREE.Object3D;
  /** height of the table top, and where the hand's end of the spring rests along the table */
  top: number;
  start: number;
  /** where the ruler lies: its middle line across the table, and its depth */
  ruler: { z: number; depth: number };
  /** the part to take hold of */
  handle: THREE.Object3D;
  /**
   * Place every coil: how far each is from its rest place, in m, across the table (positive is towards the far
   * side, away from the visitor) and along the spring (positive is towards the foam block).
   */
  setCoils(across: Float32Array, along: Float32Array): void;
  /** Place the handle: how far it is from its rest place, in m, the same way round. */
  setHandle(across: number, along: number): void;
  setHighlight(on: boolean): void;
}

const TOP = 0.85;
const HALF = 2.35;
const DEPTH = 1.1;
const START = -WAVES.length / 2;
const RING = 0.06;
const WIRE = 0.007;
const SPRING_Y = TOP + RING + WIRE;
const RULER = { z: 0.43, depth: 0.2 };
const STEEL = 0xb9c2cc;
const RED = 0xe23b2e;

export function build(kit: ExhibitKit): Exhibit<WavesRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the table, the ruler, the slot for the handle, the foam block ---- */
  kit.stone.box(HALF * 2 - 0.3, TOP - 0.08, DEPTH - 0.3, 0, (TOP - 0.08) / 2, 0, 0xb9b4a8);
  kit.paint.box(HALF * 2, 0.08, DEPTH, 0, TOP - 0.04, 0, 0x2f3a46);
  kit.colliders.push(boxCollider(0, 0.6, 0, HALF * 2 + 0.1, 1.2, DEPTH + 0.1));
  // the ruler: metres along the spring from the hand's end, marked every 10 cm
  const rulerLength = WAVES.length + 0.2;
  kit.plates.add(rulerLength, RULER.depth, [0, TOP + 0.004, RULER.z], (c, w, h) => {
    c.fillStyle = '#f4f1e8';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#14213a';
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.42}px ${BODY}`;
    const per = (w * WAVES.length) / rulerLength / 40;
    const x0 = (w * 0.1) / rulerLength;
    for (let i = 0; i <= 40; i++) {
      const x = x0 + i * per;
      const long = i % 5 === 0;
      c.lineWidth = long ? 4 : 2;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, h * (long ? 0.36 : 0.22));
      c.stroke();
      if (long) c.fillText(`${(i / 10).toFixed(1)}`, x, h * 0.68);
    }
    c.font = `700 ${h * 0.26}px ${BODY}`;
    c.textAlign = 'left';
    c.fillText('m', x0 + per * 0.9, h * 0.84);
  }, { rx: -Math.PI / 2 });
  // the slot the handle moves in: across the table, or along the spring
  kit.plates.add(0.34, 0.62, [START - 0.12, TOP + 0.003, 0], (c, w, h) => {
    c.fillStyle = '#f5e3b3';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#5c3f02';
    c.fillRect(w * 0.44, h * 0.08, w * 0.12, h * 0.84);
    c.fillRect(w * 0.12, h * 0.47, w * 0.76, h * 0.06);
  }, { rx: -Math.PI / 2 });
  // the foam block that takes the wave in at the far end
  kit.paint.box(0.16, 0.2, 0.5, -START + 0.1, TOP + 0.1, 0, 0x57616d);
  kit.plates.add(1.9, 0.3, [0, 0.42, DEPTH / 2 - 0.148], (c, w, h) => {
    c.fillStyle = '#5c3f02';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.42}px ${FONT}`;
    c.fillText('Wave machine', w / 2, h * 0.36);
    c.font = `600 ${h * 0.22}px ${BODY}`;
    c.fillStyle = '#f5e3b3';
    c.fillText('Shake the end of the spring', w / 2, h * 0.76);
  });

  /* ---- the spring: one ring for each coil, all drawn together ---- */
  const ringGeo = new THREE.TorusGeometry(RING, WIRE, 3, 12).rotateY(Math.PI / 2);
  const springMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.55 });
  const coils = new THREE.InstancedMesh(ringGeo, springMat, WAVES.coils);
  coils.frustumCulled = false;
  const colour = new THREE.Color();
  for (let i = 0; i < WAVES.coils; i++) coils.setColorAt(i, colour.setHex(i === WAVES.marked ? RED : STEEL));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const big = new THREE.Vector3(1, 1.25, 1.25);
  const UP = new THREE.Vector3(0, 1, 0);
  const xs = new Float32Array(WAVES.coils);
  const zs = new Float32Array(WAVES.coils);
  const setCoils = (across: Float32Array, along: Float32Array) => {
    for (let i = 0; i < WAVES.coils; i++) {
      xs[i] = START + restOf(i) + along[i];
      zs[i] = -across[i];
    }
    for (let i = 0; i < WAVES.coils; i++) {
      // each ring faces along the spring, which slopes where a transverse wave is passing
      const a = Math.max(0, i - 1);
      const b = Math.min(WAVES.coils - 1, i + 1);
      q.setFromAxisAngle(UP, Math.atan2(-(zs[b] - zs[a]), xs[b] - xs[a]));
      m.compose(p.set(xs[i], SPRING_Y, zs[i]), q, i === WAVES.marked ? big : one);
      coils.setMatrixAt(i, m);
    }
    coils.instanceMatrix.needsUpdate = true;
  };
  const still = new Float32Array(WAVES.coils);
  setCoils(still, still);
  if (coils.instanceColor) coils.instanceColor.needsUpdate = true;
  object.add(coils);

  /* ---- the handle: a knob on a post, joined to the first coil ---- */
  const handleMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1 });
  const handle = new THREE.Mesh(
    merge(
      [
        tint(place(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 10), 0, 0.1, 0), 0x3a3f47),
        tint(place(new THREE.SphereGeometry(0.06, 14, 10), 0, 0.24, 0), 0xc98f1c),
        tint(place(new THREE.BoxGeometry(0.12, 0.016, 0.03), 0.06, RING + WIRE, 0), 0x3a3f47),
      ].map((g) => (g.index ? g.toNonIndexed() : g)),
    ),
    handleMat,
  );
  const HANDLE_X = START - 0.12;
  handle.position.set(HANDLE_X, TOP, 0);
  object.add(handle);

  const rig: WavesRig = {
    root: object,
    top: TOP,
    start: START,
    ruler: RULER,
    handle,
    setCoils,
    setHandle(across, along) {
      handle.position.set(HANDLE_X + along, TOP, -across);
    },
    setHighlight(on) {
      handleMat.emissive.setHex(on ? 0x3a2600 : 0x000000);
    },
  };

  return {
    object,
    rig,
    // the game puts the target in the middle of the screen that the panel leaves free
    shot: { position: [0, 4.55, 2.3], target: [0, 0.85, 0.03], fov: 42 },
    dispose() {
      ringGeo.dispose();
      springMat.dispose();
      coils.dispose();
      handle.geometry.dispose();
      handleMat.dispose();
    },
  };
}
