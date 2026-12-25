// The game layer in one place: what a stamp, a find or a chat is worth. Pure functions over SaveData,
// returning a list of rewards for the interface to show.
import type { SaveData } from '../progress/store';
import { awardBadges } from './badges';
import { medalsFor } from '../../shared/progress';
import { CHARACTERS, MEDAL_XP, MINIGAMES, QUESTS, VISITS, XP, type Badge, type Medal, type MiniGame, type Quest } from './data';
import { activeQuests, applyEvent, questStatus, startQuest, talkTo, type GameEvent, type QuestUpdate } from './quests';
import { levelFor } from './xp';

/* ------------------------------------------------------------------ a game that is still closed */

/** What the tag over a challenge post says while its game is closed: the station whose stamp opens it. */
export const closedTag = (station: { number: number }): string => `Stamp station ${station.number} first`;

/**
 * What a student is told who tries a game that is still closed: which station opens it, by its number, its question and
 * the part of the museum it is in. A post does not always stand beside that station (the star game's post is at the foot
 * of the hill, its station on top), so "the station beside it" sent students to the wrong one.
 * @param open false for a night station by day: it has no light to follow then
 */
export function closedNote(station: { number: number; title: string }, place: string, open: boolean): string {
  return `First get the stamp at station ${station.number}, “${station.title}” (${place}). ${open ? 'Its ring is shining gold now.' : 'That station opens at 7 pm.'}`;
}

export type Reward =
  | { kind: 'stamp'; stationId: string }
  | { kind: 'xp'; amount: number; reason: string }
  | { kind: 'level'; title: string }
  | { kind: 'badge'; badge: Badge }
  | { kind: 'best'; game: MiniGame; score: number }
  | { kind: 'medal'; game: MiniGame; medal: Medal }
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

/** The player found a herb, reached a part of the museum, finished a ride or made a find on a dive. */
export function report(save: SaveData, ev: GameEvent, quests = QUESTS, visits = VISITS): Reward[] {
  const out: Reward[] = [];
  const updates: QuestUpdate[] = [];
  // A ride taken or a dive made before its quest was offered still counts: a quest that opens with it and is
  // free to start begins by itself (its giver then greets the student with the reminder, or the thanks).
  if (ev.kind === 'visit' && visits.includes(ev.id)) {
    // (a mini-game's score says that it has been played)
    if (!ev.id.startsWith('mini-') && !save.seen.includes(ev.id)) save.seen.push(ev.id);
    for (const q of quests) {
      const first = q.steps[0];
      if (first.kind !== 'visit' || !first.targets.includes(ev.id) || questStatus(save, q) !== 'available') continue;
      if (activeQuests(save, quests).some((a) => a.giver === q.giver)) continue;
      updates.push(...startQuest(save, q));
    }
  }
  updates.push(...applyEvent(save, ev, quests));
  fromQuests(save, updates, out);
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

/**
 * A mini-game has ended with this score. A new personal best is kept, and each medal reached for the first
 * time gives XP. Playing again without beating the best gives nothing more.
 */
export function recordScore(save: SaveData, gameId: string, score: number, games = MINIGAMES): Reward[] {
  const out: Reward[] = [];
  const game = games.find((g) => g.id === gameId);
  if (!game) return out;
  const points = Math.max(0, Math.min(game.maxScore, Math.floor(score)));
  const before = save.scores[gameId] ?? 0;
  if (points <= before) return out;
  save.scores[gameId] = points;
  out.push({ kind: 'best', game, score: points });
  const had = medalsFor(game, before);
  for (const medal of medalsFor(game, points)) {
    if (had.includes(medal)) continue;
    out.push({ kind: 'medal', game, medal });
    addXp(save, MEDAL_XP[medal], `${game.title}: ${medal} medal`, out);
  }
  return finish(save, out);
}

