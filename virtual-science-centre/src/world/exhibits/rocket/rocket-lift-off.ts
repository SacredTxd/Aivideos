// Launch control, on the viewing deck: a tracking mount the visitor stands in. Its head tilts to follow the
// rocket, and carries the thrust lever and a screen that plots acceleration against time, so both stay in
// front of the visitor while they watch the rocket climb. The rocket itself belongs to the hall.
// Built around its own origin: the visitor stands on the +z side and the rocket is straight ahead, at -z.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT, HALL_COLOURS } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import type { Launcher } from '../../rocket/vehicle';
import { fitText } from '../../../core/lettering';

export interface LiftOffRig {
  /** the thrust lever: take hold of it and move it up its arc */
  lever: THREE.Object3D;
  /** the lever's pivot, the axis it turns about and the direction of angle zero, in world space as the head is now */
  leverFrame(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** the lever's angle, in radians, at no thrust and at full thrust */
  leverRange: readonly [number, number];
  /** move the lever: 0 = no thrust, 1 = full thrust */
  setLever(fraction: number): void;
  /** tilt the head, in radians above level; the camera looks along it */
  setPitch(pitch: number): void;
  /** where the visitor's eye is, in world space */
  eye(out: THREE.Vector3): THREE.Vector3;
  /** the way the head points at a pitch, in world space */
  aim(pitch: number, out: THREE.Vector3): THREE.Vector3;
  /** a unit vector to the visitor's right, in world space */
  right(out: THREE.Vector3): THREE.Vector3;
  /**
   * Plot acceleration against time. `points` holds time and acceleration in turn; `count` is the number of
   * points. `goal` draws a dashed line at that acceleration.
   */
  drawGraph(points: ArrayLike<number>, count: number, goal: number, note: string): void;
  setHighlight(on: boolean): void;
  /** the hall's rocket; the hall adds this when it places the exhibit */
  launcher: Launcher;
}

/** the visitor's eye, in the exhibit's own space */
const EYE: [number, number, number] = [0, 1.5, 0.9];
/** how far in front of the eye the head's instruments are */
const REACH = 1.9;
/** the yoke's two posts stand this far either side of the visitor */
const POST = 1.72;
/** the pitch the head rests at */
export const REST_PITCH = 0.22;
/** half the width of the head, for a camera that must fit it in */
export const HALF_WIDTH = 1.78;
/** how far in front of the eye the instruments are */
export const HEAD_REACH = 1.9;
const DARK = 0x2a2f38;
const STEEL = 0x8b929b;
const ACCENT = new THREE.Color(HALL_COLOURS.rocket.main).getHex();
const LEVER = { x: 1.48, y: -0.18, length: 0.44, from: -0.18, to: 1.22 };
/** radius of the arc of the lever's scale */
const ARC = 0.3;
const SCALE = { w: 0.62, h: 0.62, x: 1.2, y: 0.04 };

export function build(kit: ExhibitKit): Exhibit<Omit<LiftOffRig, 'launcher'>> {
  const object = new THREE.Group();

  /* ---- what never moves: the base, the two posts of the yoke and the plate ---- */
  kit.stone.box(4.1, 0.05, 1.7, 0, 0.025, 1.05, 0xb9b4a8);
  for (const s of [-1, 1]) {
    kit.steel.box(0.18, EYE[1] + 0.18, 0.22, s * POST, (EYE[1] + 0.18) / 2, EYE[2], STEEL);
    kit.steel.add(place(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 18), s * POST, EYE[1], EYE[2], 0, 0, Math.PI / 2), DARK);
    kit.stone.box(0.5, 0.3, 0.6, s * POST, 0.15, EYE[2], 0x8f8b85);
    kit.colliders.push(boxCollider(s * POST, 1, EYE[2], 0.4, 2, 0.5));
  }
  // footprints where the visitor stands
  kit.plates.add(0.9, 0.5, [0, 0.056, EYE[2] + 1.05], (c, w, h) => {
    c.fillStyle = HALL_COLOURS.rocket.main;
    c.beginPath();
    c.roundRect(0, 0, w, h, h * 0.2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.34}px ${FONT}`;
    fitText(c, 'Launch control', w / 2, h * 0.36, w * 0.88);
    c.font = `600 ${h * 0.2}px ${BODY}`;
    c.fillText('Stand here', w / 2, h * 0.72);
  }, { rx: -Math.PI / 2, px: 260 });

  /* ---- the head: everything on it is placed as the visitor sees it (x to the right, y up, -z ahead) ---- */
  const head = new THREE.Group();
  head.position.set(...EYE);
  head.rotation.x = REST_PITCH;
  const parts: THREE.BufferGeometry[] = [];
  const bar = (a: [number, number, number], b: [number, number, number], thick: number, colour: number) => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    const g = new THREE.BoxGeometry(thick, len, thick);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    parts.push(tint(g, colour));
  };
  const low = -0.4;
  for (const s of [-1, 1]) bar([s * (POST - 0.1), 0, 0], [s * (POST - 0.1), low, -REACH], 0.09, STEEL);
  bar([-POST + 0.06, low, -REACH], [POST - 0.06, low, -REACH], 0.09, STEEL);
  // the screen's case, on the left
  const SCREEN = { w: 0.96, h: 0.6, x: -1.22, y: 0.06, turn: 0.32 };
  parts.push(tint(place(new THREE.BoxGeometry(SCREEN.w + 0.1, SCREEN.h + 0.1, 0.07), SCREEN.x, SCREEN.y, -REACH - 0.045, 0, SCREEN.turn, 0), DARK));
  bar([SCREEN.x, low, -REACH], [SCREEN.x, SCREEN.y - SCREEN.h / 2, -REACH - 0.04], 0.07, STEEL);
  // the lever's quadrant, on the right
  parts.push(tint(place(new THREE.BoxGeometry(SCALE.w + 0.08, SCALE.h + 0.08, 0.05), SCALE.x, SCALE.y, -REACH - 0.035), DARK));
  bar([SCALE.x, low, -REACH], [SCALE.x, SCALE.y - SCALE.h / 2, -REACH - 0.03], 0.07, STEEL);
  parts.push(tint(place(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 16), LEVER.x, LEVER.y, -REACH + 0.02, Math.PI / 2), STEEL));
  const frameMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.45 });
  const frame = new THREE.Mesh(merge(parts), frameMat);
  frame.castShadow = true;
  head.add(frame);

  /* ---- the screen: acceleration against time ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 300;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(SCREEN.x, SCREEN.y, -REACH);
  screen.rotation.y = SCREEN.turn;
  head.add(screen);
  const drawGraph = (points: ArrayLike<number>, count: number, goal: number, note: string) => {
    const w = canvas.width;
    const h = canvas.height;
    g.fillStyle = '#0d1a24';
    g.fillRect(0, 0, w, h);
    // the plot area, with room for the scales
    const x0 = 62;
    const x1 = w - 16;
    const y0 = h - 46;
    const y1 = 40;
    let tMax = 20;
    let aMax = 8;
    let aMin = 0;
    for (let i = 0; i < count; i++) {
      tMax = Math.max(tMax, points[i * 2]);
      aMax = Math.max(aMax, points[i * 2 + 1]);
      aMin = Math.min(aMin, points[i * 2 + 1]);
    }
    tMax = Math.ceil(tMax / 20) * 20;
    aMax = Math.ceil(aMax / 4) * 4;
    aMin = Math.floor(aMin / 4) * 4;
    const px = (t: number) => x0 + ((x1 - x0) * t) / tMax;
    const py = (a: number) => y0 + ((y1 - y0) * (a - aMin)) / (aMax - aMin);
    g.font = `600 17px ${BODY}`;
    g.textBaseline = 'middle';
    g.lineWidth = 1;
    for (let a = aMin; a <= aMax + 1e-6; a += (aMax - aMin) / 4 > 4 ? 4 * Math.ceil((aMax - aMin) / 16) : 2) {
      g.strokeStyle = a === 0 ? 'rgba(200,230,245,0.75)' : 'rgba(160,200,220,0.25)';
      g.beginPath();
      g.moveTo(x0, py(a));
      g.lineTo(x1, py(a));
      g.stroke();
      g.fillStyle = '#bfe6f0';
      g.textAlign = 'right';
      g.fillText(String(a), x0 - 8, py(a));
    }
    g.textAlign = 'center';
    g.textBaseline = 'top';
    for (let t = 0; t <= tMax + 1e-6; t += tMax / 4) {
      g.strokeStyle = 'rgba(160,200,220,0.25)';
      g.beginPath();
      g.moveTo(px(t), y0);
      g.lineTo(px(t), y1);
      g.stroke();
      g.fillStyle = '#bfe6f0';
      g.fillText(String(Math.round(t)), px(t), y0 + 6);
    }
    g.strokeStyle = 'rgba(200,230,245,0.75)';
    g.beginPath();
    g.moveTo(x0, y1);
    g.lineTo(x0, y0);
    g.stroke();
    // the goal
    if (goal <= aMax) {
      g.setLineDash([8, 6]);
      g.strokeStyle = '#ffc21a';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x0, py(goal));
      g.lineTo(x1, py(goal));
      g.stroke();
      g.setLineDash([]);
    }
    g.fillStyle = '#e8f6fb';
    g.font = `700 18px ${BODY}`;
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText('acceleration / m/s²', 8, 8);
    g.textAlign = 'right';
    g.fillText('time since lift-off / s', w - 10, h - 24);
    if (note) {
      g.fillStyle = '#ffc21a';
      g.textAlign = 'right';
      g.fillText(note, w - 10, 8);
    }
    if (count > 0) {
      g.strokeStyle = '#7dffb0';
      g.lineWidth = 4;
      g.lineJoin = 'round';
      g.beginPath();
      for (let i = 0; i < count; i++) {
        const x = px(points[i * 2]);
        const y = py(points[i * 2 + 1]);
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
      g.fillStyle = '#7dffb0';
      g.beginPath();
      g.arc(px(points[(count - 1) * 2]), py(points[(count - 1) * 2 + 1]), 6, 0, Math.PI * 2);
      g.fill();
    }
    screenMap.needsUpdate = true;
  };
  drawGraph([], 0, 6, '');

  /* ---- the lever's scale: thrust in millions of newtons round an arc ---- */
  const scaleCanvas = document.createElement('canvas');
  scaleCanvas.width = scaleCanvas.height = 320;
  const sc = scaleCanvas.getContext('2d')!;
  {
    const w = 320;
    const u = w / SCALE.w;
    sc.fillStyle = '#f4f1e8';
    sc.fillRect(0, 0, w, w);
    // the pivot, as it sits on the plate
    const cx = (LEVER.x - SCALE.x + SCALE.w / 2) * u;
    const cy = (SCALE.h / 2 - (LEVER.y - SCALE.y)) * u;
    const r = ARC * u;
    sc.strokeStyle = '#14213a';
    sc.fillStyle = '#14213a';
    sc.lineWidth = 4;
    // an angle a up from pointing left is, on the canvas, pi + a
    sc.beginPath();
    sc.arc(cx, cy, r, Math.PI + LEVER.from, Math.PI + LEVER.to);
    sc.stroke();
    sc.textAlign = 'center';
    sc.textBaseline = 'middle';
    for (let i = 0; i <= 15; i++) {
      const a = Math.PI + LEVER.from + ((LEVER.to - LEVER.from) * i) / 15;
      const long = i % 5 === 0;
      sc.lineWidth = long ? 4 : 2;
      sc.beginPath();
      sc.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      sc.lineTo(cx + Math.cos(a) * (r - (long ? 26 : 14)), cy + Math.sin(a) * (r - (long ? 26 : 14)));
      sc.stroke();
      if (long) {
        sc.font = `800 26px ${BODY}`;
        sc.fillText((i / 2).toFixed(1), cx + Math.cos(a) * (r - 52), cy + Math.sin(a) * (r - 52));
      }
    }
    sc.font = `800 24px ${FONT}`;
    sc.textAlign = 'right';
    sc.fillText('THRUST', w - 14, 26);
    sc.font = `600 19px ${BODY}`;
    sc.fillText('million newtons', w - 14, 52);
  }
  const scaleMap = new THREE.CanvasTexture(scaleCanvas);
  scaleMap.colorSpace = THREE.SRGBColorSpace;
  scaleMap.anisotropy = 4;
  const scaleMat = new THREE.MeshBasicMaterial({ map: scaleMap, toneMapped: false });
  const scale = new THREE.Mesh(new THREE.PlaneGeometry(SCALE.w, SCALE.h), scaleMat);
  scale.position.set(SCALE.x, SCALE.y, -REACH);
  head.add(scale);

  /* ---- the lever ---- */
  const leverMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2, emissive: 0x000000 });
  const lever = new THREE.Mesh(
    merge([
      tint(place(new THREE.BoxGeometry(LEVER.length, 0.05, 0.03), LEVER.length / 2, 0, 0), DARK),
      tint(place(new THREE.SphereGeometry(0.062, 16, 12), LEVER.length, 0, 0.01), ACCENT),
    ]),
    leverMat,
  );
  lever.position.set(LEVER.x, LEVER.y, -REACH + 0.045);
  lever.castShadow = false;
  head.add(lever);
  // an unseen marker at the pivot: its own -z is the axis and its own -x is angle zero
  const pivot = new THREE.Object3D();
  pivot.position.copy(lever.position);
  head.add(pivot);
  object.add(head);

  const setLever = (fraction: number) => {
    const a = LEVER.from + (LEVER.to - LEVER.from) * Math.max(0, Math.min(1, fraction));
    lever.rotation.z = Math.PI - a;
  };
  setLever(0);
  const m = new THREE.Matrix4();
  const rig: Omit<LiftOffRig, 'launcher'> = {
    lever,
    leverFrame(centre, axis, zero) {
      pivot.updateWorldMatrix(true, false);
      m.copy(pivot.matrixWorld);
      centre.setFromMatrixPosition(m);
      axis.setFromMatrixColumn(m, 2).normalize().negate();
      zero.setFromMatrixColumn(m, 0).normalize().negate();
    },
    leverRange: [LEVER.from, LEVER.to],
    setLever,
    setPitch(pitch) {
      head.rotation.x = pitch;
    },
    eye(out) {
      object.updateWorldMatrix(true, false);
      return out.set(...EYE).applyMatrix4(object.matrixWorld);
    },
    aim(pitch, out) {
      object.updateWorldMatrix(true, false);
      return out.set(0, Math.sin(pitch), -Math.cos(pitch)).transformDirection(object.matrixWorld);
    },
    right(out) {
      object.updateWorldMatrix(true, false);
      return out.set(1, 0, 0).transformDirection(object.matrixWorld);
    },
    drawGraph,
    setHighlight(on) {
      leverMat.emissive.setHex(on ? 0x4a1c0c : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: EYE, target: [EYE[0], EYE[1] + Math.sin(REST_PITCH) * 10, EYE[2] - Math.cos(REST_PITCH) * 10], fov: 60 },
    dispose() {
      screenMap.dispose();
      scaleMap.dispose();
      screenMat.dispose();
      scaleMat.dispose();
      frameMat.dispose();
      leverMat.dispose();
      frame.geometry.dispose();
      lever.geometry.dispose();
      screen.geometry.dispose();
      scale.geometry.dispose();
    },
  };
}
