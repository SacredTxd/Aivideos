// Seesaw station: the student pushes the 300 N crate along the beam until it balances the 150 N crate.
// Drag the crate, or use the buttons or the A and D keys. The model (seesawModel.ts) holds the physics.
import * as THREE from 'three';
import { SEESAW } from '../data/campus';
import { SeesawModel } from './seesawModel';
import type { SimContext, StationSim } from './types';

const fmt = (n: number, dp = 1) => n.toFixed(dp);

export function createSeesawSim(ctx: SimContext): StationSim {
  const rig = ctx.hall.seesaw;
  const model = new SeesawModel(rig.maxTilt);
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();
  const origin = new THREE.Vector3();
  let dragging = false;
  let shownHeavy = model.heavyDistance;

  const setRay = (x: number, y: number) => {
    const r = ctx.canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, ctx.camera);
  };
  /** distance from the pivot under the pointer, measured along the beam on the heavy crate's side */
  const distanceAt = (x: number, y: number): number | null => {
    setRay(x, y);
    rig.root.getWorldPosition(origin);
    plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1).applyQuaternion(rig.root.getWorldQuaternion(new THREE.Quaternion())), origin);
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return -rig.root.worldToLocal(hit).x;
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') model.nudge(1);
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') model.nudge(-1);
    else return;
    e.preventDefault();
  };

  return {
    shot: ctx.hall.seesawShot,
    start() {
      rig.setCrate('light', SEESAW.lightDistance);
      rig.setCrate('heavy', model.heavyDistance);
      rig.setTilt(model.tilt);
      rig.setHighlight('heavy');
      ctx.input.grab = (type, x, y) => {
        if (type === 'down') {
          setRay(x, y);
          dragging = ray.intersectObject(rig.crates.heavy, true).length > 0;
          return dragging;
        }
        if (!dragging) return false;
        if (type === 'move') {
          const d = distanceAt(x, y);
          if (d !== null) model.setHeavy(d);
        } else dragging = false;
        return true;
      };
      addEventListener('keydown', onKey);
    },
    update(dt) {
      model.step(dt);
      // the crate slides to its mark instead of jumping
      shownHeavy += (model.heavyDistance - shownHeavy) * (ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 14));
      rig.setCrate('heavy', shownHeavy);
      rig.setTilt(model.tilt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag the big crate along the beam, or use the buttons.';
    },
    readout() {
      return [
        { label: 'Anticlockwise moment', value: `${SEESAW.heavyN} N × ${fmt(model.heavyDistance)} m = ${fmt(model.anticlockwise, 0)} N m` },
        { label: 'Clockwise moment', value: `${SEESAW.lightN} N × ${fmt(SEESAW.lightDistance)} m = ${fmt(model.clockwise, 0)} N m` },
        model.balanced
          ? { label: 'Beam', value: 'Balanced: the moments are equal', tone: 'ok' as const }
          : { label: 'Beam', value: model.resultant > 0 ? 'Turns clockwise' : 'Turns anticlockwise' },
      ];
    },
    controls() {
      return [
        { id: 'out', label: '◀ Away from the pivot', disabled: model.heavyDistance >= SEESAW.heavyMax - 1e-6, run: () => model.nudge(1) },
        { id: 'in', label: 'Towards the pivot ▶', disabled: model.heavyDistance <= SEESAW.heavyMin + 1e-6, run: () => model.nudge(-1) },
      ];
    },
    stop() {
      ctx.input.grab = null;
      removeEventListener('keydown', onKey);
      rig.setHighlight(null);
      dragging = false;
    },
  };
}
