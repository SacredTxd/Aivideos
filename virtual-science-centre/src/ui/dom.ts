// Small helpers for building the interface without a framework.

type Child = Node | string | null | undefined | false;

export interface Props {
  class?: string;
  text?: string;
  /** set as attributes (aria-*, data-*, type, title ...) */
  attrs?: Record<string, string | number | boolean | undefined>;
  on?: { [K in keyof HTMLElementEventMap]?: (e: HTMLElementEventMap[K]) => void };
}

/** Create an element: h('button', { class: 'vsc-btn', text: 'Next', on: { click } }). */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props.class) el.className = props.class;
  if (props.text !== undefined) el.textContent = props.text;
  if (props.attrs) for (const [k, v] of Object.entries(props.attrs)) if (v !== undefined && v !== false) el.setAttribute(k, v === true ? '' : String(v));
  if (props.on) for (const [k, fn] of Object.entries(props.on)) el.addEventListener(k, fn as EventListener);
  for (const c of children) if (c) el.append(c);
  return el;
}

/** Replace an element's children. */
export function fill(el: Element, ...children: Child[]): void {
  el.replaceChildren(...children.filter((c): c is Node | string => !!c));
}

/** An inline SVG icon from path data drawn on a 24 x 24 grid. */
export function icon(path: string, size = 20): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', path);
  svg.append(p);
  return svg;
}

/** A button that takes one step when it is pressed, and goes on stepping while it is held down. */
export function holdToStep(b: HTMLElement, step: () => void, every = 140): void {
  let wait = 0;
  let repeat = 0;
  let stepped = false;
  const stop = (): void => {
    window.clearTimeout(wait);
    window.clearInterval(repeat);
  };
  const again = (): void => {
    if (!b.isConnected) return stop();
    stepped = true;
    step();
  };
  b.addEventListener('pointerdown', () => {
    stop();
    stepped = false;
    wait = window.setTimeout(() => (repeat = window.setInterval(again, every)), 420);
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur'] as const) b.addEventListener(ev, stop);
  b.addEventListener('click', (e) => {
    // the click that ends a long press is not one step more; that of a key (`detail` 0) always is a step
    if (!stepped || e.detail === 0) step();
    stepped = false;
  });
}

/** True on devices whose main pointer is a finger. */
export const isTouch = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
