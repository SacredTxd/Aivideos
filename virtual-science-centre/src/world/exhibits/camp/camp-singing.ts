// The singing place: a one-string guitar on the left (a sound box, a long neck with twelve marks, a sliding clamp that
// stops the string), a carved owl on the right that listens, a ribbon hanging between them, and behind them two clap
// boards on a post, facing the rock face 85 m to the south, with three distance signs and the post to hang one on.
// Everything that moves is three draw calls: the parts, the string and the signs.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place, roundedBox } from '../../../core/geo';
import { canvasTex } from '../../../core/textures';
import type { Exhibit } from '../../../core/types';
import { FULL_LENGTH, MARK, OPEN, SIGNS } from '../../../stations/sims/camp/camp-singing.model';
import { FONT } from '../../campus/base/signs';
import { Ghosts } from '../../campus/garden/handling';
import { Parts, shape, type Piece } from '../../camp/parts';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

const DARK = 0x5a412c;
const LOG = 0x9a7650;
const SPRUCE = 0xd8a868;
const IRON = 0x30343a;

/** the string: over the bridge at the bottom, up to the nut at the top */
export const STRING = { x: -2.3, z: 0.1, bridge: 0.44 };
const SEG = 32;
/** half way between string and owl hangs the ribbon */
export const RIBBON_X = 0.35;
const RIBBON = { y: 1.62, len: 0.5 };
const OWL = { x: 2.62, z: 0, yaw: -0.85 };
/** the hinge of the two boards */
const CLAP = { x: 0, y: 0.98, z: -0.9 };
const SIGN_W = 0.52;
const SIGN_H = 0.2;
const HOOK = { x: 0.98, y: 1.18, z: -1.05 };
const RACK = { x: -1.12, y: 1.52, z: -1.0, step: 0.27 };

type Part = 'clamp' | 'eyes' | 'ribbon' | 'left' | 'right';
export type Sign = (typeof SIGNS)[number];

export interface SingingRig {
  root: THREE.Object3D;
  grips: { string: THREE.Object3D; clamp: THREE.Object3D; boards: THREE.Object3D; signs: Record<Sign, THREE.Object3D> };
  /** the string stopped at a length; it bulges by `bend` metres sideways, furthest at `peak` (0 to 1 along its sounding part), as a curve or, while it is held, as two straight lines */
  setString(length: number, bend: number, peak: number, held: boolean): void;
  setClamp(length: number): void;
  /** 0: the owl's eyes are dark, 1: they shine */
  setEyes(level: number): void;
  /** the lower end of the ribbon moves this far sideways, in metres */
  setRibbon(dx: number): void;
  /** how far each clap board stands open, in radians */
  setBoards(open: number): void;
  setSign(sign: Sign, x: number, y: number, z: number): void;
  /** put the signs away: they would stand behind the air between string and owl */
  showSigns(on: boolean): void;
  places: {
    /** the sounding part's middle at a length */
    middle(length: number): THREE.Vector3;
    bridge: THREE.Vector3;
    owl: THREE.Vector3;
    clap: THREE.Vector3;
    rack(sign: Sign): THREE.Vector3;
    hook: THREE.Vector3;
    timer: THREE.Vector3;
  };
  /** the view past the clap boards to the rock face */
  far: { position: [number, number, number]; target: [number, number, number]; fov: number };
}

