// Map (M): a plan of the campus drawn from the layout, north up, with the student, the characters,
// the station, the herbs found so far and the hall gateways.
import { QUESTS } from '../../game/data';
import { currentStep, questStatus } from '../../game/quests';
import type { SaveData } from '../../progress/store';
import { loadStations } from '../../stations/registry';
import { LAYOUT } from '../../world/campus/layout';
import { h, icon } from '../dom';
import type { UiShell } from '../shell';
import type { UiDeps } from '../types';
import './panels.css';
import { ICON, svg } from './parts';

type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };

const L = LAYOUT;
const B = L.building;
/** the piece of the world the map shows, in metres: a margin around the grounds and the entrance building */
const VIEW = { minX: L.bounds.minX - 2, maxX: L.bounds.maxX + 2, minZ: B.front - B.depth - 2, maxZ: L.bounds.maxZ + 2 };
const W = VIEW.maxX - VIEW.minX;
const H = VIEW.maxZ - VIEW.minZ;
const LINK: Rect = { minX: L.garden.maxX, maxX: L.playground.minX, minZ: L.linkZ - 1.2, maxZ: L.linkZ + 1.2 };

const inside = (r: Rect, x: number, z: number): boolean => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;

/** Where the student is, in words. */
export function placeName(x: number, z: number): string {
  if (inside(L.garden, x, z)) return 'in the herb garden';
  if (inside(L.playground, x, z)) return 'in the playground';
  if (inside(L.plaza, x, z)) return 'on the forecourt';
  if (inside(L.promenade, x, z) || inside(L.mainPath, x, z) || inside(LINK, x, z)) return 'on the paths';
  return 'on the grass';
}

/** Which characters have a quest to give ('!') or are waiting to hear back ('?'), as the markers above their heads show. */
function questMarks(save: SaveData): Record<string, '!' | '?' | ''> {
  const out: Record<string, '!' | '?' | ''> = {};
  for (const n of L.npcs) {
    const mine = QUESTS.filter((q) => q.giver === n.id);
    const collect = mine.some((q) => {
      const step = currentStep(save, q);
      return !!step && q.steps[step.index].kind === 'talk' && q.steps[step.index].targets.includes(n.id);
    });
    const active = mine.some((q) => questStatus(save, q) === 'active');
    const offer = !active && mine.some((q) => questStatus(save, q) === 'available');
    out[n.id] = collect ? '?' : offer ? '!' : '';
  }
  return out;
}

