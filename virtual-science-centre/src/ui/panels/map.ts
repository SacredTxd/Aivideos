// Map (M): a plan of the whole museum drawn from the layout, north up: the campus, the ground each hall stands
// on and the sea beyond the quay, with the student, the characters, every station, the things found for quests
// and the mini-game posts. It has two levels: the whole museum, and a closer look at one part of it. What stands
// where comes from the game (its stations and the places it can label), so nothing here names a station or a person.
import { clamp } from '../../core/math';
import { QUESTS } from '../../game/data';
import { currentStep, questStatus } from '../../game/quests';
import type { SaveData } from '../../progress/store';
import { shoreX } from '../../world/beach/shore';
import { LAYOUT } from '../../world/campus/layout';
import { fill, h, icon } from '../dom';
import { ICON as HUD_ICON } from '../icons';
import { PARTS, inside, partAt, tintOf, type Part, type Rect } from '../places';
import type { UiShell } from '../shell';
import type { UiDeps } from '../types';
import './panels.css';
import { ICON, initialOf, svg } from './parts';

const L = LAYOUT;
const B = L.building;
/** the land ends at the quay and the sea lies west of it; only the beach runs on past that line, down to the water's edge */
const QUAY_X: number = L.quayX;
const BUILDING: Rect = { minX: B.x - B.width / 2, maxX: B.x + B.width / 2, minZ: B.front - B.depth, maxZ: B.front };
const LINK: Rect = { minX: L.garden.maxX, maxX: L.playground.minX, minZ: L.linkZ - 1.2, maxZ: L.linkZ + 1.2 };

/** how far down a part's ground its label for the sea stands */
const seaZ = (part: Part): number => part.area.minZ + (part.area.maxZ - part.area.minZ) * (part.id === 'beach' ? 0.5 : 0.86);
const pad = (r: Rect, m: number): Rect => ({ minX: r.minX - m, maxX: r.maxX + m, minZ: r.minZ - m, maxZ: r.maxZ + m });
const union = (rs: Rect[]): Rect => ({ minX: Math.min(...rs.map((r) => r.minX)), maxX: Math.max(...rs.map((r) => r.maxX)), minZ: Math.min(...rs.map((r) => r.minZ)), maxZ: Math.max(...rs.map((r) => r.maxZ)) });

/** where the water of a part that reaches past the quay begins, at a place along it */
const waterAt = (part: Part, z: number): number => (part.id === 'beach' ? shoreX(z) : QUAY_X);

/** What a closer look at one part shows: its ground with a margin, and for the main building the court it stands in. */
const viewOf = (part: Part): Rect => pad(part.id === 'main' ? L.court : part.area, part.id === 'campus' ? 2 : 3);

type Side = 'n' | 'e' | 's' | 'w';

/**
 * Where the paved way to each hall arrives, and the paving that runs on a few metres into the hall. Some halls
 * lie next to the campus; others open onto the north concourse or the avenue, or
 * lie behind another hall. One stands on the campus's own lawn, at the end of a path.
 */
