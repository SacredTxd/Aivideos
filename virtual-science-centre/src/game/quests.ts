// Quest rules, with no drawing or storage in them. They change a SaveData in place and report what happened.
import type { SaveData } from '../progress/store';
import { QUESTS, type Quest, type StepKind } from './data';

export type QuestStatus = 'locked' | 'available' | 'active' | 'done';

export interface GameEvent {
  kind: StepKind;
  /** character, station, herb or gateway id */
  id: string;
}

export type QuestUpdate =
  | { kind: 'started'; quest: Quest }
  | { kind: 'progress'; quest: Quest; got: number; need: number }
  | { kind: 'step'; quest: Quest; step: number }
  | { kind: 'done'; quest: Quest };

export function questStatus(save: SaveData, quest: Quest): QuestStatus {
  const s = save.quests[quest.id];
  if (s) return s.status;
  if (quest.requires && save.quests[quest.requires]?.status !== 'done') return 'locked';
  return 'available';
}

/** The quest's current step and how far along it is, or null if the quest is not active. */
export function currentStep(save: SaveData, quest: Quest): { index: number; text: string; got: number; need: number } | null {
  const s = save.quests[quest.id];
  if (!s || s.status !== 'active') return null;
  const step = quest.steps[s.step];
  return { index: s.step, text: step.text, got: s.got.length, need: step.targets.length };
}

export const activeQuests = (save: SaveData, quests = QUESTS): Quest[] => quests.filter((q) => questStatus(save, q) === 'active');

/** Steps the quest past anything already done (a station stamped, a part walked to, a mini-game played or a film seen before the quest came to it). */
function settle(save: SaveData, quest: Quest, out: QuestUpdate[]): void {
  const s = save.quests[quest.id];
  while (s.status === 'active') {
    const step = quest.steps[s.step];
    for (const t of step.targets) {
      // a mini-game with a score has been played: its visit is `mini-` and the game's id
      const did = step.kind === 'station' ? !!save.stamps[t] : step.kind === 'visit' && (t.startsWith('mini-') ? !!save.scores[t.slice(5)] : save.seen.includes(t) || save.halls.includes(t));
      if (did && !s.got.includes(t)) s.got.push(t);
    }
    if (s.got.length < step.targets.length) return;
    s.got = [];
    if (s.step + 1 >= quest.steps.length) {
      s.status = 'done';
      out.push({ kind: 'done', quest });
    } else {
      s.step += 1;
      out.push({ kind: 'step', quest, step: s.step });
    }
  }
}

export function startQuest(save: SaveData, quest: Quest): QuestUpdate[] {
  if (questStatus(save, quest) !== 'available') return [];
  save.quests[quest.id] = { status: 'active', step: 0, got: [] };
  const out: QuestUpdate[] = [{ kind: 'started', quest }];
  settle(save, quest, out);
  return out;
}

/** Tell every active quest that something happened. */
export function applyEvent(save: SaveData, ev: GameEvent, quests = QUESTS): QuestUpdate[] {
  const out: QuestUpdate[] = [];
  for (const quest of quests) {
    const s = save.quests[quest.id];
    if (!s || s.status !== 'active') continue;
    const step = quest.steps[s.step];
    if (step.kind !== ev.kind || !step.targets.includes(ev.id) || s.got.includes(ev.id)) continue;
    s.got.push(ev.id);
    if (s.got.length < step.targets.length) out.push({ kind: 'progress', quest, got: s.got.length, need: step.targets.length });
    settle(save, quest, out);
  }
  return out;
}

/** What a character says when the player talks to them, and what that does to the quests. */
export function talkTo(save: SaveData, characterId: string, idle: string[], quests = QUESTS): { lines: string[]; updates: QuestUpdate[] } {
  const updates = applyEvent(save, { kind: 'talk', id: characterId }, quests);
  const finished = updates.find((u) => u.kind === 'done' && u.quest.giver === characterId);
  if (finished) return { lines: finished.quest.thanks, updates };
  const mine = quests.filter((q) => q.giver === characterId);
  const active = mine.find((q) => questStatus(save, q) === 'active');
  if (active) return { lines: active.reminder, updates };
  const next = mine.find((q) => questStatus(save, q) === 'available');
  if (next) return { lines: next.offer, updates: [...updates, ...startQuest(save, next)] };
  return { lines: idle, updates };
}
