// A mini-game: a short scored game built from a station's experiment (section 18 of the brief).
// The game class runs the clock and the modes; a mini-game module drives the world and says what to show.
import type { CameraShot } from '../core/types';
import type { SimContext, SimControl, SimLabel, SimReadout } from '../stations/sims/types';

/** A button that does the same as handling the exhibit. */
export interface MiniControl extends SimControl {
  icon?: 'left' | 'right' | 'up' | 'down';
  /** the big button: the action that is scored */
  main?: boolean;
  /** steps again and again while it is held down */
  repeat?: boolean;
  /** acts the moment it is pressed, not when it is let go: for a game of quickness */
  atPress?: boolean;
  /** keys that do the same, by KeyboardEvent.code. Space and Enter always work the big button */
  keys?: string[];
}

/** What the interface shows while a mini-game runs. Read every frame. */
export interface MiniHud {
  /** seconds left on the clock; null in a game without one */
  timeLeft: number | null;
  score: number;
  /** which round the player is on, counting from 1 */
  round: number;
  /** one line that says what to do now */
  task: string;
  /** figures beside the scene, e.g. each crate's weight and distance */
  readout: SimReadout[];
  /** buttons that do the same as dragging and the keys, in the order they stand on screen */
  controls: MiniControl[];
  /** tags pinned to the scene */
  labels: SimLabel[];
  /** set for a moment after each try: how it went */
  flash: { tone: 'right' | 'wrong'; text: string } | null;
}

export interface MiniGameSim {
  /** where the camera sits while the game runs; read again when the window changes shape */
  readonly shot: CameraShot;
  /** the clock starts */
  start(): void;
  update(dt: number): void;
  hud(): MiniHud;
  /** true once the clock has run out and the last try has played through */
  readonly over: boolean;
  readonly score: number;
  /** put the world back exactly as the station left it */
  stop(): void;
}

/** seed: the same seed gives the same rounds, so tests can know the answers */
export type MiniFactory = (ctx: SimContext, seed: number) => MiniGameSim;
