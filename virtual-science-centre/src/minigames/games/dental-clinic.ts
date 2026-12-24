// Open wide, the dental clinic beside the giant's mouth. The student takes a tool from the tray and works with it on
// a close-up of the patient's teeth: tartar cracks off where the scaler goes, the drill takes the decay out, filling is
// pressed in and hardened. The jobs can be practised without a clock, with every step told; or the clinic opens for
// five minutes of patients, and then the student chooses every tool. The model (dental-clinic.model.ts) holds the
// steps, the points and the patients; the close-up (src/world/body/dental/) draws the teeth and says what a tool did.
import * as THREE from 'three';
import { clamp } from '../../core/math';
import type { SimLabel } from '../../stations/sims/types';
import { fill, h, isTouch } from '../../ui/dom';
import { CLINIC_RIG, cornerShot, type DentalClinic } from '../../world/body/dental';
import { gumLine, JOB } from '../../world/body/dental/arch';
import type { CloseUp } from '../../world/body/dental/closeup';
import { DONE } from '../../world/body/dental/front';
import type { ToolId } from '../../world/body/dental/tools';
import type { MiniControl, MiniFactory, MiniHud } from '../types';
import './dental-clinic.css';
import { faceOf, trayPicture, type Mood } from './dental-clinic.faces';
import { Day, Desk, FILMS, filmOf, HOURS, places, POINTS, RAISED, readFilm, Work, type Asked, type Film } from './dental-clinic.model';
import { FOUND, HAND, JOB_IDS, JOBS, MUMBLES, ON_FILM, SLIPS, STEP_NAMES, TRAY_NAMES, WORDS, type JobId, type Patient, type StepId, type TrayId } from './dental-clinic.text';

type Phase = 'ready' | 'board' | 'card' | 'work' | 'done' | 'quiz' | 'close' | 'over';

/** no line may end inside “X-ray” */
const whole = (text: string): string => text.replace(/X-ray/g, 'X\u2060-\u2060ray');

/** seconds: dark, light again, the look at the finished teeth, and one press of the button */
const [DARK, LIGHT, ADMIRE, PRESS] = [0.24, 0.34, 1.3, 0.4];
/** seconds that the lamp, and the needle, are held */
const [CURE, NUMB] = [2.2, 1.7];
/** the tip stands this many pixels above a finger, so that the finger does not cover it */
const ABOVE = 58;
/** a step is done when this much of it is: the rest is evened out */
const ENOUGH: Partial<Record<StepId, number>> = { scale: 0.999, polish: 0.999, drill: 0.965, gel: 0.94, rinse: 0.96, bond: 0.94, fill1: 0.94, fill2: 0.94, clean: 0.95, seal: 0.94, trim: 0.999 };

