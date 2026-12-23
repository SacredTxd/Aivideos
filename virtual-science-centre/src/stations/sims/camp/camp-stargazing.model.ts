// The telescope with no drawing in it: where the bright stars of a December evening stand at any time, which three of
// them to look for, and how far the sky turns in an hour. The places come from the game's own sky (daylight.ts), so a
// star is where the student sees it.
//
// Distances: Sirius 8.6 light years, Fomalhaut 25, Aldebaran 65, Achernar 139, Rigel about 860. The distance of
// Betelgeuse is not well known (estimates run from about 500 to 700), so none is shown.
// Surface temperatures are rounded: Achernar, Rigel and the others differ by a few hundred kelvins between sources.
import { LATITUDE, siderealAngle } from '../../../world/daylight';
import { CONSTELLATIONS, STAR_NAMES } from '../../../world/stars.data';

const RAD = Math.PI / 180;

export interface Place {
  /** degrees above the horizon */
  altitude: number;
  /** degrees from north through east */
  azimuth: number;
}
/** where a point of the sky (right ascension and declination in degrees) stands at a time (minutes since midnight) */
export function placeOf(ra: number, dec: number, minutes: number): Place {
  const h = (siderealAngle(minutes) - ra) * RAD;
  const [d, f] = [dec * RAD, LATITUDE * RAD];
  const up = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(h);
  const north = Math.cos(f) * Math.sin(d) - Math.sin(f) * Math.cos(d) * Math.cos(h);
  const east = -Math.cos(d) * Math.sin(h);
  return { altitude: Math.asin(up) / RAD, azimuth: (Math.atan2(east, north) / RAD + 360) % 360 };
}
/** the angle between two directions, in degrees */
export function apart(a: Place, b: Place): number {
  const [p, q] = [a.altitude * RAD, b.altitude * RAD];
  const c = Math.sin(p) * Math.sin(q) + Math.cos(p) * Math.cos(q) * Math.cos((a.azimuth - b.azimuth) * RAD);
  return Math.acos(Math.max(-1, Math.min(1, c))) / RAD;
}
const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'] as const;
export const wind = (azimuth: number): string => WINDS[Math.round(azimuth / 45) % 8];

export type StarId = 'Betelgeuse' | 'Rigel' | 'Sirius' | 'Aldebaran' | 'Achernar' | 'Fomalhaut';
export interface Target {
  name: StarId;
  constellation: string;
  ra: number;
  dec: number;
  /** what the eyepiece shows */
  colour: 'orange-red' | 'blue-white' | 'white';
  /** surface temperature in kelvins, rounded */
  kelvin: number;
  /** distance in light years, or null where it is not well known */
  lightYears: number | null;
}
const FACTS: Record<StarId, Pick<Target, 'colour' | 'kelvin' | 'lightYears'>> = {
  Betelgeuse: { colour: 'orange-red', kelvin: 3600, lightYears: null },
  Aldebaran: { colour: 'orange-red', kelvin: 3900, lightYears: 65 },
  Rigel: { colour: 'blue-white', kelvin: 12000, lightYears: 860 },
  Achernar: { colour: 'blue-white', kelvin: 15000, lightYears: 139 },
  Sirius: { colour: 'white', kelvin: 10000, lightYears: 8.6 },
  Fomalhaut: { colour: 'white', kelvin: 8600, lightYears: 25 },
};
export function target(name: StarId): Target {
  const s = STAR_NAMES.find((x) => x[0] === name)!;
  return { name, constellation: s[1], ra: s[2], dec: s[3], ...FACTS[name] };
}
export const english = (abbr: string): string => CONSTELLATIONS[abbr][1];
export const latin = (abbr: string): string => CONSTELLATIONS[abbr][0];

/** a star has to stand at least this high: lower down the hills and the haze hide it */
export const LOWEST = 20;
/** Three stars to find at this time: a cool red one, a hot blue one, and one that is close to us. */
export function targetsAt(minutes: number): Target[] {
  const first = (...names: StarId[]): Target => {
    const all = names.map(target);
    return all.find((t) => placeOf(t.ra, t.dec, minutes).altitude >= LOWEST) ?? all[all.length - 1];
  };
  return [first('Betelgeuse', 'Aldebaran'), first('Rigel', 'Achernar'), first('Sirius', 'Fomalhaut')];
}

/** how near the middle of the ring a star has to be to be found, in degrees */
export const RING = 3;
/** the sky turns this many degrees in one hour of the clock: 360° in 23 h 56 min */
export const PER_HOUR = siderealAngle(61) - siderealAngle(1);
/** one turn of the hour wheel runs the sky on by an hour, and the goal is two */
export const HOURS = 2;

export class StargazingModel {
  readonly targets: Target[];
  /** names of the stars found so far */
  readonly found: StarId[] = [];
  /** hours the sky has been turned on by hand */
  hours = 0;
  /** where the telescope points */
  aim: Place = { altitude: 38, azimuth: 90 };

  constructor(readonly start: number) {
    this.targets = targetsAt(start);
  }
  /** the time the sky shows, in minutes since midnight */
  get minutes(): number {
    return this.start + this.hours * 60;
  }
  /** the star to look for now, or null once all three are found */
  get next(): Target | null {
    return this.targets[this.found.length] ?? null;
  }
  get last(): Target {
    return this.targets[this.targets.length - 1];
  }
  where(t: Target): Place {
    return placeOf(t.ra, t.dec, this.minutes);
  }
  swing(azimuth: number, altitude: number): void {
    this.aim = { azimuth: (((this.aim.azimuth + azimuth) % 360) + 360) % 360, altitude: Math.min(84, Math.max(6, this.aim.altitude + altitude)) };
  }
  /** the star looked for is inside the ring */
  get inRing(): boolean {
    return !!this.next && apart(this.aim, this.where(this.next)) <= RING;
  }
  /** the student has the star in the ring: it is found */
  take(): Target | null {
    const t = this.next;
    if (!t || !this.inRing) return null;
    this.found.push(t.name);
    this.aim = this.where(t);
    return t;
  }
  turnWheel(hours: number): void {
    if (this.next) return;
    this.hours = Math.min(HOURS, Math.max(0, this.hours + hours));
  }
  /** degrees the sky has turned about the poles since the wheel was first touched */
  get turned(): number {
    return this.hours * PER_HOUR;
  }
  get solved(): boolean {
    return !this.next && this.hours >= HOURS - 1e-9;
  }
}
