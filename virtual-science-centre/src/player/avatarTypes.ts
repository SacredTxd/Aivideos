import type * as THREE from 'three';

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
  /** horizontal speed in m/s: 0 = idle, about 3 = walk, above 4.5 = run */
  speed: number;
  grounded: boolean;
  /** small hand and head movement while a character speaks */
  talking?: boolean;
  /** one arm raised in a wave */
  waving?: boolean;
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