export const create: MiniFactory = (ctx, seed) => {
  const rig = ctx.world.rigs[CLINIC_RIG] as DentalClinic;
  const aspect = (): number => ctx.camera.aspect;
  const shot = cornerShot(aspect() < 0.9);
  const desk = new Desk(seed);
  const day = new Day();
  const touch = isTouch();
  let phase: Phase = 'ready';
  let clinic = false;
  let patient: Patient | null = null;
  let work: Work | null = null;
  let ask: Asked | null = null;
  let films: Film[] = [];
  let film = 0;
  /** the ring that the keys move over the X-ray picture */
  let looked = -1;
  let pics: Record<TrayId, string> | null = null;
  let t = 0;
  let stopped = false;
  let flash: MiniHud['flash'] = null;
  let flashFor = 0;
  let fade: { t: number; then: (() => void) | null } | null = null;

  /** the tool in the hand, whether the pointer is down, and for how long the button still presses */
  let held: TrayId | null = null;
  let down = false;
  let auto = 0;
  /** the pointer has to be let go before the tool works again */
  let lift = false;
  /** how far the step is, 0 to 1 */
  let k = 0;
  /** seconds that something was wrong: on the gum, on healthy tooth */
  let harm = 0;
  let calmFor = 0;
  let raised: { t: number; still: number } | null = null;
  let handDone = false;
  let wait = 0;
  let mumble: { text: [string, string]; left: number } | null = null;
  let mumbleAt = 0;
  let mumbled = 0;
  let mood: Mood = 'smile';
  let busy = 0;
  const voices = { tone: ctx.voice('triangle', 700), rush: ctx.voice('noise', 900) };

  const set = (): CloseUp => rig.set!;
  const say = (tone: 'right' | 'wrong', text: string, long = 3): void => {
    flash = { tone, text: whole(text) };
    flashFor = long;
  };

  /* ------------------------------------------------------------------------------------------------- the cards */

  const panel = h('div', { class: 'dc-panel' });
  const face = h('div', { class: 'dc-face' });
  const who = h('strong', { class: 'dc-name' });
  const bubble = h('p', { class: 'dc-bubble', attrs: { hidden: true } });
  const count = h('span', { class: 'dc-count vsc-num', attrs: { 'data-test': 'dental-step' } });
  const list = h('ol', { class: 'dc-steps' });
  // how much of the step is done, for the tooth that is filled or sealed
  const partFill = h('i');
  const partText = h('b', { class: 'vsc-num' });
  const partBar = h('p', { class: 'dc-part', attrs: { hidden: true } }, partText, h('span', {}, partFill));
  const side = h('figure', { class: 'dc-side', attrs: { hidden: true } }, h('div', { class: 'dc-who' }, face, h('div', {}, who, count)), partBar, bubble, list);
  const card = h('div', { class: 'dc-card vsc-card', attrs: { hidden: true } });
  panel.append(side, card);

  const button = (label: string, test: string, run: () => void, cls = 'vsc-btn is-primary'): HTMLButtonElement => h('button', { class: cls, attrs: { type: 'button', 'data-test': test }, on: { click: run } }, h('span', { text: label }));
  const show = (name: string, ...children: (Node | null)[]): void => {
    card.className = `dc-card vsc-card is-${name}`;
    fill(card, ...children);
    card.hidden = false;
    card.scrollTop = 0;
    const first = card.querySelector<HTMLButtonElement>('.is-primary') ?? card.querySelector('button');
    window.setTimeout(() => first?.isConnected && first.focus({ preventScroll: true }), 60);
  };
  const setMood = (m: Mood): void => {
    if (!patient || (m === mood && face.firstChild)) return;
    mood = m;
    fill(face, faceOf(patient.face, m));
  };

  const drawBoard = (): void => {
    phase = 'board';
    side.hidden = true;
    const jobs = JOB_IDS.map((id) =>
      h('button', { class: 'dc-job', attrs: { type: 'button', 'data-test': `dental-${id}` }, on: { click: () => begin(id) } }, h('img', { attrs: { src: pics![id === 'check' ? 'xray' : id === 'scale' ? 'scaler' : id === 'fill' ? 'drill' : 'sealant'], alt: '' } }), h('span', {}, h('b', { text: JOBS[id].name }), h('small', { text: JOBS[id].line }))),
    );
    show('board', h('h2', { class: 'vsc-display', text: WORDS.title }), h('p', { class: 'dc-lead', text: WORDS.practise }), h('div', { class: 'dc-jobs' }, ...jobs), h('div', { class: 'dc-open' }, button(WORDS.open, 'dental-open', () => begin(null)), h('p', { text: WORDS.opens })));
  };
  const drawPatient = (): void => {
    const p = patient!;
    show(
      'patient',
      h('div', { class: 'dc-big' }, faceOf(p.face, 'smile')),
      h('div', { class: 'dc-says' }, h('h2', { class: 'vsc-display', text: p.name }), h('blockquote', { text: `“${p.says}”` }), h('p', { class: 'dc-todo' }, h('span', { text: 'To do' }), h('b', { text: JOBS[p.job].name })), h('p', { class: 'dc-lead', text: clinic ? WORDS.clock : JOBS[p.job].line }), button(WORDS.treat, 'dental-treat', treat)),
    );
  };
  const drawQuiz = (points: number): void => {
    const w = work!;
    const slips = [w.wrong ? `${w.wrong} wrong ${w.wrong === 1 ? 'tool' : 'tools'}` : '', w.slips ? `${w.slips} ${w.slips === 1 ? 'slip' : 'slips'}` : ''].filter(Boolean).join(', ');
    const why = h('p', { class: 'dc-why', attrs: { role: 'status' } });
    const foot = h('footer', { class: 'dc-foot' });
    const options = ask!.options.map((text, i) =>
      h('button', { class: 'dc-option', attrs: { type: 'button', 'data-test': 'dental-option', 'data-right': i === ask!.right ? '1' : undefined }, on: { click: () => answer(i) } }, h('span', { text: whole(text) })),
    );
    const answer = (i: number): void => {
      if (phase !== 'quiz' || foot.firstChild) return;
      const ok = i === ask!.right;
      if (clinic) day.answer(ok);
      ctx.sound(ok ? 'right' : 'wrong');
      options.forEach((b, n) => {
        b.disabled = true;
        b.classList.toggle('is-right', n === ask!.right);
        b.classList.toggle('is-wrong', n === i && !ok);
      });
      fill(why, h('b', { text: `${ok ? WORDS.right : WORDS.wrong} ` }), whole(ask!.why));
      const next = clinic ? [button(day.shut ? WORDS.close : WORDS.next, 'dental-next', () => (day.shut ? drawClose() : begin(null)))] : [button(WORDS.again, 'dental-again', () => begin(patient!.job), 'vsc-btn'), button(WORDS.other, 'dental-next', () => drawBoard())];
      fill(foot, ...next);
      next[next.length - 1].focus();
    };
    show(
      'quiz',
      h('p', { class: 'dc-done' }, h('b', { text: `${w.job.name} done` }), clinic ? h('span', { class: 'vsc-num', text: `+${points}` }) : null),
      h('p', { class: 'dc-lead', text: slips || WORDS.clean }),
      h('h3', { text: whole(ask!.ask) }),
      h('div', { class: 'dc-options' }, ...options),
      why,
      foot,
    );
  };
  const drawClose = (): void => {
    phase = 'close';
    side.hidden = true;
    show('close', h('h2', { class: 'vsc-display', text: WORDS.close }), h('p', { class: 'dc-lead', text: `You treated ${day.treated} ${day.treated === 1 ? 'patient' : 'patients'}.` }), button(WORDS.result, 'dental-result', () => (phase = 'over')));
  };
  const drawSteps = (): void => {
    const w = work!;
    count.textContent = `Step ${Math.min(w.at + 1, w.steps.length)} of ${w.steps.length}`;
    // in the clinic what comes next is for the student to know
    const shown = w.steps.slice(0, clinic ? w.at + 1 : w.steps.length);
    fill(list, ...shown.map((s, i) => h('li', { class: i < w.at ? 'is-done' : i === w.at ? 'is-now' : '', text: clinic && i === w.at ? '?' : STEP_NAMES[s.id] })));
  };

  /* ------------------------------------------------------------------------------------ from patient to patient */

  const swap = (then: () => void): void => {
    fade = { t: 0, then };
  };
  /** The next patient sits down: for one job, or null for whoever comes to the open clinic. */
  const begin = (job: JobId | null): void => {
    if (fade || phase === 'work') return;
    if (!job && !clinic) clinic = true;
    else if (!job) day.number++;
    ctx.sound('click');
    swap(() => {
      patient = desk.patient(job ?? undefined);
      work = new Work(patient.job, clinic ? FILMS.clinic : FILMS.practice, desk.chance);
      const s = set();
      const kind = patient.job;
      s.show(kind === 'scale' ? 'front' : kind === 'check' ? 'film' : 'molar', aspect());
      if (kind === 'scale') s.front.reset(desk.seed(), 0.72 + 0.3 * desk.chance(), 1);
      else if (kind === 'check') {
        const n = clinic ? FILMS.clinic : FILMS.practice;
        // one picture is clear: never the first of a practice
        const clear = clinic ? Math.floor(desk.chance() * (n + 0.5)) : n - 1 - Math.floor(desk.chance() * 2);
        films = Array.from({ length: n }, (_, i) => filmOf(desk.seed(), i === clear));
        film = 0;
        s.load(films[0]);
      } else s.molar.reset(kind, desk.seed());
      rig.enter();
      face.replaceChildren();
      setMood('smile');
      who.textContent = patient.name;
      side.hidden = true;
      phase = 'card';
      drawPatient();
    });
  };
  const treat = (): void => {
    if (phase !== 'card') return;
    ctx.sound('click');
    card.hidden = true;
    side.hidden = false;
    phase = 'work';
    handDone = false;
    raised = null;
    mumble = null;
    mumbled = 0;
    mumbleAt = 6 + 5 * desk.chance();
    lift = false;
    enter();
  };
  /** a step begins */
  const enter = (): void => {
    k = 0;
    wait = 0;
    harm = 0;
    looked = -1;
    drop();
    const s = work!.step;
    set().target(s.id === 'suction' ? 'corner' : s.id === 'numb' ? 'needle' : null);
    if (s.id === 'shoot') set().load(films[film]);
    drawSteps();
  };
  const drop = (): void => {
    held = null;
    auto = 0;
    set().hold(null);
    set().work(0);
    if (down) lift = true;
  };
  const finished = (): void => {
    const w = work!;
    const s = w.step;
    ctx.sound('ping');
    say('right', s.why, 5);
    w.next();
    if (!w.done) return enter();
    drop();
    set().target(null);
    phase = 'done';
    t = 0;
    setMood('grin');
    drawSteps();
    count.textContent = 'Done';
    rig.host?.did(`dental-${w.job.id}`);
  };

  /* ------------------------------------------------------------------------------------------------ the tools */

  const choose = (tool: TrayId): void => {
    if (phase !== 'work' || fade) return;
    const w = work!;
    if (w.job.id === 'check') return xray(tool);
    if (tool === held) return;
    const bad = w.try(tool);
    if (bad) {
      ctx.sound('wrong');
      say('wrong', bad, 4);
      setMood('ow');
      busy = 1.2;
      return;
    }
    ctx.sound('click');
    held = tool;
    set().hold(tool as ToolId);
  };
  const slip = (text: string, points: number = POINTS.slip): void => {
    work!.slip(points);
    say('wrong', text, 3);
    ctx.sound('wrong');
    setMood('ow');
    busy = 1.1;
    calmFor = 2.2;
    harm = 0;
  };

  const xray = (tool: TrayId): void => {
    const id = work!.step.id;
    if (id === 'shoot') {
      if (tool !== 'xray' || wait) return;
      wait = 1.1;
      set().expose();
      ctx.sound('thud');
      return;
    }
    if (tool === 'clear' && !wait) {
      if (films[film].decay) miss(SLIPS.missed);
      else found(1);
    }
  };
  const miss = (text: string): void => {
    work!.slip(POINTS.read);
    say('wrong', text, 4.5);
    ctx.sound('wrong');
  };
  /** the picture is read right: a look at it, then the next one */
  const found = (which: 0 | 1): void => {
    wait = 1.7;
    ctx.sound('right');
    say('right', `${FOUND[which]}`, 2);
    set().target(null);
    if (films[film].decay) set().ringAt(films[film].decay!.x, films[film].decay!.y);
  };
  const read = (x: number, y: number): void => {
    if (wait || work!.step.id !== 'read') return;
    const what = readFilm(films[film], x, y);
    if (what === 'decay') found(0);
    else if (what !== 'nothing') miss(films[film].decay || what !== 'sound' ? SLIPS[what] : SLIPS.none);
  };

  /** What the tool in the hand does in this moment. */
  const apply = (dt: number): void => {
    const s = set();
    const w = work!;
    const id = w.step.id;
    const { a, b, on } = s.at;
    const m = s.molar.tooth;
    const enough = ENOUGH[id] ?? 1;
    let did = 0;
    let bad: string | null = null;
    switch (id) {
      case 'suction':
        if (s.near('corner')) {
          s.hook();
          ctx.sound('hiss');
          k = 1;
        }
        break;
      case 'numb':
        if (s.near('needle')) k = Math.min(1, k + dt / NUMB);
        break;
      case 'scale': {
        const off = on === 'air' ? [] : s.front.scale(a, b, dt, s.tip);
        did = on === 'tooth' || s.front.firm(a, b) ? 1 : 0;
        for (const p of off) s.bits.crumb(5, p.at, s.out, 0xc8a45c, 0.03);
        if (off.length) ctx.sound('tick');
        k = s.front.scaled.reduce((n, x) => n + Math.min(1, x), 0) / JOB.length / enough;
        if (on === 'gum' && b < gumLine(a) - 0.1 && !s.front.firm(a, b)) bad = SLIPS.gum;
        break;
      }
      case 'polish':
        did = on === 'tooth' ? s.front.polish(a, b, dt) : 0;
        k = s.front.polished.reduce((n, x) => n + Math.min(1, x / DONE), 0) / JOB.length / enough;
        break;
      case 'bite':
        if (on !== 'air' && !s.bites && !wait) {
          s.bite();
          wait = 1.2;
          ctx.sound('thud');
        }
        break;
      default: {
        if (on !== 'tooth') break;
        const f =
          id === 'drill' ? m.drill(a, b, dt) : id === 'gel' ? m.etch(a, b, dt) : id === 'rinse' ? m.rinse(a, b, dt) : id === 'bond' ? m.brush(a, b, dt) : id === 'fill1' || id === 'fill2' ? m.fill(a, b, dt) : id === 'trim' ? m.trim(a, b, dt) : id === 'clean' ? m.clean(a, b, dt) : id === 'seal' ? m.flow(a, b, dt) : m.cure(a, b, dt, CURE);
        did = f.did;
        if (f.harm) bad = id === 'drill' ? SLIPS.healthy : SLIPS.spill;
        k = (id === 'drill' ? m.drilled : id === 'gel' ? m.gelled : id === 'rinse' ? m.rinsed : id === 'bond' ? m.bonded : id === 'fill1' || id === 'fill2' ? m.filled : id === 'trim' ? m.trimmed : id === 'clean' ? m.cleaned : id === 'seal' ? m.sealed : m.cured) / enough;
        if (did || f.harm) s.molar.touch();
        if (id === 'drill' && did) s.bits.crumb(1, s.tip, s.out, 0x6b4a2c, 0.022);
        if (id === 'trim' && did) s.bits.crumb(1, s.tip, s.out, 0xf4efe2, 0.016);
      }
    }
    if ((id === 'scale' || id === 'drill' || id === 'trim') && on !== 'air') s.bits.spray(Math.ceil(150 * dt), s.tip, s.out, 1.5);
    if (id === 'rinse') s.bits.spray(Math.ceil(420 * dt), s.tip, s.out, 1.1, 1.5);
    if (bad && calmFor <= 0) {
      harm += dt;
      if (harm > (id === 'drill' ? 0.55 : 0.3)) slip(bad);
    } else harm = Math.max(0, harm - dt * 2);
    s.work(did > 0 || id === 'numb' || id.startsWith('set') || id === 'rinse' ? 1 : 0.6);
    if (k >= 0.9999) complete(id);
  };
  const complete = (id: StepId): void => {
    const m = set().molar.tooth;
    if (id === 'drill') m.finishDrilling();
    else if (id === 'rinse') m.finishRinsing();
    else if (id === 'fill1' || id === 'fill2') m.finishLayer();
    else if (id.startsWith('set')) m.finishCuring();
    set().molar.touch();
    finished();
  };

  /** The button works the tool at the next place that needs it. */
  const press = (): void => {
    if (phase !== 'work' || fade) return;
    const w = work!;
    const s = set();
    if (w.job.id === 'check') {
      if (w.step.id === 'shoot') return xray('xray');
      const all = places(films[film]);
      if (looked >= 0) read(...all[looked]);
      return;
    }
    if (!held || lift) return;
    auto = PRESS;
    seek();
    s.work(1);
  };
  const seek = (): void => {
    const s = set();
    const id = work!.step.id;
    if (id === 'suction') return s.spotOf('corner');
    if (id === 'numb') return s.spotOf('needle');
    const at =
      id === 'scale' || id === 'polish'
        ? s.front.next(id, s.at.a, s.at.b)
        : id === 'bite' || id.startsWith('set')
          ? s.molar.tooth.next('light', 0, 0)
          : s.molar.tooth.next(id === 'fill1' || id === 'fill2' ? 'fill' : (id as 'drill'), s.at.a, s.at.b);
    if (at) s.goTo(at[0], at[1]);
  };
  const move = (by: number): void => {
    if (work?.step.id !== 'read' || wait) return;
    const all = places(films[film]);
    looked = looked < 0 ? (by > 0 ? 0 : all.length - 1) : (looked + by + all.length) % all.length;
    set().ringAt(...all[looked]);
  };

  /* ---------------------------------------------------------------------------------------------- the pointer */

  const caster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const point = (x: number, y: number): void => {
    const r = ctx.canvas.getBoundingClientRect();
    const id = work?.step.id;
    // a finger covers what it is on: the tip stands above it, except where one place is tapped
    const up = touch && id !== 'read' && id !== 'suction' && id !== 'numb' && id !== 'bite' ? ABOVE : 0;
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - up - r.top) / r.height) * 2 + 1);
    caster.setFromCamera(ndc, ctx.camera);
    set().point(caster.ray);
  };
  const grab = (type: 'down' | 'move' | 'up', x: number, y: number): boolean => {
    if (phase !== 'work' || fade) {
      down = false;
      return phase !== 'ready';
    }
    if (type === 'up') {
      down = lift = false;
      return true;
    }
    auto = 0;
    point(x, y);
    if (type === 'down') {
      down = true;
      lift = false;
      if (work!.step.id === 'read') read(set().at.a, set().at.b);
      else if (!held && work!.job.id !== 'check') say('wrong', 'Take a tool from the tray first.', 2.2);
    }
    return true;
  };
  const hover = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse' || phase !== 'work' || down || auto > 0 || fade) return;
    point(e.clientX, e.clientY);
  };

  /* ----------------------------------------------------------------------------------------------- each moment */

  const working = (dt: number): void => {
    const w = work!;
    const s = set();
    const id = w.step.id;
    if (clinic) day.run(dt);
    calmFor -= dt;
    if (busy > 0) busy -= dt;
    // X-ray pictures develop, and a bite takes a moment
    if (wait > 0 && (wait -= dt) <= 0) {
      wait = 0;
      if (id === 'bite') {
        s.molar.tooth.bite();
        s.molar.touch();
        return finished();
      }
      if (id === 'shoot') return finished();
      if (id === 'read') {
        film++;
        return finished();
      }
    }
    const acting = (down || auto > 0) && !!held && !lift && !fade;
    if (auto > 0) auto -= dt;
    // the patient raises a hand in the middle of the long step
    if (!handDone && !raised && (id === 'scale' || id === 'drill') && acting && k > w.handAt) {
      raised = { t: 0, still: 0 };
      ctx.sound('bell');
    }
    if (raised) {
      raised.t += dt;
      setMood('hand');
      flash = { tone: 'wrong', text: HAND.up };
      flashFor = 0.2;
      if (acting) {
        raised.still = 0;
        if (raised.t > RAISED.within) {
          slip(SLIPS.hand, POINTS.hand);
          raised = null;
          handDone = true;
          // the pointer has to be lifted before the tool works again; a key or the button has nothing to lift
          lift = down;
          auto = 0;
        }
      } else if ((raised.still += dt) > RAISED.still) {
        raised = null;
        handDone = true;
        busy = 0;
        say('right', HAND.thanks, 2.4);
        setMood('open');
      }
      s.work(0);
      return;
    }
    if (acting) {
      if (auto > 0 && !down) seek();
      apply(dt);
    } else s.work(0);
    if (phase !== 'work') return;
    if (busy <= 0) setMood(w.job.id === 'check' ? 'smile' : 'open');
    // what a patient says with the mouth full
    if (acting && w.job.id !== 'check' && (mumbled += dt) > mumbleAt && !mumble) {
      mumble = { text: MUMBLES[Math.floor(desk.chance() * MUMBLES.length)], left: 5.5 };
      mumbleAt = Infinity;
      fill(bubble, h('b', { text: mumble.text[0] }), h('span', { text: `(${mumble.text[1]})` }));
    }
  };

  const sounds = (): void => {
    const on = phase === 'work' && !!held && (down || auto > 0) && !raised && !lift && work!.job.id !== 'check';
    const load = on && set().at.on === 'tooth' ? 1 : 0.55;
    const [level, freq]: [number, number] = !on ? [0, 700] : held === 'drill' ? [0.1, 1250 - 260 * load] : held === 'trim' ? [0.08, 1500 - 200 * load] : held === 'scaler' ? [0.055, 2500 - 300 * load] : held === 'polisher' ? [0.12, 190 - 40 * load] : [0, 700];
    voices.tone.set(level, freq);
    const wet = on && (held === 'spray' ? 0.3 : held === 'drill' || held === 'scaler' ? 0.09 : 0);
    voices.rush.set(wet || (phase === 'work' && set().tubeIn ? 0.028 : 0), wet ? 3200 : 520);
  };

  const follow = (): void => {
    if (rig.close) {
      set().fit(aspect());
      const from = set().shot;
      shot.position.copy(from.position);
      shot.target.copy(from.target);
      shot.fov = from.fov;
    } else {
      const from = cornerShot(aspect() < 0.9);
      shot.position.copy(from.position);
      shot.target.copy(from.target);
      shot.fov = from.fov;
    }
  };

  const step = (dt: number): void => {
    t += dt;
    if ((flashFor -= dt) <= 0) flash = null;
    if (fade) {
      fade.t += dt;
      if (fade.then && fade.t >= DARK) {
        const { then } = fade;
        fade.then = null;
        then();
      }
      rig.dim(fade.t < DARK ? fade.t / DARK : 1 - clamp((fade.t - DARK) / LIGHT, 0, 1));
      if (fade.t > DARK + LIGHT) fade = null;
    }
    if (mumble && (mumble.left -= dt) <= 0) mumble = null;
    bubble.hidden = !mumble || phase !== 'work';
    if (phase === 'work') working(dt);
    else if (phase === 'done' && t > ADMIRE) {
      const points = clinic ? day.finish(work!) : work!.points;
      ask = desk.question(work!.job.id);
      phase = 'quiz';
      flash = null;
      drawQuiz(points);
    }
    if (rig.close) set().update(dt);
    sounds();
    ctx.canvas.style.cursor = phase === 'work' && held ? 'none' : '';
    follow();
  };

  /* ---------------------------------------------------------------------------------------------- what is shown */

  const labels = (): SimLabel[] => {
    const out: SimLabel[] = [];
    if (!rig.close || phase !== 'work' || fade) return out;
    const s = set();
    const id = work!.step.id;
    const part = (x: number): string => `${Math.floor(clamp(x, 0, 1) * 100)}%`;
    if (id === 'scale') JOB.forEach((_, i) => out.push({ id: `tooth-${i}`, position: s.over(i), text: s.front.scaled[i] >= 0.999 ? '✓' : part(s.front.scaled[i]) }));
    else if (id === 'polish') JOB.forEach((_, i) => out.push({ id: `tooth-${i}`, position: s.over(i), text: s.front.polished[i] >= DONE ? '✓' : part(s.front.polished[i] / DONE) }));
    if (id === 'read') {
      const f = films[film];
      const add = (what: keyof typeof ON_FILM, x: number, y: number): void => void out.push({ id: `film-${what}`, position: s.filmSpot(x, y), text: ON_FILM[what][0], sub: ON_FILM[what][1] });
      if (wait && f.decay) add('decay', f.decay.x, f.decay.y + f.decay.r);
      else if (!clinic && film === 0 && !wait) {
        const metal = f.marks.find((m) => m.kind === 'metal')!;
        const pulp = f.marks.find((m) => m.kind === 'pulp' && m.tooth !== f.decay?.tooth && m.tooth !== metal.tooth && Math.abs(m.x - metal.x) > 0.3 && m.y > 0) ?? f.marks[0];
        // the word stands over the root of the tooth, not on the filling
        add('metal', metal.x, metal.y + (metal.y > 0 ? 0.075 : -0.2));
        add('pulp', pulp.x, pulp.y);
      }
    }
    return out;
  };
  const task = (): string => {
    if (phase !== 'work' || !work) return phase === 'done' ? `${work!.job.name} done.` : 'Take good care of your patients.';
    const s = work.step;
    return clinic ? (day.shut ? `${WORDS.shut} ${s.aim}` : s.aim) : s.how;
  };
  const controls = (): MiniControl[] => {
    if (phase !== 'work' || !work || !pics) return [];
    const tray: MiniControl[] = work.job.tray.map((id, i) => ({ id, label: TRAY_NAMES[id], picture: pics![id], on: held === id, atPress: true, keys: [`Digit${(i + 1) % 10}`], run: () => choose(id) }));
    if (work.job.id !== 'check') return [...tray, { id: 'use', label: 'Use the tool', main: true, repeat: true, disabled: !held, run: press }];
    const reading = work.step.id === 'read';
    tray[0].disabled = reading;
    tray[1].disabled = !reading;
    return [...tray, { id: 'before', label: 'Back', icon: 'left', disabled: !reading, keys: ['ArrowLeft', 'ArrowUp'], run: () => move(-1) }, { id: 'use', label: 'Decay is here', main: true, disabled: !reading || looked < 0, run: press }, { id: 'after', label: 'Next', icon: 'right', disabled: !reading, keys: ['ArrowRight', 'ArrowDown'], run: () => move(1) }];
  };

  rig.open(ctx.world);
  follow();

  return {
    shot,
    start() {
      if (phase !== 'ready') return;
      pics = { ...set().pictures(rig.renderer), xray: trayPicture('xray'), clear: trayPicture('clear') };
      ctx.input.grab = grab;
      ctx.canvas.addEventListener('pointermove', hover);
      const wish = rig.wish;
      rig.wish = null;
      phase = 'board';
      if (wish) begin(wish);
      else drawBoard();
    },
    update(dt) {
      if (phase === 'ready' || phase === 'over' || stopped) return;
      step(dt);
    },
    hud(): MiniHud {
      panel.classList.toggle('is-practice', !clinic);
      // the front teeth have a figure each
      const counts = phase === 'work' && work!.job.id !== 'scale' ? work!.step.counts : undefined;
      partBar.hidden = !counts;
      if (counts) {
        partText.textContent = `${Math.floor(clamp(k, 0, 1) * 100)}% ${counts}`;
        partFill.style.transform = `scaleX(${clamp(k, 0, 1).toFixed(3)})`;
      }
      return { timeLeft: clinic ? day.left : null, progress: clinic ? undefined : phase === 'work' ? work!.part(k) : phase === 'done' || phase === 'quiz' ? 1 : 0, score: day.score, round: day.number, task: task(), readout: [], controls: controls(), labels: labels(), flash };
    },
    get over() {
      return phase === 'over';
    },
    get score() {
      return day.score;
    },
    get panel() {
      return phase === 'ready' ? null : panel;
    },
    me: () => rig.me(),
    stop() {
      if (stopped) return;
      stopped = true;
      ctx.input.grab = null;
      ctx.canvas.removeEventListener('pointermove', hover);
      ctx.canvas.style.cursor = '';
      voices.tone.stop();
      voices.rush.stop();
      rig.leave();
      // the game eases its camera back from this view: from the plaza, not from under the ground
      follow();
    },
  };
};
export { HOURS };
