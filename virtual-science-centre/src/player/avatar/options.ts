// What a student can choose for their character, and the looks of the centre's own characters.
// A look is only a set of indices into these lists, so nothing personal is ever saved.
import * as THREE from 'three';
import type { Look, LookOption, LookOptions, NpcLook } from '../avatarTypes';

const SKIN: LookOption[] = [
  { name: 'Porcelain', swatch: '#f6d9c4' },
  { name: 'Light', swatch: '#edc4a2' },
  { name: 'Honey', swatch: '#d9a577' },
  { name: 'Tan', swatch: '#bd8254' },
  { name: 'Brown', swatch: '#925a36' },
  { name: 'Deep brown', swatch: '#5f3a25' },
];

export const HAIR_STYLES = ['short', 'bob', 'ponytail', 'long', 'curls', 'bun', 'shaved', 'wavy'] as const;
const HAIR: LookOption[] = [{ name: 'Short' }, { name: 'Bob' }, { name: 'Ponytail' }, { name: 'Long' }, { name: 'Tight curls' }, { name: 'Bun' }, { name: 'Shaved' }, { name: 'Wavy' }];

const HAIR_COLOUR: LookOption[] = [
  { name: 'Black', swatch: '#1b1716' },
  { name: 'Dark brown', swatch: '#3a2619' },
  { name: 'Brown', swatch: '#6a4428' },
  { name: 'Auburn', swatch: '#8a3f22' },
  { name: 'Blond', swatch: '#c89f5e' },
  { name: 'Grey', swatch: '#a9a9a6' },
];

export const HEADWEAR = ['none', 'cap', 'headscarf', 'turban', 'sunhat'] as const;
const HEADWEAR_OPTIONS: LookOption[] = [{ name: 'None' }, { name: 'Cap' }, { name: 'Headscarf' }, { name: 'Turban' }, { name: 'Sun hat' }];

export const GLASSES = ['none', 'round', 'rectangular'] as const;
const GLASSES_OPTIONS: LookOption[] = [{ name: 'None' }, { name: 'Round' }, { name: 'Rectangular' }];

export const OUTFITS = ['polo-trousers', 'polo-shorts', 'polo-skirt', 'hoodie', 'labcoat', 'tshirt-shorts'] as const;
const OUTFIT_OPTIONS: LookOption[] = [
  { name: 'Polo shirt and trousers' },
  { name: 'Polo shirt and shorts' },
  { name: 'Polo shirt and skirt' },
  { name: 'Hoodie and trousers' },
  { name: 'Lab coat' },
  { name: 'T-shirt and shorts' },
];

const TOP: LookOption[] = [
  { name: 'Coral', swatch: '#d9523f' },
  { name: 'Teal', swatch: '#11808a' },
  { name: 'Navy', swatch: '#263a66' },
  { name: 'Sunshine', swatch: '#e9b020' },
  { name: 'Forest green', swatch: '#2f7a4c' },
  { name: 'Violet', swatch: '#7654b0' },
  { name: 'White', swatch: '#ecebe6' },
  { name: 'Charcoal', swatch: '#3b3f47' },
];

const BOTTOM: LookOption[] = [
  { name: 'Navy', swatch: '#232f4b' },
  { name: 'Charcoal', swatch: '#34373d' },
  { name: 'Khaki', swatch: '#a8926a' },
  { name: 'Grey', swatch: '#7c8087' },
  { name: 'Denim', swatch: '#44628c' },
  { name: 'Maroon', swatch: '#6a2a34' },
];

export const LOOK_OPTIONS: LookOptions = {
  skin: SKIN,
  hair: HAIR,
  hairColour: HAIR_COLOUR,
  headwear: HEADWEAR_OPTIONS,
  glasses: GLASSES_OPTIONS,
  outfit: OUTFIT_OPTIONS,
  topColour: TOP,
  bottomColour: BOTTOM,
};

/** The centre's own characters. */
export const NPC_LOOKS: Record<string, NpcLook> = {
  // Kai, the guide: staff polo in the centre's teal, dark trousers, a lanyard with a blank pass
  guide: { skin: 2, hair: 0, hairColour: 0, headwear: 0, glasses: 0, outfit: 0, topColour: 1, bottomColour: 1, adult: true, extras: ['lanyard'] },
  // Mr Rahim, the gardener: grey hair, sun hat, glasses, a work apron over a green polo
  gardener: { skin: 3, hair: 0, hairColour: 5, headwear: 4, glasses: 2, outfit: 0, topColour: 4, bottomColour: 2, adult: true, extras: ['apron', 'moustache'] },
};

/** A look with every index checked and turned into colours and names the mesh code can use. */
export interface Spec {
  skin: THREE.Color;
  hair: THREE.Color;
  top: THREE.Color;
  bottom: THREE.Color;
  hairStyle: (typeof HAIR_STYLES)[number];
  headwear: (typeof HEADWEAR)[number];
  glasses: (typeof GLASSES)[number];
  outfit: (typeof OUTFITS)[number];
  adult: boolean;
  extras: Set<string>;
}

/** An index that is missing, not whole or out of range falls back to the first option. */
function pick<T>(list: readonly T[], i: unknown): T {
  return typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < list.length ? list[i] : list[0];
}

export function resolve(look: Look | NpcLook): Spec {
  const l = (look ?? {}) as NpcLook;
  const colour = (list: LookOption[], i: unknown) => new THREE.Color(pick(list, i).swatch);
  return {
    skin: colour(SKIN, l.skin),
    hair: colour(HAIR_COLOUR, l.hairColour),
    top: colour(TOP, l.topColour),
    bottom: colour(BOTTOM, l.bottomColour),
    hairStyle: pick(HAIR_STYLES, l.hair),
    headwear: pick(HEADWEAR, l.headwear),
    glasses: pick(GLASSES, l.glasses),
    outfit: pick(OUTFITS, l.outfit),
    adult: !!l.adult,
    extras: new Set(Array.isArray(l.extras) ? l.extras : []),
  };
}
