// "Run the ammonia plant": the student sets the pressure and the temperature of the plant in the yard and watches the
// profit. A graph beside the levers shows the ammonia at equilibrium for the pressure of the moment, and what the converter
// really gives; every place the student tries leaves a dot on it. The model (ammonia-plant.model.ts) holds the numbers.
import * as THREE from 'three';
import type { CameraShot } from '../../core/types';
import type { SimLabel } from '../../stations/sims/types';
import { equilibrium } from '../../stations/sims/chem/haber';
import { AMMONIA_RIG, type AmmoniaRig, PLANT } from '../../world/chem/ammonia';
import type { MiniControl, MiniFactory, MiniHud, Points } from '../types';
import { LIMITS, PlantModel, SHIFTS } from './ammonia-plant.model';
import './ammonia-plant.css';

const RAD = Math.PI / 180;
const INK = '#14213a';
const money = (v: number): string => `${v < 0 ? '−' : ''}$${Math.abs(v).toFixed(2)}`;
const percent = (v: number): string => `${(v * 100).toFixed(1)}%`;

/** ammonia in the gas against temperature */
class Graph {
  readonly canvas = document.createElement('canvas');
  readonly root = document.createElement('div');
  constructor() {
    this.root.className = 'amp-box';
    this.canvas.className = 'amp-graph';
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'Graph of the ammonia in the gas against the temperature. The line is equilibrium at the pressure of the moment, and the red dot is the converter.');
    this.root.append(this.canvas);
  }
  draw(m: PlantModel): void {
    const w = this.canvas.clientWidth || 300;
    const h = this.canvas.clientHeight || 120;
    const r = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    if (this.canvas.width !== Math.round(w * r) || this.canvas.height !== Math.round(h * r)) {
      this.canvas.width = Math.round(w * r);
      this.canvas.height = Math.round(h * r);
    }
    const c = this.canvas.getContext('2d');
    if (!c) return;
    c.setTransform(r, 0, 0, r, 0, 0);
    c.clearRect(0, 0, w, h);
    const [x0, x1, y0, y1] = [34, w - 8, 18, h - 18];
    const T = LIMITS.celsius;
    const X = (v: number): number => x0 + ((v - T.min) / (T.max - T.min)) * (x1 - x0);
    const Y = (v: number): number => y1 - (Math.min(v, 0.62) / 0.6) * (y1 - y0);
    c.font = '600 11px system-ui, sans-serif';
    c.textBaseline = 'middle';
    c.fillStyle = INK;
    c.textAlign = 'left';
    c.fillText('Ammonia in the gas', 2, 8);
    c.textAlign = 'right';
    c.fillStyle = '#1d5fa8';
    c.fillText(`line: equilibrium at ${Math.round(m.atm)} atm`, x1, 8);
    for (const v of [0, 0.2, 0.4, 0.6]) {
      c.fillStyle = INK;
      c.fillText(`${Math.round(v * 100)}%`, x0 - 5, Y(v));
      c.fillStyle = 'rgba(20,33,58,0.13)';
      c.fillRect(x0, Y(v), x1 - x0, 1);
    }
    c.textAlign = 'center';
    c.fillStyle = INK;
    for (const v of [350, 400, 450, 500, 550, 600]) c.fillText(v === 600 ? '600 °C' : String(v), Math.min(X(v), w - 20), h - 7);
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x0, y1);
    c.lineTo(x1, y1);
    c.stroke();
    c.strokeStyle = '#1d5fa8';
    c.lineWidth = 2.5;
    c.beginPath();
    for (let v: number = T.min; v <= T.max; v += 5) c.lineTo(X(v), Y(equilibrium(v, m.atm)));
    c.stroke();
    // the places tried in this shift: those at nearly the pressure of now stand out
    for (const d of m.trail) {
      c.fillStyle = Math.abs(d.atm - m.atm) < 25 ? 'rgba(194,69,42,0.55)' : 'rgba(91,101,119,0.25)';
      c.beginPath();
      c.arc(X(d.celsius), Y(d.share), 2.5, 0, Math.PI * 2);
      c.fill();
    }
    // from the converter up to equilibrium
    c.strokeStyle = 'rgba(194,69,42,0.6)';
    c.setLineDash([3, 3]);
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(X(m.celsius), Y(m.share));
    c.lineTo(X(m.celsius), Y(m.level));
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#c2452a';
    c.beginPath();
    c.arc(X(m.celsius), Y(m.share), 5.5, 0, Math.PI * 2);
    c.fill();
  }
}

