// What a film of the dome theatre is made of. A film is not a video: it is a set of scenes in three dimensions, lit and
// filmed on a fixed timeline, so the same film can fill the dome all round the student or be shown flat on the screen.
//
// Everything in a film follows from one number, the time in seconds since it began: `Reel.at(t)` puts every light, particle and
// camera where it is at that moment. So a film can be paused, wound back and tested at any second of it.
import type * as THREE from 'three';
import type { Quality } from '../core/types';

export type FilmId = 'aurora' | 'dinosaurs' | 'humans';

/** 'dome': all round, the student looks where they like. 'flat': one picture, and the film's own camera decides. */
export type FilmView = 'dome' | 'flat';

/** A line of the commentary: what the narrator says, and the subtitle on the screen while they say it. */
export interface Caption {
  from: number;
  to: number;
  text: string;
}

export interface FilmCtx {
  renderer: THREE.WebGLRenderer;
  quality: Quality;
  /** no flashes, no shaking and slow cameras */
  reducedMotion: boolean;
}

/** Where the film's camera is, and what is in front of the audience. */
export interface Pose {
  position: THREE.Vector3;
  /** looking along its own -z, as cameras do. In the dome this is the way the seats face. */
  quaternion: THREE.Quaternion;
  /** the flat view's own lens, in degrees from top to bottom */
  fov: number;
}

export interface Reel {
  /** Put everything where it is `t` seconds into the film. */
  at(t: number, view: FilmView): void;
  /** the scene that is on now */
  readonly scene: THREE.Scene;
  readonly pose: Pose;
  /** the light of the picture: 0 black, 1 full. Cuts fade through black. */
  readonly light: number;
  /** the colour and strength of the light the picture throws on the seats */
  readonly glow: THREE.Color;
  /** how near and how far this scene's camera sees */
  readonly near: number;
  readonly far: number;
  /** the scenes, each to be made ready for drawing before the film starts */
  readonly scenes: { scene: THREE.Scene; warm: number }[];
  setQuality?(q: Quality): void;
  dispose(): void;
}

export interface Film {
  id: FilmId;
  /** how long it runs, in seconds */
  seconds: number;
  /** the sound track, under public/films */
  sound: string;
  captions: Caption[];
  open(ctx: FilmCtx): Reel;
}
