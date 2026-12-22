// Sign in with a class code (section 19 of the brief): a short wizard, one question at a time.
// A player is a class code, a nickname the centre makes up and a four-digit PIN. Nothing else is ever typed:
// no name, no email address, no free text.
import { CLASS_CODE_LENGTH, PIN_LENGTH, canonicalClassCode, isPin } from '../../../shared/rules';
import type { Fail, Player } from '../../account/types';
import { SAVE_KEY } from '../../progress/store';
import { fill, h, icon } from '../dom';
import type { UiShell } from '../shell';
import type { UiDeps } from '../types';
import './account.css';
import './panels.css';
import { ICON, button } from './parts';

/** Icon outlines used by the sign-in, leaderboard and teacher panels. */
export const ACCT_ICON = {
  signin: 'M10 4h9v16h-9M4 12h10M10.5 8.5L14 12l-3.5 3.5',
  signout: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9',
  back: 'M19 12H5M11 6l-6 6 6 6',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6',
  podium: 'M4 20v-7h5v7M9.5 20V6h5v14M15 20v-9h5v9',
  plus: 'M12 5v14M5 12h14',
  people: 'M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM3.5 19a5.5 5.5 0 0 1 11 0M16 6.5a2.5 2.5 0 1 1 0 5M17 14.2a5 5 0 0 1 3.5 4.8',
  cloudOff: 'M7 18a4 4 0 0 1-.6-7.95A6 6 0 0 1 17.7 9.1 4.5 4.5 0 0 1 17.5 18zM4 4l16 16',
} as const;

/** What went wrong, in words a 12-year-old can act on. */
export function say(f: Fail): string {
  switch (f.error) {
    case 'offline':
      return 'The class service did not answer. Check the internet and try again.';
    case 'no-class':
      return 'No class has that code. Check it with your teacher.';
    case 'no-player':
      return 'That nickname is not in this class any more.';
    case 'bad-nickname':
      return 'Pick one of the nicknames shown.';
    case 'taken':
      return 'Someone has just taken that nickname. Pick another one.';
    case 'bad-pin':
      return `A PIN is ${PIN_LENGTH === 4 ? 'four' : PIN_LENGTH} digits.`;
    case 'wrong-pin': {
      const n = f.triesLeft ?? 0;
      return `That PIN is not right. ${n === 1 ? 'You have 1 try left.' : `You have ${n} tries left.`}`;
    }
    case 'locked':
      return waitText(f.waitSeconds ?? 60);
    case 'class-full':
      return 'This class is full. Tell your teacher.';
    case 'signed-out':
      return 'You have been signed out. Sign in again.';
    case 'bad-passphrase':
      return f.triesLeft === undefined ? 'That passphrase is not right.' : `That passphrase is not right. ${f.triesLeft === 1 ? '1 try left.' : `${f.triesLeft} tries left.`}`;
    case 'no-teacher':
      return 'No teacher passphrase has been set yet.';
    case 'too-many':
      return 'There are too many classes. Delete one you no longer use.';
    default:
      return 'That did not work. Try again.';
  }
}

export const waitText = (seconds: number): string => `Too many wrong tries. Wait ${seconds} ${seconds === 1 ? 'second' : 'seconds'}, then try again.`;

/**
 * Counts a wait down in `el` and keeps `btn` switched off until it ends. Returns a function that stops it.
 */
export function countdown(el: HTMLElement, btn: HTMLButtonElement, seconds: number, done?: () => void): () => void {
  const end = Date.now() + seconds * 1000;
  btn.disabled = true;
  const tick = (): void => {
    const left = Math.ceil((end - Date.now()) / 1000);
    if (left <= 0) {
      stop();
      btn.disabled = false;
      el.hidden = true;
      el.textContent = '';
      done?.();
      return;
    }
    el.hidden = false;
    el.textContent = waitText(left);
  };
  const timer = window.setInterval(tick, 250);
  const stop = (): void => window.clearInterval(timer);
  tick();
  return stop;
}

