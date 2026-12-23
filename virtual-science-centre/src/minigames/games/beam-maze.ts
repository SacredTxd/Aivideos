// Beam maze: the player presses the mirrors on the board in the laser room and guides the beam to the ring. The
// buttons "Mirror 1" to "Mirror 5" and the number keys turn them too. The model (beam-maze.model.ts) holds the
// rooms, the path of the beam and the score. This file draws the beam, the normals of the mirrors it meets and the
// numbers of the mirrors, and turns the presses into steps.
import * as THREE from 'three';
import { fittedShot } from '../../stations/arrows';
import { Hands } from '../../stations/hands';
import type { MazeRig } from '../../world/light/maze';
import type { MiniFactory, MiniHud } from '../types';
import { BeamMazeModel, COLS, ROOMS, pointsFor, type Path } from './beam-maze.model';
import './beam-maze.css';

const WIDE = 5 / 4;
/** the most pieces the beam's picture is made of */
const MOST = 420;

/** The beam, the spot where it ends and the dashed normals: flat glowing strips in one mesh. */
class Glow {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private pos = new Float32Array(MOST * 9);
  private col = new Float32Array(MOST * 9);
  private n = 0;

  constructor(private rig: MazeRig) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    rig.root.add(this.mesh);
  }
  private tri(p: number[], c: number[]): void {
    if (this.n >= MOST) return;
    this.pos.set(p, this.n * 9);
    this.col.set(c, this.n * 9);
    this.n++;
  }
  /** a strip from a to b that is bright in the middle and fades to nothing at both sides */
  private strip(a: THREE.Vector3, b: THREE.Vector3, half: number, c: readonly number[]): void {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = (-(b.y - a.y) / len) * half;
    const ny = ((b.x - a.x) / len) * half;
    for (const s of [1, -1]) {
      const p = [a.x + nx * s, a.y + ny * s, a.z];
      const q = [b.x + nx * s, b.y + ny * s, b.z];
      this.tri([a.x, a.y, a.z, b.x, b.y, b.z, ...p], [...c, ...c, 0, 0, 0]);
      this.tri([b.x, b.y, b.z, ...q, ...p], [...c, 0, 0, 0, 0, 0, 0]);
    }
  }
  paint(path: Path, solved: boolean): void {
    this.n = 0;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const Z = 0.075;
    const beam = solved ? [0.12, 1, 0.42] : [1, 0.16, 0.1];
    for (let i = 1; i < path.points.length; i++) {
      this.rig.spot(path.points[i - 1][0], path.points[i - 1][1], a).setZ(Z);
      this.rig.spot(path.points[i][0], path.points[i][1], b).setZ(Z);
      if (i === 1) a.x += 0.2;
      this.strip(a, b, 0.05, beam.map((x) => x * 0.55));
      this.strip(a, b, 0.012, [1, 0.8, 0.75]);
    }
    // where it ends: a small round glow
    for (let k = 0; k < 10; k++) {
      const p = (k * Math.PI) / 5;
      const q = ((k + 1) * Math.PI) / 5;
      const r = 0.1;
      this.tri([b.x, b.y, Z, b.x + Math.cos(p) * r, b.y + Math.sin(p) * r, Z, b.x + Math.cos(q) * r, b.y + Math.sin(q) * r, Z], [1, 0.7, 0.6, 0, 0, 0, 0, 0, 0]);
    }
    // the normal of every mirror the beam meets, dashed, on the side where the beam is
    for (const m of path.bounces) {
      const [col, row] = ROOMS[this.room].mirrors[m.mirror];
      this.rig.spot(col, row, a).setZ(Z);
      // half-way between the ray going back and the ray going out
      const back = (m.from + 4) * (Math.PI / 4);
      const out = m.to * (Math.PI / 4);
      const x = Math.cos(back) + Math.cos(out);
      const y = Math.sin(back) + Math.sin(out);
      const len = Math.hypot(x, y);
      if (len < 1e-6) continue;
      for (let k = 0; k < 5; k++) {
        const r0 = 0.03 + k * 0.066;
        const r1 = r0 + 0.038;
        this.strip(b.set(a.x + (x / len) * r0, a.y + (y / len) * r0, Z), new THREE.Vector3(a.x + (x / len) * r1, a.y + (y / len) * r1, Z), 0.009, [0.85, 0.95, 1]);
      }
    }
    const g = this.mesh.geometry;
    g.setDrawRange(0, this.n * 3);
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
  }
  /** the room whose mirrors the normals belong to */
  room = 0;
  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** The numbers 1 to 5 on small discs, one beside each mirror. */
