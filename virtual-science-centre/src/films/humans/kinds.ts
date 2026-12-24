// The cast of "The long walk", in measurements. Heights and brains follow the fossils (see SCIENCE-CHECK.md); hair, skin and
// clothes leave no fossils from so long ago, so those are a painter's choice.
import { between, type Kind } from './figure';

/** an ape of the forest, seven million years ago: small, long arms, short legs, a hand of a foot */
export const APE: Kind = {
  thigh: 0.25, shin: 0.235, ankle: 0.055, foot: 0.215, torso: 0.45, neck: 0.055, upper: 0.29, fore: 0.29, hand: 0.215,
  shoulder: 0.165, hip: 0.085, ribs: 0.148, waist: 0.135, deep: 0.112, belly: 0.128, bulk: 1.08, stoop: 1,
  face: 1.02, brain: [0.062, 0.05, 0.068], crown: 0.064, back: 0.004, brow: 1, snout: 1, nose: 0, chin: 0, jaw: 1, grip: 1,
  hairy: 1, locks: 0, skin: 0x2b211b, bare: 0x5a4436, hair: 0x1d1612,
};
/** the great apes of today */
export const CHIMP: Kind = { ...APE, skin: 0x1d1917, bare: 0x4b3a30, hair: 0x0b0a0a };
export const BONOBO: Kind = { ...CHIMP, thigh: 0.265, shin: 0.25, torso: 0.42, shoulder: 0.145, ribs: 0.13, waist: 0.118, deep: 0.1, belly: 0.11, bulk: 0.9, face: 0.9, bare: 0x1f1815, snout: 0.85, brow: 0.7 };
export const GORILLA: Kind = { ...APE, thigh: 0.35, shin: 0.31, ankle: 0.07, foot: 0.28, torso: 0.66, neck: 0.06, upper: 0.42, fore: 0.37, hand: 0.25, shoulder: 0.27, hip: 0.13, ribs: 0.25, waist: 0.25, deep: 0.18, belly: 0.22, bulk: 1.75, face: 1.35, brain: [0.078, 0.066, 0.085], crown: 0.085, brow: 1.25, skin: 0x121112, bare: 0x1a1818, hair: 0x131314 };
export const ORANG: Kind = { ...APE, thigh: 0.24, shin: 0.23, torso: 0.52, upper: 0.36, fore: 0.37, hand: 0.24, shoulder: 0.18, ribs: 0.175, waist: 0.17, belly: 0.155, bulk: 1.2, face: 1.1, brow: 0.35, crown: 0.07, skin: 0x4a2a1a, bare: 0x3d2c25, hair: 0x7d3310 };
/** Lucy's kind, Australopithecus afarensis: a grown woman of 1.05 m */
export const LUCY: Kind = {
  thigh: 0.245, shin: 0.23, ankle: 0.05, foot: 0.17, torso: 0.345, neck: 0.055, upper: 0.225, fore: 0.21, hand: 0.145,
  shoulder: 0.128, hip: 0.083, ribs: 0.112, waist: 0.115, deep: 0.088, belly: 0.1, bulk: 0.8, stoop: 0.12,
  face: 0.86, brain: [0.056, 0.05, 0.064], crown: 0.064, back: 0.006, brow: 0.75, snout: 0.72, nose: 0.1, chin: 0, jaw: 0.8, grip: 0.06,
  hairy: 0.85, locks: 0, skin: 0x3a2a20, bare: 0x4c382b, hair: 0x2a1d14,
};
/** a male of the same kind was a good deal larger */
export const LUCYS_HUSBAND: Kind = { ...LUCY, thigh: 0.315, shin: 0.3, ankle: 0.062, foot: 0.225, torso: 0.45, neck: 0.07, upper: 0.29, fore: 0.27, hand: 0.18, shoulder: 0.172, hip: 0.095, ribs: 0.146, waist: 0.14, deep: 0.112, belly: 0.118, bulk: 1.06, face: 1.02, brain: [0.062, 0.055, 0.07], crown: 0.072, brow: 0.95, hair: 0x241810 };
/** Homo erectus: tall and long-legged */
export const ERECTUS: Kind = {
  thigh: 0.43, shin: 0.42, ankle: 0.078, foot: 0.255, torso: 0.49, neck: 0.075, upper: 0.305, fore: 0.255, hand: 0.185,
  shoulder: 0.185, hip: 0.088, ribs: 0.142, waist: 0.122, deep: 0.105, belly: 0.096, bulk: 1.02, stoop: 0,
  face: 1.04, brain: [0.069, 0.066, 0.086], crown: 0.082, back: 0.008, brow: 1, snout: 0.38, nose: 0.75, chin: 0.05, jaw: 0.6, grip: 0,
  hairy: 0.16, locks: 0.05, skin: 0x3b271b, bare: 0x4b3223, hair: 0x120d0a, cloth: { kind: 'wrap', top: 0x6b4a2e },
};
/** one of us, seventy thousand years ago */
export const SAPIENS: Kind = {
  thigh: 0.415, shin: 0.4, ankle: 0.076, foot: 0.245, torso: 0.475, neck: 0.082, upper: 0.29, fore: 0.245, hand: 0.18,
  shoulder: 0.168, hip: 0.086, ribs: 0.13, waist: 0.112, deep: 0.095, belly: 0.088, bulk: 0.94, stoop: 0,
  face: 0.99, brain: [0.0745, 0.082, 0.0935], crown: 0.092, back: 0.008, brow: 0.12, snout: 0.06, nose: 0.85, chin: 0.9, jaw: 0.12, grip: 0,
  hairy: 0, cheek: 0.8, smile: 0.4, locks: 0.035, skin: 0x4a3022, bare: 0x563829, hair: 0x0f0b09, cloth: { kind: 'tunic', top: 0x8a6440, low: 0x74502f },
};
export const NEANDERTHAL: Kind = {
  ...SAPIENS, cheek: 0, smile: 0, thigh: 0.385, shin: 0.35, torso: 0.48, neck: 0.07, upper: 0.285, fore: 0.225, shoulder: 0.19, hip: 0.098, ribs: 0.165, waist: 0.145, deep: 0.125, belly: 0.118, bulk: 1.16,
  face: 1.08, brain: [0.0775, 0.076, 0.1], crown: 0.086, back: 0.014, brow: 0.9, snout: 0.26, nose: 1.15, chin: 0.05, jaw: 0.5, locks: 0.13, skin: 0xa77b5c, bare: 0xb0825f, hair: 0x5b3418, cloth: { kind: 'tunic', top: 0x6d5439, low: 0x5a4430 },
};
/** known from a few bones, some teeth and their DNA: the shape of the body is a guess */
export const DENISOVAN: Kind = { ...NEANDERTHAL, thigh: 0.4, shin: 0.37, jaw: 0.8, nose: 0.8, locks: 0.14, skin: 0x6d4a34, bare: 0x7a543b, hair: 0x120c09, cloth: { kind: 'tunic', top: 0x7b6a4b, low: 0x5e4c36 } };
/** the small people of Flores: 1.06 m, with a brain no larger than Lucy's */
export const FLORES: Kind = {
  ...ERECTUS, thigh: 0.25, shin: 0.225, ankle: 0.055, foot: 0.195, torso: 0.36, neck: 0.055, upper: 0.23, fore: 0.2, hand: 0.145, shoulder: 0.132, hip: 0.08, ribs: 0.112, waist: 0.108, deep: 0.09, belly: 0.092, bulk: 0.84,
  face: 0.84, brain: [0.056, 0.05, 0.066], crown: 0.066, brow: 0.7, snout: 0.3, nose: 0.5, chin: 0, hairy: 0.1, locks: 0.06, skin: 0x5b3c29, bare: 0x67452f, cloth: { kind: 'tunic', top: 0x7d5c3a, low: 0x6a4c2f },
};
/** a student of today and her mother */
export const STUDENT: Kind = { ...SAPIENS, thigh: 0.395, shin: 0.38, torso: 0.45, shoulder: 0.152, ribs: 0.12, waist: 0.104, bulk: 0.86, face: 0.95, brow: 0.02, snout: 0.03, jaw: 0, nose: 0.6, cheek: 1, smile: 1, locks: 0.24, skin: 0xa8734f, bare: 0xb37c58, hair: 0x17110e, cloth: { kind: 'today', top: 0x2f8f86, low: 0x2b3550 } };
export const MOTHER: Kind = { ...STUDENT, thigh: 0.405, shin: 0.39, torso: 0.465, waist: 0.114, locks: 0.12, cloth: { kind: 'today', top: 0xc9573f, low: 0x474250 } };
/** a child of four and a half, as tall as Lucy */
export const CHILD: Kind = { ...STUDENT, thigh: 0.235, shin: 0.215, ankle: 0.052, foot: 0.165, torso: 0.315, neck: 0.045, upper: 0.185, fore: 0.155, hand: 0.12, shoulder: 0.115, hip: 0.066, ribs: 0.098, waist: 0.096, deep: 0.08, belly: 0.084, bulk: 0.72, face: 0.8, brain: [0.071, 0.077, 0.087], crown: 0.082, chin: 0.5, locks: 0.09, cloth: { kind: 'today', top: 0xe0a83a, low: 0x3d6f8f } };

/** the mothers of the line, from today (0) back to the ape (1): one body follows from the next */
export function mothers(u: number): Kind {
  const stops: [number, Kind][] = [[0, MOTHER], [0.04, SAPIENS], [0.16, { ...ERECTUS, cloth: { kind: 'tunic', top: 0x74522f, low: 0x5f4227 } }], [0.42, { ...LUCY }], [1, APE]];
  let i = 1;
  while (i < stops.length - 1 && u > stops[i][0]) i++;
  const [[a, x], [b, y]] = [stops[i - 1], stops[i]];
  return between(x, y, (u - a) / (b - a));
}
