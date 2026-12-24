// The car of the digestive coaster: a round tub with a sprayer on its nose and five tanks in front of the driver.
// `parkedCar` is the one that stands by the mouth; `Cockpit` is what is seen of it from the seat during the ride.
import * as THREE from 'three';
import { clamp, damp, smooth, TAU } from '../../../core/math';
import { canvasTex } from '../../../core/textures';
import { TANK_NAMES, tankName, TANKS, type StageId, type Tank } from '../../../minigames/games/digestive-defender.model';
import { limb, Mesher, rgb } from '../mesher';
import { TANK_COLOURS, type Larder } from './food';

const CREAM = 0xf6ead2;
const RED = 0xb02e55;
const NAVY = 0x27324a;
const STEEL = 0x98a1aa;
const GOLD = 0xf2b81f;

/** The tub, open at the top: rings from the keel up the outside, over the rim and down the inside. +z is ahead. */
function tub(m: Mesher): void {
  // [part of the full width, height, colour]
  const ring: [number, number, number][] = [[0.0, 0.1, NAVY], [0.5, 0.1, NAVY], [0.78, 0.17, NAVY], [0.93, 0.32, RED], [1.0, 0.5, RED], [1.0, 0.62, CREAM], [0.985, 0.72, CREAM], [0.94, 0.77, CREAM], [0.88, 0.74, CREAM], [0.84, 0.6, NAVY], [0.8, 0.36, NAVY], [0.6, 0.27, NAVY], [0, 0.25, NAVY]];
  const n = 40;
  const at = (i: number, k: number): THREE.Vector3 => {
    const a = (k / n) * TAU;
    const [r, y] = ring[i];
    const nose = Math.max(0, Math.cos(a));
    // longer in front, and the rim rises to the nose
    return new THREE.Vector3(Math.sin(a) * 0.74 * r, y + (y > 0.3 ? 0.12 * nose * nose : 0), Math.cos(a) * (1.02 + 0.22 * nose) * r);
  };
  const flat = (v: THREE.Vector3): [number, number, number] => [v.x, v.y, v.z];
  const nor = (i: number, k: number): [number, number, number] => {
    const [a, b] = [at(Math.max(0, i - 1), k), at(Math.min(ring.length - 1, i + 1), k)];
    const t = at(i, k + 0.5).sub(at(i, k - 0.5));
    if (t.lengthSq() < 1e-8) return [0, i ? 1 : -1, 0];
    return flat(b.sub(a).cross(t).negate().normalize());
  };
  for (let i = 0; i < ring.length - 1; i++)
    for (let k = 0; k < n; k++) {
      const c = [rgb(ring[i][2]), rgb(ring[i + 1][2])];
      const p = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)].map(flat) as [never, never, never, never];
      m.quad(p, [nor(i, k), nor(i, k + 1), nor(i + 1, k + 1), nor(i + 1, k)], [c[0], c[0], c[1], c[1]]);
    }
}

/** The sprayer: a stout barrel with a bell at its end. It looks along +z from the origin; `put` sets it in its place. */
function barrel(m: Mesher, k: number, put: (g: THREE.BufferGeometry) => THREE.BufferGeometry = (g) => g): void {
  m.add(put(new THREE.SphereGeometry(0.085 * k, 18, 12)), STEEL);
  m.add(put(new THREE.CylinderGeometry(0.05 * k, 0.062 * k, 0.34 * k, 18).rotateX(Math.PI / 2).translate(0, 0, 0.17 * k)), CREAM);
  for (const z of [0.09, 0.2]) m.add(put(new THREE.CylinderGeometry(0.068 * k, 0.068 * k, 0.028 * k, 18).rotateX(Math.PI / 2).translate(0, 0, z * k)), GOLD);
  m.add(put(new THREE.LatheGeometry([[0.045, 0], [0.056, 0.04], [0.088, 0.1], [0.098, 0.12], [0.088, 0.125], [0.05, 0.06], [0.03, 0.03], [0, 0.02]].map(([r, y]) => new THREE.Vector2(r * k, y * k)), 22).rotateX(Math.PI / 2).translate(0, 0, 0.33 * k)), GOLD);
}

