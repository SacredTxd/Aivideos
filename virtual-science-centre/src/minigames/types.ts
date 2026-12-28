// A mini-game: a short scored game built from a station's experiment (section 18 of the brief).
// The game class runs the clock and the modes; a mini-game module drives the world and says what to show.
import type * as THREE from 'three';
import type { CameraShot } from '../core/types';
import type { BodyPose } from '../pose/body';
import type { SimContext, SimControl, SimLabel, SimReadout } from '../stations/sims/types';

/** How the student plays, in a game that can be played in front of the camera or with the microphone. */
export type MiniMode = 'camera' | 'mic' | 'hand';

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
  /** one of several choices: true while it is the chosen one, which is then drawn pressed in */
  on?: boolean;
  /** a picture of what is chosen, over its name: a data URL */
  picture?: string;
}

/** What the interface shows while a mini-game runs. Read every frame. */
export interface MiniHud {
  /** seconds left on the clock; null in a game without one */
  timeLeft: number | null;
  /** in a game without a clock: how far through the round it is, 0 to 1, drawn as the bar under the score */
  progress?: number;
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

/** One reason for points, e.g. "Landed at 5.0 m/s": 200. */
export interface Points {
  label: string;
  points: number;
}

export interface MiniGameSim {
  /** where the camera sits while the game runs; read again when the window changes shape */
  readonly shot: CameraShot;
  /** the clock starts. `how` is only given for a game with a camera or a microphone (see MiniGame.camera and MiniGame.mic) */
  start(how?: MiniMode): void;
  update(dt: number): void;
  hud(): MiniHud;
  /** true once the clock has run out and the last try has played through */
  readonly over: boolean;
  /** true once the game is won and only its look back is still open: whoever leaves then keeps the score */
  readonly landed?: boolean;
  /** where the student's own character stands and what it does, in a game that has it in the picture */
  me?(): { position: THREE.Vector3; facing: number; pose: BodyPose | null };
  /** something of the game's own to show beside the controls, such as the class's mirror; null for nothing */
  readonly panel?: HTMLElement | null;
  readonly score: number;
  /** what the points were for, listed on the result card under their sum */
  breakdown?(): Points[];
  /**
   * For a game played on foot, such as a race round the grounds: the student walks, runs and jumps as always and the
   * camera follows, instead of standing still at `shot`. The game puts them down at `from` when the clock starts and
   * tells `at` where they are, every frame before update(). `carried`: the game moves the student itself (a helicopter,
   * a balloon) with `player.kinematic`: the camera follows as always, but there is no walking and no jump button.
   * `middle`: where on the window the student should stand, in CSS pixels, when a card of the game's own covers a part of the
   * picture (see roomBeside in flight/deck.ts); null for the middle of the window. A zoom under 1 shows more round them.
   */
  readonly foot?: { from: { x: number; z: number; yaw: number }; at(position: THREE.Vector3): void; carried?: boolean; middle?(): { x: number; y: number; zoom?: number } | null };
  /** the student does a station in the middle of the game (see Host.aside), and comes back: let go of the pointer, take it up again */
  pause?(on: boolean): void;
  /** put the world back exactly as the station left it */
  stop(): void;
}

/** seed: the same seed gives the same rounds, so tests can know the answers */
export type MiniFactory = (ctx: SimContext, seed: number) => MiniGameSim;
