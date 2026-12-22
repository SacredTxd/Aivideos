// The game layer in one place: what a stamp, a find or a chat is worth. Pure functions over SaveData,
// returning a list of rewards for the interface to show.
import type { SaveData } from '../progress/store';
import { awardBadges } from './badges';
import { CHARACTERS, QUESTS, XP, type Badge, type Quest } from './data';
import { applyEvent, talkTo, type GameEvent, type QuestUpdate } from './quests';
import { levelFor } from './xp';

export type Reward =
  | { kind: 'stamp'; stationId: string }
  | { kind: 'xp'; amount: number; reason: string }
  | { kind: 'level'; title: string }
  | { kind: 'badge'; badge: Badge }
  | { kind: 'quest-started'; quest: Quest }
  | { kind: 'quest-progress'; quest: Quest; got: number; need: number }
  | { kind: 'quest-step'; quest: Quest; text: string }
  | { kind: 'quest-done'; quest: Quest };

function addXp(save: SaveData, amount: number, reason: string, out: Reward[]): void {
  if (amount <= 0) return;
  const before = levelFor(save.xp).level;
  save.xp += amount;
  out.push({ kind: 'xp', amount, reason });
  const after = levelFor(save.xp);
  if (after.level > before) out.push({ kind: 'level', title: after.title });
}

function fromQuests(save: SaveData, updates: QuestUpdate[], out: Reward[]): void {
  for (const u of updates) {
    if (u.kind === 'started') out.push({ kind: 'quest-started', quest: u.quest });
    else if (u.kind === 'progress') out.push({ kind: 'quest-progress', quest: u.quest, got: u.got, need: u.need });
    else if (u.kind === 'step') out.push({ kind: 'quest-step', quest: u.quest, text: u.quest.steps[u.step].text });
    else {
      out.push({ kind: 'quest-done', quest: u.quest });
      addXp(save, u.quest.xp ?? XP.quest, u.quest.title, out);
    }
  }
}

function finish(save: SaveData, out: Reward[]): Reward[] {
  for (const badge of awardBadges(save)) out.push({ kind: 'badge', badge });
  return out;
}

/**
 * A station's checks are all answered. The first completion gives a stamp and XP; repeating a station gives nothing more.
 * firstTry = how many checks were right at the first attempt.
 */
export function completeStation(save: SaveData, stationId: string, firstTry: number): Reward[] {
  const out: Reward[] = [];
  if (!save.stamps[stationId]) {
    save.stamps[stationId] = { firstTry };
    out.push({ kind: 'stamp', stationId });
    addXp(save, XP.stamp, 'Station stamp', out);
    addXp(save, XP.firstTryCheck * firstTry, 'Right first time', out);
  }
  fromQuests(save, applyEvent(save, { kind: 'station', id: stationId }), out);
  return finish(save, out);
}

/** The player found a herb or reached a gateway. */
export function report(save: SaveData, ev: GameEvent): Reward[] {
  const out: Reward[] = [];
  fromQuests(save, applyEvent(save, ev), out);
  return finish(save, out);
}

/** The player talks to a character: the lines to show, and the rewards that follow. */
export function talk(save: SaveData, characterId: string): { name: string; role: string; lines: string[]; rewards: Reward[] } {
  const who = CHARACTERS.find((c) => c.id === characterId);
  const { lines, updates } = talkTo(save, characterId, who?.idle ?? ['Hello!'], QUESTS);
  const out: Reward[] = [];
  fromQuests(save, updates, out);
  return { name: who?.name ?? '', role: who?.role ?? '', lines, rewards: finish(save, out) };
}
