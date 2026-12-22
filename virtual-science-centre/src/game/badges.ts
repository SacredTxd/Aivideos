import type { SaveData } from '../progress/store';
import { BADGES, QUESTS, type Badge } from './data';

/** Adds every badge the save has now earned and returns the new ones. */
export function awardBadges(save: SaveData, badges = BADGES, quests = QUESTS): Badge[] {
  const fresh: Badge[] = [];
  const stamps = Object.keys(save.stamps);
  for (const b of badges) {
    if (save.badges.includes(b.id)) continue;
    const byStamps = b.minStamps !== undefined && stamps.length >= b.minStamps;
    const bySet = !!b.stations && b.stations.every((s) => save.stamps[s]);
    const byQuest = quests.some((q) => q.badge === b.id && save.quests[q.id]?.status === 'done');
    if (byStamps || bySet || byQuest) {
      save.badges.push(b.id);
      fresh.push(b);
    }
  }
  return fresh;
}
