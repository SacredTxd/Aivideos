// How high the ground is on the beach and round it: the same height the campus's terrain and the sheet of sand are made with.
import { makeHeight } from '../campus/base/ground';
import { makeNoise } from '../campus/base/kit';
import { SHEET } from './shore';

/** the campus's own noise, so that everything stands on the ground that is drawn */
export const noise = makeNoise(77);
const heightAt = makeHeight(noise);
export const groundY = (x: number, z: number): number => heightAt(x, z) + SHEET;
