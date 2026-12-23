// The changing mirror: a tall mirror in a gilded frame, between a curtain and a rail of clothes, where the student can
// change how their character looks. The glass is plain silver from a distance. Close to, it shows a true reflection:
// the room is drawn a second time from behind the glass, without the rest of the museum, so it stays affordable.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { boxCollider, cylinderCollider, place, roundedBox } from '../../core/geo';
import type { Quality, ViewInfo } from '../../core/types';
import { FONT } from '../campus/base/signs';
import type { Batches, Plates } from '../hall';
import { BRASS, DARK_STEEL } from './front';
import { MIRROR } from './layout';

const { x: X, z: Z, width: W, height: H } = MIRROR;
const BASE = 0.12;
/** the reflection is drawn while the student is within this many metres, and in front of the glass */
const NEAR = 6;

export function buildMirrorCorner(k: Batches, lit: Plates, colliders: THREE.BufferGeometry[]): void {
  const y = BASE + H / 2;
  const f = Z + 0.07;
  k.paint.box(W + 0.06, H + 0.06, 0.06, X, y, f - 0.03, 0x15181d);
  // the frame: gilded, with a rounded moulding and bulbs down both sides
  for (const s of [-1, 1]) {
    k.steel.add(place(roundedBox(0.17, H + 0.34, 0.12, 0.045, 2), X + s * (W / 2 + 0.085), y, f), BRASS);
    k.steel.add(place(roundedBox(W + 0.34, 0.17, 0.12, 0.045, 2), X, y + s * (H / 2 + 0.085), f), BRASS);
    for (let i = 0; i < 6; i++) k.lamp.add(place(new THREE.SphereGeometry(0.045, 8, 5), X + s * (W / 2 + 0.085), 0.42 + i * 0.4, f + 0.085), 0xfff3d8);
  }
  lit.add(1.9, 0.36, [X, y + H / 2 + 0.42, f + 0.02], (c, w, h) => {
    c.fillStyle = '#1b2768';
    c.beginPath();
    c.roundRect(0, 0, w, h, h * 0.3);
    c.fill();
    c.fillStyle = '#f6f1e4';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.56}px ${FONT}`;
    c.fillText('Changing mirror', w / 2, h * 0.54);
  }, { px: 260 });
  // a low round step to stand on
  k.timber.cyl(1.0, 1.04, 0.05, X, 0.02, Z + 1.35, 0xb98a58, 36);
  k.steel.add(place(new THREE.TorusGeometry(1.0, 0.018, 4, 36), X, 0.068, Z + 1.35, Math.PI / 2), BRASS);

  // a curtain on a rail, in folds, on the side of the corner
  const cx = X - W / 2 - 0.95;
  k.steel.box(1.2, 0.045, 0.045, cx, 2.92, Z + 0.3, BRASS);
  const folds = new THREE.PlaneGeometry(1.1, 2.8, 44, 1);
  const p = folds.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 34) * 0.055 + Math.sin(p.getX(i) * 13) * 0.025);
  folds.computeVertexNormals();
  k.paint.add(place(folds, cx, 1.5, Z + 0.3), 0x9d2f4c);

  // a rail of clothes, each on its hanger
  const rx = X + W / 2 + 1.05;
  const rz = Z + 0.42;
  for (const s of [-1, 1]) {
    k.steel.cyl(0.022, 0.022, 1.72, rx + s * 0.7, 0, rz, DARK_STEEL, 8);
    k.steel.box(0.05, 0.04, 0.5, rx + s * 0.7, 0.03, rz, DARK_STEEL);
  }
  k.steel.box(1.46, 0.035, 0.035, rx, 1.72, rz, DARK_STEEL);
  const wear = [0xe0563f, 0x1f8f8a, 0xf2f3ef, 0xe2b13c, 0x2d3f8c, 0x6b4a9b, 0x3c7a45];
  wear.forEach((colour, i) => {
    const at = rx - 0.54 + i * 0.18;
    const long = colour === 0xf2f3ef ? 1.02 : 0.68;
    k.steel.box(0.012, 0.09, 0.012, at, 1.66, rz, BRASS);
    k.paint.add(place(roundedBox(0.075, long, 0.42, 0.034, 2), at, 1.6 - long / 2, rz), colour);
    for (const s of [-1, 1]) k.paint.add(place(roundedBox(0.066, 0.4, 0.13, 0.03, 2), at, 1.39, rz + s * 0.235, s * -0.16), colour);
  });
  colliders.push(boxCollider(rx, 0.9, rz, 1.5, 1.8, 0.55), boxCollider(X, y, Z + 0.06, W + 0.4, H + 0.4, 0.14), cylinderCollider(cx, Z + 0.3, 0.3, 2.8));
}

export interface Mirror {
  object: THREE.Group;
  update(view: ViewInfo): void;
  setQuality(q: Quality): void;
  dispose(): void;
}

/** @param keep what the reflection shows; everything else in the scene is left out of it (lights are never left out) */
export function makeMirror(keep: () => THREE.Object3D[]): Mirror {
  const object = new THREE.Group();
  object.name = 'main-mirror';
  const glass = new THREE.PlaneGeometry(W, H);
  const silver = new THREE.Mesh(glass, new THREE.MeshStandardMaterial({ color: 0xdfe9ee, metalness: 0.96, roughness: 0.08, envMapIntensity: 1.1 }));
  silver.name = 'main-mirror-silver';
  // (this grey is one half in linear light, which leaves the picture in the glass as bright as the room)
  const live = new Reflector(glass, { textureWidth: 512, textureHeight: 836, color: 0xbcbcbc, multisample: 4 });
  live.name = 'main-mirror-live';
  live.visible = false;
  for (const o of [silver, live]) {
    o.position.set(X, BASE + H / 2, Z + 0.075);
    object.add(o);
  }
  const reflect = live.onBeforeRender;
  const hidden: THREE.Object3D[] = [];
  live.onBeforeRender = function (this: THREE.Object3D, renderer, scene, camera, geometry, material, group) {
    const stay = new Set(keep());
    for (const o of scene.children) {
      if (!o.visible || stay.has(o) || (o as THREE.Light).isLight) continue;
      // (a group that carries lights has to stay, or the room would go dark in the glass)
      let lights = false;
      o.traverse((q) => {
        if ((q as THREE.Light).isLight) lights = true;
      });
      if (lights) continue;
      o.visible = false;
      hidden.push(o);
    }
    reflect.call(live, renderer, scene, camera, geometry, material, group);
    for (const o of hidden) o.visible = true;
    hidden.length = 0;
  };
  let allowed = true;
  return {
    object,
    update(view) {
      const d = Math.hypot(view.player.x - X, view.player.z - Z);
      const on = allowed && d < (live.visible ? NEAR + 1 : NEAR) && view.camera.position.z > Z + 0.3;
      live.visible = on;
      silver.visible = !on;
    },
    setQuality(q) {
      allowed = q.name !== 'low';
    },
    dispose() {
      live.dispose();
      glass.dispose();
      silver.material.dispose();
    },
  };
}
