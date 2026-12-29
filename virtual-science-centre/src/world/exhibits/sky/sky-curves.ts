// The drone course on the flying field: a frame with a grid of cords, ten metres by ten, with numbers along two sides. Rings
// hang in it, and a drone flies along a graph. It is worked by the station "What does each number do to a graph?" and by the
// game "Drone rings". Its origin is on the grass under the middle of the frame, the visitor on the +z side.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import type { Course } from '../../../stations/sims/sky/curves';
import { inFrame, SIZE, valueAt, type Kind } from '../../../stations/sims/sky/curves';
import { FONT } from '../../campus/base/signs';
import { Puppet, type Piece } from '../../body/puppet';
import type { ExhibitKit } from '../../hall';

/** the height of the x-axis over the grass */
export const BASE = 1.05;
export const FRAME = { x: -SIZE / 2, y: BASE } as const;
const [ORANGE, DARK, CORD] = [0xf07a1f, 0x2b3440, 0xdfe6ea];
const MOST_RINGS = 5;
/** the rings stand at an angle, so that they are seen as rings and not as lines */
const TURN = 0.95;

/** A line with a width, in the plane of the frame. */
class Ribbon {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly at: Float32Array;
  constructor(private readonly most: number, z: number, opacity: number) {
    this.at = new Float32Array(most * 12);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.at, 3));
    const index: number[] = [];
    for (let i = 0; i < most; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: opacity < 1, opacity, side: THREE.DoubleSide, toneMapped: false }));
    this.mesh.position.z = z;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  /** the part of a graph between two places that lies in the frame */
  graph(kind: Kind, p: readonly number[], from: number, to: number, width: number, colour: number): void {
    this.mesh.material.color.setHex(colour);
    const n = Math.min(this.most, Math.max(1, Math.ceil((to - from) / 0.05)));
    let k = 0;
    let [ax, ay] = [from, valueAt(kind, p, from)];
    for (let i = 1; i <= n; i++) {
      const bx = from + ((to - from) * i) / n;
      const by = valueAt(kind, p, bx);
      if (inFrame(ay) && inFrame(by)) {
        const l = Math.hypot(bx - ax, by - ay) || 1;
        const [nx, ny] = [(-(by - ay) / l) * (width / 2), ((bx - ax) / l) * (width / 2)];
        const [x, y, u, v] = [FRAME.x + ax, FRAME.y + ay, FRAME.x + bx, FRAME.y + by];
        this.at.set([x + nx, y + ny, 0, x - nx, y - ny, 0, u + nx, v + ny, 0, u - nx, v - ny, 0], k * 12);
        k++;
      }
      [ax, ay] = [bx, by];
    }
    this.mesh.geometry.setDrawRange(0, k * 6);
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.visible = k > 0;
  }
  hide(): void {
    this.mesh.visible = false;
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

export type RingState = 'wait' | 'hit' | 'miss';
export interface CurvesRig {
  root: THREE.Object3D;
  /** the ball at the turning point, for the hand */
  knob: THREE.Object3D;
  /** a place on the grid, in the world */
  toWorld(x: number, y: number, z?: number): THREE.Vector3;
  rings(course: Course | null, states: readonly RingState[]): void;
  /** the graph as it is being set or flown, up to `to` */
  graph(kind: Kind, p: readonly number[], to: number): void;
  /** graphs of earlier flights, faint */
  old(list: readonly { kind: Kind; p: readonly number[]; colour?: number }[]): void;
  hideGraph(): void;
  /** the drone, at a place on the grid with the slope of its way; null: on its pad */
  drone(at: { x: number; y: number; slope: number } | null, time: number): void;
  showKnob(at: { x: number; y: number } | null): void;
}

export function build(kit: ExhibitKit): Exhibit<CurvesRig> {
  const root = new THREE.Group();
  root.name = 'drone-course';
  const half = SIZE / 2;
  const top = BASE + SIZE;
  /* ---- the frame: two masts, two beams, stays, and the net of cords ---- */
  for (const s of [-1, 1]) {
    const x = s * (half + 0.62);
    kit.paint.box(0.2, top + 0.55, 0.2, x, (top + 0.55) / 2, 0, ORANGE);
    kit.stone.box(0.8, 0.24, 0.9, x, 0.12, 0, 0xc9c6bd);
    for (const z of [-1, 1]) kit.steel.beam([x, 5.4, 0], [x + s * 0.2, 0.05, z * 2.0], 0.05, 0x8c949e);
    kit.colliders.push(boxCollider(x, 1.5, 0, 0.5, 3, 0.6));
  }
  kit.paint.box(SIZE + 1.44, 0.16, 0.16, 0, top + 0.5, 0, ORANGE);
  kit.paint.box(SIZE + 1.44, 0.12, 0.12, 0, BASE - 0.62, 0, ORANGE);
  for (let i = 1; i <= SIZE; i++) {
    kit.paint.box(0.022, SIZE + 0.9, 0.022, -half + i, BASE + SIZE / 2 + 0.02, 0, CORD);
    kit.paint.box(SIZE + 1.05, 0.022, 0.022, 0, BASE + i, 0, CORD);
  }
  // the axes are thicker and dark, each with an arrow
  kit.paint.box(0.07, SIZE + 0.72, 0.05, -half, BASE + SIZE / 2 + 0.1, 0.01, DARK);
  kit.paint.box(SIZE + 0.62, 0.07, 0.05, 0.05, BASE, 0.01, DARK);
  kit.paint.add(place(new THREE.ConeGeometry(0.12, 0.3, 4), -half, top + 0.36, 0.01), DARK);
  kit.paint.add(place(new THREE.ConeGeometry(0.12, 0.3, 4), half + 0.36, BASE, 0.01, 0, 0, -Math.PI / 2), DARK);
  const tag = (text: string, x: number, y: number, size = 0.4): void =>
    kit.plates.add(size * 1.15, size, [x, y, 0.07], (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.roundRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92, h * 0.25);
      c.fill();
      c.fillStyle = '#14213a';
      c.font = `800 ${h * 0.74}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, w / 2, h * 0.55, w * 0.84);
    }, { px: 110 });
  for (let i = 0; i <= SIZE; i++) {
    if (i) tag(String(i), -half - 0.34, BASE + i);
    tag(String(i), -half + i - (i ? 0 : 0.3), BASE - 0.32);
  }
  tag('y', -half + 0.36, top + 0.22, 0.42);
  tag('x', half + 0.3, BASE + 0.34, 0.42);
  // the drone's pad
  kit.paint.add(new THREE.CylinderGeometry(0.7, 0.75, 0.1, 28).translate(-half - 2.0, 0.05, 1.4), DARK);
  kit.paint.add(new THREE.TorusGeometry(0.58, 0.03, 8, 36).rotateX(Math.PI / 2).translate(-half - 2.0, 0.1, 1.4), 0xf2b21b);

  /* ---- what moves ---- */
  const parts: Record<string, Piece[]> = {};
  const colours: Record<RingState, number> = { wait: 0xffc21a, hit: 0x1fae5b, miss: 0xd8392b };
  for (let i = 0; i < MOST_RINGS; i++) for (const s of ['wait', 'hit', 'miss'] as const) parts[`r${i}-${s}`] = [[new THREE.TorusGeometry(0.46, 0.07, 10, 30), colours[s]]];
  parts.body = [
    [new THREE.SphereGeometry(0.2, 18, 12).scale(1.25, 0.55, 1), 0x1f6fd1],
    [new THREE.SphereGeometry(0.08, 12, 8).translate(0.2, -0.02, 0), 0x14213a],
    ...[0, 1, 2, 3].flatMap((i): Piece[] => {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const [x, z] = [Math.cos(a) * 0.36, Math.sin(a) * 0.36];
      return [
        [new THREE.BoxGeometry(0.36, 0.035, 0.05).rotateY(-a).translate(x / 2, 0.02, z / 2), 0x30363d],
        [new THREE.CylinderGeometry(0.035, 0.04, 0.09, 10).translate(x, 0.05, z), 0x30363d],
      ];
    }),
    ...[-1, 1].map((s): Piece => [new THREE.BoxGeometry(0.36, 0.02, 0.02).translate(0, -0.18, s * 0.14), 0x8c949e]),
    ...[-1, 1].flatMap((s) => [-1, 1].map((t): Piece => [new THREE.BoxGeometry(0.02, 0.1, 0.02).translate(t * 0.12, -0.13, s * 0.14), 0x8c949e])),
  ];
  for (let i = 0; i < 4; i++) parts[`p${i}`] = [[new THREE.BoxGeometry(0.42, 0.012, 0.045), 0xf07a1f]];
  parts.ball = [[new THREE.SphereGeometry(0.26, 20, 14), 0xffc21a]];
  const works = new Puppet('drone-works', parts, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }));
  works.mesh.castShadow = true;
  works.mesh.frustumCulled = false;
  root.add(works.mesh);
  const main = new Ribbon(220, 0.05, 1);
  const olds = Array.from({ length: 4 }, (_, i) => new Ribbon(220, 0.03 - i * 0.004, 0.55));
  root.add(main.mesh, ...olds.map((o) => o.mesh));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  root.add(knob);
  const pad = { x: -half - 2.0, y: 0.32, z: 1.4 };
  const m = new THREE.Matrix4();
  const at = new THREE.Matrix4();
  const e = new THREE.Euler();
  const rig: CurvesRig = {
    root,
    knob,
    toWorld(x, y, z = 0) {
      root.updateWorldMatrix(true, false);
      return new THREE.Vector3(FRAME.x + x, FRAME.y + y, z).applyMatrix4(root.matrixWorld);
    },
    rings(course, states) {
      for (let i = 0; i < MOST_RINGS; i++)
        for (const s of ['wait', 'hit', 'miss'] as const) {
          const r = course?.rings[i];
          if (r && (states[i] ?? 'wait') === s) works.at(`r${i}-${s}`, FRAME.x + r.x, FRAME.y + r.y, 0, 0, TURN, 0);
          else works.hide(`r${i}-${s}`);
        }
    },
    graph: (kind, p, to) => main.graph(kind, p, 0, to, 0.11, 0x1d5fd0),
    hideGraph: () => main.hide(),
    old(list) {
      olds.forEach((o, i) => {
        const g = list[i];
        if (g) o.graph(g.kind, g.p, 0, SIZE, 0.08, g.colour ?? 0x7b8696);
        else o.hide();
      });
    },
    drone(q, time) {
      const [x, y, z] = q ? [FRAME.x + q.x, FRAME.y + q.y, 0] : [pad.x, pad.y, pad.z];
      const lean = q ? Math.atan(q.slope) * 0.45 : 0;
      at.makeRotationFromEuler(e.set(0, 0, lean)).setPosition(x, y, z);
      works.place('body', at);
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        m.makeRotationY(q ? time * 38 * (i % 2 ? 1 : -1) + i : i * 0.7).setPosition(Math.cos(a) * 0.36, 0.105, Math.sin(a) * 0.36);
        works.place(`p${i}`, m.premultiply(at));
      }
    },
    showKnob(q) {
      if (q) {
        works.at('ball', FRAME.x + q.x, FRAME.y + q.y, 0.05);
        knob.position.set(FRAME.x + q.x, FRAME.y + q.y, 0.05);
      } else works.hide('ball');
    },
  };
  rig.rings(null, []);
  rig.showKnob(null);
  rig.drone(null, 0);
  return {
    object: root,
    rig,
    shot: { position: [0, 6.0, 17.5], target: [0, 5.9, 0], fov: 42 },
    dispose() {
      works.dispose();
      main.dispose();
      for (const o of olds) o.dispose();
      knob.geometry.dispose();
      (knob.material as THREE.Material).dispose();
    },
  };
}
