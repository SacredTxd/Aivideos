// Seesaw station: the student pushes the 300 N crate along the beam until it balances the 150 N crate.
// Drag the crate (mouse or finger), or use the buttons or the A and D keys. The model (seesawModel.ts) holds the physics;
// this file only handles the pointer, the camera view and the arrows and tags that show each weight.
import * as THREE from 'three';
import { clamp } from '../../core/math';
import type { CameraShot } from '../../core/types';
import { SEESAW } from '../data/campus';
import { SeesawModel } from './seesawModel';
import type { SimContext, SimLabel, StationSim } from './types';

const fmt = (n: number, dp = 1) => n.toFixed(dp);
/** metres either side of the pivot that must stay in view */
const VIEW_HALF_WIDTH = 2.95;
/**
 * Arrow length in metres for each newton of weight. The 300 N arrow stops at the beam's tick marks, so it never
 * covers the decimal point of the distance printed below them.
 */
const ARROW_SCALE = 0.38 / 300;

/** The hall's shot as it is on a wide screen; on a narrow one a wider lens from further back and a little higher. */
export function fitShot(base: CameraShot, aspect: number): CameraShot {
  const fov = base.fov ?? 60;
  const toCam = base.position.clone().sub(base.target);
  const dist = toCam.length();
  const t0 = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  if (t0 * aspect * dist >= VIEW_HALF_WIDTH) return base;
  const t1 = Math.min(Math.tan(THREE.MathUtils.degToRad(31)), VIEW_HALF_WIDTH / (aspect * dist));
  const d1 = Math.min(dist * 1.55, VIEW_HALF_WIDTH / (t1 * aspect));
  const yaw = Math.atan2(toCam.x, toCam.z);
  const elev = Math.atan2(toCam.y, Math.hypot(toCam.x, toCam.z)) + (d1 / dist - 1) * 0.3;
  const position = new THREE.Vector3(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev)).multiplyScalar(d1).add(base.target);
  return { position, target: base.target, fov: THREE.MathUtils.radToDeg(Math.atan(t1) * 2) };
}

function makeArrow(colour: number, length: number): THREE.Group {
  const mat = new THREE.MeshBasicMaterial({ color: colour, depthTest: false, transparent: true, opacity: 0.95, toneMapped: false });
  const head = Math.min(0.16, length * 0.45);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, length - head, 10), mat);
  shaft.position.y = -(length - head) / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(head * 0.53, head, 14), mat);
  tip.rotation.x = Math.PI;
  tip.position.y = -length + head / 2;
  const g = new THREE.Group();
  g.add(shaft, tip);
  g.traverse((o) => (o.renderOrder = 6));
  return g;
}

