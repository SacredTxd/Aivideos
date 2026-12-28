// The space at the top of a cola bottle as a cylinder with a piston: the student presses it together, lets in more CO₂
// and warms it. A gauge shows the pressure, and the screen shows the molecules and the sum pV = nRT.
import * as THREE from 'three';
import type { Exhibit } from '../../../core/types';
import { AMOUNT, BottleModel, kelvin, MAX, R, speed, TEMP, VOLUME } from '../../../stations/sims/gate/gate-bottle.model';
import { ball, type BenchRig, buildBench, INK, type Paint, plate, sheet, write } from '../../bench';
import type { Piece } from '../../body/puppet';
import type { ExhibitKit } from '../../hall';

const TOP = 0.92;
/** the cylinder lies along the bench: its closed end, and how long the gas in it is when it is not pressed together */
export const TUBE = { x: -0.42, y: 1.23, z: -0.06, r: 0.1, long: 0.56, rod: 0.36 } as const;
export const WHEEL = { x: 0.1, y: 1.03, z: 0.27, r: 0.085 } as const;
export const PUMP = { x: -0.64, y: 1.32, z: 0.1 } as const;
export const GAUGE = { x: -0.42, y: 1.5, z: -0.06, r: 0.085 } as const;
/** where the handle of the piston is */
export const handleAt = (v: number): number => TUBE.x + (v / VOLUME.full) * TUBE.long + TUBE.rod;

export type BottleView = Pick<BottleModel, 'n' | 'v' | 't' | 'p' | 'specks' | 'hits'>;

export const paintGas = (s: BottleView): Paint => (c, w, h) => {
  sheet(c, w, h);
  const [x0, y0, long, high] = [w * 0.02, h * 0.19, w * 0.56, h * 0.62];
  const wide = (long * s.v) / VOLUME.full;
  write(c, 'Molecules of CO₂ in the space over the cola', x0, h * 0.085, h * 0.076, { max: w * 0.57 });
  // warmer gas on a warmer ground
  const warm = (s.t - TEMP.cold) / (TEMP.hot - TEMP.cold);
  c.fillStyle = `rgb(${Math.round(222 + 33 * warm)}, ${Math.round(236 - 10 * warm)}, ${Math.round(247 - 50 * warm)})`;
  c.fillRect(x0, y0, wide, high);
  c.strokeStyle = '#d9482f';
  for (const q of s.hits) {
    c.globalAlpha = 1 - q.age / 0.25;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x0 + q.x * wide, y0 + q.y * high, h * (0.02 + 0.09 * q.age * 4 * 0.5), 0, Math.PI * 2);
    c.stroke();
  }
  c.globalAlpha = 1;
  c.fillStyle = '#8c949e';
  c.fillRect(x0 + wide, y0 - 4, w * 0.02, high + 8);
  c.fillRect(x0 + wide + w * 0.02, y0 + high * 0.45, long - wide + w * 0.012, high * 0.1);
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x0 + long + w * 0.02, y0 - 3);
  c.lineTo(x0 - 2, y0 - 3);
  c.lineTo(x0 - 2, y0 + high + 3);
  c.lineTo(x0 + long + w * 0.02, y0 + high + 3);
  c.stroke();
  const r = h * 0.017;
  for (const m of s.specks) {
    const [x, y] = [x0 + r * 2 + m.x * (wide - r * 4), y0 + r * 1.6 + m.y * (high - r * 3.2)];
    const [ax, ay] = [-m.vy * r * 1.15, m.vx * r * 1.15];
    ball(c, x - ax, y - ay, r * 0.82, '#d9482f');
    ball(c, x + ax, y + ay, r * 0.82, '#d9482f');
    ball(c, x, y, r, '#3a3f45');
  }
  write(c, `Each ring is a push on a wall. Typical speed: ${Math.round(speed(s.t))} m/s`, x0, h * 0.905, h * 0.064, { max: w * 0.57 });

  const tx = w * 0.64;
  const line = (text: string, y: number, size = 0.074, colour = INK): void => write(c, text, tx, h * y, h * size, { colour, max: w * 0.345 });
  write(c, 'pV = nRT', tx, h * 0.12, h * 0.13);
  line(`n = ${(s.n / 1000).toFixed(4)} mol`, 0.29);
  line(`T = ${Math.round(s.t)} + 273 = ${Math.round(kelvin(s.t))} K`, 0.4);
  line(`V = ${Math.round(s.v)} cm³ = ${(s.v / 1e6).toFixed(6)} m³`, 0.51);
  line(`p = ${(s.n / 1000).toFixed(4)} × ${R} × ${Math.round(kelvin(s.t))} ÷ ${(s.v / 1e6).toFixed(6)}`, 0.66, 0.062);
  line(`p = ${Math.round(s.p)} 000 Pa`, 0.79, 0.09, '#a8231a');
  line(`that is ${(s.p / 100).toFixed(1)} bar`, 0.905, 0.074, '#a8231a');
};

