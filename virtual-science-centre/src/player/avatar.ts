// The character: one rigged, procedurally built and animated body shared by the student's avatar and the
// centre's own characters. A look (avatarTypes.ts) picks skin, hair, headwear, glasses, outfit and colours.
import * as THREE from 'three';
import { lerpAngle } from '../core/math';
import { glowTex } from '../core/textures';
import { Animator, type Motion } from './avatar/animate';
import { buildBody } from './avatar/body';
import { MeshBuilder } from './avatar/builder';
import { buildHair } from './avatar/hair';
import { buildHead } from './avatar/head';
import { LOOK_OPTIONS, NPC_LOOKS, resolve } from './avatar/options';
import { makeBuild, makeRig } from './avatar/rig';
import type { Avatar, AvatarState, Look, NpcLook } from './avatarTypes';

export { LOOK_OPTIONS, NPC_LOOKS };

/** Everything characters share: one material and the soft shadow under the feet. Freed when the last one goes. */
interface Shared {
  material: THREE.MeshStandardMaterial;
  blobGeo: THREE.BufferGeometry;
  blobTex: THREE.Texture;
  users: number;
}
let shared: Shared | null = null;
let made = 0;

function acquire(): Shared {
  if (!shared) {
    // vertex colours carry skin, cloth and hair; a per-vertex roughness keeps skin softer than cloth
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.9 });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRough;\nvarying float vRough;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRough = aRough;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRough;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vRough;');
    };
    material.customProgramCacheKey = () => 'vsc-avatar';
    const blobTex = glowTex(64, [[0, 'rgba(0,0,0,0.62)'], [0.45, 'rgba(0,0,0,0.3)'], [1, 'rgba(0,0,0,0)']]);
    const blobGeo = new THREE.PlaneGeometry(1, 1);
    blobGeo.rotateX(-Math.PI / 2);
    shared = { material, blobGeo, blobTex, users: 0 };
  }
  shared.users += 1;
  return shared;
}

function release(): void {
  if (!shared) return;
  shared.users -= 1;
  if (shared.users > 0) return;
  shared.material.dispose();
  shared.blobGeo.dispose();
  shared.blobTex.dispose();
  shared = null;
}

export function createAvatar(look: NpcLook): Avatar {
  const res = acquire();
  const adult = !!look?.adult;
  const extras = Array.isArray(look?.extras) ? look.extras : [];
  const build = makeBuild(adult);
  const rig = makeRig(build);
  const animator = new Animator(rig, made++);

  const object = new THREE.Group();
  object.name = 'avatar';
  let mesh: THREE.SkinnedMesh | null = null;
  let height = 1.62;

  // soft contact shadow: faint beside the sun's shadow, and the only shadow on the low preset
  const blobMat = new THREE.MeshBasicMaterial({ map: res.blobTex, transparent: true, depthWrite: false, opacity: 0.55, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const blob = new THREE.Mesh(res.blobGeo, blobMat);
  blob.scale.set(0.82 * build.wide, 1, 0.74 * build.wide);
  blob.position.y = 0.012;
  blob.renderOrder = 1;
  object.add(blob);
  let groundY = 0;
  let known = false;
  /** where the character was a moment ago, to see how fast it turns and climbs */
  let lastY = 0;
  let lastYaw = 0;
  const motion: Motion = { turn: 0, climb: 0 };

  function setLook(l: Look): void {
    const spec = resolve({ ...l, adult, extras });
    const mb = new MeshBuilder();
    buildBody(mb, spec, build);
    buildHead(mb, spec, build);
    buildHair(mb, spec, build);
    const geo = mb.build();
    height = geo.boundingBox ? geo.boundingBox.max.y : height;
    api.height = height;
    if (mesh) {
      mesh.geometry.dispose();
      mesh.geometry = geo;
      return;
    }
    mesh = new THREE.SkinnedMesh(geo, res.material);
    mesh.name = 'avatar-body';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // the bones move the mesh well away from its resting bounds, so never cull it
    mesh.frustumCulled = false;
    mesh.add(rig.root);
    mesh.bind(rig.skeleton);
    object.add(mesh);
  }

  const api: Avatar = {
    object,
    height,
    setLook,
    update(dt: number, state: AvatarState) {
      const yaw = object.rotation.y;
      const by = lerpAngle(0, yaw - lastYaw, 1);
      const rise = object.position.y - lastY;
      // put down somewhere else, or facing another way: that is no movement of its own
      const moved = known && dt > 0 && Math.abs(by) < 0.7 && Math.abs(rise) < 1;
      motion.turn = moved ? by / dt : 0;
      motion.climb = moved ? rise / dt : 0;
      lastYaw = yaw;
      lastY = object.position.y;
      animator.update(Math.min(dt, 0.1), state, motion);
      if (mesh) mesh.rotation.z = animator.bank;
      // keep the contact shadow on the ground while the character is in the air
      if (state.grounded || !known) {
        groundY = object.position.y;
        known = true;
      }
      const up = Math.max(0, object.position.y - groundY);
      blob.position.y = 0.012 - up;
      blobMat.opacity = 0.55 / (1 + up * 1.6);
      // a swimmer, or someone sitting on a beam, has no ground under them to cast it on
      blob.visible = state.swim === undefined && !state.astride && !state.distant && state.flight?.pose !== 'float';
      const s = 1 + up * 0.35;
      blob.scale.set(0.82 * build.wide * s, 1, 0.74 * build.wide * s);
    },
    dispose() {
      mesh?.geometry.dispose();
      rig.skeleton.dispose();
      blobMat.dispose();
      object.removeFromParent();
      release();
    },
  };
  setLook(look);
  animator.update(0, { speed: 0, grounded: true });
  return api;
}
