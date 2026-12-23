// Leaderboards (section 18 of the brief): one board for total XP and one for each mini-game, for the player's
// own class only and showing nicknames only. A guest sees personal bests instead.
import { medalsFor } from '../../../shared/progress';
import type { Board } from '../../../shared/protocol';
import { MINIGAMES, type Medal, type MiniGame } from '../../game/data';
import { levelFor } from '../../game/xp';
import { fill, h, icon } from '../dom';
import type { UiShell } from '../shell';
import { play } from '../sound';
import type { UiDeps } from '../types';
import { ACCT_ICON, say } from './account';
import './account.css';
import './panels.css';
import { ICON, button, heading } from './parts';

const MEDALS: Medal[] = ['bronze', 'silver', 'gold'];
const MEDAL_NAME: Record<Medal, string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' };
/** how many rows a board shows before the player's own */
const TOP = 10;

/** Three medal tokens for a mini-game: filled when the score has earned them. */
export function medalTokens(game: MiniGame, score: number): HTMLElement {
  const got = medalsFor(game, score);
  const words = got.length ? `${got.map((m) => MEDAL_NAME[m]).join(', ')} ${got.length === 1 ? 'medal' : 'medals'} earned` : 'No medal yet';
  return h(
    'span',
    { class: 'vsc-medals', attrs: { role: 'img', 'aria-label': words, title: words, 'data-test': 'medals', 'data-medals': got.join(' ') } },
    ...MEDALS.map((m) => h('i', { class: `vsc-medal is-${m}${got.includes(m) ? ' is-got' : ''}`, attrs: { title: `${MEDAL_NAME[m]}: ${game.medals[m]} points` } })),
  );
}

/** "Bronze 30 · Silver 75 · Gold 120" */
export const medalLine = (game: MiniGame): string => MEDALS.map((m) => `${MEDAL_NAME[m]} ${game.medals[m]}`).join(' · ');

const points = (n: number): string => `${n} ${n === 1 ? 'point' : 'points'}`;