export const create: MiniFactory = (ctx) => {
  const rig = ctx.world.rigs[AMMONIA_RIG] as AmmoniaRig;
  let model = new PlantModel();
  let graph: Graph | null = null;
  let shift = 0;
  let news = 0;
  let since = 1;
  const shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 45 };
  const aim = (): void => {
    const { aspect } = ctx.camera;
    const wide = aspect >= 1.25;
    // the plant is 5.5 m wide and 5.7 m tall. On a wide window the dock stands at the left, on a tall one along the bottom half
    shot.fov = wide ? 42 : 58;
    const t = Math.tan((shot.fov / 2) * RAD);
    const half = 2.95;
    const far = Math.max(wide ? 0 : half / (t * aspect), 3.3 / t);
    const x = wide ? -Math.max(0, far * t * aspect - half - 0.25) : 0;
    const y = wide ? 2.9 : 2.9 - far * t * 0.3;
    shot.position.set(x, y + 0.5, far + 1);
    shot.target.set(x, y, 0);
    rig.root.updateWorldMatrix(true, false);
    rig.root.localToWorld(shot.position);
    rig.root.localToWorld(shot.target);
  };
  const place = (x: number, y: number, z: number): THREE.Vector3 => rig.root.localToWorld(new THREE.Vector3(x, y, z));
  const turn = (what: 'atm' | 'celsius', d: number) => (): void => {
    const before = model.set[what];
    model.turn(what, d);
    if (model.set[what] !== before) ctx.sound('tick');
  };
  return {
    get shot() {
      aim();
      return shot;
    },
    get panel() {
      return graph?.root ?? null;
    },
    start() {
      model = new PlantModel();
      shift = 0;
      news = 6;
      graph = new Graph();
      rig.view = { atm: model.atm, celsius: model.celsius, share: model.share, level: 0, running: true };
    },
    update(dt) {
      model.step(dt);
      news = Math.max(0, news - dt);
      if (model.shift !== shift && !model.over) {
        shift = model.shift;
        news = 8;
        ctx.sound('bell');
      }
      if (rig.view) Object.assign(rig.view, { atm: model.atm, celsius: model.celsius, share: model.share, level: model.tank });
      since += dt;
      if (since > 0.06) {
        since = 0;
        graph?.draw(model);
      }
    },
    hud(): MiniHud {
      const m = model;
      const s = m.now;
      const near = m.share / m.level;
      const slow = Math.abs(m.set.celsius - m.celsius) > 1 || Math.abs(m.set.atm - m.atm) > 1;
      const controls: MiniControl[] = [
        { id: 'p-', label: 'Less pressure', icon: 'down', repeat: true, keys: ['ArrowLeft', 'KeyA'], disabled: m.set.atm <= LIMITS.atm.min, run: turn('atm', -1) },
        { id: 'p+', label: 'More pressure', icon: 'up', repeat: true, keys: ['ArrowRight', 'KeyD'], disabled: m.set.atm >= LIMITS.atm.max, run: turn('atm', 1) },
        { id: 't-', label: 'Cooler', icon: 'down', repeat: true, keys: ['ArrowDown', 'KeyS'], disabled: m.set.celsius <= LIMITS.celsius.min, run: turn('celsius', -1) },
        { id: 't+', label: 'Hotter', icon: 'up', repeat: true, keys: ['ArrowUp', 'KeyW'], disabled: m.set.celsius >= LIMITS.celsius.max, run: turn('celsius', 1) },
      ];
      const hint = near < 0.5 ? 'The red dot is far below the line: the reaction is too slow.' : near > 0.95 ? 'The red dot is on the line: the gas reaches equilibrium with time to spare.' : 'Try a small change and watch the profit.';
      const labels: SimLabel[] = [
        { id: 'conv', position: place(PLANT.converter.x, PLANT.converter.high + 0.1, PLANT.converter.z + 0.6), text: `${Math.round(m.celsius)} °C` },
        { id: 'comp', position: place(PLANT.dial.x, PLANT.dial.y + 0.5, PLANT.dial.z), text: `${Math.round(m.atm)} atm` },
      ];
      return {
        timeLeft: m.left,
        score: m.score,
        round: m.shift + 1,
        task: news > 0 ? `${s.title}: ${s.says}` : slow ? 'The plant follows your setting …' : hint,
        readout: [
          { label: 'Profit each second', value: money(m.rate), tone: m.rate > 0 ? 'ok' : 'plain' },
          { label: 'Ammonia in the gas', value: percent(m.share) },
          { label: 'Setting', value: `${m.set.atm} atm, ${m.set.celsius} °C` },
        ],
        controls,
        labels,
        flash: news > 5 && m.shift > 0 ? { tone: 'right', text: `${s.title} shift` } : null,
      };
    },
    get over() {
      return model.over;
    },
    get score() {
      return model.score;
    },
    breakdown: (): Points[] => SHIFTS.map((s, i) => ({ label: `${s.title} shift: profit in dollars`, points: Math.round(model.earned[i]) })),
    stop() {
      rig.view = null;
      graph?.root.remove();
      graph = null;
    },
  };
};
