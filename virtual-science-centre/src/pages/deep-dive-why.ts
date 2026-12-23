// Dr Kavitha's model of the fish that burst: a deep-sea fish drawn so that its swim bladder shows. The student
// takes hold of the fish and moves it up and down by hand. The pressure, the space the gas takes and p₁V₁ = p₂V₂
// follow, and on the way up the wall of the swim bladder gives way. The figures are worked in deep-dive/model.ts.
import './deep-dive.css';
import { clamp, lerp, rng, TAU } from '../core/math';
import { fill, h, icon } from '../ui/dom';
import { BODY } from '../world/campus/base/signs';
import { curve, dot, light, rattailFish, round, shade, type C2 } from './deep-dive/animals';
import { gasTimes, totalPressure, WHY, WhyModel } from './deep-dive/model';
import type { Page } from './types';

/** "1.98", "51.1", "103.5" */
const times = (v: number): string => (v < 10 ? v.toFixed(2) : v.toFixed(1));

export const page: Page = {
  title: 'The fish and its swim bladder',
  full: true,
  render(body, api) {
    const model = new WhyModel();
    const canvas = h('canvas', { class: 'dive-view why-view', attrs: { role: 'img', 'aria-label': 'A deep-sea fish in the water, with its swim bladder showing. Move it up and down.' } });
    const water = h('div', { class: 'why-water' }, canvas);
    const depth = h('strong', {});
    const pressure = h('strong', {});
    const space = h('strong', {});
    const sum = h('p', { class: 'why-sum' });
    const says = h('p', { class: 'why-says', attrs: { role: 'status', 'aria-live': 'polite' } });

    /** the way the fish is being moved by a held button or key: -1 up, 1 down */
    let going = 0;
    const hold = (label: string, way: number, d: string, test: string) => {
      const b = h('button', { class: 'vsc-btn', attrs: { type: 'button', 'data-test': test } }, icon(d, 20), label);
      let pressed = false;
      b.addEventListener('pointerdown', (e) => {
        b.setPointerCapture(e.pointerId);
        pressed = true;
        going = way;
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(type, () => (going = 0));
      // a click without a pointer comes from the keyboard: one step
      b.addEventListener('click', () => {
        if (!pressed) move(model.at + way * WHY.step);
        pressed = false;
      });
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      return b;
    };
    const again = h('button', { class: 'vsc-btn', text: 'Start again', attrs: { type: 'button', 'data-test': 'why-again' }, on: { click: () => { model.again(); puffs.length = 0; tell(); } } });
    const side = h(
      'div',
      { class: 'why-side' },
      h('dl', {}, h('div', {}, h('dt', { text: 'Depth' }), h('dd', {}, depth)), h('div', {}, h('dt', { text: 'Pressure of water and air' }), h('dd', {}, pressure)), h('div', {}, h('dt', { text: 'Space the gas takes' }), h('dd', {}, space))),
      sum,
      says,
      h('div', { class: 'why-buttons' }, hold('Up', -1, 'M12 19V5M5 12l7-7 7 7', 'why-up'), hold('Down', 1, 'M12 5v14M5 12l7 7 7-7', 'why-down'), again),
      h('p', { class: 'why-note', text: 'In this model the temperature and the amount of gas stay the same, and the wall holds until the gas takes three times its space. In cod the wall gave way when the pressure fell quickly by 60 to 70 per cent, which is about the same. In the dive you saw the fish burst near the top. A real one can burst much deeper.' }),
      h('button', { class: 'vsc-btn is-primary', text: 'Back to the pier', attrs: { type: 'button', 'data-test': 'why-close' }, on: { click: () => api.close() } }),
    );
    const root = h('div', { class: 'dive why' }, water, side);
    Object.assign(root, { why: model });
    fill(body, root);

    const c = canvas.getContext('2d')!;
    let [w, hgt, dpr] = [1, 1, 1];
    const fit = () => {
      [w, hgt] = [Math.max(1, water.clientWidth), Math.max(1, water.clientHeight)];
      dpr = Math.min(2, Math.max(1, devicePixelRatio || 1));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(hgt * dpr);
    };
    const watcher = new ResizeObserver(fit);
    watcher.observe(water);
    fit();

    /* ---------------------------------------------------------------- moving the fish */

    const size = () => clamp(Math.min(w / 400, hgt / 400), 0.6, 1.5);
    const top = () => 62 * size();
    const low = () => hgt - 56 * size();
    const fishY = () => lerp(top(), low(), model.at);
    const fishX = () => Math.max(w * 0.54, 74 + 112 * size());
    let grabbed: { id: number; off: number } | null = null;

    function move(at: number): void {
      if (model.moveTo(at)) {
        api.sound('pop');
        torn = 0;
        const [x, y] = [fishX(), fishY()];
        const r = rng(7);
        for (let i = 0; i < 46; i++) puffs.push({ x: x + 22 * size() + (r() - 0.5) * 50, y: y + (r() - 0.5) * 22, r: 1.5 + r() * 5, vx: (r() - 0.5) * 70, left: 1.4 + r() * 2.2 });
      }
      tell();
    }
    const spot = (e: PointerEvent): [number, number] => {
      const b = canvas.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    canvas.addEventListener('pointerdown', (e) => {
      const [x, y] = spot(e);
      if (Math.abs(x - fishX()) > 135 * size() || Math.abs(y - fishY()) > 70 * size()) return;
      grabbed = { id: e.pointerId, off: y - fishY() };
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add('is-held');
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      const [x, y] = spot(e);
      if (grabbed?.id === e.pointerId) move((y - grabbed.off - top()) / (low() - top()));
      else canvas.style.cursor = Math.abs(x - fishX()) < 135 * size() && Math.abs(y - fishY()) < 70 * size() ? 'grab' : 'default';
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(type, () => {
      grabbed = null;
      canvas.classList.remove('is-held');
    });
    const onKey = (e: KeyboardEvent) => {
      const way = e.code === 'ArrowUp' || e.code === 'KeyW' ? -1 : e.code === 'ArrowDown' || e.code === 'KeyS' ? 1 : 0;
      if (!way || e.ctrlKey || e.metaKey || e.altKey) return;
      going = e.type === 'keydown' ? way : 0;
      e.preventDefault();
      e.stopPropagation();
    };
    const stop = () => (going = 0);
    addEventListener('keydown', onKey, true);
    addEventListener('keyup', onKey, true);
    addEventListener('blur', stop);

    /* ---------------------------------------------------------------- the words */

    const from = totalPressure(WHY.from);
    // (two decimals, as on the dive's gauge, would leave the two sides visibly unequal near the surface)
    const fourFigures = (pa: number): string => `${(pa / 1e6).toPrecision(4)} MPa`;
    let said = '';
    function tell(): void {
      const d = model.depth;
      depth.textContent = `${d < 0.05 ? 0 : d < 10 ? d.toFixed(1) : Math.round(d)} m`;
      pressure.textContent = fourFigures(model.pressure);
      space.textContent = model.at === 1 ? '1 (at 1000 m)' : `${times(model.volume)} times`;
      fill(sum, h('b', {}, 'p', h('sub', { text: '1' }), 'V', h('sub', { text: '1' }), ' = p', h('sub', { text: '2' }), 'V', h('sub', { text: '2' })), h('span', { text: `${fourFigures(from)} × 1 = ${fourFigures(model.pressure)} × ${times(model.volume)}` }));
      const text = model.burst
        ? model.at < 0.02
          ? `At the surface the gas would take ${times(gasTimes(WHY.from, 0))} times the space it had at 1000 m. The dashed line shows how large that is.`
          : `The wall of the swim bladder gave way at about ${Math.round(model.burstAt)} m, when the gas took ${WHY.bursts} times its space. Go on to the surface to see how much space the gas would take there.`
        : model.at > 0.97
          ? 'At 1000 m the water presses hard on the fish, and the gas is squeezed into a small space. Take hold of the fish and move it up.'
          : 'Less water presses on the fish here, so the gas expands. The fish cannot let it out quickly.';
      if (text !== said) says.textContent = said = text;
    }

    /* ---------------------------------------------------------------- the picture */

    const puffs: { x: number; y: number; r: number; vx: number; left: number }[] = [];
    let torn = 9;
    let t = 0;
    const GAS = ((): [number, number][] => {
      const r = rng(21);
      return Array.from({ length: 22 }, () => {
        const a = r() * TAU;
        const d = Math.sqrt(r()) * 0.84;
        return [Math.cos(a) * d, Math.sin(a) * d];
      });
    })();
    const snow = ((): [number, number, number][] => {
      const r = rng(4);
      return Array.from({ length: 60 }, () => [r(), r(), r()]);
    })();

    /** the fish with a window in its side, and the swim bladder in it. Lengths grow with the cube root of the volume */
    function fish(p: C2): void {
      const k = Math.cbrt(Math.min(model.volume, WHY.bursts));
      const swell = model.burst ? 1.12 : 1 + (k - 1) * 1.5;
      rattailFish(p, model.burst ? t * 0.35 : t, swell, model.burst);
      p.save();
      p.translate(36, 3);
      const [ww, wh] = [50 + (swell - 1) * 16, 15 + (swell - 1) * 22];
      p.beginPath();
      p.ellipse(0, 0, ww, wh, 0, 0, TAU);
      p.fillStyle = round(p, 0, 0, 4, ww, [[0, '#f0b8a8'], [0.7, '#c97f74'], [1, '#7c4448']]);
      p.fill();
      p.strokeStyle = 'rgba(40,16,24,.55)';
      p.lineWidth = 1.4;
      p.stroke();
      if (!model.burst) {
        const [bw, bh] = [29 * k, 9.4 * k];
        p.beginPath();
        p.ellipse(0, 0, bw, bh, 0, 0, TAU);
        p.fillStyle = round(p, -bw * 0.3, -bh * 0.5, 1, bw, [[0, '#ffffff'], [0.5, '#dfeef6'], [1, '#93b4c8']]);
        p.fill();
        // the wall is thinner the more it is stretched
        p.strokeStyle = k > 1.3 ? '#d8452e' : '#4f7288';
        p.lineWidth = lerp(3, 1.2, clamp((k - 1) / 0.44, 0, 1));
        p.stroke();
        p.fillStyle = '#1d6fa5';
        GAS.forEach(([x, y], i) => dot(p, x * bw * 0.94 + 0.8 * Math.sin(t * 3 + i), y * bh * 0.9 + 0.6 * Math.cos(t * 3.4 + i * 2), 1.25));
      } else {
        // an empty skin with a tear in it
        curve(p, [[-30, 1], [-20, -5], [-6, -2], [3, -7], [8, 1], [15, -5], [28, -2], [30, 3], [12, 5], [0, 3], [-16, 6]], true);
        p.fillStyle = '#b9cdd8';
        p.fill();
        p.strokeStyle = '#d8452e';
        p.lineWidth = 1.5;
        p.stroke();
      }
      p.restore();
    }

    function draw(dt: number): void {
      t += dt;
      torn += dt;
      const s = size();
      const [x, y] = [fishX(), fishY()];
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const [a, b] = [top(), low()];
      const line = a - 34 * s;
      c.fillStyle = shade(c, 0, line, 0, hgt, [[0, '#3aaccc'], [0.12, '#1c86ba'], [0.36, '#0c4f88'], [0.66, '#07274e'], [1, '#030d20']]);
      c.fillRect(0, 0, w, hgt);
      c.fillStyle = shade(c, 0, 0, 0, line, [[0, '#8fcbea'], [1, '#e6f5f6']]);
      c.beginPath();
      c.moveTo(0, 0);
      for (let i = 0; i <= w + 10; i += 10) c.lineTo(i, line + 2.4 * Math.sin(i * 0.03 + t * 1.2));
      c.lineTo(w, 0);
      c.fill();
      c.fillStyle = 'rgba(220,236,246,.35)';
      for (const [p, q, r] of snow) dot(c, p * w, line + 8 + ((q * hgt + t * (3 + r * 5)) % (hgt - line)), 0.6 + r);
      // the depths
      c.font = `600 ${Math.max(14, 14 * s)}px ${BODY}`;
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      for (const [d, k] of WHY.scale) {
        const my = lerp(a, b, k);
        c.strokeStyle = 'rgba(255,255,255,.3)';
        c.lineWidth = 1;
        c.setLineDash([3, 6]);
        c.beginPath();
        c.moveTo(72, my);
        c.lineTo(w, my);
        c.stroke();
        c.setLineDash([]);
        c.fillStyle = 'rgba(0,14,30,.45)';
        c.fillText(`${d} m`, 13, my + 1);
        c.fillStyle = '#f2f9fd';
        c.fillText(`${d} m`, 12, my);
      }
      // the space the gas would take, to the same scale as the swim bladder, once the wall has gone
      if (model.burst) {
        const k = Math.cbrt(model.volume);
        const [rx, ry] = [29 * k * s, 9.4 * k * s];
        c.setLineDash([7, 5]);
        c.strokeStyle = 'rgba(255,240,190,.95)';
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(x + 36 * s, y + 3 * s, rx, ry, 0, 0, TAU);
        c.stroke();
        c.setLineDash([]);
      }
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      if (model.burst) c.rotate(0.1);
      fish(c);
      c.restore();
      if (torn < 0.45 && !api.reducedMotion) light(c, x + 36 * s, y, 90 * s * (0.4 + torn), '255,250,230', 0.7 * (1 - torn / 0.45));
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        if ((p.left -= dt) <= 0 || p.y < line + 4) {
          puffs.splice(i, 1);
          continue;
        }
        p.vx *= Math.exp(-2 * dt);
        p.x += p.vx * dt;
        p.y -= (34 + p.r * 9) * dt;
        c.strokeStyle = `rgba(232,246,255,${Math.min(1, p.left) * 0.85})`;
        c.lineWidth = 1.1;
        c.beginPath();
        c.arc(p.x, p.y, p.r, 0, TAU);
        c.stroke();
      }
      // which way to pull, until it has been moved
      if (model.at > 0.985 && !grabbed) {
        const lift = api.reducedMotion ? 0 : 5 * Math.sin(t * 3);
        c.strokeStyle = '#ffd166';
        c.lineWidth = 5 * s;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(x, y - 62 * s + lift);
        c.lineTo(x, y - 102 * s + lift);
        c.moveTo(x - 13 * s, y - 89 * s + lift);
        c.lineTo(x, y - 103 * s + lift);
        c.lineTo(x + 13 * s, y - 89 * s + lift);
        c.stroke();
      }
    }

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = clamp((now - last) / 1000, 0, 0.1);
      last = now;
      if (going) move(model.at + going * dt * 0.32);
      draw(dt);
    };
    tell();
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      removeEventListener('keydown', onKey, true);
      removeEventListener('keyup', onKey, true);
      removeEventListener('blur', stop);
    };
  },
};
