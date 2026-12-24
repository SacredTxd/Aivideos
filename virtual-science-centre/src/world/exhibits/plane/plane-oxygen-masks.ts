// The oxygen mask trainer. From left to right: a lever that takes the rig from the ground to cruising height;
// a jar that shows the air in one breath as dots; the cabin pressure gauge with the red handle that lets the
// cabin air out; the blood oxygen gauge; and a model passenger in a seat under a panel of drop-down masks.
// Built around its own origin against the cabin wall: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

/** A box in the exhibit's own space: [minX, maxX, minY, maxY, minZ, maxZ]. */
export type Chamber = [number, number, number, number, number, number];

export interface OxygenMasksRig {
  /** the exhibit itself: the dots of the breath are placed in its space */
  root: THREE.Object3D;
  /** the flight lever, the red handle and the mask that can be pulled down */
  lever: THREE.Object3D;
  handle: THREE.Object3D;
  mask: THREE.Object3D;
  /** each line in world space: where the part rests, and the way it moves */
  leverLine(origin: THREE.Vector3, direction: THREE.Vector3): void;
  handleLine(origin: THREE.Vector3, direction: THREE.Vector3): void;
  maskLine(origin: THREE.Vector3, direction: THREE.Vector3): void;
  /** how far each moves, in metres */
  leverTravel: number;
  handleTravel: number;
  maskTravel: number;
  /** 0 = on the ground, 1 = at cruising height */
  setLever(up: number): void;
  /** 0 = at rest, 1 = pulled */
  setHandle(pulled: number): void;
  /** drop: 0 stowed in the panel, 1 hanging within reach. fit: 0 hanging, 1 on the passenger's face. swing in radians. */
  setMask(drop: number, fit: number, swing: number): void;
  /** the gauges: cabin pressure as a fraction of 110 kPa, blood oxygen as a fraction of 100% */
  setCabinNeedle(fraction: number): void;
  setBloodNeedle(fraction: number): void;
  /** the space the breath's dots move in */
  jar: Chamber;
  /** places for tags */
  tags: { jar: THREE.Object3D; cabin: THREE.Object3D; blood: THREE.Object3D; mask: THREE.Object3D; passenger: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const FRAME = 0x59626d;
const LEVER = { x: -1.5, y: 1.32, z: 0.07, travel: 0.5 };
const JAR = { x: -0.97, y: 1.32, w: 0.6, h: 0.6 };
const CABIN = { x: -0.36, y: 1.68, size: 0.42 };
const BLOOD = { x: 0.07, y: 1.68, size: 0.42 };
const HANDLE = { x: -0.36, y: 1.31, z: 0.08, travel: 0.16 };
const SEAT = { x: 0.92 };
const FACE = new THREE.Vector3(SEAT.x, 1.625, 0.345);
const HANG = new THREE.Vector3(SEAT.x, 2.0, 0.44);
const STOWED = new THREE.Vector3(SEAT.x, 2.24, 0.44);
const HOSE = new THREE.Vector3(SEAT.x, 2.27, 0.44);
const PZ = -0.037; // plates on the instrument panel

export function build(kit: ExhibitKit): Exhibit<OxygenMasksRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.1, 0.86, 0.62, -0.15, 0.43, 0, 0x1f5f77);
  kit.timber.box(3.2, 0.05, 0.7, -0.15, 0.885, 0, 0xc9a877);
  // the instrument panel
  kit.paint.box(2.04, 1.16, 0.03, -0.69, 1.49, -0.07, FRAME);
  kit.paint.box(1.98, 1.1, 0.03, -0.69, 1.49, -0.055, 0xf3f1ea);
  // the jar: a sill and a lid, with four thin posts
  for (const y of [JAR.y - JAR.h / 2 - 0.025, JAR.y + JAR.h / 2 + 0.025]) kit.paint.box(JAR.w + 0.06, 0.05, 0.34, JAR.x, y, 0.12, FRAME);
  for (const x of [JAR.x - JAR.w / 2 - 0.01, JAR.x + JAR.w / 2 + 0.01]) kit.steel.beam([x, JAR.y - JAR.h / 2, 0.27], [x, JAR.y + JAR.h / 2, 0.27], 0.018, 0x9aa6b2);
  // the lever's slot and the handle's guide
  kit.paint.box(0.05, LEVER.travel + 0.1, 0.02, LEVER.x, LEVER.y + LEVER.travel / 2, -0.03, 0x2a2f38);
  kit.paint.box(0.05, 0.2, 0.02, HANDLE.x, HANDLE.y + 0.02, -0.03, 0x2a2f38);
  // the sensor lead from the passenger's hand to the blood oxygen gauge
  kit.steel.beam([BLOOD.x + 0.12, BLOOD.y - 0.26, -0.03], [SEAT.x - 0.27, 1.08, 0.3], 0.012, 0x2a2f38);
  // the passenger: a seat with a training dummy in it
  kit.paint.box(0.58, 0.9, 0.1, SEAT.x, 1.36, 0.0, 0x235f86);
  kit.paint.box(0.38, 0.18, 0.06, SEAT.x, 1.74, 0.07, 0xeef1f3);
  kit.paint.add(place(roundedBox(0.54, 0.13, 0.46, 0.04, 2), SEAT.x, 0.975, 0.26), 0x235f86);
  kit.paint.add(place(roundedBox(0.4, 0.5, 0.24, 0.08, 3), SEAT.x, 1.29, 0.2), 0xe7a53a);
  kit.paint.cyl(0.05, 0.055, 0.08, SEAT.x, 1.5, 0.2, 0xd9952e, 12);
  kit.paint.add(place(new THREE.SphereGeometry(0.125, 20, 14), SEAT.x, 1.66, 0.21), 0xe7a53a);
  for (const side of [-1, 1]) {
    kit.paint.add(place(roundedBox(0.1, 0.4, 0.12, 0.04, 2), SEAT.x + side * 0.25, 1.26, 0.22), 0xd9952e);
    kit.paint.add(place(roundedBox(0.1, 0.1, 0.22, 0.04, 2), SEAT.x + side * 0.25, 1.09, 0.3), 0xd9952e);
  }
  kit.paint.box(0.05, 0.05, 0.07, SEAT.x - 0.27, 1.09, 0.4, 0x2a2f38);
  // the panel of masks over the passenger's head
  kit.paint.box(0.9, 0.14, 0.5, SEAT.x, 2.34, 0.37, 0xe9e6de);
  kit.paint.box(0.34, 0.012, 0.24, SEAT.x, 2.266, 0.44, 0xc4bfb4);
  kit.colliders.push(boxCollider(-0.15, 1.0, 0.03, 3.3, 2.0, 0.74));

