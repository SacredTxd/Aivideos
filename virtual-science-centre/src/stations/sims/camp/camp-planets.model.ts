// The orrery with no drawing in it: how long each planet takes to go round the Sun and to turn once, where each stands
// after some days, and what the tilt of the Earth's axis does to the noon Sun and the length of the day.
//
// Periods: NASA Planetary Fact Sheet (orbital period and rotation period; a minus sign means it turns backwards).
// Places at the start: the mean longitudes of the planets (Astronomical Almanac, epoch J2000 and rate per century),
// worked out for 23 December 2026. The orbits are drawn as circles, so the true places differ by a few degrees.

export const PLANETS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn'] as const;
export type Planet = (typeof PLANETS)[number];

export interface PlanetFacts {
  name: string;
  /** days to go once round the Sun */
  year: number;
  /** days to turn once, measured against the stars; negative: backwards */
  spin: number;
  /** mean longitude at J2000 and its change per century, in degrees */
  longitude: number;
  rate: number;
}
export const FACTS: Record<Planet, PlanetFacts> = {
  mercury: { name: 'Mercury', year: 87.969, spin: 58.646, longitude: 252.251, rate: 149472.674 },
  venus: { name: 'Venus', year: 224.701, spin: -243.02, longitude: 181.98, rate: 58517.816 },
  earth: { name: 'Earth', year: 365.256, spin: 0.99727, longitude: 100.464, rate: 35999.373 },
  mars: { name: 'Mars', year: 686.98, spin: 1.02596, longitude: 355.453, rate: 19140.303 },
  jupiter: { name: 'Jupiter', year: 4332.59, spin: 0.41354, longitude: 34.404, rate: 3034.746 },
  saturn: { name: 'Saturn', year: 10759.22, spin: 0.44401, longitude: 49.945, rate: 1222.494 },
};

/** centuries from J2000 (Julian date 2451545.0) to noon universal time on 23 December 2026 (2461398.0) */
const T = (2461398 - 2451545) / 36525;
/** where the planet stands as seen from the Sun on the evening the station is set, in degrees anticlockwise from the March equinox point */
export const startLongitude = (p: Planet): number => (((FACTS[p].longitude + FACTS[p].rate * T) % 360) + 360) % 360;
/** …and some days later */
export const longitudeAt = (p: Planet, days: number): number => startLongitude(p) + (days / FACTS[p].year) * 360;
/** how many times a planet has gone round after some days */
export const rounds = (p: Planet, days: number): number => days / FACTS[p].year;

/** one turn of the crank moves the orrery on by a quarter of a year */
export const PER_TURN = FACTS.earth.year / 4;

/** the tilt of the Earth's axis, in degrees */
export const TILT = 23.44;
/** the Earth as seen from the Sun at the two solstices: the North Pole leans towards the Sun in June and away from it in December */
export const SOLSTICE = { june: 270, december: 90 } as const;
export type Season = keyof typeof SOLSTICE;
export const SEASON_NAMES: Record<Season, string> = { june: 'June', december: 'December' };
/** the Earth counts as being there within this many degrees (about a week) */
export const NEAR = 7;

const RAD = Math.PI / 180;
/** how far north of the equator the Sun stands overhead, in degrees, for the Earth at a longitude seen from the Sun */
export const declination = (earth: number): number => Math.asin(Math.sin(TILT * RAD) * Math.sin((earth + 180) * RAD)) / RAD;
/** height of the Sun at noon above the horizon, in degrees */
export const noonSun = (latitude: number, sun: number): number => 90 - Math.abs(latitude - sun);
/** hours of daylight, from the middle of the Sun on a level horizon and with no bending of its light in the air */
export const daylightHours = (latitude: number, sun: number): number => (2 / 15) * (Math.acos(Math.max(-1, Math.min(1, -Math.tan(latitude * RAD) * Math.tan(sun * RAD)))) / RAD);

export const SINGAPORE = { name: 'Singapore', latitude: 1.35, longitude: 103.82 } as const;
export const LONDON = { name: 'London', latitude: 51.5, longitude: 0 } as const;

