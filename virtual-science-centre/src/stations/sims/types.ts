import type * as THREE from 'three';
import type { Input } from '../../core/input';
import type { CameraShot, World } from '../../core/types';
import type { Station } from '../types';

/** What a simulation needs from the app. */
export interface SimContext {
  world: World;
  station: Station;
  /** what this station's exhibit handed over to be driven: cast it to the exhibit's own rig type */
  rig: unknown;
  /** the exhibit's camera shot, in world space */
  shot: CameraShot;
  /** a short sound: interface sounds and the sounds of exhibits */
  sound(name: 'click' | 'open' | 'close' | 'right' | 'wrong' | 'find' | 'pop' | 'ping' | 'bell' | 'hiss' | 'thud' | 'splash' | 'tick' | 'whoosh'): void;
  /**
   * A sound that goes on until stopped, e.g. a ringing bell or an engine: 'sine', 'triangle', 'square',
   * 'sawtooth' or 'noise' (freq is then the cutoff). Set its level (0..1) as the experiment runs and stop it in stop().
   */
  voice(kind: 'sine' | 'triangle' | 'square' | 'sawtooth' | 'noise', freq: number): { set(level: number, freq?: number): void; stop(): void };
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  input: Input;
  reducedMotion: boolean;
  /** true once the goal of the experiment on screen is met (the game fills this in): hint rings then go out */
  done?: () => boolean;
}

export interface SimReadout {
  label: string;
  value: string;
  /** 'ok' marks the line that shows the goal is met */
  tone?: 'ok' | 'plain';
}

/** A short tag the interface pins to a point in the scene while the experiment runs, e.g. a crate's weight. */
export interface SimLabel {
  id: string;
  /** world position the tag hangs above */
  position: THREE.Vector3;
  text: string;
  /** smaller second line */
  sub?: string;
}

export interface SimControl {
  id: string;
  label: string;
  disabled?: boolean;
  /** the button that matters most now: it stands out, and has no arrow */
  main?: boolean;
  /** which way its arrow points; left out, the first button points left and the others right */
  icon?: 'left' | 'right' | 'up' | 'down' | 'none';
  run(): void;
}

/** The "Try it" part of a station: the student handles the real object in the world. */
export interface StationSim {
  /** where the camera sits while the station runs; read again when the window changes shape */
  readonly shot: CameraShot;
  start(): void;
  update(dt: number): void;
  /** true once the student has done what the station asks */
  readonly solved: boolean;
  /** one short line of help under the question, e.g. how to move the crate */
  hint(): string;
  /** figures to show beside the scene; changes as the student works */
  readout(): SimReadout[];
  /** buttons that do the same as dragging, for keyboard and touch */
  controls(): SimControl[];
  /** tags to pin to the scene; the positions may change every frame */
  labels?(): SimLabel[];
  /** something of the station's own to show above the figures, such as a field to fill in; null for nothing */
  readonly panel?: HTMLElement | null;
  /**
   * A seat on the exhibit that the student's own character has taken: they sit astride it, facing its +z, and
   * follow its place and tilt (its origin is as in Host.player.seat). Null while they stand in the station's ring.
   */
  readonly seat?: THREE.Object3D | null;
  stop(): void;
}

export type SimFactory = (ctx: SimContext) => StationSim;
