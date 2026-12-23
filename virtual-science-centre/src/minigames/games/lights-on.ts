// Keep the lights on: the player works three levers at the power station's control desk (gas, battery, solar) and
// keeps the supply equal to a town's demand for one day of 66 seconds. The levers are pushed and pulled by hand;
// six buttons and six keys do the same. The model (lights-on.model.ts) holds the day and the score.
// For as long as the game runs, a screen covers the diagram on the wall behind the desk: the day's demand as it
// is forecast, what has been supplied from each source, the frequency, the battery and the town's windows.
import * as THREE from 'three';
import { fittedShot } from '../../stations/arrows';
import { Hands, onPlane } from '../../stations/hands';
import { BODY, FONT } from '../../world/campus/base/signs';
import type { DeskRig } from '../../world/power/desk';
import type { MiniFactory, MiniHud } from '../types';
import { DAY, LightsOnModel, demandAt, type Lever } from './lights-on.model';
import './lights-on.css';

const LEVERS: Lever[] = ['gas', 'battery', 'solar'];
/** metres that a knob is dragged up the picture to push its lever all the way */
const DRAG = 0.6;
const W = 1160;
const H = 510;
const GRAPH = { x0: 96, x1: 753, y0: 440, y1: 26, most: 115 };
const COLOUR = { gas: '#d2561f', solar: '#f2c230', battery: '#46b27a', demand: '#ffffff', ink: '#e9eef2', back: '#111c26', quiet: '#8fa3b3' };

