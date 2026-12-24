// What a skydiver wears and what opens above them: helmet and goggles, the container with its harness and the red
// handle on the chest strap, and the parachute, a wing of nine cells that the air fills. The parachute's own space has
// its origin at the harness, between the diver's shoulders, and +z is the way it flies.
import * as THREE from 'three';
import { merge, place, tint } from '../../core/geo';
import { clamp, lerp, smooth, TAU } from '../../core/math';

const CELLS = 9;
/** half the wing's angle round the harness, the length of its lines and its chord, in metres */
const WING = { half: 0.66, lines: 5.4, chord: 2.9, thick: 0.42 };
const COLOURS = [0x2b6fd1, 0xfbf6e8, 0xf2b21b, 0xfbf6e8, 0xd8392b, 0xfbf6e8, 0xf2b21b, 0xfbf6e8, 0x2b6fd1];

const part = (g: THREE.BufferGeometry, colour: number): THREE.BufferGeometry => {
  g.deleteAttribute('uv');
  return tint(g.index ? g.toNonIndexed() : g, colour);
};

/** The wing's section: height of the top and bottom at a share of the chord, 0 at the front. */
const top = (u: number): number => WING.thick * (2.2 * Math.sqrt(u + 0.02) * (1 - u) + 0.1 * (1 - u));
const under = (u: number): number => -0.05 * Math.sin(u * Math.PI);

