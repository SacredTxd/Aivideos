// The teacher page (section 19 of the brief): make classes, see each nickname's stamps and scores, reset a
// forgotten PIN, remove a player, or delete a class with all its data. It sits behind a passphrase, which is
// held only while this panel is open and never stored. No student names appear anywhere: nicknames only.
import type { TeacherPlayer } from '../../../shared/protocol';
import { CLASS_CODE_LENGTH } from '../../../shared/rules';
import type { ClassSummary, Fail } from '../../account/types';
import { MINIGAMES } from '../../game/data';
import { loadStations } from '../../stations/registry';
import type { Station } from '../../stations/types';
import { fill, h } from '../dom';
import type { UiShell } from '../shell';
import type { UiDeps } from '../types';
import { ACCT_ICON, countdown, errorLine, say } from './account';
import './account.css';
import './panels.css';
import { ICON, button, heading } from './parts';

const HALL_NAME: Record<Station['hall'], string> = { campus: 'Campus', plane: 'Aviation hangar', rocket: 'Launch pad', ocean: 'Deep sea dock' };
const MIN_PASSPHRASE = 6;

const day = (ms: number): string => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dayTime = (ms: number): string => new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

function passField(test: string, label: string, onEnter: () => void, autofocus = false): HTMLInputElement {
  return h('input', {
    class: 'vsc-input vsc-teach-pass',
    attrs: { type: 'password', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: 200, 'aria-label': label, 'data-test': test, autofocus },
    on: {
      keydown: (e) => {
        if (e.key === 'Enter') onEnter();
      },
    },
  });
}

