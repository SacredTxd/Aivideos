import {bodyRigs} from './rigs-body.js';
import {chemRigs} from './rigs-chem.js';
export const RIGGED=new Set('hole fog mask ears wing burn engine belt alloy liftoff exhaust fuel weigh shield solar radio lander gauge hull sonar ballast coral seagrass shells light diver warm chain vent motor indicator seesaw swing hotbench pandan pond enzyme villi breathe sacs heart eye reflex titrate flame metals electro tower rates chroma'.split(' '));
export function newRigs(k){for(const z of ['optic','power'])k(z);return {...bodyRigs(k('body')),...chemRigs(k('chem'))};}