/** The car by the mouth: one mesh, with a second for its glass. */
export function parkedCar(material: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.name = 'body-gut-car';
  const m = new Mesher();
  tub(m);
  // the seat, and four small wheels
  m.add(new THREE.CylinderGeometry(0.42, 0.46, 0.2, 24).translate(0, 0.32, -0.12), RED);
  m.add(limb([[-0.38, 0.72, -0.6, 0.09], [0, 0.86, -0.72, 0.11], [0.38, 0.72, -0.6, 0.09]], 14, 10), RED);
  for (const [x, z] of [[-0.56, 0.56], [0.56, 0.56], [-0.56, -0.56], [0.56, -0.56]]) {
    m.add(new THREE.CylinderGeometry(0.15, 0.15, 0.11, 20).rotateZ(Math.PI / 2).translate(x, 0.15, z), NAVY);
    m.add(new THREE.CylinderGeometry(0.075, 0.075, 0.125, 14).rotateZ(Math.PI / 2).translate(x, 0.15, z), GOLD);
  }
  // the grab rail, the rack for the tanks and the sprayer on the nose
  m.add(limb([[-0.5, 0.78, 0.56, 0.026], [-0.36, 0.98, 0.8, 0.026], [0, 1.02, 0.88, 0.028], [0.36, 0.98, 0.8, 0.026], [0.5, 0.78, 0.56, 0.026]], 26, 8), STEEL);
  barrel(m, 1.35, (g) => g.rotateX(-0.12).translate(0, 1.02, 1.12));
  const juice = new Mesher();
  TANKS.forEach((t, i) => {
    const a = (2 - i) * 0.3;
    const [x, z] = [Math.sin(a) * 0.66, Math.cos(a) * 0.82 + 0.06];
    m.add(new THREE.CylinderGeometry(0.072, 0.078, 0.04, 16).translate(x, 0.9, z), NAVY);
    m.add(new THREE.CylinderGeometry(0.066, 0.066, 0.035, 16).translate(x, 1.12, z), STEEL);
    juice.add(new THREE.CylinderGeometry(0.06, 0.06, 0.17, 16).translate(x, 1.01, z), TANK_COLOURS[t]);
  });
  const body = m.build('body-gut-car-tub', material);
  body.castShadow = true;
  const glass = juice.build('body-gut-car-tanks', material);
  g.add(body, glass);
  return g;
}

