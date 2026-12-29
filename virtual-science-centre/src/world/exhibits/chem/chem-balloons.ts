// Balloon molecules: a ball on a rod for the central atom, on which balloons are tied for the electron pairs. They push each other
// apart until the molecule has its shape. The screen shows the molecule that is asked for.
import * as THREE from 'three';
import type { Exhibit } from '../../../core/types';
import { directions, MOLECULES, type Molecule, MOST } from '../../../stations/sims/chem/chem-balloons.model';
import { ball, type BenchRig, buildBench, type Paint, plate, sheet, write } from '../../bench';
import type { Piece } from '../../body/puppet';
import type { ExhibitKit } from '../../hall';

const TOP = 0.92;
export const HUB = { x: -0.12, y: 1.36, z: 0.06 } as const;
/** a balloon's length, and the radius at its widest */
const LONG = 0.21;
const WIDE = 0.066;
const BLUE = 0x4a8fe0;
const YELLOW = 0xf2c230;

export interface BalloonView {
  molecule: Molecule;
  bonds: number;
  lone: number;
  /** the shape is known: the atoms show at the ends of the bonds, and the angle on the screen */
  atoms: boolean;
  named: boolean;
  time: string;
  dt: number;
}

const paintCard = (s: Pick<BalloonView, 'molecule' | 'bonds' | 'lone' | 'named' | 'time'>): Paint => (c, w, h) => {
  const m = s.molecule;
  sheet(c, w, h);
  c.fillStyle = '#e4eefb';
  c.fillRect(0, 0, w * 0.34, h);
  write(c, m.id, w * 0.17, h * 0.42, h * 0.3, { align: 'center', max: w * 0.3 });
  write(c, m.name, w * 0.17, h * 0.74, h * 0.085, { align: 'center', bold: false, max: w * 0.31 });
  write(c, m.card[0], w * 0.38, h * 0.17, h * 0.1, { max: w * 0.44 });
  write(c, m.card[1], w * 0.38, h * 0.31, h * 0.1, { max: w * 0.6 });
  write(c, s.time, w * 0.97, h * 0.13, h * 0.12, { align: 'right', colour: '#5b6577' });
  for (const [i, [n, colour, label]] of ([[s.bonds, '#4a8fe0', 'bonds'], [s.lone, '#f2c230', 'lone pairs']] as const).entries()) {
    const y = h * (0.52 + i * 0.16);
    write(c, `${n} ${n === 1 ? label.slice(0, -1) : label}`, w * 0.38, y, h * 0.1);
    for (let k = 0; k < n; k++) ball(c, w * (0.66 + k * 0.05), y, h * 0.045, colour);
  }
  if (s.named) write(c, `${m.shape}, ${m.angle}`, w * 0.38, h * 0.88, h * 0.12, { colour: '#1c7a4c', max: w * 0.6 });
  else write(c, 'Which shape?', w * 0.38, h * 0.88, h * 0.1, { colour: '#5b6577' });
};