  /* ---- printed plates ---- */
  const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string, weight = 700, max?: number) => {
    c.fillStyle = colour;
    c.font = `${weight} ${size}px ${BODY}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    fitText(c, s, x, y, max);
  };
  // the back of the jar: pale, so the dots show
  kit.plates.add(JAR.w, JAR.h, [JAR.x, JAR.y, PZ], (c, w, h) => {
    c.fillStyle = '#eef3f6';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#b9c6cf';
    c.lineWidth = 3;
    c.strokeRect(1.5, 1.5, w - 3, h - 3);
  });
  kit.plates.add(0.64, 0.3, [JAR.x, 1.85, PZ], (c, w, h) => {
    c.fillStyle = '#0f4c63';
    c.fillRect(0, 0, w, h);
    text(c, 'ONE BREATH', w / 2, h * 0.2, h * 0.2, '#ffffff', 800);
    text(c, 'the same volume every time', w / 2, h * 0.42, h * 0.115, '#bfe6f0', 600, w * 0.94);
    const dot = (x: number, colour: string) => {
      c.fillStyle = colour;
      c.beginPath();
      c.arc(x, h * 0.74, h * 0.06, 0, Math.PI * 2);
      c.fill();
    };
    dot(w * 0.09, '#e0463c');
    c.textAlign = 'left';
    c.font = `600 ${h * 0.115}px ${BODY}`;
    c.fillStyle = '#ffffff';
    c.textBaseline = 'middle';
    c.fillText('oxygen', w * 0.15, h * 0.75);
    dot(w * 0.42, '#7f9fc4');
    fitText(c, 'nitrogen and others', w * 0.48, h * 0.75, w * 0.5);
  });
  // the lever's two ends
  kit.plates.add(0.3, 0.12, [LEVER.x, LEVER.y + LEVER.travel + 0.13, PZ], (c, w, h) => {
    c.fillStyle = '#2a2f38';
    c.fillRect(0, 0, w, h);
    text(c, 'CRUISING', w / 2, h * 0.3, h * 0.36, '#ffffff', 800, w * 0.92);
    text(c, '11 000 m', w / 2, h * 0.72, h * 0.32, '#bfe6f0', 600, w * 0.92);
  });
  kit.plates.add(0.3, 0.08, [LEVER.x, LEVER.y - 0.12, PZ], (c, w, h) => {
    c.fillStyle = '#2a2f38';
    c.fillRect(0, 0, w, h);
    text(c, 'GROUND', w / 2, h * 0.54, h * 0.56, '#ffffff', 800, w * 0.92);
  });
  // a round gauge: ticks from `from` to `to`, every `step`, numbered every second tick, with coloured bands
  const gauge = (at: { x: number; y: number; size: number }, from: number, to: number, step: number, unit: string, name: string, bands: [number, number, string][]) => {
    kit.plates.add(at.size, at.size, [at.x, at.y, PZ], (c, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const r = w * 0.47;
      c.fillStyle = '#f4f1e8';
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fill();
      const angle = (v: number) => ((-135 + ((v - from) / (to - from)) * 270 - 90) * Math.PI) / 180;
      c.lineWidth = r * 0.12;
      for (const [a, b, colour] of bands) {
        c.strokeStyle = colour;
        c.beginPath();
        c.arc(cx, cy, r * 0.9, angle(a), angle(b));
        c.stroke();
      }
      c.strokeStyle = '#14213a';
      c.fillStyle = '#14213a';
      c.lineWidth = Math.max(2, w * 0.014);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${w * 0.09}px ${BODY}`;
      const n = Math.round((to - from) / step);
      for (let i = 0; i <= n; i++) {
        const a = ((-135 + (i * 270) / n) * Math.PI) / 180;
        const sx = Math.sin(a);
        const sy = -Math.cos(a);
        c.beginPath();
        c.moveTo(cx + sx * r * 0.96, cy + sy * r * 0.96);
        c.lineTo(cx + sx * r * 0.82, cy + sy * r * 0.82);
        c.stroke();
        if (i % 2 === 0) c.fillText(String(from + i * step), cx + sx * r * 0.63, cy + sy * r * 0.63);
      }
      c.font = `700 ${w * 0.085}px ${BODY}`;
      c.fillText(unit, cx, cy + r * 0.42);
      c.font = `600 ${w * 0.07}px ${BODY}`;
      c.fillText(name, cx, cy + r * 0.7);
      void h;
    });
  };
  gauge(CABIN, 0, 110, 10, 'kPa', 'cabin air', []);
  gauge(BLOOD, 0, 100, 10, '%', 'blood oxygen', [
    [0, 60, '#d3452f'],
    [60, 88, '#e9b23a'],
    [88, 100, '#3f9d5b'],
  ]);
  kit.plates.add(0.42, 0.13, [HANDLE.x, 1.05, PZ], (c, w, h) => {
    c.fillStyle = '#7a1f14';
    c.fillRect(0, 0, w, h);
    text(c, 'PULL THE RED HANDLE', w / 2, h * 0.3, h * 0.3, '#ffffff', 800, w * 0.94);
    text(c, 'the cabin loses its pressure', w / 2, h * 0.7, h * 0.26, '#ffd9cf', 600, w * 0.94);
  });
  kit.plates.add(0.42, 0.2, [BLOOD.x, 1.3, PZ], (c, w, h) => {
    c.fillStyle = '#f4f1e8';
    c.fillRect(0, 0, w, h);
    text(c, 'How full of oxygen the', w / 2, h * 0.2, h * 0.17, '#14213a', 600, w * 0.94);
    text(c, 'haemoglobin in the blood is', w / 2, h * 0.42, h * 0.17, '#14213a', 600, w * 0.94);
    text(c, 'Red band: passes out', w / 2, h * 0.76, h * 0.18, '#b3301f', 800, w * 0.94);
  });
  kit.plates.add(
    1.5,
    0.3,
    [-0.15, 0.5, 0.312],
    (c, w, h) => {
      c.fillStyle = '#0f4c63';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffffff';
      c.font = `800 ${h * 0.4}px ${FONT}`;
      c.fillText('Oxygen masks', w / 2, h * 0.36);
      c.font = `600 ${h * 0.2}px ${BODY}`;
      c.fillStyle = '#bfe6f0';
      fitText(c, 'Lose the cabin pressure, count the oxygen, fit a mask', w / 2, h * 0.76, w * 0.94);
    },
    { px: 300 },
  );
  kit.plates.add(0.6, 0.09, [SEAT.x, 2.34, 0.622], (c, w, h) => {
    c.fillStyle = '#e9e6de';
    c.fillRect(0, 0, w, h);
    text(c, 'OXYGEN MASKS', w / 2, h * 0.54, h * 0.56, '#7a1f14', 800, w * 0.9);
  });

  /* ---- the flight lever ---- */
  const leverMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2, emissive: 0x000000 });
  const lever = new THREE.Mesh(
    merge([tint(new THREE.SphereGeometry(0.058, 18, 12), 0x2f7fd0), tint(place(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 10), 0, 0, -0.05, Math.PI / 2), 0x9aa6b2), tint(place(new THREE.BoxGeometry(0.16, 0.035, 0.012), 0, 0, -0.092), 0x2a2f38)]),
    leverMat,
  );
  lever.position.set(LEVER.x, LEVER.y, LEVER.z);
  const leverHome = new THREE.Object3D();
  leverHome.position.copy(lever.position);
  object.add(lever, leverHome);

  /* ---- the red handle ---- */
  const handleMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, emissive: 0x000000 });
  const handle = new THREE.Mesh(
    merge([
      tint(place(new THREE.CylinderGeometry(0.024, 0.024, 0.22, 14), 0, 0, 0, 0, 0, Math.PI / 2), 0xd3452f),
      tint(place(new THREE.SphereGeometry(0.03, 12, 10), -0.11, 0, 0), 0xd3452f),
      tint(place(new THREE.SphereGeometry(0.03, 12, 10), 0.11, 0, 0), 0xd3452f),
      tint(place(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 8), 0, 0.1, -0.03, 0.3), 0xb9c1ca),
    ]),
    handleMat,
  );
  handle.position.set(HANDLE.x, HANDLE.y, HANDLE.z);
  const handleHome = new THREE.Object3D();
  handleHome.position.copy(handle.position);
  handleHome.rotation.z = Math.PI; // its +y points down: the way the handle is pulled
  object.add(handle, handleHome);

  /* ---- the mask and its hose ---- */
  const maskMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: 0x000000 });
  const mask = new THREE.Mesh(
    merge([
      tint(place(new THREE.CylinderGeometry(0.042, 0.078, 0.075, 18), 0, 0, 0, Math.PI / 2), 0xf2c230),
      tint(place(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), 0, 0, 0.05, Math.PI / 2), 0xd9a81f),
      tint(place(new THREE.SphereGeometry(0.05, 12, 10), 0, -0.115, 0.02, 0, 0, 0, [0.8, 1.25, 0.5]), 0xf4f1e8),
    ]),
    maskMat,
  );
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0xdfe7ea, roughness: 0.4 });
  const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 6).translate(0, 0.5, 0), hoseMat);
  mask.visible = false;
  hose.visible = false;
  const maskHome = new THREE.Object3D();
  maskHome.position.copy(HANG);
  maskHome.lookAt(FACE); // its +z points from where the mask hangs to the passenger's face
  object.add(mask, hose, maskHome);

  /* ---- the needles ---- */
  const needleMat = new THREE.MeshBasicMaterial({ color: 0x14213a, toneMapped: false });
  const needleGeo = place(new THREE.BoxGeometry(0.014, 0.17, 0.004), 0, 0.066, 0);
  const cabinNeedle = new THREE.Mesh(needleGeo, needleMat);
  cabinNeedle.position.set(CABIN.x, CABIN.y, PZ + 0.008);
  const bloodNeedle = new THREE.Mesh(needleGeo, needleMat);
  bloodNeedle.position.set(BLOOD.x, BLOOD.y, PZ + 0.008);
  object.add(cabinNeedle, bloodNeedle);
  const turn = (needle: THREE.Mesh, fraction: number) => {
    needle.rotation.z = (Math.PI * 3) / 4 - Math.max(0, Math.min(1, fraction)) * ((Math.PI * 3) / 2);
  };

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const m = new THREE.Matrix4();
  const UP = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const line = (home: THREE.Object3D, column: number) => (origin: THREE.Vector3, direction: THREE.Vector3) => {
    home.updateWorldMatrix(true, false);
    m.copy(home.matrixWorld);
    origin.setFromMatrixPosition(m);
    direction.setFromMatrixColumn(m, column).normalize();
  };
  const rig: OxygenMasksRig = {
    root: object,
    lever,
    handle,
    mask,
    leverLine: line(leverHome, 1),
    handleLine: line(handleHome, 1),
    maskLine: line(maskHome, 2),
    leverTravel: LEVER.travel,
    handleTravel: HANDLE.travel,
    maskTravel: HANG.distanceTo(FACE),
    setLever(up) {
      lever.position.y = LEVER.y + Math.max(0, Math.min(1, up)) * LEVER.travel;
    },
    setHandle(pulled) {
      handle.position.y = HANDLE.y - Math.max(0, Math.min(1, pulled)) * HANDLE.travel;
    },
    setMask(drop, fit, swing) {
      const shown = drop > 0.02;
      mask.visible = hose.visible = shown;
      if (!shown) return;
      at.lerpVectors(STOWED, HANG, Math.min(1, drop)).lerp(FACE, Math.max(0, Math.min(1, fit)));
      at.x += Math.sin(swing) * (HOSE.y - at.y) * (1 - fit);
      mask.position.copy(at);
      // the hose runs from the panel to the top of the mask
      dir.copy(at).setY(at.y + 0.03).sub(HOSE);
      const length = dir.length();
      hose.position.copy(HOSE);
      hose.quaternion.setFromUnitVectors(UP, dir.divideScalar(length));
      hose.scale.set(1, length, 1);
    },
    setCabinNeedle(fraction) {
      turn(cabinNeedle, fraction);
    },
    setBloodNeedle(fraction) {
      turn(bloodNeedle, fraction);
    },
    jar: [JAR.x - JAR.w / 2 + 0.03, JAR.x + JAR.w / 2 - 0.03, JAR.y - JAR.h / 2 + 0.03, JAR.y + JAR.h / 2 - 0.03, 0.0, 0.24],
    tags: { jar: tag(JAR.x, 0.74, 0.34), cabin: tag(CABIN.x, CABIN.y + 0.24, 0), blood: tag(BLOOD.x, BLOOD.y + 0.24, 0), mask: tag(SEAT.x, 2.02, 0.44), passenger: tag(SEAT.x, 1.2, 0.34) },
    setHighlight(on) {
      leverMat.emissive.setHex(on ? 0x0a2444 : 0x000000);
      handleMat.emissive.setHex(on ? 0x4a1208 : 0x000000);
      maskMat.emissive.setHex(on ? 0x3a2c00 : 0x000000);
    },
  };
  rig.setCabinNeedle(101.3 / 110);
  rig.setBloodNeedle(0.975);

  return {
    object,
    rig,
    // the masks hang from a panel near the ceiling, so this shot looks a little higher than its neighbours'
    shot: { position: [-0.15, 1.76, 4.1], target: [-0.15, 1.7, 0.1], fov: 50 },
    dispose() {
      lever.geometry.dispose();
      leverMat.dispose();
      handle.geometry.dispose();
      handleMat.dispose();
      mask.geometry.dispose();
      maskMat.dispose();
      hose.geometry.dispose();
      hoseMat.dispose();
      needleGeo.dispose();
      needleMat.dispose();
    },
  };
}
