// Name tags pinned to places in the world: the two characters, herbs once found, hall gateways and stations.
// Each tag is HTML, moved every frame to where its place falls on screen.
import { h } from './dom';
import './labels.css';
import type { UiShell } from './shell';
import type { UiDeps } from './types';

export function mount(shell: UiShell, { game }: UiDeps): void {
  const layer = h('div', { class: 'vsc-tags', attrs: { 'aria-hidden': 'true' } });
  shell.hud.prepend(layer);

  const tags = game.anchors.map((anchor) => {
    const sub = h('span', { text: anchor.sub ?? '' });
    const el = h('div', { class: `vsc-tag is-${anchor.kind}`, attrs: { 'data-tag': anchor.id } }, h('strong', { text: anchor.title }), sub);
    sub.hidden = !anchor.sub;
    el.hidden = true;
    layer.append(el);
    return { anchor, el, sub, text: anchor.sub ?? '' };
  });

  const at = { x: 0, y: 0 };
  game.events.on('frame', () => {
    const exploring = game.mode === 'explore';
    const p = game.player.position;
    for (const t of tags) {
      const a = t.anchor;
      const d = Math.hypot(a.position.x - p.x, a.position.z - p.z);
      // a station's tag steps aside once the player is close enough for the prompt to take over
      const tooClose = a.kind === 'station' && d < 2.2;
      const show = exploring && d < a.range && !tooClose && a.visible() && game.toScreen(a.position, at);
      if (t.el.hidden === show) {
        t.el.hidden = !show;
        // tell the game how tall a character's tag is, so quest markers float above it
        if (show && a.kind === 'npc') game.tagClearance = t.el.offsetHeight + 4;
      }
      if (!show) continue;
      if ((a.sub ?? '') !== t.text) {
        t.text = a.sub ?? '';
        t.sub.textContent = t.text;
        t.sub.hidden = !t.text;
      }
      // fade in over the outer quarter of the range
      t.el.style.opacity = String(Math.min(1, ((a.range - d) / (a.range * 0.25)) * 1.0));
      t.el.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  });
}