function signTexture(): THREE.CanvasTexture {
  return canvasTex(384, 512, (c, w, h) => {
    const row = h / 3;
    SIGNS.forEach((m, i) => {
      c.fillStyle = '#1f3a52';
      c.fillRect(0, row * i, w, row);
      c.strokeStyle = '#ffe39a';
      c.lineWidth = 6;
      c.strokeRect(12, row * i + 12, w - 24, row - 24);
      c.fillStyle = '#fff6df';
      c.font = `800 ${row * 0.56}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      fitText(c, `${m} m`, w / 2, row * (i + 0.54), w * 0.85);
    });
  });
}

/** A body like a guitar's, seen from the front: two bouts and a waist, `d` thick, its middle at the origin. */
function guitarBody(grow: number, d: number): THREE.BufferGeometry {
  const half: [number, number][] = [[0, -0.33], [0.16, -0.325], [0.255, -0.24], [0.27, -0.12], [0.215, 0.0], [0.175, 0.06], [0.2, 0.15], [0.215, 0.22], [0.17, 0.3], [0, 0.32]];
  const pts = [...half, ...half.slice(1, -1).reverse().map(([x, y]): [number, number] => [-x, y])].map(([x, y]) => new THREE.Vector3(x * grow, y * grow, 0));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
  const s = new THREE.Shape(curve.getPoints(44).map((p) => new THREE.Vector2(p.x, p.y)));
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
}

export function build(kit: ExhibitKit): Exhibit<SingingRig> {
  const { timber, steel, paint, plates } = kit;
  const top = STRING.bridge + FULL_LENGTH;

  /* ---- the one-string guitar on its stand ---- */
  const body = new THREE.Vector3(STRING.x, 0.52, STRING.z - 0.1);
  timber.add(guitarBody(1, 0.12).translate(body.x, body.y, body.z), 0x8a4f2a);
  timber.add(guitarBody(0.95, 0.012).translate(body.x, body.y, body.z + 0.062), SPRUCE);
  paint.add(place(new THREE.CylinderGeometry(0.068, 0.068, 0.006, 26).rotateX(Math.PI / 2), body.x, 0.66, body.z + 0.069), 0x17100b);
  paint.add(place(new THREE.TorusGeometry(0.074, 0.006, 6, 26), body.x, 0.66, body.z + 0.069), 0x5a2f18);
  timber.box(0.16, 0.026, 0.022, STRING.x, STRING.bridge - 0.012, STRING.z - 0.02, 0x2a1c12);
  timber.box(0.085, top - 0.78, 0.035, STRING.x, (top + 0.82) / 2, STRING.z - 0.05, 0x4a2c1a);
  timber.box(0.12, 0.2, 0.03, STRING.x, top + 0.12, STRING.z - 0.055, 0x4a2c1a);
  timber.box(0.09, 0.014, 0.03, STRING.x, top + 0.004, STRING.z - 0.025, 0xf0e6cf);
  steel.cyl(0.012, 0.012, 0.07, STRING.x + 0.09, top + 0.1, STRING.z - 0.05, 0xc9ced3, 8);
  // a mark on the neck every 11 cm, and the middle one brighter
  for (let i = 5; i < OPEN; i++) paint.box(0.088, i === 6 ? 0.012 : 0.007, 0.004, STRING.x, STRING.bridge + i * MARK, STRING.z - 0.031, 0xf2ead6);
  for (const [dx, dz] of [[-0.3, 0.16], [0.3, 0.16], [0, -0.42]] as const) timber.beam([STRING.x + dx, 0, STRING.z - 0.1 + dz], [STRING.x + dx * 0.35, dz < 0 ? 1.0 : 0.3, STRING.z - 0.14], 0.035, DARK);
  timber.beam([STRING.x - 0.26, 0.17, STRING.z - 0.03], [STRING.x + 0.26, 0.17, STRING.z - 0.03], 0.035, DARK);
  kit.colliders.push(boxCollider(STRING.x, 0.9, STRING.z - 0.1, 0.6, 1.8, 0.5));

  /* ---- the owl, carved from a stump ---- */
  const owl = new THREE.Matrix4().makeRotationY(OWL.yaw).setPosition(OWL.x, 0, OWL.z);
  const carve = (g: THREE.BufferGeometry, colour: number, x: number, y: number, z: number, rx = 0, rz = 0) => timber.add(place(g, x, y, z, rx, 0, rz).applyMatrix4(owl), colour);
  carve(new THREE.CylinderGeometry(0.25, 0.3, 0.5, 14), DARK, 0, 0.25, 0);
  carve(new THREE.CylinderGeometry(0.25, 0.25, 0.012, 14), SPRUCE, 0, 0.505, 0);
  carve(new THREE.SphereGeometry(0.235, 18, 14).scale(1, 1.5, 0.92), LOG, 0, 0.86, 0);
  carve(new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.35, 0.5), SPRUCE, 0, 0.8, 0.135);
  carve(new THREE.SphereGeometry(0.2, 18, 12).scale(1.12, 0.86, 0.95), LOG, 0, 1.2, 0.02);
  for (const s of [-1, 1]) {
    carve(new THREE.ConeGeometry(0.055, 0.14, 8), DARK, s * 0.15, 1.38, 0, 0, -s * 0.35);
    carve(new THREE.SphereGeometry(0.1, 12, 8).scale(0.45, 2.3, 1), DARK, s * 0.235, 0.86, -0.01, 0, s * 0.08);
    carve(new THREE.CylinderGeometry(0.082, 0.088, 0.03, 18).rotateX(Math.PI / 2), SPRUCE, s * 0.088, 1.22, 0.182);
    carve(new THREE.CylinderGeometry(0.028, 0.034, 0.05, 8), 0xd9a13a, s * 0.08, 0.53, 0.16);
  }
  carve(new THREE.ConeGeometry(0.032, 0.09, 8), 0xd9a13a, 0, 1.14, 0.215, Math.PI - 0.25);
  // rows of carved feathers
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r % 2); i++) carve(new THREE.SphereGeometry(0.03, 7, 5).scale(1, 0.8, 0.35), LOG, (i - (3 - (r % 2)) / 2) * 0.07, 0.68 + r * 0.075, 0.222 - Math.abs(r - 1.5) * 0.008);
  kit.colliders.push(cylinderCollider(OWL.x, OWL.z, 0.32, 1.4));

  /* ---- the ribbon's stand ---- */
  steel.cyl(0.014, 0.018, RIBBON.y + 0.06, RIBBON_X, 0, -0.42, IRON, 8);
  steel.cyl(0.12, 0.13, 0.025, RIBBON_X, 0, -0.42, IRON, 14);
  steel.beam([RIBBON_X, RIBBON.y + 0.03, -0.42], [RIBBON_X, RIBBON.y + 0.03, 0.02], 0.012, IRON);
  kit.colliders.push(cylinderCollider(RIBBON_X, -0.42, 0.12, 1.6));

  /* ---- the clap boards' post, the signs' rack and the post to hang one on ---- */
  timber.cyl(0.055, 0.07, CLAP.y - 0.02, CLAP.x, 0, CLAP.z, DARK, 10);
  steel.box(0.2, 0.04, 0.12, CLAP.x, CLAP.y - 0.01, CLAP.z, IRON);
  steel.beam([CLAP.x - 0.09, CLAP.y + 0.02, CLAP.z], [CLAP.x + 0.09, CLAP.y + 0.02, CLAP.z], 0.02, 0x9aa1a8);
  kit.colliders.push(cylinderCollider(CLAP.x, CLAP.z, 0.12, 1.5));
  timber.cyl(0.035, 0.042, RACK.y + 0.2, RACK.x, 0, RACK.z - 0.05, DARK, 8);
  SIGNS.forEach((_, i) => timber.box(0.44, 0.022, 0.03, RACK.x, RACK.y - i * RACK.step + SIGN_H / 2 + 0.03, RACK.z - 0.02, DARK));
  timber.cyl(0.035, 0.042, HOOK.y + 0.42, HOOK.x, 0, HOOK.z - 0.05, DARK, 8);
  paint.add(place(roundedBox(0.8, 0.2, 0.03, 0.01, 1), HOOK.x, HOOK.y + 0.29, HOOK.z), 0x20354a);
  plates.add(0.76, 0.17, [HOOK.x, HOOK.y + 0.29, HOOK.z + 0.017], (c, w, h) => {
    c.fillStyle = '#20354a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffe39a';
    c.font = `800 ${h * 0.6}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    fitText(c, 'To the rock face', w / 2, h * 0.54, w * 0.95);
  }, { px: 460 });
  for (const x of [RACK.x, HOOK.x]) kit.colliders.push(cylinderCollider(x, -1.05, 0.1, 1.6));

  /* ---------------------------------------------------------------- what moves */
  const object = new THREE.Group();
  const board = (s: number): Piece[] => [
    [new THREE.BoxGeometry(0.028, 0.5, 0.2).translate(s * 0.016, 0.27, 0), s < 0 ? 0xc9874a : 0xb87439],
    [new THREE.BoxGeometry(0.02, 0.2, 0.06).translate(s * 0.05, 0.36, 0), DARK],
    [new THREE.BoxGeometry(0.03, 0.05, 0.12).translate(s * 0.018, 0.02, 0), 0x9aa1a8],
  ];
  const ribbon: Piece[] = Array.from({ length: 7 }, (_, i): Piece => [new THREE.BoxGeometry(0.05, RIBBON.len / 7 + 0.002, 0.004).translate(0, -(i + 0.5) * (RIBBON.len / 7), 0), i % 2 ? 0xffffff : 0xe2422f]);
  const eye = (s: number): Piece[] => [
    [new THREE.CylinderGeometry(0.052, 0.052, 0.014, 18).rotateX(Math.PI / 2).translate(s * 0.088, 1.22, 0.2), 0xffffff],
    [new THREE.CylinderGeometry(0.024, 0.024, 0.02, 12).rotateX(Math.PI / 2).translate(s * 0.088, 1.22, 0.202), 0x101010],
  ];
  const parts = new Parts<Part>('singing-parts', {
    clamp: shape([
      [new THREE.BoxGeometry(0.15, 0.035, 0.022).translate(0, 0, 0.004), 0xe2572f],
      [new THREE.CylinderGeometry(0.03, 0.03, 0.05, 14).rotateX(Math.PI / 2).translate(0.09, 0, 0.0), 0xffc94a],
      [new THREE.BoxGeometry(0.13, 0.03, 0.02).translate(0, 0, -0.075), 0x8a2f1c],
    ]),
    eyes: shape([...eye(-1), ...eye(1)]),
    ribbon: shape(ribbon),
    left: shape(board(-1)),
    right: shape(board(1)),
  }, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }));

  // the string: a thin square bar whose cross-sections are moved sideways
  const steelGeo = new THREE.CylinderGeometry(1, 1, 1, 5, SEG, true);
  const base = Float32Array.from(steelGeo.attributes.position.array);
  const string = new THREE.Mesh(steelGeo, new THREE.MeshStandardMaterial({ color: 0xe9eef2, roughness: 0.3, metalness: 0.35, emissive: 0x9fb4c4, emissiveIntensity: 0.35 }));
  string.name = 'singing-string';
  string.frustumCulled = false;

  const map = signTexture();
  const signShape = (i: number): THREE.BufferGeometry => {
    const g = new THREE.PlaneGeometry(SIGN_W, SIGN_H).translate(0, 0, 0.0115);
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / 3);
    const back = new THREE.BoxGeometry(SIGN_W, SIGN_H, 0.02);
    const buv = back.attributes.uv;
    for (let k = 0; k < buv.count; k++) buv.setXY(k, 0.012, 0.98);
    return shape([[g, 0xffffff], [back, 0xffffff]]);
  };
  const signs = new Parts<`s${Sign}`>('singing-signs', Object.fromEntries(SIGNS.map((m, i) => [`s${m}`, signShape(i)])) as Record<`s${Sign}`, THREE.BufferGeometry>, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.7 }));
  object.add(parts.mesh, string, signs.mesh);

  const ghosts = new Ghosts();
  const grips: SingingRig['grips'] = {
    string: ghosts.make(0.16, 0.6, 0.08, object, STRING.x, 1.0, STRING.z),
    clamp: ghosts.make(0.24, 0.07, 0.1, object, STRING.x + 0.03, top, STRING.z),
    boards: ghosts.make(0.5, 0.5, 0.22, object, CLAP.x, CLAP.y + 0.3, CLAP.z),
    signs: { 85: ghosts.make(SIGN_W, SIGN_H, 0.03, object), 170: ghosts.make(SIGN_W, SIGN_H, 0.03, object), 680: ghosts.make(SIGN_W, SIGN_H, 0.03, object) },
  };

  const rack = (sign: Sign): THREE.Vector3 => new THREE.Vector3(RACK.x, RACK.y - SIGNS.indexOf(sign) * RACK.step, RACK.z);
  const rig: SingingRig = {
    root: object,
    grips,
    setString(length, bend, peak, held) {
      const p = steelGeo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = base[i * 3 + 1] + 0.5;
        const y = k * FULL_LENGTH;
        const s = y / length;
        const out = s >= 1 ? 0 : held ? (s < peak ? s / peak : (1 - s) / (1 - peak)) : Math.sin(Math.PI * s);
        p.setXYZ(i, STRING.x + base[i * 3] * 0.0045 + bend * out, STRING.bridge + y, STRING.z + base[i * 3 + 2] * 0.0045);
      }
      p.needsUpdate = true;
      grips.string.scale.y = length * 0.72;
      grips.string.position.y = STRING.bridge + length * 0.46;
    },
    setClamp(length) {
      parts.pose('clamp', STRING.x, STRING.bridge + length, STRING.z + 0.004);
      grips.clamp.position.y = STRING.bridge + length;
    },
    setEyes(level) {
      parts.pose('eyes', OWL.x, 0, OWL.z, 0, OWL.yaw, 0);
      parts.colour('eyes', new THREE.Color(0.32 + level * 2.4, 0.3 + level * 1.7, 0.24 + level * 0.35));
    },
    setRibbon(dx) {
      parts.pose('ribbon', RIBBON_X, RIBBON.y, 0.02, 0, 0, Math.asin(Math.max(-0.9, Math.min(0.9, dx / RIBBON.len))));
    },
    setBoards(open) {
      parts.pose('left', CLAP.x, CLAP.y + 0.02, CLAP.z, 0, 0, open);
      parts.pose('right', CLAP.x, CLAP.y + 0.02, CLAP.z, 0, 0, -open);
    },
    setSign(sign, x, y, z) {
      signs.pose(`s${sign}`, x, y, z);
      grips.signs[sign].position.set(x, y, z);
    },
    showSigns(on) {
      signs.mesh.visible = on;
    },
    places: {
      middle: (length) => new THREE.Vector3(STRING.x, STRING.bridge + length / 2, STRING.z),
      bridge: new THREE.Vector3(STRING.x, STRING.bridge, STRING.z),
      owl: new THREE.Vector3(OWL.x, 1.5, OWL.z),
      clap: new THREE.Vector3(CLAP.x, CLAP.y + 0.3, CLAP.z),
      rack,
      hook: new THREE.Vector3(HOOK.x, HOOK.y, HOOK.z + 0.01),
      timer: new THREE.Vector3(CLAP.x, CLAP.y + 0.62, CLAP.z),
    },
    far: { position: [-0.05, 1.95, 2.9], target: [-0.05, 1.86, -1.0], fov: 50 },
  };
  rig.setString(FULL_LENGTH, 0, 0.5, false);
  rig.setClamp(FULL_LENGTH);
  rig.setEyes(0);
  rig.setRibbon(0);
  rig.setBoards(0.5);
  for (const m of SIGNS) {
    const at = rack(m);
    rig.setSign(m, at.x, at.y, at.z);
  }

  return {
    object,
    rig,
    shot: { position: [0.12, 1.91, 6.37], target: [0.12, 1.0, 0], fov: 36.5 },
    dispose() {
      parts.dispose();
      signs.dispose();
      map.dispose();
      steelGeo.dispose();
      (string.material as THREE.Material).dispose();
      ghosts.dispose();
    },
  };
}