function wing(): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const along = 8;
  const across = 4;
  const point = (a: number, u: number, h: number): [number, number, number] => {
    const r = WING.lines + h;
    return [Math.sin(a) * r, Math.cos(a) * r, WING.chord * (0.36 - u)];
  };
  const quad = (a: number[], b: number[], d: number[], e: number[], colour: number, shade = 1): void => {
    pos.push(...a, ...b, ...d, ...a, ...d, ...e);
    c.setHex(colour).multiplyScalar(shade);
    for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < CELLS; i++) {
    const a0 = lerp(-WING.half, WING.half, i / CELLS);
    const a1 = lerp(-WING.half, WING.half, (i + 1) / CELLS);
    for (let j = 0; j < across; j++) {
      const [k0, k1] = [j / across, (j + 1) / across];
      const [p, q] = [lerp(a0, a1, k0), lerp(a0, a1, k1)];
      // each cell bulges between its two ribs
      const [m, n] = [0.085 * Math.sin(k0 * Math.PI), 0.085 * Math.sin(k1 * Math.PI)];
      for (let s = 0; s < along; s++) {
        const [u, w] = [s / along, (s + 1) / along];
        quad(point(p, u, top(u) + m), point(q, u, top(u) + n), point(q, w, top(w) + n), point(p, w, top(w) + m), COLOURS[i]);
        quad(point(p, u, under(u) - m * 0.6), point(p, w, under(w) - m * 0.6), point(q, w, under(w) - n * 0.6), point(q, u, under(u) - n * 0.6), COLOURS[i], 0.86);
      }
      // the open front, where the air goes in: dark
      quad(point(p, 0, top(0) + m), point(p, 0, under(0) - m * 0.6), point(q, 0, under(0) - n * 0.6), point(q, 0, top(0) + n), 0x26303c);
    }
  }
  // the two ends are closed
  for (const [i, a] of [[0, -WING.half], [CELLS - 1, WING.half]] as const)
    for (let s = 0; s < along; s++) {
      const [u, w] = [s / along, (s + 1) / along];
      const q: [number[], number[], number[], number[]] = [point(a, u, top(u)), point(a, w, top(w)), point(a, w, under(w)), point(a, u, under(u))];
      if (i) quad(q[3], q[2], q[1], q[0], COLOURS[i]);
      else quad(q[0], q[1], q[2], q[3], COLOURS[i]);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Lines from every rib, two from the front half and two from the back, to the four risers over the shoulders. */
function lines(): THREE.BufferGeometry {
  const pos: number[] = [];
  for (let i = 0; i <= CELLS; i++) {
    const a = lerp(-WING.half, WING.half, i / CELLS);
    const side = i <= CELLS / 2 ? -1 : 1;
    for (const [u, z] of [[0.12, 0.05], [0.42, 0.04], [0.7, -0.05]]) {
      const r = WING.lines + under(u);
      pos.push(Math.sin(a) * r, Math.cos(a) * r, WING.chord * (0.36 - u), side * 0.17, 0.46, z);
    }
  }
  // the risers: broad straps from the shoulders
  for (const s of [-1, 1]) for (const z of [0.05, -0.05]) for (const d of [-0.012, 0, 0.012]) pos.push(s * 0.17 + d, 0.46, z, s * 0.14 + d, 0.02, z * 0.6);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

export interface DiverKit {
  /** for the head and the chest of the student's character, each in its bone's own space */
  readonly helmet: THREE.Object3D;
  readonly pack: THREE.Object3D;
  /** the red handle on the chest strap: moved out while it is pulled, 0 to 1 */
  readonly handle: THREE.Object3D;
  pulled(k: number): void;
  /** the parachute: put it at the harness, turned the way it flies */
  readonly canopy: THREE.Group;
  /** the two steering handles, for the hands */
  readonly toggles: [THREE.Object3D, THREE.Object3D];
  /** how far the parachute has filled, 0 to 1, and how far each steering handle is pulled */
  fill(k: number, left?: number, right?: number): void;
  /** the ends of the steering lines follow the hands: call when everything has been moved */
  steer(): void;
  /** the parachute lies on the grass behind the diver; `canopy` then stands at their feet */
  lay(): void;
  dispose(): void;
}

export function buildDiverKit(): DiverKit {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 });
  const dark = 0x23272e;
  const helmet = new THREE.Mesh(
    merge([
      part(place(new THREE.SphereGeometry(0.128, 18, 10, 0, TAU, 0, 1.72), 0, 0.1, -0.008, -0.16, 0, 0, [0.95, 1.02, 1.08]), 0xf4f4f0),
      part(place(new THREE.SphereGeometry(0.1295, 18, 3, 0, TAU, 1.12, 0.2), 0, 0.1, -0.008, -0.16, 0, 0, [0.95, 1.02, 1.08]), 0xd8392b),
      // goggles
      part(place(new THREE.BoxGeometry(0.15, 0.056, 0.03), 0, 0.088, 0.106), dark),
      part(place(new THREE.BoxGeometry(0.128, 0.04, 0.006), 0, 0.088, 0.1235), 0x8ed0ea),
      // chin strap
      part(place(new THREE.TorusGeometry(0.092, 0.007, 4, 18, Math.PI), 0, 0.066, 0.012, 0, 0, Math.PI, [1, 1.02, 1]), dark),
    ]),
    material,
  );
  helmet.name = 'dive-helmet';
  const red = 0xd8392b;
  const strap = 0x2f3640;
  const pack = new THREE.Group();
  pack.name = 'dive-pack';
  const bag = new THREE.Mesh(
    merge([
      part(place(new THREE.CapsuleGeometry(0.12, 0.24, 5, 12), 0, -0.05, -0.19, 0, 0, 0, [1.12, 1, 0.72]), 0x2b6fd1),
      part(place(new THREE.BoxGeometry(0.27, 0.05, 0.03), 0, 0.02, -0.268), 0xf2b21b),
      part(place(new THREE.BoxGeometry(0.2, 0.4, 0.04), 0, -0.04, -0.118), strap),
      // over the shoulders, down the front, across the chest and round the hips
      ...[-1, 1].flatMap((s) => [
        part(place(new THREE.TorusGeometry(0.115, 0.019, 5, 14, Math.PI), s * 0.094, 0.07, -0.01, 0, Math.PI / 2, 0, [1, 0.94, 1]), strap),
        part(place(new THREE.BoxGeometry(0.042, 0.29, 0.018), s * 0.094, -0.06, 0.106, 0.06), strap),
      ]),
      part(place(new THREE.BoxGeometry(0.2, 0.034, 0.02), 0, 0.012, 0.117), strap),
      part(place(new THREE.TorusGeometry(0.128, 0.02, 5, 20), 0, -0.2, -0.002, Math.PI / 2, 0, 0, [1.06, 0.92, 1]), strap),
      part(place(new THREE.BoxGeometry(0.05, 0.044, 0.026), 0.02, 0.012, 0.122), 0xb9c0c8),
    ]),
    material,
  );
  // the handle: a bright red loop with a pad behind it, on the strap at the diver's right
  const handle = new THREE.Group();
  handle.add(
    new THREE.Mesh(
      merge([
        part(place(new THREE.TorusGeometry(0.048, 0.014, 8, 20), 0, 0, 0.012, 0, 0, 0, [1.25, 1, 1]), red),
        part(place(new THREE.BoxGeometry(0.05, 0.07, 0.016), 0.045, 0, 0), red),
      ]),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, emissive: 0x7a130b, emissiveIntensity: 0.65 }),
    ),
  );
  pack.add(bag, handle);

  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 });
  // the sun shines through the cloth a little
  cloth.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * 0.1;');
  };
  cloth.customProgramCacheKey = () => 'parachute';
  const canopy = new THREE.Group();
  canopy.name = 'canopy';
  canopy.visible = false;
  const sail = new THREE.Mesh(wing(), cloth);
  sail.castShadow = true;
  const cord = new THREE.LineBasicMaterial({ color: 0xe9e6dc, transparent: true, opacity: 0.85 });
  const strings = new THREE.LineSegments(lines(), cord);
  canopy.add(sail, strings);
  // the two steering lines: from the back corners of the wing to the hands
  const brakes = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3)), new THREE.LineBasicMaterial({ color: 0xf2b21b }));
  brakes.frustumCulled = false;
  brakes.name = 'steering-lines';
  canopy.add(brakes);

  const toggle = (colour: number): THREE.Object3D => {
    const o = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.13, 4, 10).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.45, emissive: colour, emissiveIntensity: 0.25 }));
    m.position.y = -0.09;
    o.add(m);
    return o;
  };
  const toggles: [THREE.Object3D, THREE.Object3D] = [toggle(0xf2b21b), toggle(0xf2b21b)];

  let pulls = [0, 0];
  const at = new THREE.Vector3();
  const kit: DiverKit = {
    helmet,
    pack,
    handle,
    canopy,
    toggles,
    pulled(k) {
      handle.position.set(-0.082 - 0.1 * k, 0.012 + 0.03 * k, 0.136 + 0.3 * k);
      handle.visible = k < 1;
    },
    fill(k, left = 0, right = 0) {
      canopy.visible = k > 0;
      pulls = [left, right];
      strings.visible = brakes.visible = true;
      canopy.rotation.x = 0;
      sail.position.set(0, 0, 0);
      sail.scale.set(1, 1, 1);
      sail.rotation.set(0, 0, 0);
      // it leaves the pack as a bundle that shoots up its lines, then spreads
      const spread = lerp(0.07, 1, k);
      const high = lerp(0.35, 1, smooth(0, 0.12, k));
      for (const o of [sail, strings]) o.scale.set(spread, high, lerp(0.16, 1, k));
    },
    steer() {
      if (!brakes.visible || !canopy.visible) return;
      const p = brakes.geometry.attributes.position as THREE.BufferAttribute;
      canopy.updateWorldMatrix(true, false);
      for (const side of [0, 1] as const) {
        const s = side === 0 ? 1 : -1;
        toggles[side].updateWorldMatrix(true, false);
        toggles[side].getWorldPosition(at);
        canopy.worldToLocal(at);
        // from the hand up to a point on the riser's side, and from there to three places along the back edge
        const split: [number, number, number] = [s * 0.62 * sail.scale.x, lerp(3.4, 3.1, pulls[side]) * sail.scale.y, -0.75 * sail.scale.z];
        const base = side * 4;
        p.setXYZ(base, at.x, at.y, at.z);
        p.setXYZ(base + 1, ...split);
        const a = s * WING.half * 0.78;
        const r = WING.lines + under(1) - 0.25 * pulls[side];
        p.setXYZ(base + 2, ...split);
        p.setXYZ(base + 3, Math.sin(a) * r * sail.scale.x, Math.cos(a) * r * sail.scale.y, WING.chord * -0.64 * sail.scale.z);
      }
      p.needsUpdate = true;
    },
    lay() {
      canopy.visible = true;
      strings.visible = brakes.visible = false;
      // on the grass behind the diver: nearly flat, a little crumpled by its own thickness
      sail.scale.set(0.92, 0.16, 0.95);
      sail.rotation.set(0, 0.22, 0);
      sail.position.set(0.5, -0.64, -4.3);
    },
    dispose() {
      canopy.removeFromParent();
      helmet.removeFromParent();
      pack.removeFromParent();
      for (const o of [helmet, pack, canopy, ...toggles]) {
        o.removeFromParent();
        o.traverse((x) => {
          const m = x as THREE.Mesh;
          m.geometry?.dispose();
          if (m.material) (m.material as THREE.Material).dispose();
        });
      }
    },
  };
  kit.pulled(0);
  return kit;
}

/** Turns the hard numbers of the filling into the look of it: the area grows with b, so the width with its square root. */
export const spreadOf = (b: number, open: number): number => clamp(Math.sqrt(b / open), 0, 1);
