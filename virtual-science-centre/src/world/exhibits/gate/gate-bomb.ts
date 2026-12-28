// A bomb calorimeter: a steel vessel for the pellet, a cylinder of oxygen, a bucket of water with a thermometer, a box
// with the button for the spark, and a balance for a whole burger. The screen shows a cut through it, and the sum.
import * as THREE from 'three';
import type { Exhibit } from '../../../core/types';
import { BURGER, CAPACITY, KJ_PER_KCAL, PELLET, PER_GRAM, RISE, START, wholeKJ, wholeKcal } from '../../../stations/sims/gate/gate-bomb.model';
import { type BenchRig, buildBench, INK, type Paint, plate, sheet, write } from '../../bench';
import type { Piece } from '../../body/puppet';
import { burger } from '../../gate/stand';
import type { ExhibitKit } from '../../hall';

const TOP = 0.92;
export const BUCKET = { x: -0.36, z: -0.04, r: 0.165, high: 0.36, level: 0.31 } as const;
export const BOMB = { rest: [0.06, TOP + 0.012, 0.0] as [number, number, number], goal: [BUCKET.x, TOP + 0.44, BUCKET.z] as [number, number, number], r: 0.068, high: 0.18 };
export const DISH = { rest: [0.28, TOP + 0.045, 0.22] as [number, number, number], goal: [BOMB.rest[0], TOP + 0.34, 0.02] as [number, number, number] };
export const VALVE = { x: 0.3, y: 1.375, z: -0.17 } as const;
export const SPARK = { x: -0.66, y: 1.03, z: 0.2 } as const;
export const SCALE = { x: 0.6, z: -0.12, y: TOP + 0.09 } as const;
export const WHOLE = { rest: [0.6, TOP + 0.02, 0.2] as [number, number, number], goal: [SCALE.x, SCALE.y + 0.012, SCALE.z] as [number, number, number] };
const TUBE = { x: BUCKET.x - 0.1, y: TOP + 0.36, high: 0.34 } as const;

export interface BombView {
  pellet: boolean;
  oxygen: boolean;
  lowered: boolean;
  /** 0 over the bucket to 1 in the water */
  down: number;
  fired: boolean;
  clock: number;
  t: number;
  measured: boolean;
  weighed: boolean;
  time: number;
}
export const FRESH: BombView = { pellet: false, oxygen: false, lowered: false, down: 0, fired: false, clock: 0, t: START, measured: false, weighed: false, time: 0 };

