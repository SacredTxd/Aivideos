// What the student rides in and what they move: the red blood cell seen from its seat, with a place on its rim for
// each oxygen molecule, and the molecules themselves as ball models (carbon dark grey, oxygen red, nitrogen blue).
// They are drawn very much larger than they are beside a cell.
import * as THREE from 'three';
import { TAU } from '../../../core/math';
import type { Cargo } from '../../../minigames/games/blood-run.model';
import { limb, Mesher, type P3 } from '../mesher';
import { BRIGHT, DARK, redCell } from './crowd';

const C = 0x3a3d44;
const O = 0xe23b2e;
const N = 0x2f62d9;
const H = 0xf2f2f2;

/** Ball models, each about 0.5 m wide round the origin. */
const MODELS: Record<Cargo, [colour: number, r: number, at: P3][]> = {
  // two oxygen atoms
  oxygen: [[O, 0.19, [-0.12, 0, 0]], [O, 0.19, [0.12, 0, 0]]],
  // O=C=O in a straight line
  dioxide: [[C, 0.17, [0, 0, 0]], [O, 0.17, [-0.25, 0, 0]], [O, 0.17, [0.25, 0, 0]]],
  // the ring of a glucose molecule: five carbons and an oxygen, the sixth carbon outside it, and its –OH groups
  glucose: [
    ...[0, 1, 2, 3, 4].map((i) => [C, 0.12, ring(i, 0.21)] as [number, number, P3]),
    [O, 0.12, ring(5, 0.21)],
    ...[0, 1, 2, 3].map((i) => [O, 0.085, ring(i, 0.37)] as [number, number, P3]),
    [C, 0.1, ring(4, 0.36)],
    [O, 0.085, ring(4, 0.5)],
  ],
  // glycine, the simplest amino acid: H2N–CH2–COOH
  amino: [[N, 0.15, [-0.34, 0.04, 0]], [C, 0.15, [-0.12, -0.05, 0]], [C, 0.15, [0.12, 0.06, 0]], [O, 0.14, [0.2, 0.27, 0]], [O, 0.14, [0.34, -0.06, 0]], [H, 0.08, [-0.46, 0.14, 0.06]], [H, 0.08, [-0.42, -0.1, -0.06]]],
  // urea: a carbon between an oxygen and two nitrogens
  urea: [[C, 0.15, [0, 0, 0]], [O, 0.16, [0, 0.24, 0]], [N, 0.15, [-0.22, -0.13, 0]], [N, 0.15, [0.22, -0.13, 0]], [H, 0.08, [-0.36, -0.06, 0]], [H, 0.08, [-0.22, -0.29, 0]], [H, 0.08, [0.36, -0.06, 0]], [H, 0.08, [0.22, -0.29, 0]]],
};
function ring(i: number, r: number): P3 {
  const a = (i / 6) * TAU + Math.PI / 6;
  return [Math.cos(a) * r, Math.sin(a) * r, 0];
}
/** how many atoms of each element a model has, for the tests */
export const atoms = (kind: Cargo): Record<'C' | 'O' | 'N', number> => {
  const n = (c: number): number => MODELS[kind].filter((a) => a[0] === c).length;
  return { C: n(C), O: n(O), N: n(N) };
};

export class Molecules {
  readonly material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, envMapIntensity: 0.7, emissive: 0xffffff, emissiveIntensity: 0.04 });
  private readonly made = new Map<Cargo, THREE.BufferGeometry>();

  geometry(kind: Cargo): THREE.BufferGeometry {
    let g = this.made.get(kind);
    if (!g) {
      const m = new Mesher();
      for (const [colour, r, at] of MODELS[kind]) m.add(new THREE.SphereGeometry(r, 16, 11).translate(...at), colour);
      g = m.build('', this.material).geometry;
      this.made.set(kind, g);
    }
    return g;
  }

  mesh(kind: Cargo): THREE.Mesh {
    const mesh = new THREE.Mesh(this.geometry(kind), this.material);
    mesh.name = `blood-run-${kind}`;
    return mesh;
  }

  dispose(): void {
    for (const g of this.made.values()) g.dispose();
    this.material.dispose();
  }
}