class Numbers {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private map: THREE.CanvasTexture;
  constructor(private rig: MazeRig) {
    const S = 96;
    const canvas = document.createElement('canvas');
    canvas.width = S * 5;
    canvas.height = S;
    const c = canvas.getContext('2d')!;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${S * 0.74}px "Atkinson Hyperlegible Next", system-ui, sans-serif`;
    for (let i = 0; i < 5; i++) {
      c.fillStyle = '#f2f5fa';
      c.beginPath();
      c.arc(S * (i + 0.5), S / 2, S * 0.48, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#10141d';
      c.fillText(String(i + 1), S * (i + 0.5), S * 0.54);
    }
    this.map = new THREE.CanvasTexture(canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: this.map, transparent: true, toneMapped: false, fog: false }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    rig.root.add(this.mesh);
  }
  show(room: number): void {
    const pos: number[] = [];
    const uv: number[] = [];
    const p = new THREE.Vector3();
    ROOMS[room].mirrors.forEach((m, i) => {
      this.rig.spot(m[0], m[1], p);
      const r = 0.082;
      const x = p.x + 0.15;
      const y = p.y - 0.15;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        pos.push(x + sx * r, y + sy * r, 0.09);
        uv.push((i + (sx + 1) / 2) / 5, (sy + 1) / 2);
      }
    });
    this.mesh.geometry.dispose();
    this.mesh.geometry = new THREE.BufferGeometry();
    this.mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.mesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  }
  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.map.dispose();
  }
}

export const create: MiniFactory = (ctx) => {
  const rig = ctx.world.rigs['beam-maze'] as MazeRig;
  rig.root.updateWorldMatrix(true, false);
  const shot = (y: number, distance: number, fov: number) => ({
    position: rig.root.localToWorld(new THREE.Vector3(-0.2, y + 0.1, distance)),
    target: rig.root.localToWorld(new THREE.Vector3(-0.2, y, 0)),
    fov,
  });
  const half = (COLS * rig.size) / 2 + 0.42;
  const wide = fittedShot(shot(-0.25, 4.25, 46), ctx.camera, 2.95);
  const tall = fittedShot(shot(-0.1, 4.3, 46), ctx.camera, half);
  let model = new BeamMazeModel();
  let hands: Hands | null = null;
  let glow: Glow | null = null;
  let numbers: Numbers | null = null;
  let shownRoom = -1;
  let last = -1;
  let turned = false;
  let heardSolved = false;
  /** the angle each mirror is drawn at, which follows the model's in a moment */
  const drawn: number[] = [];
  const picks: THREE.Mesh[] = [];
  const pickGeo = new THREE.BoxGeometry(rig.size * 0.9, rig.size * 0.9, 0.12);
  const pickMat = new THREE.MeshBasicMaterial({ visible: false });

  const press = (i: number) => {
    if (!model.turn(i)) return;
    last = i;
    turned = true;
    ctx.sound('tick');
    glow?.paint(model.path, model.solved);
    rig.setTarget(model.solved);
  };
  const enter = () => {
    shownRoom = model.room;
    last = -1;
    heardSolved = false;
    const room = ROOMS[shownRoom];
    rig.show(room);
    numbers?.show(shownRoom);
    if (glow) glow.room = shownRoom;
    drawn.length = 0;
    room.mirrors.forEach((m, i) => {
      drawn.push(model.turns[i]);
      rig.spot(m[0], m[1], picks[i].position);
    });
    picks.forEach((p, i) => (p.visible = i < room.mirrors.length));
    glow?.paint(model.path, false);
  };

  return {
    get shot() {
      return (ctx.camera.aspect >= WIDE ? wide : tall).get();
    },
    start() {
      model = new BeamMazeModel();
      turned = false;
      glow = new Glow(rig);
      numbers = new Numbers(rig);
      hands = new Hands({ ...ctx, done: () => turned }, ctx.world.dynamic);
      for (let i = 0; i < 5; i++) {
        const pick = new THREE.Mesh(pickGeo, pickMat);
        rig.root.add(pick);
        picks.push(pick);
        hands.add({ object: pick, hint: i === 0, enabled: () => !model.solved && i < ROOMS[model.room].mirrors.length, onTap: () => press(i) });
      }
      enter();
      hands.start();
    },
    update(dt) {
      model.step(dt);
      if (model.room !== shownRoom) enter();
      if (model.solved && !heardSolved) {
        heardSolved = true;
        ctx.sound('right');
      }
      const k = ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 26);
      const lit = new Set(model.path.bounces.map((b) => b.mirror));
      model.turns.forEach((t, i) => {
        // always the short way round, clockwise: a mirror looks the same after half a turn (eight steps)
        let d = t - drawn[i];
        while (d > 0.5) d -= 8;
        while (d < -7.5) d += 8;
        drawn[i] += d * k;
        rig.setMirror(i, (drawn[i] * Math.PI) / 8, lit.has(i));
      });
      hands?.update(dt);
    },
    hud(): MiniHud {
      const m = model;
      const room = ROOMS[m.room];
      const n = room.mirrors.length;
      const lit = new Set(m.path.bounces.map((b) => b.mirror)).size;
      // the angles at the mirror that was turned last, or at the first mirror the beam meets
      const shown = m.path.bounces.find((b) => b.mirror === last) ?? (last < 0 ? m.path.bounces[0] : undefined);
      const which = shown ? shown.mirror : Math.max(0, last);
      const angle = shown ? `${shown.angle}°` : 'no beam';
      const result = m.results[m.results.length - 1];
      return {
        timeLeft: null,
        progress: Math.min(1, (m.room + (m.solved ? 1 : 0)) / ROOMS.length),
        score: m.score,
        round: m.room + 1,
        task: m.over
          ? 'All five rooms solved.'
          : m.solved
            ? 'The beam reaches the ring.'
            : m.path.end === 'side'
              ? 'The beam meets the edge of a mirror and stops there. Turn that mirror one step more.'
              : `Guide the beam to the ring. It meets ${lit} of the ${n} mirrors now.`,
        readout: [
          { label: `${'①②③④⑤'[which]} Angle of incidence`, value: angle },
          { label: `${'①②③④⑤'[which]} Angle of reflection`, value: angle },
          { label: 'This room is worth', value: `${m.solved && result ? result.points : pointsFor(m.clock)} points` },
        ],
        controls: room.mirrors.map((_, i) => ({ id: `mirror-${i + 1}`, label: `Mirror ${i + 1}`, disabled: m.solved || m.over, keys: [`Digit${i + 1}`, `Numpad${i + 1}`], run: () => press(i) })),
        labels: [],
        flash: m.solved && result ? { tone: 'right', text: `Room ${m.room + 1} solved in ${Math.round(result.seconds)} s. +${result.points} points` } : null,
      };
    },
    get over() {
      return model.over;
    },
    get score() {
      return model.score;
    },
    stop() {
      hands?.dispose();
      hands = null;
      glow?.dispose();
      numbers?.dispose();
      glow = numbers = null;
      for (const p of picks) p.removeFromParent();
      picks.length = 0;
      pickGeo.dispose();
      pickMat.dispose();
      rig.show(ROOMS[0]);
    },
  };
};
