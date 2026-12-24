// Every station in the museum. A station is one file, `src/stations/data/<hall>/<station id>.ts`, that exports
// `station`; it is picked up from there with nothing else to register. The seesaw, the first station, lives in
// data/campus.ts.
import { campusStations } from './data/campus';
import { StationSchema, type Station } from './types';

const FILES = import.meta.glob('./data/*/*.ts', { eager: true }) as Record<string, { station?: Station }>;
const HALL_ORDER: Station['hall'][] = ['campus', 'plane', 'rocket', 'ocean', 'body', 'chem', 'light', 'power', 'fair', 'mangrove', 'tcm', 'main', 'gate', 'aqua', 'hotel', 'camp', 'dome', 'sky', 'beach'];

const all: Station[] = [...campusStations, ...Object.values(FILES).flatMap((m) => (m.station ? [m.station] : []))];

/** Every station, validated and in passport order. Throws at start-up if a data file breaks the schema. */
export function loadStations(): Station[] {
  const seen = new Set<string>();
  return all
    .map((s) => {
      const parsed = StationSchema.parse(s);
      if (seen.has(parsed.id)) throw new Error(`Duplicate station id: ${parsed.id}`);
      seen.add(parsed.id);
      return parsed;
    })
    .sort((a, b) => HALL_ORDER.indexOf(a.hall) - HALL_ORDER.indexOf(b.hall) || a.number - b.number);
}

export const stationsIn = (hall: Station['hall']): Station[] => loadStations().filter((s) => s.hall === hall);
