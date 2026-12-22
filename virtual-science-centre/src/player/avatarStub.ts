// Grey-box character: a capsule body and a ball head. It stands in until the real avatar (avatar.ts) is ready,
// and stays as the fallback the tests use.
import * as THREE from 'three';
import type { Avatar, AvatarState, Look, LookOptions } from './avatarTypes';

const SKIN = ['#f3d3b8', '#e5b990', '#c99267', '#a06a43', '#6f4428'];
const TOPS = ['#1f6f8b', '#c4553b', '#3c8d5a', '#7a5ea8', '#d9a520', '#e8e6df'];
const BOTTOMS = ['#27364f', '#4a4a4a', '#6b4f3a', '#2f5d50'];

export const LOOK_OPTIONS: LookOptions = {
  skin: SKIN.map((swatch, i) => ({ name: `Tone ${i + 1}`, swatch })),
  hair: [{ name: 'Short' }],
  hairColour: [{ name: 'Black', swatch: '#1c1a19' }],
  headwear: [{ name: 'None' }],
  glasses: [{ name: 'None' }],
  outfit: [{ name: 'Polo and shorts' }],
  topColour: TOPS.map((swatch, i) => ({ name: `Colour ${i + 1}`, swatch })),
  bottomColour: BOTTOMS.map((swatch, i) => ({ name: `Colour ${i + 1}`, swatch })),
};

export function createAvatar(look: Look): Avatar {
  const object = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const legMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.42, 4, 12), bodyMat);
  body.position.y = 1.08;
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.5, 4, 12), legMat);
  legs.position.y = 0.45;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), skinMat);
  head.position.y = 1.56;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), skinMat);
  nose.position.set(0, 1.55, 0.15);
  for (const m of [body, legs, head, nose]) {
    m.castShadow = true;
    object.add(m);
  }
  let phase = 0;
  const api: Avatar = {
    object,
    height: 1.72,
    setLook(l: Look) {
      skinMat.color.set(SKIN[l.skin % SKIN.length]);
      bodyMat.color.set(TOPS[l.topColour % TOPS.length]);
      legMat.color.set(BOTTOMS[l.bottomColour % BOTTOMS.length]);
    },
    update(dt: number, s: AvatarState) {
      phase += dt * (2 + s.speed * 2.2);
      const bob = s.grounded ? Math.abs(Math.sin(phase)) * Math.min(1, s.speed / 3) * 0.04 : 0;
      body.position.y = 1.08 + bob;
      head.position.y = 1.56 + bob;
      nose.position.y = 1.55 + bob;
      body.rotation.x = Math.min(0.18, s.speed * 0.03);
    },
    dispose() {
      for (const m of [body, legs, head, nose]) m.geometry.dispose();
      for (const m of [bodyMat, legMat, skinMat]) m.dispose();
    },
  };
  api.setLook(look);
  return api;
}