/** days from one sunrise to the next on a planet that turns once in `spin` days while it goes round in `year` days */
export const solarDay = (p: Planet): number => Math.abs(1 / (1 / FACTS[p].spin - 1 / FACTS[p].year));

/** the true sizes and the mean distance of the Earth, in km, for the one thing on the table that is to scale */
export const TRUE = { sun: 1391400, earth: 12742, distance: 149.6e6 } as const;

export type Step = 'year' | 'day' | 'seasons' | 'venus' | 'done';

export class OrreryModel {
  /** days since the start; the crank can turn it back too */
  days = 0;
  /** how far each globe has been turned by hand, in turns, eastwards (anticlockwise seen from above its north pole) */
  readonly turned: Record<'earth' | 'venus', number> = { earth: 0, venus: 0 };
  readonly seen: Record<Season, boolean> = { june: false, december: false };
  private year = false;
  private day = false;
  private venus = false;
  /** true when the last globe was turned against its true sense */
  against = false;

  get step(): Step {
    if (!this.year) return 'year';
    if (!this.day) return 'day';
    if (!this.seen.june || !this.seen.december) return 'seasons';
    return this.venus ? 'done' : 'venus';
  }
  get solved(): boolean {
    return this.step === 'done';
  }

  /** Turn the orrery on by some days. The first time it stops by itself when the Earth has been round once. */
  run(days: number): void {
    this.days = Math.max(0, this.days + days);
    if (!this.year && this.days >= FACTS.earth.year) {
      this.days = FACTS.earth.year;
      this.year = true;
    }
  }
  /** where the Earth is, 0 to 360 degrees */
  get earth(): number {
    return ((longitudeAt('earth', this.days) % 360) + 360) % 360;
  }
  /** the solstice the Earth stands at now, if any */
  get season(): Season | null {
    for (const s of ['june', 'december'] as const) if (Math.abs(((this.earth - SOLSTICE[s] + 540) % 360) - 180) <= NEAR) return s;
    return null;
  }
  /** the student has had a look at the Earth at a solstice */
  look(s: Season): void {
    if (this.step === 'seasons') this.seen[s] = true;
  }
  /** days until the Earth next comes to a solstice */
  until(s: Season): number {
    const gap = (((SOLSTICE[s] - this.earth) % 360) + 360) % 360;
    return (gap / 360) * FACTS.earth.year;
  }
  /** Turn a globe by hand: positive turns are eastwards. A ratchet lets each globe turn only the way the real planet turns. */
  spin(globe: 'earth' | 'venus', turns: number): void {
    const sense = Math.sign(FACTS[globe].spin);
    if (Math.abs(turns) > 1e-6) this.against = Math.sign(turns) !== sense;
    if (this.against) return;
    this.turned[globe] += turns;
    if (this.turned[globe] * sense < 1 - 1e-6) return;
    if (globe === 'earth' && this.step === 'day') this.day = true;
    if (globe === 'venus' && this.step === 'venus') this.venus = true;
  }
}

/** The one thing here that is to scale: for a Sun ball of this width the Earth's distance and its width follow (metres in, metres out). */
export const sunBall = (distance: number): number => (distance * TRUE.sun) / TRUE.distance;
export const earthBead = (sun: number): number => (sun * TRUE.earth) / TRUE.sun;

/** Where a planet at a longitude stands on the table, as a direction from the Sun: December to the right, March at the back, anticlockwise as seen from above north. */
export const direction = (longitude: number): [x: number, z: number] => [Math.sin(longitude * RAD), Math.cos(longitude * RAD)];
/** the longitude for a place on the table */
export const longitudeOf = (x: number, z: number): number => ((Math.atan2(x, z) / RAD) + 360) % 360;
/** the local time at a longitude on the Earth when it has turned to `spin` degrees (the direction, on the table, of the meridian of Greenwich, anticlockwise from +x) */
export const localTime = (earth: number, spin: number, longitude: number): number => {
  // the Sun lies opposite to the Earth's own direction: anticlockwise from +x that is earth - 90 + 180
  const noon = earth + 90;
  return ((((spin + longitude - noon + 180) % 360) + 360) % 360) / 15;
};
