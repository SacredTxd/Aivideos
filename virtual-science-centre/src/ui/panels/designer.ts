// Character designer: pick skin, hair, headwear, glasses, outfit and colours, and see each change at once on the
// student's own character. The camera steps round to the front and the character can be turned by dragging.
// Every student makes their character once, before they first go in; after that the mirror in the main building opens it.
import * as THREE from 'three';
import type { CameraShot } from '../../core/types';
import { DEFAULT_LOOK, type Look, type LookOption } from '../../player/avatarTypes';
import { fill, h } from '../dom';
import type { UiShell } from '../shell';
import { play } from '../sound';
import type { UiDeps } from '../types';
import './panels.css';
import { ICON, button } from './parts';

const GROUPS: [keyof Look, string][] = [
  ['skin', 'Skin'],
  ['hair', 'Hair'],
  ['hairColour', 'Hair colour'],
  ['headwear', 'Headwear'],
  ['glasses', 'Glasses'],
  ['outfit', 'Outfit'],
  ['topColour', 'Top colour'],
  ['bottomColour', 'Bottom colour'],
];

/** how much of the character must fit in the free part of the screen, in metres, with room to spare */
const FIT_HEIGHT = 2.5;
const FIT_WIDTH = 1.5;

export function register(shell: UiShell, { game, store, avatars }: UiDeps): void {
  const options = avatars.LOOK_OPTIONS;
  /** a saved look can be older than the option lists, so keep every index inside its list */
  const tidy = (look: Look): Look => {
    const out = { ...look };
    for (const [key] of GROUPS) out[key] = Math.min(Math.max(0, out[key] | 0), Math.max(0, options[key].length - 1));
    return out;
  };

  shell.register('designer', {
    title: 'Design your character',
    seeThrough: true,
    // the first time there is no way round it: the only way out is the button at its foot
    get locked() {
      return !store.data.look;
    },
    render(body) {
      const first = !store.data.look;
      let look = tidy(store.data.look ?? DEFAULT_LOOK);
      const player = game.player;
      const groups = h('div', { class: 'vsc-look-groups' });

      const apply = (next: Look): void => {
        look = next;
        game.setLook(look);
        draw();
      };

      function choice(key: keyof Look, o: LookOption, i: number): HTMLElement {
        const on = look[key] === i;
        const b = h('button', {
          class: o.swatch ? 'vsc-swatch' : 'vsc-look-option',
          text: o.swatch ? undefined : o.name,
          attrs: { type: 'button', 'aria-pressed': String(on), 'aria-label': o.swatch ? o.name : undefined, title: o.swatch ? o.name : undefined, 'data-test': `look-${key}-${i}` },
          on: {
            click: () => {
              play('click');
              apply({ ...look, [key]: i });
              // drawing again replaces the buttons, so put the focus back on the one just chosen
              groups.querySelector<HTMLElement>(`[data-test="look-${key}-${i}"]`)?.focus();
            },
          },
        });
        if (o.swatch) b.style.setProperty('--swatch', o.swatch);
        return b;
      }

      function draw(): void {
        fill(
          groups,
          ...GROUPS.filter(([key]) => options[key].length > 1).map(([key, title]) =>
            h('fieldset', { class: 'vsc-look-group' }, h('legend', { class: 'vsc-eyebrow' }, title, h('span', { class: 'vsc-look-current', text: options[key][look[key]]?.name ?? '' })), h('div', { class: 'vsc-look-choices' }, ...options[key].map((o, i) => choice(key, o, i)))),
          ),
        );
      }
      draw();

      const surprise = (): void => {
        const next = { ...look };
        for (const [key] of GROUPS) next[key] = Math.floor(Math.random() * options[key].length);
        apply(next);
      };

      // the choice is kept even when nothing was changed, so the question is asked once only
      const done = (): void => {
        game.setLook(look);
        shell.close();
      };

      body.append(
        h(
          'div',
          { class: 'vsc-look' },
          first
            ? h('div', { class: 'vsc-look-first', attrs: { 'data-test': 'look-first' } }, h('span', { class: 'vsc-eyebrow', text: 'Before you go in' }), h('h2', { class: 'vsc-display', text: 'Make your character' }), h('p', { class: 'vsc-muted', text: 'This is you in the science centre. You can change it later at the mirror in the main building.' }))
            : null,
          h('p', { class: 'vsc-muted vsc-look-hint', text: 'Drag the view to turn your character round.' }),
          groups,
          h('div', { class: 'vsc-panel-foot vsc-look-foot' }, button('Surprise me', { icon: ICON.shuffle, test: 'look-surprise', on: surprise }), button(first ? 'Go in' : 'Done', { kind: 'primary', icon: ICON.tick, test: 'look-done', autofocus: true, on: done })),
        ),
      );

      // --- the camera: in front of the character, framed in the part of the screen the panel leaves free
      const frame = body.closest<HTMLElement>('.vsc-panel');
      const savedFacing = player.facing;
      const yaw = player.camYaw; // the side the follow camera is on, which is known to be clear
      const head = new THREE.Vector3(player.position.x, player.position.y + 1.45, player.position.z);
      let clear = game.camera.position.distanceTo(head);
      if (!(clear > 1.2 && clear < 9.5)) clear = 4;
      player.facing = yaw + 0.3;
      const shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 35 };
      const up = new THREE.Vector3(0, 1, 0);
      const f = new THREE.Vector3();
      const r = new THREE.Vector3();
      const u = new THREE.Vector3();
      const middle = new THREE.Vector3();

      const aim = (): void => {
        const vw = Math.max(1, innerWidth);
        const vh = Math.max(1, innerHeight);
        const box = frame?.getBoundingClientRect();
        // free area: beside a docked panel, or above a bottom sheet
        let free = { x: 0, y: 0, w: vw, h: vh };
        if (box && box.width > 0) free = box.width > vw * 0.7 ? { x: 0, y: 0, w: vw, h: Math.max(80, box.top) } : { x: 0, y: 0, w: Math.max(80, box.left), h: vh };
        const nx = ((free.x + free.w / 2) / vw) * 2 - 1;
        const ny = 1 - ((free.y + free.h / 2) / vh) * 2;
        const aspect = vw / vh;
        // half the height the whole view must show at the character for them to fit the free area
        const half = Math.max((FIT_HEIGHT / 2) * (vh / free.h), ((FIT_WIDTH / 2) * (vw / free.w)) / aspect);
        let fov = 35;
        let d = half / Math.tan(THREE.MathUtils.degToRad(fov / 2));
        if (d > clear) {
          d = Math.max(2.2, clear);
          fov = Math.min(75, THREE.MathUtils.radToDeg(2 * Math.atan(half / d)));
        }
        const p = player.position;
        middle.set(p.x, p.y + 0.9, p.z);
        shot.position.set(p.x + Math.sin(yaw) * d, p.y + 1.25, p.z + Math.cos(yaw) * d);
        f.copy(middle).sub(shot.position);
        const reach = f.length();
        f.normalize();
        r.crossVectors(f, up).normalize();
        u.crossVectors(r, f);
        const t = Math.tan(THREE.MathUtils.degToRad(fov / 2));
        f.addScaledVector(r, -nx * t * aspect).addScaledVector(u, -ny * t).normalize();
        shot.target.copy(shot.position).addScaledVector(f, reach);
        shot.fov = fov;
      };
      aim();
      player.setShot(shot);
      addEventListener('resize', aim);
      const watcher = typeof ResizeObserver === 'function' && frame ? new ResizeObserver(aim) : null;
      if (watcher && frame) watcher.observe(frame);

      // --- drag on the view to turn the character
      const view = document.getElementById('view');
      let dragging: number | null = null;
      let lastX = 0;
      const down = (e: PointerEvent): void => {
        dragging = e.pointerId;
        lastX = e.clientX;
      };
      const move = (e: PointerEvent): void => {
        if (dragging !== e.pointerId) return;
        player.facing += (e.clientX - lastX) * 0.012;
        lastX = e.clientX;
      };
      const lift = (e: PointerEvent): void => {
        if (dragging === e.pointerId) dragging = null;
      };
      view?.addEventListener('pointerdown', down);
      addEventListener('pointermove', move);
      addEventListener('pointerup', lift);
      addEventListener('pointercancel', lift);
      view?.classList.add('vsc-turnable');

      return () => {
        removeEventListener('resize', aim);
        watcher?.disconnect();
        view?.removeEventListener('pointerdown', down);
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', lift);
        removeEventListener('pointercancel', lift);
        view?.classList.remove('vsc-turnable');
        player.setShot(null);
        player.facing = savedFacing;
      };
    },
  });
}
