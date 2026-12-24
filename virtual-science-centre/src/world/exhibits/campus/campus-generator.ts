// The hand generator: a coil on a shaft between the poles of a magnet, turned by a crank handle. Slip rings
// and brushes lead to a lamp, a centre-zero meter and a screen that draws the e.m.f. against time.
// Built around its own origin: the visitor stands on the +z side and the handle faces them.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import { glowTex } from '../../../core/textures';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface GeneratorRig {
  /** the handle to take hold of */
  handle: THREE.Object3D;
  /** the middle of the handle's circle, its axis (towards the visitor) and the direction of angle zero, in world space */
  axis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** turn the handle and the coil together; radians, anticlockwise seen from the front */
  setAngle(angle: number): void;
  /** lamp brightness from 0 to 1 */
  setLamp(glow: number): void;
  /** meter needle from -1 (full left) to 1 (full right) */
  setNeedle(value: number): void;
  /** draw the trace: e.m.f. samples from oldest to newest, as fractions of full scale */
  drawTrace(samples: ArrayLike<number>): void;
  /** places for name tags */
  tags: { lamp: THREE.Object3D; coil: THREE.Object3D; meter: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const AXLE_Y = 1.18;
const RED = 0xc0392b;
const BLUE = 0x2b62b8;
const COPPER = 0xc9773a;
const STEEL = 0x8b929b;
const DARK = 0x2a2f38;

export function build(kit: ExhibitKit): Exhibit<GeneratorRig> {
  const object = new THREE.Group();

  /* ---- what never moves: plinth, magnet, bearings, posts, wires ---- */
  kit.stone.box(2.9, 0.55, 1.7, 0, 0.275, -0.1, 0xb9b4a8);
  kit.stone.box(3.06, 0.08, 1.86, 0, 0.04, -0.1, 0x8f8b85);
  // magnet: a yoke under the coil and a pole each side
  kit.paint.box(1.3, 0.2, 0.62, 0, 0.65, 0, 0x4b5059);
  kit.paint.box(0.3, 0.86, 0.62, -0.5, 1.18, 0, RED);
  kit.paint.box(0.3, 0.86, 0.62, 0.5, 1.18, 0, BLUE);
  // field lines from the north pole to the south pole, with arrowheads
  for (const y of [AXLE_Y - 0.26, AXLE_Y, AXLE_Y + 0.26])
    for (const z of [-0.2, 0.2]) {
      kit.paint.box(0.7, 0.008, 0.008, 0, y, z, 0xdfe9f5);
      kit.paint.add(place(new THREE.ConeGeometry(0.022, 0.07, 8), 0.02, y, z, 0, 0, -Math.PI / 2), 0xdfe9f5);
    }
  // bearings for the shaft, front and back
  for (const z of [-0.44, 0.44]) {
    kit.steel.box(0.12, AXLE_Y - 0.55 + 0.08, 0.06, 0, 0.55 + (AXLE_Y - 0.55 + 0.08) / 2, z, STEEL);
    kit.steel.add(place(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 16), 0, AXLE_Y, z, Math.PI / 2), STEEL);
  }
  // brushes on the slip rings. Two wires leave them: both go to the lamp (the circuit) and both go on to the
  // meter, which is connected across the lamp
  const WIRE_Y = 0.565;
  for (const [z, colour, lampX, meterX] of [[-0.56, 0xb33a2e, 1.02, -1.08], [-0.66, 0x2f2f2f, 1.14, -1.2]] as const) {
    kit.paint.box(0.05, 0.1, 0.05, 0, AXLE_Y - 0.11, z, DARK);
    kit.steel.beam([0, AXLE_Y - 0.16, z], [0, WIRE_Y, z], 0.012, colour);
    kit.steel.beam([meterX, WIRE_Y, z], [lampX, WIRE_Y, z], 0.012, colour);
    kit.steel.beam([lampX, WIRE_Y, z], [lampX, WIRE_Y, -0.03], 0.012, colour);
    kit.steel.beam([meterX, WIRE_Y, z], [meterX, WIRE_Y, -0.03], 0.012, colour);
  }
  // lamp post on the right, meter and screen on the left
  kit.steel.cyl(0.035, 0.045, 1.05, 1.08, 0.55, 0, STEEL, 10);
  kit.paint.cyl(0.07, 0.055, 0.09, 1.08, 1.6, 0, DARK, 12);
  kit.steel.cyl(0.035, 0.045, 0.62, -1.14, 0.55, 0, STEEL, 10);
  kit.paint.box(0.84, 1.14, 0.1, -1.14, 1.72, -0.02, 0x3a4150);
  kit.colliders.push(boxCollider(0, 1.0, -0.1, 3.0, 2.0, 1.8));

  /* ---- printed plates ---- */
  const letter = (text: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#ffffff';
    c.font = `800 ${h * 0.8}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h * 0.54);
  };
  kit.plates.add(0.22, 0.22, [-0.5, 1.42, 0.312], letter('N'));
  kit.plates.add(0.22, 0.22, [0.5, 1.42, 0.312], letter('S'));
  kit.plates.add(1.5, 0.3, [0, 0.3, 0.752], (c, w, h) => {
    c.fillStyle = '#17384a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.42}px ${FONT}`;
    c.fillText('Hand generator', w / 2, h * 0.36);
    c.font = `600 ${h * 0.22}px ${BODY}`;
    c.fillStyle = '#bfe6f0';
    c.fillText('Turn the handle and light the lamp', w / 2, h * 0.76);
  });
  // meter face: zero in the middle, so the needle can swing both ways
  const METER = { x: -1.14, y: 1.42, z: 0.032, w: 0.72, h: 0.43 };
  kit.plates.add(METER.w, METER.h, [METER.x, METER.y, METER.z], (c, w, h) => {
    c.fillStyle = '#f4f1e8';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#14213a';
    c.fillStyle = '#14213a';
    c.lineWidth = Math.max(2, h * 0.012);
    const cx = w / 2;
    const cy = h * 0.92;
    const r = h * 0.72;
    c.beginPath();
    c.arc(cx, cy, r, Math.PI * 1.25, Math.PI * 1.75);
    c.stroke();
    c.font = `700 ${h * 0.11}px ${BODY}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    // the scale runs from -5 V to +5 V (GENERATOR.fullScale), numbered every 2 V
    for (let i = -5; i <= 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * (Math.PI / 4);
      const long = i % 2 === 0;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      c.lineTo(cx + Math.cos(a) * (r - h * (long ? 0.09 : 0.05)), cy + Math.sin(a) * (r - h * (long ? 0.09 : 0.05)));
      c.stroke();
      if (long) c.fillText(i === 0 ? '0' : `${i > 0 ? '+' : '−'}${Math.abs(i)}`, cx + Math.cos(a) * (r + h * 0.09), cy + Math.sin(a) * (r + h * 0.09));
    }
    c.font = `800 ${h * 0.13}px ${BODY}`;
    c.fillText('V', cx, h * 0.62);
  });

  /* ---- the rotor: shaft, coil, slip rings and crank arm, one mesh ---- */
  const rotorParts: THREE.BufferGeometry[] = [];
  const bar = (w: number, hh: number, d: number, x: number, y: number, z: number, colour: number) => rotorParts.push(tint(place(new THREE.BoxGeometry(w, hh, d), x, y, z), colour));
  rotorParts.push(tint(place(new THREE.CylinderGeometry(0.028, 0.028, 1.32, 12), 0, 0, -0.06, Math.PI / 2), STEEL));
  // the coil: at angle zero its plane is upright, at right angles to the field
  for (const y of [-0.27, 0.27]) bar(0.07, 0.07, 0.56, 0, y, 0, COPPER);
  for (const z of [-0.28, 0.28]) bar(0.07, 0.61, 0.07, 0, 0, z, COPPER);
  for (const z of [-0.56, -0.66]) rotorParts.push(tint(place(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 18), 0, 0, z, Math.PI / 2), 0xd8a24a));
  // crank arm at the front, with a counterweight so it reads as a crank
  bar(0.06, 0.3, 0.03, 0, 0.12, 0.6, DARK);
  rotorParts.push(tint(place(new THREE.CylinderGeometry(0.06, 0.06, 0.035, 16), 0, 0, 0.6, Math.PI / 2), DARK));
  const rotorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.55 });
  const rotor = new THREE.Mesh(merge(rotorParts), rotorMat);
  rotor.position.set(0, AXLE_Y, 0);
  rotor.castShadow = true;
  // the handle the student grabs
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xe2a51f, roughness: 0.5, emissive: 0x000000 });
  const handle = new THREE.Mesh(place(new THREE.CylinderGeometry(0.042, 0.042, 0.2, 14), 0, 0, 0, Math.PI / 2), handleMat);
  handle.position.set(0, 0.26, 0.71);
  handle.castShadow = true;
  rotor.add(handle);
  // an unseen marker on the axle: its own z is the axis and its y is angle zero
  const axle = new THREE.Object3D();
  axle.position.set(0, AXLE_Y, 0.6);
  object.add(rotor, axle);

  /* ---- lamp ---- */
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff6dc, roughness: 0.25, emissive: 0xffc860, emissiveIntensity: 0, transparent: true, opacity: 0.92 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), bulbMat);
  bulb.position.set(1.08, 1.8, 0);
  const haloMap = glowTex(128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  halo.position.copy(bulb.position);
  halo.scale.setScalar(0.9);
  object.add(bulb, halo);

  /* ---- meter needle ---- */
  const needleMat = new THREE.MeshBasicMaterial({ color: 0xc0392b, toneMapped: false });
  const needle = new THREE.Mesh(place(new THREE.BoxGeometry(0.014, 0.29, 0.004), 0, 0.145, 0), needleMat);
  needle.position.set(METER.x, METER.y - METER.h * 0.42, METER.z + 0.006);
  object.add(needle);

  /* ---- screen: e.m.f. against time ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 192;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.43), screenMat);
  screen.position.set(-1.14, 1.98, 0.032);
  object.add(screen);
  const drawTrace = (samples: ArrayLike<number>) => {
    const w = canvas.width;
    const h = canvas.height;
    g.fillStyle = '#0d1a24';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(160,200,220,0.28)';
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 1; i < 8; i++) {
      g.moveTo((i / 8) * w, 0);
      g.lineTo((i / 8) * w, h);
    }
    for (let i = 1; i < 4; i++) {
      g.moveTo(0, (i / 4) * h);
      g.lineTo(w, (i / 4) * h);
    }
    g.stroke();
    g.strokeStyle = 'rgba(200,230,245,0.7)';
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();
    g.fillStyle = '#bfe6f0';
    g.font = `600 15px ${BODY}`;
    g.textBaseline = 'top';
    g.fillText('e.m.f.', 6, 5);
    g.textAlign = 'right';
    g.textBaseline = 'bottom';
    g.fillText('time', w - 6, h - 4);
    g.textAlign = 'left';
    g.strokeStyle = '#7dffb0';
    g.lineWidth = 3;
    g.lineJoin = 'round';
    g.beginPath();
    const n = samples.length;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * w;
      const y = h / 2 - Math.max(-1, Math.min(1, samples[i])) * h * 0.44;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    screenMap.needsUpdate = true;
  };
  drawTrace([0, 0]);

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const m = new THREE.Matrix4();
  const rig: GeneratorRig = {
    handle,
    axis(centre, axis, zero) {
      axle.updateWorldMatrix(true, false);
      m.copy(axle.matrixWorld);
      centre.setFromMatrixPosition(m);
      axis.setFromMatrixColumn(m, 2).normalize();
      zero.setFromMatrixColumn(m, 1).normalize();
    },
    setAngle(angle) {
      rotor.rotation.z = angle;
    },
    setLamp(glow) {
      bulbMat.emissiveIntensity = glow * 3.2;
      halo.material.opacity = glow * 0.85;
      halo.scale.setScalar(0.55 + glow * 0.75);
    },
    setNeedle(value) {
      needle.rotation.z = -Math.max(-1, Math.min(1, value)) * (Math.PI / 4);
    },
    drawTrace,
    tags: { lamp: tag(1.08, 1.28, 0), coil: tag(0, AXLE_Y + 0.52, 0), meter: tag(-1.14, 0.98, 0) },
    setHighlight(on) {
      handleMat.emissive.setHex(on ? 0x5a3c00 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [1.65, 2.6, 5.5], target: [-0.05, 1.12, 0], fov: 40 },
    dispose() {
      haloMap.dispose();
      screenMap.dispose();
    },
  };
}
