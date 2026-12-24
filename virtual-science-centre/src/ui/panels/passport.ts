// Passport (Tab): level and XP, the stamps by part of the museum, the quest log by character, the badges and
// the mini-games. Everything is read from the data, so a station, character, quest or badge added there shows
// up here: nothing in this file names one.
import { BADGES, CHARACTERS, LEVELS, MINIGAMES, QUESTS, XP, type MiniGame, type Quest } from '../../game/data';
import { currentStep, questStatus } from '../../game/quests';
import { levelFor } from '../../game/xp';
import type { SaveData } from '../../progress/store';
import type { Station } from '../../stations/types';
import { fill, h, icon } from '../dom';
import { PARTS, partAt, partOf, tintOf, type Part } from '../places';
import type { UiShell } from '../shell';
import type { UiDeps } from '../types';
import './account.css';
import { medalLine, medalTokens } from './boards';
import './panels.css';
import { ICON, heading, initialOf, svg } from './parts';

/** the groups of stamps the student has unfolded; the part they stand in is added each time the passport opens */
const unfolded = new Set<string>();
/** the characters whose quests the student has opened (true) or folded away (false); the rest are open while a quest of theirs is under way */
const opened = new Map<string, boolean>();

/** "Physics · Turning effects of forces" from the station's first syllabus entry. */
export function syllabusTag(station: Station): string {
  const s = station.syllabus[0];
  const topic = s.note ? s.note.split(':')[0].trim() : `Topic ${s.topic}`;
  return `${s.subject} · ${topic}`;
}

let stampCount = 0;

