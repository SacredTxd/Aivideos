// The pulsing rings that mark the stations: an open cyan ring until visited, a green ring with a tick once complete,
// with a faint beam above it so students can find it from a distance (section 2 of the brief).
// A hall may have twenty stations, so all the rings together are four instanced meshes, one for each of their parts:
// every ring in the museum costs four draw calls, where each used to cost four of its own.
import * as THREE from 'three';

export interface StationRing {
  setComplete(done: boolean): void;
  /** a station that opens at another time of day has a dim ring and no beam until then */
  setOpen(open: boolean): void;
  /** hide the ring and beam while its own station is running */
  setActive(active: boolean): void;
  /** shine in gold, wider and brighter, until this time on the game's clock: a game has sent the student here for its stamp */
  call(until: number): void;
}

/** What the rings are told in each frame about the one at this place. */
export interface RingView {
  /** metres from the student. Far rings show only their beam; very far ones are not drawn at all. Infinity hides it. */
  distance: number;
  /** metres from the camera. The beam goes out as the student or the camera comes into it, so that it never veils the exhibit. */
  eye: number;
}

/** the ring on the ground fades out over the last few metres before this distance; its beam is seen from further off */
const NEAR = 20;
/** beyond this nothing of a ring is drawn */
const FAR = 75;

const CYAN = new THREE.Color(0.08, 1.9, 2.4);
const GREEN = new THREE.Color(0.25, 2.1, 0.75);
const GOLD = new THREE.Color(2.5, 1.55, 0.2);

function tickShape(): THREE.BufferGeometry {
  // a tick drawn as one flat outline, about 0.7 m wide, lying on the ground
  const s = new THREE.Shape();
  const pts: [number, number][] = [[-0.34, 0.02], [-0.24, 0.12], [-0.1, -0.02], [0.24, 0.3], [0.34, 0.2], [-0.1, -0.22]];
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** How strongly each part of a ring shows, worked on plain numbers (tests/unit/ring.test.ts): 0 is not drawn. */
export function ringLook(state: { complete: boolean; active: boolean; open: boolean; called?: boolean }, view: RingView, w: number): { ring: number; tick: number; glow: number; beam: number } {
  const { complete, active, open } = state;
  if (active || !(view.distance < FAR)) return { ring: 0, tick: 0, glow: 0, beam: 0 };
  const fade = THREE.MathUtils.clamp((NEAR - view.distance) / 4, 0, 1);
  // a ring that a game has sent the student to is brighter, and nobody is sent to a station that has its stamp
  const called = !!state.called && open && !complete;
  const k = complete ? 0.7 + w * 0.15 : called ? 1.6 + w * 0.5 : 0.75 + w * 0.5;
  const clear = THREE.MathUtils.clamp((Math.min(view.distance, view.eye) - 1) / 2.5, 0, 1);
  return {
    ring: (open ? 0.6 + k * 0.3 : 0.22) * fade,
    tick: complete ? (open ? 0.95 : 0.4) * fade : 0,
    glow: open ? k * fade : 0,
    beam: open ? (complete ? 0.5 : k) * clear : 0,
  };
}

/** One part of every ring: the copies that show this frame come first, and only they are drawn. */
class Part {
  readonly mesh: THREE.InstancedMesh;
  private strength: THREE.InstancedBufferAttribute;

  constructor(name: string, geo: THREE.BufferGeometry, material: THREE.Material, n: number, order: number) {
    this.mesh = new THREE.InstancedMesh(geo, material, Math.max(1, n));
    this.mesh.name = name;
    this.mesh.count = 0;
    this.mesh.renderOrder = order;
    this.mesh.frustumCulled = false;
    this.strength = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n)), 1);
    this.strength.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('strength', this.strength);
    this.mesh.setColorAt(0, CYAN);
    this.mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
  }

  begin(): void {
    this.mesh.count = 0;
  }

  put(at: readonly [number, number, number], y: number, scale: number, colour: THREE.Color, strength: number): void {
    const i = this.mesh.count++;
    const m = this.mesh.instanceMatrix.array as Float32Array;
    m.fill(0, i * 16, i * 16 + 16);
    m[i * 16] = m[i * 16 + 10] = scale;
    m[i * 16 + 5] = m[i * 16 + 15] = 1;
    m[i * 16 + 12] = at[0];
    m[i * 16 + 13] = at[1] + y;
    m[i * 16 + 14] = at[2];
    this.mesh.setColorAt(i, colour);
    this.strength.setX(i, strength);
  }

  end(): void {
    this.mesh.visible = this.mesh.count > 0;
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = this.strength.needsUpdate = true;
  }
}