export const paintBomb = (s: BombView): Paint => (c, w, h) => {
  sheet(c, w, h);
  /* ---- the cut through it ---- */
  const box = (x: number, y: number, bw: number, bh: number, fill: string, line = INK): void => {
    c.fillStyle = fill;
    c.fillRect(w * x, h * y, w * bw, h * bh);
    c.strokeStyle = line;
    c.lineWidth = 2.5;
    c.strokeRect(w * x, h * y, w * bw, h * bh);
  };
  const warm = Math.min(1, (s.t - START) / RISE);
  box(0.02, 0.1, 0.4, 0.86, '#d5d9dc');
  c.fillStyle = `rgb(${Math.round(188 + 60 * warm)}, ${Math.round(220 - 28 * warm)}, ${Math.round(240 - 70 * warm)})`;
  c.fillRect(w * 0.04, h * 0.2, w * 0.36, h * 0.72);
  if (s.lowered && s.down > 0.9) {
    box(0.13, 0.33, 0.18, 0.52, '#8c949e');
    box(0.15, 0.4, 0.14, 0.39, s.oxygen ? '#e4f2ff' : '#f4f4f0');
    const glow = s.fired ? Math.max(0, 1 - s.clock / (s.oxygen ? 2.2 : 0.7)) : 0;
    if (glow > 0) {
      const g = c.createRadialGradient(w * 0.22, h * 0.66, 2, w * 0.22, h * 0.66, h * (s.oxygen ? 0.26 : 0.09));
      g.addColorStop(0, `rgba(255,196,60,${glow})`);
      g.addColorStop(1, 'rgba(255,120,30,0)');
      c.fillStyle = g;
      c.fillRect(w * 0.152, h * 0.405, w * 0.136, h * 0.38);
    }
    // the cup with the pellet, or its ash, and the two wires
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    for (const x of [0.2, 0.24]) {
      c.moveTo(w * x, h * 0.4);
      c.lineTo(w * x, h * 0.7);
    }
    c.stroke();
    box(0.195, 0.7, 0.05, 0.035, '#5b646d');
    if (!s.fired || !s.oxygen) {
      c.fillStyle = s.fired ? '#1c1c1c' : '#8a5a2e';
      c.fillRect(w * 0.205, h * 0.65, w * 0.03, h * 0.05);
    }
    if (s.oxygen) write(c, 'O₂', w * 0.17, h * 0.46, h * 0.07, { align: 'center', colour: '#1d5fa8' });
    // the heat on its way into the water
    if (s.fired && s.oxygen && s.clock < 5) {
      const u = (s.time * 0.9) % 1;
      c.globalAlpha = Math.min(1, 1.4 - s.clock / 4) * (1 - u * 0.7);
      c.strokeStyle = c.fillStyle = '#d9482f';
      c.lineWidth = 4;
      for (const [x, y, dx, dy] of [[0.125, 0.5, -1, 0], [0.125, 0.7, -1, 0], [0.315, 0.5, 1, 0], [0.315, 0.7, 1, 0], [0.22, 0.32, 0, -1]] as const) {
        const [px, py] = [w * x + dx * u * w * 0.035, h * y + dy * u * h * 0.05];
        const [ex, ey] = [px + dx * w * 0.03, py + dy * h * 0.06];
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(ex, ey);
        c.stroke();
        c.beginPath();
        c.arc(ex, ey, 6, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }
  write(c, 'Water in an insulated bucket', w * 0.22, h * 0.255, h * 0.056, { align: 'center', max: w * 0.34 });
  write(c, `${s.t.toFixed(2)} °C`, w * 0.22, h * 0.055, h * 0.085, { align: 'center', colour: warm > 0.05 ? '#a8231a' : INK });

  /* ---- the sum, line by line ---- */
  const x = w * 0.45;
  const line = (text: string, y: number, o: { size?: number; colour?: string } = {}): void => write(c, text, x, h * y, h * (o.size ?? 0.072), { colour: o.colour, max: w * 0.535 });
  line('How much energy?', 0.075, { size: 0.09 });
  line(`Pellet: the dry part of ${PELLET.toFixed(2)} g of burger`, 0.2);
  line(`Calorimeter: ${CAPACITY.toFixed(1)} kJ for each °C`, 0.31);
  if (!s.measured) return;
  line(`ΔT = ${(START + RISE).toFixed(2)} − ${START.toFixed(2)} = ${RISE.toFixed(2)} °C`, 0.44);
  line(`E = ${CAPACITY.toFixed(1)} × ${RISE.toFixed(2)} = ${PER_GRAM} kJ from ${PELLET.toFixed(0)} g`, 0.55, { colour: '#a8231a' });
  if (!s.weighed) return;
  line(`Whole burger: ${PER_GRAM} × ${BURGER.mass} = ${Math.round(wholeKJ / 10) * 10} kJ`, 0.69);
  line(`${Math.round(wholeKJ / 10) * 10} ÷ ${KJ_PER_KCAL} = ${Math.round(wholeKcal)} kcal, burnt`, 0.8, { colour: '#a8231a' });
  line(`On the label: ${BURGER.label} kcal, for the body`, 0.92, { colour: '#2c6a1e' });
};

export type BombRig = BenchRig & { pose(s: BombView, at: { pellet: THREE.Vector3; bomb: THREE.Vector3; whole: THREE.Vector3 }, press: { fill: number; spark: number }): void };

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const knob = (colour: number): Piece[] => [[new THREE.CylinderGeometry(0.04, 0.04, 0.03, 22), colour], [new THREE.CylinderGeometry(0.014, 0.014, 0.06, 10).translate(0, -0.035, 0), 0x8c949e]];
  const b = buildBench(kit, {
    name: 'gate-bomb',
    width: 1.6,
    depth: 0.7,
    top: TOP,
    colour: 0x7654b0,
    board: { high: 2.36, colour: 0x2d2147, title: 'The energy in a burger' },
    parts: {
      bomb: [
        [new THREE.CylinderGeometry(BOMB.r, BOMB.r, BOMB.high, 28).translate(0, BOMB.high / 2, 0), 0xaab2b8],
        [new THREE.CylinderGeometry(BOMB.r + 0.008, BOMB.r + 0.008, 0.035, 28).translate(0, 0.02, 0), 0x8c949e],
      ],
      lid: [
        [new THREE.CylinderGeometry(BOMB.r + 0.01, BOMB.r + 0.01, 0.045, 28).translate(0, 0.022, 0), 0x7b848c],
        [new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10).translate(-0.025, 0.065, 0), 0xb98a35],
        [new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10).translate(0.025, 0.065, 0), 0xb98a35],
      ],
      pellet: [[new THREE.CylinderGeometry(0.026, 0.026, 0.03, 20), 0x8a5a2e]],
      thread: [[new THREE.CylinderGeometry(0.009, 0.009, 1, 12).translate(0, 0.5, 0), 0xd9482f]],
      fill: knob(0xf0b429),
      spark: knob(0xd9482f),
      whole: burger(0.07).map((p): Piece => [p.geo, p.colour]),
    },
    glass: {
      water: [[new THREE.CylinderGeometry(BUCKET.r - 0.008, BUCKET.r - 0.008, BUCKET.level, 32).translate(0, BUCKET.level / 2, 0), 0x9fd0ea]],
      bucket: [[new THREE.CylinderGeometry(BUCKET.r, BUCKET.r, BUCKET.high, 32, 1, true).translate(0, BUCKET.high / 2, 0), 0xe6f4f8]],
      tube: [[new THREE.CylinderGeometry(0.017, 0.017, TUBE.high + 0.24, 14).translate(0, TUBE.high / 2 - 0.12, 0), 0xe6f4f8]],
    },
    grips: { pellet: [0.14, 0.12, 0.14], bomb: [0.2, 0.3, 0.18], fill: [0.14, 0.14, 0.14], spark: [0.16, 0.14, 0.16], whole: [0.2, 0.16, 0.18] },
    screen: { x: 0, y: 1.98, w: 1.5, h: 0.54, idle: paintBomb(FRESH) },
    shot: { position: [0, 1.75, 2.95], target: [0, 1.6, -0.1], fov: 38 },
  });
  // the thermometer's scale, the dish, the cylinder of oxygen with its hose, the spark box and the balance
  kit.paint.box(0.1, TUBE.high, 0.01, TUBE.x - 0.035, TUBE.y + TUBE.high / 2, BUCKET.z - 0.03, 0xf6f7f4);
  kit.plates.add(0.1, TUBE.high, [TUBE.x - 0.035, TUBE.y + TUBE.high / 2, BUCKET.z - 0.023], (c, W, H) => {
    c.fillStyle = '#f6f7f4';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i <= 10; i++) {
      const y = H * (0.94 - (i / 10) * 0.88);
      c.fillStyle = INK;
      c.fillRect(W * 0.56, y - 1, W * (i % 5 ? 0.12 : 0.2), 2);
      if (i % 5 === 0) write(c, `${25 + i / 5}`, W * 0.28, y, W * 0.27, { align: 'center' });
    }
  }, { px: 560 });
  kit.paint.cyl(0.06, 0.045, 0.02, DISH.rest[0], TOP, DISH.rest[2], 0xf3f5f4, 22);
  kit.paint.cyl(0.07, 0.07, 0.32, VALVE.x, TOP, VALVE.z, 0x2b2f34, 24);
  kit.paint.add(new THREE.SphereGeometry(0.07, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).translate(VALVE.x, TOP + 0.32, VALVE.z), 0xf3f5f4);
  kit.steel.cyl(0.02, 0.026, 0.07, VALVE.x, TOP + 0.35, VALVE.z, 0x8c949e, 14);
  plate(kit, 'O₂', VALVE.x, TOP + 0.18, VALVE.z + 0.07, 0.11, 0.07);
  kit.paint.box(0.18, 0.08, 0.16, SPARK.x, TOP + 0.04, SPARK.z, 0x2f3944);
  kit.paint.box(0.26, 0.07, 0.22, SCALE.x, TOP + 0.035, SCALE.z, 0xe3e7ea);
  kit.steel.cyl(0.1, 0.1, 0.012, SCALE.x, SCALE.y - 0.012, SCALE.z, 0xb9c0c6, 28);
  kit.steel.cyl(0.03, 0.03, 0.02, SCALE.x, SCALE.y - 0.03, SCALE.z, 0x8c949e, 14);
  kit.paint.cyl(0.095, 0.07, 0.014, WHOLE.rest[0], TOP, WHOLE.rest[2], 0xfdfcf6, 26);
  plate(kit, 'Spark', SPARK.x, TOP - 0.115, 0.7 / 2 - 0.02, 0.2, 0.07);
  plate(kit, 'Bomb', BOMB.rest[0], TOP - 0.115, 0.7 / 2 - 0.02, 0.18, 0.07);
  plate(kit, 'Pellet', DISH.rest[0] + 0.02, TOP - 0.115, 0.7 / 2 - 0.02, 0.2, 0.07);
  plate(kit, 'Burger', WHOLE.rest[0], TOP - 0.115, 0.7 / 2 - 0.02, 0.22, 0.07);

  const rig = b.rig as BombRig;
  const tone = new THREE.Color();
  rig.pose = (s, at, press) => {
    const y = s.lowered ? BOMB.goal[1] - (BOMB.goal[1] - TOP - 0.03) * THREE.MathUtils.smoothstep(s.down, 0, 1) : at.bomb.y;
    rig.works.at('bomb', at.bomb.x, y, at.bomb.z);
    // the lid lies beside the bomb until the pellet is in
    if (s.pellet) rig.works.at('lid', at.bomb.x, y + BOMB.high, at.bomb.z);
    else rig.works.at('lid', BOMB.rest[0] - 0.02, TOP, 0.21);
    if (s.pellet) rig.works.hide('pellet');
    else rig.works.at('pellet', at.pellet.x, at.pellet.y, at.pellet.z);
    rig.glass!.at('bucket', BUCKET.x, TOP, BUCKET.z);
    rig.glass!.at('water', BUCKET.x, TOP + 0.004, BUCKET.z);
    rig.glass!.tint('water', tone.setRGB(1, 1 - 0.25 * Math.min(1, (s.t - START) / RISE), 1 - 0.35 * Math.min(1, (s.t - START) / RISE)));
    rig.glass!.at('tube', TUBE.x + 0.04, TUBE.y, BUCKET.z);
    rig.works.at('thread', TUBE.x + 0.04, TUBE.y - 0.2, BUCKET.z, 0, 0, 0, 1, 0.2 + TUBE.high * (0.06 + ((s.t - START) / 2) * 0.88), 1);
    rig.works.at('fill', VALVE.x, VALVE.y - 0.016 * press.fill, VALVE.z);
    rig.works.at('spark', SPARK.x, SPARK.y - 0.016 * press.spark, SPARK.z);
    rig.works.at('whole', at.whole.x, at.whole.y, at.whole.z);
    rig.draw(paintBomb(s));
  };
  rig.pose(FRESH, { pellet: new THREE.Vector3(...DISH.rest), bomb: new THREE.Vector3(...BOMB.rest), whole: new THREE.Vector3(...WHOLE.rest) }, { fill: 0, spark: 0 });
  rig.grip('pellet', ...DISH.rest);
  rig.grip('bomb', BOMB.rest[0], BOMB.rest[1] + 0.11, BOMB.rest[2]);
  rig.grip('whole', WHOLE.rest[0], WHOLE.rest[1] + 0.05, WHOLE.rest[2]);
  rig.grip('fill', VALVE.x, VALVE.y, VALVE.z);
  rig.grip('spark', SPARK.x, SPARK.y, SPARK.z);
  return b.exhibit();
}
