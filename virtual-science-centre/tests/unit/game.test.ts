import { describe, expect, it } from 'vitest';
import { awardBadges } from '../../src/game/badges';
import { BADGES, CHARACTERS, LEVELS, QUESTS, XP } from '../../src/game/data';
import { applyEvent, currentStep, questStatus, startQuest } from '../../src/game/quests';
import { completeStation, report, talk } from '../../src/game/rules';
import { levelFor } from '../../src/game/xp';
import { emptySave } from '../../src/progress/store';
import { campusStations } from '../../src/stations/data/campus';
import { LAYOUT } from '../../src/world/campus/layout';

const quest = (id: string) => QUESTS.find((q) => q.id === id)!;

describe('levels', () => {
  it('start at Visitor and rise with XP', () => {
    expect(levelFor(0)).toMatchObject({ level: 1, title: 'Visitor', next: LEVELS[1].xp, progress: 0 });
    expect(levelFor(LEVELS[1].xp).title).toBe(LEVELS[1].title);
    expect(levelFor(LEVELS[1].xp - 1).level).toBe(1);
  });
  it('stop at the top level', () => {
    const top = levelFor(99999);
    expect(top.level).toBe(LEVELS.length);
    expect(top.next).toBeNull();
    expect(top.progress).toBe(1);
  });
  it('are listed in rising order', () => {
    for (let i = 1; i < LEVELS.length; i++) expect(LEVELS[i].xp).toBeGreaterThan(LEVELS[i - 1].xp);
  });
});

describe('quest data', () => {
  it('points only at things that exist', () => {
    const stations = new Set(campusStations.map((s) => s.id));
    const people = new Set(CHARACTERS.map((c) => c.id));
    const herbs = new Set<string>(LAYOUT.herbs.map((h) => h.id));
    const gates = new Set<string>(LAYOUT.gateways.map((g) => g.id));
    const pool = { station: stations, talk: people, find: herbs, visit: gates };
    for (const q of QUESTS) {
      expect(people.has(q.giver), q.id).toBe(true);
      if (q.requires) expect(QUESTS.some((x) => x.id === q.requires), q.id).toBe(true);
      if (q.badge) expect(BADGES.some((b) => b.id === q.badge), q.id).toBe(true);
      for (const step of q.steps) for (const t of step.targets) expect(pool[step.kind].has(t), `${q.id}: ${t}`).toBe(true);
    }
    for (const c of CHARACTERS) expect(LAYOUT.npcs.some((n) => n.id === c.id), c.id).toBe(true);
  });
});