/** flat colour whose opacity is each copy's own strength */
function flat(): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float strength;\nvarying float vStrength;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvStrength = strength;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vStrength;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vStrength;');
  };
  m.customProgramCacheKey = () => 'station-ring';
  return m;
}

/** light added to the picture, in the copy's colour; `shape` works out its strength a at each point */
const light = (vary: string, set: string, shape: string, side: THREE.Side): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side,
    blending: THREE.AdditiveBlending,
    vertexShader: `attribute float strength; varying vec3 vCol; ${vary} void main(){ ${set} vCol = instanceColor * strength; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vCol; ${vary} void main(){ ${shape} gl_FragColor = vec4(vCol * a, 1.0); }`,
  });

export class StationRings {
  readonly object = new THREE.Group();
  private readonly glow: Part;
  private readonly ring: Part;
  private readonly tick: Part;
  private readonly beam: Part;
  private readonly states: { at: readonly [number, number, number]; complete: boolean; active: boolean; open: boolean; until: number }[] = [];
  private readonly ids = new Map<string, number>();

  constructor(places: { id: string; position: readonly [number, number, number] }[]) {
    this.object.name = 'station-rings';
    for (const p of places) {
      this.ids.set(p.id, this.states.length);
      this.states.push({ at: p.position, complete: false, active: false, open: true, until: -Infinity });
    }
    const n = places.length;
    this.glow = new Part('station-glow', new THREE.CircleGeometry(0.9, 48).rotateX(-Math.PI / 2), light('varying vec2 vUv;', 'vUv = uv;', 'float r = length(vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.55, r) * smoothstep(0.2, 0.7, r) * 0.16;', THREE.FrontSide), n, 2);
    this.beam = new Part('station-beam', new THREE.CylinderGeometry(0.62, 0.72, 7, 40, 1, true).translate(0, 3.5, 0), light('varying float vH;', 'vH = position.y / 7.0;', 'float a = pow(abs(1.0 - vH), 2.2) * 0.07;', THREE.DoubleSide), n, 2);
    this.ring = new Part('station-ring', new THREE.RingGeometry(0.63, 0.75, 72).rotateX(-Math.PI / 2), flat(), n, 3);
    this.tick = new Part('station-tick', tickShape(), flat(), n, 3);
    this.object.add(this.glow.mesh, this.ring.mesh, this.tick.mesh, this.beam.mesh);
  }

  get(id: string): StationRing | undefined {
    const s = this.states[this.ids.get(id) ?? -1];
    if (!s) return undefined;
    return {
      setComplete: (done) => void (s.complete = done),
      setOpen: (open) => void (s.open = open),
      setActive: (active) => void (s.active = active),
      call: (until) => void (s.until = until),
    };
  }

  /** @param view how the ring of the i-th place is seen in this frame */
  update(t: number, reducedMotion: boolean, view: (i: number) => RingView): void {
    // about one cycle every 1.2 s; half that speed with reduced motion
    const w = Math.sin((t * Math.PI * 2) / (reducedMotion ? 2.4 : 1.2)) * 0.5 + 0.5;
    const parts = [this.glow, this.ring, this.tick, this.beam];
    for (const p of parts) p.begin();
    this.states.forEach((s, i) => {
      const called = t < s.until && s.open && !s.complete;
      const look = ringLook({ complete: s.complete, active: s.active, open: s.open, called }, view(i), w);
      const colour = s.complete ? GREEN : called ? GOLD : CYAN;
      if (look.glow > 0) this.glow.put(s.at, 0.02, called ? 1.25 : 1, colour, look.glow);
      if (look.ring > 0) this.ring.put(s.at, 0.03, s.complete || reducedMotion || !s.open ? 1 : 1 + w * 0.05, colour, look.ring);
      if (look.tick > 0) this.tick.put(s.at, 0.035, 1, GREEN, look.tick);
      if (look.beam > 0) this.beam.put(s.at, 0, called ? 1.25 : 1, colour, look.beam);
    });
    for (const p of parts) p.end();
  }

  dispose(): void {
    for (const p of [this.glow, this.ring, this.tick, this.beam]) {
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
      p.mesh.dispose();
    }
  }
}
