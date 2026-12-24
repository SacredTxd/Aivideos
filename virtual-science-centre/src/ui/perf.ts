// Performance readout: F3 shows the frame rate and what the renderer is drawing, set against the budgets.
// Adding ?perf=1 to the address shows it from the start.
import type { PerfInfo } from '../app/game';
import { fill, h } from './dom';
import './panels/panels.css';
import type { UiShell } from './shell';
import type { UiDeps } from './types';

/** budgets from the build brief: draw calls per frame, and triangles at the high and low presets */
const MAX_CALLS = 150;
const MAX_TRIANGLES = { high: 500_000, medium: 500_000, low: 200_000 } as const;

const thousands = (n: number): string => (n >= 10_000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

export function mount(_shell: UiShell, { game, input, root }: UiDeps): void {
  const el = h('div', { class: 'vsc-perf', attrs: { 'data-test': 'perf', 'aria-hidden': 'true', hidden: true } });
  root.append(el);
  let on = false;
  let last: PerfInfo | null = null;

  const line = (label: string, value: string, over = false) => h('div', { class: over ? 'is-over' : '' }, h('span', { text: label }), h('b', { text: value }));
  const draw = (): void => {
    if (!on) return;
    if (!last) {
      fill(el, line('fps', '…'));
      return;
    }
    const budget = MAX_TRIANGLES[last.quality];
    fill(
      el,
      line('fps', String(last.fps), last.fps < 30),
      line('draw calls', `${last.calls} / ${MAX_CALLS}`, last.calls > MAX_CALLS),
      line('triangles', `${thousands(last.triangles)} / ${thousands(budget)}`, last.triangles > budget),
      line('textures', String(last.textures)),
      line('geometries', String(last.geometries)),
      line('quality', last.quality),
      line('pixels for each CSS pixel', last.sharpness.toFixed(2)),
    );
  };
  const show = (value: boolean): void => {
    on = value;
    el.hidden = !on;
    draw();
  };

  game.events.on('perf', (p) => {
    last = p;
    draw();
  });
  input.on('perf', () => show(!on));
  if (new URLSearchParams(location.search).has('perf')) show(true);
}
