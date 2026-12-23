// Gathers the working parts of the five newer halls. k(zone) gives the kit for building in that zone.
import {bodyRigs} from './rigs-body.js';
import {chemRigs} from './rigs-chem.js';
import {opticRigs} from './rigs-optic.js';
import {powerRigs} from './rigs-power.js';
import {tcmRigs} from './rigs-tcm.js';
export const newRigs=k=>({...bodyRigs(k('body')),...chemRigs(k('chem')),...opticRigs(k('optic')),...powerRigs(k('power'),k('isle')),...tcmRigs(k('tcm'))});
