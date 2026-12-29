import type * as THREE from 'three';
import type { BodyPose } from '../pose/body';

/**
 * How a character looks. Every field is an index into the matching list in LOOK_OPTIONS (avatar.ts),
 * so a look saves as a few small numbers and never as personal data.
 */
export interface Look {
  skin: number;
  hair: number;
  hairColour: number;
  headwear: number;
  glasses: number;
  outfit: number;
  topColour: number;
  bottomColour: number;
}

export const DEFAULT_LOOK: Look = { skin: 2, hair: 1, hairColour: 0, headwear: 0, glasses: 0, outfit: 0, topColour: 0, bottomColour: 0 };

export interface AvatarState {
  /** horizontal speed in m/s: 0 = standing, up to 2 = walk, about 3 = jog, above 4.5 = run */
  speed: number;
  grounded: boolean;
  /** small hand and head movement while a character speaks */
  talking?: boolean;
  /** one arm raised in a wave */
  waving?: boolean;
  /**
   * Sitting on a ride: the origin is then the floor under the seat. The hip joints sit 0.455 m up (times the
   * build's scale), the seat's top about 0.40 m up, and the feet rest flat about 0.38 m ahead.
   */
  seated?: boolean;
  /** seated across a beam or a saddle: the knees go out to either side of it, and the feet hang clear of the ground */
  astride?: boolean;
  /** both arms in the air, as on a ride's drop */
  armsUp?: boolean;
  /**
   * Swimming: leave it out on land. 0 is treading water, 1 is kicking along at full speed. The game lays the
   * character forward itself; this only moves the limbs and lifts the head.
   */
  swim?: number;
  /**
   * In the air: 'fall' is a skydiver lying flat on the wind (the game lays the character face down itself), 'hang' is
   * hanging in a harness with both hands up at the steering handles, 'stand' is standing on something that flies, 'float' is
   * drifting free in a spacecraft's orbit, limbs loose.
   * `left` and `right`, 0 to 1: how far down each handle is pulled, or how far up a hand reaches when standing.
   */
  flight?: { pose: 'fall' | 'hang' | 'stand' | 'float'; left: number; right: number } | null;
  /** hold this pose instead of standing at ease (the exercise class): arms, trunk, head, stance and heels all come from it */
  pose?: BodyPose | null;
  /** too far off for the soft shadow at the feet to show: it is left out */
  distant?: boolean;
}

export interface Avatar {
  /** feet at the origin, facing +z, 1 unit = 1 metre */
  object: THREE.Object3D;
  height: number;
  setLook(look: Look): void;
  update(dt: number, state: AvatarState): void;
  dispose(): void;
}

export interface LookOption {
  name: string;
  /** CSS colour for a swatch in the designer, where the option is a colour */
  swatch?: string;
}

export type LookOptions = Record<keyof Look, LookOption[]>;

/** A look for one of the centre's own characters, who can be adults and carry things students cannot choose. */
export interface NpcLook extends Look {
  adult?: boolean;
  /** extra pieces the avatar module knows by name, e.g. 'lanyard', 'apron', 'sunhat' */
  extras?: string[];
}

export interface AvatarModule {
  createAvatar(look: NpcLook): Avatar;
  LOOK_OPTIONS: LookOptions;
  /** looks for the centre's characters, by character id */
  NPC_LOOKS?: Record<string, NpcLook>;
}
