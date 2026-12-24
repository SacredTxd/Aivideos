// The films of the dome theatre. Each is only loaded when a student sits down to watch it.
import type { Film, FilmId } from './types';

const REELS: Record<FilmId, () => Promise<{ film: Film }>> = {
  aurora: () => import('./aurora'),
  dinosaurs: () => import('./dinosaurs'),
  humans: () => import('./humans'),
};

export const loadFilm = async (id: FilmId): Promise<Film> => (await REELS[id]()).film;