export function register(shell: UiShell, { account }: UiDeps): void {
  const stations = loadStations();
  const halls = (Object.keys(HALL_NAME) as Station['hall'][]).map((hall) => ({ hall, ids: stations.filter((s) => s.hall === hall).map((s) => s.id) })).filter((x) => x.ids.length);

  shell.register('teacher', {
    title: 'Teacher page',
    wide: true,
    render(body) {
      let alive = true;
      let busy = false;
      /** held in memory while the panel is open, sent with each request, never stored */
      let passphrase = '';
      let stopWait: (() => void) | null = null;
      const root = h('div', { class: 'vsc-teach' });
      body.append(root);

      async function run<T>(p: Promise<T>): Promise<T | null> {
        if (busy) return null;
        busy = true;
        root.classList.add('is-busy');
        try {
          const r = await p;
          return alive ? r : null;
        } finally {
          busy = false;
          root.classList.remove('is-busy');
        }
      }
      function put(...children: (Node | null | false)[]): void {
        stopWait?.();
        stopWait = null;
        fill(root, ...children);
        root.querySelector<HTMLElement>('[autofocus]')?.focus({ preventScroll: true });
      }
      /** a request was refused because of the passphrase: ask for it again */
      const lostAccess = (f: Fail): boolean => {
        if (f.error !== 'bad-passphrase' && f.error !== 'locked' && f.error !== 'no-teacher') return false;
        passphrase = '';
        stepPass(f);
        return true;
      };

      const stored = (): HTMLElement =>
        h(
          'p',
          { class: 'vsc-acct-note', attrs: { 'data-test': 'teach-stored' } },
          'What is kept for each player: the class code, a nickname made up by the centre, a scrambled copy of the PIN, progress (stamps, quests, XP, badges and the character’s look), mini-game scores and the time of the last save. No names, email addresses or anything else about a student.',
        );
      const where = (): string =>
        account.state.mode === 'device'
          ? account.state.keeps
            ? 'On this copy of the centre, classes are kept on this device only. Students sign in on this same device and browser.'
            : 'On this copy of the centre, classes last only until this page is closed.'
          : 'Classes are kept by the centre’s class service, so students can sign in from any device.';

      /* ---------------- no service */
      function stepUnavailable(): void {
        put(
          h('h3', { class: 'vsc-display vsc-acct-q', text: 'The class service cannot be reached' }),
          h('p', { class: 'vsc-acct-lead', attrs: { 'data-test': 'teach-unavailable' }, text: 'Classes cannot be opened just now. Check the internet and try again. Students can still play as guests.' }),
          h(
            'div',
            { class: 'vsc-acct-actions' },
            button('Try again', {
              kind: 'primary',
              icon: ACCT_ICON.refresh,
              test: 'teach-retry',
              autofocus: true,
              on: async () => {
                await run(account.retry());
                if (alive) void begin();
              },
            }),
          ),
        );
      }

      /* ---------------- first visit: set the passphrase */
      function stepSetup(): void {
        const err = errorLine('teach-error');
        const go = async (): Promise<void> => {
          if (a.value.trim().length < MIN_PASSPHRASE) {
            err.set(`Use at least ${MIN_PASSPHRASE} characters.`);
            a.focus();
            return;
          }
          if (a.value !== b.value) {
            err.set('The two passphrases are not the same.');
            b.focus();
            return;
          }
          const r = await run(account.teacher.setup(a.value));
          if (!r) return;
          if (!r.ok) {
            // someone set one in the meantime
            if (r.error === 'not-allowed') return stepPass();
            err.set(say(r));
            return;
          }
          passphrase = a.value;
          void stepClasses();
        };
        const a = passField('teach-setup-pass', 'Teacher passphrase', () => b.focus(), true);
        const b = passField('teach-setup-pass2', 'The same passphrase again', () => void go());
        put(
          h('h3', { class: 'vsc-display vsc-acct-q', text: 'Set a teacher passphrase' }),
          h('p', { class: 'vsc-acct-lead', text: `This page makes classes and can reset a student’s PIN, so it needs a passphrase that only teachers know. Use at least ${MIN_PASSPHRASE} characters.` }),
          h('div', { class: 'vsc-acct-pins' }, h('label', { class: 'vsc-acct-pinrow' }, h('span', { text: 'Passphrase' }), a), h('label', { class: 'vsc-acct-pinrow' }, h('span', { text: 'Same again' }), b)),
          err.el,
          h('div', { class: 'vsc-acct-actions' }, button('Set the passphrase', { kind: 'primary', icon: ICON.tick, test: 'teach-setup-go', on: () => void go() })),
          h('p', { class: 'vsc-acct-note', attrs: { 'data-test': 'teach-where' }, text: `${where()} There is no way to recover a forgotten passphrase, so keep it somewhere safe.` }),
        );
      }

      /* ---------------- the passphrase */
      function stepPass(refused?: Fail): void {
        const err = errorLine('teach-error');
        const wait = h('p', { class: 'vsc-acct-error vsc-num', attrs: { role: 'status', 'data-test': 'teach-wait', hidden: true } });
        const lock = (seconds: number): void => {
          err.set('');
          input.value = '';
          stopWait?.();
          stopWait = countdown(wait, goBtn, seconds, () => input.focus());
        };
        const go = async (): Promise<void> => {
          if (goBtn.disabled) return;
          if (!input.value) {
            err.set('Type the teacher passphrase.');
            input.focus();
            return;
          }
          const tried = input.value;
          const r = await run(account.teacher.classes(tried));
          if (!r) return;
          if (r.ok) {
            passphrase = tried;
            return drawClasses(r.value);
          }
          if (r.error === 'locked') return lock(r.waitSeconds ?? 60);
          if (r.error === 'no-teacher') return void begin();
          err.set(say(r));
          input.value = '';
          input.focus();
        };
        const input = passField('teach-pass', 'Teacher passphrase', () => void go(), true);
        const goBtn = button('Open', { kind: 'primary', icon: ICON.arrow, test: 'teach-pass-go', on: () => void go() });
        put(
          h('h3', { class: 'vsc-display vsc-acct-q', text: 'Teacher passphrase' }),
          h('p', { class: 'vsc-acct-lead', text: 'This page is for teachers. Students do not need it.' }),
          h('div', { class: 'vsc-acct-field' }, input, goBtn),
          err.el,
          wait,
          h('p', { class: 'vsc-acct-note', attrs: { 'data-test': 'teach-where' }, text: where() }),
        );
        if (refused?.error === 'locked') lock(refused.waitSeconds ?? 60);
        else if (refused) err.set(say(refused));
      }

      /* ---------------- the classes */
      async function stepClasses(note = ''): Promise<void> {
        const r = await run(account.teacher.classes(passphrase));
        if (!r) return;
        if (!r.ok) {
          if (!lostAccess(r)) stepProblem(r, () => void stepClasses());
          return;
        }
        drawClasses(r.value, note);
      }

      function stepProblem(f: Fail, again: () => void): void {
        put(h('p', { class: 'vsc-acct-error', attrs: { role: 'alert', 'data-test': 'teach-error' }, text: say(f) }), h('div', { class: 'vsc-acct-actions' }, button('Try again', { kind: 'primary', icon: ACCT_ICON.refresh, test: 'teach-retry', autofocus: true, on: again })));
      }

      function drawClasses(classes: ClassSummary[], note = ''): void {
        const err = errorLine('teach-error');
        const create = button('Create a class', {
          kind: 'primary',
          icon: ACCT_ICON.plus,
          test: 'teach-create',
          autofocus: true,
          on: async () => {
            const r = await run(account.teacher.create(passphrase));
            if (!r) return;
            if (r.ok) return void stepClass(r.value, true);
            if (!lostAccess(r)) err.set(say(r));
          },
        });
        const list = [...classes].sort((a, b) => b.createdAt - a.createdAt);
        put(
          h('div', { class: 'vsc-teach-head' }, heading('Your classes', String(classes.length)), create),
          note ? h('p', { class: 'vsc-teach-done', attrs: { role: 'status', 'data-test': 'teach-note' }, text: note }) : null,
          err.el,
          list.length
            ? h(
                'ul',
                { class: 'vsc-teach-classes' },
                ...list.map((c) =>
                  h(
                    'li',
                    {},
                    h(
                      'button',
                      { class: 'vsc-teach-class', attrs: { type: 'button', 'data-test': 'teach-class', 'data-code': c.classCode, 'aria-label': `Class ${c.classCode.split('').join(' ')}, ${count(c.players, 'player', 'players')}, made ${day(c.createdAt)}. Open.` }, on: { click: () => void stepClass(c.classCode) } },
                      h('strong', { class: 'vsc-display vsc-teach-code', text: c.classCode }),
                      h('span', { class: 'vsc-num', text: count(c.players, 'player', 'players') }),
                      h('span', { class: 'vsc-muted vsc-num', text: `Made ${day(c.createdAt)}` }),
                    ),
                  ),
                ),
              )
            : h('p', { class: 'vsc-board-empty', attrs: { 'data-test': 'teach-empty' }, text: 'No classes yet. Create one, then give its code to your students.' }),
          h('p', { class: 'vsc-acct-note', attrs: { 'data-test': 'teach-where' }, text: where() }),
          stored(),
        );
      }

      /* ---------------- one class */
      async function stepClass(classCode: string, isNew = false, note = ''): Promise<void> {
        const r = await run(account.teacher.players(passphrase, classCode));
        if (!r) return;
        if (!r.ok) {
          if (lostAccess(r)) return;
          if (r.error === 'no-class') return void stepClasses('That class is no longer there.');
          return stepProblem(r, () => void stepClass(classCode, isNew));
        }
        drawClass(classCode, r.value, isNew, note);
      }

      function playerRow(classCode: string, p: TeacherPlayer, redraw: (note?: string) => void): HTMLElement {
        const act = h('div', { class: 'vsc-teach-act' });
        const idle = (): void =>
          fill(
            act,
            button('Reset PIN', {
              small: true,
              icon: ICON.lock,
              test: 'teach-reset',
              on: async () => {
                const r = await run(account.teacher.resetPin(passphrase, classCode, p.nickname));
                if (!r) return;
                if (!r.ok) {
                  if (!lostAccess(r)) fill(act, h('p', { class: 'vsc-acct-error', attrs: { role: 'alert' }, text: say(r) }));
                  return;
                }
                fill(
                  act,
                  h('p', { class: 'vsc-teach-newpin', attrs: { role: 'status' } }, 'New PIN: ', h('strong', { class: 'vsc-num', attrs: { 'data-test': 'teach-newpin' }, text: r.value }), h('small', { text: 'Tell the student now. It is shown only once.' })),
                  button('Done', { small: true, test: 'teach-newpin-ok', on: idle }),
                );
                act.querySelector<HTMLElement>('button')?.focus();
              },
            }),
            button('Remove', { small: true, test: 'teach-remove', on: ask }),
          );
        const ask = (): void => {
          fill(
            act,
            h('p', { class: 'vsc-reset-warn', attrs: { role: 'alert' }, text: `Remove ${p.nickname} and all their progress? This cannot be undone.` }),
            h(
              'div',
              { class: 'vsc-reset-actions' },
              button('Keep', { small: true, test: 'teach-cancel', on: idle }),
              button('Yes, remove', {
                small: true,
                class: 'is-danger',
                test: 'teach-remove-yes',
                on: async () => {
                  const r = await run(account.teacher.remove(passphrase, classCode, p.nickname));
                  if (!r) return;
                  if (r.ok || r.error === 'no-player') return redraw(`${p.nickname} has been removed.`);
                  if (!lostAccess(r)) fill(act, h('p', { class: 'vsc-acct-error', attrs: { role: 'alert' }, text: say(r) }));
                },
              }),
            ),
          );
          act.querySelector<HTMLElement>('button')?.focus();
        };
        idle();
        const games = MINIGAMES.filter((g) => p.scores[g.id]);
        return h(
          'li',
          { class: 'vsc-teach-player', attrs: { 'data-test': 'teach-player', 'data-nick': p.nickname } },
          h('div', { class: 'vsc-teach-who' }, h('strong', { text: p.nickname }), h('span', { class: 'vsc-muted vsc-num', text: `Last saved ${dayTime(p.savedAt)}` })),
          h(
            'div',
            { class: 'vsc-teach-facts' },
            h('span', { class: 'vsc-chip is-gold vsc-num', attrs: { 'data-test': 'teach-xp' }, text: `${p.xp} XP` }),
            ...halls.map(({ hall, ids }) => {
              const got = ids.filter((id) => p.stamps.includes(id)).length;
              return h('span', { class: `vsc-chip vsc-num${got ? ' is-ok' : ''}`, attrs: { 'data-test': 'teach-stamps', 'data-hall': hall }, text: `${HALL_NAME[hall]}: ${got} of ${count(ids.length, 'stamp', 'stamps')}` });
            }),
            ...games.map((g) => h('span', { class: 'vsc-chip is-cyan vsc-num', attrs: { 'data-test': 'teach-score', 'data-board': g.id }, text: `${g.title}: ${p.scores[g.id]}` })),
          ),
          act,
        );
      }

      function drawClass(classCode: string, players: TeacherPlayer[], isNew: boolean, note = ''): void {
        const redraw = (text = ''): void => void stepClass(classCode, false, text);
        const danger = h('div', { class: 'vsc-reset' });
        const idleDanger = (): void => fill(danger, button('Delete this class and all its data', { small: true, test: 'teach-delete', on: askDelete }));
        const askDelete = (): void => {
          fill(
            danger,
            h('p', { class: 'vsc-reset-warn', attrs: { role: 'alert' }, text: `Delete class ${classCode}, with ${count(players.length, 'player', 'players')} and all their progress? This cannot be undone.` }),
            h(
              'div',
              { class: 'vsc-reset-actions' },
              button('Keep the class', { small: true, test: 'teach-cancel', on: idleDanger }),
              button('Yes, delete it', {
                small: true,
                class: 'is-danger',
                test: 'teach-delete-yes',
                on: async () => {
                  const r = await run(account.teacher.deleteClass(passphrase, classCode));
                  if (!r) return;
                  if (r.ok || r.error === 'no-class') return void stepClasses(`Class ${classCode} and all its data have been deleted.`);
                  if (!lostAccess(r)) fill(danger, h('p', { class: 'vsc-acct-error', attrs: { role: 'alert' }, text: say(r) }));
                },
              }),
            ),
          );
          danger.querySelector<HTMLElement>('button')?.focus();
        };
        idleDanger();
        const list = [...players].sort((a, b) => a.nickname.localeCompare(b.nickname));
        put(
          h(
            'div',
            { class: 'vsc-teach-head' },
            button('All classes', { small: true, kind: 'quiet', icon: ACCT_ICON.back, test: 'teach-back', autofocus: !isNew, on: () => void stepClasses() }),
            button('Refresh', { small: true, icon: ACCT_ICON.refresh, test: 'teach-refresh', on: () => redraw() }),
          ),
          h(
            'div',
            { class: 'vsc-teach-banner' },
            h('span', { class: 'vsc-eyebrow', text: isNew ? 'New class. Its code is' : 'Class code' }),
            h('strong', { class: 'vsc-display vsc-teach-code is-big', attrs: { 'data-test': 'teach-code', 'aria-label': classCode.split('').join(' ') }, text: classCode }),
            h('span', { class: 'vsc-muted', text: `Students choose “Sign in with a class code”, type these ${CLASS_CODE_LENGTH === 6 ? 'six' : CLASS_CODE_LENGTH} characters, pick a nickname and set a PIN.` }),
          ),
          note ? h('p', { class: 'vsc-teach-done', attrs: { role: 'status', 'data-test': 'teach-note' }, text: note }) : null,
          heading('Players', String(players.length)),
          list.length ? h('ul', { class: 'vsc-teach-players' }, ...list.map((p) => playerRow(classCode, p, redraw))) : h('p', { class: 'vsc-board-empty', attrs: { 'data-test': 'teach-empty' }, text: 'Nobody has joined yet.' }),
          heading('Remove the class'),
          danger,
          stored(),
        );
      }

      async function begin(): Promise<void> {
        put(h('p', { class: 'vsc-board-empty', attrs: { 'data-test': 'teach-loading' }, text: 'Opening the teacher page…' }));
        const status = await run(account.teacher.status());
        if (!status) return;
        if (status === 'unavailable') stepUnavailable();
        else if (status === 'needs-setup') stepSetup();
        else stepPass();
      }
      void begin();

      return () => {
        alive = false;
        passphrase = '';
        stopWait?.();
      };
    },
  });
}
