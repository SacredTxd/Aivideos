// Lines of light: many curves drawn as one mesh, always the same width to the eye, with a glow that can run along them.
// Used for field lines, loops on the Sun and the scale of heights.
import * as THREE from 'three';

export class Wires {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;
  private readonly pos: THREE.BufferAttribute;
  private readonly before: THREE.BufferAttribute;
  private readonly after: THREE.BufferAttribute;
  private readonly look: THREE.BufferAttribute;

  /** `lines` curves of `points` points each; `width` in thousandths of the picture's height */
  constructor(readonly lines: number, readonly points: number, width: number, o: { additive?: boolean } = {}) {
    const n = lines * points * 2;
    const g = new THREE.BufferGeometry();
    const make = (name: string, size: number, dynamic = true): THREE.BufferAttribute => {
      const a = new THREE.BufferAttribute(new Float32Array(n * size), size);
      if (dynamic) a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    };
    this.pos = make('position', 3);
    this.before = make('before', 3);
    this.after = make('after', 3);
    // colour, and brightness
    this.look = make('look', 4);
    const side = make('side', 2, false);
    const index: number[] = [];
    for (let l = 0; l < lines; l++)
      for (let i = 0; i < points; i++) {
        const k = (l * points + i) * 2;
        side.setXY(k, -1, i / (points - 1));
        side.setXY(k + 1, 1, i / (points - 1));
        if (i < points - 1) index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    g.setIndex(index);
    this.material = new THREE.ShaderMaterial({
      uniforms: { shape: { value: 1.6 }, wide: { value: width / 1000 }, time: { value: 0 }, bright: { value: 1 }, run: { value: new THREE.Vector4(0, 0, 0, 0) } },
      vertexShader: `attribute vec3 before; attribute vec3 after; attribute vec4 look; attribute vec2 side; uniform float shape; uniform float wide; varying vec4 vL; varying vec2 vS;
        void main(){
          mat4 m = projectionMatrix * modelViewMatrix;
          vec4 p = m * vec4(position, 1.0); vec4 a = m * vec4(before, 1.0); vec4 b = m * vec4(after, 1.0);
          float eps = 0.02;
          vec2 d = b.xy / max(b.w, eps) - a.xy / max(a.w, eps); d.x *= shape;
          float l = length(d); d = l > 1e-6 ? d / l : vec2(1.0, 0.0);
          vec2 n = vec2(-d.y / shape, d.x) * wide * side.x;
          gl_Position = vec4(p.xy + n * p.w, p.zw);
          // a line that passes behind the camera is let go
          if (p.w < eps) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          vL = look; vS = side;
        }`,
      // run: how many pulses of light on a line, how fast, how strong, and their phase
      fragmentShader: `uniform float bright; uniform float time; uniform vec4 run; varying vec4 vL; varying vec2 vS;
        void main(){
          float e = 1.0 - abs(vS.x); float core = smoothstep(0.0, 0.7, e);
          float k = 1.0;
          if (run.z > 0.0) { float w = fract(vS.y * run.x - time * run.y + run.w); k += run.z * pow(abs(w), 10.0) * 6.0; }
          gl_FragColor = vec4(vL.rgb * vL.a * core * k * bright, 1.0);
        }`,
      blending: o.additive === false ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'wires';
    const size = new THREE.Vector2();
    this.mesh.onBeforeRender = (renderer) => {
      const rt = renderer.getRenderTarget();
      if (rt) size.set(rt.width, rt.height);
      else renderer.getDrawingBufferSize(size);
      this.material.uniforms.shape.value = size.x / size.y;
    };
  }

  /** Lay one curve: `at(u, out)` for u from 0 to 1; `paint(u)` returns its brightness there. */
  set(line: number, at: (u: number, out: THREE.Vector3) => void, colour: THREE.Color, paint: (u: number) => number): void {
    const n = this.points;
    const p = _list.length >= n ? _list : (_list = Array.from({ length: n }, () => new THREE.Vector3()));
    for (let i = 0; i < n; i++) at(i / (n - 1), p[i]);
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)];
      const b = p[Math.min(n - 1, i + 1)];
      const k = (line * n + i) * 2;
      const w = paint(i / (n - 1));
      for (const v of [k, k + 1]) {
        this.pos.setXYZ(v, p[i].x, p[i].y, p[i].z);
        this.before.setXYZ(v, a.x, a.y, a.z);
        this.after.setXYZ(v, b.x, b.y, b.z);
        this.look.setXYZW(v, colour.r, colour.g, colour.b, w);
      }
    }
    this.pos.needsUpdate = this.before.needsUpdate = this.after.needsUpdate = this.look.needsUpdate = true;
  }
  /** Leave a line out. */
  hide(line: number): void {
    for (let i = 0; i < this.points * 2; i++) this.look.setW(line * this.points * 2 + i, 0);
    this.look.needsUpdate = true;
  }
}
let _list: THREE.Vector3[] = [];