/** the size of the cell the student sits in */
export const CELL = { r: 1.15, seat: 0.1 } as const;

/** The red blood cell as it is seen from its own seat: +z is the way it looks. */
export class Cockpit {
  readonly object = new THREE.Group();
  /** the cell's own colour: dark red without oxygen, bright red with it */
  private readonly skin = new THREE.MeshStandardMaterial({ color: BRIGHT.clone(), roughness: 0.62, envMapIntensity: 0.3, emissive: 0x000000 });
  private readonly metal = new THREE.MeshStandardMaterial({ color: 0xb9c0c7, roughness: 0.3, metalness: 0.7, envMapIntensity: 1 });
  private readonly knob = new THREE.MeshStandardMaterial({ color: 0xf2b81f, roughness: 0.35, emissive: 0xf2b81f, emissiveIntensity: 0.18 });
  /** the pump that squeezes the ventricle, worked from the seat: it rises out of the cell only when it is needed */
  readonly pump = new THREE.Group();
  readonly plunger = new THREE.Group();
  private readonly trash: { dispose(): void }[] = [];
  private full = 1;

  constructor(pores: THREE.Texture | null) {
    this.object.name = 'blood-run-cell';
    this.skin.normalMap = pores;
    this.skin.normalScale.set(0.25, 0.25);
    const disc = new THREE.Mesh(redCell(56).scale(CELL.r, CELL.r * 1.15, CELL.r), this.skin);
    disc.name = 'blood-run-my-cell';
    const rail = new THREE.Mesh(limb([[-0.62, 0.2, 0.62, 0.03], [-0.52, 0.42, 0.86, 0.03], [0, 0.47, 0.98, 0.034], [0.52, 0.42, 0.86, 0.03], [0.62, 0.2, 0.62, 0.03]], 28, 9), this.metal);
    this.rail = rail;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.36, 22).translate(0, 0.18, 0), this.metal);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 12).translate(0, 0.5, 0), this.metal);
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.42, 6, 14).rotateZ(Math.PI / 2).translate(0, 0.82, 0), this.knob);
    this.plunger.add(rod, grip);
    this.pump.add(sleeve, this.plunger);
    this.pump.position.set(0, 0.2, 1.3);
    this.pump.visible = false;
    this.object.add(disc, rail, this.pump);
    for (const m of [disc, rail, sleeve, rod, grip]) this.trash.push(m.geometry);
    this.trash.push(this.skin, this.metal, this.knob);
  }
  readonly rail: THREE.Mesh;

  /** 0 to 1: how much of its oxygen the cell carries; the colour glides there */
  colour(oxygen: number, dt: number): void {
    this.full += (oxygen - this.full) * (1 - Math.exp(-dt * 2.4));
    this.skin.color.copy(DARK).lerp(BRIGHT, this.full);
  }

  /** the cell glows while a particle is held over it */
  glow(on: number): void {
    this.skin.emissive.setRGB(0.55 * on, 0.16 * on, 0.1 * on);
  }

  /** how far the plunger goes down */
  readonly stroke = 0.34;
  private readonly slots: THREE.Mesh[] = [];
  /** oxygen that sits on the rim of the cell, up to three */
  setOxygen(n: number, molecules: Molecules): void {
    while (this.slots.length < 3) {
      const x = this.slots.length - 1;
      const m = molecules.mesh('oxygen');
      m.scale.setScalar(0.62);
      // the same places as Ride.spot gives, seen from the seat: the way of the blood is on the right
      m.position.set(-x * 0.62, 0.3, 0.98 - 0.2 * x * x);
      m.rotation.set(-0.5, Math.PI, 0);
      this.object.add(m);
      this.slots.push(m);
    }
    this.slots.forEach((m, i) => (m.visible = i < n));
  }

  /** the bar folds down into the cell at a stop, out of the way of what is moved */
  fold(k: number): void {
    this.rail.visible = k < 0.9;
    this.rail.position.set(0, -0.62 * k, -0.3 * k);
  }

  /** the plunger, 0 up to 1 pushed down */
  setPump(k: number): void {
    this.plunger.position.y = -this.stroke * k;
  }

  dispose(): void {
    for (const x of this.trash) x.dispose();
    this.object.removeFromParent();
  }
}