export function createSeesawSim(ctx: SimContext): StationSim {
  const rig = ctx.hall.seesaw;
  const model = new SeesawModel(rig.maxTilt);
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();
  const origin = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const box = new THREE.Box3();
  const corner = new THREE.Vector3();
  const centre = { heavy: new THREE.Vector3(), light: new THREE.Vector3() };
  const top = { heavy: new THREE.Vector3(), light: new THREE.Vector3() };
  const arrows = { heavy: makeArrow(0xffc21a, SEESAW.heavyN * ARROW_SCALE), light: makeArrow(0x35c8ec, SEESAW.lightN * ARROW_SCALE) };
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  let dragging = false;
  let grabOffset = 0;
  /** where the crate is drawn while it is held: it follows the pointer and settles on a mark when let go */
  let held = model.heavyDistance;
  let shownHeavy = model.heavyDistance;
  let running = false;
  let shotFor = 0;
  let shot: CameraShot = ctx.hall.seesawShot;

  const setRay = (x: number, y: number) => {
    const r = ctx.canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, ctx.camera);
  };
  /** distance from the pivot under the pointer, measured along the beam on the heavy crate's side */
  const distanceAt = (x: number, y: number): number | null => {
    setRay(x, y);
    rig.root.getWorldPosition(origin);
    plane.setFromNormalAndCoplanarPoint(corner.set(0, 0, 1).applyQuaternion(rig.root.getWorldQuaternion(quat)), origin);
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return -rig.root.worldToLocal(hit).x;
  };
  /** true if the pointer is on the heavy crate as drawn on screen, with a margin for fingers */
  const overCrate = (x: number, y: number): boolean => {
    const r = ctx.canvas.getBoundingClientRect();
    rig.crates.heavy.updateWorldMatrix(true, true);
    box.setFromObject(rig.crates.heavy);
    if (box.isEmpty()) return false;
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(ctx.camera);
      const sx = r.left + (corner.x * 0.5 + 0.5) * r.width;
      const sy = r.top + (-corner.y * 0.5 + 0.5) * r.height;
      x0 = Math.min(x0, sx);
      x1 = Math.max(x1, sx);
      y0 = Math.min(y0, sy);
      y1 = Math.max(y1, sy);
    }
    const m = coarse ? 30 : 8;
    return x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m;
  };
  /** centre and top of each crate in world space, for the arrows and tags */
  const measure = () => {
    for (const k of ['heavy', 'light'] as const) {
      rig.crates[k].updateWorldMatrix(true, true);
      box.setFromObject(rig.crates[k]);
      box.getCenter(centre[k]);
      // the far top edge: from the camera's raised view this is the top of the crate's outline
      top[k].set(centre[k].x, box.max.y, box.min.z);
      // the arrows start at each crate's centre and hang just in front of it, as the station's diagram draws them
      arrows[k].position.set(centre[k].x, centre[k].y, box.max.z + 0.05);
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') model.nudge(1);
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') model.nudge(-1);
    else return;
    e.preventDefault();
  };
  const onHover = (e: PointerEvent) => {
    if (!dragging) ctx.canvas.style.cursor = overCrate(e.clientX, e.clientY) ? 'grab' : '';
  };

  return {
    get shot() {
      if (shotFor !== ctx.camera.aspect) {
        shotFor = ctx.camera.aspect;
        shot = fitShot(ctx.hall.seesawShot, shotFor);
      }
      return shot;
    },
    start() {
      running = true;
      rig.setCrate('light', SEESAW.lightDistance);
      rig.setCrate('heavy', model.heavyDistance);
      rig.setTilt(model.tilt);
      rig.setHighlight('heavy');
      ctx.hall.dynamic.add(arrows.heavy, arrows.light);
      measure();
      ctx.input.grab = (type, x, y) => {
        if (type === 'down') {
          if (!overCrate(x, y)) return false;
          const d = distanceAt(x, y);
          if (d === null) return false;
          dragging = true;
          grabOffset = model.heavyDistance - d;
          held = model.heavyDistance;
          ctx.canvas.style.cursor = 'grabbing';
          return true;
        }
        if (!dragging) return false;
        if (type === 'move') {
          const d = distanceAt(x, y);
          if (d !== null) {
            held = clamp(d + grabOffset, SEESAW.heavyMin, SEESAW.heavyMax);
            model.setHeavy(held);
          }
        } else {
          dragging = false;
          ctx.canvas.style.cursor = '';
        }
        return true;
      };
      addEventListener('keydown', onKey);
      ctx.canvas.addEventListener('pointermove', onHover);
    },
    update(dt) {
      model.step(dt);
      // held: the crate follows the pointer. Let go: it slides to the nearest mark.
      const goal = dragging ? held : model.heavyDistance;
      shownHeavy += (goal - shownHeavy) * (ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * (dragging ? 30 : 14)));
      rig.setCrate('heavy', shownHeavy);
      rig.setTilt(model.tilt);
      measure();
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return coarse ? 'Drag the big crate along the beam, or use the buttons.' : 'Drag the big crate along the beam, or use the buttons or the A and D keys.';
    },
    readout() {
      return [
        { label: 'Anticlockwise moment', value: `${SEESAW.heavyN} N × ${fmt(model.heavyDistance)} m = ${fmt(model.anticlockwise, 0)} N m` },
        model.balanced
          ? { label: 'Beam', value: 'Balanced: the moments are equal', tone: 'ok' as const }
          : { label: 'Beam', value: model.resultant > 0 ? 'Turns clockwise' : 'Turns anticlockwise' },
        { label: 'Clockwise moment', value: `${SEESAW.lightN} N × ${fmt(SEESAW.lightDistance)} m = ${fmt(model.clockwise, 0)} N m` },
      ];
    },
    controls() {
      return [
        { id: 'out', label: 'Away from the pivot', disabled: model.heavyDistance >= SEESAW.heavyMax - 1e-6, run: () => model.nudge(1) },
        { id: 'in', label: 'Towards the pivot', disabled: model.heavyDistance <= SEESAW.heavyMin + 1e-6, run: () => model.nudge(-1) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      return [
        { id: 'heavy', position: top.heavy, text: `${SEESAW.heavyN} N`, sub: `${fmt(model.heavyDistance)} m from the pivot` },
        { id: 'light', position: top.light, text: `${SEESAW.lightN} N`, sub: `${fmt(SEESAW.lightDistance)} m from the pivot` },
      ];
    },
    stop() {
      running = false;
      ctx.input.grab = null;
      removeEventListener('keydown', onKey);
      ctx.canvas.removeEventListener('pointermove', onHover);
      ctx.canvas.style.cursor = '';
      rig.setHighlight(null);
      dragging = false;
      // leave the crate on its mark
      rig.setCrate('heavy', model.heavyDistance);
      for (const a of Object.values(arrows)) {
        a.removeFromParent();
        a.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          m.geometry.dispose();
          (m.material as THREE.Material).dispose();
        });
      }
    },
  };
}
