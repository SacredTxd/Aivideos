// Passport (Tab): level and XP, one stamp for every station, the quest log and the badges.
import { BADGES, CHARACTERS, LEVELS, MINIGAMES, QUESTS, XP, type MiniGame, type Quest } from '../../game/data';
import { currentStep, questStatus } from '../../game/quests';
import { levelFor } from '../../game/xp';
import type { SaveData } from '../../progress/store';
import { loadStations } from '../../stations/registry';
import type { Station } from '../../stations/types';
import { fill, h, icon } from '../dom';
import type { UiShell } from '../shell';
import type { UiDeps } from '../types';
import './account.css';
import { medalLine, medalTokens } from './boards';
import './panels.css';
import { ICON, heading, svg } from './parts';

const HALL_NAME: Record<Station['hall'], string> = { campus: 'Campus', plane: 'Aviation hangar', rocket: 'Launch pad', ocean: 'Deep sea dock' };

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
  const words = `SCIENCE CENTRE • ${HALL_NAME[station.hall].toUpperCase()} • `;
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

function emptyStamp(): SVGElement {
  return svg('svg', { viewBox: '0 0 120 120', class: 'vsc-stamp is-empty', role: 'img', 'aria-label': 'Not stamped yet' }, svg('circle', { cx: 60, cy: 60, r: 54, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.5, 'stroke-dasharray': '7 7' }));
}

function stampCard(station: Station, save: SaveData): HTMLElement {
  const got = save.stamps[station.id];
  const checks = station.checks.length;
  return h(
    'li',
    { class: `vsc-stamp-card${got ? ' is-got' : ''}`, attrs: { 'data-test': `stamp-${station.id}`, 'data-stamped': got ? 'yes' : 'no' } },
    got ? inkStamp(station) : emptyStamp(),
    h(
      'div',
      { class: 'vsc-stamp-text' },
      h('span', { class: 'vsc-eyebrow', text: HALL_NAME[station.hall] }),
      h('strong', { text: station.title }),
      h('span', { class: 'vsc-chip is-cyan', text: syllabusTag(station) }),
      got ? h('span', { class: 'vsc-muted vsc-num', text: `${got.firstTry} of ${checks} ${checks === 1 ? 'check' : 'checks'} right first time` }) : h('span', { class: 'vsc-muted', text: 'Find its glowing ring to earn this stamp.' }),
    ),
  );
}

const giverName = (q: Quest): string => CHARACTERS.find((c) => c.id === q.giver)?.name ?? 'someone';
const giverRole = (q: Quest): string => CHARACTERS.find((c) => c.id === q.giver)?.role.toLowerCase() ?? '';

