// What the close-up picture of the dental clinic is made of: the light of the lamp in wet teeth and steel, and the
// surfaces of gum, tartar and enamel. All drawn in code.
import * as THREE from 'three';
import { clamp, rng } from '../../../core/math';
import { fbm, fieldTex, glowTex, normalTex } from '../../../core/textures';

/** The dark room round the chair as steel and wet teeth mirror it: a bright lamp above, a softer window at the side. */
function lampRoom(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const scene = new THREE.Scene();
  const made: { dispose(): void }[] = [];
  const pane = (w: number, h: number, at: [number, number, number], colour: number, power: number): void => {
    const g = new THREE.PlaneGeometry(w, h);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
    made.push(g, m);
  };
  const shell = new THREE.SphereGeometry(30, 16, 12);
  const wall = new THREE.MeshBasicMaterial({ color: 0x4a4038, side: THREE.BackSide });
  scene.add(new THREE.Mesh(shell, wall));
  made.push(shell, wall);
  pane(5, 1.7, [-2.2, 6.2, 12], 0xfff6e6, 30);
  pane(3.2, 9, [-12, 3, 5], 0xdcecff, 9);
  pane(3, 7, [12, 2, 6], 0xffe2c8, 6);
  pane(24, 6, [0, -12, 6], 0x7a3a34, 1.3);
  const pm = new THREE.PMREMGenerator(renderer);
  const room = pm.fromScene(scene, 0.02);
  pm.dispose();
  for (const x of made) x.dispose();
  return room;
}

export interface Look {
  env: THREE.Texture;
  tooth: THREE.MeshStandardMaterial;
  gum: THREE.MeshStandardMaterial;
  tartar: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  plastic: THREE.MeshStandardMaterial;
  glow: THREE.Texture;
  dispose(): void;
}

export function makeLook(renderer: THREE.WebGLRenderer): Look {
  const N = 256;
  const room = lampRoom(renderer);
  const env = room.texture;
  // the gum: fine dimples like orange peel, and wet
  const dimple = fbm(N, 11, { fx: 26, fy: 26, oct: 3, gain: 0.6 });
  const gumN = normalTex(dimple, N, 3.2, [1, 1]);
  gumN.wrapS = gumN.wrapT = THREE.RepeatWrapping;
  // tartar: a porous crust, with holes and ridges
  const lump = fbm(N, 23, { fx: 5, fy: 5, oct: 5, gain: 0.62 });
  const pits = fbm(N, 29, { fx: 22, fy: 22, oct: 3, gain: 0.6 });
  const crust = lump.map((v, i) => 0.75 * Math.abs(v - 0.5) * 2 + 0.5 * pits[i] - (pits[i] < 0.36 ? (0.36 - pits[i]) * 4 : 0));
  const tartarN = normalTex(crust, N, 5.5, [1, 1]);
  const r = rng(3);
  const tartarC = fieldTex(crust, N, (v, x, y) => {
    const p = pits[y * N + x];
    const k = clamp(0.62 + 0.5 * v, 0.35, 1.12) * (0.96 + 0.08 * r());
    const dark = clamp((0.33 - p) * 6, 0, 0.6);
    const brown = clamp((lump[y * N + x] - 0.56) * 5, 0, 0.55);
    return [(212 * k) * (1 - dark * 0.7) * (1 - brown * 0.3), (178 * k) * (1 - dark * 0.8) * (1 - brown * 0.42), (104 * k) * (1 - dark * 0.9) * (1 - brown * 0.55)].map((c) => clamp(c, 0, 255)) as [number, number, number];
  }, { repeat: [1, 1] });
  for (const t of [tartarN, tartarC]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  // enamel: fine lines across, hardly to be seen but in the shine
  const line = fbm(N, 41, { fx: 7, fy: 5, oct: 4, gain: 0.5 });
  const enamelN = normalTex(line, N, 0.3, [1, 1]);
  enamelN.wrapS = enamelN.wrapT = THREE.RepeatWrapping;

  const tooth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0, envMap: env, envMapIntensity: 0.62, normalMap: enamelN, normalScale: new THREE.Vector2(0.5, 0.5) });
  const gum = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, envMap: env, envMapIntensity: 0.55, normalMap: gumN, normalScale: new THREE.Vector2(0.45, 0.45) });
  const tartar = new THREE.MeshStandardMaterial({ map: tartarC, vertexColors: true, roughness: 0.62, envMap: env, envMapIntensity: 0.4, normalMap: tartarN, normalScale: new THREE.Vector2(1.5, 1.5) });
  const steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 1, envMap: env, envMapIntensity: 1.25 });
  const plastic = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, envMap: env, envMapIntensity: 0.6 });
  const glow = glowTex(64);
  return {
    env, tooth, gum, tartar, steel, plastic, glow,
    dispose() {
      for (const x of [room, gumN, tartarN, tartarC, enamelN, tooth, gum, tartar, steel, plastic, glow]) x.dispose();
    },
  };
}
