// The ticket machine of the Dome theatre. The student touches a film and then a time on the machine's screen; the machine
// prints the ticket, and the student pulls it out of the slot by hand (a button does the same). The times are fixed and
// come from src/films/programme.ts. A ticket is free, for one show of one day, and stays in the pocket until it is used.
import './tickets.css';
import { drawPoster, drawScene } from '../films/posters';
import { bookable, PROGRAMME, pocket, showing, standing, type Showing, type Ticket } from '../films/programme';
import { clockText } from '../game/clock';
import { fill, h } from '../ui/dom';
import type { Page, PageApi } from './types';

/** how far the ticket has to be pulled before it tears off, as a part of its own height */
const TEAR = 0.45;

export const page: Page = {
  title: 'Dome theatre tickets',
  wide: true,
  render(body, api) {
    const root = h('div', { class: 'dt' });
    fill(body, root);
    const t = pocket.ticket;
    if (t && standing(t, pocket.now()) !== 'over') held(root, api, t);
    else films(root, api, !!t);
  },
};

const button = (text: string, main: boolean, test: string, click: () => void): HTMLButtonElement => h('button', { class: `vsc-btn${main ? ' is-primary' : ''}`, text, attrs: { type: 'button', 'data-test': test }, on: { click } });

function picture(draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, w: number, hh: number, label: string): HTMLCanvasElement {
  const c = h('canvas', { attrs: { width: w, height: hh, role: 'img', 'aria-label': label } });
  draw(c.getContext('2d')!, w, hh);
  return c;
}

/** The first screen: the films with all their times. */
function films(root: HTMLElement, api: PageApi, late: boolean): void {
  const now = pocket.now();
  const left = PROGRAMME.some((s) => s.times.some((t) => bookable(t, now.minutes)));
  fill(
    root,
    h(
      'p',
      { class: 'dt-now' },
      h('span', { text: `It is ${clockText(now.minutes)}. ` }),
      h('span', { class: 'vsc-muted', text: !left ? 'Today’s last show has begun. The first film tomorrow is at 10:30 am.' : late ? 'Your ticket is out of date. Choose another show, it costs nothing.' : 'Touch the time of the show you want. Tickets are free.' }),
    ),
    h('div', { class: 'dt-films' }, ...PROGRAMME.map((s) => film(root, api, s, now.minutes))),
  );
}

function film(root: HTMLElement, api: PageApi, s: Showing, minutes: number): HTMLElement {
  const next = s.times.find((t) => bookable(t, minutes));
  return h(
    'section',
    { class: 'dt-film', attrs: { 'aria-label': s.title } },
    picture((c, w, hh) => drawPoster(s.id, c, w, hh), 420, 630, `Poster of the film ${s.title}`),
    h(
      'div',
      { class: 'dt-times' },
      h('h3', { class: 'vsc-display', text: s.title }),
      h('p', { class: 'vsc-muted', text: s.line }),
      h(
        'div',
        { class: 'dt-grid', attrs: { role: 'group', 'aria-label': `Shows of ${s.title}` } },
        ...s.times.map((t) => {
          const open = bookable(t, minutes);
          return h('button', {
            class: `dt-time vsc-num${t === next ? ' is-next' : ''}`,
            text: clockText(t),
            attrs: { type: 'button', disabled: !open, 'data-test': `ticket-${s.id}-${t}`, 'aria-label': `${clockText(t)}${open ? '' : ', over'}` },
            on: {
              click: () => {
                api.sound('click');
                print(root, api, { film: s.id, time: t, day: pocket.now().day });
              },
            },
          });
        }),
      ),
    ),
  );
}

/** The ticket itself, as printed. */
function paper(t: Ticket): HTMLElement {
  const s = showing(t.film);
  return h(
    'div',
    { class: 'dt-ticket' },
    h('div', { class: 'dt-shot' }, picture((c, w, hh) => drawScene(t.film, c, w, hh), 520, 200, '')),
    h('div', { class: 'dt-print' }, h('small', { text: 'Dome theatre, admit one' }), h('strong', { class: 'vsc-display', text: s.title }), h('span', { class: 'dt-when vsc-num', text: clockText(t.time) }), h('small', { text: `Day ${t.day}, any seat` })),
  );
}

/** The machine prints; the student pulls the ticket out of the slot. */
function print(root: HTMLElement, api: PageApi, t: Ticket): void {
  const ticket = paper(t);
  ticket.classList.add('is-new', 'is-printing');
  ticket.addEventListener('animationend', () => ticket.classList.remove('is-printing'));
  let taken = false;
  const take = (): void => {
    if (taken) return;
    taken = true;
    pocket.ticket = t;
    api.sound('find');
    ticket.style.transform = '';
    ticket.classList.remove('is-new', 'is-held', 'is-printing');
    ticket.classList.add('is-taken');
    setTimeout(() => {
      if (!root.isConnected) return;
      api.close();
      api.note('Your ticket is in your pocket', `${showing(t.film).title}, ${clockText(t.time)}. Go in through the doors of the dome and take any seat.`);
    }, api.reducedMotion ? 60 : 620);
  };
  let from: number | null = null;
  const pull = (y: number): void => {
    const d = Math.max(0, y - from!);
    ticket.style.transform = `translateY(${d}px)`;
    if (d > ticket.offsetHeight * TEAR) take();
  };
  ticket.addEventListener('pointerdown', (e) => {
    if (taken) return;
    from = e.clientY;
    ticket.setPointerCapture(e.pointerId);
    ticket.classList.remove('is-printing');
    ticket.classList.add('is-held');
    e.preventDefault();
  });
  ticket.addEventListener('pointermove', (e) => from !== null && !taken && pull(e.clientY));
  const drop = (): void => {
    from = null;
    if (taken) return;
    ticket.classList.remove('is-held');
    ticket.style.transform = '';
  };
  ticket.addEventListener('pointerup', (e) => {
    if (from !== null && !taken) pull(e.clientY);
    drop();
  });
  ticket.addEventListener('pointercancel', drop);
  api.sound('whoosh');
  fill(
    root,
    h(
      'div',
      { class: 'dt-machine' },
      h('p', { class: 'dt-ask', attrs: { role: 'status' }, text: 'Here is your ticket. Pull it out of the slot.' }),
      h('div', { class: 'dt-slot' }, h('span', { class: 'dt-light' })),
      h('div', { class: 'dt-mouth' }, ticket),
      h('div', { class: 'dt-row' }, button('Take the ticket', true, 'ticket-take', take), button('Another show', false, 'ticket-back', () => films(root, api, false))),
    ),
  );
}

/** With a good ticket in the pocket already, the machine shows it. */
function held(root: HTMLElement, api: PageApi, t: Ticket): void {
  fill(
    root,
    h(
      'div',
      { class: 'dt-machine' },
      h('p', { class: 'dt-ask', text: standing(t, pocket.now()) === 'on' ? 'Your show is about to begin. Go in and take any seat.' : `You have a ticket for the ${clockText(t.time)} show. Take a seat in the dome, and the time until then will pass.` }),
      h('div', { class: 'dt-mouth is-open' }, paper(t)),
      h('div', { class: 'dt-row' }, button('Keep this ticket', true, 'ticket-keep', () => api.close()), button('Change it', false, 'ticket-change', () => films(root, api, false))),
    ),
  );
}