function questCard(q: Quest, save: SaveData): HTMLElement {
  const status = questStatus(save, q);
  const attrs = { 'data-test': `quest-${q.id}`, 'data-status': status };
  if (status === 'done')
    return h('li', { class: 'vsc-quest is-done', attrs }, h('span', { class: 'vsc-quest-mark' }, icon(ICON.tick, 18)), h('div', {}, h('strong', { text: q.title }), h('span', { class: 'vsc-muted', text: `Finished for ${giverName(q)}` })), h('span', { class: 'vsc-chip is-gold vsc-num', text: `+${q.xp ?? XP.quest} XP` }));
  if (status === 'locked') {
    const first = QUESTS.find((x) => x.id === q.requires);
    return h('li', { class: 'vsc-quest is-locked', attrs }, h('span', { class: 'vsc-quest-mark' }, icon(ICON.lock, 18)), h('div', {}, h('strong', { text: 'More to come' }), h('span', { class: 'vsc-muted', text: first ? `Finish “${first.title}” and ${giverName(q)} will have another job for you.` : 'Another quest opens later.' })));
  }
  if (status === 'available')
    return h('li', { class: 'vsc-quest is-new', attrs }, h('span', { class: 'vsc-quest-mark' }, icon(ICON.speech, 18)), h('div', {}, h('strong', { text: `${giverName(q)} has a job for you` }), h('span', { class: 'vsc-muted', text: `Talk to ${giverName(q)}, the ${giverRole(q)}, to start it.` })));

  const now = currentStep(save, q);
  const steps = q.steps.map((step, i) => {
    const state = !now || i < now.index ? 'done' : i === now.index ? 'now' : 'later';
    const count = state === 'now' && now && now.need > 1 ? ` (${now.got} of ${now.need})` : '';
    return h('li', { class: `is-${state}`, attrs: state === 'now' ? { 'aria-current': 'step' } : {} }, h('span', { class: 'vsc-step-dot' }, state === 'done' ? icon(ICON.tick, 14) : null), h('span', { class: 'vsc-num', text: step.text + count }));
  });
  return h(
    'li',
    { class: 'vsc-quest is-active', attrs },
    h('div', { class: 'vsc-quest-main' }, h('span', { class: 'vsc-eyebrow', text: `From ${giverName(q)}` }), h('strong', { class: 'vsc-quest-title', text: q.title }), h('p', { class: 'vsc-muted', text: q.summary }), h('ol', { class: 'vsc-steps' }, ...steps)),
  );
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
  const open = !!save.stamps[game.requires];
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

export function register(shell: UiShell, { store }: UiDeps): void {
  const stations = loadStations();
  const order = { active: 0, available: 1, locked: 2, done: 3 } as const;

  shell.register('passport', {
    title: 'Passport',
    wide: true,
    render(body) {
      const draw = (save: SaveData): void => {
        const level = levelFor(save.xp);
        const nextTitle = level.next === null ? null : LEVELS[level.level]?.title;
        const stamped = stations.filter((s) => save.stamps[s.id]).length;
        const quests = [...QUESTS].sort((a, b) => order[questStatus(save, a)] - order[questStatus(save, b)]);
        const questsDone = QUESTS.filter((q) => questStatus(save, q) === 'done').length;
        const bar = h('div', { class: 'vsc-bar', attrs: { role: 'progressbar', 'aria-label': 'XP towards the next level', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(level.progress * 100) } });
        bar.style.setProperty('--value', String(level.progress));
        fill(
          body,
          h(
            'div',
            { class: `vsc-pass${MINIGAMES.length ? ' has-games' : ''}` },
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
            h('section', { class: 'vsc-pass-stamps', attrs: { 'aria-label': 'Stamps' } }, heading('Stamps', `${stamped} of ${stations.length}`), h('ul', { class: 'vsc-stamp-list' }, ...stations.map((s) => stampCard(s, save)))),
            h('section', { class: 'vsc-pass-quests', attrs: { 'aria-label': 'Quests' } }, heading('Quests', `${questsDone} of ${QUESTS.length}`), h('ul', { class: 'vsc-quest-list' }, ...quests.map((q) => questCard(q, save)))),
            h(
              'section',
              { class: 'vsc-pass-badges', attrs: { 'aria-label': 'Badges' } },
              heading('Badges', `${BADGES.filter((b) => save.badges.includes(b.id)).length} of ${BADGES.length}`),
              h('ul', { class: 'vsc-badge-list' }, ...BADGES.map((b) => badgeCard(b.id, b.title, b.text, save.badges.includes(b.id)))),
            ),
            MINIGAMES.length
              ? h(
                  'section',
                  { class: 'vsc-pass-games', attrs: { 'aria-label': 'Mini-games' } },
                  heading('Mini-games', `${MINIGAMES.filter((g) => save.scores[g.id]).length} of ${MINIGAMES.length} played`),
                  h('ul', { class: 'vsc-badge-list' }, ...MINIGAMES.map((g) => gameCard(g, save, stations))),
                )
              : null,
          ),
        );
      };
      draw(store.data);
      return store.subscribe(draw);
    },
  });
}
