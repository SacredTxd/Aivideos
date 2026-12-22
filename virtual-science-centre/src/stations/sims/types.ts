import type * as THREE from 'three';
import type { Input } from '../../core/input';
import type { CampusHall, CameraShot } from '../../core/types';

/** What a simulation needs from the app. */
export interface SimContext {
  hall: CampusHall;
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  input: Input;
  reducedMotion: boolean;
}

export interface SimReadout {
  label: string;
  value: string;
  /** 'ok' marks the line that shows the goal is met */
  tone?: 'ok' | 'plain';
}

export interface SimControl {
  id: string;
  label: string;
  disabled?: boolean;
  run(): void;
}

/** The "Try it" part of a station: the student handles the real object in the world. */
export interface StationSim {
  /** where the camera sits while the station runs */
  shot: CameraShot;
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
  stop(): void;
}

export type SimFactory = (ctx: SimContext) => StationSim;
