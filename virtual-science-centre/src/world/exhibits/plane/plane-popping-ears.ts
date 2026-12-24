// Popping ears: a large cutaway of an ear in a pressure case. From left to right: the ear canal, open to the
// cabin air; the eardrum; the middle ear with its shut-in air; and the narrow tube down to the throat. A hand
// pump thins the cabin air (the plane climbs) or lets it back (the plane descends), and a red button on the
// sill is the swallow that opens the tube.
// Built around its own origin against the cabin wall: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

/** A box in the exhibit's own space: [minX, maxX, minY, maxY, minZ, maxZ]. */
export type Chamber = [number, number, number, number, number, number];

export interface PoppingEarsRig {
  /** the exhibit itself: arrows and particles are placed in its space */
  root: THREE.Object3D;
  /** the pump's handle and the swallow button */
  plunger: THREE.Object3D;
  swallow: THREE.Object3D;
  /** the line the pump handle moves along, in world space: where it is when pushed home, and the way it pulls out */
  plungerLine(origin: THREE.Vector3, direction: THREE.Vector3): void;
  /** how far the handle pulls out, in metres */
  plungerTravel: number;
  /** 0 = pushed home (on the ground), 1 = pulled right out (cruising height) */
  setPlunger(out: number): void;
  /** 0 = at rest, 1 = pressed in */
  setSwallow(pressed: number): void;
  /** 1 = the eardrum bulges fully outwards (towards the ear canal), -1 = fully inwards, 0 = flat */
  setBulge(bulge: number): void;
  /** the cabin pressure gauge: 0 at 70 kPa, 1 at 105 kPa */
  setNeedle(fraction: number): void;
  /** the spaces the air's particles move in */
  chambers: { canal: Chamber; middle: Chamber; throat: Chamber };
  /** the tube's two ends, in the exhibit's space: at the middle ear and at the throat */
  tube: { ear: THREE.Vector3; throat: THREE.Vector3 };
  /** the middle of the eardrum on the visitor's side, in the exhibit's space, and how far its middle moves at full bulge */
  drum: THREE.Vector3;
  drumReach: number;
  /** places for tags */
  tags: { canal: THREE.Object3D; middle: THREE.Object3D; tube: THREE.Object3D; drum: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const FRAME = 0x59626d;
const ZC = 0.15; // middle of the display's depth
const DX = 0.3; // middle of the display, left to right
const DRUM = { x: 0.2, y: 1.5, height: 0.34, reach: 0.07 };
const PUMP = { x: -1.38, z: 0.12, home: 1.5, travel: 0.4 };
const DIAL = { x: -1.0, y: 1.76, z: -0.012, size: 0.36 };
const BUTTON = { x: 1.1, y: 0.94, z: 0.38, travel: 0.03 };
const TISSUE = '#eebfaa';
const SKIN = '#d99c84';
const CABIN_AIR = '#f3ead9';
const EAR_AIR = '#e7e1f3';
const EDGE = '#8c5a48';

export function build(kit: ExhibitKit): Exhibit<PoppingEarsRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.1, 0.86, 0.62, -0.15, 0.43, 0, 0x1f5f77);
  kit.timber.box(3.2, 0.05, 0.7, -0.15, 0.885, 0, 0xc9a877);
  // the case the ear model sits in
  kit.paint.box(2.06, 1.14, 0.04, DX, 1.49, -0.06, 0xf3f1ea);
  kit.paint.box(2.06, 0.06, 0.42, DX, 0.94, ZC, FRAME);
  kit.paint.box(2.06, 0.05, 0.42, DX, 1.985, ZC, FRAME);
  kit.paint.box(0.05, 1.0, 0.42, DX - 1.005, 1.46, ZC, FRAME);
  kit.paint.box(0.05, 1.0, 0.42, DX + 1.005, 1.46, ZC, FRAME);
  // the pump: a cylinder standing on the bench, a pipe into the case, and a panel behind with the gauge
  kit.paint.box(0.8, 1.12, 0.05, -1.19, 1.47, -0.045, FRAME);
  kit.steel.cyl(0.07, 0.07, 0.46, PUMP.x, 0.91, PUMP.z, 0x9aa6b2, 16);
  kit.paint.cyl(0.085, 0.085, 0.04, PUMP.x, 1.35, PUMP.z, 0x2a2f38, 16);
  kit.steel.beam([PUMP.x + 0.05, 1.0, PUMP.z], [DX - 1.0, 1.0, PUMP.z], 0.05, 0x9aa6b2);
  kit.colliders.push(boxCollider(-0.15, 1.0, 0.03, 3.3, 2.0, 0.74));