/** what is written on the plates: every tank by its name, and the amylase of the mouth and the stomach by its longer one */
const PLATES: { tank: Tank; lines: string[] }[] = [...TANKS.map((tank) => ({ tank, lines: [TANK_NAMES[tank]] })), { tank: 'amylase', lines: tankName('amylase', 'mouth').split(' ') }];
/** the plates, one under the other in one picture */
function namesTex(): THREE.CanvasTexture {
  const high = 96;
  return canvasTex(256, high * PLATES.length, (c, w) => {
    PLATES.forEach(({ tank, lines }, i) => {
      c.fillStyle = `#${TANK_COLOURS[tank].toString(16).padStart(6, '0')}`;
      c.fillRect(0, i * high, w, high);
      c.fillStyle = 'rgba(16,20,32,0.45)';
      c.fillRect(0, i * high, w, high);
      c.fillStyle = '#ffffff';
      c.font = `800 ${lines.length > 1 ? 46 : 54}px "Atkinson Hyperlegible Next", "Baloo 2", system-ui, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      lines.forEach((line, k) => c.fillText(line, w / 2, (i + (k + 1) / (lines.length + 1) + (lines.length > 1 ? (k - 0.5) * 0.12 : 0)) * high + 3, w - 14));
    });
  });
}

interface Jar {
  tank: Tank;
  group: THREE.Group;
  liquid: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  tokens: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  plate: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  /** what is pressed: nothing of it is drawn */
  press: THREE.Mesh;
  level: number;
  full: number;
  lift: number;
}

/** put one of the plates on a sheet */
function write(sheet: THREE.BufferGeometry, i: number): void {
  const uv = sheet.attributes.uv;
  [0, 0, 1, 1].forEach((down, k) => uv.setY(k, 1 - (i + down) / PLATES.length));
  uv.needsUpdate = true;
}

const HIGH = 0.17;
const WIDE = 0.076;

/**
 * What the driver sees of the car, laid out before the eye: x to the right, y up, and ahead is -z. It is fixed to the
 * view, so the tanks are always in reach of the thumb just over the buttons.
 */
export class Cockpit {
  readonly object = new THREE.Group();
  readonly jars: Jar[] = [];
  private readonly rack = new THREE.Group();
  private readonly gun = new THREE.Group();
  private readonly metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25, envMapIntensity: 0.95 });
  private readonly glass = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.06, envMapIntensity: 0.9, depthWrite: false });
  private readonly names = namesTex();
  private readonly glow: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly trash: { dispose(): void }[] = [];
  private kick = 0;
  private readonly aim = new THREE.Quaternion();
  private readonly want = new THREE.Quaternion();
  private readonly tmp = new THREE.Vector3();
  private readonly turn = new THREE.Matrix4();

  constructor(larder: Larder) {
    this.object.name = 'gut-cockpit';
    const deck = new Mesher();
    // the curved front of the car under the tanks, and the rail before it
    const arc = (r: number, y: number, z: number, thick: number): THREE.BufferGeometry => limb([-2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1].map((k) => [k * r, y - 0.04 * k * k, z + 0.16 * k * k, thick] as [number, number, number, number]), 48, 14);
    deck.add(arc(0.86, -0.075, -0.03, 0.075), CREAM);
    deck.add(arc(0.88, -0.19, 0.0, 0.1), RED);
    deck.add(arc(0.9, -0.34, 0.03, 0.12), NAVY);
    const front = deck.build('gut-deck', this.metal);
    const shaft = new Mesher();
    shaft.add(new THREE.CylinderGeometry(0.05, 0.075, 0.34, 18).translate(0, -0.2, 0), NAVY);
    shaft.add(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 22).translate(0, -0.05, 0), GOLD);
    const post = shaft.build('gut-post', this.metal);
    const m = new Mesher();
    barrel(m, 1.5);
    const pipe = m.build('gut-sprayer', this.metal);
    this.gun.add(pipe);
    this.gunBase.add(post, this.gun);
    this.rack.add(front);
    this.trash.push(front.geometry, post.geometry, pipe.geometry);

    const [liquid, glass] = [new THREE.CylinderGeometry(WIDE * 0.86, WIDE * 0.86, HIGH * 0.8, 20).translate(0, HIGH * 0.4, 0), new THREE.CylinderGeometry(WIDE, WIDE, HIGH, 22, 1, true).translate(0, HIGH / 2, 0)];
    const lid = new Mesher();
    lid.add(new THREE.CylinderGeometry(WIDE * 1.06, WIDE * 1.06, 0.018, 22).translate(0, HIGH, 0), STEEL);
    lid.add(new THREE.CylinderGeometry(WIDE * 0.42, WIDE * 0.5, 0.025, 14).translate(0, HIGH + 0.02, 0), GOLD);
    lid.add(new THREE.CylinderGeometry(WIDE * 1.1, WIDE * 1.14, 0.03, 22).translate(0, 0, 0), STEEL);
    const cap = lid.build('', this.metal).geometry;
    const press = new THREE.BoxGeometry(0.19, HIGH + 0.12, 0.16).translate(0, HIGH / 2 - 0.01, 0);
    const none = new THREE.MeshBasicMaterial({ visible: false });
    this.trash.push(liquid, glass, cap, press, none);
    TANKS.forEach((tank, i) => {
      const group = new THREE.Group();
      const colour = new THREE.Color(TANK_COLOURS[tank]);
      const fluid = new THREE.Mesh(liquid, new THREE.MeshStandardMaterial({ color: colour, transparent: true, opacity: 0.62, roughness: 0.1, emissive: colour, emissiveIntensity: 0.35, depthWrite: false }));
      // the enzyme itself, floating in its tank
      const some: THREE.BufferGeometry[] = [];
      const base = larder.token(tank);
      for (let k = 0; k < 6; k++) {
        const g = (base.index ? base.toNonIndexed() : base.clone()).deleteAttribute('uv');
        const [a, s] = [k * 2.4, 0.075];
        g.rotateZ(a * 1.7).scale(s, s, s).translate(Math.cos(a) * WIDE * 0.42, HIGH * (0.14 + 0.125 * k), Math.sin(a) * WIDE * 0.3 + WIDE * 0.3);
        some.push(g);
      }
      const n = some.reduce((s, g) => s + g.attributes.position.count, 0);
      const all = new THREE.BufferGeometry();
      for (const name of ['position', 'normal']) {
        const data = new Float32Array(n * 3);
        let at = 0;
        for (const g of some) {
          data.set(g.attributes[name].array as Float32Array, at);
          at += g.attributes[name].array.length;
        }
        all.setAttribute(name, new THREE.BufferAttribute(data, 3));
      }
      for (const g of some) g.dispose();
      const tokens = new THREE.Mesh(all, new THREE.MeshStandardMaterial({ color: colour.clone().lerp(new THREE.Color(0xffffff), 0.45), roughness: 0.3, emissive: colour, emissiveIntensity: 0.3 }));
      const sheet = new THREE.PlaneGeometry(0.184, 0.069).translate(0, -0.05, WIDE + 0.03);
      write(sheet, i);
      const plate = new THREE.Mesh(sheet, new THREE.MeshBasicMaterial({ map: this.names, toneMapped: false, fog: false }));
      const box = new THREE.Mesh(press, none);
      const pane = new THREE.Mesh(glass, this.glass);
      pane.renderOrder = 4;
      fluid.renderOrder = 3;
      group.add(new THREE.Mesh(cap, this.metal), tokens, fluid, pane, plate, box);
      this.rack.add(group);
      this.trash.push(all, tokens.material, fluid.material, sheet, plate.material);
      this.jars.push({ tank, group, liquid: fluid, tokens, plate, press: box, level: 0, full: 0, lift: 0 });
    });
    // a ring of light round the foot of the tank that is loaded
    this.glow = new THREE.Mesh(new THREE.TorusGeometry(WIDE * 1.22, 0.009, 8, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 0.9), fog: false }));
    this.rack.add(this.glow);
    this.trash.push(this.glow.geometry, this.glow.material, this.metal, this.glass, this.names);
    this.object.add(this.rack, this.gunBase);
    this.fit(1.6, 0.3, 1);
  }
  readonly gunBase = new THREE.Group();

  /**
   * Lay the tanks out for the shape of the screen: `low` is how far under the middle of the view the car's edge lies
   * (as a slope), `size` how much larger than usual everything is.
   */
  fit(ahead: number, low: number, size: number): void {
    this.rack.position.set(0, -ahead * low + 0.105 * size, -ahead);
    this.rack.scale.setScalar(size);
    this.jars.forEach((j, i) => {
      // three tanks to the left of the sprayer and two to the right, lipase beside bile
      const x = i < 3 ? -0.12 - (2 - i) * 0.192 : 0.19 + (i - 3) * 0.192;
      j.group.position.set(x, -0.04 * (x / 0.86) ** 2, 0.16 * (x / 0.86) ** 2);
      // each turns its face to the driver
      j.group.rotation.set(0.12, -x * 0.35, 0);
    });
    this.gunBase.position.set(0, -ahead * 1.12 * low + 0.17 * size, -ahead * 1.12);
    this.gunBase.scale.setScalar(size * 1.05);
  }

  /** Which tanks are filled, and for which stage: the amylase has another name in the mouth. */
  fill(tanks: Tank[], stage?: StageId): void {
    for (const j of this.jars) j.full = tanks.includes(j.tank) ? 1 : 0;
    if (stage) write(this.jars[0].plate.geometry, stage === 'intestine' ? 0 : TANKS.length);
  }

  /** The sprayer swings to a place given in the cockpit's own space. */
  point(at: THREE.Vector3): void {
    const d = this.tmp.copy(at).sub(this.gunBase.position);
    this.turn.lookAt(d, new THREE.Vector3(0, 0, 0), THREE.Object3D.DEFAULT_UP);
    this.want.setFromRotationMatrix(this.turn);
  }
  recoil(): void {
    this.kick = 1;
  }
  /** the mouth of the sprayer, in the world */
  muzzle(out: THREE.Vector3): THREE.Vector3 {
    return this.gun.localToWorld(out.set(0, 0, 0.6));
  }

  update(dt: number, loaded: Tank | null, still: boolean): void {
    this.aim.slerp(this.want, damp(16, dt));
    this.gun.quaternion.copy(this.aim);
    this.kick = Math.max(0, this.kick - dt * 5);
    this.gun.position.set(0, 0, still ? 0 : 0.06 * this.kick);
    this.glow.visible = false;
    for (const j of this.jars) {
      j.level += clamp(j.full - j.level, -dt / 0.8, dt / 0.8);
      const on = j.tank === loaded && j.full > 0;
      j.lift += ((on ? 1 : 0) - j.lift) * damp(12, dt);
      j.group.position.y = 0.035 * j.lift;
      const k = smooth(0, 1, j.level);
      j.liquid.visible = j.tokens.visible = k > 0.02;
      j.liquid.scale.y = Math.max(0.02, k);
      j.tokens.scale.y = Math.max(0.02, k);
      j.liquid.material.emissiveIntensity = 0.28 + 0.55 * j.lift;
      j.plate.material.color.setScalar(0.38 + 0.42 * k + 0.35 * j.lift);
      if (!on) continue;
      this.glow.visible = true;
      this.glow.position.copy(j.group.position).setY(j.group.position.y + 0.005);
    }
  }

  dispose(): void {
    for (const x of this.trash) x.dispose();
    this.object.removeFromParent();
  }
}