const WAYS = L.halls.map((g) => {
  const a = g.area;
  if (g.from === 'lawn') return { id: g.id as string, x: g.x as number, z: g.z as number, direct: true, outside: '', paving: L.courtPath as Rect, next: 'campus' };
  const direct = g.from === 'campus';
  // from the campus one comes to the main building's court along the walk to its back doors, and from the plaza to its front doors
  if (g.id === 'main') return { id: g.id as string, x: L.court.minX, z: (L.courtWalk.minZ + L.courtWalk.maxZ) / 2, direct: true, outside: '', paving: L.courtWalk as Rect, next: 'campus' };
  if (g.id === 'gate') return { id: g.id as string, x: L.building.x as number, z: a.minZ + 0.4, direct: false, outside: '', paving: { minX: L.building.x - 4, maxX: L.building.x + 4, minZ: a.minZ, maxZ: a.minZ + 16 }, next: 'main' };
  // the part of the museum outside the opening, where it is one
  const next: string = direct ? 'campus' : L.halls.some((p) => p.id === g.from) ? g.from : '';
  const half = g.from === 'avenue' ? (L.north.avenue.maxX - L.north.avenue.minX) / 2 : 2;
  const paving: Rect =
    g.side === 'w'
      ? { minX: direct ? L.promenade.maxX : a.minX - 1, maxX: a.minX + 6, minZ: g.z - half, maxZ: g.z + half }
      : g.side === 'e'
        ? { minX: a.maxX - 6, maxX: direct ? L.promenade.minX : a.maxX + 1, minZ: g.z - half, maxZ: g.z + half }
        : g.side === 'n'
          ? { minX: g.x - half, maxX: g.x + half, minZ: direct ? L.mainPath.maxZ : a.minZ - 1, maxZ: a.minZ + 6 }
          : { minX: g.x - half, maxX: g.x + half, minZ: a.maxZ - 6, maxZ: a.maxZ + 1 };
  return { id: g.id as string, x: g.x as number, z: g.z as number, direct, outside: next ? '' : g.from === 'avenue' ? 'Avenue' : 'North concourse', paving, next };
});
/** the paved ways north: the broad walk under the arch, the two paths beside it, the concourse and the avenue */
const NORTH: Rect[] = [L.northWalk, ...L.north.paths, L.north.concourse, L.north.avenue];
/** the grounds that lie on the campus itself */
const ON_LAWN: Rect[] = L.halls.filter((g) => g.from === 'lawn').map((g) => g.area);
const onLawn = (x: number, z: number): boolean => ON_LAWN.some((r) => inside(r, x, z));
const PATHS: Rect[] = [L.promenade, L.mainPath, L.southWalk, L.domeWalk, L.courtStep, L.courtPass, L.beachWalk, L.beachPath, ...Object.values(L.shortcuts), LINK, ...NORTH, ...WAYS.map((w) => w.paving)];

/** Where the student is, in words. */
export function placeName(x: number, z: number): string {
  const part = partAt(x, z);
  if (part.id !== 'campus') return `at the ${part.name}`;
  if (inside(L.garden, x, z)) return 'in the herb garden';
  if (inside(L.playground, x, z)) return 'in the playground';
  if (inside(L.plaza, x, z)) return 'on the centre square';
  if (PATHS.some((r) => inside(r, x, z))) return 'on the paths';
  return 'on the grass';
}

/** Which characters have a quest to give ('!') or are waiting to hear back ('?'), as the markers above their heads show. */
function questMarks(save: SaveData, ids: string[]): Record<string, '!' | '?' | ''> {
  const out: Record<string, '!' | '?' | ''> = {};
  for (const id of ids) {
    const mine = QUESTS.filter((q) => q.giver === id);
    const collect = mine.some((q) => {
      const step = currentStep(save, q);
      return !!step && q.steps[step.index].kind === 'talk' && q.steps[step.index].targets.includes(id);
    });
    const active = mine.some((q) => questStatus(save, q) === 'active');
    const offer = !active && mine.some((q) => questStatus(save, q) === 'available');
    out[id] = collect ? '?' : offer ? '!' : '';
  }
  return out;
}

/** What the student has found: every target reached in a 'find' step, during the quest or after it. */
function thingsFound(save: SaveData): Set<string> {
  const found = new Set<string>();
  for (const q of QUESTS) {
    const s = save.quests[q.id];
    if (!s) continue;
    q.steps.forEach((step, i) => {
      if (step.kind !== 'find') return;
      if (s.status === 'done' || i < s.step) step.targets.forEach((t) => found.add(t));
      else if (i === s.step) s.got.forEach((t) => found.add(t));
    });
  }
  return found;
}

function rect(r: Rect, cls: string, rx = 0.6): SVGElement {
  return svg('rect', { x: r.minX, y: r.minZ, width: r.maxX - r.minX, height: r.maxZ - r.minZ, rx, class: cls });
}

