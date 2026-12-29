// The Earth's gravity at a distance, for the launch into space and for "Put it in orbit". No 3D code, so the unit tests can
// check every number that is shown.
//
// g = GM / r², where r is the distance from the Earth's centre. With GM = 3.986 × 10¹⁴ N m² kg⁻¹ and a radius of 6371 km the
// field at the ground is 9.82 N/kg, which the syllabus rounds to 10. The Earth is taken as a perfect sphere.

export const EARTH = {
  /** GM of the Earth, N m² kg⁻¹ */
  gm: 3.986e14,
  /** its mean radius, km */
  radius: 6371,
} as const;

/** the student with a spacesuit, and the ball they let go of, kg */
export const MASS = { you: 100, ball: 0.2 } as const;
/** the crew capsule goes round the Earth this high, km: about as high as the International Space Station */
export const HEIGHT = 400;

/** gravitational field strength at a distance from the Earth's centre in km, N/kg */
export const fieldAt = (km: number): number => EARTH.gm / (km * 1000) ** 2;
/** the speed of a circular orbit of this radius in km, km/s */
export const orbitSpeed = (km: number): number => Math.sqrt(EARTH.gm / (km * 1000)) / 1000;
/** the time of one circular orbit of this radius in km, s */
export const orbitTime = (km: number): number => 2 * Math.PI * Math.sqrt((km * 1000) ** 3 / EARTH.gm);

/** Distances are counted in Earth radii from the Earth's centre: 1 is on the ground. */
export const NEAR = 1 + HEIGHT / EARTH.radius;
export const FAR = 7;
export const GROUND = fieldAt(EARTH.radius);
export const field = (x: number): number => fieldAt(x * EARTH.radius);

/** What the student looks for: the places where the field is a quarter and a ninth as strong as on the ground. */
export const FINDS = [
  { id: 'quarter', share: 4, at: 2, text: 'a quarter' },
  { id: 'ninth', share: 9, at: 3, text: 'one ninth' },
] as const;
/** how near the student must come, in Earth radii: the field is then right to the figure that is shown */
export const CLOSE = 0.035;

export class GravityModel {
  /** distance from the Earth's centre, in Earth radii */
  at = NEAR;
  ball = false;
  found: boolean[] = FINDS.map(() => false);

  get g(): number {
    return field(this.at);
  }
  /** the gravitational force on the student, N */
  get force(): number {
    return MASS.you * this.g;
  }
  /** what to look for now, or null when all is found */
  get next(): (typeof FINDS)[number] | null {
    return this.ball ? (FINDS.find((_, i) => !this.found[i]) ?? null) : null;
  }
  get solved(): boolean {
    return this.ball && this.found.every(Boolean);
  }
  /** Go to a distance. Before the ball has been let go the capsule stays in its low orbit. True if something was found there. */
  go(x: number): boolean {
    if (!this.ball) return false;
    this.at = Math.min(FAR, Math.max(NEAR, x));
    const next = this.next;
    if (!next || Math.abs(this.at - next.at) > CLOSE) return false;
    this.found[FINDS.indexOf(next)] = true;
    return true;
  }
  /** One tenth of an Earth radius nearer or further, on whole tenths. */
  step(dir: 1 | -1): boolean {
    const tenths = this.at * 10;
    return this.go((dir > 0 ? Math.floor(tenths + 1e-6) + 1 : Math.ceil(tenths - 1e-6) - 1) / 10);
  }
  reset(): void {
    this.at = NEAR;
    this.ball = false;
    this.found = FINDS.map(() => false);
  }
}

/** "8.7 N/kg", with two figures for a weak field: 2.5, 1.1, 0.27 */
export const tellField = (g: number): string => `${g >= 1 ? g.toFixed(1) : g.toFixed(2)}\u00a0N/kg`;
/** "870 N": to three figures, as good as the masses are known */
export const tellForce = (f: number): string => `${f >= 100 ? Math.round(f / 10) * 10 : f >= 10 ? Math.round(f) : f.toFixed(1)}\u00a0N`;
/** a distance in km with a gap in the thousands: "12 740 km" */
export const tellKm = (km: number): string => `${(Math.round(km / 10) * 10).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0km`;