/** Herbs the student has found: every target reached in a 'find' step, during the quest or after it. */
function herbsFound(save: SaveData): Set<string> {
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

/** The ground plan, in world metres (x east, z south, so north is up). */
function plan(): SVGElement {
  const building: Rect = { minX: B.x - B.width / 2, maxX: B.x + B.width / 2, minZ: B.front - B.depth, maxZ: B.front };
  const beds = L.herbs.map((b) => svg('rect', { x: b.x - 1.3, y: b.z - 0.7, width: 2.6, height: 1.4, rx: 0.3, class: 'vsc-map-bed' }));
  const gates = L.gateways.map((g) => {
    const side = Math.abs(Math.sin(g.yaw)) > 0.5;
    return svg('rect', { x: g.x - (side ? 0.7 : 2.8), y: g.z - (side ? 2.8 : 0.7), width: side ? 1.4 : 5.6, height: side ? 5.6 : 1.4, rx: 0.5, class: 'vsc-map-gate' });
  });
  return svg(
    'svg',
    { viewBox: `${VIEW.minX} ${VIEW.minZ} ${W} ${H}`, class: 'vsc-map-plan', 'aria-hidden': 'true', preserveAspectRatio: 'none' },
    rect(L.bounds, 'vsc-map-grass', 2),
    rect(building, 'vsc-map-building', 0.8),
    rect(L.plaza, 'vsc-map-paving'),
    rect(L.promenade, 'vsc-map-path'),
    rect(L.mainPath, 'vsc-map-path'),
    rect(LINK, 'vsc-map-path'),
    rect(L.garden, 'vsc-map-garden', 1.2),
    rect(L.playground, 'vsc-map-play', 1.2),
    ...beds,
    svg('line', { x1: L.seesaw.x - 2.5, y1: L.seesaw.z, x2: L.seesaw.x + 2.5, y2: L.seesaw.z, class: 'vsc-map-seesaw' }),
    svg('circle', { cx: L.seesaw.x, cy: L.seesaw.z, r: 0.5, class: 'vsc-map-pivot' }),
    svg('rect', { x: L.totem.x - 0.7, y: L.totem.z - 0.4, width: 1.4, height: 0.8, class: 'vsc-map-totem' }),
    ...gates,
  );
}

export function register(shell: UiShell, { game, store }: UiDeps): void {
  const stations = loadStations().filter((s) => s.hall === 'campus');

  shell.register('map', {
    title: 'Map',
    wide: true,
    render(body) {
      const save = store.data;
      const marks = questMarks(save);
      const found = herbsFound(save);
      /** an HTML marker placed by world position, so it keeps its size whatever the map's size */
      const at = (x: number, z: number, el: HTMLElement): HTMLElement => {
        el.style.left = `${((x - VIEW.minX) / W) * 100}%`;
        el.style.top = `${((z - VIEW.minZ) / H) * 100}%`;
        return el;
      };
      const label = (x: number, z: number, text: string, cls = '') => at(x, z, h('span', { class: `vsc-map-label ${cls}`, text }));

      const you = at(0, 0, h('span', { class: 'vsc-map-you', attrs: { 'data-test': 'map-you', role: 'img', 'aria-label': 'You are here' } }, svg('svg', { viewBox: '-12 -12 24 24', width: 30, height: 30, 'aria-hidden': 'true' }, svg('path', { d: 'M0 -10L7.5 8L0 4L-7.5 8Z' }))));
      const where = h('p', { class: 'vsc-map-where', attrs: { 'data-test': 'map-where', 'aria-live': 'polite' } });

      /** the people on the map, kept so their markers can step out from under the arrow (see follow) */
      const people: { el: HTMLElement; x: number; z: number }[] = [];
      const markers: HTMLElement[] = [
        label(B.x, B.front - B.depth / 2, 'Entrance building', 'is-area'),
        label(L.plaza.minX + 6, L.plaza.minZ + 3, 'Forecourt', 'is-area'),
        // the two area names sit on the grass strip just north of each area, clear of the markers inside
        label((L.garden.minX + L.garden.maxX) / 2, L.garden.minZ - 1.5, 'Herb garden', 'is-area'),
        label((L.playground.minX + L.playground.maxX) / 2, L.playground.minZ - 1.5, 'Playground', 'is-area'),
        ...L.gateways.map((g) => label(g.x, g.z, g.name, `is-gate is-${g.id}`)),
        ...L.herbs.filter((b) => found.has(b.id)).map((b) => at(b.x, b.z, h('span', { class: 'vsc-map-herb', attrs: { title: b.name, role: 'img', 'aria-label': `${b.name}, found`, 'data-test': `map-herb-${b.id}` } }, icon(ICON.leaf, 14)))),
        ...stations.map((s) => {
          const done = !!save.stamps[s.id];
          return at(s.position[0], s.position[2], h('span', { class: `vsc-map-station${done ? ' is-done' : ''}`, attrs: { title: s.title, role: 'img', 'aria-label': `Station: ${s.title}${done ? ' (stamped)' : ''}`, 'data-test': `map-station-${s.id}` } }, done ? icon(ICON.tick, 14) : null));
        }),
        ...L.npcs.map((n) => {
          const mark = marks[n.id];
          const say = mark === '!' ? ', has a job for you' : mark === '?' ? ', waiting to hear from you' : '';
          const el = at(n.x, n.z, h('span', { class: 'vsc-map-npc', attrs: { title: `${n.name}, ${n.role.toLowerCase()}`, role: 'img', 'aria-label': `${n.name}, ${n.role.toLowerCase()}${say}`, 'data-test': `map-npc-${n.id}` } }, n.name.replace(/^Mr |^Ms |^Mrs |^Dr /, '').charAt(0), mark ? h('b', { class: mark === '?' ? 'is-collect' : '', text: mark }) : null));
          people.push({ el, x: n.x, z: n.z });
          return el;
        }),
        you,
      ];

      const legendItem = (sample: HTMLElement, text: string) => h('li', {}, sample, h('span', { text }));
      const legend = h(
        'ul',
        { class: 'vsc-map-legend', attrs: { 'aria-label': 'Key' } },
        legendItem(h('span', { class: 'vsc-map-you is-sample' }, svg('svg', { viewBox: '-12 -12 24 24', width: 22, height: 22, 'aria-hidden': 'true' }, svg('path', { d: 'M0 -10L7.5 8L0 4L-7.5 8Z' }))), 'You'),
        legendItem(h('span', { class: 'vsc-map-npc is-sample' }, 'K', h('b', { text: '!' })), 'Has a job for you'),
        legendItem(h('span', { class: 'vsc-map-npc is-sample' }, 'K', h('b', { class: 'is-collect', text: '?' })), 'Waiting to hear back'),
        legendItem(h('span', { class: 'vsc-map-station is-sample' }), 'Station'),
        legendItem(h('span', { class: 'vsc-map-station is-done is-sample' }, icon(ICON.tick, 14)), 'Station stamped'),
        legendItem(h('span', { class: 'vsc-map-herb is-sample' }, icon(ICON.leaf, 14)), 'Herb found'),
        legendItem(h('span', { class: 'vsc-map-gate-sample' }), 'Hall gateway, opening soon'),
      );

      const scale = h('span', { class: 'vsc-map-scale', text: '10 m' });
      scale.style.width = `${(10 / W) * 100}%`;
      const sheet = h('div', { class: 'vsc-map-sheet', attrs: { role: 'group', 'aria-label': 'Map of the campus, north at the top' } }, plan(), ...markers, h('span', { class: 'vsc-map-north', attrs: { 'aria-hidden': 'true' } }, 'N'), scale);
      // as wide as fits, without growing taller than the panel can show
      sheet.style.aspectRatio = `${W} / ${H}`;
      sheet.style.width = `min(100%, calc(64vh * ${(W / H).toFixed(4)}))`;
      body.append(h('div', { class: 'vsc-map' }, where, sheet, legend));

      // keep the arrow on the student (they stand still while the map is open, but the facing may still settle)
      let frame = 0;
      let said = '';
      let placed = '';
      /**
       * On a phone the map is a few pixels to the metre, so someone standing next to the student would sit
       * under the arrow. Their marker steps out along the line from the student, just far enough to clear it.
       */
      const spread = (px: number, pz: number): void => {
        const wide = sheet.clientWidth;
        const key = `${px.toFixed(1)},${pz.toFixed(1)},${wide}`;
        if (!wide || key === placed) return;
        placed = key;
        const scale = wide / W;
        const mine = you.offsetWidth / 2;
        for (const n of people) {
          let dx = (n.x - px) * scale;
          let dz = (n.z - pz) * scale;
          const d = Math.hypot(dx, dz);
          const clear = mine + n.el.offsetWidth / 2 + 4;
          let shift = 0;
          if (d < clear) {
            // on the very same spot there is no line to follow: step east
            if (d < 0.5) [dx, dz] = [1, 0];
            shift = (clear - d) / Math.hypot(dx, dz);
          }
          n.el.style.marginLeft = `${(dx * shift).toFixed(1)}px`;
          n.el.style.marginTop = `${(dz * shift).toFixed(1)}px`;
        }
      };
      const follow = (): void => {
        const p = game.player.position;
        at(p.x, p.z, you);
        spread(p.x, p.z);
        you.style.setProperty('--turn', `${180 - (game.player.facing * 180) / Math.PI}deg`);
        const text = `You are ${placeName(p.x, p.z)}.`;
        if (text !== said) where.textContent = said = text;
        frame = requestAnimationFrame(follow);
      };
      follow();
      return () => cancelAnimationFrame(frame);
    },
  });
}