/** A PIN box: digits only, shown as dots, and never offered to a password manager. */
export function pinField(test: string, label: string, onEnter: () => void, autofocus = false): HTMLInputElement {
  const el = h('input', {
    class: 'vsc-input vsc-acct-pin',
    attrs: { type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: PIN_LENGTH, autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': label, 'data-test': test, autofocus, 'data-lpignore': 'true', 'data-1p-ignore': 'true' },
    on: {
      input: () => {
        const digits = el.value.replace(/\D/g, '').slice(0, PIN_LENGTH);
        if (digits !== el.value) el.value = digits;
      },
      keydown: (e) => {
        if (e.key === 'Enter') onEnter();
      },
    },
  });
  return el;
}

/** The error line of a form: hidden while empty, read out when it changes. */
export function errorLine(test: string): { el: HTMLElement; set(text: string): void } {
  const el = h('p', { class: 'vsc-acct-error', attrs: { role: 'alert', 'data-test': test, hidden: true } });
  return {
    el,
    set(text) {
      el.textContent = text;
      el.hidden = !text;
    },
  };
}

const hasProgress = (d: { xp: number; stamps: object; quests: object }): boolean => d.xp > 0 || Object.keys(d.stamps).length > 0 || Object.keys(d.quests).length > 0;

export function register(shell: UiShell, { account, store }: UiDeps): void {
  shell.register('account', {
    title: 'Sign in',
    render(body) {
      let alive = true;
      let busy = false;
      let stopWait: (() => void) | null = null;
      /** redraw the current step when the service comes back or goes away */
      let onState: (() => void) | null = null;
      const root = h('div', { class: 'vsc-acct' });
      body.append(root);

      /** one request at a time; the buttons step back while it runs */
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

      interface Frame {
        step?: string;
        title: string;
        lead?: string;
        back?: () => void;
        /** more quiet choices for the foot of the step, beside Back */
        foot?: Node[];
      }
      function frame(f: Frame, ...children: (Node | null | false)[]): void {
        stopWait?.();
        stopWait = null;
        onState = null;
        fill(
          root,
          f.step ? h('p', { class: 'vsc-eyebrow vsc-num', text: f.step }) : null,
          h('h3', { class: 'vsc-display vsc-acct-q', attrs: { 'data-test': 'acct-title' }, text: f.title }),
          f.lead ? h('p', { class: 'vsc-acct-lead', text: f.lead }) : null,
          ...children,
          f.back || f.foot ? h('div', { class: 'vsc-acct-foot' }, f.back ? button('Back', { kind: 'quiet', small: true, icon: ACCT_ICON.back, test: 'acct-back', on: f.back }) : null, ...(f.foot ?? [])) : null,
        );
        root.querySelector<HTMLElement>('[autofocus]')?.focus({ preventScroll: true });
      }

      /* ---------------- the service is not there (yet) */
      function stepWaiting(): void {
        frame({ title: 'Looking for the class service…' }, h('p', { class: 'vsc-muted', text: 'This takes a moment.' }));
        onState = begin;
      }
      function stepOff(): void {
        const err = errorLine('acct-error');
        frame(
          { title: 'The class service cannot be reached', lead: 'You can keep playing as a guest and sign in later. What you do as a guest comes with you.' },
          err.el,
          h(
            'div',
            { class: 'vsc-acct-actions' },
            button('Try again', {
              kind: 'primary',
              icon: ACCT_ICON.refresh,
              test: 'acct-retry',
              autofocus: true,
              on: async () => {
                await run(account.retry());
                if (!alive) return;
                if (account.state.mode === 'off') err.set('Still no answer. Check the internet and try again.');
                else begin();
              },
            }),
            button('Play as a guest', { test: 'acct-guest', on: () => shell.close() }),
          ),
        );
        onState = () => account.state.mode !== 'off' && begin();
      }

      /* ---------------- already signed in */
      function stepSignedIn(p: Player): void {
        frame(
          { title: `You are ${p.nickname}` },
          youCard(p),
          h(
            'div',
            { class: 'vsc-acct-actions' },
            button('Carry on', { kind: 'primary', icon: ICON.play, test: 'acct-done', autofocus: true, on: () => shell.close() }),
            button('Sign out', {
              icon: ACCT_ICON.signout,
              test: 'acct-signout',
              on: async () => {
                await run(account.signOut());
                if (alive) stepCode();
              },
            }),
          ),
        );
      }

      const youCard = (p: Player): HTMLElement =>
        h('div', { class: 'vsc-acct-you', attrs: { 'data-test': 'acct-you' } }, h('span', { class: 'vsc-acct-you-token' }, icon(ICON.person, 30)), h('div', {}, h('strong', { class: 'vsc-display', text: p.nickname }), h('span', { class: 'vsc-muted vsc-num', text: `Class ${p.classCode}` })));

      /* ---------------- 1: the class code */
      function stepCode(message = ''): void {
        const err = errorLine('acct-error');
        const device = account.state.mode === 'device';
        const input = h('input', {
          class: 'vsc-input vsc-acct-code',
          attrs: { type: 'text', maxlength: CLASS_CODE_LENGTH + 2, autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Class code', 'data-test': 'acct-code', autofocus: true, value: account.state.remembered?.classCode ?? '' },
          on: {
            input: () => {
              const tidy = input.value.toUpperCase().replace(/[^A-Z0-9 -]/g, '');
              if (tidy !== input.value) input.value = tidy;
              err.set('');
            },
            keydown: (e) => {
              if (e.key === 'Enter') void go();
            },
          },
        });
        const go = async (): Promise<void> => {
          const code = canonicalClassCode(input.value);
          if (!code) {
            err.set(`A class code has ${CLASS_CODE_LENGTH === 6 ? 'six' : CLASS_CODE_LENGTH} letters and numbers. Check it with your teacher.`);
            input.focus();
            return;
          }
          const r = await run(account.checkClass(code));
          if (!r) return;
          if (!r.ok) {
            if (r.error === 'offline' && account.state.mode === 'off') return stepOff();
            err.set(say(r));
            input.focus();
            input.select();
            return;
          }
          if (r.value.players.length) stepWho(r.value.classCode, r.value.players);
          else stepNew(r.value.classCode, []);
        };
        frame(
          {
            step: 'Step 1 of 3',
            title: 'What is your class code?',
            lead: 'Your teacher gives you the code. It has six letters and numbers.',
            foot: [button('I am a teacher', { kind: 'quiet', small: true, icon: ACCT_ICON.people, test: 'acct-teacher', on: () => shell.open('teacher') })],
          },
          h('div', { class: 'vsc-acct-field' }, input, button('Next', { kind: 'primary', icon: ICON.arrow, test: 'acct-code-go', on: () => void go() })),
          err.el,
          h('p', {
            class: 'vsc-acct-note',
            attrs: { 'data-test': 'acct-where' },
            text: device ? (account.state.keeps ? 'On this copy of the centre, classes are kept on this device only.' : 'On this copy of the centre, classes last only until this page is closed.') : 'Your progress follows your class code and nickname to any device.',
          }),
        );
        err.set(message);
        if (input.value) input.select();
      }

      /* ---------------- 2: who are you */
      function stepWho(classCode: string, players: string[]): void {
        const last = account.state.remembered;
        const mine = last && last.classCode === classCode && players.includes(last.nickname) ? last.nickname : null;
        const names = [...players].sort((a, b) => a.localeCompare(b));
        if (mine) names.unshift(...names.splice(names.indexOf(mine), 1));
        frame(
          { step: 'Step 2 of 3', title: 'Who are you?', lead: `Class ${classCode}. Tap your nickname, or start as a new player.`, back: () => stepCode() },
          h('div', { class: 'vsc-acct-actions' }, button('I am new here', { icon: ACCT_ICON.plus, test: 'acct-new', on: () => stepNew(classCode, players) })),
          h(
            'ul',
            { class: 'vsc-acct-nicks', attrs: { 'aria-label': 'Nicknames in this class' } },
            ...names.map((nick, i) =>
              h(
                'li',
                {},
                h(
                  'button',
                  { class: `vsc-acct-nick${nick === mine ? ' is-last' : ''}`, attrs: { type: 'button', 'data-test': 'acct-nick', 'data-nick': nick, autofocus: i === 0 }, on: { click: () => stepPin(classCode, nick, players) } },
                  h('span', { text: nick }),
                  nick === mine ? h('small', { text: 'Last time on this device' }) : null,
                ),
              ),
            ),
          ),
        );
      }

      /* ---------------- 3a: a new player picks a nickname */
      function stepNew(classCode: string, players: string[], message = ''): void {
        const err = errorLine('acct-error');
        const list = h('ul', { class: 'vsc-acct-nicks is-new', attrs: { 'aria-label': 'Nicknames to choose from', 'aria-live': 'polite' } });
        const load = async (): Promise<void> => {
          const r = await run(account.nicknames(classCode));
          if (!r) return;
          if (!r.ok) {
            err.set(say(r));
            return;
          }
          err.set('');
          fill(
            list,
            ...r.value.map((nick) => h('li', {}, h('button', { class: 'vsc-acct-nick', attrs: { type: 'button', 'data-test': 'acct-nick', 'data-nick': nick }, on: { click: () => stepNewPin(classCode, nick, players) } }, h('span', { text: nick })))),
          );
          list.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
        };
        frame(
          {
            step: 'Step 2 of 3',
            title: 'Pick a nickname',
            lead: 'The centre makes up the nicknames, so nobody needs their real name.',
            back: () => (players.length ? stepWho(classCode, players) : stepCode()),
            foot: [button('Show three more', { small: true, icon: ICON.shuffle, test: 'acct-more', on: () => void load() })],
          },
          list,
          err.el,
        );
        err.set(message);
        void load();
      }

      /* ---------------- 3b: a new player sets a PIN */
      function stepNewPin(classCode: string, nickname: string, players: string[]): void {
        const err = errorLine('acct-error');
        const go = async (): Promise<void> => {
          if (!isPin(pin.value)) {
            err.set('Choose four digits for your PIN.');
            pin.focus();
            return;
          }
          if (pin2.value !== pin.value) {
            err.set('The two PINs are not the same. Type them again.');
            pin2.value = '';
            pin2.focus();
            return;
          }
          const r = await run(account.register(classCode, nickname, pin.value));
          if (!r) return;
          if (r.ok) return stepDone(r.value, true);
          if (r.error === 'taken' || r.error === 'bad-nickname') return stepNew(classCode, players, say(r));
          err.set(say(r));
        };
        const pin = pinField('acct-pin', 'Choose a PIN of four digits', () => pin2.focus(), true);
        const pin2 = pinField('acct-pin2', 'Type the same PIN again', () => void go());
        frame(
          { step: 'Step 3 of 3', title: `Choose a PIN, ${nickname}`, lead: 'A PIN is four digits that only you know. Do not use your birthday.', back: () => stepNew(classCode, players) },
          h(
            'div',
            { class: 'vsc-acct-pins' },
            h('label', { class: 'vsc-acct-pinrow' }, h('span', { text: 'Your PIN' }), pin),
            h('label', { class: 'vsc-acct-pinrow' }, h('span', { text: 'Same PIN again' }), pin2),
            button('Make my player', { kind: 'primary', icon: ICON.tick, test: 'acct-pin-go', on: () => void go() }),
          ),
          err.el,
          h('p', {
            class: 'vsc-acct-note',
            text: `Remember your nickname and your PIN. You need both to sign in next time.${store.slot === SAVE_KEY && hasProgress(store.data) ? ' What you have done as a guest comes with you.' : ''}`,
          }),
        );
      }

      /* ---------------- 3c: a returning player types the PIN */
      function stepPin(classCode: string, nickname: string, players: string[]): void {
        const err = errorLine('acct-error');
        const wait = h('p', { class: 'vsc-acct-error vsc-num', attrs: { role: 'status', 'data-test': 'acct-wait', hidden: true } });
        const lock = (seconds: number): void => {
          err.set('');
          pin.value = '';
          stopWait?.();
          stopWait = countdown(wait, goBtn, seconds, () => pin.focus());
        };
        const go = async (): Promise<void> => {
          if (goBtn.disabled) return;
          if (!isPin(pin.value)) {
            err.set('Your PIN has four digits.');
            pin.focus();
            return;
          }
          const r = await run(account.signIn(classCode, nickname, pin.value));
          if (!r) return;
          if (r.ok) return stepDone(r.value, false);
          if (r.error === 'locked') return lock(r.waitSeconds ?? 60);
          if (r.error === 'no-player') return stepCode(say(r));
          err.set(say(r));
          pin.value = '';
          pin.focus();
        };
        const pin = pinField('acct-pin', 'Your PIN', () => void go(), true);
        const goBtn = button('Sign in', { kind: 'primary', icon: ACCT_ICON.signin, test: 'acct-pin-go', on: () => void go() });
        frame(
          { step: 'Step 3 of 3', title: `Hello again, ${nickname}`, lead: 'Type your PIN.', back: () => stepWho(classCode, players) },
          h('div', { class: 'vsc-acct-field' }, pin, goBtn),
          err.el,
          wait,
          h('p', { class: 'vsc-acct-note', text: 'Forgot your PIN? Ask your teacher to reset it.' }),
        );
      }

      /* ---------------- done */
      function stepDone(p: Player, isNew: boolean): void {
        const device = account.state.mode === 'device';
        frame(
          { title: `You are ${p.nickname}` },
          youCard(p),
          h('p', {
            class: 'vsc-acct-lead',
            attrs: { 'data-test': 'acct-done-text' },
            text: isNew
              ? `Remember your nickname and keep your PIN secret. ${device ? 'Your class is kept on this device, so use this device next time.' : 'Next time, sign in on any device with your class code, nickname and PIN.'}`
              : 'Your stamps, quests and scores are back.',
          }),
          h('div', { class: 'vsc-acct-actions' }, button(isNew ? 'Start exploring' : 'Carry on exploring', { kind: 'primary', icon: ICON.play, test: 'acct-done', autofocus: true, on: () => shell.close() })),
        );
      }

      function begin(): void {
        const s = account.state;
        if (!s.ready) stepWaiting();
        else if (s.player) stepSignedIn(s.player);
        else if (s.mode === 'off') stepOff();
        else stepCode();
      }
      begin();
      const off = account.subscribe(() => onState?.());

      return () => {
        alive = false;
        stopWait?.();
        off();
      };
    },
  });
}