export type BalloonRig = BenchRig & {
  pose(s: BalloonView): void;
  clear(): void;
  hub(): THREE.Vector3;
};

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const shape = [[0.004, 0.02], [0.014, 0.034], [0.034, 0.066], [0.055, 0.108], [WIDE, 0.15], [0.06, 0.186], [0.034, 0.207], [0.001, LONG]].map(([r, y]) => new THREE.Vector2(r, y));
  const balloon = (): Piece[] => [
    [new THREE.LatheGeometry(shape, 22), 0xffffff],
    [new THREE.ConeGeometry(0.011, 0.018, 8).translate(0, 0.024, 0), 0xd8d8d8],
  ];
  const b = buildBench(kit, {
    name: 'chem-balloons',
    width: 1.5,
    depth: 0.7,
    top: TOP,
    colour: 0x4a8fe0,
    board: { high: 2.42, colour: 0x24415f, title: 'Balloon molecules' },
    roughness: 0.28,
    parts: {
      ...Object.fromEntries(Array.from({ length: MOST }, (_, i) => [`p${i}`, balloon()])),
      ...Object.fromEntries(Array.from({ length: MOST }, (_, i) => [`a${i}`, [[new THREE.SphereGeometry(0.03, 16, 12), 0xf4f4f4] as Piece]])),
      hub: [[new THREE.SphereGeometry(0.036, 20, 14), 0x3b4450]],
    },
    screen: { x: 0, y: 2.05, w: 1.4, h: 0.5, idle: paintCard({ molecule: MOLECULES[0], bonds: 0, lone: 0, named: false, time: '' }) },
    shot: { position: [0, 1.72, 3.0], target: [0, 1.6, -0.1], fov: 38 },
  });
  // the rod that holds the central atom from behind, and two baskets of balloons that wait
  kit.steel.cyl(0.05, 0.06, 0.02, HUB.x, TOP, HUB.z - 0.2, 0x8c949e, 18);
  kit.steel.cyl(0.009, 0.009, HUB.y - TOP, HUB.x, TOP, HUB.z - 0.2, 0x8c949e, 10);
  kit.steel.box(0.014, 0.014, 0.2, HUB.x, HUB.y, HUB.z - 0.1, 0x8c949e);
  for (const [x, colour, name] of [[0.4, BLUE, 'bonds'], [0.62, YELLOW, 'lone pairs']] as const) {
    kit.paint.box(0.19, 0.1, 0.19, x, TOP + 0.05, 0.1, 0x9a7650);
    for (let i = 0; i < 5; i++) kit.paint.add(new THREE.SphereGeometry(0.045, 14, 10).scale(1, 0.85, 1).translate(x + ((i % 2) - 0.5) * 0.085, TOP + 0.115 + (i === 4 ? 0.045 : 0), 0.1 + (Math.floor(i / 2) - 0.5) * 0.08 * (i === 4 ? 0 : 1)), colour);
    plate(kit, name, x, TOP + 0.05, 0.196, 0.18, 0.045, '#fff6df', { px: 620 });
  }

  const rig = b.rig as BalloonRig;
  // where each balloon points now, how fast it turns and how far it is blown up
  const now = Array.from({ length: MOST }, () => ({ d: new THREE.Vector3(0, -1, 0), v: new THREE.Vector3(), size: 0, lone: false }));
  const [to, up, q, m, p, s1] = [new THREE.Vector3(), new THREE.Vector3(0, 1, 0), new THREE.Quaternion(), new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3()];
  // the molecule is turned a little, so that no balloon hides another
  const view = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.24, 0.5, 0));
  rig.pose = (s) => {
    const list = directions(s.bonds, s.lone);
    now.forEach((b2, i) => {
      const on = i < list.length;
      const lone = i >= s.bonds;
      if (on && b2.size < 0.02) {
        // a new one starts where there is the least room, from the front, and is pushed away
        b2.d.set(0.25 - 0.1 * i, -0.3, 0.9).normalize();
        b2.v.set(0, 0, 0);
      }
      if (on && lone !== b2.lone) b2.lone = lone;
      b2.size += ((on ? 1 : 0) - b2.size) * (1 - Math.exp(-s.dt * 7));
      if (on) {
        to.set(...list[i]).applyQuaternion(view);
        b2.v.addScaledVector(to.sub(b2.d), 46 * s.dt).multiplyScalar(Math.exp(-5.5 * s.dt));
        b2.d.addScaledVector(b2.v, s.dt).normalize();
      }
      if (b2.size < 0.02) {
        rig.works.hide(`p${i}`);
        rig.works.hide(`a${i}`);
        return;
      }
      q.setFromUnitVectors(up, b2.d);
      const k = b2.size;
      const fat = k * (b2.lone ? 1.14 : 1);
      rig.works.place(`p${i}`, m.compose(p.set(HUB.x, HUB.y, HUB.z), q, s1.set(fat, k, fat)));
      rig.works.tint(`p${i}`, b2.lone ? YELLOW : BLUE);
      if (s.atoms && on && !lone) rig.works.at(`a${i}`, HUB.x + b2.d.x * (LONG + 0.025), HUB.y + b2.d.y * (LONG + 0.025), HUB.z + b2.d.z * (LONG + 0.025));
      else rig.works.hide(`a${i}`);
    });
    rig.works.at('hub', HUB.x, HUB.y, HUB.z);
    rig.draw(paintCard(s));
  };
  rig.clear = () => {
    for (const b2 of now) b2.size = 0;
    rig.pose({ molecule: MOLECULES[0], bonds: 0, lone: 0, atoms: false, named: false, time: '', dt: 0 });
  };
  rig.hub = () => rig.toWorld(new THREE.Vector3(HUB.x, HUB.y + LONG + 0.1, HUB.z));
  rig.clear();
  return b.exhibit();
}