export function register(shell: UiShell, { account, store }: UiDeps): void {
  let lastTab = 'xp';

  shell.register('boards', {
    title: 'Leaderboards',
    render(body) {
      let alive = true;
      let asked = 0;
      const root = h('div', { class: 'vsc-boards' });
      body.append(root);

      /* ---------------- a guest: personal bests */
      function drawGuest(): void {
        const d = store.data;
        const off = account.state.mode === 'off' || !account.state.ready;
        const signin = button('Sign in to see your class', { kind: 'primary', icon: ACCT_ICON.signin, test: 'boards-signin', autofocus: true, on: () => shell.open('account') });
        signin.disabled = off;
        fill(
          root,
          h('p', { class: 'vsc-acct-lead', attrs: { 'data-test': 'boards-guest' }, text: 'You are playing as a guest, so these are your own best scores. Class leaderboards need a class code.' }),
          heading('Your personal bests'),
          h(
            'ul',
            { class: 'vsc-board-list is-bests' },
            h('li', { class: 'vsc-board-row', attrs: { 'data-test': 'boards-xp' } }, h('span', { class: 'vsc-board-rank' }, icon(ICON.star, 18)), h('span', { class: 'vsc-board-name' }, h('strong', { text: 'Total XP' }), h('small', { text: levelFor(d.xp).title })), h('b', { class: 'vsc-num', text: `${d.xp} XP` })),
            ...MINIGAMES.map((g) => {
              const best = d.scores[g.id] ?? 0;
              return h(
                'li',
                { class: 'vsc-board-row', attrs: { 'data-test': 'boards-best', 'data-board': g.id, 'data-score': best } },
                h('span', { class: 'vsc-board-rank' }, icon(ACCT_ICON.podium, 18)),
                h('span', { class: 'vsc-board-name' }, h('strong', { text: g.title }), h('small', { text: best ? medalLine(g) : g.blurb })),
                // no empty medals beside a game not played: its line says what the game is, and on a phone it needs the width
                best ? medalTokens(g, best) : null,
                h('b', { class: 'vsc-num', text: best ? points(best) : 'Not played yet' }),
              );
            }),
          ),
          h('div', { class: 'vsc-acct-actions' }, signin),
          off ? h('p', { class: 'vsc-acct-note', text: 'The class service cannot be reached just now.' }) : null,
        );
      }

      /* ---------------- signed in: the class boards */
      function drawClass(): void {
        const me = account.state.player!;
        const tabs = [{ id: 'xp', label: 'Total XP' }, ...MINIGAMES.map((g) => ({ id: g.id, label: g.title }))];
        if (!tabs.some((t) => t.id === lastTab)) lastTab = 'xp';
        const tabRow = h('div', { class: 'vsc-seg vsc-boards-tabs', attrs: { role: 'group', 'aria-label': 'Which leaderboard' } });
        const about = h('div', { class: 'vsc-board-about' });
        const list = h('div', { class: 'vsc-board-body', attrs: { 'aria-live': 'polite', 'data-test': 'boards-body' } });
        const refresh = button('Refresh', { small: true, icon: ACCT_ICON.refresh, test: 'boards-refresh', on: () => void load() });

        const show = (b: Board): void => {
          const game = MINIGAMES.find((g) => g.id === b.board);
          if (!b.rows.length) {
            fill(list, h('p', { class: 'vsc-board-empty', attrs: { 'data-test': 'boards-empty' }, text: 'No scores yet. Be the first.' }));
            return;
          }
          const mine = b.rows.findIndex((r) => r.nickname === me.nickname);
          const row = (i: number): HTMLElement => {
            const r = b.rows[i];
            // players level on score share a place
            const place = b.rows.findIndex((x) => x.score === r.score) + 1;
            const isMe = i === mine;
            return h(
              'li',
              { class: `vsc-board-row${isMe ? ' is-me' : ''}${place <= 3 ? ` is-top${place}` : ''}`, attrs: { 'data-test': 'boards-row', 'data-nick': r.nickname, 'data-me': isMe ? '1' : undefined, 'data-rank': place } },
              h('span', { class: 'vsc-board-rank vsc-num', text: String(place) }),
              h('span', { class: 'vsc-board-name' }, h('strong', { text: r.nickname }), isMe ? h('span', { class: 'vsc-chip is-gold', text: 'you' }) : null),
              game ? medalTokens(game, r.score) : null,
              h('b', { class: 'vsc-num', text: game ? points(r.score) : `${r.score} XP` }),
            );
          };
          const shown = b.rows.slice(0, TOP).map((_, i) => row(i));
          fill(
            list,
            h('ol', { class: 'vsc-board-list' }, ...shown, mine >= TOP ? h('li', { class: 'vsc-board-gap', attrs: { 'aria-hidden': 'true' }, text: '···' }) : null, mine >= TOP ? row(mine) : null),
            mine < 0 ? h('p', { class: 'vsc-acct-note', attrs: { 'data-test': 'boards-unranked' }, text: game ? 'You are not on this board yet. Play the game to get a score.' : 'You are not on this board yet. Earn some XP to join it.' }) : null,
          );
        };

        async function load(): Promise<void> {
          const id = lastTab;
          const n = ++asked;
          const game = MINIGAMES.find((g) => g.id === id);
          const best = game ? (store.data.scores[game.id] ?? 0) : 0;
          fill(
            about,
            game
              ? h('p', {}, h('strong', { text: `${game.blurb} ` }), h('span', { class: 'vsc-muted vsc-num', text: `${medalLine(game)}. ${best ? `Your best: ${points(best)}.` : 'Stamp the station first, then find the challenge post beside it.'}` }))
              : h('p', {}, h('strong', { text: 'XP from stations, quests and mini-games. ' }), h('span', { class: 'vsc-muted vsc-num', text: `You have ${store.data.xp} XP.` })),
          );
          fill(list, h('p', { class: 'vsc-board-empty', attrs: { 'data-test': 'boards-loading' }, text: 'Loading the board…' }));
          refresh.disabled = true;
          const r = await account.board(id);
          if (!alive || n !== asked) return;
          refresh.disabled = false;
          if (r.ok) return show(r.value);
          if (r.error === 'signed-out' && !account.state.player) return draw();
          fill(list, h('p', { class: 'vsc-acct-error', attrs: { role: 'alert', 'data-test': 'boards-error' }, text: `Could not load the board. ${say(r)}` }), h('div', { class: 'vsc-acct-actions' }, button('Try again', { small: true, icon: ACCT_ICON.refresh, test: 'boards-retry', on: () => void load() })));
        }

        for (const t of tabs) {
          const b = h('button', {
            text: t.label,
            attrs: { type: 'button', 'aria-pressed': String(t.id === lastTab), 'data-test': 'boards-tab', 'data-board': t.id },
            on: {
              click: () => {
                if (lastTab === t.id) return;
                lastTab = t.id;
                for (const x of tabRow.children) x.setAttribute('aria-pressed', String(x === b));
                play('click');
                void load();
              },
            },
          });
          tabRow.append(b);
        }
        fill(
          root,
          h('div', { class: 'vsc-board-head' }, h('p', { attrs: { 'data-test': 'boards-class' } }, h('strong', { class: 'vsc-num', text: `Class ${me.classCode}` }), h('span', { class: 'vsc-muted', text: ' · your class only, nicknames only' })), refresh),
          tabRow,
          about,
          list,
        );
        void load();
      }

      let signedIn: string | null | undefined;
      function draw(): void {
        const p = account.state.player;
        signedIn = p ? `${p.classCode}|${p.nickname}` : null;
        if (p) drawClass();
        else drawGuest();
      }
      draw();
      // a sign-in or sign-out while the panel is open changes what it shows
      const off = account.subscribe((s) => {
        const now = s.player ? `${s.player.classCode}|${s.player.nickname}` : null;
        if (now !== signedIn || !s.player) draw();
      });
      return () => {
        alive = false;
        off();
      };
    },
  });
}