/** The ground plan, in world metres (x east, z south, so north is up). `view` is the piece of it on show. */
function plan(view: Rect, whole: Rect, parts: Part[]): SVGElement {
  const halls = parts.filter((p) => p.id !== 'campus');
  const sea: Rect = { minX: whole.minX - 20, maxX: QUAY_X, minZ: whole.minZ - 20, maxZ: whole.maxZ + 20 };
  const lawn = halls.filter((p) => ON_LAWN.includes(p.area)).map((p) => tintOf(rect(p.area, 'vsc-map-ground', 0.8), p));
  const grounds = halls.flatMap((p) => {
    if (ON_LAWN.includes(p.area)) return [];
    const a = p.area;
    const out: SVGElement[] = [];
    // a hall that reaches past the quay stands partly on the water: that piece keeps the sea's colour, with the hall's edge around it
    if (a.minX < QUAY_X) out.push(tintOf(rect({ ...a, maxX: Math.min(a.maxX, QUAY_X) }, 'vsc-map-water', 1.2), p));
    if (a.maxX > QUAY_X) out.push(tintOf(rect({ ...a, minX: Math.max(a.minX, QUAY_X) }, 'vsc-map-ground', 1.2), p));
    if (p.id === 'beach') {
      // the sand, down to the water's edge
      const edge = Array.from({ length: 24 }, (_, i) => a.minZ + 0.4 + ((a.maxZ - a.minZ - 0.8) * i) / 23).map((z) => `${Math.max(a.minX, shoreX(z)).toFixed(1)} ${z.toFixed(1)}`);
      out.push(tintOf(svg('path', { d: `M${QUAY_X + 1} ${a.minZ}L${edge.join('L')}L${QUAY_X + 1} ${a.maxZ}Z`, class: 'vsc-map-ground' }), p));
      out.push(svg('path', { d: `M${edge.join('L')}`, class: 'vsc-map-quay', fill: 'none' }));
      return out;
    }
    if (a.minX < QUAY_X && a.maxX > QUAY_X) out.push(svg('line', { x1: QUAY_X, y1: a.minZ, x2: QUAY_X, y2: a.maxZ, class: 'vsc-map-quay' }));
    return out;
  });
  const beds = L.herbs.map((b) => svg('rect', { x: b.x - 1.3, y: b.z - 0.7, width: 2.6, height: 1.4, rx: 0.3, class: 'vsc-map-bed' }));
  return svg(
    'svg',
    { viewBox: `${view.minX} ${view.minZ} ${view.maxX - view.minX} ${view.maxZ - view.minZ}`, class: 'vsc-map-plan', 'aria-hidden': 'true', preserveAspectRatio: 'none' },
    svg('defs', {}, svg('pattern', { id: 'vsc-map-waves', width: 7, height: 4.5, patternUnits: 'userSpaceOnUse' }, svg('path', { d: 'M0 2.4q1.75 -1.7 3.5 0t3.5 0', class: 'vsc-map-wave' }))),
    whole.minX < QUAY_X ? rect(sea, 'vsc-map-sea', 0) : null,
    whole.minX < QUAY_X ? svg('rect', { x: sea.minX, y: sea.minZ, width: sea.maxX - sea.minX, height: sea.maxZ - sea.minZ, fill: 'url(#vsc-map-waves)' }) : null,
    ...grounds,
    ...[L.green, L.court, L.bounds].map((r) => rect(r, 'vsc-map-grass', 1.2)),
    rect(L.plaza, 'vsc-map-paving'),
    ...PATHS.map((r) => rect(r, 'vsc-map-path', 0)),
    rect(BUILDING, 'vsc-map-building', 0.8),
    rect(L.garden, 'vsc-map-garden', 1.2),
    rect(L.playground, 'vsc-map-play', 1.2),
    ...lawn,
    ...beds,
    svg('line', { x1: L.seesaw.x - 2.5, y1: L.seesaw.z, x2: L.seesaw.x + 2.5, y2: L.seesaw.z, class: 'vsc-map-seesaw' }),
    svg('circle', { cx: L.seesaw.x, cy: L.seesaw.z, r: 0.5, class: 'vsc-map-pivot' }),
    svg('rect', { x: L.totem.x - 0.7, y: L.totem.z - 0.4, width: 1.4, height: 0.8, class: 'vsc-map-totem' }),
  );
}