describe('quests', () => {
  it('unlock in order', () => {
    const save = emptySave();
    expect(questStatus(save, quest('balance'))).toBe('available');
    expect(questStatus(save, quest('tour'))).toBe('locked');
    expect(startQuest(save, quest('tour'))).toEqual([]);
  });
  it('the guide gives a quest, reminds, then thanks and gives the next', () => {
    const save = emptySave();
    const first = talk(save, 'guide');
    expect(first.lines).toEqual(quest('balance').offer);
    expect(first.rewards.map((r) => r.kind)).toEqual(['quest-started']);
    expect(talk(save, 'guide').lines).toEqual(quest('balance').reminder);

    const done = completeStation(save, 'campus-seesaw', 2);
    expect(done.map((r) => r.kind)).toEqual(['stamp', 'xp', 'xp', 'quest-step', 'badge']);
    expect(save.xp).toBe(XP.stamp + 2 * XP.firstTryCheck);
    expect(currentStep(save, quest('balance'))?.text).toContain('Kai');

    const back = talk(save, 'guide');
    expect(back.lines).toEqual(quest('balance').thanks);
    expect(back.rewards.some((r) => r.kind === 'quest-done')).toBe(true);
    expect(save.xp).toBe(XP.stamp + 2 * XP.firstTryCheck + XP.quest);
    expect(questStatus(save, quest('tour'))).toBe('available');
    expect(talk(save, 'guide').lines).toEqual(quest('tour').offer);
  });
  it('counts a station that was stamped before the quest was given', () => {
    const save = emptySave();
    completeStation(save, 'campus-seesaw', 0);
    const r = talk(save, 'guide');
    expect(r.rewards.map((x) => x.kind)).toEqual(['quest-started', 'quest-step']);
    expect(currentStep(save, quest('balance'))?.index).toBe(1);
  });
  it('tracks things found in any order and ignores repeats and strangers', () => {
    const save = emptySave();
    talk(save, 'gardener');
    expect(report(save, { kind: 'find', id: 'mint' })).toMatchObject([{ kind: 'quest-progress', got: 1, need: 5 }]);
    expect(report(save, { kind: 'find', id: 'mint' })).toEqual([]);
    expect(report(save, { kind: 'find', id: 'durian' })).toEqual([]);
    expect(report(save, { kind: 'visit', id: 'mint' })).toEqual([]);
    for (const id of ['pandan', 'lemongrass', 'butterfly-pea']) report(save, { kind: 'find', id });
    const last = report(save, { kind: 'find', id: 'laksa-leaf' });
    expect(last.map((r) => r.kind)).toEqual(['quest-step']);
    const end = talk(save, 'gardener');
    expect(end.lines).toEqual(quest('herbs').thanks);
    expect(end.rewards.map((r) => r.kind)).toEqual(['quest-done', 'xp', 'badge']);
    expect(save.badges).toContain('green-fingers');
    expect(talk(save, 'gardener').lines).toEqual(CHARACTERS.find((c) => c.id === 'gardener')!.idle);
  });
  it('does not count things found before the quest starts', () => {
    const save = emptySave();
    expect(applyEvent(save, { kind: 'find', id: 'mint' })).toEqual([]);
    talk(save, 'gardener');
    expect(currentStep(save, quest('herbs'))).toMatchObject({ got: 0, need: 5 });
  });
});

describe('stamps, XP and badges', () => {
  it('a stamp gives XP once only', () => {
    const save = emptySave();
    const first = completeStation(save, 'campus-seesaw', 1);
    expect(first.map((r) => r.kind)).toEqual(['stamp', 'xp', 'xp', 'badge']);
    expect(save.xp).toBe(XP.stamp + XP.firstTryCheck);
    expect(completeStation(save, 'campus-seesaw', 2)).toEqual([]);
    expect(save.xp).toBe(XP.stamp + XP.firstTryCheck);
    expect(save.stamps['campus-seesaw'].firstTry).toBe(1);
  });
  it('gives no first-time bonus when no check was right first time', () => {
    const save = emptySave();
    expect(completeStation(save, 'campus-seesaw', 0).filter((r) => r.kind === 'xp')).toHaveLength(1);
    expect(save.xp).toBe(XP.stamp);
  });
  it('announces a new level when XP crosses its line', () => {
    const save = emptySave();
    save.xp = LEVELS[1].xp - 1;
    const r = completeStation(save, 'campus-seesaw', 0);
    expect(r.find((x) => x.kind === 'level')).toMatchObject({ title: LEVELS[1].title });
  });
  it('awards each badge once', () => {
    const save = emptySave();
    save.stamps.x = { firstTry: 0 };
    expect(awardBadges(save).map((b) => b.id)).toEqual(['first-stamp']);
    expect(awardBadges(save)).toEqual([]);
  });
  it('finishing the whole slice reaches the totals the data promises', () => {
    const save = emptySave();
    talk(save, 'guide');
    completeStation(save, 'campus-seesaw', 2);
    talk(save, 'guide');
    talk(save, 'guide');
    for (const g of LAYOUT.gateways) report(save, { kind: 'visit', id: g.id });
    talk(save, 'guide');
    talk(save, 'gardener');
    for (const h of LAYOUT.herbs) report(save, { kind: 'find', id: h.id });
    talk(save, 'gardener');
    expect(QUESTS.every((q) => questStatus(save, q) === 'done')).toBe(true);
    expect(save.xp).toBe(XP.stamp + 2 * XP.firstTryCheck + 3 * XP.quest);
    expect(save.badges.sort()).toEqual(['first-stamp', 'green-fingers', 'pathfinder']);
  });
});
