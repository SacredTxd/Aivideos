// The bodies of the cast, each made once and used in every set.
import { between, model, type Kind, type Model } from './figure';
import * as K from './kinds';

export type Cast = Record<'ape' | 'walker' | 'lucy' | 'maker' | 'erectus' | 'erecta' | 'sitter' | 'cook' | 'sapiens' | 'villager' | 'sapiensF' | 'elder' | 'neander' | 'denisovan' | 'flores' | 'child' | 'student' | 'young', Model>;

/** the first that walked upright: between an ape of the forest and Lucy */
export const WALKER = { ...between(K.APE, K.LUCYS_HUSBAND, 0.62), stoop: 0.3 };
export const SAPIENS_F = { ...K.SAPIENS, thigh: 0.4, shin: 0.38, torso: 0.455, shoulder: 0.15, ribs: 0.12, bulk: 0.86, face: 0.94, jaw: 0, brow: 0.02, locks: 0.12, skin: 0x553726, bare: 0x623f2c, cloth: { kind: 'tunic' as const, top: 0x9a7650, low: 0x7d5836 } };

const ERECTA: Kind = { ...K.ERECTUS, thigh: 0.4, shin: 0.39, torso: 0.46, shoulder: 0.165, bulk: 0.9, brow: 0.8, jaw: 0.4, locks: 0.07, cloth: { kind: 'tunic', top: 0x74522f, low: 0x5f4227 } };

export function makeCast(low: boolean): Cast {
  const f = low ? 0.5 : 0.62;
  /** for those who are never seen from near */
  const g = low ? 0.4 : 0.5;
  return {
    ape: model(K.APE, low ? 0.6 : 0.82, { left: { curl: 0.62 }, right: { curl: 0.5 } }),
    walker: model(WALKER, f, { left: { curl: 0.35 }, right: { curl: 0.35 } }),
    lucy: model(K.LUCY, low ? 0.6 : 0.82, { right: { curl: 0.3 } }),
    // whoever made the first stone tools: nobody knows which kind of human ancestor it was
    maker: model({ ...K.LUCYS_HUSBAND, hairy: 0.7, grip: 0 }, low ? 0.6 : 0.82, { left: { curl: 0.42 }, right: { curl: 0.5 } }),
    erectus: model(K.ERECTUS, f),
    erecta: model(ERECTA, f),
    // the same two, made of fewer pieces, for the fire
    sitter: model(K.ERECTUS, low ? 0.36 : 0.46, { left: { curl: 0.3 }, right: { curl: 0.55 } }),
    cook: model(ERECTA, low ? 0.36 : 0.46, { left: { curl: 0.12 }, right: { curl: 0.12 } }),
    sapiens: model(K.SAPIENS, low ? 0.6 : 0.82, { left: { spread: 0.75, curl: 0.03 }, right: { curl: 0.3 } }),
    villager: model(K.SAPIENS, g),
    sapiensF: model(SAPIENS_F, g),
    elder: model({ ...K.SAPIENS, hair: 0x6e6a64, cloth: { kind: 'tunic', top: 0x6f5a41, low: 0x57442f } }, g),
    neander: model(K.NEANDERTHAL, f),
    denisovan: model(K.DENISOVAN, f),
    flores: model(K.FLORES, f),
    child: model(K.CHILD, f),
    student: model(K.STUDENT, low ? 0.6 : 0.82, { left: { spread: 0.55, curl: 0.05 } }),
    young: model({ ...K.CHILD, skin: 0x5a3a28, bare: 0x68442f, hair: 0x15100c, locks: 0.05, cloth: { kind: 'tunic', top: 0x93704a, low: 0x7a5836 } }, g),
  };
}