const arrow = (size: number): SVGElement => svg('svg', { viewBox: '-12 -12 24 24', width: size, height: size, 'aria-hidden': 'true' }, svg('path', { d: 'M0 -10L7.5 8L0 4L-7.5 8Z' }));

/** the level the student last chose, kept while the page is open; until then it follows the size of the screen */
let wanted: 'all' | 'part' | null = null;

export function register(shell: UiShell, { game, store }: UiDeps): void {
  shell.register('map', {
    title: 'Map',
    wide: true,
    render(body) {
      const save = store.data;
      const stations = game.stations;
      const spots = (kind: string) => game.anchors.filter((a) => a.kind === kind);
      // the campus and every hall this world has a way into
      const parts = PARTS.filter((p) => p.id === 'campus' || spots('hall').some((a) => a.id === p.id));
      const whole = pad(union(parts.map(viewOf)), 1);
      const people = spots('npc');
      const marks = questMarks(save, people.map((n) => n.id));
      const found = thingsFound(save);
      const finds = spots('herb').filter((a) => found.has(a.id) || a.visible());
      const isHerb = (id: string): boolean => L.herbs.some((b) => b.id === id) || L.kitchen.some((b) => b.id === id);
      const here = (): Part => {
        const p = partAt(game.player.position.x, game.player.position.z);
        return parts.includes(p) ? p : parts[0];
      };

      let level: 'all' | 'part' = parts.length < 2 ? 'all' : (wanted ?? (matchMedia('(max-width: 760px), (max-height: 480px)').matches ? 'part' : 'all'));
      let chosen = here();
      let view = whole;
      /** the people on show, kept so their markers can step out from under the arrow (see spread) */
      let shown: { el: HTMLElement; x: number; z: number }[] = [];
      let frame = 0;
      let said = '';
      /** what the markers were last spread for; cleared when the map is drawn again */
      let placed = '';

      const you = h('span', { class: 'vsc-map-you', attrs: { 'data-test': 'map-you', role: 'img', 'aria-label': 'You are here' } }, arrow(30));
      const where = h('p', { class: 'vsc-map-where', attrs: { 'data-test': 'map-where', 'aria-live': 'polite' } });
      const allBtn = h('button', { text: 'Whole museum', attrs: { type: 'button', 'data-test': 'map-view-all' }, on: { click: () => show('all') } });
      const partBtn = h('button', { attrs: { type: 'button', 'data-test': 'map-view-part' }, on: { click: () => show('part') } });
      const views = h('div', { class: 'vsc-seg vsc-map-views', attrs: { role: 'group', 'aria-label': 'How much of the museum the map shows', hidden: parts.length < 2 } }, allBtn, partBtn);
      const hint = h('p', { class: 'vsc-map-hint vsc-muted' });
      const sheet = h('div', { class: 'vsc-map-sheet', attrs: { role: 'group', 'data-test': 'map-sheet' } });

      /** an HTML marker placed by world position, so it keeps its size whatever the map's size */
      const at = <T extends HTMLElement>(x: number, z: number, el: T): T => {
        el.style.left = `${((x - view.minX) / (view.maxX - view.minX)) * 100}%`;
        el.style.top = `${((z - view.minZ) / (view.maxZ - view.minZ)) * 100}%`;
        return el;
      };
      const label = (x: number, z: number, text: string) => at(x, z, h('span', { class: 'vsc-map-label is-area', text }));

      /** how many of a part's stations are stamped */
      const tally = (part: Part): { got: number; all: number } => {
        const mine = stations.filter((s) => s.hall === part.id);
        return { got: mine.filter((s) => save.stamps[s.id]).length, all: mine.length };
      };
      /** A whole part of the museum as a button on the overview: its number on its colour, and a closer look when pressed. The key beside the map has the names. */
      const partButton = (part: Part): HTMLElement => {
        const { got, all } = tally(part);
        const r = part.area;
        const b = h(
          'button',
          {
            class: `vsc-map-part${ON_LAWN.includes(part.area) ? ' is-inner' : ''}`,
            attrs: { type: 'button', 'data-test': `map-part-${part.id}`, title: part.name, 'aria-label': `${part.number}, ${part.name}: ${all ? `${got} of ${all} ${all === 1 ? 'station' : 'stations'} stamped` : 'no stations yet'}. Look closer.` },
            on: { click: () => show('part', part) },
          },
          h('em', { class: 'vsc-map-part-no vsc-num', text: String(part.number) }),
        );
        b.style.left = `${((r.minX - view.minX) / (view.maxX - view.minX)) * 100}%`;
        b.style.top = `${((r.minZ - view.minZ) / (view.maxZ - view.minZ)) * 100}%`;
        b.style.width = `${((r.maxX - r.minX) / (view.maxX - view.minX)) * 100}%`;
        b.style.height = `${((r.maxZ - r.minZ) / (view.maxZ - view.minZ)) * 100}%`;
        return tintOf(b, part);
      };

      /** In a closer look: the name of the part that lies through an opening, as a button that turns the map to it. */
      const wayButton = (to: Part, x: number, z: number, all?: string): HTMLElement => {
        const edges: [Side, number][] = [
          ['n', z - view.minZ],
          ['e', view.maxX - x],
          ['s', view.maxZ - z],
          ['w', x - view.minX],
        ];
        const side = edges.sort((a, b) => a[1] - b[1])[0][0];
        // the button is at least a fingertip wide; what shows is the pill inside it, which drops the name on a small map
        const b = h(
          'button',
          all
            ? { class: `vsc-map-way is-${side}`, attrs: { type: 'button', title: all, 'data-test': 'map-way-all', 'aria-label': `This way to the ${all.toLowerCase()}. Show the whole museum.` }, on: { click: () => show('all') } }
            : { class: `vsc-map-way is-${side}`, attrs: { type: 'button', title: to.name, 'data-test': `map-way-${to.id}`, 'aria-label': `This way to the ${to.name}. Show it on the map.` }, on: { click: () => show('part', to) } },
          h('span', { class: 'vsc-map-way-pill' }, h('span', { class: 'vsc-map-way-name', text: all ?? to.name })),
        );
        return tintOf(at(x, z, b), to);
      };

      const draw = (): void => {
        const close = level === 'part' && parts.length > 1;
        view = close ? viewOf(chosen) : whole;
        const W = view.maxX - view.minX;
        const H = view.maxZ - view.minZ;
        // a closer look at the campus names the hall on its lawn; what stands inside it is on that hall's own map
        const on = (x: number, z: number): boolean => inside(view, x, z) && !(close && chosen.id === 'campus' && onLawn(x, z));
        shown = [];

        const markers: HTMLElement[] = [];
        if (close && chosen.id === 'campus') {
          markers.push(
            label(L.plaza.minX + 6, L.plaza.minZ + 3, 'Centre square'),
            // the two area names sit on the grass strip just north of each area, clear of the markers inside
            label((L.garden.minX + L.garden.maxX) / 2, L.garden.minZ - 1.5, 'Herb garden'),
            label((L.playground.minX + L.playground.maxX) / 2, L.playground.minZ - 1.5, 'Playground'),
          );
        }
        if (close && chosen.area.minX < QUAY_X) markers.push(label((Math.max(view.minX, chosen.area.minX) + waterAt(chosen, seaZ(chosen))) / 2, seaZ(chosen), 'Sea'));
        if (!close) markers.push(...parts.map(partButton));
        else {
          let beyond = false;
          for (const w of WAYS) {
            const hall = parts.find((p) => p.id === w.id);
            if (!hall) continue;
            beyond ||= !w.next;
            if (!inside(view, w.x, w.z)) continue;
            const own = ON_LAWN.includes(hall.area) ? hall.area : null;
            if (chosen.id === w.next) markers.push(own ? wayButton(hall, (own.minX + own.maxX) / 2, (own.minZ + own.maxZ) / 2 + 1) : wayButton(hall, w.x, w.z));
            // a hall on the concourse or the avenue has no single neighbour: its way out turns the map to the whole museum
            else if (chosen.id === hall.id) markers.push(w.next ? wayButton(parts.find((p) => p.id === w.next) ?? parts[0], w.x, w.z) : wayButton(parts[0], w.x, w.z, w.outside));
          }
          // from the campus, the ways north lead on to every hall that is not next to it
          if (chosen.id === 'campus' && beyond) for (const o of L.north.paths) markers.push(wayButton(parts[0], (o.minX + o.maxX) / 2, o.minZ, 'More halls'));
        }
        for (const a of finds) {
          if (!on(a.position.x, a.position.z)) continue;
          const herb = isHerb(a.id);
          markers.push(at(a.position.x, a.position.z, h('span', { class: 'vsc-map-herb', attrs: { title: a.title, role: 'img', 'aria-label': `${a.title}, found`, 'data-test': `map-${herb ? 'herb' : 'find'}-${a.id}` } }, icon(herb ? ICON.leaf : HUD_ICON.find, 14))));
        }
        for (const a of spots('game')) {
          if (!on(a.position.x, a.position.z)) continue;
          markers.push(at(a.position.x, a.position.z, h('span', { class: 'vsc-map-game', attrs: { title: `Mini-game: ${a.title}`, role: 'img', 'aria-label': `Mini-game: ${a.title}`, 'data-test': `map-game-${a.id.replace(/^game:/, '')}` } }, icon(ICON.star, 13))));
        }
        for (const s of stations) {
          if (!on(s.position[0], s.position[2])) continue;
          const done = !!save.stamps[s.id];
          markers.push(
            at(
              s.position[0],
              s.position[2],
              h(
                'span',
                { class: `vsc-map-station${done ? ' is-done' : ''}`, attrs: { title: `Station ${s.number}: ${s.title}`, role: 'img', 'aria-label': `Station ${s.number}: ${s.title}${done ? ' (stamped)' : ''}`, 'data-test': `map-station-${s.id}`, 'data-part': s.hall } },
                done ? icon(ICON.tick, 14) : h('i', { class: 'vsc-num', text: String(s.number) }),
              ),
            ),
          );
        }
        for (const n of people) {
          const { x, z } = n.position;
          if (!on(x, z)) continue;
          const mark = marks[n.id];
          const role = (n.sub ?? '').toLowerCase();
          const say = mark === '!' ? ', has a job for you' : mark === '?' ? ', waiting to hear from you' : '';
          const el = at(
            x,
            z,
            h(
              'span',
              { class: 'vsc-map-npc', attrs: { title: role ? `${n.title}, ${role}` : n.title, role: 'img', 'aria-label': `${n.title}${role ? `, ${role}` : ''}${say}`, 'data-test': `map-npc-${n.id}` } },
              h('i', { text: initialOf(n.title) }),
              mark ? h('b', { class: mark === '?' ? 'is-collect' : '', text: mark }) : null,
            ),
          );
          shown.push({ el, x, z });
          markers.push(el);
        }

        // a length for the scale bar that stays readable at this level
        const metres = [100, 50, 20, 10].find((m) => m <= W / 4.5) ?? 10;
        const scale = h('span', { class: 'vsc-map-scale vsc-num', text: `${metres} m` });
        scale.style.width = `${(metres / W) * 100}%`;
        fill(sheet, plan(view, whole, parts), ...markers, you, h('span', { class: 'vsc-map-north', attrs: { 'aria-hidden': 'true' } }, 'N'), scale);
        sheet.setAttribute('aria-label', `Map of ${close ? `the ${chosen.name}` : parts.length > 1 ? 'the whole museum' : 'the campus'}, north at the top`);
        sheet.dataset.view = close ? chosen.id : 'all';
        sheet.classList.toggle('is-all', !close);
        // (a world of one part, the plain campus, has nothing to number)
        sheet.parentElement?.classList.toggle('is-all', !close && parts.length > 1);
        // as wide as fits, without growing taller than the panel can show
        sheet.style.aspectRatio = `${W} / ${H}`;
        sheet.style.setProperty('--shape', (W / H).toFixed(4));

        partBtn.textContent = chosen.name;
        allBtn.setAttribute('aria-pressed', String(!close));
        partBtn.setAttribute('aria-pressed', String(close));
        hint.textContent = parts.length < 2 ? '' : close ? (chosen === here() ? '' : `This is the ${chosen.name}.`) : 'Choose a part of the museum for a closer look.';
        hint.hidden = !hint.textContent;
        placed = '';
      };

      /** Turn the map to the whole museum or to one part of it. */
      function show(to: 'all' | 'part', part?: Part): void {
        const moved = sheet.contains(document.activeElement) || places.contains(document.activeElement);
        level = wanted = to;
        if (part) chosen = part;
        shell.sound('click');
        draw();
        // the button that was pressed may have gone with the old drawing: keep the keyboard's place
        if (moved) (to === 'all' ? allBtn : partBtn).focus();
      }

      const sample = (el: HTMLElement, text: string) => h('li', {}, el, h('span', { text }));
      const face = people.length ? initialOf(people[0].title) : '';
      const legend = h(
        'ul',
        { class: 'vsc-map-legend', attrs: { 'aria-label': 'Key' } },
        sample(h('span', { class: 'vsc-map-you is-sample' }, arrow(22)), 'You'),
        people.length ? sample(h('span', { class: 'vsc-map-npc is-sample' }, h('i', { text: face }), h('b', { text: '!' })), 'Has a job for you') : null,
        people.length ? sample(h('span', { class: 'vsc-map-npc is-sample' }, h('i', { text: face }), h('b', { class: 'is-collect', text: '?' })), 'Waiting to hear back') : null,
        sample(h('span', { class: 'vsc-map-station is-sample' }, h('i', { class: 'vsc-num', text: '1' })), 'Station, with its number'),
        sample(h('span', { class: 'vsc-map-station is-done is-sample' }, icon(ICON.tick, 14)), 'Station stamped'),
        spots('game').length ? sample(h('span', { class: 'vsc-map-game is-sample' }, icon(ICON.star, 13)), 'Mini-game') : null,
        spots('herb').some((a) => isHerb(a.id)) ? sample(h('span', { class: 'vsc-map-herb is-sample' }, icon(ICON.leaf, 14)), 'Herb found') : null,
        spots('herb').some((a) => !isHerb(a.id)) ? sample(h('span', { class: 'vsc-map-herb is-sample' }, icon(HUD_ICON.find, 14)), 'Found for a quest') : null,
        whole.minX < QUAY_X ? sample(h('span', { class: 'vsc-map-sea-sample' }), 'Sea') : null,
      );
      // the parts by number, beside the map of the whole museum: a name does the same as the part itself on the map
      const places = h(
        'ol',
        { class: 'vsc-map-places', attrs: { 'aria-label': 'The parts of the museum by number' } },
        ...[...parts].sort((a, b) => a.number - b.number).map((p) => {
          const { got, all } = tally(p);
          return tintOf(h('li', {}, h('button', { attrs: { type: 'button', 'data-test': `map-place-${p.id}` }, on: { click: () => show('part', p) } }, h('em', { class: 'vsc-map-part-no vsc-num', text: String(p.number) }), h('b', { text: p.name }), all ? h('i', { class: 'vsc-num', text: `${got} of ${all}` }) : null)), p);
        }),
      );

      const frameOf = h('div', { class: 'vsc-map' }, h('div', { class: 'vsc-map-bar' }, h('div', { class: 'vsc-map-says' }, where, hint), views), sheet, h('div', { class: 'vsc-map-key' }, places, legend));
      body.append(frameOf);

      /** A way out near a corner of the sheet steps in until its name is whole, and the north arrow moves to the other corner if it lies there. */
      const fitWays = (): void => {
        const W = sheet.clientWidth;
        let corner = false;
        for (const el of sheet.querySelectorAll<HTMLElement>('.vsc-map-way')) {
          const upDown = el.classList.contains('is-n') || el.classList.contains('is-s');
          const half = el.offsetWidth / 2;
          const x = el.offsetLeft - parseFloat(el.style.marginLeft || '0');
          if (upDown) el.style.marginLeft = `${(clamp(x, half + 4, W - half - 4) - x).toFixed(1)}px`;
          const right = el.offsetLeft + (upDown ? half : el.classList.contains('is-e') ? 0 : el.offsetWidth);
          if (el.classList.contains('is-n') || el.offsetTop < 60) corner ||= right > W - 44;
        }
        sheet.classList.toggle('is-north-left', corner);
      };

      /**
       * On a phone the map is a few pixels to the metre, so someone standing next to the student would sit
       * under the arrow. Their marker steps out along the line from the student, just far enough to clear it.
       */
      const spread = (px: number, pz: number, perMetre: number): void => {
        const key = `${px.toFixed(1)},${pz.toFixed(1)},${perMetre.toFixed(3)},${you.hidden}`;
        if (key === placed) return;
        placed = key;
        fitWays();
        const mine = you.offsetWidth / 2;
        for (const n of shown) {
          let dx = (n.x - px) * perMetre;
          let dz = (n.z - pz) * perMetre;
          const d = Math.hypot(dx, dz);
          const clear = mine + n.el.offsetWidth / 2 + 4;
          let shift = 0;
          if (!you.hidden && d < clear) {
            // on the very same spot there is no line to follow: step east
            if (d < 0.5) [dx, dz] = [1, 0];
            shift = (clear - d) / Math.hypot(dx, dz);
          }
          // by the edge of the sheet the marker steps in, so that its "!" is whole
          const half = n.el.offsetWidth / 2;
          const [x, z] = [(n.x - view.minX) * perMetre, (n.z - view.minZ) * perMetre];
          const [mx, mz] = [clamp(x + dx * shift, half + 2, sheet.clientWidth - half - 11) - x, clamp(z + dz * shift, half + 11, sheet.clientHeight - half - 2) - z];
          n.el.style.marginLeft = `${mx.toFixed(1)}px`;
          n.el.style.marginTop = `${mz.toFixed(1)}px`;
        }
      };
      // keep the arrow on the student (they stand still while the map is open, but the facing may still settle)
      const follow = (): void => {
        const p = game.player.position;
        at(p.x, p.z, you);
        you.hidden = !inside(view, p.x, p.z);
        you.style.setProperty('--turn', `${180 - (game.player.facing * 180) / Math.PI}deg`);
        const wide = sheet.clientWidth;
        if (wide) {
          // markers shrink with the map: full size from about 5 pixels to the metre, dots below about 2.6
          const perMetre = wide / (view.maxX - view.minX);
          sheet.classList.toggle('is-tiny', perMetre < 2.6);
          sheet.classList.toggle('is-small', perMetre >= 2.6 && perMetre < 5);
          spread(p.x, p.z, perMetre);
        }
        const text = `You are ${placeName(p.x, p.z)}.`;
        if (text !== said) where.textContent = said = text;
        frame = requestAnimationFrame(follow);
      };
      draw();
      follow();
      return () => cancelAnimationFrame(frame);
    },
  });
}