/** An hour of the day as a clock shows it: "6.40 pm". */
export function clockText(hour: number): string {
  const minutes = Math.floor((hour * 60) / 10) * 10;
  const h = Math.floor(minutes / 60) % 24;
  return `${h % 12 === 0 ? 12 : h % 12}.${String(minutes % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

interface Sample {
  h: number;
  gas: number;
  solar: number;
  battery: number;
}

function buildScreen(desk: DeskRig) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(desk.screen.width, desk.screen.height), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  mesh.position.copy(desk.screen.position);
  mesh.rotation.y = desk.screen.yaw;
  desk.group.add(mesh);
  const X = (h: number) => GRAPH.x0 + ((GRAPH.x1 - GRAPH.x0) * h) / 24;
  const Y = (mw: number) => GRAPH.y0 + ((GRAPH.y1 - GRAPH.y0) * mw) / GRAPH.most;
  return {
    paint(m: LightsOnModel, past: Sample[]) {
      c.fillStyle = COLOUR.back;
      c.fillRect(0, 0, W, H);
      /* the graph: hours along, megawatts up */
      c.textBaseline = 'middle';
      c.font = `600 46px ${BODY}`;
      c.fillStyle = COLOUR.quiet;
      c.strokeStyle = '#2b3b49';
      c.lineWidth = 2;
      for (const mw of [0, 50, 100]) {
        c.beginPath();
        c.moveTo(GRAPH.x0, Y(mw));
        c.lineTo(GRAPH.x1, Y(mw));
        c.stroke();
        c.textAlign = 'right';
        c.fillText(String(mw), GRAPH.x0 - 12, Y(mw));
      }
      c.textAlign = 'center';
      for (const [h, t] of [[6, '6 am'], [12, 'noon'], [18, '6 pm']] as const) {
        c.fillText(t, X(h), GRAPH.y0 + 36);
        c.beginPath();
        c.moveTo(X(h), GRAPH.y0);
        c.lineTo(X(h), GRAPH.y1);
        c.stroke();
      }
      // what each source has given, one on top of the other
      const layer = (from: (s: Sample) => number, to: (s: Sample) => number, colour: string) => {
        if (past.length < 2) return;
        c.fillStyle = colour;
        c.beginPath();
        past.forEach((s) => c.lineTo(X(s.h), Y(to(s))));
        for (let i = past.length - 1; i >= 0; i--) c.lineTo(X(past[i].h), Y(from(past[i])));
        c.fill();
      };
      layer(() => 0, (s) => s.gas, COLOUR.gas);
      layer((s) => s.gas, (s) => s.gas + s.solar, COLOUR.solar);
      layer((s) => s.gas + s.solar, (s) => s.gas + s.solar + Math.max(0, s.battery), COLOUR.battery);
      // the demand: forecast ahead as a broken line, up to now as a full one
      const curve = (a: number, b: number) => {
        c.beginPath();
        for (let h = a; h < b; h += 0.2) c.lineTo(X(h), Y(demandAt(h)));
        c.lineTo(X(b), Y(demandAt(b)));
        c.stroke();
      };
      c.strokeStyle = COLOUR.demand;
      c.lineWidth = 6;
      curve(0, m.hour);
      c.setLineDash([16, 12]);
      c.lineWidth = 4;
      curve(m.hour, 24);
      c.setLineDash([]);
      c.beginPath();
      c.arc(X(m.hour), Y(m.demand), 13, 0, Math.PI * 2);
      c.fillStyle = COLOUR.demand;
      c.fill();
      // the supply at this moment: a bar across the end of the coloured layers
      c.fillStyle = m.state === 'in' ? '#63e6a5' : '#ff6a55';
      c.fillRect(X(m.hour) - 26, Y(m.supply) - 5, 52, 10);
      c.textAlign = 'left';
      c.font = `700 44px ${BODY}`;
      c.fillStyle = COLOUR.demand;
      c.fillText('demand (MW)', GRAPH.x0 + 18, GRAPH.y1 + 14);
      c.fillStyle = COLOUR.gas;
      c.fillText('gas', GRAPH.x0 + 18, GRAPH.y1 + 64);
      c.fillStyle = COLOUR.solar;
      c.fillText('solar', GRAPH.x0 + 112, GRAPH.y1 + 64);
      c.fillStyle = COLOUR.battery;
      c.fillText('battery', GRAPH.x0 + 238, GRAPH.y1 + 64);

      /* the frequency and the battery, under the town: a message from the game may cover the top of the screen, never these */
      const mid = 969;
      c.save();
      c.translate(0, 286);
      const colour = m.state === 'in' ? '#63e6a5' : m.state === 'near' ? '#ffd257' : '#ff6a55';
      c.textAlign = 'center';
      c.fillStyle = colour;
      c.font = `800 84px ${FONT}`;
      c.fillText(`${m.frequency.toFixed(1)} Hz`, mid, 58);
      const gx = (f: number) => mid + clampTo((f - 50) * 170, 165);
      c.fillStyle = '#2b3b49';
      c.fillRect(mid - 170, 116, 340, 22);
      c.fillStyle = '#2f7f5c';
      c.fillRect(gx(50 - DAY.band), 116, gx(50 + DAY.band) - gx(50 - DAY.band), 22);
      c.fillStyle = colour;
      c.fillRect(gx(m.frequency) - 6, 106, 12, 42);

      /* the battery */
      c.textAlign = 'left';
      c.fillStyle = COLOUR.ink;
      c.font = `700 40px ${BODY}`;
      c.fillText('battery', mid - 170, 184);
      c.strokeStyle = COLOUR.ink;
      c.lineWidth = 4;
      c.strokeRect(mid - 14, 164, 176, 40);
      c.fillRect(mid + 164, 176, 8, 16);
      c.fillStyle = COLOUR.battery;
      c.fillRect(mid - 9, 169, (166 * m.store) / DAY.battery.holds, 30);
      c.restore();

      /* the town under its sky: blocks of flats whose windows go out when the supply is too small */
      c.save();
      c.translate(0, -208);
      const day = m.hour > 7 && m.hour < 19;
      c.fillStyle = day ? '#4d7ea6' : '#0a121a';
      c.fillRect(mid - 176, 224, 352, 270);
      if (day) {
        const sx = mid - 130 + ((m.hour - 7) / 12) * 260;
        c.fillStyle = '#ffe27a';
        c.beginPath();
        c.arc(sx, 270, 26, 0, Math.PI * 2);
        c.fill();
        const cloud = m.clouds.find((k) => m.hour > k.from && m.hour < k.to);
        if (cloud) {
          c.fillStyle = '#dfe6ec';
          for (const [dx, r] of [[-30, 22], [0, 30], [32, 24]]) {
            c.beginPath();
            c.arc(sx + dx, 278, r, 0, Math.PI * 2);
            c.fill();
          }
        }
      }
      let n = 0;
      for (const [x, w, floors] of [[-164, 74, 7], [-78, 60, 9], [-6, 78, 6], [84, 80, 8]]) {
        const top = 494 - floors * 21 - 8;
        c.fillStyle = day ? '#c9d2d9' : '#2a3742';
        c.fillRect(mid + x, top, w, 494 - top);
        for (let f = 0; f < floors; f++)
          for (let k = 0; k * 18 + 8 < w - 10; k++) {
            n++;
            // the same windows go out each time, in a scattered order
            const on = ((n * 7919) % 101) / 101 < m.lit;
            c.fillStyle = on ? (day ? '#fff4c9' : '#ffd977') : '#10181f';
            c.fillRect(mid + x + 8 + k * 18, top + 8 + f * 21, 11, 12);
          }
      }
      c.restore();
      map.needsUpdate = true;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
      map.dispose();
    },
  };
}
const clampTo = (v: number, most: number) => Math.max(-most, Math.min(most, v));

export const create: MiniFactory = (ctx, seed) => {
  const desk = ctx.world.rigs['lights-on'] as DeskRig;
  const { middle } = desk;
  const base = { position: new THREE.Vector3(middle.x - 4.0, 2.7, middle.z), target: new THREE.Vector3(middle.x + 0.4, 1.5, middle.z), fov: 50 };
  const fitted = fittedShot(base, ctx.camera, 1.9);
  let model = new LightsOnModel(seed);
  let hands: Hands | null = null;
  let screen: ReturnType<typeof buildScreen> | null = null;
  let hum: ReturnType<typeof ctx.voice> | null = null;
  let past: Sample[] = [];
  let painted = 0;
  let clock = 0;
  let was: 'in' | 'near' | 'out' = 'in';
  let outFor = 0;
  let flash: MiniHud['flash'] = null;
  let flashUntil = 0;
  let used = false;
  const shown = [0, 0, 0];
  const toPlayer = new THREE.Vector3(-1, 0, 0);
  const hit = new THREE.Vector3();
  let grabY = 0;
  let grabAt = 0;

  const say = (tone: 'right' | 'wrong', text: string) => {
    flash = { tone, text };
    flashUntil = clock + 2.2;
  };
  const nudge = (l: Lever, dir: 1 | -1) => () => {
    used = true;
    model.nudge(l, dir);
    ctx.sound('tick');
  };
  const paint = () => screen?.paint(model, past);

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      model = new LightsOnModel(seed);
      past = [];
      screen = buildScreen(desk);
      LEVERS.forEach((l, i) => desk.set(i, (shown[i] = model.at(l))));
      hands = new Hands({ ...ctx, done: () => used }, ctx.world.dynamic);
      LEVERS.forEach((l, i) =>
        hands!.add({
          object: desk.knobs[i],
          hint: i === 0,
          enabled: () => !model.over,
          onGrab(ray) {
            used = true;
            grabAt = model.at(l);
            if (onPlane(ray, desk.knobs[i].position, toPlayer, hit)) grabY = hit.y;
          },
          onDrag(ray) {
            if (onPlane(ray, desk.knobs[i].position, toPlayer, hit)) model.setAt(l, grabAt + (hit.y - grabY) / DRAG);
          },
        }),
      );
      hands.start();
      hum = ctx.voice('triangle', 100);
      model.start();
      paint();
    },
    update(dt) {
      clock += dt;
      model.step(dt);
      LEVERS.forEach((l, i) => {
        shown[i] += (model.at(l) - shown[i]) * (1 - Math.exp(-dt * 18));
        desk.set(i, shown[i]);
      });
      const last = past[past.length - 1];
      if (!last || model.hour - last.h > 0.1) past.push({ h: model.hour, gas: model.gas, solar: model.solar, battery: model.battery });
      const state = model.state;
      if (state === 'out') {
        outFor += dt;
        if (was !== 'out') {
          ctx.sound('wrong');
          say('wrong', model.frequency < 50 ? 'Too little supply: part of the town has gone dark.' : 'Too much supply: the generators are running too fast.');
        }
      } else if (was === 'out' && outFor > 0.6) {
        outFor = 0;
        if (state === 'in') say('right', 'Back in balance.');
      }
      was = state;
      hum?.set(model.over ? 0 : 0.035, 100 * (1 + (model.frequency - 50) * 0.18));
      if (clock - painted > 0.08) {
        painted = clock;
        paint();
      }
      hands?.update(dt);
    },
    hud(): MiniHud {
      const m = model;
      const gap = Math.round(m.supply - m.demand);
      const mw = (v: number) => `${Math.round(v)} MW`;
      const task = m.over
        ? 'The day is over.'
        : m.state === 'in'
          ? `${clockText(m.hour)}. In balance: supply equals demand.`
          : `${clockText(m.hour)}. ${gap < 0 ? `${mw(-gap)} short. Give more.` : gap > 0 ? `${mw(gap)} too much. Give less, or charge the battery.` : 'Coming back to 50 Hz.'}`;
      const lever = (l: Lever, up: boolean, key: string, label: string) => ({
        id: `${l}-${up ? 'up' : 'down'}`,
        label,
        icon: (up ? 'up' : 'down') as 'up' | 'down',
        repeat: true,
        keys: [key],
        disabled: m.over || (up ? m.at(l) >= 1 : m.at(l) <= 0),
        run: nudge(l, up ? 1 : -1),
      });
      return {
        timeLeft: m.timeLeft,
        score: m.score,
        round: 1,
        task,
        readout: [
          { label: 'Demand', value: `${mw(m.demand)}, supply ${Math.round(m.supply)}` },
          { label: 'Gas', value: `${mw(m.gas)}${Math.abs(m.want.gas - m.gas) > 1 ? ` → ${Math.round(m.want.gas)}` : ''}` },
          { label: `Battery ${Math.round((m.store / DAY.battery.holds) * 100)} % full`, value: m.battery > 0.5 ? `gives ${mw(m.battery)}` : m.battery < -0.5 ? `takes ${mw(-m.battery)}` : m.want.battery > 0.5 ? 'empty' : m.want.battery < -0.5 ? 'full' : 'at rest' },
          { label: 'Solar', value: m.want.solar > 0.995 ? mw(m.solar) : `${mw(m.solar)}, ${Math.round(m.want.solar * 100)} % in use` },
        ],
        controls: [
          lever('gas', true, 'KeyQ', 'Gas'),
          lever('battery', true, 'KeyW', 'Battery'),
          lever('solar', true, 'KeyE', 'Solar'),
          lever('gas', false, 'KeyA', 'Gas'),
          lever('battery', false, 'KeyS', 'Battery'),
          lever('solar', false, 'KeyD', 'Solar'),
        ],
        labels: [],
        flash: flash && clock < flashUntil ? flash : null,
      };
    },
    get over() {
      return model.over;
    },
    get score() {
      return model.score;
    },
    stop() {
      hum?.stop();
      hum = null;
      hands?.dispose();
      hands = null;
      screen?.dispose();
      screen = null;
      // the levers go back to how they stand while nobody plays
      desk.set(0, 0.6);
      desk.set(1, 0.5);
      desk.set(2, 1);
    },
  };
};
