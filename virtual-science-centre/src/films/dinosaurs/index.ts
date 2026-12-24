// (The scenes of this film are still to be made.)
import * as THREE from 'three';
import type { Film } from '../types';

export const film: Film = {
  id: 'dinosaurs',
  seconds: 10,
  sound: 'dinosaurs.mp3',
  captions: [],
  open: () => ({ at() {}, scene: new THREE.Scene(), pose: { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), fov: 50 }, light: 1, glow: new THREE.Color(), near: 0.1, far: 100, scenes: [], dispose() {} }),
};
