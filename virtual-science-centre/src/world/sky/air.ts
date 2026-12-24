// The light and air at a height: near the ground the haze is the museum's own; higher up the view is clearer and goes
// further. Plain numbers, shared by the flying field and the land that is drawn under it.
import { smooth } from '../../core/math';
import type { Atmosphere } from '../../core/types';

/** the haze on the ground, and at the height the helicopter climbs to */
const LOW = 0.0042;
const HIGH = 0.000105;
/** the height above which it is as clear as it gets, in metres */
const TO = 420;

export const hazeAt = (h: number): number => Math.exp(Math.log(LOW) + (Math.log(HIGH) - Math.log(LOW)) * Math.pow(smooth(0, TO, h), 0.36));

export const airAt = (h: number): Partial<Atmosphere> => ({ fogDensity: hazeAt(h) });
