// Name tags pinned to places in the world: the characters, things once found, the ways into the halls, the
// stations and the mini-game posts. Each tag is HTML, moved every frame to where its place falls on screen. A place that
// lies behind a building or a wall has no tag until it can be seen.
import { LAYOUT } from '../world/campus/layout';
import { declutter } from './declutter';
import { h } from './dom';
import './labels.css';
import { PARTS, partAt, partOf, tintOf } from './places';
import type { UiShell } from './shell';
import type { UiDeps } from './types';

/** the parts that open on to another part and not on to the campus or its paths */
const outside = new Map<string, string>(LAYOUT.halls.filter((g) => PARTS.some((p) => p.id === (g.from as string))).map((g) => [g.id, g.from]));

export function mount(shell: UiShell, { game }: UiDeps): void {
  const layer = h('div', { class: 'vsc-tags', attrs: { 'aria-hidden': 'true' } });
  shell.hud.prepend(layer);

  const tags = game.anchors.map((anchor) => {
    const name = h('strong', { text: anchor.title });
    const sub = h('span', { text: anchor.sub ?? '' });
    const el = h('div', { class: `vsc-tag is-${anchor.kind}`, attrs: { 'data-tag': anchor.id } }, name, sub);
    sub.hidden = !anchor.sub;
    el.hidden = true;
    // a hall's tag is in the hall's colour, as on its signs and in the passport
    if (anchor.kind === 'hall') tintOf(el, partOf(anchor.id));
    layer.append(el);
    // x to hidden: its box on the screen, for declutter(); `clear` eases from 0 (left out) to 1
    return { anchor, el, name, sub, text: anchor.sub ?? '', through: anchor.id, x: 0, y: 0, w: 0, h: 0, far: 0, hidden: false, clear: 1, seen: true, fresh: true };
  });

  const at = { x: 0, y: 0 };
  const shown: typeof tags = [];
  let frame = 0;
  // the station whose name stands with the prompt at the foot of the screen (see hud.ts)
  let prompted = '';
  game.events.on('prompt', (p) => (prompted = p?.kind === 'station' ? p.id : ''));
  game.events.on('frame', () => {
    const exploring = game.mode === 'explore';
    const p = game.player.position;
    shown.length = 0;
    frame++;
    for (const [i, t] of tags.entries()) {
      const a = t.anchor;
      const d = Math.hypot(a.position.x - p.x, a.position.z - p.z);
      // a station's tag steps aside when the prompt takes over, which then shows the name
      const tooClose = a.kind === 'station' && a.id === prompted;
      const show = exploring && d < a.range && !tooClose && a.visible() && game.toScreen(a.position, at);
      if (t.el.hidden === show) {
        t.el.hidden = !show;
        if (show) {
          t.w = 0;
          t.clear = 0;
          t.hidden = false;
          t.fresh = true;
        }
      }
      if (!show) continue;
      if (a.kind === 'hall') {
        // the tag over an opening names what lies through it: the hall from outside, and from inside the hall whatever
        // it opens on to, the campus or another part
        const through = partAt(p.x, p.z).id === a.id ? (outside.get(a.id) ?? PARTS[0].id) : a.id;
        if (through !== t.through) {
          t.through = through;
          t.name.textContent = through === a.id ? a.title : partOf(through).name;
          tintOf(t.el, partOf(through));
          t.w = 0;
        }
      }
      // (what a tag says of a hall is not said of the campus)
      const sub = a.kind === 'hall' && t.through !== a.id ? '' : (a.sub ?? '');
      if (sub !== t.text) {
        t.text = sub;
        t.sub.textContent = t.text;
        t.sub.hidden = !t.text;
        t.w = 0;
      }
      // measured only when it comes up or its words change
      if (!t.w) {
        t.w = t.el.offsetWidth;
        t.h = t.el.offsetHeight;
        // tell the game how tall a character's tag is, so quest markers float above it
        if (a.kind === 'npc') game.tagClearance = t.h + 4;
      }
      // what stands between is looked up every few frames, each tag in its turn
      if (t.fresh || (frame + i) % 5 === 0) t.seen = game.inSight(a.position, t.w, t.h);
      t.fresh = false;
      t.x = at.x;
      t.y = at.y;
      t.far = d;
      shown.push(t);
    }
    // (a tag that is out of sight does not keep another one from being read)
    declutter(shown.filter((t) => t.seen));
    for (const t of shown) {
      t.clear += ((t.hidden || !t.seen ? 0 : 1) - t.clear) * 0.2;
      // fade in over the outer quarter of the range
      const { range } = t.anchor;
      const strength = Math.min(1, (range - t.far) / (range * 0.25)) * (t.clear < 0.02 ? 0 : t.clear);
      t.el.style.opacity = strength.toFixed(3);
      t.el.style.visibility = strength ? '' : 'hidden';
      t.el.style.transform = `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  });
}
