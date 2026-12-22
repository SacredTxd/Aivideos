import type * as THREE from 'three';

export type QualityName = 'low' | 'medium' | 'high';

export interface Quality {
  name: QualityName;
  /** cap on the device pixel ratio */
  pixelRatio: number;
  /** MSAA samples on the HDR render target */
  msaa: number;
  bloom: boolean;
  shadows: boolean;
  shadowSize: number;
  /** 0..1 scale for grass blades, leaves and particles */
  density: number;
}

/** Shared services handed to every world builder. */
export interface Ctx {
  renderer: THREE.WebGLRenderer;
  /** shader clock in seconds, shared by every animated material */
  time: { value: number };
  /** wind for vegetation shaders: xz = direction, y = strength 0..1 */
  wind: { value: THREE.Vector3 };
  quality: Quality;
  reducedMotion: boolean;
  /** capture a scene's sky and lights into a prefiltered environment map */
  envFromScene(scene: THREE.Scene, at: THREE.Vector3, size?: number): THREE.Texture;
}

export interface ViewInfo {
  camera: THREE.PerspectiveCamera;
  /** the player's feet, in world space */
  player: THREE.Vector3;
}

/** One buildable piece of a hall or of the campus. */
export interface WorldPart {
  object: THREE.Object3D;
  /**
   * Static collision shapes in world space. They are merged into the hall's collision mesh, which the
   * player's capsule (radius 0.3 m) slides against. Use simple boxes and cylinders, and a ramp for any step
   * higher than 0.15 m.
   */
  colliders?: THREE.BufferGeometry[];
  update?(dt: number, t: number, view: ViewInfo): void;
  setQuality?(q: Quality): void;
  dispose?(): void;
}

/** The interactive seesaw in the playground. The station simulation drives it; the world part only draws it. */
export interface SeesawRig {
  /** on the ground under the pivot; the beam runs along the rig's local x axis (+x = east = clockwise side seen from the south) */
  root: THREE.Object3D;
  /** height of the pivot above the ground, in metres */
  pivotHeight: number;
  /** usable beam length each side of the pivot, in metres (at least 2.2) */
  beamHalfLength: number;
  /** largest tilt before an end touches the ground, in radians */
  maxTilt: number;
  /** tilt in radians: positive = east end down (clockwise seen from the south) */
  setTilt(angle: number): void;
  /** slide a crate along the beam. distance is metres from the pivot: the heavy crate sits west, the light crate east */
  setCrate(which: 'heavy' | 'light', distance: number): void;
  /** the crate meshes, for ray picking and highlights */
  crates: { heavy: THREE.Object3D; light: THREE.Object3D };
  /** glow on a crate while it can be pushed or is being held */
  setHighlight(which: 'heavy' | 'light' | null): void;
  /**
   * Repaint the weight on a crate, e.g. "250 N", for games that change the loads. Passing null puts the
   * station's own label back. The plain-blocks campus has no labels and leaves this out.
   */
  setLabel?(which: 'heavy' | 'light', text: string | null): void;
}

/** Something the player can walk up to and use with E or the Interact button. */
export interface Interactable {
  id: string;
  kind: 'talk' | 'station' | 'find' | 'visit' | 'use' | 'game';
  /** world position of the thing itself */
  position: THREE.Vector3;
  /** how close the player must be, in metres */
  radius: number;
  /** short verb phrase for the prompt, e.g. "Talk to Kai" */
  prompt: string;
  /** hide the prompt while false */
  enabled?: () => boolean;
  /** 'visit' and 'find' kinds fire by walking close, without a key press, when this is true */
  auto?: boolean;
  onInteract(): void;
}

export interface CameraShot {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov?: number;
}

/** A loaded hall (or the campus): everything the app needs to run it. */
export interface Hall {
  id: 'campus' | 'plane' | 'rocket' | 'ocean';
  scene: THREE.Scene;
  /** merged static collision mesh with a bounds tree, in world space */
  collision: THREE.Mesh;
  spawn: { x: number; z: number; yaw: number };
  exposure: number;
  bloom: { strength: number; threshold: number };
  update(dt: number, t: number, view: ViewInfo): void;
  setQuality(q: Quality): void;
  dispose(): void;
}

export interface NpcSpot {
  id: string;
  name: string;
  role: string;
  position: THREE.Vector3;
  /** facing, radians about y (0 = towards +z, south) */
  yaw: number;
}

export interface CampusHall extends Hall {
  id: 'campus';
  seesaw: SeesawRig;
  /** camera shot for the seesaw station, looking north at the beam */
  seesawShot: CameraShot;
  npcs: NpcSpot[];
  /** herb beds the herb hunt quest looks for */
  herbs: { id: string; name: string; position: THREE.Vector3 }[];
  /** hall gateways the tour quest visits */
  gateways: { id: 'plane' | 'rocket' | 'ocean'; name: string; position: THREE.Vector3 }[];
  /** where to add characters and other dynamic objects */
  dynamic: THREE.Group;
  /** where the player stands to start each mini-game (the world draws a challenge post there); ids match MINIGAMES */
  minigames: { id: string; position: THREE.Vector3 }[];
  /** the class leaderboard screen on the forecourt, or null if this campus has none */
  leaderboard: THREE.Vector3 | null;
}