export type BottleRig = BenchRig & { pose(s: BottleView, press: number): void };

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const idle = new BottleModel();
  const along = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateZ(Math.PI / 2);
  const b = buildBench(kit, {
    name: 'gate-bottle',
    width: 1.6,
    depth: 0.7,
    top: TOP,
    colour: 0x2c8a57,
    board: { high: 2.36, colour: 0x173f2c, title: 'Pressure in a bottle' },
    parts: {
      piston: [
        [along(new THREE.CylinderGeometry(TUBE.r - 0.004, TUBE.r - 0.004, 0.035, 28)).translate(0.018, 0, 0), 0x5b646d],
        [along(new THREE.CylinderGeometry(0.014, 0.014, TUBE.rod - 0.02, 12)).translate(TUBE.rod / 2, 0, 0), 0xb9c0c6],
        [new THREE.CylinderGeometry(0.02, 0.02, 0.17, 16).translate(TUBE.rod, 0, 0), 0x2c8a57],
        ...[-1, 1].map((s): Piece => [new THREE.SphereGeometry(0.026, 14, 10).translate(TUBE.rod, s * 0.085, 0), 0x2c8a57]),
      ],
      wheel: [
        [new THREE.TorusGeometry(WHEEL.r, 0.014, 10, 32), 0xd9482f],
        ...[0, 1, 2].map((i): Piece => [new THREE.BoxGeometry(WHEEL.r * 2, 0.014, 0.014).rotateZ((i * Math.PI) / 3), 0xd9482f]),
        [new THREE.SphereGeometry(0.02, 12, 8).translate(0, WHEEL.r, 0.012), 0xfff4d8],
      ],
      needle: [[new THREE.BoxGeometry(0.008, GAUGE.r * 0.82, 0.004).translate(0, GAUGE.r * 0.33, 0), 0xd9482f], [new THREE.CylinderGeometry(0.01, 0.01, 0.008, 12).rotateX(Math.PI / 2), 0x14213a]],
      button: [[new THREE.CylinderGeometry(0.045, 0.045, 0.035, 22), 0xf0b429], [new THREE.CylinderGeometry(0.014, 0.014, 0.07, 10).translate(0, -0.04, 0), 0x8c949e]],
      plate: [[new THREE.BoxGeometry(TUBE.long, 0.022, 0.14), 0xffffff]],
    },
    glass: {
      gas: [[along(new THREE.CylinderGeometry(TUBE.r - 0.006, TUBE.r - 0.006, 1, 28)).translate(0.5, 0, 0), 0xffffff]],
      tube: [[along(new THREE.CylinderGeometry(TUBE.r, TUBE.r, TUBE.long + 0.04, 32, 1, true)).translate((TUBE.long + 0.04) / 2, 0, 0), 0xe6f4f8]],
    },
    grips: { piston: [0.12, 0.26, 0.14], wheel: [0.24, 0.24, 0.1], pump: [0.16, 0.16, 0.16] },
    screen: { x: 0, y: 1.98, w: 1.5, h: 0.54, idle: paintGas(idle) },
    shot: { position: [0, 1.75, 2.95], target: [0, 1.6, -0.1], fov: 38 },
  });
  // the closed end, the cradle, the gauge on its pipe, the canister of CO₂ and the wheel's column
  kit.steel.add(along(new THREE.CylinderGeometry(TUBE.r + 0.012, TUBE.r + 0.012, 0.03, 28)).translate(TUBE.x - 0.015, TUBE.y, TUBE.z), 0x8c949e);
  for (const x of [TUBE.x + 0.06, TUBE.x + TUBE.long - 0.03]) kit.steel.box(0.03, TUBE.y - TUBE.r - TOP, 0.13, x, (TUBE.y - TUBE.r + TOP) / 2, TUBE.z, 0x5b646d);
  kit.steel.cyl(0.012, 0.012, GAUGE.y - TUBE.y - TUBE.r - GAUGE.r + 0.02, GAUGE.x + 0.03, TUBE.y + TUBE.r - 0.005, GAUGE.z, 0x8c949e, 10);
  kit.steel.add(new THREE.CylinderGeometry(GAUGE.r + 0.01, GAUGE.r + 0.01, 0.04, 32).rotateX(Math.PI / 2).translate(GAUGE.x + 0.03, GAUGE.y, GAUGE.z), 0x8c949e);
  kit.plates.add(GAUGE.r * 2, GAUGE.r * 2, [GAUGE.x + 0.03, GAUGE.y, GAUGE.z + 0.022], (c, W) => {
    c.fillStyle = '#fffdf4';
    c.beginPath();
    c.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i <= 5; i++) {
      const a = angle(i * 100) + Math.PI / 2;
      write(c, `${i}`, W / 2 + Math.cos(a) * W * 0.37, W / 2 - Math.sin(a) * W * 0.37, W * 0.17, { align: 'center' });
    }
    write(c, 'bar', W / 2, W * 0.8, W * 0.12, { align: 'center' });
  }, { px: 700 });
  kit.paint.cyl(0.075, 0.075, 0.27, PUMP.x, TOP, PUMP.z, 0x3a3f45, 24);
  kit.paint.add(new THREE.SphereGeometry(0.075, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).translate(PUMP.x, TOP + 0.27, PUMP.z), 0x3a3f45);
  kit.steel.cyl(0.022, 0.028, 0.07, PUMP.x, TOP + 0.3, PUMP.z, 0x8c949e, 14);
  kit.steel.beam([PUMP.x + 0.02, TOP + 0.34, PUMP.z], [TUBE.x - 0.02, TUBE.y + 0.03, TUBE.z], 0.016, 0x8c949e);
  plate(kit, 'CO₂', PUMP.x, TOP + 0.15, PUMP.z + 0.075, 0.12, 0.06);
  kit.steel.cyl(0.016, 0.02, 0.11, WHEEL.x, TOP, WHEEL.z - 0.02, 0x8c949e, 10);
  plate(kit, 'Warmer', WHEEL.x, TOP - 0.115, 0.7 / 2 - 0.02, 0.24, 0.07);
  plate(kit, 'More gas', PUMP.x + 0.02, TOP - 0.115, 0.7 / 2 - 0.02, 0.26, 0.07);
  plate(kit, 'Press together', 0.5, TOP - 0.115, 0.7 / 2 - 0.02, 0.36, 0.07);

  const rig = b.rig as BottleRig;
  const tone = new THREE.Color();
  const hot = new THREE.Color(0xe8562c);
  rig.pose = (s, press) => {
    const end = TUBE.x + (s.v / VOLUME.full) * TUBE.long;
    rig.works.at('piston', end, TUBE.y, TUBE.z);
    rig.grip('piston', end + TUBE.rod, TUBE.y, TUBE.z);
    rig.glass!.at('gas', TUBE.x, TUBE.y, TUBE.z, 0, 0, 0, end - TUBE.x, 1, 1);
    rig.glass!.tint('gas', tone.set(0xcfe0ec).lerp(hot, ((s.n / AMOUNT.most) * (s.t - TEMP.cold)) / (TEMP.hot - TEMP.cold) / 2));
    rig.glass!.at('tube', TUBE.x, TUBE.y, TUBE.z);
    rig.works.at('wheel', WHEEL.x, WHEEL.y, WHEEL.z, 0, 0, (-(s.t - TEMP.room) / 60) * Math.PI * 2);
    rig.grip('wheel', WHEEL.x, WHEEL.y, WHEEL.z);
    rig.works.at('needle', GAUGE.x + 0.03, GAUGE.y, GAUGE.z + 0.03, 0, 0, angle(s.p));
    rig.works.at('button', PUMP.x, PUMP.y - 0.022 * press, PUMP.z);
    rig.grip('pump', PUMP.x, PUMP.y, PUMP.z);
    // the heating plate under the cylinder
    rig.works.at('plate', TUBE.x + TUBE.long / 2, TUBE.y - TUBE.r - 0.016, TUBE.z);
    rig.works.tint('plate', tone.set(0x4a5058).lerp(hot, Math.max(0, (s.t - TEMP.room) / (TEMP.hot - TEMP.room))));
    rig.draw(paintGas(s));
  };
  rig.pose(idle, 0);
  return b.exhibit();
}
/** the needle's angle from upright, anticlockwise */
function angle(kPa: number): number {
  return 2.2 - (Math.min(kPa, MAX) / MAX) * 4.4;
}