  /* ---- printed plates ---- */
  const caption = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour: string, weight = 700) => {
    c.fillStyle = colour;
    c.font = `${weight} ${size}px ${BODY}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x, y);
  };
  // the ear in section
  const PW = 1.96;
  const PH = 1.0;
  kit.plates.add(
    PW,
    PH,
    [DX, 1.47, -0.037],
    (c, w, h) => {
      const X = (x: number) => ((x - (DX - PW / 2)) / PW) * w;
      const Y = (y: number) => (1 - (y - 0.97) / PH) * h;
      const S = (m: number) => (m / PW) * w;
      const box = (x0: number, x1: number, y0: number, y1: number, r: number, fill: string) => {
        c.beginPath();
        c.roundRect(X(x0), Y(y1), S(x1 - x0), S(y1 - y0), S(r));
        c.fillStyle = fill;
        c.fill();
        c.strokeStyle = EDGE;
        c.lineWidth = Math.max(1.5, S(0.008));
        c.stroke();
      };
      c.fillStyle = TISSUE;
      c.fillRect(0, 0, w, h);
      // the cabin air outside the head, and the outer ear that cups round the canal's mouth
      c.fillStyle = CABIN_AIR;
      c.fillRect(0, 0, X(-0.46), h);
      c.fillStyle = SKIN;
      for (const y of [1.8, 1.2]) {
        c.beginPath();
        c.ellipse(X(-0.46), Y(y), S(0.11), S(0.17), 0, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = TISSUE;
      c.fillRect(X(-0.46), 0, w, h);
      // the throat, open to the cabin through the nose and the mouth
      box(0.92, 1.4, 0.9, 1.36, 0.05, CABIN_AIR);
      // the tube from the middle ear down to the throat: a narrow channel, pinched shut near the throat
      c.lineCap = 'round';
      c.strokeStyle = EDGE;
      c.lineWidth = S(0.075);
      c.beginPath();
      c.moveTo(X(0.62), Y(1.28));
      c.lineTo(X(0.98), Y(1.1));
      c.stroke();
      c.strokeStyle = '#f0e3e2';
      c.lineWidth = S(0.055);
      c.stroke();
      // the middle ear and the ear canal
      box(DRUM.x, 0.74, 1.24, 1.76, 0.07, EAR_AIR);
      box(-0.6, DRUM.x, 1.36, 1.64, 0.0, CABIN_AIR);
      c.fillStyle = CABIN_AIR;
      c.fillRect(X(-0.62), Y(1.64) + 1, S(0.2), S(0.28) - 2);
      // the inner ear: a coiled tube, for the look of the thing
      c.strokeStyle = '#b77a63';
      c.lineWidth = S(0.022);
      c.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * Math.PI * 4.5;
        const r = 0.02 + 0.085 * (i / 60);
        const px = X(1.03 + Math.cos(a) * r);
        const py = Y(1.68 + Math.sin(a) * r);
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.stroke();
      caption(c, 'EAR CANAL', X(-0.2), Y(1.3), h * 0.05, '#5a2d1e');
      caption(c, 'MIDDLE EAR', X(0.47), Y(1.82), h * 0.05, '#5a2d1e');
      caption(c, 'TUBE', X(0.72), Y(1.1), h * 0.045, '#5a2d1e');
      caption(c, 'THROAT', X(1.1), Y(1.41), h * 0.045, '#5a2d1e');
      caption(c, 'inner ear', X(1.03), Y(1.86), h * 0.04, '#8c5a48', 600);
      caption(c, 'CABIN', X(-0.57), Y(1.9), h * 0.04, '#14213a');
      caption(c, 'AIR', X(-0.57), Y(1.85), h * 0.04, '#14213a');
    },
    { px: 320 },
  );
  // labels along the sill
  kit.plates.add(
    1.5,
    0.075,
    [DX - 0.2, 0.94, 0.362],
    (c, w, h) => {
      c.fillStyle = '#2a2f38';
      c.fillRect(0, 0, w, h);
      const at = (x: number) => ((x - (DX - 0.2) + 0.75) / 1.5) * w;
      caption(c, 'Eardrum', at(DRUM.x), h * 0.54, h * 0.6, '#ffffff');
      c.font = `700 ${h * 0.52}px ${BODY}`;
      c.fillStyle = '#ffd9cf';
      fitText(c, 'To swallow, press the red button', at(0.6), h * 0.54, w * 0.3);
    },
    { px: 560 },
  );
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
      c.fillText('Popping ears', w / 2, h * 0.36);
      c.font = `600 ${h * 0.2}px ${BODY}`;
      c.fillStyle = '#bfe6f0';
      c.fillText('Pump the cabin air, watch the eardrum, then swallow', w / 2, h * 0.76);
    },
    { px: 300 },
  );
  // the cabin pressure gauge: 70 to 105 kPa round three quarters of a circle
  kit.plates.add(DIAL.size, DIAL.size, [DIAL.x, DIAL.y, DIAL.z], (c, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.47;
    c.fillStyle = '#f4f1e8';
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#14213a';
    c.fillStyle = '#14213a';
    c.lineWidth = Math.max(2, w * 0.016);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i <= 7; i++) {
      const a = ((-135 + (i * 270) / 7) * Math.PI) / 180;
      const sx = Math.sin(a);
      const sy = -Math.cos(a);
      c.beginPath();
      c.moveTo(cx + sx * r * 0.96, cy + sy * r * 0.96);
      c.lineTo(cx + sx * r * 0.82, cy + sy * r * 0.82);
      c.stroke();
      c.font = `700 ${w * 0.1}px ${BODY}`;
      if (i % 2 === 0 || i === 7) c.fillText(String(70 + i * 5), cx + sx * r * 0.62, cy + sy * r * 0.62);
    }
    c.font = `700 ${w * 0.085}px ${BODY}`;
    c.fillText('kPa', cx, cy + r * 0.5);
    c.font = `600 ${w * 0.07}px ${BODY}`;
    c.fillText('cabin air', cx, cy + r * 0.72);
  });
  // beside the pump: which way is which
  kit.plates.add(
    0.36,
    0.52,
    [DIAL.x, 1.26, DIAL.z],
    (c, w, h) => {
      c.fillStyle = '#f4f1e8';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const line = (text: string, y: number, size: number, colour: string, weight = 700) => {
        c.fillStyle = colour;
        c.font = `${weight} ${h * size}px ${BODY}`;
        fitText(c, text, w / 2, h * y, w * 0.92);
      };
      line('PULL UP', 0.12, 0.085, '#0f4c63', 800);
      line('The plane climbs:', 0.24, 0.062, '#14213a', 600);
      line('cabin air is let out', 0.33, 0.062, '#14213a', 600);
      line('PUSH DOWN', 0.56, 0.085, '#0f4c63', 800);
      line('The plane descends:', 0.68, 0.062, '#14213a', 600);
      line('cabin air is let back', 0.77, 0.062, '#14213a', 600);
    },
    { px: 420 },
  );
  // behind the pump handle: the two ends of its travel
  kit.plates.add(
    0.3,
    0.62,
    [PUMP.x, PUMP.home + PUMP.travel / 2, -0.012],
    (c, w, h) => {
      c.fillStyle = '#2a2f38';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${h * 0.075}px ${BODY}`;
      c.fillText('CRUISING', w / 2, h * 0.07);
      c.fillText('GROUND', w / 2, h * 0.93);
      c.strokeStyle = '#8d949c';
      c.lineWidth = 2;
      for (let i = 0; i <= 8; i++) {
        const y = h * (0.177 + (i / 8) * 0.645);
        c.beginPath();
        c.moveTo(w * 0.2, y);
        c.lineTo(w * (i % 4 === 0 ? 0.42 : 0.32), y);
        c.stroke();
      }
    },
    { px: 420 },
  );

  /* ---- the eardrum: a thin sheet that bulges one way or the other ---- */
  const drumGeo = new THREE.BoxGeometry(0.028, DRUM.height, 0.3, 1, 16, 1);
  const drumHome = (drumGeo.attributes.position.array as Float32Array).slice();
  const drumMat = new THREE.MeshStandardMaterial({ color: 0xc9694f, roughness: 0.6, emissive: 0x2a0d06 });
  const drum = new THREE.Mesh(drumGeo, drumMat);
  drum.position.set(DRUM.x, DRUM.y, ZC);
  object.add(drum);

  /* ---- the pump handle ---- */
  const plungerMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2, emissive: 0x000000 });
  const plunger = new THREE.Mesh(
    merge([
      tint(place(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 14), 0, 0, 0, 0, 0, Math.PI / 2), 0xe2a51f),
      tint(place(new THREE.SphereGeometry(0.036, 12, 10), -0.15, 0, 0), 0xe2a51f),
      tint(place(new THREE.SphereGeometry(0.036, 12, 10), 0.15, 0, 0), 0xe2a51f),
      tint(place(new THREE.CylinderGeometry(0.014, 0.014, 0.58, 10), 0, -0.29, 0), 0xb9c1ca),
    ]),
    plungerMat,
  );
  plunger.position.set(PUMP.x, PUMP.home, PUMP.z);
  const slide = new THREE.Object3D();
  slide.position.copy(plunger.position);
  object.add(plunger, slide);

  /* ---- the swallow button ---- */
  const buttonMat = new THREE.MeshStandardMaterial({ color: 0xd3452f, roughness: 0.45, emissive: 0x000000 });
  const button = new THREE.Mesh(
    merge([place(new THREE.CylinderGeometry(0.06, 0.06, 0.035, 20), 0, 0, 0, Math.PI / 2), place(new THREE.SphereGeometry(0.06, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, 0.012, Math.PI / 2, 0, 0, [1, 0.45, 1])]),
    buttonMat,
  );
  button.position.set(BUTTON.x, BUTTON.y, BUTTON.z);
  object.add(button);

  /* ---- the gauge's needle ---- */
  const needleMat = new THREE.MeshBasicMaterial({ color: 0xc0392b, toneMapped: false });
  const needle = new THREE.Mesh(place(new THREE.BoxGeometry(0.012, 0.145, 0.004), 0, 0.056, 0), needleMat);
  needle.position.set(DIAL.x, DIAL.y, DIAL.z + 0.008);
  object.add(needle);

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const m = new THREE.Matrix4();
  const z0 = -0.02;
  const z1 = 0.3;
  const rig: PoppingEarsRig = {
    root: object,
    plunger,
    swallow: button,
    plungerLine(origin, direction) {
      slide.updateWorldMatrix(true, false);
      m.copy(slide.matrixWorld);
      origin.setFromMatrixPosition(m);
      direction.setFromMatrixColumn(m, 1).normalize();
    },
    plungerTravel: PUMP.travel,
    setPlunger(out) {
      plunger.position.y = PUMP.home + Math.max(0, Math.min(1, out)) * PUMP.travel;
    },
    setSwallow(pressed) {
      button.position.z = BUTTON.z - Math.max(0, Math.min(1, pressed)) * BUTTON.travel;
    },
    setBulge(bulge) {
      const b = Math.max(-1, Math.min(1, bulge));
      const pos = drumGeo.attributes.position as THREE.BufferAttribute;
      const p = pos.array as Float32Array;
      const half = DRUM.height / 2;
      for (let i = 0; i < p.length; i += 3) {
        const y = drumHome[i + 1] / half;
        // outwards is towards the ear canal, which is on the -x side
        p[i] = drumHome[i] - b * DRUM.reach * (1 - y * y);
      }
      pos.needsUpdate = true;
    },
    setNeedle(fraction) {
      needle.rotation.z = (Math.PI * 3) / 4 - Math.max(0, Math.min(1, fraction)) * ((Math.PI * 3) / 2);
    },
    chambers: {
      canal: [-0.66, DRUM.x - 0.09, 1.38, 1.62, z0, z1],
      middle: [DRUM.x + 0.09, 0.72, 1.27, 1.73, z0, z1],
      throat: [0.95, 1.27, 0.99, 1.33, z0, z1],
    },
    tube: { ear: new THREE.Vector3(0.62, 1.28, ZC + 0.1), throat: new THREE.Vector3(0.98, 1.1, ZC + 0.1) },
    drum: new THREE.Vector3(DRUM.x, DRUM.y, ZC + 0.17),
    drumReach: DRUM.reach,
    tags: { canal: tag(-0.2, 1.93, ZC), middle: tag(0.47, 1.93, ZC), tube: tag(1.1, 1.6, ZC), drum: tag(DRUM.x, 1.0, ZC) },
    setHighlight(on) {
      plungerMat.emissive.setHex(on ? 0x4a3200 : 0x000000);
      buttonMat.emissive.setHex(on ? 0x4a1208 : 0x000000);
    },
  };
  rig.setNeedle((101.3 - 70) / 35);

  return {
    object,
    rig,
    // the dock covers the foot of the screen, so the shot aims above the middle of the exhibit
    shot: { position: [-0.15, 1.62, 4.1], target: [-0.15, 1.47, 0.1], fov: 46 },
    dispose() {
      drumGeo.dispose();
      drumMat.dispose();
      plunger.geometry.dispose();
      plungerMat.dispose();
      button.geometry.dispose();
      buttonMat.dispose();
      needle.geometry.dispose();
      needleMat.dispose();
    },
  };
}
