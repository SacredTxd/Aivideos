import { campusStations } from './data/campus';
import { StationSchema, type Station } from './types';

const all: Station[] = [...campusStations];

/** Every station, validated. Throws at start-up if a data file breaks the schema. */
export function loadStations(): Station[] {
  const seen = new Set<string>();
  return all.map((s) => {
    const parsed = StationSchema.parse(s);
    if (seen.has(parsed.id)) throw new Error(`Duplicate station id: ${parsed.id}`);
    seen.add(parsed.id);
    return parsed;
  });
}

export const stationsIn = (hall: Station['hall']): Station[] => loadStations().filter((s) => s.hall === hall);
