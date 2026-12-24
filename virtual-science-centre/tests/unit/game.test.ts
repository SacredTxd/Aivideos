import { describe, expect, it } from 'vitest';
import { awardBadges } from '../../src/game/badges';
import { BADGES, CHARACTERS, HALL_DATA, LEVELS, QUESTS, VISITS, XP } from '../../src/game/data';
import { applyEvent, currentStep, questStatus, startQuest } from '../../src/game/quests';
import { completeStation, report, talk } from '../../src/game/rules';
import { levelFor } from '../../src/game/xp';
import { emptySave } from '../../src/progress/store';
import { loadStations } from '../../src/stations/registry';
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
    const stations = new Set(loadStations().map((s) => s.id));
    const people = new Set(CHARACTERS.map((c) => c.id));
    const herbs = new Set<string>([...LAYOUT.herbs, ...LAYOUT.kitchen].map((h) => h.id));
    const gates = new Set<string>(LAYOUT.halls.map((g) => g.id));
    // a 'visit' step names a hall, or something a hall reports with host.did (a ride, a dive, a find on the reef)
    const pool = { station: stations, talk: people, find: herbs, visit: new Set([...gates, ...VISITS]) };
    for (const q of QUESTS) {
      expect(people.has(q.giver), q.id).toBe(true);
      if (q.requires) expect(QUESTS.some((x) => x.id === q.requires), q.id).toBe(true);
      if (q.badge) expect(BADGES.some((b) => b.id === q.badge), q.id).toBe(true);
      for (const step of q.steps) for (const t of step.targets) expect(pool[step.kind].has(t), `${q.id}: ${t}`).toBe(true);
    }
    // the campus characters stand at spots in the campus layout; each hall places its own
    const inHalls = new Set(HALL_DATA.flatMap((h) => h.characters.map((c) => c.id)));
    for (const c of CHARACTERS) if (!inHalls.has(c.id)) expect(LAYOUT.npcs.some((n) => n.id === c.id), c.id).toBe(true);
    expect(new Set(CHARACTERS.map((c) => c.id)).size).toBe(CHARACTERS.length);
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
    for (const b of BADGES) for (const id of b.stations ?? []) expect(stations.has(id), `${b.id}: ${id}`).toBe(true);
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
    // with the herbs found, Mr Rahim offers the next job at his benches
    expect(talk(save, 'gardener').lines).toEqual(quest('garden-benches').offer);
  });
  it('a ride taken before its quest is offered starts the quest and counts', () => {
    const rides = QUESTS.find((q) => q.id === 'fair-rides')!;
    const save = emptySave();
    expect(questStatus(save, rides)).toBe('available');
    const first = report(save, { kind: 'visit', id: 'fair-coaster' });
    expect(first.some((r) => r.kind === 'quest-started' && r.quest.id === 'fair-rides')).toBe(true);
    expect(currentStep(save, rides)).toMatchObject({ index: 0, got: 1, need: 2 });
    // the same ride again adds nothing; the other ride finishes the step
    expect(report(save, { kind: 'visit', id: 'fair-coaster' })).toEqual([]);
    report(save, { kind: 'visit', id: 'fair-drop-tower' });
    expect(currentStep(save, rides)).toMatchObject({ index: 1 });
    // its giver then thanks the student straight away
    const said = talk(save, rides.giver);
    expect(said.lines).toEqual(rides.thanks);
    expect(questStatus(save, rides)).toBe('done');
  });

  it('a find on a dive does not start a quest that is still locked, and walking into a hall starts none', () => {
    const reef = QUESTS.find((q) => q.id === 'ocean-reef')!;
    const save = emptySave();
    expect(questStatus(save, reef)).toBe('locked');
    expect(report(save, { kind: 'visit', id: 'ocean-swim' })).toEqual([]);
    expect(questStatus(save, reef)).toBe('locked');
    expect(report(save, { kind: 'visit', id: 'plane' })).toEqual([]);
    expect(Object.keys(save.quests)).toEqual([]);
  });

  it('remembers a film that was seen while its quest was still locked, and a job done before its turn', () => {
    const save = emptySave();
    // the third film first: its quest cannot be given yet
    expect(report(save, { kind: 'visit', id: 'film-humans' })).toEqual([]);
    expect(questStatus(save, quest('dome-long-walk'))).toBe('locked');
    expect(save.seen).toEqual(['film-humans']);
    // seeing it again is no news
    expect(report(save, { kind: 'visit', id: 'film-humans' })).toEqual([]);
    expect(save.seen).toEqual(['film-humans']);
    save.quests[quest('dome-long-walk').requires!] = { status: 'done', step: 1, got: [] };
    startQuest(save, quest('dome-long-walk'));
    expect(quest('dome-long-walk').steps[currentStep(save, quest('dome-long-walk'))!.index].kind).toBe('talk');
    // the dentist's jobs, in another order than the list has them
    startQuest(save, quest('body-open-wide'));
    for (const id of ['dental-fill', 'dental-seal', 'dental-check']) report(save, { kind: 'visit', id });
    expect(currentStep(save, quest('body-open-wide'))!.index).toBe(1);
    report(save, { kind: 'visit', id: 'dental-scale' });
    expect(currentStep(save, quest('body-open-wide'))!.text).toContain('Open the clinic');
  });

  it('does not send a student back to a part of the museum they have walked to already', () => {
    const save = emptySave();
    const south = quest('south');
    save.quests[south.requires!] = { status: 'done', step: 1, got: [] };
    save.halls.push('dome', 'beach');
    startQuest(save, south);
    expect(currentStep(save, south)).toMatchObject({ index: 0, got: 2, need: 6 });
    for (const id of ['aqua', 'hotel', 'camp', 'sky']) report(save, { kind: 'visit', id });
    expect(currentStep(save, south)!.index).toBe(1);
  });

  it('gives the Explorer badge only when every part of the museum has been walked to', () => {
    const giver = QUESTS.find((q) => q.badge === 'explorer')!;
    const line: string[] = [];
    for (let q = giver as (typeof QUESTS)[number] | undefined; q; q = QUESTS.find((x) => x.id === q!.requires)) for (const s of q.steps) if (s.kind === 'visit') line.push(...s.targets);
    // everybody comes in through the first two, and Kai sends the student to the third in passing
    expect([...line, 'gate', 'main', 'tcm'].sort()).toEqual(LAYOUT.halls.map((h) => h.id).sort());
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
    for (const g of LAYOUT.halls) report(save, { kind: 'visit', id: g.id });
    talk(save, 'guide');
    talk(save, 'gardener');
    for (const h of LAYOUT.herbs) report(save, { kind: 'find', id: h.id });
    talk(save, 'gardener');
    expect(['balance', 'tour', 'herbs'].every((id) => questStatus(save, quest(id)) === 'done')).toBe(true);
    expect(save.xp).toBe(XP.stamp + 2 * XP.firstTryCheck + 3 * XP.quest);
    expect(save.badges.sort()).toEqual(['first-stamp', 'green-fingers', 'pathfinder']);
  });
});