/** A round ink stamp, a little uneven as if pressed by hand. */
function inkStamp(station: Station): SVGElement {
  const id = `vsc-stamp-${++stampCount}`;
  const words = `SCIENCE CENTRE • ${partOf(station.hall).name.toUpperCase()} • `;
  // the same station always gets the same slight turn
  const turn = ((station.id.length * 7) % 17) - 8;
  return svg(
    'svg',
    { viewBox: '0 0 120 120', class: 'vsc-stamp is-inked', role: 'img', 'aria-label': 'Stamped' },
    svg(
      'defs',
      {},
      svg('path', { id: `${id}-ring`, d: 'M60 60m-41 0a41 41 0 1 1 82 0a41 41 0 1 1-82 0' }),
      svg(
        'filter',
        { id: `${id}-ink`, x: '-5%', y: '-5%', width: '110%', height: '110%' },
        svg('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.85, numOctaves: 2, seed: station.id.length, result: 'grain' }),
        svg('feColorMatrix', { in: 'grain', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 2.05', result: 'mask' }),
        svg('feComposite', { in: 'SourceGraphic', in2: 'mask', operator: 'in' }),
      ),
    ),
    svg(
      'g',
      { filter: `url(#${id}-ink)`, transform: `rotate(${turn} 60 60)`, fill: 'none', stroke: 'currentColor' },
      svg('circle', { cx: 60, cy: 60, r: 55, 'stroke-width': 3.5 }),
      svg('circle', { cx: 60, cy: 60, r: 36.5, 'stroke-width': 1.5 }),
      svg('text', { class: 'vsc-stamp-words', fill: 'currentColor', stroke: 'none' }, svg('textPath', { href: `#${id}-ring`, textLength: 254, lengthAdjust: 'spacing' }, words)),
      svg('path', { d: 'M45 61l10.5 10.5 21-23', 'stroke-width': 7.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    ),
  );
}

/** The place a stamp will go, with the station's number in it. */
function emptyStamp(station: Station): SVGElement {
  return svg(
    'svg',
    { viewBox: '0 0 120 120', class: 'vsc-stamp is-empty', role: 'img', 'aria-label': 'Not stamped yet' },
    svg('circle', { cx: 60, cy: 60, r: 54, fill: 'none', stroke: 'currentColor', 'stroke-width': 3, 'stroke-dasharray': '8 8' }),
    svg('text', { x: 60, y: 62, class: 'vsc-stamp-number', 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: 'currentColor' }, String(station.number)),
  );
}

/** "Physics" or "Physics, Chemistry": every subject the station's syllabus entries name, once each. */
export const subjectsOf = (station: Station): string[] => [...new Set(station.syllabus.map((s) => s.subject))];

function stampCard(station: Station, save: SaveData): HTMLElement {
  const got = save.stamps[station.id];
  const checks = station.checks.length;
  return h(
    'li',
    { class: `vsc-stamp-card${got ? ' is-got' : ''}`, attrs: { 'data-test': `stamp-${station.id}`, 'data-stamped': got ? 'yes' : 'no' } },
    got ? inkStamp(station) : emptyStamp(station),
    h(
      'div',
      { class: 'vsc-stamp-text' },
      h('span', { class: 'vsc-eyebrow vsc-num', text: `Station ${station.number}` }),
      h('strong', { text: station.title }),
      h('span', { class: 'vsc-stamp-tags' }, ...subjectsOf(station).map((subject) => h('span', { class: 'vsc-chip is-cyan', text: subject }))),
      got
        ? h('span', { class: 'vsc-stamp-state is-got vsc-num' }, icon(ICON.tick, 14), h('span', { text: `Stamped · ${got.firstTry} of ${checks} ${checks === 1 ? 'check' : 'checks'} right first time` }))
        : h('span', { class: 'vsc-stamp-state', text: 'Not stamped yet. Find its glowing ring.' }),
    ),
  );
}

/** One part of the museum: its name in its colour, how many of its stations are stamped, and the stations when unfolded. */
function stampGroup(part: Part, stations: Station[], save: SaveData): HTMLElement {
  const got = stations.filter((s) => save.stamps[s.id]).length;
  const bar = h('span', { class: 'vsc-bar', attrs: { 'aria-hidden': 'true' } });
  bar.style.setProperty('--value', String(got / stations.length));
  const group = h(
    'details',
    { class: `vsc-stamp-group${got === stations.length ? ' is-full' : ''}`, attrs: { open: unfolded.has(part.id), 'data-test': `stamps-${part.id}`, 'data-got': got, 'data-of': stations.length } },
    h('summary', {}, h('span', { class: 'vsc-group-name vsc-display', text: part.name }), bar, h('span', { class: 'vsc-chip vsc-num', attrs: { 'data-test': `stamps-count-${part.id}` }, text: `${got} of ${stations.length}` })),
    h('ul', { class: 'vsc-stamp-list' }, ...stations.map((s) => stampCard(s, save))),
  );
  group.addEventListener('toggle', () => {
    if (group.open) unfolded.add(part.id);
    else unfolded.delete(part.id);
  });
  return tintOf(group, part);
}

/** A character who gives quests, with the part of the museum they stand in. */
interface Giver {
  id: string;
  name: string;
  role: string;
  where: string;
}

function questCard(q: Quest, save: SaveData, giver: Giver): HTMLElement {
  const status = questStatus(save, q);
  const attrs = { 'data-test': `quest-${q.id}`, 'data-status': status };
  if (status === 'done')
    return h('li', { class: 'vsc-quest is-done', attrs }, h('span', { class: 'vsc-quest-mark' }, icon(ICON.tick, 18)), h('div', {}, h('strong', { text: q.title }), h('span', { class: 'vsc-muted', text: 'Finished' })), h('span', { class: 'vsc-chip is-gold vsc-num', text: `+${q.xp ?? XP.quest} XP` }));
  if (status === 'available')
    return h('li', { class: 'vsc-quest is-new', attrs }, h('span', { class: 'vsc-quest-mark' }, icon(ICON.speech, 18)), h('div', {}, h('strong', { text: `${giver.name} has a job for you` }), h('span', { class: 'vsc-muted', text: `Talk to ${giver.name} at the ${giver.where} to start it.` })));

  const now = currentStep(save, q);
  const steps = q.steps.map((step, i) => {
    const state = !now || i < now.index ? 'done' : i === now.index ? 'now' : 'later';
    const count = state === 'now' && now && now.need > 1 ? ` (${now.got} of ${now.need})` : '';
    return h('li', { class: `is-${state}`, attrs: state === 'now' ? { 'aria-current': 'step' } : {} }, h('span', { class: 'vsc-step-dot' }, state === 'done' ? icon(ICON.tick, 14) : null), h('span', { class: 'vsc-num', text: step.text + count }));
  });
  return h(
    'li',
    { class: 'vsc-quest is-active', attrs },
    h('div', { class: 'vsc-quest-main' }, h('span', { class: 'vsc-eyebrow', text: 'In progress' }), h('strong', { class: 'vsc-quest-title', text: q.title }), h('p', { class: 'vsc-muted', text: q.summary }), h('ol', { class: 'vsc-steps' }, ...steps)),
  );
}

const QUEST_ORDER = { active: 0, available: 1, done: 2, locked: 3 } as const;

/** One character's quests, which fold away: those in progress in full, finished ones as a line each, and those still to open as one line. */
function giverGroup(giver: Giver, quests: Quest[], save: SaveData): HTMLElement {
  const sorted = [...quests].sort((a, b) => QUEST_ORDER[questStatus(save, a)] - QUEST_ORDER[questStatus(save, b)]);
  const open = sorted.filter((q) => questStatus(save, q) !== 'locked');
  const locked = sorted.filter((q) => questStatus(save, q) === 'locked');
  const done = quests.filter((q) => questStatus(save, q) === 'done').length;
  const active = quests.some((q) => questStatus(save, q) === 'active');
  const waiting = quests.some((q) => questStatus(save, q) === 'available');
  const first = locked.length ? QUESTS.find((x) => x.id === locked[0].requires) : undefined;
  const more = locked.length
    ? h(
        'li',
        { class: 'vsc-quest is-locked', attrs: { 'data-test': `quest-locked-${giver.id}`, 'data-status': 'locked', 'data-quests': locked.map((q) => q.id).join(' ') } },
        h('span', { class: 'vsc-quest-mark' }, icon(ICON.lock, 18)),
        h('div', {}, h('strong', { class: 'vsc-num', text: locked.length === 1 ? 'One more job to come' : `${locked.length} more jobs to come` }), h('span', { class: 'vsc-muted', text: first ? `Finish “${first.title}” first.` : 'It opens later.' })),
      )
    : null;
  const group = h(
    'details',
    { attrs: { open: opened.get(giver.id) ?? active } },
    h(
      'summary',
      { class: 'vsc-giver-head', on: { click: () => opened.set(giver.id, !group.open) } },
      h('span', { class: 'vsc-giver-token', attrs: { 'aria-hidden': 'true' }, text: initialOf(giver.name) }),
      h('div', { class: 'vsc-giver-text' }, h('strong', { text: giver.name }), h('span', { class: 'vsc-muted', text: `${giver.role} · ${giver.where}` })),
      active ? h('span', { class: 'vsc-chip is-cyan', text: 'In progress' }) : waiting ? h('span', { class: 'vsc-chip is-gold', text: 'New job' }) : null,
      h('span', { class: 'vsc-chip vsc-num', text: `${done} of ${quests.length}` }),
    ),
    h('ul', { class: 'vsc-quest-list' }, ...open.map((q) => questCard(q, save, giver)), more),
  );
  return h('li', { class: 'vsc-giver', attrs: { 'data-test': `giver-${giver.id}` } }, group);
}

function badgeCard(id: string, title: string, text: string, earned: boolean): HTMLElement {
  return h(
    'li',
    { class: `vsc-badge${earned ? ' is-earned' : ''}`, attrs: { 'data-test': `badge-${id}`, 'data-earned': earned ? 'yes' : 'no' } },
    h('span', { class: 'vsc-badge-token' }, icon(earned ? ICON.star : ICON.lock, 22)),
    h('div', {}, h('strong', { text: title }), h('span', { class: 'vsc-muted', text }), h('span', { class: 'vsc-badge-state', text: earned ? 'Earned' : 'Not yet earned' })),
  );
}

/** A mini-game with the personal best and the medals it has earned. */
function gameCard(game: MiniGame, save: SaveData, stations: Station[]): HTMLElement {
  const best = save.scores[game.id] ?? 0;
  const open = game.open || !!save.stamps[game.requires];
  const station = stations.find((s) => s.id === game.requires);
  return h(
    'li',
    { class: `vsc-badge${best ? ' is-earned' : ''}`, attrs: { 'data-test': `game-${game.id}`, 'data-best': best } },
    h('span', { class: 'vsc-badge-token' }, icon(best || open ? ICON.star : ICON.lock, 22)),
    h(
      'div',
      {},
      h('strong', { text: game.title }),
      h('span', { class: 'vsc-muted vsc-num', text: best ? `Best: ${best} ${best === 1 ? 'point' : 'points'}` : open ? 'Not played yet. Find its challenge post.' : `Stamp “${station?.title ?? 'its station'}” to open this game.` }),
      h('span', { class: 'vsc-muted vsc-num', text: medalLine(game) }),
      medalTokens(game, best),
    ),
  );
}

export function register(shell: UiShell, { game, store }: UiDeps): void {
  shell.register('passport', {
    title: 'Passport',
    wide: true,
    render(body) {
      // only stations whose exhibit stands in this world, in the order of their numbers
      const stations = game.stations;
      const groups = PARTS.map((part) => ({ part, stations: stations.filter((s) => s.hall === part.id).sort((a, b) => a.number - b.number) })).filter((g) => g.stations.length);
      // characters this world has built, with where they stand; a character nobody can walk up to is left out
      const givers: Giver[] = CHARACTERS.flatMap((c) => {
        const spot = game.anchors.find((a) => a.kind === 'npc' && a.id === c.id);
        return spot ? [{ id: c.id, name: c.name, role: c.role, where: partOf(spot.hall).name }] : [];
      });
      const quests = QUESTS.filter((q) => givers.some((g) => g.id === q.giver));
      const here = partAt(game.player.position.x, game.player.position.z);
      unfolded.add(groups.some((g) => g.part.id === here.id) ? here.id : (groups[0]?.part.id ?? here.id));

      /** A row of buttons under the level that jump to each section: the passport is long once the halls fill up. */
      const jump = (label: string, count: string, section: string, test: string) =>
        h(
          'button',
          {
            class: 'vsc-pass-jump',
            attrs: { type: 'button', 'data-test': test },
            on: {
              click: () => body.querySelector(`.${section}`)?.scrollIntoView({ block: 'start', behavior: game.reducedMotion ? 'auto' : 'smooth' }),
            },
          },
          h('span', { text: label }),
          h('b', { class: 'vsc-num', text: count }),
        );

      const draw = (save: SaveData): void => {
        const level = levelFor(save.xp);
        const nextTitle = level.next === null ? null : LEVELS[level.level]?.title;
        const stamped = stations.filter((s) => save.stamps[s.id]).length;
        const questsDone = quests.filter((q) => questStatus(save, q) === 'done').length;
        const badgesGot = BADGES.filter((b) => save.badges.includes(b.id)).length;
        const gamesPlayed = MINIGAMES.filter((g) => save.scores[g.id]).length;
        // characters with something in progress first, then those with a job to give, then the rest, as the data lists them
        const rank = (g: Giver): number => Math.min(3, ...quests.filter((q) => q.giver === g.id).map((q) => QUEST_ORDER[questStatus(save, q)]));
        const order = [...givers].filter((g) => quests.some((q) => q.giver === g.id)).sort((a, b) => rank(a) - rank(b));
        const bar = h('div', { class: 'vsc-bar', attrs: { role: 'progressbar', 'aria-label': 'XP towards the next level', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(level.progress * 100) } });
        bar.style.setProperty('--value', String(level.progress));
        const top = body.scrollTop;
        fill(
          body,
          h(
            'div',
            { class: 'vsc-pass' },
            h(
              'header',
              { class: 'vsc-pass-level' },
              h('div', { class: 'vsc-pass-rank vsc-num', attrs: { 'aria-hidden': 'true' }, text: String(level.level) }),
              h(
                'div',
                { class: 'vsc-pass-level-text' },
                h('span', { class: 'vsc-eyebrow vsc-num', text: `Level ${level.level}` }),
                h('strong', { class: 'vsc-display vsc-pass-title', attrs: { 'data-test': 'passport-level' }, text: level.title }),
                bar,
                h('span', { class: 'vsc-muted vsc-num', attrs: { 'data-test': 'passport-xp' }, text: level.next === null ? `${save.xp} XP · top level reached` : `${save.xp} XP · ${level.next - save.xp} XP to ${nextTitle}` }),
              ),
            ),
            h(
              'nav',
              { class: 'vsc-pass-jumps', attrs: { 'aria-label': 'Sections of the passport' } },
              jump('Stamps', `${stamped} of ${stations.length}`, 'vsc-pass-stamps', 'pass-jump-stamps'),
              jump('Quests', `${questsDone} of ${quests.length}`, 'vsc-pass-quests', 'pass-jump-quests'),
              jump('Badges', `${badgesGot} of ${BADGES.length}`, 'vsc-pass-badges', 'pass-jump-badges'),
              MINIGAMES.length ? jump('Mini-games', `${gamesPlayed} of ${MINIGAMES.length}`, 'vsc-pass-games', 'pass-jump-games') : null,
            ),
            h(
              'section',
              { class: 'vsc-pass-stamps', attrs: { 'aria-label': 'Stamps' } },
              heading('Stamps', `${stamped} of ${stations.length}`),
              h('div', { class: 'vsc-stamp-groups' }, ...groups.map((g) => stampGroup(g.part, g.stations, save))),
            ),
            h('section', { class: 'vsc-pass-quests', attrs: { 'aria-label': 'Quests' } }, heading('Quests', `${questsDone} of ${quests.length}`), h('ul', { class: 'vsc-giver-list' }, ...order.map((g) => giverGroup(g, quests.filter((q) => q.giver === g.id), save)))),
            h(
              'div',
              { class: 'vsc-pass-side' },
              h(
                'section',
                { class: 'vsc-pass-badges', attrs: { 'aria-label': 'Badges' } },
                heading('Badges', `${badgesGot} of ${BADGES.length}`),
                h('ul', { class: 'vsc-badge-list' }, ...BADGES.map((b) => badgeCard(b.id, b.title, b.text, save.badges.includes(b.id)))),
              ),
              MINIGAMES.length
                ? h(
                    'section',
                    { class: 'vsc-pass-games', attrs: { 'aria-label': 'Mini-games' } },
                    heading('Mini-games', `${gamesPlayed} of ${MINIGAMES.length} played`),
                    h('ul', { class: 'vsc-badge-list' }, ...MINIGAMES.map((g) => gameCard(g, save, stations))),
                  )
                : null,
            ),
          ),
        );
        // a redraw after a save keeps the place the student had scrolled to
        body.scrollTop = top;
      };
      draw(store.data);
      return store.subscribe(draw);
    },
  });
}
