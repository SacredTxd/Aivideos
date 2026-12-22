import { LEVELS } from './data';

export interface LevelInfo {
  /** 1-based level number */
  level: number;
  title: string;
  /** XP at which this level started */
  from: number;
  /** XP needed for the next level, or null at the top level */
  next: number | null;
  /** 0..1 progress through this level (1 at the top level) */
  progress: number;
}

export function levelFor(xp: number, levels = LEVELS): LevelInfo {
  let i = 0;
  for (let k = 0; k < levels.length; k++) if (xp >= levels[k].xp) i = k;
  const from = levels[i].xp;
  const next = i + 1 < levels.length ? levels[i + 1].xp : null;
  return { level: i + 1, title: levels[i].title, from, next, progress: next === null ? 1 : (xp - from) / (next - from) };
}
